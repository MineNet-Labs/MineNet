"use client";

import { CompanyOrders, Withdrawals } from "@/components/chain/CompanyOrders";
import { OrgGate } from "@/components/chain/HrShell";
import { TradeHeader } from "@/components/trade/common";

/** What the contracts owe this wallet, and the orders behind it. */
export default function TradePaymentsPage() {
  return (
    <div className="space-y-5">
      <TradeHeader title="Payments & settlements" subtitle="Payments move through escrow, never by hand: proceeds, refunds and unused deposits are credited by the contracts and withdrawn here with your wallet." />
      <OrgGate what="see your payments">{(me) => <><Withdrawals me={me.address} /><CompanyOrders org={me.orgId} detailBase="/trade/orders" /></>}</OrgGate>
    </div>
  );
}
