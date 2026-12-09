"use client";

import { ActionsPage } from "@/components/chain/ActionsPage";
import { COMPANY_ACTIONS, LOGISTICS_ACTIONS, SUPPLY_AGREEMENT_ACTIONS } from "@/components/chain/actionCatalog";

export default function SupplyActionsPage() {
  return (
    <ActionsPage
      subtitle="Processor and refinery actions without their own screen: lot splits, custody corrections, tags, supply-agreement disputes and delivery holds."
      groups={[
        { title: "Company and lots", actions: COMPANY_ACTIONS },
        { title: "Supply agreements", actions: SUPPLY_AGREEMENT_ACTIONS },
        { title: "Deliveries", actions: LOGISTICS_ACTIONS.filter((a) => a.contract === LOGISTICS_ACTIONS[0].contract) },
      ]}
    />
  );
}
