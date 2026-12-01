// Protocol admin (MineNetRegistry DEFAULT_ADMIN_ROLE, a multisig).
// The admin creates regulators, decides which regulator institution licenses
// each participant role (setRoleAuthority), and enables or retires roles. It
// never licenses miners, buyers or any other participant: their regulators do.
import { simHash, type Notice } from "./chain";

export const ADMIN_AUDIENCE = "admin";

/* ------------------------------------------------------------------ types */

export type RegOrgId = "RMB" | "RRA" | "RURA" | "BNR";
export type RegulatorOrg = { id: RegOrgId; name: string; mandate: string };

/** Participant roles from src/access/libraries/Roles.sol. */
export type ProtocolRole =
  | "MINER"
  | "REFINERY"
  | "PROCESSOR"
  | "TRANSPORTER"
  | "BUYER"
  | "WAREHOUSE"
  | "INSPECTOR"
  | "AUDITOR"
  | "REGULATOR"
  | "ORACLE"
  | "CUSTOMS"
  | "ACCREDITOR"
  | "FINANCIER"
  | "INSURER";

export type RoleConfig = {
  role: ProtocolRole;
  enabled: boolean;
  /** Regulator institution that licenses the role; null = admin only. REGULATOR is always admin only. */
  authority: RegOrgId | null;
};

export type RegulatorStatus = "Active" | "Revoked";
export type RegulatorAccount = {
  id: string;
  name: string;
  title: string;
  orgId: RegOrgId;
  wallet: string;
  /** Appointment letter reference (its hash is stored on-chain as the licence). */
  appointment: string;
  /** Term end (unix ms), the on-chain licence expiry. */
  termEnds: number;
  onboarded: number;
  status: RegulatorStatus;
};

export type ParticipantStatus = "Active" | "Suspended";
export type Participant = {
  id: string;
  name: string;
  role: ProtocolRole;
  licensedBy: RegOrgId | "Admin";
  licence: string;
  wallet: string;
  since: string;
  status: ParticipantStatus;
};

export type AdminAction =
  | "Regulator onboarded"
  | "Term renewed"
  | "Regulator revoked"
  | "Authority set"
  | "Role enabled"
  | "Role retired";
export type AdminLog = { id: string; at: number; action: AdminAction; ref: string; by: string; note: string; txHash: string };

/** The multisig's signers; the demo signs in as one of them. */
export type AdminSigner = { id: string; name: string; title: string; wallet: string };

/* -------------------------------------------------------------- constants */

export const REGULATOR_ORGS: RegulatorOrg[] = [
  { id: "RMB", name: "Rwanda Mines, Petroleum and Gas Board", mandate: "Mining licences, mineral dealers, processing, inspections" },
  { id: "RRA", name: "Rwanda Revenue Authority", mandate: "Customs clearance and bonded warehouses" },
  { id: "RURA", name: "Rwanda Utilities Regulatory Authority", mandate: "Goods-transport operator licences" },
  { id: "BNR", name: "National Bank of Rwanda", mandate: "Lenders and insurers" },
];
export const orgName = (id: string) => REGULATOR_ORGS.find((o) => o.id === id)?.name ?? id;

/** What each role is and the main actions it unlocks (Actions.sol default table). */
export const ROLE_INFO: Record<ProtocolRole, { label: string; is: string; actions: string[] }> = {
  MINER: { label: "Miner", is: "Licensed mining company", actions: ["REGISTER_LOT", "SELL_LOT", "MANAGE_WORKFORCE"] },
  REFINERY: { label: "Refinery", is: "Smelter or refiner", actions: ["RECEIVE_LOT", "REFINE", "SELL_LOT"] },
  PROCESSOR: { label: "Processor", is: "Concentration and processing plant", actions: ["RECEIVE_LOT", "PROCESS", "SELL_LOT"] },
  TRANSPORTER: { label: "Transporter", is: "Licensed mineral haulier", actions: ["CARRY", "ENTER_AGREEMENT"] },
  BUYER: { label: "Buyer", is: "Mineral dealer, trader or exporter", actions: ["BUY_LOT", "SELL_LOT", "ENTER_AGREEMENT"] },
  WAREHOUSE: { label: "Warehouse", is: "Bonded or mineral store", actions: ["STORE", "RELEASE", "ENTER_AGREEMENT"] },
  INSPECTOR: { label: "Inspector", is: "Inspectorate or field inspector", actions: ["INSPECT_LOT", "INSPECT_SITE"] },
  AUDITOR: { label: "Auditor", is: "Accredited supply-chain auditor", actions: ["AUDIT"] },
  REGULATOR: { label: "Regulator", is: "Government regulator account", actions: ["REGULATE", "LICENSE", "SUSPEND"] },
  ORACLE: { label: "Oracle", is: "Price and weighbridge data feed", actions: ["POST_PRICE", "POST_READING"] },
  CUSTOMS: { label: "Customs", is: "Customs authority system", actions: ["CLEAR_EXPORT", "RELEASE_FROM_CUSTOMS"] },
  ACCREDITOR: { label: "Accreditor", is: "Accreditation body (ICGLR, RMI, ICPAR)", actions: ["ACCREDIT"] },
  FINANCIER: { label: "Financier", is: "Lender against mineral lots", actions: ["FINANCE", "PLACE_LIEN"] },
  INSURER: { label: "Insurer", is: "Cargo and goods-in-storage insurer", actions: ["INSURE", "SETTLE_CLAIM"] },
};
export const ROLES = Object.keys(ROLE_INFO) as ProtocolRole[];

