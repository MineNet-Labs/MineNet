import type { PortalRole } from "@/lib/wallet";

/** A role someone can register for, and what its licensing authority needs. */
export type RoleDef = {
  role: PortalRole;
  slug: string;
  text: string;
  /** The authority that licenses and approves the role; none = instant. */
  authority?: string;
  time: string;
  /** What the licence or permit is called for this role. */
  licence?: string;
  docs: string[];
};

export const INSTANT: RoleDef[] = [
  { role: "Buyer", slug: "buyer", text: "Browse eligible minerals, send requests and offers. Verification is asked before you sign a contract.", time: "Instant", docs: [] },
];

export const APPROVAL: RoleDef[] = [
  { role: "Miner", slug: "miner", text: "Run sites, record extraction, register lots and sell them.", authority: "Rwanda Mines, Petroleum and Gas Board (RMB)", licence: "Mining licence", time: "10–15 working days", docs: ["Mining licence", "RDB company registration certificate", "RRA tax clearance certificate", "Environmental impact certificate (REMA)"] },
  { role: "Transporter", slug: "transporter", text: "Carry sealed lots between sites, warehouses and buyers.", authority: "Rwanda Utilities Regulatory Authority (RURA)", licence: "Transport operator licence", time: "3–7 working days", docs: ["Transport operator licence", "Business registration certificate", "RRA tax clearance certificate", "Vehicle insurance certificate"] },
  { role: "Warehouse", slug: "warehouse", text: "Store lots and record what comes in and goes out.", authority: "Rwanda Revenue Authority (RRA)", licence: "Bonded storage licence", time: "5–10 working days", docs: ["Bonded storage licence", "Business registration certificate", "RRA tax clearance certificate"] },
  { role: "Refinery", slug: "refinery", text: "Refine concentrates and certify purity.", authority: "Rwanda Mines, Petroleum and Gas Board (RMB)", licence: "Refinery licence", time: "10–15 working days", docs: ["Refinery licence", "Assay lab accreditation", "RRA tax clearance certificate", "Environmental impact certificate (REMA)"] },
  { role: "Insurer", slug: "insurer", text: "Quote cover for lots in storage and transit, and settle claims.", authority: "National Bank of Rwanda (BNR)", licence: "Insurance licence", time: "10–15 working days", docs: ["Insurance licence (BNR)", "Business registration certificate", "RRA tax clearance certificate"] },
  { role: "Compliance", slug: "compliance", text: "Inspect facilities, verify records and follow cases.", authority: "Rwanda Mines, Petroleum and Gas Board (RMB)", licence: "Appointment letter", time: "Appointment", docs: ["Appointment letter", "Staff ID"] },
];

export const ROLES = [...INSTANT, ...APPROVAL];
export const roleBySlug = (slug: string) => ROLES.find((r) => r.slug === slug);
