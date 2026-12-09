"use client";

import { PageHeader } from "@/components/ui";
import { HeldLots } from "@/components/chain/Custody";
import { OrgGate } from "@/components/chain/HrShell";
import { CRUMB } from "@/components/warehouse/common";

/** Releases on-chain: weigh out, then hand the lot to the transporter or buyer the owner named. */
export default function WarehouseReleasesPage() {
  return (
    <div className="space-y-5">
      <PageHeader crumb={CRUMB} title="Releases" subtitle="Weigh the lot out, then hand it over: custody moves only when the transporter or buyer confirms with their own wallet. A lot frozen by a flag or a customs hold cannot leave." />
      <OrgGate what="release lots">{(me) => <HeldLots org={me.orgId} checkpoints={["WarehouseOut"]} filter={(l) => !l.frozen && !l.customsHold} empty="No lot can be released right now." title="Releasable lots" />}</OrgGate>
    </div>
  );
}
