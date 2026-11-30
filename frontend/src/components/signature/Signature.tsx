"use client";

/**
 * Visual signatures, company stamps and the signing ceremony (MineNet 2-tier
 * signature system, tier 1: legal documents).
 *
 * - SignaturePad / typedSignature / cleanScan produce a transparent PNG mark.
 * - CompanyStamp draws the official stamp; every application prints the
 *   signing date and the verification code inside it, so a copied stamp
 *   cannot be pasted onto another document.
 * - SigningModal: review the locked document and its SHA-256 hash → OTP
 *   identity check → apply the signature (and stamp, if authorised) → sealed
 *   record with a public QR verification link.
 */
import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { IconCheck, IconEraser, IconExternalLink, IconLock, IconPencil, IconSignature, IconTypography, IconUpload, IconUserCheck } from "@tabler/icons-react";
import { Modal, StatusBadge, inputClass, toast } from "@/components/ui";
import { QrCode } from "@/components/ui/QrCode";
import { NEXT_BTN, SummaryRow } from "@/components/ui/Steps";
import { useStore } from "@/lib/store";
import { deviceLabel, recordSignature, sha256Hex, verificationCode, type MarkMethod, type SignatureRecord, type StampSetup } from "@/lib/signature";

const INK = "#0B1F3A";
const STAMP_INK = "#2A3F94";

/* ------------------------------------------------------------- image helpers */

/** Crop a canvas to its non-transparent pixels (plus padding) and return a PNG data URL. */
function trimmed(c: HTMLCanvasElement, pad = 12): string {
  const ctx = c.getContext("2d")!;
  const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
  let x0 = width,
    y0 = height,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x;
        if (y < y0) y0 = y;
        if (x > x1) x1 = x;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) return "";
  const w = x1 - x0 + 1 + pad * 2;
  const h = y1 - y0 + 1 + pad * 2;
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  out.getContext("2d")!.drawImage(c, x0 - pad, y0 - pad, w, h, 0, 0, w, h);
  return out.toDataURL("image/png");
}

/** The signer's legal name in a handwriting face, as a transparent PNG. */
export function typedSignature(name: string): string {
  const c = document.createElement("canvas");
  c.width = 1000;
  c.height = 240;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = INK;
  ctx.textBaseline = "middle";
  ctx.font = "italic 72px 'Segoe Script', 'Brush Script MT', 'Lucida Handwriting', 'Snell Roundhand', cursive";
  ctx.fillText(name, 20, 120, 960);
  return trimmed(c);
}

