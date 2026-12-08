"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { IconLink, IconSignature } from "@tabler/icons-react";
import { Card, Empty, PrimaryButton, inputClass, toast } from "@/components/ui";
import { OrgGate } from "@/components/chain/HrShell";
import { MakeOfferModal, OfferLinkModal } from "@/components/chain/OfferForms";
import { TradeHeader } from "@/components/trade/common";
import { decodeOffer, encodeOffer, savedOffers, type SignedOffer } from "@/lib/chain/offers";
import { fmtTime, fmtUsd6, shortHex } from "@/lib/subgraph";

/**
 * Private offers: signed in the wallet (EIP-712) and sent as a link; the other
 * company accepts on-chain (Marketplace.acceptOffer) or the signer cancels.
 */
export default function TradeOffersPage() {
  return (
    <div className="space-y-5">
      <TradeHeader title="Offers" subtitle="Negotiate privately: sign an offer with your wallet and send the link. When the other company accepts, the contract moves the price into escrow and opens the order." />
      <OrgGate what="make offers">{(me) => <Offers me={me.address.toLowerCase()} />}</OrgGate>
    </div>
  );
}

function Offers({ me }: { me: string }) {
  const [making, setMaking] = useState<"buyer" | "seller" | null>(null);
  const [showing, setShowing] = useState<SignedOffer | null>(null);
  const [link, setLink] = useState("");
  const router = useRouter();
  const [mine] = useState(() => savedOffers().filter((s) => s.signer.toLowerCase() === me));

  const open = () => {
    const code = link.includes("o=") ? new URL(link, "https://x").searchParams.get("o") ?? "" : link;
    const s = decodeOffer(code);
    if (!s) return toast("That is not an offer link", "error");
    router.push(`/offer?o=${encodeOffer(s)}`);
  };

  return (
    <>
      <div className="flex flex-wrap justify-end gap-2">
        <PrimaryButton icon={IconSignature} onClick={() => setMaking("buyer")}>Offer to buy a lot</PrimaryButton>
        <button onClick={() => setMaking("seller")} className="rounded-full border border-gray-300 px-5 py-2.5 text-sm font-semibold">Offer one of my lots</button>
      </div>
      <Card className="flex flex-wrap items-center gap-3 p-5 text-sm">
        <IconLink className="size-5 text-[#1F5B3A]" />
        <span className="font-medium">Received an offer link?</span>
        <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Paste it here" className={`${inputClass} min-w-64 flex-1`} />
        <button onClick={open} disabled={!link} className="rounded-full bg-[#1F5B3A] px-5 py-2 font-semibold text-white disabled:opacity-40">Open</button>
      </Card>
      <Card className="overflow-x-auto px-2 py-4">
        <p className="px-3 pb-3 text-sm font-semibold">Offers you signed on this device</p>
        {mine.length === 0 ? <Empty>No signed offers yet.</Empty> : (
          <table className="w-full text-left text-sm">
            <thead className="bg-head"><tr>{["Lot", "You are", "Counterparty", "Price", "Valid until", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {mine.map((s) => {
                const buyer = s.offer.buyer.toLowerCase() === me;
                return (
                  <tr key={String(s.offer.nonce)} className="border-b border-gray-100 last:border-0">
                    <td className="px-3 py-3 font-medium"><Link href={`/explorer/lot/${s.offer.tokenId}`} className="hover:underline">Lot #{String(s.offer.tokenId)}</Link></td>
                    <td className="px-3">{buyer ? "Buyer" : "Seller"}</td>
                    <td className="px-3 font-mono text-xs">{shortHex(buyer ? s.offer.seller : s.offer.buyer)}</td>
                    <td className="px-3">{fmtUsd6(s.offer.amount.toString())}</td>
                    <td className="px-3">{fmtTime(String(s.offer.deadline))}</td>
                    <td className="px-3 text-right"><span className="flex justify-end gap-2"><button onClick={() => setShowing(s)} className="text-xs underline">Link</button><Link href={`/offer?o=${encodeOffer(s)}`} className="text-xs font-medium text-[#1F5B3A] underline">Status / cancel</Link></span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
      {making && <MakeOfferModal side={making} onClose={() => setMaking(null)} />}
      {showing && <OfferLinkModal signed={showing} onClose={() => setShowing(null)} />}
    </>
  );
}
