"use client";

import { OrgGate } from "@/components/chain/HrShell";
import { SupplyAgreements } from "@/components/chain/SupplyAgreements";
import { TradeHeader } from "@/components/trade/common";

/** Supply agreements on-chain (B2B), buyer or seller side. */
export default function TradeContractsPage() {
  return (
    <div className="space-y-5">
      <TradeHeader title="Supply agreements" subtitle="Long-term contracts signed by both companies on-chain. Buyers fund each delivery into escrow; sellers dispatch lots; payment follows acceptance." />
      <OrgGate what="manage supply agreements">{(me) => <SupplyAgreements org={me.orgId} me={me.address} />}</OrgGate>
    </div>
  );
}
