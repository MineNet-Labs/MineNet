"use client";

import { PageHeader } from "@/components/ui";
import { HeldLots, IncomingHandovers } from "@/components/chain/Custody";
import { OrgGate } from "@/components/chain/HrShell";

/** Intake on-chain: confirm lots handed to you, record processing intake, hand lots on. */
export default function InventoryPage() {
  return (
    <>
      <PageHeader title="Inventory" subtitle="Lots handed to your plant wait for your signature: confirm receipt (custody moves on the passport), record intake with the measured weight, and hand outputs on to the next custodian." />
      <OrgGate what="receive lots">{(me) => (
        <div className="grid gap-5">
          <IncomingHandovers me={me.address} />
          <HeldLots org={me.orgId} checkpoints={["ProcessingIn", "WarehouseOut"]} title="In your custody" empty="Nothing in your custody yet." extra={["tag"]} />
        </div>
      )}</OrgGate>
    </>
  );
}
