// Team roles inside a mining company. The owner invites a site manager and
// HR by email so the daily work is shared; each role only sees what it needs.

export type Role = "Owner" | "Site manager" | "HR";
export type MemberStatus = "Invited" | "Active" | "Disabled";
export type Member = {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** Site managers only see these sites (and their shafts, workers, lots…). */
  siteIds: string[];
  status: MemberStatus;
  invited: string;
  token: string;
};

/** Sections of the miner portal, by URL segment ("" = Overview). */
export type Section =
  | ""
  | "mining-sites"
  | "mine-shafts"
  | "extraction-records"
  | "mineral-lots"
  | "marketplace"
  | "contracts"
  | "inspections"
  | "workers"
  | "licence"
  | "documents"
  | "payments"
  | "financing"
  | "insurance"
  | "reports"
  | "team"
  | "approvals"
  | "attendance"
  | "payroll"
  | "leave"
  | "incidents"
  | "site-reports"
  | "jobs"
  | "settings"
  | "support"
  | "onchain"
  | "actions";

const ALL: Section[] = ["", "mining-sites", "mine-shafts", "extraction-records", "mineral-lots", "marketplace", "contracts", "inspections", "workers", "licence", "documents", "payments", "financing", "insurance", "reports", "team", "approvals", "attendance", "payroll", "leave", "incidents", "site-reports", "jobs", "settings", "support", "onchain", "actions"];

export const ACCESS: Record<Role, Section[]> = {
  Owner: ALL,
  // Runs the sites day to day: production, lots, inspections, custody and crews.
  "Site manager": ["", "approvals", "mining-sites", "mine-shafts", "extraction-records", "mineral-lots", "inspections", "workers", "attendance", "incidents", "site-reports", "documents", "settings", "support", "onchain", "actions"],
  // People and pay: workers, salaries and their documents.
  HR: ["", "workers", "jobs", "attendance", "payroll", "leave", "payments", "documents", "settings", "support", "onchain", "actions"],
};

export const ROLE_INFO: Record<Role, string> = {
  Owner: "Full access, including sales, finance, licence and team.",
  "Site manager": "Runs one site and reports to the owner: extraction records, lots, inspections, attendance, safety incidents and shift reports. Hiring, new shafts, site documents and mineral handovers go to the owner for approval. No sales or finance.",
  HR: "Manages workers, attendance, leave and payroll (salary payments). No sites, lots or sales.",
};

export const sectionOf = (pathname: string) => (pathname.split("/")[2] ?? "") as Section;
export const canSee = (role: Role, section: Section) => ACCESS[role].includes(section);

/** Actions that need more than page access. */
export const can = {
  sell: (r: Role) => r === "Owner",
  finance: (r: Role) => r === "Owner",
  manageTeam: (r: Role) => r === "Owner",
  registerSites: (r: Role) => r === "Owner",
  manageWorkers: (r: Role) => r === "Owner" || r === "HR" || r === "Site manager",
  recordProduction: (r: Role) => r === "Owner" || r === "Site manager",
  /** Lots are registered only at the mine site of origin (ITSCI / RMTS): never by HQ. */
  registerLot: (r: Role) => r === "Site manager",
};

/** The account owner seat. Site managers and HR join by invitation. */
export const OWNER_SEAT: Member = { id: "M-001", name: "Owner", email: "", role: "Owner", siteIds: [], status: "Active", invited: "", token: "" };
export const teamSeed: Member[] = [OWNER_SEAT];

export type Collection = "workers" | "shafts" | "docs" | "transfers";
export type Approval = {
  id: string;
  kind: string;
  summary: string;
  siteId?: string;
  requestedBy: string;
  memberId: string;
  requested: string;
  status: "Pending" | "Approved" | "Rejected";
  decided?: string;
  note?: string;
  adds: { to: Collection; item: unknown }[];
};

export const approvalSeed: Approval[] = [];

