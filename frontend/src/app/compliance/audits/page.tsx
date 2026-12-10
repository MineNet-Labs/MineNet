"use client";

import { PageHeader } from "@/components/ui";
import { CRUMB } from "@/components/compliance/common";
import { ChainGate } from "@/components/chain/ChainUI";
import { AuditDesk } from "@/components/chain/AuditDesk";
import { ActionList } from "@/components/chain/ContractActions";
import { ACCREDITOR_ACTIONS, AUDITOR_LOT_ACTIONS } from "@/components/chain/actionCatalog";

/** Third-party audits on-chain (AuditRegistry): firms accept and report, accreditors accredit and review. */
export default function AuditsPage() {
  return (
    <>
      <PageHeader crumb={CRUMB} title="Third-party Audits" subtitle="Audit engagements under ICGLR, OECD and RMI schemes. Audit firms accept engagements and file their reports; accreditors accredit firms and review reports; a passed, approved audit certifies the company on-chain." />
      <ChainGate what="work on audits"><div className="grid gap-5"><AuditDesk /><ActionList title="Accreditors" hint="Scheme accreditors: sanctions, conflicts of interest and overdue engagements (AuditRegistry)." actions={ACCREDITOR_ACTIONS} /><ActionList title="Lot audits" hint="Audit firms: record findings on one lot's chain of custody (SupplyChain.recordAudit)." actions={AUDITOR_LOT_ACTIONS} /></div></ChainGate>
    </>
  );
}
