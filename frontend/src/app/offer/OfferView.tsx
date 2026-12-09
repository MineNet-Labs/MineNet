"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { IconCircleCheck, IconCircleX } from "@tabler/icons-react";
import { PublicShell } from "@/components/landing/PublicShell";
import { Addr, Fact, LotLink, Notice, W, card } from "@/components/explorer/common";
import { ChainGate } from "@/components/chain/ChainUI";
import { useChain } from "@/components/chain/useChain";
import { Toaster, toast } from "@/components/ui/Toast";
import { C, USDC } from "@/lib/chain/contracts";
import { OFFER_DOMAIN, OFFER_TYPES, decodeOffer, type SignedOffer } from "@/lib/chain/offers";
import { fmtDateTime, fmtUsd6 } from "@/lib/subgraph";
import { verifyTypedData } from "viem";

/** A signed private offer opened from its link: check it, then accept it (the other party) or cancel it (the signer). */
export function OfferView() {
  const signed = decodeOffer(useSearchParams().get("o") ?? "");
  return (
    <PublicShell>
      <section className={`${W} pt-10 pb-14`}>
        <h1 className="text-3xl font-bold">Private offer</h1>
        {!signed ? <div className="mt-6"><Notice>This link does not hold a valid offer. Ask the sender for it again.</Notice></div> : <Body signed={signed} />}
      </section>
      <Toaster />
    </PublicShell>
  );
}

function Body({ signed }: { signed: SignedOffer }) {
  const { offer: o, signature, signer } = signed;
  const { address, send, read, busy } = useChain();
  const check = useQuery({
    queryKey: ["offer-check", signature],
    queryFn: async () => {
      const valid = await verifyTypedData({ address: signer, domain: OFFER_DOMAIN, types: OFFER_TYPES, primaryType: "Offer", message: o, signature }).catch(() => false);
      const used = await read<boolean>({ ...C.market, functionName: "nonceUsed", args: [signer, o.nonce] });
      return { valid, used };
    },
    refetchInterval: 15_000,
  });
  const [now] = useState(() => Date.now());
  const expired = Number(o.deadline) * 1000 < now;
  const me = address?.toLowerCase();
  const signerSide = signer.toLowerCase() === o.buyer.toLowerCase() ? "buyer" : "seller";
  const iAmSigner = me === signer.toLowerCase();
  const iAmOther = !iAmSigner && (me === o.buyer.toLowerCase() || me === o.seller.toLowerCase());
  const live = check.data?.valid && !check.data.used && !expired;

  const accept = async () => {
    if (me === o.buyer.toLowerCase()) {
      const balance = await read<bigint>({ ...USDC, functionName: "balanceOf", args: [o.buyer] });
      if (balance < o.amount) return void toast(`You need ${fmtUsd6(o.amount.toString())} USDC`, "error");
      const allowance = await read<bigint>({ ...USDC, functionName: "allowance", args: [o.buyer, C.market.address] });
      if (allowance < o.amount) await send("Approve USDC", { ...USDC, functionName: "approve", args: [C.market.address, o.amount] });
    }
    await send("Accept offer", { ...C.market, functionName: "acceptOffer", args: [o, signature] });
    void check.refetch();
  };

  return (
    <>
      <div className={`${card} mt-6 p-6`}>
        <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
          <Fact label="Lot"><LotLink id={String(o.tokenId)} /></Fact>
          <Fact label="Price">{fmtUsd6(o.amount.toString())} USDC</Fact>
          <Fact label="Seller"><Addr a={o.seller} /></Fact>
          <Fact label="Buyer"><Addr a={o.buyer} /></Fact>
          <Fact label="Delivery within">{o.deliveryWindow / 86_400} days</Fact>
          <Fact label="Valid until">{fmtDateTime(String(o.deadline))}</Fact>
          <Fact label="Signed by">the {signerSide}</Fact>
          <Fact label="Status">
            {check.isLoading ? "Checking…" : !check.data?.valid ? <span className="inline-flex items-center gap-1 text-red-600"><IconCircleX className="size-4" /> Bad signature</span>
              : check.data.used ? "Accepted or cancelled" : expired ? "Expired" : <span className="inline-flex items-center gap-1 text-[#1F5B3A]"><IconCircleCheck className="size-4" /> Open, signature valid</span>}
          </Fact>
        </div>
      </div>
      <div className="mt-6">
        <ChainGate what="accept or cancel this offer">
          {iAmOther && live ? (
            <div className={`${card} flex flex-wrap items-center justify-between gap-3 p-6 text-sm`}>
              <span>{me === o.buyer.toLowerCase() ? `Accepting pays ${fmtUsd6(o.amount.toString())} USDC into escrow; it is released to the seller once you confirm delivery.` : "Accepting locks the lot in escrow for this buyer; you are paid when they confirm delivery."}</span>
              <button disabled={!!busy} onClick={() => void accept().catch(() => {})} className="rounded-full bg-[#1F5B3A] px-6 py-2.5 font-semibold text-white disabled:opacity-50">{busy ? "Waiting for wallet…" : "Accept offer"}</button>
            </div>
          ) : iAmSigner && live ? (
            <div className={`${card} flex flex-wrap items-center justify-between gap-3 p-6 text-sm`}>
              <span>You signed this offer. Cancelling makes the link useless for good.</span>
              <button disabled={!!busy} onClick={() => void send("Cancel offer", { ...C.market, functionName: "cancelOfferNonce", args: [o.nonce] }).then(() => check.refetch()).catch(() => {})} className="rounded-full border border-gray-300 px-6 py-2.5 font-semibold disabled:opacity-50">{busy ? "Waiting for wallet…" : "Cancel offer"}</button>
            </div>
          ) : (
            <Notice>{live ? "Connect the buyer's or seller's wallet to act on this offer." : "This offer can no longer be accepted."} <Link href="/explorer" className="underline">Explorer</Link></Notice>
          )}
        </ChainGate>
      </div>
    </>
  );
}
