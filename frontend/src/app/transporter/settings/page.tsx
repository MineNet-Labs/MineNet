"use client";

import { SettingsView } from "@/components/SettingsView";
import { useTransport } from "@/components/transporter/common";
import { demoAddress } from "@/lib/demoAddress";

export default function TransporterSettingsPage() {
  const { me, company, vehicle, trips } = useTransport();
  const places = [...new Set(trips.map((t) => t.dropoff.name))].slice(0, 6);
  return (
    <SettingsView
      key={me.id}
      storageKey={`minenet.transport.settings.${me.id}`}
      subtitle="Your driver identity, the vehicle you are locked to, and how MineNet reaches you on the road."
      identity={{ name: me.name, role: "Licensed driver", address: demoAddress(me.id), registeredOn: "Feb 14, 2026", credential: `${company?.name ?? "Transporter"} · ${company?.licence ?? ""} · driver ${me.id}` }}
      profileHint="Your driver ID and plate are registered by your company and locked at dispatch; only HQ logistics can change them. Phone and email are yours to edit."
      profileFields={[
        { key: "name", label: "Full name" },
        { key: "licence", label: "Driving licence" },
        { key: "plate", label: "Assigned vehicle" },
        { key: "phone", label: "Phone", editable: true },
        { key: "email", label: "Email", editable: true, type: "email" },
      ]}
      defaults={{ name: me.name, licence: `${me.licence} · ${me.licenceClass}`, plate: `${me.plate} · ${vehicle?.model ?? ""}`, phone: "+250 788 310 014", email: `${me.name.split(" ")[0].toLowerCase()}@volcanofreight.rw`, gps: "Every minute while sharing", dispatch: true, release: true, incidents: true, sms: true }}
      partners={{ title: "Destinations you deliver to", subtitle: "Warehouses, customs posts and buyer facilities on your trips.", items: places.map((p) => ({ name: p, detail: trips.find((t) => t.dropoff.name === p)?.dropoff.kind ?? "" })), empty: "No trips yet." }}
      select={{ key: "gps", label: "Live position sharing", options: ["Every minute while sharing", "Every 5 minutes while sharing", "Only at check-ins"] }}
      toggles={[
        ["dispatch", "A trip is dispatched to me"],
        ["release", "Cargo released at the gate (Confirmation 2)"],
        ["incidents", "HQ answers an incident report"],
        ["sms", "Also send alerts by SMS (works on 2G)"],
      ]}
    />
  );
}
