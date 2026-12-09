"use client";

import { PageHeader } from "@/components/ui";
import { CRUMB } from "@/components/compliance/common";
import { ChainGate } from "@/components/chain/ChainUI";
import { AuditDesk } from "@/components/chain/AuditDesk";

/** Third-party audits on-chain (AuditRegistry): firms accept and report, accreditors accredit and review. */
export default function AuditsPage() {
  return (
    <>
      <PageHeader crumb={CRUMB} title="Third-party Audits" subtitle="Audit engagements under ICGLR, OECD and RMI schemes. Audit firms accept engagements and file their reports; accreditors accredit firms and review reports; a passed, approved audit certifies the company on-chain." />
      <ChainGate what="work on audits"><AuditDesk /></ChainGate>
    </>
  );
}
