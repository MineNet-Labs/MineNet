"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { IconCertificate, IconFileText, IconScale, IconSignature, IconX } from "@tabler/icons-react";
import { inputClass } from "@/components/ui";
import { PHOTOS, mineralPhoto } from "@/lib/images";
import { fmtNum } from "@/lib/data";
import { fmtStamp, isPast, shortHash, type Decision } from "@/lib/inspector";
import { ChainBadge } from "./common";

/**
 * Split-screen review: the uploaded evidence on the left, the submitted data
 * and auto-validation on the right, decision buttons pinned at the bottom.
 * Stacks on small screens.
 */
export function ReviewDrawer({
  title,
  subtitle,
  badge,
  evidence,
  children,
  onClose,
  decision,
  pending,
  approveLabel = "Approve & Auto-Anchor",
  rejectLabel = "Reject with Reason",
  flagLabel = "Flag to Auditor",
  reasons,
  canApprove,
  blockedNote,
  onApprove,
  onReject,
  onFlag,
  flagReasons = [],
}: {
  title: string;
  subtitle: string;
  badge?: React.ReactNode;
  evidence: React.ReactNode;
  children: React.ReactNode;
  onClose: () => void;
  /** Present once the item was decided: the drawer turns read-only. */
  decision?: Decision & { label: string };
  pending: boolean;
  approveLabel?: string;
  rejectLabel?: string;
  flagLabel?: string;
  reasons: string[];
  canApprove: boolean;
  blockedNote?: string;
  onApprove: () => void;
  /** Rejection returns the item to the site; omit to hide the button. */
  onReject?: (reason: string) => void;
  /** Flag = internal hold sent to the company auditor. */
  onFlag?: (reason: string) => void;
  flagReasons?: string[];
}) {
  const [mode, setMode] = useState<null | "reject" | "flag">(null);
  const [reason, setReason] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const html = document.documentElement;
    html.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      html.style.overflow = "";
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/15" onClick={onClose} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="flex h-[calc(100dvh/var(--app-zoom,1))] w-full max-w-[1180px] flex-col bg-page shadow-[0_20px_60px_rgba(17,24,39,0.18)] sm:rounded-l-[28px]"
      >
        <header className="flex items-start justify-between gap-4 border-b border-gray-200 bg-white px-5 py-5 sm:rounded-tl-[28px] sm:px-6">
          <div className="min-w-0">
            <h2 className="flex flex-wrap items-center gap-3 font-sans text-xl font-semibold">{title} {badge}</h2>
            <p className="mt-1 text-sm text-ink/70">{subtitle}</p>
          </div>
          <button onClick={onClose} aria-label="Close review" className="grid size-10 shrink-0 place-items-center rounded-full bg-page">
            <IconX className="size-5" stroke={2.4} />
          </button>
        </header>

        <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-2 lg:overflow-hidden">
          <section aria-label="Uploaded evidence" className="min-h-0 border-gray-200 p-5 lg:overflow-y-auto lg:border-r sm:p-6">
            <p className="mb-3 text-[13px] font-medium tracking-wide text-ink/55 uppercase">Uploaded evidence</p>
            {evidence}
          </section>
          <section aria-label="Submitted data" className="min-h-0 space-y-6 bg-white p-5 lg:overflow-y-auto sm:p-6">
            {children}
            {decision && (
              <div className="rounded-2xl border border-gray-200 p-4 text-sm">
                <p className="flex items-center gap-2 font-semibold"><IconSignature className="size-5 text-accent" /> {decision.label} by {decision.by}</p>
                <p className="mt-1 text-ink/65">{fmtStamp(decision.at)}</p>
                {decision.reason && <p className="mt-2">“{decision.reason}”</p>}
                <dl className="mt-3 grid gap-2 font-mono text-xs">
                  <div className="flex flex-wrap items-center gap-2"><dt className="font-sans text-ink/60">Signature</dt><dd className="break-all">{shortHash(decision.signature)}</dd></div>
                  <div className="flex flex-wrap items-center gap-2"><dt className="font-sans text-ink/60">Transaction</dt><dd><ChainBadge state={decision.chain} hash={decision.txHash} /></dd></div>
                </dl>
              </div>
            )}
          </section>
        </div>

        {pending && (
          <footer className="border-t border-gray-200 bg-white px-5 py-4 sm:rounded-bl-[28px] sm:px-6">
            {mode ? (
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (reason.trim()) (mode === "reject" ? onReject : onFlag)?.(reason.trim());
                }}
              >
                <p className="text-sm font-medium">{mode === "reject" ? "Return to the site: what must they correct?" : "Flag to the internal auditor: what looks wrong?"}</p>
                <div className="flex flex-wrap gap-2">
                  {(mode === "reject" ? reasons : flagReasons).map((r) => (
                    <button type="button" key={r} onClick={() => setReason(r)} className={`rounded-full border px-3 py-1.5 text-xs ${reason === r ? "border-danger bg-danger-soft text-danger" : "border-gray-200 hover:bg-page"}`}>
                      {r}
                    </button>
                  ))}
                </div>
                <textarea autoFocus required rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={mode === "reject" ? "Sent to the site and kept in the audit log." : "The auditor sees this with the evidence. The item stays on hold until they decide."} className={`${inputClass} h-auto py-3`} />
                <div className="flex justify-end gap-3">
                  <button type="button" onClick={() => (setMode(null), setReason(""))} className="px-3 text-[15px]">Back</button>
                  <button type="submit" disabled={!reason.trim()} className={`rounded-full px-6 py-3 text-[15px] font-medium text-white disabled:opacity-40 ${mode === "reject" ? "bg-danger hover:bg-red-700" : "bg-ink hover:bg-ink/85"}`}>{mode === "reject" ? rejectLabel : flagLabel}</button>
                </div>
              </form>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className={`text-sm ${canApprove ? "text-ink/65" : "text-danger"}`}>
                  {canApprove ? "Approving signs the decision with your seat wallet and anchors its hash on Base." : blockedNote ?? "A check failed: return it to the site or flag it to the auditor."}
                </p>
                <div className="flex shrink-0 flex-wrap gap-3">
                  {onFlag && <button onClick={() => setMode("flag")} className="rounded-full border border-gray-300 px-5 py-3 text-[15px] font-medium text-ink hover:bg-page">{flagLabel}</button>}
                  {onReject && <button onClick={() => setMode("reject")} className="rounded-full border border-danger px-5 py-3 text-[15px] font-medium text-danger hover:bg-danger-soft">{rejectLabel}</button>}
                  <button onClick={onApprove} disabled={!canApprove} className="rounded-full bg-success px-6 py-3 text-[15px] font-medium text-white shadow-[0_6px_16px_rgba(22,163,74,0.25)] hover:bg-[#12883e] disabled:opacity-40 disabled:shadow-none">{approveLabel}</button>
                </div>
              </div>
            )}
          </footer>
        )}
      </div>
    </div>,
    document.body,
  );
}