export { ROLE_PAGES, rolePage } from "./adminRoles";

/* ------------------------------------------------------------------- seed */

const H = 3_600_000;
const NOW = Date.now();
const ago = (h: number) => NOW - h * H;
const ahead = (d: number) => NOW + d * 24 * H;
const wallet = (seed: string) => `0x${simHash(`admin|${seed}`).slice(2, 6)}…${simHash(`admin|${seed}`).slice(-4)}`;
const tx = (ref: string, at: number) => simHash(`admin|${ref}|${at}`);

const SIGNER = "Diane Ishimwe";

const log = (id: string, h: number, action: AdminAction, ref: string, note: string): AdminLog => ({ id, at: ago(h), action, ref, by: SIGNER, note, txHash: tx(ref, ago(h)) });
const reg = (id: string, name: string, title: string, orgId: RegOrgId, appointment: string, termDays: number, onboardedH: number, status: RegulatorStatus = "Active"): RegulatorAccount => ({
  id,
  name,
  title,
  orgId,
  wallet: wallet(id),
  appointment,
  termEnds: ahead(termDays),
  onboarded: ago(onboardedH),
  status,
});
const party = (id: string, name: string, role: ProtocolRole, licensedBy: Participant["licensedBy"], licence: string, since: string, status: ParticipantStatus = "Active"): Participant => ({ id, name, role, licensedBy, licence, wallet: wallet(id), since, status });

