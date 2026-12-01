"use client";

import { IconChartBar, IconDownload, IconFileText, IconTable } from "@tabler/icons-react";
import { Card, CardTitle, MiniSelect, toast } from "@/components/ui";
import { AreaChart } from "@/components/ui/charts";
import { ShareBars } from "@/components/widgets";
import { FOOTNOTE, ReportsTabs, StatGrid, TradeHeader, TradeStat } from "@/components/trade/common";
import { downloadCSV, downloadFile } from "@/lib/csv";
import { today, type AppData } from "@/lib/data";
import { useStore } from "@/lib/store";
import { kgs, outstanding, usd } from "@/lib/trade";
import { Split } from "@/components/Split";

type Report = { key: string; title: string; text: string; lines: (s: AppData) => string[]; csv: (s: AppData) => void };

const REPORTS: Report[] = [
  {
    key: "summary",
    title: "Trade summary",
    text: "Listings, offers, contracts and completed value for the period.",
    lines: (s) => [
      `Active listings: ${s.tradeListings.filter((l) => l.status === "Published").length}`,
      `Offers in play: ${s.tradeOffers.filter((o) => o.status === "Pending response" || o.status === "Countered").length}`,
      `Contracts: ${s.contracts.length} (${s.contracts.filter((c) => c.status === "Fulfilled").length} fulfilled)`,
      `Contracted value: ${usd(s.contracts.reduce((n, c) => n + c.totalUsd, 0))}`,
      "", "CONTRACTS",
      ...s.contracts.map((c) => `  ${c.id} · ${c.counterparty} · ${c.mineral} ${kgs(c.qtyKg)} · ${usd(c.totalUsd)} · ${c.status}`),
    ],
    csv: (s) => downloadCSV("contracts", s.contracts, [["Contract", (c) => c.id], ["Type", (c) => c.type], ["Counterparty", (c) => c.counterparty], ["Mineral", (c) => c.mineral], ["Kg", (c) => c.qtyKg], ["USD", (c) => c.totalUsd], ["Term ends", (c) => c.termEnds], ["Status", (c) => c.status]]),
  },
  {
    key: "settlement",
    title: "Settlement & receivables",
    text: "Every payment milestone, what is reconciled and what is still owed.",
    lines: (s) => [
      `Outstanding: ${usd(s.payments.reduce((n, p) => n + outstanding(p), 0))}`,
      `Overdue: ${usd(s.payments.filter((p) => p.state === "Overdue").reduce((n, p) => n + outstanding(p), 0))}`,
      `Reconciled: ${usd(s.payments.filter((p) => p.state === "Reconciled").reduce((n, p) => n + p.paidUsd, 0))}`,
      "", "PAYMENTS",
      ...s.payments.map((p) => `  ${p.id} · ${p.milestone} · ${p.payer} · ${usd(p.amountUsd)} due ${p.due} · ${p.state}`),
    ],
    csv: (s) => downloadCSV("payments", s.payments, [["Payment", (p) => p.id], ["Milestone", (p) => p.milestone], ["Order", (p) => p.orderId], ["Payer", (p) => p.payer], ["Amount USD", (p) => p.amountUsd], ["Paid USD", (p) => p.paidUsd], ["Due", (p) => p.due], ["State", (p) => p.state]]),
  },
  {
    key: "fulfilment",
    title: "Order fulfilment",
    text: "Ordered against delivered quantities, with open exceptions.",
    lines: (s) => [
      `Orders: ${s.orders.length} (${s.orders.filter((o) => o.status === "Completed").length} completed)`,
      `Delivered: ${kgs(s.orders.reduce((n, o) => n + o.fulfilledKg, 0))} of ${kgs(s.orders.reduce((n, o) => n + o.qtyKg, 0))}`,
      "", "ORDERS",
      ...s.orders.map((o) => `  ${o.id} · ${o.buyer} · ${o.fulfilledKg}/${o.qtyKg} kg · ${o.status} · due ${o.due}`),
    ],
    csv: (s) => downloadCSV("orders", s.orders, [["Order", (o) => o.id], ["Contract", (o) => o.contractId], ["Buyer", (o) => o.buyer], ["Mineral", (o) => o.mineral], ["Ordered kg", (o) => o.qtyKg], ["Delivered kg", (o) => o.fulfilledKg], ["USD", (o) => o.totalUsd], ["Status", (o) => o.status]]),
  },
];

