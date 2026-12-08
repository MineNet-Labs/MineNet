"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { IconArrowLeft } from "@tabler/icons-react";
import { Card, Empty, StatusBadge } from "@/components/ui";
import { EvidenceFiles } from "@/components/chain/ChainUI";
import { OrgGate } from "@/components/chain/HrShell";
import { MakeOfferModal } from "@/components/chain/OfferForms";
import { TradeHeader } from "@/components/trade/common";
import { fmtGrams, fmtPrice, fmtTime, humanize, shortHex, useSubgraph } from "@/lib/subgraph";

type Detail = { id: string; status: string; price: string; priceCurrency: string; priceModel: string; deliveryWindow: string; expiresAt: string; termsHash: string; createdAt: string; seller: { id: string; organization: { id: string } | null }; lot: { id: string; mineralName: string | null; quantity: string }; order: { id: string } | null };

/** One listing on-chain. Buyers buy it from the Marketplace page or make an offer here; sellers manage it from My listings. */
export function ListingDetail() {
  const { id } = useParams<{ id: string }>();
  return (
    <div className="space-y-5">
      <Link href="/trade/marketplace" className="inline-flex items-center gap-2 text-sm text-ink/70 hover:text-ink"><IconArrowLeft className="size-4" /> Marketplace</Link>
      <OrgGate what="see this listing">{(me) => <View id={decodeURIComponent(id)} org={me.orgId} />}</OrgGate>
    </div>
  );
}

function View({ id, org }: { id: string; org: string }) {
  const [offering, setOffering] = useState(false);
  const { data } = useSubgraph<{ listing: Detail | null }>(["listing", id], `query($id: ID!) { listing(id: $id) { id status price priceCurrency priceModel deliveryWindow expiresAt termsHash createdAt seller { id organization { id } } lot { id mineralName quantity } order { id } } }`, { id }, { refetchMs: 20_000 });
  if (!data) return <p className="text-sm text-ink/60">Reading the listing…</p>;
  const l = data.listing;
  if (!l) return <Empty>Listing #{id} is not on-chain.</Empty>;
  const mine = l.seller.organization?.id === org;
  return (
    <>
      <TradeHeader title={`Listing #${l.id}`} subtitle={`Lot #${l.lot.id} · ${humanize(l.lot.mineralName)} · ${fmtGrams(l.lot.quantity)}`} actions={<StatusBadge tone={l.status === "ACTIVE" ? "success" : "neutral"}>{humanize(l.status)}</StatusBadge>} />
      <Card className="grid grid-cols-2 gap-4 p-5 text-sm md:grid-cols-4">
        <p><span className="block text-xs text-ink/60">Price</span>{fmtPrice(l)}</p>
        <p><span className="block text-xs text-ink/60">Delivery within</span>{Number(l.deliveryWindow) / 86_400} days</p>
        <p><span className="block text-xs text-ink/60">Open until</span>{fmtTime(l.expiresAt)}</p>
        <p><span className="block text-xs text-ink/60">Seller</span><span className="font-mono text-xs">{shortHex(l.seller.id)}</span></p>
        <p><span className="block text-xs text-ink/60">Lot passport</span><Link href={`/explorer/lot/${l.lot.id}`} className="underline">#{l.lot.id}</Link></p>
        {l.order && <p><span className="block text-xs text-ink/60">Sold in order</span><Link href={`/trade/orders/${l.order.id}`} className="underline">#{l.order.id}</Link></p>}
        {!/^0x0+$/.test(l.termsHash) && <div><span className="block text-xs text-ink/60">Terms</span><EvidenceFiles anchor={l.termsHash} compact /></div>}
      </Card>
      {l.status === "ACTIVE" && (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
          {mine ? <><span>Change the price or withdraw it from My listings.</span><Link href="/trade/listings" className="rounded-full border border-gray-300 px-5 py-2 font-semibold">My listings</Link></>
            : <><span>Buy now from the Marketplace, or propose your own price with a signed offer.</span><span className="flex gap-2"><Link href="/trade/marketplace" className="rounded-full bg-[#1F5B3A] px-5 py-2 font-semibold text-white">Buy</Link><button onClick={() => setOffering(true)} className="rounded-full border border-gray-300 px-5 py-2 font-semibold">Make offer</button></span></>}
        </Card>
      )}
      {offering && <MakeOfferModal side="buyer" lotId={l.lot.id} onClose={() => setOffering(false)} />}
    </>
  );
}
