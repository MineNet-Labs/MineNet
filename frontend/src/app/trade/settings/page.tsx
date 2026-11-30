"use client";

import { SettingsView } from "@/components/SettingsView";
import { TRADE_SIGNING } from "@/components/signature/Signature";
import { demoAddress } from "@/lib/demoAddress";
import { ME_ORG } from "@/lib/tradeData";
import { useStore } from "@/lib/store";

export default function TradeSettingsPage() {
  const contracts = useStore((s) => s.contracts);
  const byParty = [...new Set(contracts.map((c) => c.counterparty))].map((name) => {
    const mine = contracts.filter((c) => c.counterparty === name);
    return { name, detail: `${mine.length} contract${mine.length > 1 ? "s" : ""} · ${mine.map((c) => c.mineral).join(", ")}`, badge: mine[0].status };
  });
  return (
    <SettingsView
      storageKey="minenet.trade.settings.v2"
      subtitle="Your registered profile, payouts, currency, trading partners and how MineNet reaches you."
      identity={{ name: ME_ORG, role: "Trader", address: demoAddress(ME_ORG), registeredOn: "Feb 02, 2026", credential: "RMB trading licence TR-2026-044" }}
      profileFields={[
        { key: "business", label: "Business" },
        { key: "name", label: "Contact", editable: true },
        { key: "email", label: "Email", editable: true, type: "email" },
        { key: "phone", label: "Phone", editable: true },
        { key: "location", label: "Location", editable: true, wide: true },
      ]}
      defaults={{ business: ME_ORG, name: "Jean Uwimana", email: "jean.uwimana@kamonyiminerals.rw", phone: "+250 788 300 114", location: "Kamonyi, Rwanda", region: "DAP Kigali", offers: true, signatures: true, payments: true, digest: false }}
      currency
      payouts={{ rails: ["lots"] }}
      signing={{ signer: TRADE_SIGNING.signer, org: TRADE_SIGNING.org, canStamp: TRADE_SIGNING.canStamp }}
      partners={{ title: "Trading partners", subtitle: "Counterparties you have B2B contracts with.", items: byParty, empty: "No contracts yet." }}
      select={{ key: "region", label: "Default delivery term", options: ["DAP Kigali", "FCA Kigali", "FOB Mombasa", "CIF Dar es Salaam"] }}
      toggles={[["offers", "New offers and counteroffers"], ["signatures", "Contracts waiting for signature"], ["payments", "Overdue and received payments"], ["digest", "Daily email summary"]]}
    />
  );
}
