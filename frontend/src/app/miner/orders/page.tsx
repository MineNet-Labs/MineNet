"use client";

import { PageHeader } from "@/components/ui";
import { CompanyOrders, Withdrawals } from "@/components/chain/CompanyOrders";
import { HrGate } from "@/components/chain/HrShell";

/** The company's escrow orders (sold and bought) and what the contracts owe it. */
export default function MinerOrdersPage() {
  return (
    <>
      <PageHeader title="Orders & escrow" subtitle="Every sale held in escrow: delivery, release, disputes (answer the claim, add evidence), returns and settlement. Proceeds are credited by the contracts and withdrawn with your wallet." />
      <HrGate what="follow your orders">{(hr) => <><Withdrawals me={hr.me.address as `0x${string}` | undefined} /><CompanyOrders org={hr.org!} detailBase="/miner/orders" /></>}</HrGate>
    </>
  );
}
