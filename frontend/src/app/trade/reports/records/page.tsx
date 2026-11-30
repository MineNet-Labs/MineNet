"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { IconDownload, IconSearch } from "@tabler/icons-react";
import { Card, CardTitle, Pagination, PrimaryButton, toast, usePaged } from "@/components/ui";
import { FOOTNOTE, FilterBar, ReportsTabs, THead, Td, TradeHeader } from "@/components/trade/common";
import { downloadCSV } from "@/lib/csv";
import { useStore } from "@/lib/store";
import type { TradeArea } from "@/lib/trade";

const AREAS: Record<string, TradeArea | ""> = { All: "", Listings: "listing", Requests: "request", Offers: "offer", Contracts: "contract", Orders: "order", Payments: "payment" };
const HREF: Record<TradeArea, (ref: string) => string> = {
  listing: (r) => `/trade/listings/${r}`,
  request: (r) => `/trade/requests/${r}`,
  offer: (r) => `/trade/offers/${r}`,
  contract: (r) => `/trade/contracts/${r}`,
  order: (r) => `/trade/orders/${r}`,
  payment: (r) => `/trade/payments?q=${r}`,
};

export default function TradeRecordsPage() {
  const params = useSearchParams();
  const s = useStore((x) => x);
  const [q, setQ] = useState(params.get("q") ?? "");
  const [tab, setTab] = useState("All");
  const pq = params.get("q") ?? "";
  const [prev, setPrev] = useState(pq);
  if (pq !== prev) {
    setPrev(pq);
    setQ(pq);
  }
  const t = q.trim().toLowerCase();

  const matches = t.length < 2 ? [] : [
    ...s.tradeListings.filter((l) => `${l.id} ${l.lotId} ${l.mineral} ${l.seller}`.toLowerCase().includes(t)).map((l) => ({ id: l.id, sub: `Listing · ${l.product} · ${l.status}`, href: HREF.listing(l.id) })),
    ...s.buyerRequests.filter((r) => `${r.id} ${r.product} ${r.buyer}`.toLowerCase().includes(t)).map((r) => ({ id: r.id, sub: `Buyer request · ${r.product} · ${r.buyer}`, href: HREF.request(r.id) })),
    ...s.tradeOffers.filter((o) => `${o.id} ${o.mineral} ${o.counterparty}`.toLowerCase().includes(t)).map((o) => ({ id: o.id, sub: `Offer · ${o.counterparty} · ${o.status}`, href: HREF.offer(o.id) })),
    ...s.contracts.filter((c) => `${c.id} ${c.type} ${c.counterparty} ${c.mineral}`.toLowerCase().includes(t)).map((c) => ({ id: c.id, sub: `Contract · ${c.counterparty} · ${c.status}`, href: HREF.contract(c.id) })),
    ...s.orders.filter((o) => `${o.id} ${o.contractId} ${o.buyer} ${o.mineral}`.toLowerCase().includes(t)).map((o) => ({ id: o.id, sub: `Order · ${o.buyer} · ${o.status}`, href: HREF.order(o.id) })),
    ...s.payments.filter((p) => `${p.id} ${p.orderId} ${p.payer}`.toLowerCase().includes(t)).map((p) => ({ id: p.id, sub: `Payment · ${p.milestone} · ${p.state}`, href: HREF.payment(p.id) })),
  ].slice(0, 12);

  const rows = s.tradeActivity.filter((a) => (!AREAS[tab] || a.area === AREAS[tab]) && (!t || `${a.ref} ${a.text} ${a.by}`.toLowerCase().includes(t)));
  const { rows: page, pager } = usePaged(rows, 10);

  return (
    <>
      <TradeHeader
        title="Reports & Analytics"
        subtitle="Every listing, offer, signature, delivery and payment event, in one trusted history."
        actions={<PrimaryButton icon={IconDownload} onClick={() => (downloadCSV("trade-records", rows, [["Date", (a) => a.date], ["Area", (a) => a.area], ["Record", (a) => a.ref], ["Event", (a) => a.text], ["By", (a) => a.by]]), toast(`${rows.length} records exported`))}>Export CSV</PrimaryButton>}
      />
      <ReportsTabs active="records" />

      <Card className="flex items-center gap-3 px-5 py-3">
        <IconSearch className="size-5 text-ink/60" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search any listing, request, offer, contract, order or payment ID…" aria-label="Search trade records" className="h-9 flex-1 bg-transparent text-[15px] outline-none" />
      </Card>

      {t.length >= 2 && (
        <Card className="p-5">
          <CardTitle>Matching records</CardTitle>
          <ul className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {matches.map((m) => (
              <li key={m.id + m.sub}><Link href={m.href} className="block rounded-xl bg-page px-4 py-3 hover:bg-gray-100"><b className="text-sm font-medium">{m.id}</b><span className="block text-xs text-ink/60">{m.sub}</span></Link></li>
            ))}
            {matches.length === 0 && <li className="text-sm text-ink/60">Nothing matches “{q}”.</li>}
          </ul>
        </Card>
      )}

      <FilterBar tabs={Object.keys(AREAS)} value={tab} onChange={setTab} />

      <Card className="pt-5">
        <div className="px-5"><CardTitle>Event history</CardTitle></div>
        <div className="mt-4 px-3">
          <table className="w-full text-left">
            <THead cols={["Date", "Record", "Event", "By"]} />
            <tbody>
              {page.map((a) => (
                <tr key={a.id} className="border-b border-gray-100 text-[13px] last:border-0">
                  <Td>{a.date}</Td>
                  <Td strong><Link href={HREF[a.area](a.ref)} className="hover:text-[#1F5B3A] hover:underline">{a.ref}</Link></Td>
                  <Td>{a.text}</Td>
                  <Td>{a.by}</Td>
                </tr>
              ))}
              {page.length === 0 && <tr><td colSpan={4} className="px-3 py-6 text-center text-sm text-ink/60">No events match.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination {...pager} noun="events" />
      </Card>
      {FOOTNOTE}
    </>
  );
}
