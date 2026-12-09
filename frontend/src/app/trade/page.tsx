"use client";

import Link from "next/link";
import { useState } from "react";
import { IconArrowRight, IconBuildingStore, IconFileCertificate, IconHandStop, IconReceipt } from "@tabler/icons-react";
import { Card, Empty, StatCard } from "@/components/ui";
import { CompanyOrders, Withdrawals } from "@/components/chain/CompanyOrders";
import { OrgGate } from "@/components/chain/HrShell";
import { TradeHeader } from "@/components/trade/common";
import { useSubgraph } from "@/lib/subgraph";
import type { Address } from "viem";

type Overview = {
  listings: { id: string }[];
  buyRequests: { id: string }[];
  bought: { id: string; status: string; deliveredAt: string | null }[];
  sold: { id: string; status: string }[];
  a: { id: string; status: string; proposerSigned: boolean }[];
  b: { id: string; status: string; counterpartySigned: boolean }[];
};

/** Trade overview from the chain: what is live, what needs your signature, what you can withdraw. */
export default function TradeOverviewPage() {
  return (
    <div className="space-y-5">
      <TradeHeader title="Trade overview" subtitle="Your listings, buy requests, escrow orders and supply agreements, read live from the contracts." />
      <OrgGate what="see your trade">{(me) => <Body org={me.orgId} me={me.address} />}</OrgGate>
    </div>
  );
}

function Body({ org, me }: { org: string; me: Address }) {
  const [now] = useState(() => Math.floor(Date.now() / 1000));
  const { data } = useSubgraph<Overview>(
    ["trade-overview", org],
    `query($org: String!, $now: BigInt!) {
      listings(first: 300, where: { status: "ACTIVE", expiresAt_gt: $now, seller_: { organization: $org } }) { id }
      buyRequests(first: 300, where: { status: "OPEN", buyer_: { organization: $org } }) { id }
      bought: orders(first: 300, where: { buyer_: { organization: $org } }) { id status deliveredAt }
      sold: orders(first: 300, where: { seller_: { organization: $org } }) { id status }
      a: supplyAgreements(first: 200, where: { proposerOrg: $org }) { id status proposerSigned }
      b: supplyAgreements(first: 200, where: { counterpartyOrg: $org }) { id status counterpartySigned }
    }`,
    { org, now: String(now) },
    { refetchMs: 20_000 },
  );
  const open = (s: string) => s === "ACTIVE" || s === "DISPUTED" || s === "AWAITING_RETURN";
  const orders = [...(data?.bought ?? []), ...(data?.sold ?? [])];
  const agreements = [...(data?.a ?? []), ...(data?.b ?? [])];
  const todo = [
    ...(data?.bought ?? []).filter((o) => o.status === "ACTIVE" && o.deliveredAt).map((o) => ({ text: `Release payment for order #${o.id}`, href: `/trade/orders/${o.id}` })),
    ...(data?.sold ?? []).filter((o) => o.status === "DISPUTED").map((o) => ({ text: `Answer the dispute on order #${o.id}`, href: `/trade/orders/${o.id}` })),
    ...(data?.sold ?? []).filter((o) => o.status === "AWAITING_RETURN").map((o) => ({ text: `Name the return custodian for order #${o.id}`, href: `/trade/orders/${o.id}` })),
    ...(data?.b ?? []).filter((a) => a.status === "PROPOSED" && !a.counterpartySigned).map((a) => ({ text: `Review and sign agreement #${a.id}`, href: "/trade/contracts" })),
    ...(data?.a ?? []).filter((a) => a.status === "PROPOSED" && !a.proposerSigned).map((a) => ({ text: `Sign the new version of agreement #${a.id}`, href: "/trade/contracts" })),
  ];

  return (
    <>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard deltaDir="none" icon={IconBuildingStore} tone="green" label="Live listings" value={data?.listings.length ?? "…"} delta="" note="your lots for sale" />
        <StatCard deltaDir="none" icon={IconHandStop} tone="orange" label="Open buy requests" value={data?.buyRequests.length ?? "…"} delta="" note="yours" />
        <StatCard deltaDir="none" icon={IconReceipt} tone="violet" label="Orders in escrow" value={data ? orders.filter((o) => open(o.status)).length : "…"} delta="" note={`${orders.length} in total`} />
        <StatCard deltaDir="none" icon={IconFileCertificate} tone="gray" label="Active agreements" value={data ? agreements.filter((a) => a.status === "ACTIVE").length : "…"} delta="" note={`${agreements.filter((a) => a.status === "PROPOSED").length} proposed`} />
      </div>
      <Card className="p-5">
        <p className="mb-2 font-semibold">Needs you</p>
        {!data ? <p className="text-sm text-ink/60">Reading…</p> : todo.length === 0 ? <Empty>Nothing waiting for your signature.</Empty> : (
          <ul className="divide-y divide-gray-100 text-sm">
            {todo.map((t) => <li key={t.text}><Link href={t.href} className="flex items-center justify-between py-2.5 hover:text-[#1F5B3A]">{t.text}<IconArrowRight className="size-4" /></Link></li>)}
          </ul>
        )}
      </Card>
      <Withdrawals me={me} />
      <CompanyOrders org={org} detailBase="/trade/orders" />
    </>
  );
}
