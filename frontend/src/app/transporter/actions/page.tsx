"use client";

import { CRUMB } from "@/components/transporter/common";
import { ActionsPage } from "@/components/chain/ActionsPage";
import { LOGISTICS_ACTIONS, SERVICE_AGREEMENT_ACTIONS } from "@/components/chain/actionCatalog";

export default function TransporterActionsPage() {
  return (
    <ActionsPage
      crumb={CRUMB}
      subtitle="GPS trackers and positions (CargoTracker), shipment receivers, holds and cancellations (DeliveryManager), and disputes on your service agreements."
      groups={[
        { title: "Shipments and trackers", actions: LOGISTICS_ACTIONS },
        { title: "Service agreements", hint: "Settlements, missed jobs and termination (B2BServices).", actions: SERVICE_AGREEMENT_ACTIONS },
      ]}
    />
  );
}
