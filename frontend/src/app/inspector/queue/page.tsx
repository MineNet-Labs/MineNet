"use client";

import { PageHeader } from "@/components/ui";
import { CRUMB } from "@/components/inspector/common";
import { ChainGate } from "@/components/chain/ChainUI";
import { ReportReviews } from "@/components/chain/SiteInspectorDesk";

/** Shift and period reports from the inspector's sites, verified on-chain (SiteOperations.inspectReport). */
export default function ProductionReportsPage() {
  return (
    <>
      <PageHeader crumb={CRUMB} title="Production Reports" subtitle="Shift extraction logs and period summaries from your sites' supervisors. Verify each against the scale and the tunnels, then sign: a truthful shift report adds its verified output to the site's extraction record." />
      <ChainGate what="inspect production reports">
        <ReportReviews />
      </ChainGate>
    </>
  );
}
