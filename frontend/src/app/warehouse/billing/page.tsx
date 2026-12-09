"use client";

import { PageHeader } from "@/components/ui";
import { Withdrawals } from "@/components/chain/CompanyOrders";
import { OrgGate } from "@/components/chain/HrShell";
import { ServiceAgreements } from "@/components/chain/ServiceAgreements";
import { CRUMB } from "@/components/warehouse/common";

/** Storage billing on-chain: storage service agreements, jobs billed from the lots held, paid from escrow. */
export default function WarehouseBillingPage() {
  return (
    <div className="space-y-5">
      <PageHeader crumb={CRUMB} title="Storage billing" subtitle="Storage contracts with depositors run on-chain: each period the depositor funds the job, you bill it from the lots you held, and payment is released from escrow." />
      <OrgGate what="bill storage">{(me) => <><Withdrawals me={me.address} from={["services"]} /><ServiceAgreements org={me.orgId} me={me.address} kinds={["STORAGE"]} defaultKind="STORAGE" /></>}</OrgGate>
    </div>
  );
}
