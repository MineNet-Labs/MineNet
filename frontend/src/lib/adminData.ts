// Protocol admin (MineNetRegistry DEFAULT_ADMIN_ROLE, a multisig).
// The admin creates regulators, decides which regulator institution licenses
// each participant role (setRoleAuthority), and enables or retires roles. It
// never licenses miners, buyers or any other participant: their regulators do.
import { type Notice } from "./chain";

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

export const adminSeed = {
  /** The signed-in admin signer; other multisig signers are added from the admin portal. */
  adminSigners: [{ id: "SIG-1", name: "Protocol admin", title: "Multisig signer", wallet: "" }] as AdminSigner[],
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

  regulators: [] as RegulatorAccount[],

  participants: [] as Participant[],

  adminLog: [] as AdminLog[],

  adminNotices: [] as Notice[],
};
