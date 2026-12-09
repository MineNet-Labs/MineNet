"use client";

import { ActionsPage } from "@/components/chain/ActionsPage";
import { COMPANY_ACTIONS, LOGISTICS_ACTIONS, SUPPLY_AGREEMENT_ACTIONS } from "@/components/chain/actionCatalog";

export default function TradeActionsPage() {
  return (
    <ActionsPage
      subtitle="Buyer and trader actions without their own screen: lot splits and listings, supply-agreement adjustments and disputes, and delivery holds."
      groups={[
        { title: "Company and lots", actions: COMPANY_ACTIONS },
        { title: "Supply agreements", hint: "Adjustments, flagged deliveries and disputes (B2B).", actions: SUPPLY_AGREEMENT_ACTIONS },
        { title: "Deliveries", hint: "Receivers, holds and cancellations (DeliveryManager).", actions: LOGISTICS_ACTIONS.filter((a) => a.contract === LOGISTICS_ACTIONS[0].contract) },
      ]}
    />
  );
}
