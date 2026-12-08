"use client";

import { PageHeader } from "@/components/ui";
import { CarrierShipments } from "@/components/chain/CarrierShipments";
import { OrgGate } from "@/components/chain/HrShell";
import { CRUMB } from "@/components/transporter/common";

/** Deliveries: shipments read from DeliveryManager, each step signed by the carrier wallet. */
export default function TransporterDeliveriesPage() {
  return (
    <>
      <PageHeader crumb={CRUMB} title="Deliveries" subtitle="Shipments you brought to the buyer: arrival, the buyer's confirmation and whether it was on time, as recorded on-chain." />
      <OrgGate what="see your deliveries">{(me) => <CarrierShipments org={me.orgId} statuses={["ARRIVED", "DELIVERED", "CANCELLED"]} empty="No deliveries yet." />}</OrgGate>
    </>
  );
}
