"use client";

import { PageHeader } from "@/components/ui";
import { CarrierShipments } from "@/components/chain/CarrierShipments";
import { OrgGate } from "@/components/chain/HrShell";
import { CRUMB } from "@/components/transporter/common";

/** In transit: shipments read from DeliveryManager, each step signed by the carrier wallet. */
export default function TransporterTransitPage() {
  return (
    <>
      <PageHeader crumb={CRUMB} title="In transit" subtitle="Record each checkpoint, change the ETA or report a problem. Declaring arrival hands the lots to the buyer, who confirms delivery." />
      <OrgGate what="follow your trips">{(me) => <CarrierShipments org={me.orgId} statuses={["IN_TRANSIT"]} empty="Nothing on the road right now." />}</OrgGate>
    </>
  );
}
