"use client";

import { PageHeader } from "@/components/ui";
import { CustomsDesk } from "@/components/chain/CustomsDesk";
import { OrgGate } from "@/components/chain/HrShell";
import { CRUMB } from "@/components/customs/common";

/** Border exit on-chain (SupplyChain customs checkpoints and holds). */
export default function CustomsExitPage() {
  return (
    <div className="space-y-5">
      <PageHeader crumb={CRUMB} title="Border exit" subtitle="Released lots leave through the border post: record the exit with the weight and the exit papers. A held lot cannot exit." />
      <OrgGate what="work customs">{(me) => <CustomsDesk me={me.address} stages={["RELEASED", "EXITED"]} title="Released and exited" empty="No released lots." />}</OrgGate>
    </div>
  );
}
