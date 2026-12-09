"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { IconArrowLeft } from "@tabler/icons-react";
import { CarrierShipments } from "@/components/chain/CarrierShipments";
import { OrgGate } from "@/components/chain/HrShell";

/** One shipment on-chain with the carrier's actions. */
export default function TransporterShipmentPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <div className="space-y-5">
      <Link href="/transporter/pickup" className="inline-flex items-center gap-2 text-sm text-ink/70 hover:text-ink"><IconArrowLeft className="size-4" /> Pickups</Link>
      <OrgGate what="see this shipment">{(me) => <CarrierShipments org={me.orgId} statuses={[]} single={decodeURIComponent(id)} empty={`Shipment #${decodeURIComponent(id)} is not on-chain.`} />}</OrgGate>
    </div>
  );
}
