"use client";

import { PageHeader } from "@/components/ui";
import { OrgGate } from "@/components/chain/HrShell";
import { CoverDesk } from "@/components/chain/ProviderFinance";

/** Cover Requests, on-chain (LotFinance). */
export default function InsurerRequestsPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Cover Requests" subtitle="Lot owners ask you to cover a lot in storage or transit. Bind the cover with your policy (an Insured entry goes on the lot passport) or decline. Only the named insurer holding INSURE_LOT can sign." />
      <OrgGate what="price cover">{(me) => <CoverDesk org={me.orgId} statuses={["REQUESTED"]} empty="No cover requests waiting." />}</OrgGate>
    </div>
  );
}
