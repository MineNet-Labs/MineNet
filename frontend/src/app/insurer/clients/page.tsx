"use client";

import { Card, Empty, PageHeader } from "@/components/ui";
import { OrgGate } from "@/components/chain/HrShell";
import { shortHex, useSubgraph } from "@/lib/subgraph";

/** Clients: the companies that asked the insurer for cover on-chain. */
export default function InsurerClientsPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Clients" subtitle="Companies that requested or hold cover with you on-chain. Only registered, unsuspended companies can request cover." />
      <OrgGate what="see clients">{(me) => <Body org={me.orgId} />}</OrgGate>
    </div>
  );
}

function Body({ org }: { org: string }) {
  const { data } = useSubgraph<{ covers: { status: string; holder: { id: string; organization: { id: string } | null } }[] }>(
    ["insurer-clients", org],
    `query($org: String!) { covers(first: 1000, where: { insurer_: { organization: $org } }) { status holder { id organization { id } } } }`,
    { org },
    { refetchMs: 30_000 },
  );
  const map = new Map<string, { requested: number; bound: number; wallets: Set<string> }>();
  for (const c of data?.covers ?? []) {
    const k = c.holder.organization?.id ?? c.holder.id;
    const r = map.get(k) ?? { requested: 0, bound: 0, wallets: new Set<string>() };
    r.requested++; if (c.status === "BOUND") r.bound++; r.wallets.add(c.holder.id);
    map.set(k, r);
  }
  return (
    <Card className="overflow-x-auto px-2 py-4">
      {!data ? <p className="px-3 text-sm text-ink/60">Reading…</p> : map.size === 0 ? <Empty>No clients yet.</Empty> : (
        <table className="w-full text-left text-sm">
          <thead className="bg-head"><tr>{["Company", "Wallets", "Requests", "Bound"].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {[...map.entries()].map(([k, r]) => (
              <tr key={k} className="border-b border-gray-100 last:border-0">
                <td className="px-3 py-3 font-mono text-xs">{shortHex(k)}</td>
                <td className="px-3 font-mono text-xs">{[...r.wallets].map(shortHex).join(", ")}</td>
                <td className="px-3">{r.requested}</td>
                <td className="px-3">{r.bound}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}