/** A photo or scan of a wet-ink signature or rubber stamp: white paper removed, ink kept. */
export function cleanScan(file: File, max = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const px = ctx.getImageData(0, 0, c.width, c.height);
      const d = px.data;
      for (let i = 0; i < d.length; i += 4) {
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        // Paper (light) becomes transparent; ink keeps its colour with a soft edge.
        d[i + 3] = lum > 205 ? 0 : lum > 160 ? Math.round(((205 - lum) / 45) * 255) : 255;
      }
      ctx.putImageData(px, 0, 0);
      URL.revokeObjectURL(img.src);
      resolve(trimmed(c, 6) || c.toDataURL("image/png"));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

/* ---------------------------------------------------------------- pad */

/** Draw with a mouse, stylus or finger; reports a transparent PNG (or null when cleared). */
export function SignaturePad({ onChange, height = 180 }: { onChange: (dataUrl: string | null) => void; height?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [empty, setEmpty] = useState(true);

  useEffect(() => {
    const c = canvas.current!;
    const ratio = window.devicePixelRatio || 1;
    c.width = c.offsetWidth * ratio;
    c.height = height * ratio;
    const ctx = c.getContext("2d")!;
    ctx.scale(ratio, ratio);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
  }, [height]);

  const point = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const down = (e: React.PointerEvent) => {
    canvas.current!.setPointerCapture(e.pointerId);
    drawing.current = true;
    last.current = point(e);
  };
  const move = (e: React.PointerEvent) => {
    if (!drawing.current || !last.current) return;
    const p = point(e);
    const ctx = canvas.current!.getContext("2d")!;
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    // Midpoint smoothing keeps fast strokes from looking jagged.
    const mx = (last.current.x + p.x) / 2;
    const my = (last.current.y + p.y) / 2;
    ctx.quadraticCurveTo(last.current.x, last.current.y, mx, my);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
    if (empty) setEmpty(false);
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;
    onChange(trimmed(canvas.current!) || null);
  };
  const clear = () => {
    const c = canvas.current!;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    setEmpty(true);
    onChange(null);
  };

  return (
    <div className="relative">
      <canvas
        ref={canvas}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerLeave={up}
        aria-label="Signature pad: draw your signature"
        className="block w-full cursor-crosshair touch-none rounded-2xl border-2 border-dashed border-gray-300 bg-white"
        style={{ height }}
      />
      <span className="pointer-events-none absolute inset-x-8 bottom-10 border-b border-gray-300" />
      {empty && <span className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-ink/35">Sign here with your mouse, pen or finger</span>}
      <button type="button" onClick={clear} className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-ink/70 ring-1 ring-gray-200 hover:bg-page">
        <IconEraser className="size-3.5" /> Clear
      </button>
    </div>
  );
}

/* --------------------------------------------------------------- stamp */

/**
 * The official company stamp. The generated version is a vector rubber-stamp
 * (registered name round the top, role and district round the bottom, TIN in
 * the middle). When `date` / `code` are given they are printed inside it: the
 * dynamic watermark that ties this stamp impression to one document.
 */
export function CompanyStamp({ setup, date, code, size = 150 }: { setup: StampSetup; date?: string; code?: string; size?: number }) {
  const uid = useId().replace(/:/g, "");
  if (setup.kind === "Uploaded" && setup.image) {
    return (
      <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- user-supplied data URL */}
        <img src={setup.image} alt={`${setup.name} stamp`} className="max-h-full max-w-full rotate-[-6deg] object-contain opacity-90" />
        {(date || code) && (
          <span className="absolute bottom-1 rounded bg-white/70 px-1 text-center font-mono text-[9px] leading-tight font-semibold" style={{ color: STAMP_INK }}>
            {date}
            {code && <span className="block">{code}</span>}
          </span>
        )}
      </div>
    );
  }
  const top = setup.name.toUpperCase();
  const bottom = `${setup.role} · ${setup.district}`.toUpperCase();
  return (
    <svg role="img" aria-label={`${setup.name} official stamp`} viewBox="0 0 200 200" width={size} height={size} className="rotate-[-8deg]" style={{ color: STAMP_INK }}>
      <defs>
        <path id={`${uid}-top`} d="M 30,100 a 70,70 0 1,1 140,0" />
        <path id={`${uid}-bot`} d="M 26,100 a 74,74 0 0,0 148,0" />
      </defs>
      <g fill="none" stroke="currentColor" opacity={0.88}>
        <circle cx="100" cy="100" r="95" strokeWidth="4" />
        <circle cx="100" cy="100" r="87" strokeWidth="1.4" />
        <circle cx="100" cy="100" r="55" strokeWidth="1.4" />
      </g>
      <g fill="currentColor" opacity={0.92} fontFamily="ui-sans-serif, system-ui, sans-serif" fontWeight={700}>
        <text fontSize={top.length > 26 ? 11 : 13} letterSpacing="1.5">
          <textPath href={`#${uid}-top`} startOffset="50%" textAnchor="middle">{top}</textPath>
        </text>
        <text fontSize="10" letterSpacing="1.5">
          <textPath href={`#${uid}-bot`} startOffset="50%" textAnchor="middle">{bottom}</textPath>
        </text>
        <text x="100" y="80" fontSize="8.5" textAnchor="middle" letterSpacing="0.5">{setup.tin}</text>
        <text x="100" y="103" fontSize={date ? 13 : 11} textAnchor="middle">{date ?? "OFFICIAL STAMP"}</text>
        {code ? (
          <text x="100" y="121" fontSize="7.6" textAnchor="middle" fontFamily="ui-monospace, monospace">{code}</text>
        ) : (
          <text x="100" y="121" fontSize="8" textAnchor="middle">RWANDA</text>
        )}
      </g>
    </svg>
  );
}

/* --------------------------------------------------------- signature block */

const noop = () => () => {};
/** The page origin, read after hydration (the QR encodes a full verification URL). */
const useOrigin = () => useSyncExternalStore(noop, () => window.location.origin, () => "");

const stampDate = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();

/** The signature & stamp block as embedded on the signed PDF, with the audit stamp and verification QR. */
export function SignatureBlock({ rec }: { rec: SignatureRecord }) {
  const origin = useOrigin();
  const url = `${origin}/verify/${rec.code}`;
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="relative min-w-[220px] flex-1">
          {rec.image ? (
            // eslint-disable-next-line @next/next/no-img-element -- signature data URL
            <img src={rec.image} alt={`Signature of ${rec.signer}`} className="h-16 max-w-[280px] object-contain object-left" />
          ) : (
            <p className="h-16 pt-6 font-mono text-sm text-ink/60">PIN sign-off</p>
          )}
          <div className="mt-1 border-t border-ink/40 pt-1.5 text-sm">
            <p className="font-semibold">{rec.signer}</p>
            <p className="text-ink/65">{rec.title} · {rec.org}</p>
          </div>
        </div>
        {rec.stamped && rec.stamp && (
          <div className="-my-2 shrink-0">
            <CompanyStamp setup={rec.stamp} date={stampDate(rec.at)} code={rec.code} size={120} />
          </div>
        )}
        <div className="shrink-0 text-center">
          <QrCode value={url} label={`Verify signature ${rec.code}`} className="size-20 rounded-lg ring-1 ring-gray-200" />
          <p className="mt-1 font-mono text-[10px] text-ink/55">{rec.code}</p>
        </div>
      </div>
      <p className="mt-3 border-t border-gray-100 pt-2 text-[11px] leading-relaxed text-ink/55">
        Signed electronically ({rec.method}{rec.stamped ? " + company stamp" : ""}) on {new Date(rec.at).toLocaleString("en-GB")} · ID {rec.idRef} · {rec.device} · document SHA-256 <span className="font-mono">{rec.docHash.slice(0, 16)}…</span> ·{" "}
        <Link href={`/verify/${rec.code}`} className="font-medium text-[#1F5B3A] hover:underline">
          verify
        </Link>
      </p>
    </div>
  );
}

/* --------------------------------------------------------------- ceremony */

export type Signer = { key: string; name: string; title: string; idRef: string; phone: string };
export type SigningOrg = { key: string; name: string; tin: string; district: string; role: string };

export const generatedStamp = (org: SigningOrg, by: string): StampSetup => ({ kind: "Generated", name: org.name, tin: org.tin, district: org.district, role: org.role, updatedBy: by, updatedAt: "" });

const STEPS = ["Review", "Verify identity", "Sign", "Sealed"];

export function SigningModal({
  docType,
  docId,
  docTitle,
  docText,
  signer,
  org,
  canStamp,
  onClose,
  onSigned,
}: {
  docType: string;
  docId: string;
  docTitle: string;
  docText: string;
  signer: Signer;
  org: SigningOrg;
  /** can_apply_company_stamp: Managing Director, HR Director for employment contracts, RMB inspector for directives. */
  canStamp: boolean;
  onClose: () => void;
  onSigned: (rec: SignatureRecord) => void;
}) {
  const saved = useStore((s) => s.signatureMarks[signer.key]);
  const stampSetup = useStore((s) => s.orgStamps[org.key]) ?? generatedStamp(org, signer.name);
  const [step, setStep] = useState(0);
  const [hash, setHash] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [method, setMethod] = useState<"saved" | MarkMethod>(saved ? "saved" : "Drawn");
  const [drawn, setDrawn] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState<string | null>(null);
  const [stamp, setStamp] = useState(canStamp);
  const [done, setDone] = useState<SignatureRecord | null>(null);

  useEffect(() => {
    let live = true;
    void sha256Hex(docText).then((h) => live && setHash(h));
    return () => {
      live = false;
    };
  }, [docText]);

  const typed = method === "Typed" ? typedSignature(signer.name) : null;
  const image = method === "saved" ? saved?.image ?? null : method === "Drawn" ? drawn : method === "Typed" ? typed : uploaded;
  const applied: MarkMethod = method === "saved" ? saved?.method ?? "Drawn" : method;

  const sendCode = () => {
    const code = String(100000 + Math.floor(Math.random() * 900000));
    setSent(code);
    setOtpError(null);
    toast(`Demo: no SMS service yet. Your code is ${code}`, "info");
  };
  const verify = () => {
    if (otp !== sent) return setOtpError("That code is not right. Check the SMS or send a new code.");
    setOtpError(null);
    setStep(2);
  };
  const sign = () => {
    if (!image || !hash) return;
    const at = Date.now();
    const rec = recordSignature({
      code: verificationCode(hash, at),
      docType,
      docId,
      docTitle,
      docHash: hash,
      docText,
      signer: signer.name,
      title: signer.title,
      idRef: signer.idRef,
      org: org.name,
      orgKey: org.key,
      device: deviceLabel(),
      at,
      method: applied,
      image,
      stamped: canStamp && stamp,
      stamp: canStamp && stamp ? stampSetup : undefined,
    });
    setDone(rec);
    setStep(3);
    onSigned(rec);
  };

  return (
    <Modal title={`Sign ${docTitle}`} subtitle={`${docType} · ${docId}`} onClose={onClose} width={780}>
      <ol className="mb-5 grid grid-cols-4 gap-2" aria-label="Signing steps">
        {STEPS.map((s, i) => (
          <li key={s} className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ${i === step ? "bg-primary-soft text-[#1F5B3A]" : i < step ? "text-[#1F5B3A]" : "text-ink/45"}`}>
            <span className={`grid size-5 shrink-0 place-items-center rounded-full text-[10px] ${i < step ? "bg-[#1F5B3A] text-white" : i === step ? "bg-[#1F5B3A] text-white" : "bg-gray-100"}`}>{i < step ? <IconCheck className="size-3" stroke={3} /> : i + 1}</span>
            <span className="truncate">{s}</span>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="space-y-4">
          <pre className="max-h-64 overflow-y-auto rounded-2xl bg-page p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-ink/80">{docText}</pre>
          <div className="rounded-2xl border border-gray-200">
            <SummaryRow k="Document hash (SHA-256)" v={<span className="font-mono text-xs break-all">{hash || "Computing…"}</span>} />
            <SummaryRow k="Signing as" v={`${signer.name} · ${signer.title} · ${org.name}`} last />
          </div>
          <p className="flex items-start gap-2 text-sm text-ink/65">
            <IconLock className="mt-0.5 size-4 shrink-0" /> The document is locked. Once both parties sign, any change needs a formal amendment signed again by both.
          </p>
          <div className="flex justify-end">
            <button onClick={() => setStep(1)} disabled={!hash} className={NEXT_BTN}>
              I have read it · continue
            </button>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <p className="text-sm text-ink/70">Before the signature box unlocks, confirm it is really you, not someone at an unlocked computer.</p>
          {!sent ? (
            <button onClick={sendCode} className={NEXT_BTN}>
              <IconUserCheck className="size-4" /> Send a 6-digit code to {signer.phone}
            </button>
          ) : (
            <form
              className="flex flex-col gap-2 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                verify();
              }}
            >
              <input autoFocus value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" aria-label="Verification code" className={`${inputClass} font-mono tracking-[0.4em]`} />
              <button type="submit" disabled={otp.length !== 6} className={NEXT_BTN}>
                Verify
              </button>
            </form>
          )}
          {otpError && <p className="text-sm text-danger">{otpError}</p>}
          {sent && (
            <button onClick={sendCode} className="text-sm text-ink/60 underline">
              Send a new code
            </button>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div role="tablist" aria-label="Signature method" className="flex flex-wrap gap-2">
            {([
              ...(saved ? [["saved", "Saved signature", IconSignature]] : []),
              ["Drawn", "Draw", IconPencil],
              ["Typed", "Type", IconTypography],
              ["Uploaded", "Upload scan", IconUpload],
            ] as [typeof method, string, typeof IconPencil][]).map(([k, label, Icon]) => (
              <button key={k} role="tab" aria-selected={method === k} onClick={() => setMethod(k)} className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium ${method === k ? "border-[#1F5B3A] bg-primary-soft text-[#1F5B3A]" : "border-gray-200 hover:bg-page"}`}>
                <Icon className="size-4" /> {label}
              </button>
            ))}
          </div>

          {method === "Drawn" && <SignaturePad onChange={setDrawn} />}
          {method === "saved" && saved && (
            <div className="grid h-[180px] place-items-center rounded-2xl border border-gray-200 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element -- signature data URL */}
              <img src={saved.image} alt="Your saved signature" className="max-h-32 max-w-[80%] object-contain" />
            </div>
          )}
          {method === "Typed" && (
            <div className="grid h-[180px] place-items-center rounded-2xl border border-gray-200 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL */}
              {typed && <img src={typed} alt={`${signer.name} typed signature`} className="max-h-24 max-w-[90%] object-contain" />}
              <p className="text-xs text-ink/50">Your registered legal name: {signer.name}</p>
            </div>
          )}
          {method === "Uploaded" && (
            <label className="grid h-[180px] cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-gray-300 bg-white hover:bg-page">
              {uploaded ? (
                // eslint-disable-next-line @next/next/no-img-element -- cleaned scan data URL
                <img src={uploaded} alt="Uploaded signature" className="max-h-32 max-w-[80%] object-contain" />
              ) : (
                <span className="text-center text-sm text-ink/60">
                  <IconUpload className="mx-auto mb-2 size-6" />
                  Photo or scan of your signature on white paper. The paper is removed automatically.
                </span>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) setUploaded(await cleanScan(f));
                }}
              />
            </label>
          )}

          <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-page p-4">
            <div className="shrink-0">
              <CompanyStamp setup={stampSetup} size={92} />
            </div>
            <div className="min-w-0 flex-1 text-sm">
              {canStamp ? (
                <label className="flex items-center gap-2 font-medium">
                  <input type="checkbox" checked={stamp} onChange={(e) => setStamp(e.target.checked)} className="size-4 accent-[#1F5B3A]" /> Apply the {org.name} company stamp
                </label>
              ) : (
                <p className="flex items-center gap-2 font-medium text-ink/60">
                  <IconLock className="size-4" /> Company stamp locked
                </p>
              )}
              <p className="mt-0.5 text-ink/60">{canStamp ? "The signing date and the verification code are printed inside the stamp." : "Only signers with stamp authority (e.g. the Managing Director) can apply it."}</p>
            </div>
          </div>

          <div className="flex justify-end">
            <button onClick={sign} disabled={!image || !hash} className={NEXT_BTN}>
              <IconSignature className="size-4" /> Apply signature{canStamp && stamp ? " & company stamp" : ""}
            </button>
          </div>
        </div>
      )}

      {step === 3 && done && (
        <div className="space-y-4">
          <p className="flex items-center gap-2 text-sm font-medium text-[#1F5B3A]">
            <StatusBadge tone="success" icon={IconCheck}>Sealed</StatusBadge> The document hash is anchored and the signature can be verified by anyone with the QR code.
          </p>
          <SignatureBlock rec={done} />
          <div className="flex flex-wrap justify-end gap-3">
            <Link href={`/verify/${done.code}`} target="_blank" className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-5 py-2.5 text-[15px] font-medium hover:bg-page">
              Open verification page <IconExternalLink className="size-4" />
            </Link>
            <button onClick={onClose} className={NEXT_BTN}>
              Done
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------- authority */

const TITLES: Record<string, string> = { Owner: "Managing Director", "Site manager": "Site Manager", HR: "HR Officer" };

/**
 * The mining company's signer and its signing authority. Only the Managing
 * Director (owner) holds can_sign_contracts and can_apply_company_stamp; site
 * managers and clerks cannot sign B2B contracts or stamp documents.
 */
export function useMinerSigning() {
  const org = useStore((s) => s.org);
  const me = useStore((s) => s.members.find((m) => m.id === s.sessionMemberId) ?? s.members[0]);
  const owner = me.role === "Owner";
  const district = org.address.split(",").map((x) => x.trim()).find((x) => /gasabo|kicukiro|nyarugenge|nyabihu|musanze|rubavu|rusizi|ngororero|kamonyi|ruhango|rulindo/i.test(x)) ?? "Kigali";
  return {
    signer: { key: `miner:${me.id}`, name: me.name, title: TITLES[me.role] ?? me.role, idRef: `RDB ${org.rdbNumber}`, phone: org.phone.replace(/\d(?=\d{3})/g, "•") } satisfies Signer,
    org: { key: "miner:org", name: org.name, tin: org.tin.startsWith("TIN") ? org.tin : `TIN ${org.tin}`, district, role: "Licensed Miner" } satisfies SigningOrg,
    canSign: owner,
    canStamp: owner,
  };
}

/** The trader workspace's signer (seller side): Kamonyi Minerals' Managing Director. */
export const TRADE_SIGNING = {
  signer: { key: "trade:jean", name: "Jean Uwimana", title: "Managing Director", idRef: "RDB 108-221-904", phone: "+250 788 •••• 184" } satisfies Signer,
  org: { key: "trade:org", name: "Kamonyi Minerals", tin: "TIN 109 332 518", district: "Kamonyi", role: "Licensed Trader" } satisfies SigningOrg,
  canSign: true,
  canStamp: true,
};
