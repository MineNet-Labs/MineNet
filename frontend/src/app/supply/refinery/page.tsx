"use client";

import { PageHeader } from "@/components/ui";
import { OrgGate } from "@/components/chain/HrShell";
import { ProcessBatch } from "@/components/chain/ProcessingDesk";

/** Refining on-chain: the same processLots call, from a refinery's custody. */
export default function RefineryPage() {
  return (
    <>
      <PageHeader title="Refinery" subtitle="Refine inspected concentrate in your custody into metal lots. Each refined lot keeps its input lots as parents on the passport; output cannot exceed input." />
      <OrgGate what="refine lots">{(me) => <ProcessBatch me={me.address} />}</OrgGate>
    </>
  );
}
