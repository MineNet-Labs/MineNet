import {
  describeContent,
  detect,
  imageSize,
  parseCsv,
  pdfInfo,
  TABLE_PREVIEW_ROWS,
  TEXT_PREVIEW_BYTES,
} from './document-preview.js';

const png = (w: number, h: number) => {
  const b = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b);
  b.writeUInt32BE(13, 8);
  b.write('IHDR', 12, 'ascii');
  b.writeUInt32BE(w, 16);
  b.writeUInt32BE(h, 20);
  return b;
};

const jpeg = (w: number, h: number) =>
  Buffer.from([
    0xff,
    0xd8, // SOI
    0xff,
    0xe0,
    0x00,
    0x04,
    0x00,
    0x00, // APP0, length 4
    0xff,
    0xc0,
    0x00,
    0x11,
    0x08,
    h >> 8,
    h & 0xff,
    w >> 8,
    w & 0xff,
    0x03,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
  ]);

const pdf = Buffer.from(
  '%PDF-1.7\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n' +
    '2 0 obj << /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >> endobj\n' +
    '3 0 obj << /Type /Page >> endobj\n4 0 obj << /Type /Page >> endobj\n' +
    '5 0 obj << /Title (Assay Report \\(Lot 7\\)) >> endobj\n%%EOF',
  'latin1',
);

describe('document preview', () => {
  describe('detect (by bytes, never by name or declared type)', () => {
    it('recognises PDF and images', () => {
      expect(detect(pdf)).toMatchObject({
        kind: 'pdf',
        inlineType: 'application/pdf',
      });
      expect(detect(png(1, 1))).toMatchObject({ kind: 'image', format: 'PNG' });
      expect(detect(jpeg(1, 1))).toMatchObject({
        kind: 'image',
        format: 'JPEG',
      });
    });

    it('ignores a misleading file name', () => {
      expect(detect(png(1, 1), 'report.pdf').format).toBe('PNG');
      expect(detect(Buffer.from('hello'), 'photo.png').kind).toBe('text');
    });

    it('serves SVG and HTML as plain text so they cannot run scripts', () => {
      for (const src of [
        '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
        '<html><script>alert(1)</script></html>',
      ]) {
        const d = detect(Buffer.from(src), 'x.svg');
        expect(d.kind).toBe('text');
        expect(d.inlineType).toBe('text/plain; charset=utf-8');
      }
    });

    it('does not offer inline display for binaries and Office files', () => {
      expect(detect(Buffer.from([0, 1, 2, 3, 0xfe]))).toMatchObject({
        kind: 'unsupported',
        inlineType: null,
      });
      const zip = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0]);
      expect(detect(zip, 'contract.docx')).toMatchObject({
        kind: 'unsupported',
        format: 'Word document',
      });
    });

    it('tells JSON and CSV apart from plain text', () => {
      expect(detect(Buffer.from('{"a":1}')).kind).toBe('json');
      expect(detect(Buffer.from('{not json')).kind).toBe('text');
      expect(detect(Buffer.from('a,b\n1,2'), 'prod.csv').kind).toBe('csv');
    });
  });

  it('reads image dimensions from headers', () => {
    expect(imageSize(png(640, 480), 'PNG')).toEqual({
      width: 640,
      height: 480,
    });
    expect(imageSize(jpeg(1024, 768), 'JPEG')).toEqual({
      width: 1024,
      height: 768,
    });
    expect(imageSize(Buffer.from([0xff, 0xd8, 0x00]), 'JPEG')).toBeNull();
  });

  it('reads PDF version, page count and title', () => {
    expect(pdfInfo(pdf)).toEqual({
      version: '1.7',
      pages: 2,
      title: 'Assay Report (Lot 7)',
      encrypted: false,
    });
  });

  it('parses quoted CSV fields', () => {
    const { rows } = parseCsv(
      'site,grams\n"Rutongo, Shaft 2",1200\n"say ""hi""",5\n',
      10,
    );
    expect(rows).toEqual([
      ['site', 'grams'],
      ['Rutongo, Shaft 2', '1200'],
      ['say "hi"', '5'],
    ]);
  });

  describe('describeContent', () => {
    it('gives a table preview for CSV, capped at the preview row limit', () => {
      const lines = [
        'lot,kg',
        ...Array.from({ length: 80 }, (_, i) => `L${i},${i}`),
      ];
      const p = describeContent(
        Buffer.from(lines.join('\n')),
        'production.csv',
      );
      expect(p.table?.header).toEqual(['lot', 'kg']);
      expect(p.table?.rows).toHaveLength(TABLE_PREVIEW_ROWS);
      expect(p.table?.totalRows).toBe(80);
      expect(p.table?.truncated).toBe(true);
    });

    it('lists JSON keys and pretty-prints', () => {
      const p = describeContent(
        Buffer.from('{"lotCode":"L-1","grams":"500"}'),
        'd.json',
      );
      expect(p.json).toMatchObject({
        topLevel: 'object',
        keys: ['lotCode', 'grams'],
      });
      expect(p.json?.pretty).toContain('\n  "lotCode"');
    });

    it('cuts long text without breaking a multi-byte character', () => {
      const text = 'é'.repeat(TEXT_PREVIEW_BYTES); // 2 bytes each
      const p = describeContent(Buffer.from(text), 'notes.txt');
      expect(p.text?.truncated).toBe(true);
      expect(p.text?.excerpt).not.toContain('�');
      expect(Buffer.byteLength(p.text!.excerpt)).toBeLessThanOrEqual(
        TEXT_PREVIEW_BYTES,
      );
    });

    it('explains when a file cannot be previewed', () => {
      const p = describeContent(
        Buffer.from([0x50, 0x4b, 0x03, 0x04]),
        'book.xlsx',
      );
      expect(p).toMatchObject({
        kind: 'unsupported',
        inline: false,
        format: 'Excel workbook',
      });
      expect(p.note).toMatch(/download/);
    });

    it('marks PDFs and images as viewable inline', () => {
      expect(describeContent(pdf, 'a.pdf')).toMatchObject({
        inline: true,
        pdf: { pages: 2 },
      });
      expect(describeContent(png(10, 20), 'a.png')).toMatchObject({
        inline: true,
        image: { width: 10, height: 20 },
      });
    });
  });
});
