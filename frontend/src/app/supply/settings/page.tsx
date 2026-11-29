"use client";

import { SettingsView } from "@/components/SettingsView";
import { WAREHOUSES } from "@/lib/supply";

export default function SupplySettingsPage() {
  return (
    <SettingsView
      storageKey="minenet.supply.settings.v1"
      subtitle="Your profile, default warehouse and which alerts you receive."
      defaults={{ name: "Jean Uwimana", email: "jean@minenet-logistics.rw", phone: "+250 788 300 110", warehouse: WAREHOUSES[0], delays: true, customs: true, digest: false }}
      select={{ key: "warehouse", label: "Default receiving warehouse", options: WAREHOUSES }}
      toggles={[["delays", "Shipment delays and discrepancies"], ["customs", "Customs decisions on export declarations"], ["digest", "Daily email summary"]]}
    />
  );
}
