"use client";

import { SettingsView } from "@/components/SettingsView";

export default function ComplianceSettingsPage() {
  return (
    <SettingsView
      storageKey="minenet.compliance.settings.v2"
      subtitle="Your registered profile, the region you oversee and which alerts you receive."
      identity={{ name: "", role: "Auditor", address: "", registeredOn: "", credential: "Accredited under AuditRegistry" }}
      profileFields={[
        { key: "name", label: "Full name", editable: true },
        { key: "body", label: "Audit body" },
        { key: "email", label: "Email", editable: true, type: "email" },
        { key: "phone", label: "Phone", editable: true },
      ]}
      defaults={{ name: "", body: "RMB compliance office", email: "", phone: "", region: "All regions", escalations: true, failed: true, expiring: true, digest: false }}
      select={{ key: "region", label: "Region you oversee", options: ["All regions", "Northern", "Western", "Southern", "Eastern", "Kigali"] }}
      toggles={[["escalations", "Escalated cases"], ["failed", "Failed inspections and suspensions"], ["expiring", "Licences and certificates expiring in 30 days"], ["digest", "Daily email summary"]]}
    />
  );
}
