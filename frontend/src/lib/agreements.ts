// What HQ can agree with each kind of counterparty: the agreement type, its
// terms, who can be chosen, and whose inbox a sent agreement lands in.
import type { AppData } from "./data";
import type { CounterpartyRole, Offtake } from "./hqData";
import type { ProtocolRole } from "./adminData";
import { insurerAudience } from "./insurer";
import { TRADE_AUDIENCE } from "./trade";
import { TRANSPORT_AUDIENCE } from "./transportData";
import { WH_AUDIENCE } from "./warehouseData";

export type TermField = { key: string; label: string; type?: "number" | "text" | "select"; options?: string[]; placeholder?: string; unit?: string };

export const ROLE_AGREEMENT: Record<CounterpartyRole, { kind: string; blurb: string; protocol: ProtocolRole; fields: TermField[] }> = {
  Buyer: {
    kind: "Off-take agreement",
    blurb: "Sell a monthly volume to a smelter, refiner, trader or exporter.",
    protocol: "BUYER",
    fields: [], // the original off-take fields (mineral, volume, price formula, delivery, payment)
  },
  Refinery: {
    kind: "Refining agreement",
    blurb: "Toll-refine or sell concentrate to a refinery against assay.",
    protocol: "REFINERY",
    fields: [
      { key: "mineral", label: "Mineral", type: "select", options: ["Gold", "Coltan", "Cassiterite", "Wolframite", "Tantalum", "Tin"] },
      { key: "volume", label: "Volume per month", type: "number", unit: "kg" },
      { key: "charge", label: "Refining charge", placeholder: "e.g. USD 1.80 / kg treated" },
      { key: "assay", label: "Assay & umpire lab", placeholder: "e.g. RMB Laboratory · umpire SGS" },
      { key: "payment", label: "Payment", type: "select", options: ["Letter of credit at sight", "Bank escrow, released on assay", "Net 30 after delivery"] },
    ],
  },
  Transporter: {
    kind: "Haulage agreement",
    blurb: "Move sealed lots from site to warehouse, airport or dry port.",
    protocol: "TRANSPORTER",
    fields: [
      { key: "lane", label: "Lane", placeholder: "e.g. Nyabihu Mine → Kigali Central Warehouse" },
      { key: "rate", label: "Rate per ton", type: "number", unit: "RWF" },
      { key: "sla", label: "Delivery window", type: "number", unit: "hours" },
      { key: "cover", label: "Cargo cover", type: "number", unit: "USD / shipment" },
      { key: "payment", label: "Payment", type: "select", options: ["Per trip on delivery", "Monthly invoice, net 15"] },
    ],
  },
  Warehouse: {
    kind: "Storage agreement",
    blurb: "Store lots in a bonded or mineral warehouse with custody records.",
    protocol: "WAREHOUSE",
    fields: [
      { key: "facility", label: "Facility", placeholder: "e.g. Kigali Bonded Warehouse, bay B" },
      { key: "capacity", label: "Reserved capacity", type: "number", unit: "kg" },
      { key: "fee", label: "Storage fee", type: "number", unit: "RWF / kg / month" },
      { key: "handling", label: "Handling fee", type: "number", unit: "RWF / lot" },
      { key: "payment", label: "Payment", type: "select", options: ["Monthly invoice, net 15", "Deducted on release"] },
    ],
  },
  Insurer: {
    kind: "Insurance cover",
    blurb: "Cover lots in transit or in storage.",
    protocol: "INSURER",
    fields: [
      { key: "cover", label: "Cover", type: "select", options: ["Transit", "Storage", "Transit + storage"] },
      { key: "sum", label: "Sum insured", type: "number", unit: "USD" },
      { key: "premium", label: "Premium rate", type: "number", unit: "% of sum insured" },
      { key: "deductible", label: "Deductible", type: "number", unit: "USD" },
    ],
  },
  Financier: {
    kind: "Pre-export financing",
    blurb: "Borrow against verified lots, with a lien until repaid.",
    protocol: "FINANCIER",
    fields: [
      { key: "amount", label: "Facility amount", type: "number", unit: "USD" },
      { key: "interest", label: "Interest", type: "number", unit: "% a year" },
      { key: "tenor", label: "Tenor", type: "number", unit: "days" },
      { key: "security", label: "Security", placeholder: "e.g. Lien on lots LOT-00124, LOT-00127" },
    ],
  },
};
export const COUNTERPARTY_ROLES = Object.keys(ROLE_AGREEMENT) as CounterpartyRole[];

