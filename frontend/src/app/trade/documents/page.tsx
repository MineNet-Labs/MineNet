"use client";

import { OrgGate } from "@/components/chain/HrShell";
import { LotDocuments } from "@/components/chain/LotDocuments";
import { TradeHeader } from "@/components/trade/common";

/** Documents anchored on the passports of lots the company holds. */
export default function TradeDocumentsPage() {
  return (
    <div className="space-y-5">
      <TradeHeader title="Trade documents" subtitle="Certificates, assays, invoices and delivery papers anchored on the passports of the lots you hold: files on IPFS, fingerprints on-chain." />
      <OrgGate what="manage documents">{(me) => <LotDocuments org={me.orgId} />}</OrgGate>
    </div>
  );
}
