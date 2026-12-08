"use client";

import { CompanyOrders } from "@/components/chain/CompanyOrders";
import { OrgGate } from "@/components/chain/HrShell";
import { TradeHeader } from "@/components/trade/common";

/** The company's escrow orders, bought and sold, with each step signed on-chain. */
export default function TradeOrdersPage() {
  return (
    <div className="space-y-5">
      <TradeHeader title="Orders" subtitle="Every sale held in escrow: record delivery, release payment, dispute, return and settle. Each step is a signed transaction." />
      <OrgGate what="follow your orders">{(me) => <CompanyOrders org={me.orgId} detailBase="/trade/orders" />}</OrgGate>
    </div>
  );
}
