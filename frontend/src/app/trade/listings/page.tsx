"use client";

import { OrgGate } from "@/components/chain/HrShell";
import { SellerMarket } from "@/components/chain/SellerMarket";
import { TradeHeader } from "@/components/trade/common";

/** Selling on-chain: the company's listings and buyers' open requests. */
export default function TradeListingsPage() {
  return (
    <div className="space-y-5">
      <TradeHeader title="My listings" subtitle="List lots you own for sale in USDC, change prices, withdraw listings, or fill a buyer's open request. Every action is signed by your wallet." />
      <OrgGate what="sell on the marketplace">{(me) => <SellerMarket org={me.orgId} />}</OrgGate>
    </div>
  );
}
