"use client";

import { PageHeader } from "@/components/ui";
import { HrGate } from "@/components/chain/HrShell";
import { SellerMarket } from "@/components/chain/SellerMarket";

/** Selling on-chain (Marketplace): list lots, reprice or withdraw listings, and fill buyers' open requests. */
export default function MarketplacePage() {
  return (
    <>
      <PageHeader title="Marketplace" subtitle="List lots for buyers to purchase into escrow, or fill a buyer's open request with one of your lots. Every action is signed by your wallet." />
      <HrGate what="sell on the marketplace">{(hr) => <SellerMarket org={hr.org!} />}</HrGate>
    </>
  );
}
