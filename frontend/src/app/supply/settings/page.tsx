"use client";

import { SettingsView } from "@/components/SettingsView";
import { WAREHOUSES } from "@/lib/supply";

const ORG = "Your company";

export default function SupplySettingsPage() {
  return (
    <SettingsView
      storageKey="minenet.supply.settings.v2"
      subtitle="Your registered profile, payouts, receiving warehouses and how MineNet reaches you."
      identity={{ name: ORG, role: "Transporter · Warehouse", address: "", registeredOn: "", credential: "" }}
      profileFields={[
        { key: "business", label: "Business" },
        { key: "name", label: "Contact", editable: true },
        { key: "email", label: "Email", editable: true, type: "email" },
        { key: "phone", label: "Phone", editable: true },
      ]}
      defaults={{ business: ORG, name: "", email: "", phone: "", warehouse: WAREHOUSES[0], delays: true, customs: true, digest: false }}
      currency
      payouts={{ rails: ["hauling"] }}
      partners={{ title: "Your facilities", subtitle: "Warehouses where you receive and store lots.", items: WAREHOUSES.map((w) => ({ name: w, detail: "Custody confirmations signed here", badge: "Warehouse" })), empty: "No facilities." }}
      select={{ key: "warehouse", label: "Default receiving warehouse", options: WAREHOUSES }}
      toggles={[["delays", "Shipment delays and discrepancies"], ["customs", "Customs decisions on export declarations"], ["digest", "Daily email summary"]]}
    />
  );
}
