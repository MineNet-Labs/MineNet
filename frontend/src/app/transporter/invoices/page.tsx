"use client";

import { PageHeader } from "@/components/ui";
import { Withdrawals } from "@/components/chain/CompanyOrders";
import { OrgGate } from "@/components/chain/HrShell";
import { ServiceAgreements } from "@/components/chain/ServiceAgreements";
import { CRUMB } from "@/components/transporter/common";

/** Haulage earnings: fees credited by supply agreements and haulage jobs billed through service agreements. */
export default function TransporterInvoicesPage() {
  return (
    <>
      <PageHeader crumb={CRUMB} title="Earnings & billing" subtitle="No paper invoices: bill each haulage job on-chain from the shipments you carried, and transport fees on supply agreements are credited when the buyer accepts a delivery. Withdraw with your wallet." />
      <OrgGate what="see your earnings">{(me) => <><Withdrawals me={me.address} from={["b2b", "services"]} /><ServiceAgreements org={me.orgId} me={me.address} kinds={["HAULAGE"]} /></>}</OrgGate>
    </>
  );
}
