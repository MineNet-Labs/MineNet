"use client";

import { SettingsView } from "@/components/SettingsView";
import { useAdmin } from "@/components/admin/common";
import { demoAddress } from "@/lib/demoAddress";

export default function AdminSettingsPage() {
  const { me, state } = useAdmin();
  return (
    <SettingsView
      key={me.id}
      storageKey={`minenet.admin.settings.${me.id}`}
      subtitle="Your signer identity on the admin multisig and how MineNet reaches you."
      identity={{ name: me.name, role: `Protocol admin · ${me.title}`, address: demoAddress(me.id), registeredOn: "Jan 05, 2025", credential: "Signer on the MineNet admin multisig (2 of 3)" }}
      profileHint="Admin actions need 2 of the 3 signers. Changing the admin itself is two-step with a 1-day delay (AccessControlDefaultAdminRules)."
      profileFields={[
        { key: "name", label: "Full name" },
        { key: "title", label: "Title" },
        { key: "email", label: "Email", editable: true, type: "email" },
        { key: "phone", label: "Phone", editable: true },
      ]}
      defaults={{ name: me.name, title: me.title, email: `${me.name.split(" ")[0].toLowerCase()}@minenet.rw`, phone: "+250 788 400 120", home: "Overview", terms: true, suspensions: true, quarantines: true, authority: false }}
      partners={{ title: "Multisig signers", subtitle: "Any two of them approve an admin transaction.", items: state.adminSigners.map((x) => ({ name: x.name, detail: `${x.title} · ${x.wallet}`, badge: x.id === me.id ? "You" : "Signer" })), empty: "No signers." }}
      select={{ key: "home", label: "Page to open after sign-in", options: ["Overview", "Regulators", "Roles & Authorities", "Network Activity"] }}
      toggles={[
        ["terms", "A regulator's term ends within 30 days"],
        ["suspensions", "A regulator suspends a company"],
        ["quarantines", "A lot is quarantined by a regulator"],
        ["authority", "Daily summary of network activity"],
      ]}
    />
  );
}
