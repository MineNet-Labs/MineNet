"use client";

import { PageHeader } from "@/components/ui";
import { OrgGate } from "@/components/chain/HrShell";
import { CoverDesk } from "@/components/chain/ProviderFinance";

/** Policies, on-chain (LotFinance). */
export default function InsurerPoliciesPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Policies" subtitle="Covers you bound on-chain, and requests you declined or that the holder withdrew." />
      <OrgGate what="see policies">{(me) => <CoverDesk org={me.orgId} statuses={["BOUND", "DECLINED", "CANCELLED"]} empty="No policies yet." />}</OrgGate>
    </div>
  );
}
