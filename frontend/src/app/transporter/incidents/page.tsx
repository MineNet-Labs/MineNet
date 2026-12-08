"use client";

import { PageHeader } from "@/components/ui";
import { CarrierShipments } from "@/components/chain/CarrierShipments";
import { OrgGate } from "@/components/chain/HrShell";
import { CRUMB } from "@/components/transporter/common";

/** Incidents & exceptions: shipments read from DeliveryManager, each step signed by the carrier wallet. */
export default function TransporterIncidentsPage() {
  return (
    <>
      <PageHeader crumb={CRUMB} title="Incidents & exceptions" subtitle="Delays, damage, loss, tampering, route deviations and weight or seal mismatches are reported on-chain. Loss or tampering puts the shipment on hold until it is resolved." />
      <OrgGate what="report incidents">{(me) => <CarrierShipments org={me.orgId} statuses={["CREATED", "IN_TRANSIT", "ARRIVED", "DELIVERED", "CANCELLED"]} empty="No problems reported on your shipments. Use Report a problem on a trip in Pickup or In transit." withExceptions />}</OrgGate>
    </>
  );
}
