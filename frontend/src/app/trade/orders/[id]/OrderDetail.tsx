"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { IconAlertTriangle, IconCheck, IconCircleCheck, IconCircleDashed, IconPackage, IconTruck, IconTruckDelivery } from "@tabler/icons-react";
import { Card, CardTitle, PrimaryButton, toast } from "@/components/ui";
import { DetailHeader, Facts, NotFound } from "@/components/DetailShell";
import { Progress } from "@/components/widgets";
import { StatusBadge, orderTone, payTone, ask } from "@/components/trade/common";
import { DeliveryModal, PromptModal } from "@/components/trade/forms";
import { useStore } from "@/lib/store";
import { allocateOrder, completeOrder, completionBlockers, confirmDelivered, confirmOrder, disputeOrder, kgs, usd } from "@/lib/trade";
import { Split } from "@/components/Split";

const STEPS = ["Confirmed", "Allocated", "Dispatched", "Delivered", "Completed"];

export function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const s = useStore((x) => x);
  const [modal, setModal] = useState<null | "delivery" | "dispute">(null);
  const o = s.orders.find((x) => x.id === id);
  if (!o) return <NotFound what="Order" id={id} back="/trade/orders" backLabel="Orders & Transactions" />;
  const pays = s.payments.filter((p) => p.orderId === o.id);
  const blockers = completionBlockers(s, o);
  const reached = { "Awaiting confirmation": 0, Confirmed: 1, Processing: 2, "Partially fulfilled": 2, Dispatched: 3, Delivered: 4, Completed: 5, Disputed: o.fulfilledKg ? 3 : 2 }[o.status];
  const btn = "inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-3 text-[15px] hover:bg-page";
  const left = o.qtyKg - o.fulfilledKg;

  return (
    <>
      <DetailHeader
        back="/trade/orders"
        backLabel="Orders & Transactions"
        title={o.id}
        badge={<StatusBadge tone={orderTone[o.status]}>{o.status}</StatusBadge>}
        subtitle={`${o.buyer} · ${o.mineral} · contract ${o.contractId}`}
        actions={
          <>
            {!["Completed", "Disputed", "Awaiting confirmation"].includes(o.status) && <button className={`${btn} text-danger`} onClick={() => setModal("dispute")}><IconAlertTriangle className="size-5" /> Raise dispute</button>}
            {o.status === "Disputed" && <Link href={`/trade/contracts/${o.contractId}`}><PrimaryButton icon={IconAlertTriangle}>Resolve on contract</PrimaryButton></Link>}
            {o.status === "Awaiting confirmation" && <PrimaryButton icon={IconCheck} onClick={() => (confirmOrder(o), toast(`${o.id} confirmed`))}>Confirm order</PrimaryButton>}
            {o.status === "Confirmed" && <PrimaryButton icon={IconPackage} onClick={() => ask({ title: `Allocate ${kgs(o.qtyKg)}?`, message: "The quantity is set aside from eligible inventory for this order.", confirmLabel: "Allocate" }, () => (allocateOrder(o), toast("Inventory allocated")))}>Allocate inventory</PrimaryButton>}
            {(o.status === "Processing" || o.status === "Partially fulfilled") && left > 0 && <PrimaryButton icon={IconTruck} onClick={() => setModal("delivery")}>Record dispatch</PrimaryButton>}
            {o.status === "Dispatched" && <PrimaryButton icon={IconTruckDelivery} onClick={() => (confirmDelivered(o), toast("Delivery confirmed"))}>Confirm delivered</PrimaryButton>}
            {o.status === "Delivered" && (
              <span title={blockers.join(" · ")}>
                <PrimaryButton icon={IconCircleCheck} onClick={() => (blockers.length ? toast(`Can't complete yet: ${blockers.join(", ")}`, "error") : ask({ title: `Complete ${o.id}?`, message: "Fulfilment and settlement are checked. The order is closed.", confirmLabel: "Complete" }, () => (completeOrder(o), toast(`${o.id} completed`))))}>Complete order</PrimaryButton>
              </span>
            )}
          </>
        }
      />

      <Card className="p-5">
        <div className="grid grid-cols-5 gap-2">
          {STEPS.map((st, i) => (
            <div key={st} className="text-center">
              <div className={`mx-auto grid size-9 place-items-center rounded-full ${i < reached ? "bg-[#1F5B3A] text-white" : "bg-page text-ink/40"}`}>{i < reached ? <IconCheck className="size-4" /> : <IconCircleDashed className="size-4" />}</div>
              <p className={`mt-2 text-sm ${i < reached ? "font-medium" : "text-ink/60"}`}>{st}</p>
            </div>
          ))}
        </div>
      </Card>

      <Split cols="xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <CardTitle icon={IconPackage}>Fulfilment</CardTitle>
            <div className="mt-4"><Facts cols={3} items={[["Ordered", kgs(o.qtyKg)], ["Delivered", kgs(o.fulfilledKg)], ["Still to deliver", kgs(left)], ["Total", usd(o.totalUsd)], ["Next milestone", o.milestone], ["Due", o.due]]} /></div>
            <div className="mt-4"><Progress value={Math.round((o.fulfilledKg / o.qtyKg) * 100)} /></div>
            <ul className="mt-4 divide-y divide-gray-100 text-sm">
              {o.deliveries.map((d) => <li key={d.ref} className="flex justify-between py-2.5"><span>{d.ref} · {d.date}</span><span className="font-medium">{kgs(d.kg)}</span></li>)}
              {o.deliveries.length === 0 && <li className="py-2.5 text-ink/60">No deliveries yet.</li>}
            </ul>
          </Card>
        </div>
        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <CardTitle>Payment milestones</CardTitle>
            <ul className="mt-3 divide-y divide-gray-100 text-sm">
              {pays.map((p) => (
                <li key={p.id}>
                  <Link href={`/trade/payments?q=${p.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-[#1F5B3A]">
                    <span><b className="font-medium">{p.id}</b> · {p.milestone}<span className="block text-xs text-ink/60">{usd(p.amountUsd)} due {p.due}</span></span>
                    <StatusBadge tone={payTone[p.state]}>{p.state}</StatusBadge>
                  </Link>
                </li>
              ))}
              {pays.length === 0 && <li className="py-3 text-ink/60">No payment obligations.</li>}
            </ul>
          </Card>
          <Card className="p-5">
            <CardTitle>Completion check</CardTitle>
            {o.status === "Completed" ? (
              <p className="mt-3 flex items-center gap-2 text-sm text-[#1F5B3A]"><IconCircleCheck className="size-4" /> Completed: fulfilment and settlement checked.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {blockers.map((b) => <li key={b} className="flex items-center gap-2 text-accent"><IconAlertTriangle className="size-4" /> {b}</li>)}
                {blockers.length === 0 && <li className="flex items-center gap-2 text-[#1F5B3A]"><IconCircleCheck className="size-4" /> Ready to complete once delivered.</li>}
              </ul>
            )}
          </Card>
        </div>
      </Split>

      {modal === "delivery" && <DeliveryModal order={o} onClose={() => setModal(null)} />}
      {modal === "dispute" && <PromptModal title={`Raise a dispute on ${o.id}`} subtitle="The order and its contract are held until resolved." label="What is disputed" submit="Raise dispute" danger onSubmit={(v) => (disputeOrder(o, v), toast("Dispute raised"))} onClose={() => setModal(null)} />}
    </>
  );
}
