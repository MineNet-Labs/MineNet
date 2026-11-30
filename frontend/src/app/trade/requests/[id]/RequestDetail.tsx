"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { IconBookmark, IconBookmarkFilled, IconCircleCheck, IconListCheck, IconMessages, IconSend, IconX } from "@tabler/icons-react";
import { Card, CardTitle, PrimaryButton, toast } from "@/components/ui";
import { DetailHeader, Facts, NotFound } from "@/components/DetailShell";
import { StatusBadge, offerTone, requestTone, ask } from "@/components/trade/common";
import { OfferModal } from "@/components/trade/forms";
import { useStore } from "@/lib/store";
import { ME_ORG, closeRequest, kgs, toggleSavedRequest, usd } from "@/lib/trade";
import { Split } from "@/components/Split";

export function RequestDetail() {
  const { id } = useParams<{ id: string }>();
  const s = useStore((x) => x);
  const [offer, setOffer] = useState<null | { qty: number; price: number; listingId?: string }>(null);
  const r = s.buyerRequests.find((x) => x.id === id);
  if (!r) return <NotFound what="Request" id={id} back="/trade/requests" backLabel="Buyer Requests" />;
  const offers = s.tradeOffers.filter((o) => o.requestId === r.id);
  const myListings = s.tradeListings.filter((l) => l.seller === ME_ORG && l.mineral === r.mineral && l.availableKg > 0 && ["Published", "Reserved", "Paused"].includes(l.status));
  const saved = s.savedRequests.includes(r.id);
  const openForOffers = r.status !== "Closed" && !r.mine;
  const alreadyOffered = offers.some((o) => o.direction === "sent" && o.status === "Pending response");

  return (
    <>
      <DetailHeader
        back="/trade/requests"
        backLabel="Buyer Requests"
        title={`${r.id} · ${r.product}`}
        badge={<StatusBadge tone={requestTone[r.status]}>{r.status}</StatusBadge>}
        subtitle={`${r.buyer}${r.mine ? " (you)" : ""} · deliver to ${r.city} by ${r.deadline}`}
        actions={
          <>
            <button onClick={() => (toggleSavedRequest(r.id), toast(saved ? "Removed from saved" : "Request saved"))} className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-3 text-[15px] hover:bg-page">{saved ? <IconBookmarkFilled className="size-5 text-[#1F5B3A]" /> : <IconBookmark className="size-5" />} {saved ? "Saved" : "Save"}</button>
            {r.mine && r.status !== "Closed" && <button onClick={() => ask({ title: `Close ${r.id}?`, message: "Sellers can no longer send offers. Offers already received stay in your inbox.", confirmLabel: "Close request", tone: "danger" }, () => (closeRequest(r.id), toast(`${r.id} closed`)))} className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-3 text-[15px] text-danger hover:bg-page"><IconX className="size-5" /> Close request</button>}
            {openForOffers && <PrimaryButton icon={IconSend} onClick={() => setOffer({ qty: Math.min(r.remainingKg, myListings[0]?.availableKg ?? r.remainingKg), price: r.maxKg, listingId: myListings[0]?.id })}>Submit offer</PrimaryButton>}
          </>
        }
      />

      <Split cols="xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <CardTitle icon={IconListCheck}>What the buyer needs</CardTitle>
            <div className="mt-4"><Facts cols={3} items={[["Requested", kgs(r.qtyKg)], ["Remaining", kgs(r.remainingKg)], ["Target price", `USD ${r.minKg}–${r.maxKg} / kg`], ["Delivery", r.city], ["Deadline", r.deadline], ["Offers received", r.offers]]} /></div>
            <ul className="mt-5 space-y-2 text-sm">
              {r.requirements.map((q) => <li key={q} className="flex items-center gap-2"><IconCircleCheck className="size-4 text-[#1F5B3A]" /> {q[0].toUpperCase() + q.slice(1)}</li>)}
            </ul>
          </Card>
          <Card className="p-5">
            <CardTitle icon={IconMessages}>Offers on this request</CardTitle>
            <ul className="mt-3 divide-y divide-gray-100 text-sm">
              {offers.map((o) => (
                <li key={o.id}>
                  <Link href={`/trade/offers/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 hover:text-[#1F5B3A]">
                    <span><b className="font-medium">{o.id}</b> · {o.direction === "sent" ? `from ${ME_ORG}` : `from ${o.counterparty}`} · {kgs(o.qtyKg)} at {usd(o.priceKg)} / kg</span>
                    <StatusBadge tone={offerTone[o.status]}>{o.status}</StatusBadge>
                  </Link>
                </li>
              ))}
              {offers.length === 0 && <li className="py-3 text-ink/60">{r.offers ? `${r.offers} offers from other sellers are private to the buyer.` : "No offers yet."}</li>}
            </ul>
          </Card>
        </div>
        {!r.mine && (
          <Card className="p-5">
            <CardTitle>Your matching supply</CardTitle>
            <ul className="mt-3 divide-y divide-gray-100 text-sm">
              {myListings.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-3">
                  <span><Link href={`/trade/listings/${l.id}`} className="font-medium hover:underline">{l.id}</Link><span className="block text-xs text-ink/60">{kgs(l.availableKg)} · {usd(l.priceKg)} / kg</span></span>
                  {openForOffers && <button onClick={() => setOffer({ qty: Math.min(r.remainingKg, l.availableKg), price: Math.min(Math.max(l.priceKg, r.minKg), r.maxKg), listingId: l.id })} className="rounded-full bg-page px-4 py-2 text-sm font-medium hover:bg-gray-100">Offer this</button>}
                </li>
              ))}
              {myListings.length === 0 && <li className="py-3 text-ink/60">No eligible {r.mineral.toLowerCase()} listed. <Link href="/trade/listings" className="text-[#1F5B3A] hover:underline">Create a listing</Link></li>}
            </ul>
            {alreadyOffered && <p className="mt-2 text-xs text-ink/60">You already have an offer pending on this request.</p>}
          </Card>
        )}
      </Split>

      {offer && <OfferModal to={r.buyer} mineral={r.mineral} qtyKg={offer.qty} priceKg={offer.price} requestId={r.id} listingId={offer.listingId} onClose={() => setOffer(null)} />}
    </>
  );
}
