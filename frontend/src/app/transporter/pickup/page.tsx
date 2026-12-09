"use client";

import { PageHeader } from "@/components/ui";
import { CarrierShipments } from "@/components/chain/CarrierShipments";
import { OrgGate } from "@/components/chain/HrShell";
import { CRUMB } from "@/components/transporter/common";

/** Pickup & custody: shipments read from DeliveryManager, each step signed by the carrier wallet. */
export default function TransporterPickupPage() {
  return (
    <>
      <PageHeader crumb={CRUMB} title="Pickup & custody" subtitle="Shipments booked to your company and waiting for pickup. Weigh every lot and check the seal: your signature takes custody on the lot passports." />
      <OrgGate what="take custody of lots">{(me) => <CarrierShipments org={me.orgId} statuses={["CREATED"]} empty="No shipment is waiting for pickup." />}</OrgGate>
    </>
  );
}