export default function TradeReportsPage() {
  const s = useStore((x) => x);
  const byMineral = Object.entries(s.contracts.reduce<Record<string, number>>((m, c) => ((m[c.mineral] = (m[c.mineral] ?? 0) + c.totalUsd), m), {})).map(([label, value]) => ({ label, value: Math.round(value / 1000) })).sort((a, b) => b.value - a.value);
  const pdf = (r: Report) => {
    downloadFile(`${r.key}-report.txt`, [r.title.toUpperCase(), "", `Kamonyi Minerals · generated ${today()}`, "", ...r.lines(s), "", "Sample data. Commercial records do not transfer ownership or custody."].join("\n"));
    toast(`${r.title} downloaded`);
  };

  return (
    <>
      <TradeHeader title="Reports & Analytics" subtitle="Trade performance, settlement and fulfilment, ready to share, plus the full trade record." />
      <ReportsTabs active="analytics" />

      <StatGrid>
        <TradeStat label="Completed value (6 mo)" value={usd(s.tradeSeries.reduce((n, v) => n + v, 0))} note="USD • Jun – Nov 2026" tone="orange" spark={s.tradeSeries.map((v) => v / 1000)} />
        <TradeStat label="Contracted value" value={usd(s.contracts.reduce((n, c) => n + c.totalUsd, 0))} note={`${s.contracts.length} contracts`} tone="violet" spark={[2, 3, 3, 5, 4, 6, 7]} />
        <TradeStat label="Delivered" value={kgs(s.orders.reduce((n, o) => n + o.fulfilledKg, 0))} note={`of ${kgs(s.orders.reduce((n, o) => n + o.qtyKg, 0))} ordered`} spark={[2, 3, 4, 4, 5, 6, 6]} />
        <TradeStat label="Outstanding" value={usd(s.payments.reduce((n, p) => n + outstanding(p), 0))} note="Not yet reconciled" tone="red" spark={[4, 3, 5, 4, 6, 5, 7]} />
      </StatGrid>

      <Split cols="xl:grid-cols-[1fr_400px]">
        <Card className="p-5">
          <CardTitle icon={IconChartBar} action={<MiniSelect options={["Last 6 months"]} />}>Completed trade value</CardTitle>
          <AreaChart series={[{ name: "Trade value", color: "#F08A2C", values: s.tradeSeries.map((v) => v / 1000) }]} xLabels={["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"]} yTicks={[0, 50, 100, 150]} yMax={150} height={240} dots={false} unit="k USD" />
        </Card>
        <Card className="p-5">
          <CardTitle>Contracted value by mineral (USD k)</CardTitle>
          <ShareBars rows={byMineral} />
        </Card>
      </Split>

      <div className="grid gap-5 md:grid-cols-3">
        {REPORTS.map((r) => (
          <Card key={r.key} className="flex flex-col p-5">
            <CardTitle icon={IconFileText}>{r.title}</CardTitle>
            <p className="mt-2 flex-1 text-sm text-ink/70">{r.text}</p>
            <div className="mt-4 flex gap-3">
              <button onClick={() => pdf(r)} className="inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-4 py-2 text-sm font-medium text-white"><IconDownload className="size-4" /> PDF</button>
              <button onClick={() => (r.csv(s), toast(`${r.title} CSV downloaded`))} className="inline-flex items-center gap-2 rounded-full bg-page px-4 py-2 text-sm font-medium"><IconTable className="size-4" /> CSV</button>
            </div>
          </Card>
        ))}
      </div>
      {FOOTNOTE}
    </>
  );
}
