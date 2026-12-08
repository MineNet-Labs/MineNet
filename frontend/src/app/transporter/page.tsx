"use client";

import Link from "next/link";
import { IconAlertTriangle, IconArrowRight, IconPackage, IconRoute, IconTruckDelivery } from "@tabler/icons-react";
import { Card, PageHeader, StatCard } from "@/components/ui";
import { Withdrawals } from "@/components/chain/CompanyOrders";
import { OrgGate } from "@/components/chain/HrShell";
import { CRUMB } from "@/components/transporter/common";
import { useSubgraph } from "@/lib/subgraph";

/** The transport company's day from the chain: trips by stage, problems, earnings. */
export default function TransporterHome() {
  return (
    <>
      <PageHeader crumb={CRUMB} title="Your trips" subtitle="Shipments booked to your company on-chain. Pickup, checkpoints, arrival and problems are signed by your wallet; custody moves on the lot passports." />
      <OrgGate what="see your trips">{(me) => <Body org={me.orgId} me={me.address} />}</OrgGate>
    </>
  );
}

function Body({ org, me }: { org: string; me: `0x${string}` }) {
  const { data } = useSubgraph<{ shipments: { id: string; status: string; onHold: boolean; exceptionCount: number }[] }>(
    ["carrier-home", org],
    `query($org: String!) { shipments(first: 500, where: { carrier_: { organization: $org } }) { id status onHold exceptionCount } }`,
    { org },
    { refetchMs: 20_000 },
  );
  const s = data?.shipments ?? [];
  const n = (st: string) => s.filter((x) => x.status === st).length;
  const links = [
    { href: "/transporter/pickup", text: `${n("CREATED")} waiting for pickup` },
    { href: "/transporter/transit", text: `${n("IN_TRANSIT")} on the road` },
    { href: "/transporter/incidents", text: `${s.filter((x) => x.onHold).length} on hold` },
    { href: "/transporter/contracts", text: "Haulage contracts" },
  ];
  return (
    <>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard deltaDir="none" icon={IconPackage} tone="orange" label="Waiting for pickup" value={data ? n("CREATED") : "…"} delta="" note="booked to you" />
        <StatCard deltaDir="none" icon={IconRoute} tone="violet" label="In transit" value={data ? n("IN_TRANSIT") : "…"} delta="" note="on the road" />
        <StatCard deltaDir="none" icon={IconTruckDelivery} tone="green" label="Delivered" value={data ? n("DELIVERED") + n("ARRIVED") : "…"} delta="" note="arrived or confirmed" />
        <StatCard deltaDir="none" icon={IconAlertTriangle} tone="gray" label="With problems" value={data ? s.filter((x) => x.exceptionCount > 0 || x.onHold).length : "…"} delta="" note="exceptions or holds" />
      </div>
      <Card className="p-5">
        <ul className="divide-y divide-gray-100 text-sm">
          {links.map((l) => <li key={l.href}><Link href={l.href} className="flex items-center justify-between py-2.5 hover:text-[#1F5B3A]">{l.text}<IconArrowRight className="size-4" /></Link></li>)}
        </ul>
      </Card>
      <Withdrawals me={me} from={["b2b", "services"]} />
    </>
  );
}
