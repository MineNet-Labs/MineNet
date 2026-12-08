"use client";

import Link from "next/link";
import { useState } from "react";
import { IconBox, IconLock, IconPlus, IconTag } from "@tabler/icons-react";
import { Card, Empty, PageHeader, StatCard, StatusBadge } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { HrGate } from "@/components/chain/HrShell";
import { openForm } from "@/components/FormHost";
import { fmtGrams, fmtTime, humanize, useSubgraph } from "@/lib/subgraph";

type Lot = { id: string; mineralName: string | null; quantity: string; status: string; siteQc: string | null; frozen: boolean; escrowLocked: boolean; registeredAt: string; site: { id: string; district: string } | null; listings: { id: string }[]; loans: { id: string }[] };
const QUERY = `query($org: String!) { lots(first: 500, where: { owner_: { organization: $org } }, orderBy: registeredAt, orderDirection: desc) {
  id mineralName quantity status siteQc frozen escrowLocked registeredAt site { id district }
  listings(where: { status: "ACTIVE" }) { id } loans(where: { status: "ACTIVE" }) { id }
} }`;

/** The company's lots on-chain (LotPassport): status, site QC, sale and finance, with the lot actions. */
export default function MineralLotsPage() {
  return (
    <>
      <PageHeader title="Mineral lots" subtitle="Every lot your company owns on-chain, each with its digital passport. Lots are registered at the site from On-chain operations." />
      <HrGate what="see your lots">{(hr) => <Lots org={hr.org!} />}</HrGate>
    </>
  );
}

function Lots({ org }: { org: string }) {
  const [tab, setTab] = useState("All");
  const { data } = useSubgraph<{ lots: Lot[] }>(["miner-lots", org], QUERY, { org }, { refetchMs: 20_000 });
  const lots = data?.lots ?? [];
  const groups: Record<string, (l: Lot) => boolean> = {
    All: () => true,
    "For sale": (l) => l.listings.length > 0,
    "In escrow": (l) => l.escrowLocked,
    "Needs site QC": (l) => !l.siteQc || l.siteQc === "NONE",
  };
  const rows = lots.filter(groups[tab]);

  return (
    <>
      <div className="flex justify-end">
        <Link href="/miner/onchain" className="inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary"><IconPlus className="size-4" /> Register a lot</Link>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard deltaDir="none" icon={IconBox} tone="green" label="Lots owned" value={lots.length} delta="" note={fmtGrams(lots.reduce((n, l) => n + BigInt(l.quantity), BigInt(0)).toString())} />
        <StatCard deltaDir="none" icon={IconTag} tone="violet" label="Listed for sale" value={lots.filter((l) => l.listings.length).length} delta="" note="lots" />
        <StatCard deltaDir="none" icon={IconLock} tone="orange" label="In escrow or under lien" value={lots.filter((l) => l.escrowLocked || l.loans.length).length} delta="" note="lots" />
      </div>
      <Card className="pt-5">
        <div className="border-b border-gray-100 px-5">
          <Tabs value={tab} onChange={setTab} items={Object.keys(groups).map((k) => ({ key: k, label: k, count: lots.filter(groups[k]).length }))} />
        </div>
        <div className="overflow-x-auto px-2 py-4">
          {!data ? <p className="px-3 text-sm text-ink/60">Reading your lots…</p> : rows.length === 0 ? <Empty>{lots.length ? "No lots in this view." : "No lots on-chain yet."}</Empty> : (
            <table className="w-full text-left text-sm">
              <thead className="bg-head"><tr>{["Lot", "Mineral", "Quantity", "Site", "Site QC", "Status", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {rows.map((l) => (
                  <tr key={l.id} className="border-b border-gray-100 last:border-0">
                    <td className="px-3 py-3 font-medium"><Link href={`/miner/mineral-lots/${l.id}`} className="hover:underline">Lot #{l.id}</Link><span className="block text-xs font-normal text-ink/60">{fmtTime(l.registeredAt)}</span></td>
                    <td className="px-3">{humanize(l.mineralName)}</td>
                    <td className="px-3">{fmtGrams(l.quantity)}</td>
                    <td className="px-3">{l.site ? `#${l.site.id} · ${l.site.district}` : "—"}</td>
                    <td className="px-3">{humanize(l.siteQc)}</td>
                    <td className="px-3">
                      <span className="flex flex-wrap gap-1">
                        <StatusBadge tone="info">{humanize(l.status)}</StatusBadge>
                        {l.listings.length > 0 && <StatusBadge tone="success">Listed</StatusBadge>}
                        {l.escrowLocked && <StatusBadge tone="pending">In escrow</StatusBadge>}
                        {l.loans.length > 0 && <StatusBadge tone="pending">Lien</StatusBadge>}
                        {l.frozen && <StatusBadge tone="danger">Frozen</StatusBadge>}
                      </span>
                    </td>
                    <td className="px-3 text-right">
                      {!l.escrowLocked && !l.frozen && l.listings.length === 0 && <button onClick={() => openForm("sell", l.id)} className="text-xs font-medium text-[#1F5B3A] underline">Sell</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </>
  );
}
