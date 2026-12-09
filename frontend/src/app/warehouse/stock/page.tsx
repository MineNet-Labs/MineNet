"use client";

import { PageHeader } from "@/components/ui";
import { HeldLots } from "@/components/chain/Custody";
import { OrgGate } from "@/components/chain/HrShell";
import { CRUMB } from "@/components/warehouse/common";

/** Stock on-chain: every lot in the warehouse's custody, with check-in/out weights, tags and handovers. */
export default function WarehouseStockPage() {
  return (
    <div className="space-y-5">
      <PageHeader crumb={CRUMB} title="Stock" subtitle="Every lot your warehouse holds on-chain. Weigh in and out, bind a tag, or hand a lot to the next custodian; each step is signed by your wallet." />
      <OrgGate what="see your stock">{(me) => <HeldLots org={me.orgId} checkpoints={["WarehouseIn", "WarehouseOut"]} empty="No lots in your custody." extra={["tag"]} />}</OrgGate>
    </div>
  );
}
