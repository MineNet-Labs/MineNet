"use client";

import { BuyerMarket } from "@/components/chain/BuyerMarket";
import { OrgGate } from "@/components/chain/HrShell";
import { TradeHeader } from "@/components/trade/common";

/** The company's buy requests on-chain (Marketplace.createBuyRequest / cancelBuyRequest). */
export default function TradeRequestsPage() {
  return (
    <div className="space-y-5">
      <TradeHeader title="Buy requests" subtitle="Ask for a mineral at a maximum price; sellers fill it with inspected lots. The deposit sits in the contract and the unused part comes back." />
      <OrgGate what="post buy requests">{(me) => <BuyerMarket org={me.orgId} me={me.address} initialTab="requests" />}</OrgGate>
    </div>
  );
}
