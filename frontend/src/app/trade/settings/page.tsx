"use client";

import { SettingsView } from "@/components/SettingsView";

export default function TradeSettingsPage() {
  return (
    <SettingsView
      storageKey="minenet.trade.settings.v1"
      subtitle="Your profile, default trade terms and which alerts you receive."
      defaults={{ name: "Jean Uwimana", email: "jean.uwimana@kamonyiminerals.rw", phone: "+250 788 300 114", region: "DAP Kigali", offers: true, signatures: true, payments: true, digest: false }}
      select={{ key: "region", label: "Default delivery term", options: ["DAP Kigali", "FCA Kigali", "FOB Mombasa", "CIF Dar es Salaam"] }}
      toggles={[["offers", "New offers and counteroffers"], ["signatures", "Contracts waiting for signature"], ["payments", "Overdue and received payments"], ["digest", "Daily email summary"]]}
    />
  );
}
