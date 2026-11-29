"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { IconDownload } from "@tabler/icons-react";
import { Card, CardTitle, DateRange, Pagination, PrimaryButton, toast, usePaged } from "@/components/ui";
import { FOOTNOTE, FilterBar, RowLink, StatGrid, StatusBadge, THead, Td, TradeHeader, TradeStat, orderTone, useTableControls } from "@/components/trade/common";
import { downloadCSV } from "@/lib/csv";
import { useStore } from "@/lib/store";
import { daysUntil } from "@/lib/domain";
import { parseDate } from "@/lib/data";
import { completionBlockers, pad2, usd, type Order } from "@/lib/trade";

const TABS: Record<string, (o: Order) => boolean> = {
  "All orders": () => true,
  "Awaiting confirmation": (o) => o.status === "Awaiting confirmation",
  Processing: (o) => o.status === "Confirmed" || o.status === "Processing",
  "Partial fulfilment": (o) => o.status === "Partially fulfilled",
  Dispatched: (o) => o.status === "Dispatched" || o.status === "Delivered",
  Completed: (o) => o.status === "Completed",
  Disputed: (o) => o.status === "Disputed",
};

export default function OrdersPage() {
  const q = useSearchParams();
  const s = useStore((x) => x);
  const all = s.orders;
  const [tab, setTab] = useState(q.get("tab") && TABS[q.get("tab")!] ? q.get("tab")! : "All orders");
  const inProgress = all.filter((o) => !["Completed"].includes(o.status));
  const milestones = all.filter((o) => !["Completed", "Disputed"].includes(o.status) && daysUntil(o.due) <= 7);

  const { rows, controls } = useTableControls(
    all.filter(TABS[tab]),
    (o) => `${o.id} ${o.contractId} ${o.buyer} ${o.mineral}`,
    { label: "Filter", options: [...new Set(all.map((o) => o.mineral))], get: (o) => o.mineral },
    [
      { label: "Newest first", by: (a, b) => b.id.localeCompare(a.id) },
      { label: "Due soonest", by: (a, b) => parseDate(a.due) - parseDate(b.due) },
      { label: "Highest value", by: (a, b) => b.totalUsd - a.totalUsd },
    ],
  );
  const { rows: page, pager } = usePaged(rows, 6);
  const exceptions = all.filter((o) => o.status !== "Completed" && (o.status === "Disputed" || o.status === "Partially fulfilled" || (o.status === "Delivered" && completionBlockers(s, o).length)));

  const exportCsv = () => {
    downloadCSV("orders", rows, [["Order", (o) => o.id], ["Contract", (o) => o.contractId], ["Buyer", (o) => o.buyer], ["Product", (o) => o.mineral], ["Ordered kg", (o) => o.qtyKg], ["Fulfilled kg", (o) => o.fulfilledKg], ["Total USD", (o) => o.totalUsd], ["Due", (o) => o.due], ["Status", (o) => o.status]]);
    toast(`${rows.length} orders exported`);
  };

  return (
    <>
      <TradeHeader title="Orders & Transactions" subtitle="Follow each agreement through allocation, delivery and completion." actions={<><DateRange /><PrimaryButton icon={IconDownload} onClick={exportCsv}>Export Orders</PrimaryButton></>} />

      <StatGrid>
        <TradeStat label="Orders in progress" value={pad2(inProgress.length)} note="From valid commercial agreements" tone="violet" spark={[2, 4, 3, 5, 4, 6, 5]} />
        <TradeStat href="/trade/orders?tab=Processing" label="Awaiting allocation" value={pad2(all.filter((o) => o.status === "Confirmed" || o.status === "Awaiting confirmation").length)} note="Inventory checks required" spark={[3, 3, 4, 3, 5, 4, 6]} />
        <TradeStat label="Delivery milestones due" value={pad2(milestones.length)} note="Next 7 days" tone="orange" spark={[2, 3, 2, 4, 5, 4, 6]} />
        <TradeStat href="/trade/orders?tab=Completed" label="Completed" value={pad2(all.filter((o) => o.status === "Completed").length)} note="Fulfilment and settlement checked" tone="red" spark={[1, 2, 1, 3, 2, 4, 5]} />
      </StatGrid>

      <FilterBar tabs={Object.keys(TABS)} value={tab} onChange={setTab} />

      <Card className="pt-5">
        <div className="px-5"><CardTitle action={controls}>Orders &amp; transactions</CardTitle></div>
        <div className="mt-4 px-3">
          <table className="w-full text-left">
            <THead cols={["Order / contract", "Buyer", "Product", "Quantity fulfilled", "Total / USD", "Status"]} />
            <tbody>
              {page.map((o) => (
                <RowLink key={o.id} href={`/trade/orders/${o.id}`}>
                  <Td strong>{o.id} / {o.contractId}</Td>
                  <Td>{o.buyer}</Td>
                  <Td>{o.mineral}</Td>
                  <Td>{o.fulfilledKg} / {o.qtyKg} kg</Td>
                  <Td>{usd(o.totalUsd)}</Td>
                  <Td><StatusBadge tone={orderTone[o.status]}>{o.status}</StatusBadge></Td>
                </RowLink>
              ))}
              {page.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-sm text-ink/60">No orders here.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination {...pager} noun="records" />
      </Card>

      <Card className="p-5">
        <h3 className="font-sans text-lg font-semibold">Exceptions need attention</h3>
        <ul className="mt-3 space-y-2 text-sm text-ink/70">
          {exceptions.map((o) => (
            <li key={o.id}>
              <Link href={`/trade/orders/${o.id}`} className="font-medium text-ink hover:text-[#1F5B3A] hover:underline">{o.id}</Link> • {o.status === "Disputed" ? "Dispute open on the contract" : `${o.milestone} due ${o.due}`}. Completion remains unavailable while {completionBlockers(s, o).join(", ").toLowerCase() || "quantities or settlement conditions are unresolved"}.
            </li>
          ))}
          {exceptions.length === 0 && <li>No exceptions. Every open order is on track.</li>}
        </ul>
      </Card>
      {FOOTNOTE}
    </>
  );
}
