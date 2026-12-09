"use client";

import { Card, Empty, PageHeader } from "@/components/ui";
import { OrgGate } from "@/components/chain/HrShell";
import { CRUMB } from "@/components/warehouse/common";
import { fmtGrams, shortHex, useSubgraph } from "@/lib/subgraph";

/** Depositors: the owners of the lots in the warehouse's custody, from the chain. */
export default function WarehouseDepositorsPage() {
  return (
    <div className="space-y-5">
      <PageHeader crumb={CRUMB} title="Depositors" subtitle="The companies whose lots you hold, read from the passports of the lots in your custody." />
      <OrgGate what="see depositors">{(me) => <Body org={me.orgId} />}</OrgGate>
    </div>
  );
}

function Body({ org }: { org: string }) {
  const { data } = useSubgraph<{ lots: { id: string; quantity: string; owner: { id: string; organization: { id: string } | null } }[] }>(
    ["wh-depositors", org],
    `query($org: String!) { lots(first: 1000, where: { custodian_: { organization: $org }, status_not: "CONSUMED" }) { id quantity owner { id organization { id } } } }`,
    { org },
    { refetchMs: 30_000 },
  );
  const map = new Map<string, { lots: number; grams: bigint; wallets: Set<string> }>();
  for (const l of data?.lots ?? []) {
    const k = l.owner.organization?.id ?? l.owner.id;
    const r = map.get(k) ?? { lots: 0, grams: BigInt(0), wallets: new Set<string>() };
    r.lots++; r.grams += BigInt(l.quantity); r.wallets.add(l.owner.id);
    map.set(k, r);
  }
  return (
    <Card className="overflow-x-auto px-2 py-4">
      {!data ? <p className="px-3 text-sm text-ink/60">Reading…</p> : map.size === 0 ? <Empty>No depositors: you hold no lots.</Empty> : (
        <table className="w-full text-left text-sm">
          <thead className="bg-head"><tr>{["Company", "Wallets", "Lots held", "Weight"].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {[...map.entries()].map(([k, r]) => (
              <tr key={k} className="border-b border-gray-100 last:border-0">
                <td className="px-3 py-3 font-mono text-xs">{shortHex(k)}</td>
                <td className="px-3 font-mono text-xs">{[...r.wallets].map(shortHex).join(", ")}</td>
                <td className="px-3">{r.lots}</td>
                <td className="px-3">{fmtGrams(r.grams.toString())}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}
