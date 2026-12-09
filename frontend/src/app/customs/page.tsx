"use client";

import Link from "next/link";
import { IconArrowRight } from "@tabler/icons-react";
import { Card, PageHeader, StatCard } from "@/components/ui";
import { OrgGate } from "@/components/chain/HrShell";
import { CRUMB } from "@/components/customs/common";
import { useSubgraph } from "@/lib/subgraph";
import { IconBox, IconClock, IconAlertTriangle, IconCircleCheck } from "@tabler/icons-react";

type Lot = { id: string; customsStatus: string; customsHold: boolean; frozen: boolean };

/** Customs overview, read live from the chain. */
export default function CustomsHome() {
  return (
    <div className="space-y-5">
      <PageHeader crumb={CRUMB} title="Customs overview" subtitle="Mineral exports through customs on-chain: declarations, releases, holds and border exits, each signed by your wallet." />
      <OrgGate what="work customs">{(me) => <Body org={me.orgId} me={me.address.toLowerCase()} />}</OrgGate>
    </div>
  );
}

function Body({ org, me }: { org: string; me: string }) {
  const { data } = useSubgraph<{ lots: Lot[] }>(["customs-home", org, me], `query($org: String!, $me: String!) { lots(first: 1000, where: { customsStatus_not: "NONE" }) { id customsStatus customsHold frozen } }`, { org, me }, { refetchMs: 30_000 });
  const lots = data?.lots ?? [];
  const cards = [
    { label: "Declared", value: lots.filter((l) => l.customsStatus === "DECLARED").length, note: "awaiting release", icon: IconClock, tone: "orange" as const },
    { label: "Released", value: lots.filter((l) => l.customsStatus === "RELEASED").length, note: "awaiting border exit", icon: IconBox, tone: "violet" as const },
    { label: "Exited", value: lots.filter((l) => l.customsStatus === "EXITED").length, note: "left the country", icon: IconCircleCheck, tone: "green" as const },
    { label: "On hold", value: lots.filter((l) => l.customsHold).length, note: "being checked", icon: IconAlertTriangle, tone: "gray" as const },
  ];
  return (
    <>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => <StatCard key={c.label} deltaDir="none" icon={c.icon} tone={c.tone} label={c.label} value={data ? c.value : "…"} delta="" note={c.note} />)}
      </div>
      <Card className="p-5">
        <ul className="divide-y divide-gray-100 text-sm">
          {[["/customs/consignments", "Declare and release consignments"], ["/customs/certificates", "Check certificates and royalty receipts"], ["/customs/exit", "Record border exits"], ["/customs/audit", "Holds and flags"], ["/customs/tags", "Scan tags"]].map(([href, text]) => <li key={href}><Link href={href} className="flex items-center justify-between py-2.5 hover:text-[#1F5B3A]">{text}<IconArrowRight className="size-4" /></Link></li>)}
        </ul>
      </Card>
    </>
  );
}
