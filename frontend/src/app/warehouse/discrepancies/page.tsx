"use client";

import Link from "next/link";
import { Card, Empty, PageHeader, StatusBadge } from "@/components/ui";
import { EvidenceFiles } from "@/components/chain/ChainUI";
import { OrgGate } from "@/components/chain/HrShell";
import { CRUMB } from "@/components/warehouse/common";
import { fmtDateTime, humanize, shortHex, useSubgraph } from "@/lib/subgraph";

type Flag = { id: string; raisedBy: string; evidenceHash: string; status: string; raisedAt: string; resolvedAt: string | null };

/** Discrepancy flags on the warehouse's lots: raised automatically by off-reference weights, resolved by the regulator. */
export default function WarehouseDiscrepanciesPage() {
  return (
    <div className="space-y-5">
      <PageHeader crumb={CRUMB} title="Discrepancies" subtitle="When a check-in or check-out weight is too far from the reference, the contract flags and freezes the lot. Only the regulator resolves a flag; attach your evidence to the checkpoint." />
      <OrgGate what="see discrepancies">{(me) => <Flags org={me.orgId} />}</OrgGate>
    </div>
  );
}

function Flags({ org }: { org: string }) {
  const { data } = useSubgraph<{ lots: { id: string; mineralName: string | null; flags: Flag[] }[] }>(
    ["wh-flags", org],
    `query($org: String!) { lots(first: 500, where: { custodian_: { organization: $org } }) { id mineralName flags(orderBy: raisedAt, orderDirection: desc) { id raisedBy evidenceHash status raisedAt resolvedAt } } }`,
    { org },
    { refetchMs: 20_000 },
  );
  const rows = (data?.lots ?? []).flatMap((l) => l.flags.map((f) => ({ ...f, lot: l })));
  return (
    <Card className="overflow-x-auto px-2 py-4">
      {!data ? <p className="px-3 text-sm text-ink/60">Reading flags…</p> : rows.length === 0 ? <Empty>No discrepancies on the lots you hold.</Empty> : (
        <table className="w-full text-left text-sm">
          <thead className="bg-head"><tr>{["Flag", "Lot", "Raised by", "Raised", "Evidence", "Status"].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((f) => (
              <tr key={f.id} className="border-b border-gray-100 last:border-0">
                <td className="px-3 py-3 font-medium">#{f.id}</td>
                <td className="px-3"><Link href={`/explorer/lot/${f.lot.id}`} className="underline">Lot #{f.lot.id}</Link> {humanize(f.lot.mineralName)}</td>
                <td className="px-3 font-mono text-xs">{shortHex(f.raisedBy)}</td>
                <td className="px-3">{fmtDateTime(f.raisedAt)}</td>
                <td className="px-3">{/^0x0+$/.test(f.evidenceHash) ? "—" : <EvidenceFiles anchor={f.evidenceHash} compact />}</td>
                <td className="px-3"><StatusBadge tone={f.status === "OPEN" ? "danger" : "success"}>{humanize(f.status)}</StatusBadge></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}
