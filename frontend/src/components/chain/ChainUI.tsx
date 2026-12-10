"use client";

// Shared pieces of the on-chain consoles: wallet gate, form fields, file
// picker, transaction links and the IPFS evidence viewer with in-app preview.

import { useEffect, useState } from "react";
import { IconCheck, IconExternalLink, IconEye, IconFileText, IconLoader2, IconPaperclip, IconPlugConnected, IconShieldCheck, IconX } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useSwitchChain } from "wagmi";
import { Card, CardTitle, Modal, StatusBadge, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { WalletButton } from "@/components/wallet/ConnectWallet";
import { API_URL, evidenceFile, resolveEvidence } from "@/lib/api";
import { CHAIN_ID } from "@/lib/chain/contracts";
import { useStore } from "@/lib/store";
import { useWalletRestoring } from "@/lib/walletSession";
import { shortHex, txUrl, useSubgraph } from "@/lib/subgraph";
import { explain, useApiSession, useChain } from "./useChain";

/** Children render only once a wallet is connected on Base Sepolia. */
export function ChainGate({ children, what = "use this console" }: { children: React.ReactNode; what?: string }) {
  const { isConnected, wrongChain } = useChain();
  const { switchChain, isPending } = useSwitchChain();
  const restoring = useWalletRestoring();
  const saved = useStore((s) => s.walletAddress);
  if (!isConnected && saved && restoring)
    return (
      <Card className="flex items-center gap-3 p-6 text-sm text-ink/70">
        <IconLoader2 className="size-5 animate-spin text-[#1F5B3A]" /> Reconnecting your wallet…
      </Card>
    );
  if (!isConnected && saved)
    return (
      <Card className="flex flex-col items-start gap-4 p-6">
        <p className="flex items-center gap-2 font-semibold"><IconPlugConnected className="size-5 text-[#1F5B3A]" /> Unlock your wallet to {what}.</p>
        <p className="text-sm text-ink/60">You&apos;re still signed in as {shortHex(saved)}, but your wallet isn&apos;t answering. Unlock it (or open it), then continue.</p>
        <WalletButton />
      </Card>
    );
  if (!isConnected)
    return (
      <Card className="flex flex-col items-start gap-4 p-6">
        <p className="flex items-center gap-2 font-semibold"><IconPlugConnected className="size-5 text-[#1F5B3A]" /> Connect your wallet to {what}.</p>
        <p className="text-sm text-ink/60">Every action here is a transaction signed by your own wallet on Base Sepolia. MineNet never holds your keys.</p>
        <WalletButton />
      </Card>
    );
  if (wrongChain)
    return (
      <Card className="flex flex-col items-start gap-3 p-6">
        <p className="font-semibold">Your wallet is on another network.</p>
        <button onClick={() => switchChain({ chainId: CHAIN_ID })} disabled={isPending} className="rounded-full bg-[#1F5B3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary">
          {isPending ? "Switching…" : "Switch to Base Sepolia"}
        </button>
      </Card>
    );
  return <>{children}</>;
}

/** A titled card holding one on-chain action. */
export function Panel({ title, hint, children, icon }: { title: string; hint?: React.ReactNode; children: React.ReactNode; icon?: Parameters<typeof CardTitle>[0]["icon"] }) {
  return (
    <Card className="p-5">
      <CardTitle icon={icon}>{title}</CardTitle>
      {hint && <p className="mt-1 text-sm text-ink/60">{hint}</p>}
      <div className="mt-4">{children}</div>
    </Card>
  );
}

/** A labelled input. */
export function In({ label, hint, className = "", ...p }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className={`grid gap-1.5 text-sm ${className}`}>
      <span className="font-medium text-ink/80">{label}</span>
      <input {...p} className={inputClass} />
      {hint && <span className="text-xs text-ink/50">{hint}</span>}
    </label>
  );
}
/** "DEFAULT_ADMIN" → "Default admin"; short acronyms (RMB, BNR) and other text stay as they are. */
const humanize = (v: string) => (/^[A-Z][A-Z0-9_]{4,}$/.test(v) ? (v.charAt(0) + v.slice(1).toLowerCase()).replace(/_/g, " ") : v);

/** A labelled dropdown (MineNet's menu, not the browser's). Options are values, or [value, label] pairs. */
export function Sel({ label, options, className = "", name, value, defaultValue, onChange, required, disabled }: {
  label: string;
  options: (string | [string, string])[];
  className?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (e: { target: { value: string; name?: string } }) => void;
  required?: boolean;
  disabled?: boolean;
}) {
  return (
    <div className={`grid gap-1.5 text-sm ${className}`}>
      <span className="font-medium text-ink/80">{label}</span>
      <Select aria-label={label} name={name} value={value} defaultValue={defaultValue} onChange={onChange} required={required} disabled={disabled}>
        {options.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{humanize(o)}</option>))}
      </Select>
    </div>
  );
}

