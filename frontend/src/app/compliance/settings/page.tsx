"use client";

import { SettingsView } from "@/components/SettingsView";
import { demoAddress } from "@/lib/demoAddress";

export default function ComplianceSettingsPage() {
  return (
    <SettingsView
      storageKey="minenet.compliance.settings.v2"
      subtitle="Your registered profile, the region you oversee and which alerts you receive."
      identity={{ name: "Jean Uwimana", role: "Auditor", address: demoAddress("compliance-auditor"), registeredOn: "Mar 01, 2026", credential: "Accredited under AuditRegistry" }}
      profileFields={[
        { key: "name", label: "Full name", editable: true },
        { key: "body", label: "Audit body" },
        { key: "email", label: "Email", editable: true, type: "email" },
        { key: "phone", label: "Phone", editable: true },
      ]}
      defaults={{ name: "Jean Uwimana", body: "RMB compliance office", email: "jean.uwimana@rmb.gov.rw", phone: "+250 788 410 220", region: "All regions", escalations: true, failed: true, expiring: true, digest: false }}
      select={{ key: "region", label: "Region you oversee", options: ["All regions", "Northern", "Western", "Southern", "Eastern", "Kigali"] }}
      toggles={[["escalations", "Escalated cases"], ["failed", "Failed inspections and suspensions"], ["expiring", "Licences and certificates expiring in 30 days"], ["digest", "Daily email summary"]]}
    />
  );
}
