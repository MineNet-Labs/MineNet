"use client";

import { PageHeader } from "@/components/ui";
import { CustomsDesk } from "@/components/chain/CustomsDesk";
import { OrgGate } from "@/components/chain/HrShell";
import { CRUMB } from "@/components/customs/common";

/** Holds & audit on-chain (SupplyChain customs checkpoints and holds). */
export default function CustomsAuditPage() {
  return (
    <div className="space-y-5">
      <PageHeader crumb={CRUMB} title="Holds & audit" subtitle="The customs authority holds a declared or released lot while it checks it, and lifts the hold once resolved. An assigned agent can also flag a lot to the regulator." />
      <OrgGate what="work customs">{(me) => <CustomsDesk me={me.address} stages={["DECLARED", "RELEASED"]} title="Lots in customs" empty="No lots in customs." />}</OrgGate>
    </div>
  );
}