/** Submit button that shows the pending transaction. */
export function Go({ children, busy, disabled }: { children: React.ReactNode; busy?: boolean; disabled?: boolean }) {
  return (
    <button type="submit" disabled={busy || disabled} className="inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary disabled:opacity-50">
      {busy && <IconLoader2 className="size-4 animate-spin" />} {children}
    </button>
  );
}

/** Largest file per upload: the API runs on Vercel Functions, whose request bodies are capped at 4.5 MB. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

/** Files to pin to IPFS with the action, each tagged with its document type. */
export type PickedFile = { file: File; docType: string };
export function FilePicker({ value, onChange, docType, label = "Documents", required }: { value: PickedFile[]; onChange: (f: PickedFile[]) => void; docType: string; label?: string; required?: boolean }) {
  return (
    <div className="grid gap-1.5 text-sm">
      <span className="font-medium text-ink/80">{label}{required && " *"}</span>
      <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-gray-300 px-4 py-3 text-ink/70 hover:bg-page">
        <IconPaperclip className="size-4" /> Add files (PDF, images, CSV…)
        <input
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? []);
            const tooBig = picked.filter((f) => f.size > MAX_UPLOAD_BYTES);
            if (tooBig.length) toast(`${tooBig.map((f) => f.name).join(", ")}: over ${MAX_UPLOAD_BYTES / 1024 / 1024} MB. Compress or split it.`, "error");
            onChange([...value, ...picked.filter((f) => f.size <= MAX_UPLOAD_BYTES).map((file) => ({ file, docType }))]);
            e.target.value = "";
          }}
        />
      </label>
      {value.map((f, i) => (
        <span key={i} className="flex items-center justify-between rounded-lg bg-page px-3 py-1.5 text-xs">
          <span className="flex items-center gap-2"><IconFileText className="size-4" /> {f.file.name} · {(f.file.size / 1024).toFixed(0)} KB</span>
          <button type="button" aria-label="Remove" onClick={() => onChange(value.filter((_, j) => j !== i))}><IconX className="size-4" /></button>
        </span>
      ))}
      <span className="text-xs text-ink/50">Up to {MAX_UPLOAD_BYTES / 1024 / 1024} MB per file. Encrypted, then pinned to IPFS. Only the anchor (a hash) goes on-chain.</span>
    </div>
  );
}

