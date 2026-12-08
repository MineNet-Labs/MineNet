"use client";

import { BuyerMarket } from "@/components/chain/BuyerMarket";
import { OrgGate } from "@/components/chain/HrShell";
import { TradeHeader } from "@/components/trade/common";

/** Buying on-chain: inspected lots for sale (buy into escrow or make a signed offer). */
export default function TradeMarketplacePage() {
  return (
    <div className="space-y-5">
      <TradeHeader title="Marketplace" subtitle="Inspected lots for sale. Buying moves USDC into escrow until you confirm delivery; every step is signed by your wallet." />
      <OrgGate what="buy on the marketplace">{(me) => <BuyerMarket org={me.orgId} me={me.address} />}</OrgGate>
    </div>
  );
}