export type Counterparty = { name: string; detail: string; blocked?: string };

/** Who HQ can contract with in a role: licensed participants (and buyers with a KYC file). */
export function counterpartiesFor(s: AppData, role: CounterpartyRole): Counterparty[] {
  const protocol = ROLE_AGREEMENT[role].protocol;
  const out = new Map<string, Counterparty>();
  if (role === "Buyer" || role === "Refinery") {
    for (const b of s.buyerKyc) {
      if (role === "Refinery" && b.kind !== "Refiner" && b.kind !== "Smelter") continue;
      out.set(b.name, { name: b.name, detail: `${b.kind} · ${b.country} · KYC ${b.kyc.toLowerCase()}`, blocked: b.kyc === "Verified" ? undefined : `KYC ${b.kyc.toLowerCase()}` });
    }
  }
  for (const p of s.participants.filter((x) => x.role === protocol)) {
    if (out.has(p.name)) continue;
    out.set(p.name, { name: p.name, detail: `Licensed by ${p.licensedBy} · ${p.licence}`, blocked: p.status === "Suspended" ? "suspended by its regulator" : undefined });
  }
  return [...out.values()];
}

/** The counterparty's inbox in its own portal (and the page the notice opens), when it has one. */
export function inboxFor(s: AppData, role: CounterpartyRole, name: string): { audience: string; href: string } | undefined {
  if (role === "Buyer" || role === "Refinery") return { audience: TRADE_AUDIENCE, href: "/trade/contracts" };
  if (role === "Transporter") return { audience: TRANSPORT_AUDIENCE, href: "/transporter/contracts" };
  if (role === "Warehouse") return { audience: WH_AUDIENCE, href: "/warehouse" };
  if (role === "Insurer") {
    const party = s.parties.find((p) => p.name === name);
    return party ? { audience: insurerAudience(party.id), href: "/insurer/requests" } : undefined;
  }
  return undefined;
}

/** One-line summary of an agreement's main terms, for tables. */
export function termsSummary(o: Offtake): string {
  if (!o.counterpartyRole || o.counterpartyRole === "Buyer") return [o.mineral, o.volumeKg ? `${o.volumeKg} kg / month` : "", o.priceFormula].filter(Boolean).join(" · ");
  return (o.terms ?? []).slice(0, 3).map((t) => t.value).filter(Boolean).join(" · ");
}

/** The canonical agreement text that is hashed and signed (terms + attached documents' fingerprints). */
export function agreementText(o: Offtake, seller: string): string {
  const role = o.counterpartyRole ?? "Buyer";
  const terms =
    role === "Buyer"
      ? [`Mineral: ${o.mineral}`, `Volume: ${o.volumeKg} kg per month`, `Price formula: ${o.priceFormula}`, `Delivery: ${o.incoterm}`, `Payment: ${o.payment}`]
      : (o.terms ?? []).map((t) => `${t.label}: ${t.value}`);
  return [
    `${(o.kind ?? ROLE_AGREEMENT[role].kind).toUpperCase()} ${o.id}`,
    "",
    `Party A: ${seller}`,
    `Party B (${role}): ${o.buyer}`,
    "",
    ...terms,
    `Term: ${o.from} to ${o.to}`,
    ...(o.notes ? ["", `Special terms: ${o.notes}`] : []),
    ...(o.docs?.length ? ["", "Attached documents (SHA-256):", ...o.docs.map((d) => `- ${d.name}: ${d.sha256}`)] : []),
    "",
    "Governed by the laws of the Republic of Rwanda. Signed electronically; any change requires a written amendment signed by both parties.",
  ].join("\n");
}
