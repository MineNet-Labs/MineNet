"use client";

import { SettingsView } from "@/components/SettingsView";
import { useRegulator } from "@/components/regulator/common";
import { demoAddress } from "@/lib/demoAddress";

export default function RegulatorSettingsPage() {
  const { me, sites } = useRegulator();
  return (
    <SettingsView
      key={me.id}
      storageKey={`minenet.regulator.settings.${me.id}`}
      subtitle="Your RMB inspector identity, deployment and how MineNet reaches you."
      identity={{ name: me.name, role: "Regulator · Inspector", address: demoAddress(me.id), registeredOn: "Jan 05, 2026", credential: `${me.body} badge ${me.badge}` }}
      profileHint="Enrolled by the inspectorate in InspectionRegistry. Your deployment districts are set by RMB, not here."
      profileFields={[
        { key: "name", label: "Full name" },
        { key: "title", label: "Title" },
        { key: "email", label: "Email", editable: true, type: "email" },
        { key: "phone", label: "Phone", editable: true },
      ]}
      defaults={{ name: me.name, title: me.title, email: `${me.name.split(" ").at(-1)?.toLowerCase()}@rmb.gov.rw`, phone: "+250 788 610 214", home: "Regulatory Dashboard", incidents: true, remediation: true, caps: true, ledger: false }}
      partners={{ title: "Deployment", subtitle: `Districts: ${me.districts.join(", ")}.`, items: sites.map((s) => ({ name: s.name, detail: `${s.district} · ${s.licence}`, badge: s.status })), empty: "No licensed sites in your districts." }}
      select={{ key: "home", label: "Page to open after sign-in", options: ["Regulatory Dashboard", "Field Inspections", "Remediation (CAPA)", "Schedule & Assignments"] }}
      toggles={[
        ["incidents", "New statutory incident reports"],
        ["remediation", "Remediation evidence submitted"],
        ["caps", "Sites passing 80% of an extraction cap"],
        ["ledger", "Daily anchored-record integrity check"],
      ]}
    />
  );
}
