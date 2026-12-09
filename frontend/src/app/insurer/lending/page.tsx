"use client";

import { PageHeader } from "@/components/ui";
import { OrgGate } from "@/components/chain/HrShell";
import { LoanDesk } from "@/components/chain/ProviderFinance";

/** Lot Loans, on-chain (LotFinance). */
export default function InsurerLendingPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Lot Loans" subtitle="Loans secured on mineral lots, for BNR-licensed financiers. Funding records a lien on the lot passport; the loan is repaid from the sale or by the borrower, or you release the lien once repaid off-chain." />
      <OrgGate what="lend against lots">{(me) => <><LoanDesk org={me.orgId} me={me.address} statuses={["REQUESTED"]} empty="No loan requests." /><LoanDesk org={me.orgId} me={me.address} statuses={["ACTIVE", "REPAID", "SETTLED_FROM_SALE", "RELEASED", "DECLINED", "CANCELLED"]} empty="No loans yet." /></>}</OrgGate>
    </div>
  );
}
