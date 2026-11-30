"use client";

import { SettingsView } from "@/components/SettingsView";

export default function WarehouseSettingsPage() {
  return (
    <SettingsView
      storageKey="minenet.warehouse.settings.v1"
      subtitle="Your profile and which alerts you receive."
      defaults={{ name: "Diane Mutoni", email: "diane@kigali-bonded.rw", phone: "+250 788 410 220", shift: "Day (06:00–18:00)", arrivals: true, holds: true, fees: true, digest: false }}
      select={{ key: "shift", label: "Your shift", options: ["Day (06:00–18:00)", "Night (18:00–06:00)"] }}
      toggles={[["arrivals", "Late arrivals and trucks off route"], ["holds", "New holds, discrepancies and escalations"], ["fees", "Overdue storage fees and payments"], ["digest", "Daily email summary"]]}
    />
  );
}