export const TxLink = ({ hash }: { hash: string }) => (
  <a href={txUrl(hash)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-mono text-xs text-[#1F5B3A] hover:underline">{shortHex(hash)} <IconExternalLink className="size-3.5" /></a>
);

/** Banner when IPFS document storage (the API) isn't configured. */
export function StorageNotice() {
  if (API_URL) return null;
  return <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">Document storage is not configured (NEXT_PUBLIC_API_URL), so actions that need documents are unavailable.</p>;
}

/**
 * The files behind an on-chain hash: resolves the IPFS manifest, checks it
 * against the hash, and previews each file in the app (private files after the
 * wallet signs in to the API).
 */
export function EvidenceFiles({ anchor, compact, initialOpen }: { anchor?: string | null; compact?: boolean; initialOpen?: number }) {
  const empty = !anchor || /^0x0+$/.test(anchor);
  const { data, isLoading, error } = useQuery({ queryKey: ["evidence", anchor], queryFn: () => resolveEvidence(anchor!), enabled: !empty && Boolean(API_URL), staleTime: 60_000, retry: 0 });
  const [open, setOpen] = useState<number | null>(initialOpen ?? null);
  if (empty) return <span className="text-ink/40">—</span>;
  if (!API_URL) return <span className="font-mono text-xs">{shortHex(anchor)}</span>;
  if (isLoading) return <span className="text-xs text-ink/50">Loading documents…</span>;
  if (error || !data) return <span className="font-mono text-xs text-ink/50" title={error ? explain(error) : ""}>{shortHex(anchor)} · not found on IPFS</span>;
  // Private form details are stored as one more encrypted file, after the uploads.
  const files = [...(data.manifest?.files ?? []), ...(data.manifest?.dataFile ? [{ ...data.manifest.dataFile, name: data.manifest.dataFile.name ?? "Form details" }] : [])];
  return (
    <div className={`grid gap-1.5 ${compact ? "" : "text-sm"}`}>
      <span className="flex flex-wrap items-center gap-2">
        {data.verified ? <StatusBadge tone="success" icon={IconShieldCheck}>Matches chain</StatusBadge> : <StatusBadge tone="pending">Unverified</StatusBadge>}
        {data.gatewayUrl && <a href={data.gatewayUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-[#1F5B3A] hover:underline">IPFS manifest <IconExternalLink className="size-3.5" /></a>}
      </span>
      {files.length === 0 && <span className="text-xs text-ink/50">No files, data only.</span>}
      {files.map((f, i) => (
        <button key={i} type="button" onClick={() => setOpen(i)} className="flex items-center gap-2 text-left text-xs text-[#1F5B3A] hover:underline">
          <IconEye className="size-4" /> {f.name ?? f.docType ?? `File ${i + 1}`} {f.mimeType && <span className="text-ink/45">· {f.mimeType}</span>}
        </button>
      ))}
      {open !== null && <FilePreview anchor={anchor} index={open} name={files[open]?.name ?? files[open]?.docType ?? `File ${open + 1}`} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** Fetches one file from IPFS through the API (verified, decrypted) and shows it. */
export function FilePreview({ anchor, index, name, onClose }: { anchor: string; index: number; name: string; onClose: () => void }) {
  const { token, ensure } = useApiSession();
  const [blob, setBlob] = useState<{ url: string; type: string; text?: string } | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    let url = "";
    let live = true;
    (async () => {
      try {
        const t = token ?? (await ensure());
        const b = await evidenceFile(t, anchor, index);
        url = URL.createObjectURL(b);
        // Text is shown as text, never rendered: an uploaded HTML or SVG file can't run here.
        const text = b.type.startsWith("text/") || b.type === "application/json" ? (await b.text()).slice(0, 200_000) : undefined;
        if (live) setBlob({ url, type: b.type, text });
      } catch (e) {
        if (live) setErr(explain(e));
      }
    })();
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetch once per file
  }, [anchor, index]);

  return (
    <Modal title={name} subtitle="Fetched from IPFS, checked against its hash and decrypted for you." onClose={onClose} width={900}>
      {err ? (
        <p className="text-sm text-danger">{err}</p>
      ) : !blob ? (
        <p className="flex items-center gap-2 text-sm text-ink/60"><IconLoader2 className="size-4 animate-spin" /> Loading…</p>
      ) : blob.type.startsWith("image/") ? (
        // eslint-disable-next-line @next/next/no-img-element -- blob URL
        <img src={blob.url} alt={name} className="max-h-[70vh] w-full object-contain" />
      ) : blob.type === "application/pdf" ? (
        <iframe src={blob.url} title={name} className="h-[70vh] w-full rounded-lg border border-gray-200" />
      ) : blob.text !== undefined ? (
        <pre className="max-h-[70vh] overflow-auto whitespace-pre-wrap break-words rounded-lg border border-gray-200 bg-gray-50 p-4 font-mono text-xs">{blob.text}</pre>
      ) : (
        <p className="text-sm">No in-app preview for {blob.type || "this file type"}.</p>
      )}
      {blob && (
        <a href={blob.url} download={name} className="mt-3 inline-flex items-center gap-1 text-sm text-[#1F5B3A] hover:underline" onClick={() => toast("Download started", "info")}>
          <IconCheck className="size-4" /> Download
        </a>
      )}
    </Modal>
  );
}

/* --------------------------------------------------- who am I on-chain */

export type Me = {
  account: { roleNames: string[]; suspended: boolean; organization: { id: string; roleName: string | null; registered: boolean } | null } | null;
  workers: { id: string; active: boolean; site: { id: string } | null; organization: { id: string } }[];
  managerOf: { id: string }[];
  inspectorOf: { id: string }[];
};
/** The connected wallet's roles, organisation and site seats (subgraph). */
export function useMe() {
  const { address } = useChain();
  const q = useSubgraph<Me>(
    ["me", address],
    `query($id: ID!, $w: Bytes!) {
      account(id: $id) { roleNames suspended organization { id roleName registered } }
      workers(where: { wallet: $w }) { id active site { id } organization { id } }
      managerOf: sites(where: { manager_: { wallet: $w } }) { id }
      inspectorOf: sites(where: { inspector_: { wallet: $w } }) { id }
    }`,
    { id: address ?? "", w: address ?? "0x" },
    { enabled: Boolean(address), refetchMs: 15_000 },
  );
  const roles = q.data?.account?.roleNames ?? [];
  return { ...q, address, roles, has: (r: string) => roles.includes(r), orgId: q.data?.account?.organization?.id ?? q.data?.workers[0]?.organization.id ?? null };
}
