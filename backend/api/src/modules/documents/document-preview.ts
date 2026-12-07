/*
 * Document previews: what a file holds, without downloading it.
 *
 * The file type is decided from the bytes (magic numbers), never from the
 * uploader's mimeType or file name, so a file can't pass itself off as
 * something the browser would run. Only types a browser shows passively are
 * served inline: PDF, PNG, JPEG, GIF, WebP and plain text. SVG and HTML are
 * treated as text, because rendered they can run scripts.
 */

export type PreviewKind =
  'pdf' | 'image' | 'csv' | 'json' | 'text' | 'unsupported';

/** Content types for inline display, keyed by detected format. */
const INLINE_TYPES = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  text: 'text/plain; charset=utf-8',
} as const;

export type Detected = {
  kind: PreviewKind;
  /** Content type to serve inline, or null when the file can't be shown. */
  inlineType: string | null;
  format: string;
};

/** Text previews stop here; files are never fully parsed into memory twice. */
export const TEXT_PREVIEW_BYTES = 64 * 1024;
export const TABLE_PREVIEW_ROWS = 50;
/** Larger files are summarised but not streamed inline. */
export const INLINE_MAX_BYTES = 25 * 1024 * 1024;
const PDF_SCAN_BYTES = 4 * 1024 * 1024;

const startsWith = (b: Buffer, sig: number[], at = 0) =>
  b.length >= at + sig.length && sig.every((v, i) => b[at + i] === v);

/** Valid UTF-8 with no NUL bytes in the sampled prefix counts as text. */
function looksLikeText(b: Buffer): boolean {
  const sample = b.subarray(0, Math.min(b.length, 8192));
  if (sample.includes(0)) return false;
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(
      // A multi-byte character may be cut at the sample edge; drop up to 3 bytes.
      sample.length === b.length ? sample : trimPartialUtf8(sample),
    );
    return true;
  } catch {
    return false;
  }
}

function trimPartialUtf8(b: Buffer): Buffer {
  let end = b.length;
  for (let i = 1; i <= 3 && end - i >= 0; i++) {
    const byte = b[end - i];
    if ((byte & 0xc0) === 0xc0) return b.subarray(0, end - i); // lead byte cut off
    if ((byte & 0x80) === 0) break;
  }
  return b;
}

