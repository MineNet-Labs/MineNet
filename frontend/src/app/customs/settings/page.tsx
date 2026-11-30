"use client";

import { SettingsView } from "@/components/SettingsView";
import { useCustoms } from "@/components/customs/common";
import { demoAddress } from "@/lib/demoAddress";
import { EXIT_POINTS } from "@/lib/customs";

export default function CustomsSettingsPage() {
  const { me, rows } = useCustoms();
  const exporters = [...new Set(rows.map((r) => r.d.buyer))].slice(0, 6);
  return (
    <SettingsView
      key={me.id}
      storageKey={`minenet.customs.settings.${me.id}`}
      subtitle="Your customs officer identity, station and how MineNet reaches you."
      identity={{ name: me.name, role: "Customs officer", address: demoAddress(me.id), registeredOn: "Jan 08, 2026", credential: `RRA Customs Services · badge ${me.badge}` }}
      profileHint="Issued by RRA Customs Services. Your release decisions are relayed on-chain by the customs authority's oracle account (SupplyChain.customsAuthorityOrg)."
      profileFields={[
        { key: "name", label: "Full name" },
        { key: "station", label: "Station" },
        { key: "email", label: "Email", editable: true, type: "email" },
        { key: "phone", label: "Phone", editable: true },
      ]}
      defaults={{ name: me.name, station: me.station, email: `${me.name.split(" ")[0].toLowerCase()}@rra.gov.rw`, phone: "+250 788 700 118", exit: me.station, declarations: true, holds: true, quarantine: true, digest: false }}
      partners={{ title: "Consignees this month", subtitle: "Smelters and buyers on the declarations you handle.", items: exporters.map((b) => ({ name: b, detail: rows.filter((r) => r.d.buyer === b).map((r) => r.d.destination)[0] })), empty: "No declarations yet." }}
      select={{ key: "exit", label: "Default exit point", options: EXIT_POINTS }}
      toggles={[
        ["declarations", "New export declarations"],
        ["holds", "Physical inspections due today"],
        ["quarantine", "RMB quarantine on a lot I handle"],
        ["digest", "Daily email summary"],
      ]}
    />
  );
}