export const adminSeed = {
  adminSigners: [
    { id: "SIG-1", name: SIGNER, title: "Platform administrator", wallet: wallet("SIG-1") },
    { id: "SIG-2", name: "Emmanuel Habineza", title: "Security officer", wallet: wallet("SIG-2") },
    { id: "SIG-3", name: "Grace Uwera", title: "Operations lead", wallet: wallet("SIG-3") },
  ] as AdminSigner[],
  adminSessionId: "SIG-1",

  roleConfig: [
    { role: "MINER", enabled: true, authority: "RMB" },
    { role: "REFINERY", enabled: true, authority: "RMB" },
    { role: "PROCESSOR", enabled: true, authority: "RMB" },
    { role: "TRANSPORTER", enabled: true, authority: "RURA" },
    { role: "BUYER", enabled: true, authority: "RMB" },
    { role: "WAREHOUSE", enabled: true, authority: "RRA" },
    { role: "INSPECTOR", enabled: true, authority: "RMB" },
    { role: "AUDITOR", enabled: true, authority: null },
    { role: "REGULATOR", enabled: true, authority: null },
    { role: "ORACLE", enabled: true, authority: null },
    { role: "CUSTOMS", enabled: true, authority: "RRA" },
    { role: "ACCREDITOR", enabled: true, authority: null },
    { role: "FINANCIER", enabled: true, authority: "BNR" },
    { role: "INSURER", enabled: true, authority: "BNR" },
  ] as RoleConfig[],

  regulators: [
    reg("REG-001", "Dr. Claudine Uwamahoro", "Director of Mining Inspection", "RMB", "RMB/HR/APT/2025/003", 540, 7200),
    reg("REG-002", "Eng. Gilbert Nsabimana", "Mine Inspector (Mining Engineer)", "RMB", "RMB/HR/APT/2025/014", 410, 6100),
    reg("REG-003", "Yvonne Mukamurenzi", "Environmental Inspector", "RMB", "RMB/HR/APT/2025/021", 22, 5900),
    reg("REG-004", "Aimable Kayitare", "Customs Officer, Kigali Export Desk", "RRA", "RRA/CUS/APT/2025/118", 300, 4300),
    reg("REG-005", "Josée Mukarugwiza", "Bonded Warehouse Supervisor", "RRA", "RRA/CUS/APT/2025/131", 260, 4100),
    reg("REG-006", "Fabrice Ndayishimiye", "Transport Licensing Officer", "RURA", "RURA/TL/APT/2025/042", 380, 3500),
    reg("REG-007", "Nadine Uwase", "Financial Sector Supervisor", "BNR", "BNR/FSS/APT/2025/009", 600, 2800),
    reg("REG-008", "Olivier Rukundo", "Mineral Trade Officer", "RMB", "RMB/HR/APT/2024/077", -30, 9800, "Revoked"),
  ] as RegulatorAccount[],

  participants: [
    party("P-001", "Uwimana Mining Cooperative", "MINER", "RMB", "ML-2025-081", "Feb 2021"),
    party("P-002", "Musanze Resources", "MINER", "RMB", "ML-2025-087", "Feb 2025"),
    party("P-003", "Nyabihu Mining", "MINER", "RMB", "ML-2025-083", "Apr 2025"),
    party("P-004", "Ruhango Cooperative", "MINER", "RMB", "ML-2026-102", "Oct 2026", "Suspended"),
    party("P-005", "Goldline Trading", "BUYER", "RMB", "MD-2024-031", "Mar 2024"),
    party("P-006", "Kivu Metals", "BUYER", "RMB", "MD-2025-004", "Jan 2025"),
    party("P-007", "East Africa Smelters", "REFINERY", "RMB", "RF-2024-002", "Aug 2024"),
    party("P-008", "Rutongo Tin Partners", "PROCESSOR", "RMB", "PR-2025-011", "May 2025"),
    party("P-009", "Nyungwe Logistics", "TRANSPORTER", "RURA", "RURA-TG-2025-087", "Jun 2025"),
    party("P-010", "Volcano Freight Ltd", "TRANSPORTER", "RURA", "RURA-TG-2025-114", "Jul 2025"),
    party("P-011", "Kigali Bonded Warehouse", "WAREHOUSE", "RRA", "RRA-BW-2025-012", "Mar 2025"),
    party("P-012", "Rubavu Mineral Store", "WAREHOUSE", "RRA", "RMB-WS-2025-031", "Apr 2025"),
    party("P-013", "Umurenge Trade Finance", "FINANCIER", "BNR", "BNR-LF-2024-022", "Nov 2024"),
    party("P-014", "Isange Assurance", "INSURER", "BNR", "BNR-IN-2023-004", "Sep 2023"),
    party("P-015", "Akagera Insurance Co.", "INSURER", "BNR", "BNR-IN-2024-011", "Jan 2024"),
    party("P-016", "RMB Inspectorate", "INSPECTOR", "RMB", "INSP-RMB-001", "Jan 2025"),
    party("P-017", "ITSCI Rwanda", "INSPECTOR", "RMB", "INSP-ITSCI-004", "Mar 2025"),
    party("P-018", "RRA Customs System", "CUSTOMS", "RRA", "RRA-SYS-001", "Jan 2025"),
    party("P-019", "ICGLR Audit Committee", "ACCREDITOR", "Admin", "ICGLR-AC-2025", "Jan 2025"),
    party("P-020", "MineNet Price Feed", "ORACLE", "Admin", "ORC-PRICE-01", "Jan 2025"),
    party("P-021", "Great Lakes Assurance Audit", "AUDITOR", "Admin", "AUD-RMI-2025-07", "Jun 2025"),
  ] as Participant[],

  adminLog: [
    log("ADM-0021", 3, "Term renewed", "REG-005", "Josée Mukarugwiza (RRA) term extended to the new appointment letter."),
    log("ADM-0020", 30, "Authority set", "WAREHOUSE", "WAREHOUSE licensing moved to RRA (bonded storage)."),
    log("ADM-0019", 220, "Regulator revoked", "REG-008", "Olivier Rukundo (RMB) left the Board; REGULATOR role revoked."),
    log("ADM-0018", 2800, "Regulator onboarded", "REG-007", "Nadine Uwase onboarded for BNR."),
    log("ADM-0017", 3500, "Regulator onboarded", "REG-006", "Fabrice Ndayishimiye onboarded for RURA."),
    log("ADM-0016", 3600, "Authority set", "TRANSPORTER", "TRANSPORTER licensing set to RURA."),
    log("ADM-0015", 4100, "Regulator onboarded", "REG-005", "Josée Mukarugwiza onboarded for RRA."),
  ] as AdminLog[],

  adminNotices: [
    { id: "AN-0006", kind: "licence", text: "Yvonne Mukamurenzi's (RMB) regulator term ends in 22 days. Renew it or she loses every action.", href: "/admin/regulators?q=REG-003", date: "Dec 01, 2026", read: false, audience: ADMIN_AUDIENCE },
    { id: "AN-0005", kind: "alert", text: "RMB suspended Ruhango Cooperative (MINER). All its accounts are blocked.", href: "/admin/participants/miners?q=P-004", date: "Nov 30, 2026", read: false, audience: ADMIN_AUDIENCE },
    { id: "AN-0004", kind: "alert", text: "RMB quarantined LOT-00126 at Musanze Mine (origin fraud / mixing).", href: "/admin/activity?q=QRN-0004", date: "Nov 30, 2026", read: false, audience: ADMIN_AUDIENCE },
    { id: "AN-0003", kind: "inspection", text: "AUDITOR and ACCREDITOR have no licensing authority: only the admin can onboard them.", href: "/admin/roles", date: "Nov 28, 2026", read: true, audience: ADMIN_AUDIENCE },
    { id: "AN-0002", kind: "licence", text: "Josée Mukarugwiza's (RRA) regulator term renewed.", href: "/admin/regulators?q=REG-005", date: "Dec 01, 2026", read: true, audience: ADMIN_AUDIENCE },
    { id: "AN-0001", kind: "custody", text: "Admin transfer delay is 1 day: a signer change takes effect a day after it is accepted.", href: "/admin/settings", date: "Nov 20, 2026", read: true, audience: ADMIN_AUDIENCE },
  ] as Notice[],
};