export function detect(buf: Buffer, fileName = ''): Detected {
  if (startsWith(buf, [0x25, 0x50, 0x44, 0x46, 0x2d]))
    return { kind: 'pdf', inlineType: INLINE_TYPES.pdf, format: 'PDF' };
  if (startsWith(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return { kind: 'image', inlineType: INLINE_TYPES.png, format: 'PNG' };
  if (startsWith(buf, [0xff, 0xd8, 0xff]))
    return { kind: 'image', inlineType: INLINE_TYPES.jpeg, format: 'JPEG' };
  if (startsWith(buf, [0x47, 0x49, 0x46, 0x38]))
    return { kind: 'image', inlineType: INLINE_TYPES.gif, format: 'GIF' };
  if (
    startsWith(buf, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(buf, [0x57, 0x45, 0x42, 0x50], 8)
  )
    return { kind: 'image', inlineType: INLINE_TYPES.webp, format: 'WebP' };
  if (startsWith(buf, [0x50, 0x4b, 0x03, 0x04])) {
    const ext = fileName.toLowerCase().split('.').pop() ?? '';
    const office: Record<string, string> = {
      docx: 'Word document',
      xlsx: 'Excel workbook',
      pptx: 'PowerPoint presentation',
    };
    return {
      kind: 'unsupported',
      inlineType: null,
      format: office[ext] ?? 'ZIP archive',
    };
  }
  if (looksLikeText(buf)) {
    const ext = fileName.toLowerCase().split('.').pop() ?? '';
    const head = buf.subarray(0, 256).toString('utf8').trimStart();
    if ((head.startsWith('{') || head.startsWith('[')) && isJson(buf))
      return { kind: 'json', inlineType: INLINE_TYPES.text, format: 'JSON' };
    if (ext === 'csv' || ext === 'tsv')
      return {
        kind: 'csv',
        inlineType: INLINE_TYPES.text,
        format: ext.toUpperCase(),
      };
    return { kind: 'text', inlineType: INLINE_TYPES.text, format: 'Text' };
  }
  return { kind: 'unsupported', inlineType: null, format: 'Binary file' };
}

function isJson(buf: Buffer) {
  if (buf.length > 5 * 1024 * 1024) return true; // too big to parse here; trust the shape
  try {
    JSON.parse(buf.toString('utf8'));
    return true;
  } catch {
    return false;
  }
}

/** RFC 4180-ish CSV: quoted fields, escaped quotes, CRLF. Stops after maxRows. */
export function parseCsv(
  text: string,
  maxRows: number,
  delimiter = ',',
): { rows: string[][]; truncated: boolean } {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"' && field === '') quoted = true;
    else if (c === delimiter) {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      rows.push(row);
      row = [];
      if (rows.length > maxRows)
        return { rows: rows.slice(0, maxRows), truncated: true };
    } else field += c;
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return {
    rows: rows.slice(0, maxRows),
    truncated: rows.length > maxRows,
  };
}

/** Pixel size from the image header (PNG, GIF, WebP VP8/VP8L/VP8X, JPEG SOF). */
export function imageSize(
  buf: Buffer,
  format: string,
): { width: number; height: number } | null {
  try {
    if (format === 'PNG' && buf.length >= 24)
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    if (format === 'GIF' && buf.length >= 10)
      return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
    if (format === 'WebP' && buf.length >= 30) {
      const chunk = buf.toString('ascii', 12, 16);
      if (chunk === 'VP8 ')
        return {
          width: buf.readUInt16LE(26) & 0x3fff,
          height: buf.readUInt16LE(28) & 0x3fff,
        };
      if (chunk === 'VP8L') {
        const bits = buf.readUInt32LE(21);
        return {
          width: (bits & 0x3fff) + 1,
          height: ((bits >> 14) & 0x3fff) + 1,
        };
      }
      if (chunk === 'VP8X')
        return {
          width: buf.readUIntLE(24, 3) + 1,
          height: buf.readUIntLE(27, 3) + 1,
        };
    }
    if (format === 'JPEG') {
      let i = 2;
      while (i + 9 < buf.length) {
        if (buf[i] !== 0xff) return null;
        const marker = buf[i + 1];
        const len = buf.readUInt16BE(i + 2);
        // SOF0..SOF15, except DHT (C4), JPG (C8) and DAC (CC)
        if (
          marker >= 0xc0 &&
          marker <= 0xcf &&
          ![0xc4, 0xc8, 0xcc].includes(marker)
        )
          return {
            height: buf.readUInt16BE(i + 5),
            width: buf.readUInt16BE(i + 7),
          };
        i += 2 + len;
      }
    }
  } catch {
    /* malformed header */
  }
  return null;
}

/** Light PDF facts read from the raw bytes: version, page count, title. */
export function pdfInfo(buf: Buffer) {
  const head = buf.subarray(0, 16).toString('latin1');
  const version = /%PDF-(\d\.\d)/.exec(head)?.[1] ?? null;
  // Page tree and Info dict sit near the start or the end of the file.
  const body =
    buf.length > PDF_SCAN_BYTES * 2
      ? buf.subarray(0, PDF_SCAN_BYTES).toString('latin1') +
        buf.subarray(buf.length - PDF_SCAN_BYTES).toString('latin1')
      : buf.toString('latin1');
  const pageTree = [
    ...body.matchAll(/\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)/g),
  ]
    .map((m) => Number(m[1]))
    .filter(Number.isFinite);
  const pageObjects = body.match(/\/Type\s*\/Page(?![s\w])/g)?.length ?? 0;
  const pages = pageTree.length ? Math.max(...pageTree) : pageObjects || null;
  const title =
    /\/Title\s*\(((?:[^()\\]|\\.){1,300})\)/.exec(body)?.[1] ?? null;
  return {
    version,
    pages,
    title: title?.replace(/\\([()\\])/g, '$1') ?? null,
    encrypted: /\/Encrypt\b/.test(body),
  };
}

export type ContentPreview = {
  kind: PreviewKind;
  format: string;
  /** True when /preview/content can show the file in the browser. */
  inline: boolean;
  text?: { excerpt: string; lines: number; truncated: boolean };
  table?: {
    header: string[];
    rows: string[][];
    totalRows: number;
    truncated: boolean;
  };
  json?: {
    topLevel: 'object' | 'array';
    keys?: string[];
    items?: number;
    pretty: string;
    truncated: boolean;
  };
  image?: { width: number; height: number } | null;
  pdf?: ReturnType<typeof pdfInfo>;
  note?: string;
};

function excerptOf(buf: Buffer) {
  const truncated = buf.length > TEXT_PREVIEW_BYTES;
  const slice = truncated
    ? trimPartialUtf8(buf.subarray(0, TEXT_PREVIEW_BYTES))
    : buf;
  return { text: slice.toString('utf8'), truncated };
}

/** What the file holds, for the preview panel. */
export function describeContent(buf: Buffer, fileName: string): ContentPreview {
  const d = detect(buf, fileName);
  const base = {
    kind: d.kind,
    format: d.format,
    inline: d.inlineType !== null && buf.length <= INLINE_MAX_BYTES,
  };
  switch (d.kind) {
    case 'pdf':
      return { ...base, pdf: pdfInfo(buf) };
    case 'image':
      return { ...base, image: imageSize(buf, d.format) };
    case 'csv': {
      const { text, truncated } = excerptOf(buf);
      const delim = d.format === 'TSV' ? '\t' : ',';
      const { rows, truncated: more } = parseCsv(
        text,
        TABLE_PREVIEW_ROWS + 1,
        delim,
      );
      const totalLines = buf
        .toString('utf8')
        .split(/\r?\n/)
        .filter(Boolean).length;
      return {
        ...base,
        table: {
          header: rows[0] ?? [],
          rows: rows.slice(1, TABLE_PREVIEW_ROWS + 1),
          totalRows: Math.max(0, totalLines - 1),
          truncated: truncated || more,
        },
      };
    }
    case 'json': {
      try {
        const value: unknown = JSON.parse(buf.toString('utf8'));
        const pretty = JSON.stringify(value, null, 2);
        const truncated = pretty.length > TEXT_PREVIEW_BYTES;
        return {
          ...base,
          json: Array.isArray(value)
            ? {
                topLevel: 'array',
                items: value.length,
                pretty: pretty.slice(0, TEXT_PREVIEW_BYTES),
                truncated,
              }
            : {
                topLevel: 'object',
                keys: Object.keys(value as object).slice(0, 100),
                pretty: pretty.slice(0, TEXT_PREVIEW_BYTES),
                truncated,
              },
        };
      } catch {
        // Too big to have been validated in detect(); fall back to text.
        const { text, truncated } = excerptOf(buf);
        return {
          ...base,
          kind: 'text',
          text: { excerpt: text, lines: text.split('\n').length, truncated },
        };
      }
    }
    case 'text': {
      const { text, truncated } = excerptOf(buf);
      return {
        ...base,
        text: {
          excerpt: text,
          lines: buf.toString('utf8').split('\n').length,
          truncated,
        },
      };
    }
    default:
      return {
        ...base,
        note: `${d.format} files can't be previewed in the browser yet; download the file to open it.`,
      };
  }
}
