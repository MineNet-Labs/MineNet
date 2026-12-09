"use client";

import Link from "next/link";
import { IconArrowRight } from "@tabler/icons-react";
import { Card, PageHeader, StatCard } from "@/components/ui";
import { OrgGate } from "@/components/chain/HrShell";
import { CRUMB } from "@/components/warehouse/common";
import { useSubgraph } from "@/lib/subgraph";
import { IconBox, IconClock, IconAlertTriangle, IconCircleCheck } from "@tabler/icons-react";

type Lot = { id: string; customsStatus: string; customsHold: boolean; frozen: boolean };

/** Warehouse overview, read live from the chain. */
export default function WarehouseHome() {
  return (
    <div className="space-y-5">
      <PageHeader crumb={CRUMB} title="Warehouse overview" subtitle="Lots in your custody on-chain: receipts, check-in and check-out weights, holds and storage billing, each signed by your wallet." />
      <OrgGate what="run the warehouse">{(me) => <Body org={me.orgId} me={me.address.toLowerCase()} />}</OrgGate>
    </div>
  );
}

function Body({ org, me }: { org: string; me: string }) {
  const { data } = useSubgraph<{ lots: Lot[] }>(["warehouse-home", org, me], `query($org: String!, $me: String!) { lots(first: 1000, where: { custodian_: { organization: $org }, status_not: "CONSUMED" }) { id customsStatus customsHold frozen } }`, { org, me }, { refetchMs: 30_000 });
  const lots = data?.lots ?? [];
  const cards = [
    { label: "Lots held", value: lots.length, note: "in your custody", icon: IconBox, tone: "green" as const },
    { label: "Frozen", value: lots.filter((l) => l.frozen).length, note: "flagged, cannot move", icon: IconAlertTriangle, tone: "orange" as const },
    { label: "In customs", value: lots.filter((l) => l.customsStatus !== "NONE").length, note: "declared or released", icon: IconClock, tone: "violet" as const },
    { label: "On customs hold", value: lots.filter((l) => l.customsHold).length, note: "cannot be released", icon: IconCircleCheck, tone: "gray" as const },
  ];
  return (
    <>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => <StatCard key={c.label} deltaDir="none" icon={c.icon} tone={c.tone} label={c.label} value={data ? c.value : "…"} delta="" note={c.note} />)}
      </div>
      <Card className="p-5">
        <ul className="divide-y divide-gray-100 text-sm">
          {[["/warehouse/receiving", "Receive and check in lots"], ["/warehouse/stock", "Stock in custody"], ["/warehouse/releases", "Release lots"], ["/warehouse/discrepancies", "Discrepancy flags"], ["/warehouse/billing", "Storage billing"]].map(([href, text]) => <li key={href}><Link href={href} className="flex items-center justify-between py-2.5 hover:text-[#1F5B3A]">{text}<IconArrowRight className="size-4" /></Link></li>)}
        </ul>
      </Card>
    </>
  );
}
