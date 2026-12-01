"use client";

import { SettingsView } from "@/components/SettingsView";
import { useInspector } from "@/components/inspector/common";
import { demoAddress } from "@/lib/demoAddress";

export default function InspectorSettingsPage() {
  const { state, me, sites } = useInspector();
  return (
    <SettingsView
      key={me.id}
      storageKey={`minenet.inspector.settings.${me.id}`}
      subtitle="Your inspector seat, profile, assigned sites and how MineNet reaches you."
      identity={{ name: me.name, role: "Site inspector", address: demoAddress(me.id), registeredOn: me.since, credential: `Seat ${me.id} · ${state.org.name}` }}
      profileHint="Your worker record at the company. The seat (WorkforceManager.appointSiteSeat) is granted and revoked by the company, not here."
      profileFields={[
        { key: "name", label: "Full name" },
        { key: "email", label: "Email", editable: true, type: "email" },
        { key: "phone", label: "Phone", editable: true },
        { key: "employer", label: "Employer" },
      ]}
      defaults={{ name: me.name, email: `${me.name.split(" ")[0].toLowerCase()}@uwimana-coop.rw`, phone: "+250 788 520 410", employer: state.org.name, home: "Dashboard", sla: true, caps: true, attendance: true, auditor: true, digest: false }}
      partners={{ title: "Assigned sites", subtitle: "Sites where your seat holds INSPECT_REPORTS.", items: sites.map((s) => ({ name: s.name, detail: `${s.district} · ${s.licence}`, badge: s.status })), empty: "No sites assigned." }}
      select={{ key: "home", label: "Page to open after sign-in", options: ["Dashboard", "Production Reports", "Lots, Weighing & QC", "Worker Onboarding"] }}
      toggles={[
        ["sla", "Items close to their review deadline"],
        ["caps", "Sites passing 80% of an extraction cap"],
        ["attendance", "New attendance exceptions before payroll"],
        ["auditor", "The auditor asks for evidence or resolves a hold"],
        ["digest", "Daily email summary"],
      ]}
    />
  );
}
