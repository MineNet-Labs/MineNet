"use client";

import { PageHeader } from "@/components/ui";
import { OrgGate } from "@/components/chain/HrShell";
import { AllowProcessor, ProcessBatch } from "@/components/chain/ProcessingDesk";

/** Processing on-chain (LotPassport.processLots): inspected input lots become new output lots. */
export default function ProcessingPage() {
  return (
    <>
      <PageHeader title="Processing" subtitle="Run processing batches on Base Sepolia: inspected lots in your custody are consumed and new output lots are minted with them as parents, so the chain of custody carries through processing." />
      <OrgGate what="process lots">{(me) => (
        <div className="grid gap-5">
          <ProcessBatch me={me.address} />
          <AllowProcessor me={me.address} />
        </div>
      )}</OrgGate>
    </>
  );
}
