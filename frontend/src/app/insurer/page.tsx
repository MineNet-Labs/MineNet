"use client";

import Link from "next/link";
import { IconArrowRight, IconBuildingBank, IconInbox, IconUmbrella, IconX } from "@tabler/icons-react";
import { FirstTimeGate } from "@/components/FirstTimeGate";
import { Card, PageHeader, StatCard } from "@/components/ui";
import { OrgGate } from "@/components/chain/HrShell";
import { useSubgraph } from "@/lib/subgraph";

/** Insurer overview, read live from LotFinance covers and loans on-chain. */
export default function InsurerHome() {
  return (
    <FirstTimeGate portal="insurer">
      <div className="space-y-5">
        <PageHeader title="Overview" subtitle="Lot cover requests to bind, policies in force and loans against lots, read from the chain." />
        <OrgGate what="see your book">{(me) => <Body org={me.orgId} />}</OrgGate>
      </div>
    </FirstTimeGate>
  );
}

function Body({ org }: { org: string }) {
  const { data } = useSubgraph<{ covers: { status: string }[]; loans: { status: string }[] }>(
    ["insurer-home", org],
    `query($org: String!) { covers(first: 1000, where: { insurer_: { organization: $org } }) { status } loans(first: 1000, where: { lender_: { organization: $org } }) { status } }`,
    { org },
    { refetchMs: 30_000 },
  );
  const n = (rows: { status: string }[] | undefined, s: string[]) => (rows ?? []).filter((r) => s.includes(r.status)).length;
  const cards = [
    { label: "Cover requests", value: n(data?.covers, ["REQUESTED"]), note: "waiting for you", icon: IconInbox, tone: "orange" as const },
    { label: "Policies bound", value: n(data?.covers, ["BOUND"]), note: "on lot passports", icon: IconUmbrella, tone: "green" as const },
    { label: "Declined or withdrawn", value: n(data?.covers, ["DECLINED", "CANCELLED"]), note: "closed requests", icon: IconX, tone: "gray" as const },
    { label: "Loans", value: n(data?.loans, ["REQUESTED", "ACTIVE"]), note: "requested or active", icon: IconBuildingBank, tone: "violet" as const },
  ];
  return (
    <>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => <StatCard key={c.label} deltaDir="none" icon={c.icon} tone={c.tone} label={c.label} value={data ? c.value : "…"} delta="" note={c.note} />)}
      </div>
      <Card className="p-5">
        <ul className="divide-y divide-gray-100 text-sm">
          {[["/insurer/requests", "Bind or decline cover requests"], ["/insurer/policies", "Policies"], ["/insurer/lending", "Loans against lots"], ["/insurer/clients", "Clients"]].map(([href, text]) => <li key={href}><Link href={href} className="flex items-center justify-between py-2.5 hover:text-[#1F5B3A]">{text}<IconArrowRight className="size-4" /></Link></li>)}
        </ul>
      </Card>
    </>
  );
}
