"use client";

// After files are stored on IPFS, a panel lists each one with a link to view it
// (in the app, checked against its hash and decrypted) and its raw IPFS address.
// It stays until closed, so the links are there while the wallet is signing.

import { useSyncExternalStore } from "react";
import { IconCloudUpload, IconExternalLink, IconEye, IconX } from "@tabler/icons-react";
import { shortHex } from "@/lib/subgraph";

export type UploadReceipt = {
  id: number;
  anchor: string;
  kind: string;
  visibility: "PRIVATE" | "PUBLIC";
  manifestUrl: string | null;
  files: { name: string; cid: string | null; url: string | null }[];
};

let receipts: UploadReceipt[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (fn: () => void) => (listeners.add(fn), () => void listeners.delete(fn));
const snapshot = () => receipts;

/** Shows the files just stored for one action. */
export function showUploadReceipt(r: Omit<UploadReceipt, "id">) {
  receipts = [...receipts.slice(-2), { ...r, id: Date.now() + Math.random() }];
  emit();
}
const close = (id: number) => ((receipts = receipts.filter((r) => r.id !== id)), emit());

/** Mounted once for the whole app. */
export function UploadReceipts() {
  const list = useSyncExternalStore(subscribe, snapshot, snapshot);
  if (!list.length) return null;
  return (
    <div className="fixed bottom-4 left-4 z-[60] grid w-[min(420px,calc(100vw-2rem))] gap-3 print:hidden">
      {list.map((r) => (
        <div key={r.id} role="status" className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xl">
          <div className="flex items-start justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-semibold"><IconCloudUpload className="size-5 text-[#1F5B3A]" /> {r.files.length === 1 ? "File stored on IPFS" : `${r.files.length} files stored on IPFS`}</p>
            <button onClick={() => close(r.id)} aria-label="Close" className="text-ink/50 hover:text-ink"><IconX className="size-4" /></button>
          </div>
          <ul className="mt-3 grid gap-2">
            {r.files.map((f, i) => (
              <li key={i} className="rounded-xl bg-page px-3 py-2 text-sm">
                <p className="truncate font-medium" title={f.name}>{f.name}</p>
                {f.cid && <p className="truncate font-mono text-[11px] text-ink/50" title={f.cid}>{f.cid}</p>}
                <span className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  <a href={`/files/${r.anchor}?file=${i}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-[#1F5B3A] hover:underline"><IconEye className="size-3.5" /> View file</a>
                  {f.url && <a href={f.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#1F5B3A] hover:underline">IPFS link{r.visibility === "PRIVATE" ? " (encrypted)" : ""} <IconExternalLink className="size-3.5" /></a>}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink/55">
            {r.visibility === "PRIVATE" ? "Private files are encrypted before pinning: the IPFS link holds the encrypted copy; View file opens it readable after a wallet sign-in. " : "Public files open directly from IPFS. "}
            On-chain hash <span className="font-mono">{shortHex(r.anchor)}</span>
            {r.manifestUrl && <> · <a href={r.manifestUrl} target="_blank" rel="noopener noreferrer" className="text-[#1F5B3A] hover:underline">manifest</a></>}
          </p>
        </div>
      ))}
    </div>
  );
}
