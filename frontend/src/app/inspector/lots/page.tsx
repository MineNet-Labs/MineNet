"use client";

import { PageHeader } from "@/components/ui";
import { CRUMB } from "@/components/inspector/common";
import { ChainGate } from "@/components/chain/ChainUI";
import { LotQcDesk } from "@/components/chain/SiteInspectorDesk";

/** Lots registered at the inspector's sites: site QC on-chain (SiteOperations.clearLotAtSite). */
export default function LotsPage() {
  return (
    <>
      <PageHeader crumb={CRUMB} title="Mineral Lots, Weighing & Quality Check" subtitle="Verify washed concentrate weights, grade and bag seals before a lot can be sent for independent inspection and listed. Holding a lot sends it to the internal auditor." />
      <ChainGate what="record site QC">
        <LotQcDesk />
      </ChainGate>
    </>
  );
}
