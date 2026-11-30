"use client";

import { toast } from "@/components/ui";
import { confirmAction } from "@/components/ui/Confirm";
import { SETTINGS_INPUT, SettingsCard, SettingsField, SettingsView } from "@/components/SettingsView";
import { useInsurer } from "@/components/insurer/common";
import { demoAddress } from "@/lib/demoAddress";
import type { Policy } from "@/lib/data";
import { update } from "@/lib/store";

const COVERS: Policy["cover"][] = ["Storage", "Transit", "Storage & transit"];

export default function InsurerSettingsPage() {
  const { state, me, policies } = useInsurer();
  const rates = state.insurerRates[me.id] ?? { Storage: 0.004, Transit: 0.006, "Storage & transit": 0.009 };
  const clients = [...new Set(policies.map((p) => p.lotId))].map((lotId) => {
    const p = policies.find((x) => x.lotId === lotId)!;
    return { name: state.org.name, detail: `${lotId} · ${p.cover}`, badge: p.status };
  });

  return (
    <SettingsView
      key={me.id}
      storageKey={`minenet.insurer.settings.${me.id}`}
      subtitle="Your registered profile, premium rates, payouts, clients and how MineNet reaches you."
      identity={{ name: me.name, role: "Insurer", address: demoAddress(me.id), registeredOn: "Feb 18, 2026", credential: `${me.regulator} licence ${me.licence}` }}
      profileHint="Name and licence come from your BNR validation; only the office location can change here."
      profileFields={[
        { key: "name", label: "Business" },
        { key: "licence", label: "Licence" },
        { key: "location", label: "Office location", editable: true, wide: true },
      ]}
      onProfileSave={(v) => update((s) => ({ parties: s.parties.map((p) => (p.id === me.id ? { ...p, location: v.location } : p)) }))}
      defaults={{ name: me.name, licence: `${me.regulator} ${me.licence}`, location: me.location, requests: true, claims: true, expiring: true }}
      currency
      payouts={{ rails: ["insurance"] }}
      partners={{ title: "Clients", subtitle: "Lots you insure or were asked to quote.", items: clients, empty: "No cover requests yet." }}
      toggles={[["requests", "New cover requests"], ["claims", "Claims filed"], ["expiring", "Policies ending in 30 days"]]}
      extra={
        <SettingsCard title="Monthly premium rates" hint="Share of the insured value per month. Used as the starting point when you quote.">
          <form
            className="space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              const v = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
              if (!(await confirmAction({ title: "Save new rates?", message: "New quotes are suggested with these rates. Quotes already sent don't change.", confirmLabel: "Save" }))) return;
              update((s) => ({ insurerRates: { ...s.insurerRates, [me.id]: Object.fromEntries(COVERS.map((c) => [c, Number(v[c]) / 100])) as Record<Policy["cover"], number> } }));
              toast("Rates saved");
            }}
          >
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-3">
              {COVERS.map((c) => (
                <SettingsField key={c} label={`${c} (%)`}>
                  <input name={c} type="number" step="0.01" min={0.01} max={10} required defaultValue={+(rates[c] * 100).toFixed(2)} className={SETTINGS_INPUT} />
                </SettingsField>
              ))}
            </div>
            <button type="submit" className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1F5B3A] px-5 text-sm font-medium text-white hover:bg-primary">
              Save rates
            </button>
          </form>
        </SettingsCard>
      }
    />
  );
}
