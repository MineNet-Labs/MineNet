"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { encodeOffer, savedOffers } from "@/lib/chain/offers";

/** Old offer links (/trade/offers/<nonce>) open the signed offer when this device holds it, else the offers list. */
export function OfferDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  useEffect(() => {
    const s = savedOffers().find((x) => String(x.offer.nonce) === decodeURIComponent(id));
    router.replace(s ? `/offer?o=${encodeOffer(s)}` : "/trade/offers");
  }, [id, router]);
  return <p className="text-sm text-ink/60">Opening the offer…</p>;
}
