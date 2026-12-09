"use client";

import { CRUMB } from "@/components/warehouse/common";
import { ActionsPage } from "@/components/chain/ActionsPage";
import { COMPANY_ACTIONS, SERVICE_AGREEMENT_ACTIONS } from "@/components/chain/actionCatalog";

const FOR_CUSTODIANS = ["cancelCustodyTransfer", "replaceTag", "unassign", "requestRole", "cancelRoleRequest", "setOrgPayout"];

export default function WarehouseActionsPage() {
  return (
    <ActionsPage
      crumb={CRUMB}
      subtitle="Custody corrections, tag replacement, payout wallet and disputes on your storage agreements."
      groups={[
        { title: "Custody and company", actions: COMPANY_ACTIONS.filter((a) => FOR_CUSTODIANS.includes(a.fn)) },
        { title: "Storage agreements", hint: "Settlements, missed jobs and termination (B2BServices).", actions: SERVICE_AGREEMENT_ACTIONS },
      ]}
    />
  );
}
