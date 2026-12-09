"use client";

import { PageHeader } from "@/components/ui";
import { HeldLots, IncomingHandovers } from "@/components/chain/Custody";
import { OrgGate } from "@/components/chain/HrShell";
import { CRUMB } from "@/components/warehouse/common";

/** Receiving on-chain: confirm the lots handed to you, then check them in with their weight. */
export default function WarehouseReceivingPage() {
  return (
    <div className="space-y-5">
      <PageHeader crumb={CRUMB} title="Receiving" subtitle="Lots handed to your warehouse wait for your signature: check the seal, confirm receipt (custody moves on the passport), then weigh and check them in. A weight off the reference raises a discrepancy flag automatically." />
      <OrgGate what="receive lots">{(me) => <>
        <IncomingHandovers me={me.address} />
        <HeldLots org={me.orgId} checkpoints={["WarehouseIn"]} title="In your custody: check in" empty="Nothing in your custody yet." extra={["tag"]} />
      </>}</OrgGate>
    </div>
  );
}
