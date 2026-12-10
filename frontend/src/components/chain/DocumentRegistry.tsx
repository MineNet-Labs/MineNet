"use client";

import { useState } from "react";
import { IconExternalLink, IconEye, IconFiles, IconLock, IconWorld } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { Card, Empty, Pagination, PrimaryButton, StatusBadge } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { TH } from "@/components/widgets";
import { ApiError, listEvidence, type EvidenceRow } from "@/lib/api";
import { humanize, shortHex } from "@/lib/subgraph";
import { FilePreview, TxLink } from "./ChainUI";
import { explain, useApiSession } from "./useChain";

const SHOWN = [
  { value: "", label: "On-chain and pending" },
  { value: "true", label: "Recorded on-chain" },
  { value: "false", label: "Not on-chain yet" },
] as const;

const size = (b: number | null) => (b == null ? "" : b < 1024 ? `${b} B` : b < 1024 * 1024 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);
const fileLabel = (f: EvidenceRow["files"][number]) => f.fileName ?? humanize(f.docType) ?? `File ${f.index + 1}`;

/**
 * Every document stored through MineNet that the signed-in wallet may read, newest first.
 * Regulators, auditors and admins read all of them; each file opens in place (fetched from
 * IPFS, checked against its hash, decrypted) and every opening is written to the access log.
 */
export function DocumentRegistry() {
  const { token, ensure } = useApiSession();
  const [page, setPage] = useState(1);
  const [anchored, setAnchored] = useState<"" | "true" | "false">("");
  const [open, setOpen] = useState<{ anchor: string; index: number; name: string } | null>(null);
  const [signing, setSigning] = useState(false);

  const q = useQuery({
    queryKey: ["evidence-registry", token, page, anchored],
    queryFn: () => listEvidence(token!, { page, anchored: anchored || undefined }),
    enabled: Boolean(token),
    refetchInterval: 30_000,
    retry: 0,
  });

  const signIn = async () => {
    setSigning(true);
    try {
      await ensure();
    } finally {
      setSigning(false);
    }
  };

  if (!token)
    return (
      <Card className="p-6">
        <p className="text-sm text-ink/70">Documents are encrypted on IPFS. Sign in with your wallet (a free signature, no transaction) to list them and open each file.</p>
        <PrimaryButton className="mt-4" icon={IconFiles} onClick={signIn} disabled={signing}>{signing ? "Waiting for your wallet…" : "Sign in to read documents"}</PrimaryButton>
      </Card>
    );

  const rows = q.data?.data ?? [];
  return (
    <Card className="pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5">
        <h2 className="text-lg font-semibold">Uploaded documents</h2>
        <div className="w-56">
          <Select size="sm" aria-label="Show" value={anchored} onChange={(e) => { setAnchored(e.target.value as typeof anchored); setPage(1); }}>
            {SHOWN.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </Select>
        </div>
      </div>
      {q.isLoading ? (
        <p className="px-5 py-6 text-sm text-ink/60">Loading documents…</p>
      ) : q.error ? (
        <div className="px-5 py-6 text-sm text-danger">
          {q.error instanceof ApiError && q.error.status === 401 ? "Your sign-in has expired. Reload the page and sign in again." : explain(q.error)}
        </div>
      ) : rows.length === 0 ? (
        <div className="px-5 pb-5 pt-4"><Empty>No documents stored yet.</Empty></div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-[15px]">
            <TH cols={["Stored", "What", "By wallet", "Files", "On-chain", ""]} />
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-gray-100 align-top">
                  <td className="px-3 py-3 text-sm whitespace-nowrap text-ink/70">{new Date(r.createdAt).toLocaleString()}</td>
                  <td className="px-3 py-3">
                    <div className="font-medium">{humanize(r.kind.replace(/[.-]/g, "_"))}</div>
                    <span className="mt-1 inline-flex items-center gap-1 text-xs text-ink/50">
                      {r.visibility === "PUBLIC" ? <><IconWorld className="size-3.5" /> Public</> : <><IconLock className="size-3.5" /> Encrypted</>}
                    </span>
                  </td>
                  <td className="px-3 py-3 font-mono text-xs" title={r.createdBy ?? ""}>{/^0x[0-9a-fA-F]{40}$/.test(r.createdBy ?? "") ? shortHex(r.createdBy) : r.createdBy ?? "—"}</td>
                  <td className="px-3 py-3">
                    {r.files.length === 0 ? (
                      <span className="text-xs text-ink/50">Details only, no files</span>
                    ) : (
                      <div className="grid gap-1">
                        {r.files.map((f) => (
                          <button key={f.index} type="button" onClick={() => setOpen({ anchor: r.anchorHash, index: f.index, name: fileLabel(f) })} className="flex items-center gap-1.5 text-left text-sm text-[#1F5B3A] hover:underline">
                            <IconEye className="size-4 shrink-0" /> <span className="break-all">{fileLabel(f)}</span>
                            {f.sizeBytes != null && <span className="text-xs whitespace-nowrap text-ink/45">· {size(f.sizeBytes)}</span>}
                          </button>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-3 text-sm">
                    {r.anchoredTxHash ? (
                      <div className="grid gap-1">
                        <StatusBadge tone="success">{r.anchoredFunction ? humanize(r.anchoredFunction.replace(/([a-z])([A-Z])/g, "$1_$2").toUpperCase()) : "Recorded"}</StatusBadge>
                        <TxLink hash={r.anchoredTxHash} />
                      </div>
                    ) : (
                      <StatusBadge tone="pending">Not on-chain yet</StatusBadge>
                    )}
                  </td>
                  <td className="px-3 py-3 text-sm">
                    <a href={`/files/${r.anchorHash}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#1F5B3A] hover:underline">Full view <IconExternalLink className="size-3.5" /></a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {q.data?.pager && q.data.pager.pages > 1 && (
        <div className="px-5 pt-4">
          <Pagination {...q.data.pager} onChange={setPage} noun="bundles" />
        </div>
      )}
      <div className="h-5" />
      {open && <FilePreview anchor={open.anchor} index={open.index} name={open.name} onClose={() => setOpen(null)} />}
    </Card>
  );
}
