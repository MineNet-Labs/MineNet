"use client";

import { useCallback, useState } from "react";
import { IconCircleCheck, IconCircleX, IconFingerprint, IconLink } from "@tabler/icons-react";
import { Card, CardTitle, Empty, PageHeader, StatusBadge, toast } from "@/components/ui";
import { TH } from "@/components/widgets";
import { CRUMB, siteNameOf, useRegulator } from "@/components/regulator/common";
import { simHash } from "@/lib/chain";
import { shortHash } from "@/lib/inspector";
import { PASSPORT_CONTRACT } from "@/lib/domain";
import { anchorIntact, fmtWhen, inspLogIntact, logVerification } from "@/lib/regulator";
import { useQueryParam } from "@/lib/useQueryParam";

/** Independent hash checks: recompute what the company shows today and compare with what it anchored. */
export default function LedgerPage() {
  const { state, anchors, ids } = useRegulator();
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [q, setQ] = useState("");
  useQueryParam("q", useCallback((v: string) => setQ(v.toLowerCase()), []));
  const decisions = state.inspLog.filter((l) => ids.has(l.siteId) && l.chain === "confirmed");
  const verify = (id: string, ok: boolean, ref: string, siteId: string) => {
    setChecked((c) => ({ ...c, [id]: ok }));
    logVerification(ref, siteId, ok);
    toast(ok ? `${ref}: record intact` : `${ref}: record was altered after anchoring`, ok ? "success" : "error");
  };
  const rows = anchors.filter((a) => !q || [a.id, a.ref, a.anchoredHash].some((v) => v.toLowerCase().includes(q)));
  const altered = Object.values(checked).filter((v) => !v).length;

  return (
    <>
      <PageHeader
        crumb={CRUMB}
        title="Blockchain Audit & Verification Ledger"
        subtitle="Verify that production totals, tag transfers and safety logs have not been changed since the company anchored them. You recompute the hash yourself; nothing depends on the company’s word."
        actions={
          <button
            onClick={() => {
              rows.forEach((a) => verify(a.id, anchorIntact(a), a.ref, a.siteId));
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white hover:bg-primary"
          >
            <IconFingerprint className="size-5" /> Verify all
          </button>
        }
      />

      {altered > 0 && <Card className="border-l-4 border-danger px-5 py-4 text-[15px]"><b className="text-danger">{altered} record(s) altered after anchoring.</b> Freeze the affected lots or open a compliance case before the audit.</Card>}

      <Card className="pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5">
          <CardTitle icon={IconLink} iconClass="text-[#1F5B3A]">Company records anchored on Base</CardTitle>
          <input value={q} onChange={(e) => setQ(e.target.value.toLowerCase())} placeholder="Reference or hash" aria-label="Filter records" className="h-10 w-56 rounded-full border border-gray-200 px-4 text-sm outline-none" />
        </div>
        <p className="px-5 pt-1 text-xs text-ink/55">Contract {PASSPORT_CONTRACT}</p>
        <div className="mt-4 overflow-x-auto">
          {rows.length === 0 ? <Empty>No anchored records.</Empty> : (
            <table className="w-full min-w-[1000px] text-left text-[15px]">
              <TH cols={["Record", "Company's record today", "Anchored hash", "Recomputed", "Result", ""]} />
              <tbody>
                {rows.map((a) => {
                  const now = simHash(a.payload);
                  const res = checked[a.id];
                  return (
                    <tr key={a.id} className="border-t border-gray-100 align-top">
                      <td className="px-3 py-3.5"><b className="font-medium">{a.ref}</b><span className="block text-xs text-ink/60">{a.kind} · {siteNameOf(state.sites, a.siteId)} · {fmtWhen(a.at)}</span></td>
                      <td className="max-w-[300px] px-3 py-3.5 font-mono text-xs break-all text-ink/75">{a.payload}</td>
                      <td className="px-3 py-3.5 font-mono text-xs">{shortHash(a.anchoredHash)}</td>
                      <td className="px-3 py-3.5 font-mono text-xs">{res === undefined ? "—" : shortHash(now)}</td>
                      <td className="px-3 py-3.5">{res === undefined ? <span className="text-sm text-ink/50">Not checked</span> : res ? <StatusBadge tone="success" icon={IconCircleCheck}>Intact</StatusBadge> : <StatusBadge tone="danger" icon={IconCircleX}>Altered</StatusBadge>}</td>
                      <td className="px-3 py-3.5 text-right"><button onClick={() => verify(a.id, anchorIntact(a), a.ref, a.siteId)} className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-page">Verify</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <div className="h-5" />
      </Card>

      <Card className="pt-5">
        <div className="px-5"><CardTitle icon={IconFingerprint}>Internal inspector sign-offs</CardTitle></div>
        <p className="px-5 pt-1 text-sm text-ink/65">Each approval by the company’s inspector carries a transaction hash you can recompute from its reference and time.</p>
        <div className="mt-4 overflow-x-auto">
          {decisions.length === 0 ? <Empty>No sign-offs in your districts.</Empty> : (
            <table className="w-full min-w-[760px] text-left text-[15px]">
              <TH cols={["Decision", "Reference", "Site", "Inspector", "Transaction", "Result"]} />
              <tbody>
                {decisions.slice(0, 12).map((l) => {
                  const ok = inspLogIntact(l);
                  return (
                    <tr key={l.id} className="border-t border-gray-100">
                      <td className="px-3 py-3.5">{l.action}<span className="block text-xs text-ink/60">{l.subject}</span></td>
                      <td className="px-3 py-3.5 font-medium">{l.ref}</td>
                      <td className="px-3 py-3.5">{siteNameOf(state.sites, l.siteId)}</td>
                      <td className="px-3 py-3.5">{l.by}</td>
                      <td className="px-3 py-3.5 font-mono text-xs">{shortHash(l.txHash)}</td>
                      <td className="px-3 py-3.5">{ok ? <StatusBadge tone="success" icon={IconCircleCheck}>Intact</StatusBadge> : <StatusBadge tone="danger" icon={IconCircleX}>Mismatch</StatusBadge>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <div className="h-5" />
      </Card>
    </>
  );
}
