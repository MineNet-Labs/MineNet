"use client";

import { SettingsView } from "@/components/SettingsView";

export default function ComplianceSettingsPage() {
  return (
    <SettingsView
      storageKey="minenet.compliance.settings.v1"
      subtitle="Your profile, the region you oversee and which alerts you receive."
      defaults={{ name: "Jean Uwimana", email: "jean.uwimana@rmb.gov.rw", phone: "+250 788 410 220", region: "All regions", escalations: true, failed: true, expiring: true, digest: false }}
      select={{ key: "region", label: "Region you oversee", options: ["All regions", "Northern", "Western", "Southern", "Eastern", "Kigali"] }}
      toggles={[["escalations", "Escalated cases"], ["failed", "Failed inspections and suspensions"], ["expiring", "Licences and certificates expiring in 30 days"], ["digest", "Daily email summary"]]}
    />
  );
}
