"use client";

import { useMemo } from "react";
import { SettingsView } from "@/components/SettingsView";
import { useMinerSigning } from "@/components/signature/Signature";
import type { NoticeKind } from "@/lib/data";
import { update, useStore } from "@/lib/store";

const kindLabels: [NoticeKind, string][] = [
  ["offer", "Offers and counter-offers"],
  ["custody", "Custody handovers and deliveries"],
  ["inspection", "Inspection updates"],
  ["payment", "Payments and escrow"],
  ["finance", "Loans and insurance"],
  ["licence", "Licence and validation"],
  ["alert", "Anomaly and regulator alerts"],
];

export default function MinerSettingsPage() {
  const org = useStore((s) => s.org);
  const parties = useStore((s) => s.parties);
  const transfers = useStore((s) => s.transfers);
  const loans = useStore((s) => s.loans);
  const policies = useStore((s) => s.policies);
  const signing = useMinerSigning();

  // Partners the company already works with: carriers, warehouses, financiers and insurers.
  const partners = useMemo(() => {
    const used = new Set([...transfers.map((t) => t.partyId), ...loans.map((l) => l.financierId), ...policies.map((p) => p.insurerId)]);
    return parties.filter((p) => used.has(p.id)).map((p) => ({ name: p.name, detail: `${p.location} · ${p.regulator} ${p.licence}`, badge: p.kind }));
  }, [parties, transfers, loans, policies]);

  return (
    <SettingsView
      storageKey="minenet.miner.settings.v2"
      subtitle="Your registered profile, payouts, currency, partners and how MineNet reaches you."
      identity={{ name: org.name, role: "Miner", address: org.wallet, registeredOn: org.validatedOn, credential: `RMB licence ${org.licence}` }}
      profileHint="Validated by RMB; the registry keeps its hash. Partners see this name on lots, contracts and transfers. Licence, RDB and tax details can only be changed by the regulator."
      profileFields={[
        { key: "orgName", label: "Business" },
        { key: "contact", label: "Contact", editable: true },
        { key: "email", label: "Email", editable: true, type: "email" },
        { key: "phone", label: "Phone", editable: true },
        { key: "rdb", label: "RDB registration" },
        { key: "tin", label: "Tax ID" },
        { key: "address", label: "Location", editable: true, wide: true },
      ]}
      onProfileSave={(v) => update((s) => ({ org: { ...s.org, contact: v.contact, email: v.email, phone: v.phone, address: v.address } }))}
      defaults={{ orgName: org.name, contact: org.contact, email: org.email, phone: org.phone, address: org.address, rdb: org.rdbNumber, tin: org.tin, ...Object.fromEntries(kindLabels.map(([k]) => [k, true])) }}
      currency
      payouts={{ rails: ["lots", "wages"] }}
      partners={{ title: "Supply partners", subtitle: "Carriers, warehouses, financiers and insurers you work with.", items: partners, empty: "No partners yet." }}
      toggles={kindLabels}
      signing={{ signer: signing.signer, org: signing.org, canStamp: signing.canStamp }}
    />
  );
}
