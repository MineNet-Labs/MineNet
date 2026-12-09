"use client";

import { PageHeader } from "@/components/ui";
import { CustomsDesk } from "@/components/chain/CustomsDesk";
import { OrgGate } from "@/components/chain/HrShell";
import { CRUMB } from "@/components/customs/common";

/** Consignments on-chain (SupplyChain customs checkpoints and holds). */
export default function CustomsConsignmentsPage() {
  return (
    <div className="space-y-5">
      <PageHeader crumb={CRUMB} title="Consignments" subtitle="Lots assigned to you by their owner or custodian, and lots already declared. Declaring records the weight and needs the required certificates on the lot; release is signed by the customs authority." />
      <OrgGate what="work customs">{(me) => <CustomsDesk me={me.address} stages={["TO_DECLARE", "DECLARED"]} title="To declare or release" empty="No consignment waiting." />}</OrgGate>
    </div>
  );
}