/* --------------------------------------------------------------- evidence */

/** Printed weighbridge / scale ticket, as photographed on site. */
export function ScaleSlip({ slipNo, site, shaft, mineral, kg, moisture, shift, at, by, wide = false }: { slipNo: string; site: string; shaft?: string; mineral: string; kg: number; moisture: number; shift: string; at: string; by: string; /** Ticket and photo side by side on large screens. */ wide?: boolean }) {
  const rows: [string, string][] = [
    ["Ticket", slipNo],
    ["Site", site],
    ["Shaft", shaft ?? "—"],
    ["Shift", shift],
    ["Product", `${mineral} concentrate`],
    ["Moisture", `${moisture}%`],
    ["Operator", by],
    ["Printed", at],
  ];
  return (
    <div className={wide ? "grid items-center gap-6 lg:grid-cols-2" : "space-y-4"}>
      <div className="mx-auto w-full max-w-sm rotate-[-0.6deg] rounded-md bg-[#fffdf7] px-6 py-6 font-mono text-[13px] shadow-[0_8px_30px_rgba(17,24,39,0.12)] ring-1 ring-black/5">
        <p className="flex items-center justify-center gap-2 text-center font-bold tracking-widest"><IconScale className="size-4" /> WEIGHBRIDGE TICKET</p>
        <p className="mt-1 text-center text-[11px] text-ink/60">Calibrated · RSB cert. RSB-MET-0442</p>
        <div className="my-4 border-t border-dashed border-ink/30" />
        <dl className="space-y-1.5">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4"><dt className="text-ink/60">{k}</dt><dd className="text-right">{v}</dd></div>
          ))}
        </dl>
        <div className="my-4 border-t border-dashed border-ink/30" />
        <p className="flex items-end justify-between"><span>NET WEIGHT</span><b className="text-2xl">{fmtNum(kg, 1)} kg</b></p>
        <p className="mt-4 text-center text-[11px] tracking-[0.3em] text-ink/50">||| |||| | ||||| || ||| |</p>
      </div>
      <Photo src={mineralPhoto(mineral, 900)} caption={`${mineral} on the scale · ${slipNo}`} />
    </div>
  );
}

export function Photo({ src = PHOTOS.workers, caption }: { src?: string; caption: string }) {
  return (
    <figure className="overflow-hidden rounded-2xl bg-white">
      <Image src={src} alt={caption} width={900} height={560} className="h-56 w-full object-cover" />
      <figcaption className="px-4 py-2.5 text-xs text-ink/65">{caption}</figcaption>
    </figure>
  );
}

/** A certificate or letter rendered as an uploaded PDF page. */
export function DocPage({ title, issuer, number, lines, expires, stamp = true }: { title: string; issuer: string; number: string; lines: [string, string][]; expires?: string; stamp?: boolean }) {
  const expired = expires ? isPast(expires) : false;
  return (
    <div className={`relative mx-auto w-full max-w-md rounded-md bg-white px-7 pt-7 shadow-[0_8px_30px_rgba(17,24,39,0.10)] ring-1 ring-black/5 ${stamp ? "pb-28" : "pb-7"}`}>
      <p className="flex items-center gap-2 text-xs font-medium tracking-wide text-ink/55 uppercase"><IconCertificate className="size-4 text-accent" /> {issuer}</p>
      <h3 className="mt-3 font-heading text-xl">{title}</h3>
      <p className="mt-1 font-mono text-sm text-ink/70">No. {number}</p>
      <dl className="mt-5 space-y-2 text-sm">
        {lines.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 border-b border-gray-100 pb-2"><dt className="text-ink/60">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
        ))}
        {expires && (
          <div className="flex justify-between gap-4"><dt className="text-ink/60">Valid until</dt><dd className={`text-right font-medium ${expired ? "text-danger" : ""}`}>{expires}{expired && " (expired)"}</dd></div>
        )}
      </dl>
      {stamp && <span className={`absolute right-6 bottom-6 grid size-20 rotate-[-14deg] place-items-center rounded-full border-2 text-center text-[10px] leading-tight font-bold tracking-wider uppercase ${expired ? "border-danger/60 text-danger/70" : "border-[#1F5B3A]/50 text-[#1F5B3A]/70"}`}>{expired ? "Expired" : "Official\nstamp"}</span>}
    </div>
  );
}

export function FileChip({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-gray-200">
      <IconFileText className="size-4 text-accent" /> {name}
    </span>
  );
}
