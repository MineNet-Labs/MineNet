"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { IconPlus } from "@tabler/icons-react";
import { Card, CardTitle, DateRange, Modal, Pagination, PrimaryButton, usePaged } from "@/components/ui";
import { FOOTNOTE, FilterBar, NoteCard, RowLink, StatGrid, StatusBadge, THead, Td, TradeHeader, TradeStat, offerTone, useTableControls } from "@/components/trade/common";
import { OfferModal } from "@/components/trade/forms";
import { useStore } from "@/lib/store";
import { daysUntil } from "@/lib/domain";
import { parseDate } from "@/lib/data";
import { kgs, pad2, usd, type BuyerRequest, type Offer } from "@/lib/trade";

const TABS: Record<string, (o: Offer) => boolean> = {
  Received: (o) => o.direction === "received",
  Sent: (o) => o.direction === "sent",
  "Pending response": (o) => o.status === "Pending response",
  Counteroffers: (o) => o.status === "Countered" || (o.status === "Pending response" && o.versions.length > 1),
  Accepted: (o) => o.status === "Accepted",
  Rejected: (o) => o.status === "Rejected" || o.status === "Withdrawn",
  Expired: (o) => o.status === "Expired",
};
const COUNTED = ["Received", "Sent", "Pending response", "Counteroffers"];

export default function OffersPage() {
  const q = useSearchParams();
  const s = useStore((x) => x);
  const [tab, setTab] = useState(q.get("tab") && TABS[q.get("tab")!] ? q.get("tab")! : "Received");
  const [pick, setPick] = useState(false);
  const [req, setReq] = useState<BuyerRequest | null>(null);
  const offers = s.tradeOffers;
  const awaiting = offers.filter((o) => o.direction === "received" && o.status === "Pending response");
  const sent = offers.filter((o) => o.direction === "sent");
  const negotiating = offers.filter((o) => o.versions.length > 1 && (o.status === "Pending response" || o.status === "Countered"));

  const { rows, controls } = useTableControls(
    offers.filter(TABS[tab]),
    (o) => `${o.id} ${o.mineral} ${o.counterparty}`,
    { label: "Filter", options: [...new Set(offers.map((o) => o.mineral))], get: (o) => o.mineral },
    [
      { label: "Newest first", by: (a, b) => b.id.localeCompare(a.id) },
      { label: "Expires soonest", by: (a, b) => (parseDate(a.expires) || Infinity) - (parseDate(b.expires) || Infinity) },
      { label: "Highest value", by: (a, b) => b.qtyKg * b.priceKg - a.qtyKg * a.priceKg },
    ],
  );
  const { rows: page, pager } = usePaged(rows, 6);
  const counts = Object.fromEntries(COUNTED.map((t) => [t, offers.filter(TABS[t]).length]));
  const expiresLabel = (o: Offer) => (o.status === "Accepted" ? `${o.expires.slice(0, 6)} · Accepted` : o.status === "Rejected" || o.status === "Withdrawn" ? "—" : daysUntil(o.expires) === 0 ? "Today" : o.expires);
  const open = s.buyerRequests.filter((r) => !r.mine && r.status !== "Closed");

  return (
    <>
      <TradeHeader title="Offers & Negotiations" subtitle="Keep every proposal, revision and decision in one place." actions={<><DateRange /><PrimaryButton icon={IconPlus} onClick={() => setPick(true)}>New Offer</PrimaryButton></>} />

      <StatGrid>
        <TradeStat label="Awaiting your response" value={pad2(awaiting.length)} note={`${awaiting.filter((o) => daysUntil(o.expires) <= 2).length} expire in the next 48 hours`} tone="violet" spark={[2, 4, 3, 5, 4, 6, 5]} />
        <TradeStat label="Sent offers" value={pad2(sent.length)} note={`${sent.filter((o) => o.status === "Pending response").length} pending buyer response`} spark={[3, 3, 4, 3, 5, 4, 6]} />
        <TradeStat label="In negotiation" value={pad2(negotiating.length)} note="Versioned terms and messages" tone="orange" spark={[2, 3, 2, 4, 5, 4, 6]} />
        <TradeStat label="Accepted" value={pad2(offers.filter((o) => o.status === "Accepted").length)} note="Converted to contract drafts" tone="red" spark={[1, 2, 1, 3, 2, 4, 5]} />
      </StatGrid>

      <FilterBar tabs={Object.keys(TABS)} value={tab} onChange={setTab} counts={counts} />

      <Card className="pt-5">
        <div className="px-5"><CardTitle action={controls}>Offers inbox</CardTitle></div>
        <div className="mt-4 px-3">
          <table className="w-full text-left">
            <THead cols={["Offer / mineral", "Counterparty", "Quantity", "Total / USD", "Expires", "Status"]} />
            <tbody>
              {page.map((o) => (
                <RowLink key={o.id} href={`/trade/offers/${o.id}`}>
                  <Td strong>{o.id} · {o.mineral}</Td>
                  <Td>{o.counterparty}</Td>
                  <Td>{kgs(o.qtyKg)}</Td>
                  <Td>{usd(o.qtyKg * o.priceKg)}</Td>
                  <Td>{expiresLabel(o)}</Td>
                  <Td><StatusBadge tone={offerTone[o.status]}>{o.status}</StatusBadge></Td>
                </RowLink>
              ))}
              {page.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-sm text-ink/60">No offers here.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination {...pager} noun="records" />
      </Card>

      <NoteCard title="Every proposal keeps its history">An accepted offer can create a contract draft. It is not a signed contract. Submitted terms can only change through a new revision.</NoteCard>
      {FOOTNOTE}

      {pick && (
        <Modal title="New offer" subtitle="Choose the buyer request you are offering on." onClose={() => setPick(false)}>
          <ul className="divide-y divide-gray-100">
            {open.map((r) => (
              <li key={r.id}>
                <button onClick={() => (setPick(false), setReq(r))} className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-left text-sm hover:bg-page">
                  <span><b className="font-medium">{r.id}</b> · {r.product} · {r.buyer}</span>
                  <span className="text-ink/60">{kgs(r.remainingKg)} · USD {r.minKg}–{r.maxKg}</span>
                </button>
              </li>
            ))}
            {open.length === 0 && <li className="py-3 text-sm text-ink/60">No open buyer requests.</li>}
          </ul>
        </Modal>
      )}
      {req && <OfferModal to={req.buyer} mineral={req.mineral} qtyKg={req.remainingKg} priceKg={req.maxKg} requestId={req.id} onClose={() => setReq(null)} />}
    </>
  );
}
