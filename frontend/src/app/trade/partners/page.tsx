"use client";

import { Card, Empty } from "@/components/ui";
import { OrgGate } from "@/components/chain/HrShell";
import { TradeHeader } from "@/components/trade/common";
import { fmtTime, fmtUsd6, shortHex, useSubgraph } from "@/lib/subgraph";

type Side = { id: string; organization: { id: string; roleName: string | null } | null };
type Row = { org: string; kind: string | null; wallets: Set<string>; orders: number; value: bigint; agreements: number; last: number };

/** The companies you have actually traded with on-chain (orders and supply agreements). */
export default function TradePartnersPage() {
  return (
    <div className="space-y-5">
      <TradeHeader title="Buyers & sellers" subtitle="Every company you have traded with on-chain, from your orders and supply agreements. New partners join through their licensing authority, not by invitation." />
      <OrgGate what="see your partners">{(me) => <Partners org={me.orgId} />}</OrgGate>
    </div>
  );
}

function Partners({ org }: { org: string }) {
  const { data } = useSubgraph<{ bought: { amount: string; createdAt: string; seller: Side }[]; sold: { amount: string; createdAt: string; buyer: Side }[]; a: { createdAt: string; counterpartyOrg: { id: string } }[]; b: { createdAt: string; proposerOrg: { id: string } }[] }>(
    ["partners", org],
    `query($org: String!) {
      bought: orders(first: 500, where: { buyer_: { organization: $org } }) { amount createdAt seller { id organization { id roleName } } }
      sold: orders(first: 500, where: { seller_: { organization: $org } }) { amount createdAt buyer { id organization { id roleName } } }
      a: supplyAgreements(first: 300, where: { proposerOrg: $org }) { createdAt counterpartyOrg { id } }
      b: supplyAgreements(first: 300, where: { counterpartyOrg: $org }) { createdAt proposerOrg { id } }
    }`,
    { org },
  );
  const map = new Map<string, Row>();
  const row = (id: string, kind: string | null = null) => map.get(id) ?? map.set(id, { org: id, kind, wallets: new Set(), orders: 0, value: BigInt(0), agreements: 0, last: 0 }).get(id)!;
  for (const o of data?.bought ?? []) { const r = row(o.seller.organization?.id ?? o.seller.id, o.seller.organization?.roleName); r.wallets.add(o.seller.id); r.orders++; r.value += BigInt(o.amount); r.last = Math.max(r.last, Number(o.createdAt)); }
  for (const o of data?.sold ?? []) { const r = row(o.buyer.organization?.id ?? o.buyer.id, o.buyer.organization?.roleName); r.wallets.add(o.buyer.id); r.orders++; r.value += BigInt(o.amount); r.last = Math.max(r.last, Number(o.createdAt)); }
  for (const a of data?.a ?? []) { const r = row(a.counterpartyOrg.id); r.agreements++; r.last = Math.max(r.last, Number(a.createdAt)); }
  for (const a of data?.b ?? []) { const r = row(a.proposerOrg.id); r.agreements++; r.last = Math.max(r.last, Number(a.createdAt)); }
  const rows = [...map.values()].filter((r) => r.org !== org).sort((x, y) => y.last - x.last);

  return (
    <Card className="overflow-x-auto px-2 py-4">
      {!data ? <p className="px-3 text-sm text-ink/60">Reading your trades…</p> : rows.length === 0 ? <Empty>You have not traded with anyone on-chain yet.</Empty> : (
        <table className="w-full text-left text-sm">
          <thead className="bg-head"><tr>{["Company", "Type", "Wallets", "Orders", "Order value", "Agreements", "Last activity"].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.org} className="border-b border-gray-100 last:border-0">
                <td className="px-3 py-3 font-mono text-xs">{shortHex(r.org)}</td>
                <td className="px-3">{r.kind ? r.kind.charAt(0) + r.kind.slice(1).toLowerCase() : "—"}</td>
                <td className="px-3 font-mono text-xs">{[...r.wallets].map(shortHex).join(", ") || "—"}</td>
                <td className="px-3">{r.orders}</td>
                <td className="px-3">{fmtUsd6(r.value.toString())}</td>
                <td className="px-3">{r.agreements}</td>
                <td className="px-3">{fmtTime(String(r.last))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}
