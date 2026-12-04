"use client";

import { FirstTimeGate } from "@/components/FirstTimeGate";

import Link from "next/link";
import { useState } from "react";
import { IconArrowRight, IconPlus } from "@tabler/icons-react";
import { Card, CardTitle, DateRange, MiniSelect, PrimaryButton, StatusBadge } from "@/components/ui";
import { AreaChart } from "@/components/ui/charts";
import { FOOTNOTE, GoLink, StatGrid, TradeHeader, TradeStat } from "@/components/trade/common";
import { RequestModal } from "@/components/trade/forms";
import { useStore } from "@/lib/store";
import { BUYER_ORG, ME_ORG, kgs, outstanding, pad2, usd } from "@/lib/trade";
import { daysUntil } from "@/lib/domain";
import { Split } from "@/components/Split";

const greet = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};

function TradeOverview() {
  const ws = useStore((s) => s.tradeWorkspace);
  return ws === "buyer" ? <BuyerOverview /> : <SellerOverview />;
}

function SellerOverview() {
  const s = useStore((x) => x);
  const mine = s.tradeListings.filter((l) => l.seller === ME_ORG);
  const live = mine.filter((l) => l.status === "Published");
  const availKg = mine.filter((l) => l.status === "Published" || l.status === "Reserved").reduce((n, l) => n + l.availableKg, 0);
  const lotsWithStock = new Set(mine.filter((l) => l.availableKg > 0 && (l.status === "Published" || l.status === "Reserved")).map((l) => l.lotId)).size;
  const openReq = s.buyerRequests.filter((r) => r.status !== "Closed" && !r.mine);
  const pendingOffers = s.tradeOffers.filter((o) => o.status === "Pending response" || o.status === "Countered");
  const expiring = pendingOffers.filter((o) => daysUntil(o.expires) <= 2);
  const activeContracts = s.contracts.filter((c) => ["Active", "Partially fulfilled", "Awaiting signatures", "In review", "Draft"].includes(c.status));
  const awaitingSig = s.contracts.filter((c) => c.status === "Awaiting signatures");
  const ordersOpen = s.orders.filter((o) => !["Completed", "Delivered"].includes(o.status));
  const readyAlloc = s.orders.filter((o) => o.status === "Confirmed");
  const owed = s.payments.reduce((n, p) => n + outstanding(p), 0);
  const overdue = s.payments.filter((p) => p.state === "Overdue");
  const completed = s.contracts.filter((c) => c.status === "Fulfilled").length;

  const actions = [
    ...s.tradeOffers.filter((o) => o.direction === "received" && o.status === "Pending response").map((o) => ({ text: `Respond to ${o.counterparty}'s ${o.versions.length > 1 ? "counteroffer" : "offer"}`, sub: `${o.id} • Expires ${o.expires}`, href: `/trade/offers/${o.id}` })),
    ...awaitingSig.filter((c) => !c.signed.seller).map((c) => ({ text: `Review the ${c.type.toLowerCase()} agreement`, sub: `${c.id} • Awaiting signatures`, href: `/trade/contracts/${c.id}` })),
    ...s.orders.filter((o) => o.status === "Partially fulfilled").map((o) => ({ text: "Confirm the final delivery milestone", sub: `${o.id} • Due ${o.due}`, href: `/trade/orders/${o.id}` })),
    ...overdue.map((p) => ({ text: `Follow up overdue ${p.milestone.toLowerCase()} payment`, sub: `${p.id} • ${usd(outstanding(p))}`, href: `/trade/payments?tab=Overdue` })),
  ];

  const recent = [
    ...s.tradeOffers.slice(0, 1).map((o) => ({ ref: o.id, partner: o.counterparty, mineral: o.mineral, value: o.qtyKg * o.priceKg, status: o.status === "Pending response" ? "Pending" : o.status, href: `/trade/offers/${o.id}` })),
    ...s.contracts.slice(0, 1).map((c) => ({ ref: c.id, partner: c.counterparty, mineral: c.mineral, value: c.totalUsd, status: c.status, href: `/trade/contracts/${c.id}` })),
    ...s.orders.slice(0, 1).map((o) => ({ ref: o.id, partner: o.buyer, mineral: o.mineral, value: o.totalUsd, status: o.status === "Partially fulfilled" ? "Partial fulfilment" : o.status, href: `/trade/orders/${o.id}` })),
  ];

  const demand = Object.entries(openReq.reduce<Record<string, { n: number; kg: number }>>((m, r) => ((m[r.mineral] = { n: (m[r.mineral]?.n ?? 0) + 1, kg: (m[r.mineral]?.kg ?? 0) + r.remainingKg }), m), {})).sort((a, b) => b[1].n - a[1].n || b[1].kg - a[1].kg);
  const allReqKg = openReq.reduce((n, r) => n + r.remainingKg, 0);
  const [top] = demand;

  return (
    <>
      <TradeHeader title={`${greet()}, Jean`} subtitle="Your commercial workspace, connected from mineral lot to settlement." actions={<><DateRange /><Link href="/trade/reports"><PrimaryButton icon={IconPlus}>View Reports</PrimaryButton></Link></>} />

      <StatGrid>
        <TradeStat href="/trade/listings" label="Active listings" value={pad2(live.length)} note={`↑ ${mine.filter((l) => l.created.startsWith("Nov") || l.created.startsWith("Sep")).length} published this month`} spark={[3, 4, 3, 5, 4, 6, 7]} />
        <TradeStat href="/trade/listings" tone="orange" label="Available quantity" value={kgs(availKg)} note={`Across ${lotsWithStock} eligible mineral lots`} spark={[2, 3, 2, 4, 5, 4, 6]} />
        <TradeStat href="/trade/requests" tone="violet" label="Incoming enquiries" value={pad2(openReq.length + pendingOffers.length)} note={`${pendingOffers.filter((o) => o.direction === "received").length} need your response`} spark={[2, 4, 3, 5, 4, 6, 5]} />
        <TradeStat href="/trade/offers" tone="red" label="Pending offers" value={pad2(pendingOffers.length)} note={`${expiring.length} expire in 48 hours`} spark={[2, 3, 2, 4, 3, 5, 6]} />
        <TradeStat href="/trade/contracts" tone="orange" label="Active contracts" value={pad2(activeContracts.length)} note={`${awaitingSig.length} awaiting signatures`} spark={[3, 3, 4, 5, 4, 6, 5]} />
        <TradeStat href="/trade/orders" label="Orders in progress" value={pad2(ordersOpen.length)} note={`${readyAlloc.length} ready for allocation`} spark={[2, 3, 3, 4, 3, 5, 6]} />
        <TradeStat href="/trade/payments" label="Outstanding payments" value={usd(owed)} note={`${overdue.length} obligations overdue`} spark={[4, 3, 5, 4, 6, 5, 7]} />
        <TradeStat href="/trade/reports/records" tone="violet" label="Completed trades" value={pad2(completed)} note={`${s.orders.filter((o) => o.status === "Completed").length} orders closed and settled`} spark={[2, 4, 3, 6, 5, 7, 6]} />
      </StatGrid>

      <Split cols="xl:grid-cols-[1fr_400px]">
        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <CardTitle action={<MiniSelect options={["Last 6 months", "Last 3 months"]} />}>Trading performance</CardTitle>
            <p className="mt-1 text-sm text-ink/60">Completed trade value · USD</p>
            <div className="mt-2">
              <AreaChart series={[{ name: "Trade value", color: "#F08A2C", values: s.tradeSeries.map((v) => v / 1000) }]} xLabels={["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"]} yTicks={[0, 50, 100, 150]} yMax={150} height={230} dots={false} unit="k USD" />
            </div>
          </Card>
          <Card className="p-5">
            <CardTitle>Recent commercial activity</CardTitle>
            <table className="mt-4 w-full text-left text-[13px]">
              <thead><tr className="text-ink/70">{["Reference", "Partner", "Mineral", "Value", "Status"].map((c) => <th key={c} className="pb-3 font-normal">{c}</th>)}</tr></thead>
              <tbody>
                {recent.map((r) => (
                  <tr key={r.ref}>
                    <td className="py-2"><Link href={r.href} className="hover:text-[#1F5B3A] hover:underline">{r.ref}</Link></td>
                    <td>{r.partner}</td><td>{r.mineral}</td><td>{usd(r.value)}</td><td className="text-accent">{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <GoLink href="/trade/reports/records" className="mt-4">View all commercial records</GoLink>
          </Card>
        </div>

        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <CardTitle action={actions.length ? <StatusBadge tone="pending">{actions.length} priorities</StatusBadge> : undefined}>Action required</CardTitle>
            <ul className="mt-4 space-y-4">
              {actions.slice(0, 4).map((a) => (
                <li key={a.sub}>
                  <Link href={a.href} className="group block">
                    <span className="flex items-center gap-2 text-sm font-medium group-hover:text-[#1F5B3A]">{a.text} <IconArrowRight className="size-4" /></span>
                    <span className="text-xs text-ink/60">{a.sub}</span>
                  </Link>
                </li>
              ))}
              {actions.length === 0 && <li className="text-sm text-ink/60">Nothing needs your attention.</li>}
            </ul>
          </Card>
          <Card className="p-5">
            <CardTitle>Demand signals</CardTitle>
            {top ? (
              <>
                <p className="mt-4 font-semibold">{top[0]} demand is leading your network</p>
                <p className="mt-2 text-sm text-ink/70">{openReq.length} open requests · {kgs(allReqKg)} requested</p>
                <ul className="mt-3 space-y-1 text-sm text-ink/70">
                  {demand.map(([m, d]) => <li key={m} className="flex justify-between"><span>{m}</span><span>{d.n} · {kgs(d.kg)}</span></li>)}
                </ul>
              </>
            ) : <p className="mt-4 text-sm text-ink/60">No open buyer requests.</p>}
            <p className="mt-3 text-xs text-ink/50">MineNet sample requests · Quantities in kg · Not an external market feed</p>
            <div className="mt-3 text-right"><Link href="/trade/requests" className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline">Explore matching requests <IconArrowRight className="size-4" /></Link></div>
          </Card>
        </div>
      </Split>
      {FOOTNOTE}
    </>
  );
}

function BuyerOverview() {
  const s = useStore((x) => x);
  const [open, setOpen] = useState(false);
  const myReq = s.buyerRequests.filter((r) => r.mine && r.status !== "Closed");
  const toReview = s.tradeOffers.filter((o) => o.counterparty === BUYER_ORG && (o.status === "Pending response" || o.status === "Countered"));
  const contracts = s.contracts.filter((c) => c.counterparty === BUYER_ORG && !["Fulfilled"].includes(c.status));
  const myPays = s.payments.filter((p) => p.payer === BUYER_ORG && outstanding(p) > 0);
  const upcoming = myPays.filter((p) => daysUntil(p.due) <= 14);
  const offersFor = (id: string) => s.tradeOffers.filter((o) => o.requestId === id).length || s.buyerRequests.find((r) => r.id === id)?.offers || 0;

  const next = [
    ...toReview.map((o) => ({ text: `Respond to ${ME_ORG}'s proposal`, sub: `${o.id} · ${o.qtyKg} kg of ${o.mineral.toLowerCase()}`, btn: `Review version ${o.versions.length}`, href: `/trade/offers/${o.id}` })),
    ...contracts.filter((c) => c.status === "Awaiting signatures" || c.status === "Draft" || c.status === "In review").map((c) => ({ text: "Review the draft purchase contract", sub: `${c.id} · USD ${c.totalUsd.toLocaleString("en-US")} · Shared parties`, btn: "Review agreement", href: `/trade/contracts/${c.id}` })),
    ...myPays.filter((p) => p.state === "Overdue" || p.state === "Pending").slice(0, 2).map((p) => ({ text: `Prepare the ${p.milestone.toLowerCase()} milestone payment`, sub: `${p.id} · USD ${outstanding(p).toLocaleString("en-US")} · Reconciliation required`, btn: "View obligation", href: `/trade/payments?q=${p.id}` })),
  ].slice(0, 4);

  return (
    <>
      <TradeHeader title={`${greet()}, Aline`} subtitle="Connected to the same commercial records • Sample workspace" actions={<><DateRange label="01–30 November 2026" /><PrimaryButton icon={IconPlus} onClick={() => setOpen(true)}>Create request</PrimaryButton></>} />

      <StatGrid>
        <TradeStat href="/trade/requests?tab=My requests" tone="orange" label="Open buyer requests" value={pad2(myReq.length)} note={`${myReq.filter((r) => r.status === "Receiving offers").length} receiving offers today`} spark={[2, 3, 2, 3, 4, 3, 5]} />
        <TradeStat href="/trade/offers" tone="violet" label="Offers to review" value={pad2(toReview.length)} note={`${toReview.filter((o) => myReq.some((r) => r.id === o.requestId && o.priceKg <= r.maxKg)).length} match your target terms`} spark={[2, 4, 3, 6, 4, 7, 6]} />
        <TradeStat href="/trade/contracts" tone="orange" label="Active contracts" value={pad2(contracts.length)} note={`${contracts.filter((c) => c.status === "Awaiting signatures" && !c.signed.buyer).length || contracts.filter((c) => c.status === "Draft").length} awaiting your review`} spark={[2, 3, 3, 4, 5, 4, 6]} />
        <TradeStat href="/trade/payments" label="Upcoming payments" value={usd(upcoming.reduce((n, p) => n + outstanding(p), 0))} note="Next 14 days • USD" spark={[2, 3, 4, 3, 5, 6, 5]} />
      </StatGrid>

      <Split cols="xl:grid-cols-[1fr_400px]">
        <Card className="p-5">
          <CardTitle action={<Link href="/trade/requests?tab=My requests" className="text-sm text-accent hover:underline">View all</Link>}>Procurement priorities</CardTitle>
          <ul className="mt-2 divide-y divide-gray-100">
            {myReq.map((r) => (
              <li key={r.id} className="grid gap-2 py-4 sm:grid-cols-2 sm:items-center">
                <div>
                  <p className="font-semibold">{r.product}</p>
                  <p className="text-sm text-ink/60">{kgs(r.remainingKg)} · Target USD {r.minKg}–{r.maxKg} / kg</p>
                </div>
                <Link href={`/trade/requests/${r.id}`} className="text-sm text-[#1F5B3A] hover:underline">{r.id} · {offersFor(r.id)} supplier offers</Link>
              </li>
            ))}
            {myReq.length === 0 && <li className="py-4 text-sm text-ink/60">No open requests. Create one to receive offers.</li>}
          </ul>
        </Card>
        <Card className="p-5">
          <CardTitle>Procurement readiness</CardTitle>
          <p className="mt-4 text-xl font-semibold">{next.length} decision{next.length === 1 ? "" : "s"}, clearly prioritized</p>
          <ol className="mt-4 space-y-3 text-sm text-ink/70">
            <li>1. Review offer versions before acceptance</li>
            <li>2. Check source documents and quantities</li>
            <li>3. Confirm contract obligations before signing</li>
          </ol>
          <Link href="/trade/offers" className="mt-6 flex items-center justify-center gap-1 rounded-full bg-[#1F5B3A] px-5 py-3 text-sm font-medium text-white hover:bg-primary">Compare incoming offers <IconArrowRight className="size-4" /></Link>
        </Card>
      </Split>

      <Card className="p-5">
        <CardTitle>Next actions</CardTitle>
        <ul className="mt-2 divide-y divide-gray-100">
          {next.map((n) => (
            <li key={n.sub} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-medium">{n.text}</p>
                <p className="text-xs text-ink/60">{n.sub}</p>
              </div>
              <Link href={n.href} className="inline-flex min-w-[200px] items-center justify-center gap-1 rounded-full bg-page px-5 py-2.5 text-sm font-medium hover:bg-gray-100">{n.btn} <IconArrowRight className="size-4" /></Link>
            </li>
          ))}
          {next.length === 0 && <li className="py-3 text-sm text-ink/60">You are up to date.</li>}
        </ul>
      </Card>
      {FOOTNOTE}
      {open && <RequestModal onClose={() => setOpen(false)} />}
    </>
  );
}

export default function Page() {
  return (
    <FirstTimeGate portal="trade">
      <TradeOverview />
    </FirstTimeGate>
  );
}
