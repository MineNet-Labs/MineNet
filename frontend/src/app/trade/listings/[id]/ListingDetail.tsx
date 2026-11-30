"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { IconHeart, IconHeartFilled, IconMessages, IconPackage, IconSend } from "@tabler/icons-react";
import { Card, CardTitle, PrimaryButton, RowMenu } from "@/components/ui";
import { DetailHeader, Facts, NotFound } from "@/components/DetailShell";
import { MineralArt, StatusBadge, listingTone, offerTone } from "@/components/trade/common";
import { OfferModal } from "@/components/trade/forms";
import { useListingActions } from "@/components/trade/actions";
import { useStore } from "@/lib/store";
import { ME_ORG, committedKg, kgs, toggleSaved, usd } from "@/lib/trade";
import { Split } from "@/components/Split";

export function ListingDetail() {
  const { id } = useParams<{ id: string }>();
  const s = useStore((x) => x);
  const [offer, setOffer] = useState(false);
  const acts = useListingActions();
  const l = s.tradeListings.find((x) => x.id === id);
  if (!l) return <NotFound what="Listing" id={id} back="/trade/marketplace" backLabel="Marketplace" />;
  const mine = l.seller === ME_ORG;
  const lot = s.tradeLots.find((t) => t.id === l.lotId);
  const offers = s.tradeOffers.filter((o) => o.listingId === l.id);
  const fav = s.savedListings.includes(l.id);

  return (
    <>
      <DetailHeader
        back={mine ? "/trade/listings" : "/trade/marketplace"}
        backLabel={mine ? "My Listings" : "Marketplace"}
        title={`${l.id} · ${l.product}`}
        badge={<StatusBadge tone={listingTone[l.status]}>{l.status}</StatusBadge>}
        subtitle={`${l.seller} • Rwanda · ${l.origin}`}
        actions={
          mine ? (
            <div className="flex items-center gap-2 rounded-2xl bg-white px-3 py-1.5 shadow-sm"><span className="text-sm text-ink/70">Listing actions</span><RowMenu items={acts.menu(l)} /></div>
          ) : (
            <>
              <button onClick={() => toggleSaved(l.id)} className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-3 text-[15px] hover:bg-page">{fav ? <IconHeartFilled className="size-5 text-[#1F5B3A]" /> : <IconHeart className="size-5" />} {fav ? "Saved" : "Save"}</button>
              {l.status === "Published" && l.availableKg > 0 && <PrimaryButton icon={IconSend} onClick={() => setOffer(true)}>Make offer</PrimaryButton>}
            </>
          )
        }
      />

      <Split cols="xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <CardTitle icon={IconPackage}>Commercial terms</CardTitle>
            <div className="mt-4">
              <Facts cols={3} items={[["Available", kgs(l.availableKg)], ["Listed", kgs(l.listedKg)], ["Asking price", `${usd(l.priceKg)} / kg`], ["Value of available", usd(l.availableKg * l.priceKg)], ["Valid until", l.validity || "Not set"], ["Delivery", l.delivery]]} />
            </div>
          </Card>
          <Card className="p-5">
            <CardTitle icon={IconMessages}>Offers on this listing</CardTitle>
            <ul className="mt-3 divide-y divide-gray-100 text-sm">
              {offers.map((o) => (
                <li key={o.id}>
                  <Link href={`/trade/offers/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 hover:text-[#1F5B3A]">
                    <span><b className="font-medium">{o.id}</b> · {o.counterparty} · {kgs(o.qtyKg)} at {usd(o.priceKg)} / kg</span>
                    <StatusBadge tone={offerTone[o.status]}>{o.status}</StatusBadge>
                  </Link>
                </li>
              ))}
              {offers.length === 0 && <li className="py-3 text-ink/60">No offers yet.</li>}
            </ul>
          </Card>
        </div>
        <Card className="p-5">
          <MineralArt mineral={l.mineral} className="h-36" />
          <h3 className="mt-4 font-sans text-lg font-semibold">Linked source record</h3>
          <p className="mt-1 text-xs text-ink/60">Read-only. Listing changes never alter official mineral records.</p>
          <div className="mt-4">
            <Facts cols={2} items={[["Source lot", l.lotId], ["Mineral", l.mineral], ["Origin", l.origin], ["Assay", lot?.assay ?? "Linked official assay"], ...(mine && lot ? ([["Eligible", kgs(lot.eligibleKg)], ["Committed on lot", kgs(committedKg(s, lot.id))]] as [string, string][]) : [])]} />
          </div>
        </Card>
      </Split>

      {offer && <OfferModal to={l.seller} mineral={l.mineral} qtyKg={l.availableKg} priceKg={l.priceKg} listingId={l.id} onClose={() => setOffer(false)} />}
      {acts.modal}
    </>
  );
}
