"use client";

import Link from "next/link";
import { Card, Empty } from "@/components/ui";
import { EvidenceFiles } from "./ChainUI";
import { OrderActions, OrderStatus, ORDER_FIELDS, type ChainOrder } from "./OrderActions";
import { fmtDateTime, fmtGrams, fmtUsd6, humanize, shortHex, useSubgraph } from "@/lib/subgraph";

/** One escrow order on-chain, with the steps the connected wallet can sign. */
export function OrderView({ id }: { id: string }) {
  const { data, refetch } = useSubgraph<{ order: ChainOrder | null }>(["order", id], `query($id: ID!) { order(id: $id) { ${ORDER_FIELDS} } }`, { id }, { refetchMs: 15_000 });
  if (!data) return <p className="text-sm text-ink/60">Reading the order…</p>;
  const o = data.order;
  if (!o) return <Empty>Order #{id} is not on-chain.</Empty>;
  const facts: [string, React.ReactNode][] = [
    ["Lot", <Link key="l" href={`/explorer/lot/${o.lot.id}`} className="underline">#{o.lot.id} · {humanize(o.lot.mineralName)} · {fmtGrams(o.lot.quantity)}</Link>],
    ["Amount", fmtUsd6(o.amount)],
    ["Buyer", <span key="b" className="font-mono text-xs">{shortHex(o.buyer.id)}</span>],
    ["Seller", <span key="s" className="font-mono text-xs">{shortHex(o.seller.id)}</span>],
    ["Opened", fmtDateTime(o.createdAt)],
    ["Deliver by", fmtDateTime(o.deliveryDeadline)],
    ["Delivered", o.deliveredAt ? fmtDateTime(o.deliveredAt) : "Not yet"],
    ["Source", humanize(o.source)],
  ];
  if (o.sellerAmount) facts.push(["Paid to seller", fmtUsd6(o.sellerAmount)]);
  if (o.refunded && o.refunded !== "0") facts.push(["Refunded", fmtUsd6(o.refunded)]);
  if (o.disputeEvidenceDeadline) facts.push(["Evidence until", fmtDateTime(o.disputeEvidenceDeadline)]);
  if (o.returnDeadline) facts.push(["Return by", fmtDateTime(o.returnDeadline)]);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold">Order #{o.id}</h1><OrderStatus o={o} /></div>
      <Card className="grid grid-cols-2 gap-4 p-5 text-sm md:grid-cols-4">
        {facts.map(([k, v]) => <p key={k}><span className="block text-xs text-ink/60">{k}</span>{v}</p>)}
        {o.disputeClaimHash && <div className="col-span-2"><span className="block text-xs text-ink/60">Buyer&apos;s claim ({o.evidenceCount} evidence)</span><EvidenceFiles anchor={o.disputeClaimHash} compact /></div>}
      </Card>
      <Card className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
        <span className="text-ink/70">What you can do now</span>
        <OrderActions o={o} onDone={() => void refetch()} />
      </Card>
    </>
  );
}
