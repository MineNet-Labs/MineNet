"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { IconAdjustments, IconBell, IconCash, IconCircleCheck } from "@tabler/icons-react";
import { Card, CardTitle, DateRange, Pagination, PrimaryButton, RowMenu, toast, usePaged } from "@/components/ui";
import { FOOTNOTE, FilterBar, NoteCard, StatGrid, StatusBadge, THead, Td, TradeHeader, TradeStat, payTone, useTableControls, ask } from "@/components/trade/common";
import { PaymentModal, PromptModal } from "@/components/trade/forms";
import { useStore } from "@/lib/store";
import { parseDate } from "@/lib/data";
import { adjustPayment, outstanding, pad2, reconcilePayment, sendReminder, usd, type Payment } from "@/lib/trade";

const TABS: Record<string, (p: Payment) => boolean> = {
  "Payment schedule": () => true,
  Pending: (p) => p.state === "Pending" || p.state === "Manual record",
  Overdue: (p) => p.state === "Overdue",
  "Partially paid": (p) => p.state === "Partially paid",
  Settled: (p) => p.state === "Reconciled",
  Adjustments: (p) => p.state === "Adjustment",
};

export default function PaymentsPage() {
  const q = useSearchParams();
  const all = useStore((s) => s.payments);
  const [tab, setTab] = useState(q.get("tab") && TABS[q.get("tab")!] ? q.get("tab")! : "Payment schedule");
  const [modal, setModal] = useState<null | { kind: "record"; p?: Payment } | { kind: "adjust"; p: Payment }>(null);
  const total = all.reduce((n, p) => n + p.amountUsd, 0);
  const verified = all.filter((p) => p.state === "Reconciled").reduce((n, p) => n + p.paidUsd, 0);
  const owed = all.reduce((n, p) => n + outstanding(p), 0);
  const overdue = all.filter((p) => p.state === "Overdue").reduce((n, p) => n + outstanding(p), 0);

  const { rows, controls } = useTableControls(
    all.filter(TABS[tab]),
    (p) => `${p.id} ${p.orderId} ${p.payer} ${p.milestone}`,
    { label: "Filter", options: ["Deposit", "Delivery", "Final"], get: (p) => p.milestone },
    [
      { label: "Newest first", by: (a, b) => b.id.localeCompare(a.id) },
      { label: "Due soonest", by: (a, b) => parseDate(a.due) - parseDate(b.due) },
      { label: "Largest amount", by: (a, b) => b.amountUsd - a.amountUsd },
    ],
    q.get("q") ?? "",
  );
  const { rows: page, pager } = usePaged(rows, 6);
  const counts = { Pending: all.filter(TABS.Pending).length, Overdue: all.filter(TABS.Overdue).length };

  const menu = (p: Payment) => [
    ...(outstanding(p) > 0 && p.paidUsd < p.amountUsd ? [{ label: "Record payment", icon: IconCash, onClick: () => setModal({ kind: "record", p }) }] : []),
    ...(p.state === "Manual record" ? [{ label: "Reconcile", icon: IconCircleCheck, onClick: () => ask({ title: `Reconcile ${p.id}?`, message: `Confirm ${usd(p.paidUsd)} (${p.reference}) appears on the bank statement. Only then is it settled.`, confirmLabel: "Reconcile" }, () => (reconcilePayment(p), toast(`${p.id} reconciled`))) }] : []),
    ...(p.state === "Overdue" || p.state === "Pending" || p.state === "Partially paid" ? [{ label: "Send reminder", icon: IconBell, onClick: () => (sendReminder(p), toast(`Reminder sent to ${p.payer}`)) }] : []),
    ...(p.state !== "Reconciled" ? [{ label: "Adjust amount", icon: IconAdjustments, onClick: () => setModal({ kind: "adjust", p }) }] : []),
  ];

  return (
    <>
      <TradeHeader title="Payments & Settlements" subtitle="Track obligations and reconciliation, without confusing records with confirmation." actions={<><DateRange /><PrimaryButton onClick={() => setModal({ kind: "record" })}>Record Payment</PrimaryButton></>} />

      <StatGrid>
        <TradeStat label="Transaction value" value={usd(total)} note="USD • Current reporting period" tone="violet" spark={[2, 4, 3, 5, 4, 6, 5]} />
        <TradeStat href="/trade/payments?tab=Settled" label="Verified paid" value={usd(verified)} note="Authorized reconciliation records" spark={[3, 3, 4, 3, 5, 4, 6]} />
        <TradeStat href="/trade/payments?tab=Overdue" label="Outstanding balance" value={usd(owed)} note={`Includes ${usd(overdue)} overdue`} tone="orange" spark={[2, 3, 2, 4, 5, 4, 6]} />
        <TradeStat label="Completed settlements" value={pad2(all.filter((p) => p.state === "Reconciled").length)} note={`Refunds / adjustments: ${all.filter((p) => p.state === "Adjustment").length}`} spark={[1, 2, 1, 3, 2, 4, 5]} />
      </StatGrid>

      <FilterBar tabs={Object.keys(TABS)} value={tab} onChange={setTab} counts={counts} />

      <Card className="pt-5">
        <div className="px-5"><CardTitle action={controls}>Obligations &amp; payment records</CardTitle></div>
        <div className="mt-4 px-3">
          <table className="w-full text-left">
            <THead cols={["Reference / milestone", "Linked order", "Payer → payee", "Amount / USD", "Due date", "State", ""]} />
            <tbody>
              {page.map((p) => (
                <tr key={p.id} className="border-b border-gray-100 text-[13px] last:border-0">
                  <Td strong>{p.id} · {p.milestone}</Td>
                  <Td><Link href={`/trade/orders/${p.orderId}`} className="hover:text-[#1F5B3A] hover:underline">{p.orderId}</Link></Td>
                  <Td>{p.payer.split(" ")[0]} → {p.payee.split(" ")[0]}</Td>
                  <Td>{usd(p.amountUsd)}{p.paidUsd > 0 && p.paidUsd < p.amountUsd && <span className="block text-xs">{usd(p.paidUsd)} paid</span>}</Td>
                  <Td>{p.due}</Td>
                  <Td><StatusBadge tone={payTone[p.state]}>{p.state}</StatusBadge></Td>
                  <td className="px-2 text-right">{menu(p).length > 0 && <RowMenu items={menu(p)} />}</td>
                </tr>
              ))}
              {page.length === 0 && <tr><td colSpan={7} className="px-3 py-6 text-center text-sm text-ink/60">No payment records here.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination {...pager} noun="records" />
      </Card>

      <NoteCard title="Payment provider not connected">Manual entries are not proof of successful payment. Confirmation requires an enabled provider or authorized, verified reconciliation.</NoteCard>
      {FOOTNOTE}

      {modal?.kind === "record" && <PaymentModal payment={modal.p} onClose={() => setModal(null)} />}
      {modal?.kind === "adjust" && <PromptModal title={`Adjust ${modal.p.id}`} subtitle={`Currently ${usd(modal.p.amountUsd)}. The change and its reason are kept in the trade record.`} label="New amount (USD)" type="number" initial={String(modal.p.amountUsd)} submit="Save adjustment" onSubmit={(v) => { const p = modal.p; const reason = "Agreed adjustment"; adjustPayment(p, Number(v), reason); toast(`${p.id} adjusted to ${usd(Number(v))}`); }} onClose={() => setModal(null)} />}
    </>
  );
}
