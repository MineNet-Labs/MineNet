// Internal company inspector: types and initial state. The inspector seat is a company
// worker appointed per site (WorkforceManager.appointSiteSeat → SITE_INSPECTOR,
// INSPECT_REPORTS). They verify what supervisors and site HR submit; anything
// suspicious goes to the internal auditor; statutory enforcement stays with the
// government inspector (RMB). Times are relative to when the demo loads.

import { simHash } from "./chain";

export type SubKind = "production" | "worker";
/** Flagged = an internal hold: the auditor investigates before anyone can accept it. */
export type SubStatus = "Pending" | "Approved" | "Rejected" | "Flagged";
export type ChainState = "pending" | "confirmed";

/** The inspector's signed decision. The hash stands in for the Base transaction. */
export type Decision = { by: string; at: number; reason?: string; verifiedKg?: number; signature: string; txHash: string; chain: ChainState };

type Base = { id: string; siteId: string; at: number; by: string; byRole: string; status: SubStatus; decision?: Decision; file: string };

export type ProductionSub = Base & {
  kind: "production";
  reportId: string;
  shift: "Day" | "Night";
  shaftId?: string;
  mineral: string;
  crew: number;
  hours: number;
  declaredKg: number;
  /** Weight printed on the weighbridge ticket. */
  scaleKg: number;
  slipNo: string;
  moisturePct: number;
  notes: string;
};

export type WorkerRole = "Blaster" | "Mining Engineer" | "HSE Officer" | "Electrician" | "Driller" | "Miner" | "Loader" | "Sorter";
export type WorkerSub = Base & {
  kind: "worker";
  name: string;
  nationalId: string;
  phone: string;
  role: WorkerRole;
  dailyRate: number;
  contractStart: string;
  contractSigned: boolean;
  /** Mandatory licence for regulated roles (blasting permit, engineering registration, HSE certificate). */
  cert?: { number: string; issuer: string; expires: string };
  medicalExpires: string;
  /** The owner approval created once the inspector verified the file (company signs the hire on-chain). */
  approvalId?: string;
};

export type Submission = ProductionSub | WorkerSub;

/** On hold = Internal_Quality_Hold: the lot cannot be dispatched or listed until the auditor decides. */
export type LotCheckStatus = "Pending" | "Cleared" | "On hold" | "Rejected";
export type LotCheck = {
  id: string;
  lotId: string;
  siteId: string;
  mineral: string;
  bags: number;
  /** ITSCI / RMTS bag tag serials, one seal per bag. */
  tags: string[];
  /** Tags or seals the scan could not match to the lot's register. */
  tagMismatch: string[];
  declaredKg: number;
  scaleKg: number;
  moisturePct: number;
  declaredGrade: number;
  assayGrade: number;
  destination: "HQ warehouse" | "Marketplace listing";
  at: number;
  by: string;
  status: LotCheckStatus;
  decision?: Decision;
};

/* ------------------------------------------------- auditor escalations */

export type EscalationKind = "Production report" | "Mineral lot" | "Attendance";
export type EscalationStatus = "With auditor" | "Evidence requested" | "Upheld" | "Released";
export type EscalationNote = { by: string; role: "Inspector" | "Auditor"; at: number; text: string; file?: string };
export type Escalation = {
  id: string;
  kind: EscalationKind;
  /** Submission, lot check or attendance anomaly id. */
  ref: string;
  subject: string;
  siteId: string;
  reason: string;
  raisedBy: string;
  at: number;
  auditor: string;
  status: EscalationStatus;
  thread: EscalationNote[];
  resolvedAt?: number;
};

/* --------------------------------------------- shift & attendance anomalies */

export type AttKind = "Day-off QR scan" | "Unclosed underground shift" | "Duplicate gate scan" | "Scan at another site";
export type AttStatus = "Open" | "Confirmed" | "Excluded" | "Flagged";
export type AttAnomaly = {
  id: string;
  kind: AttKind;
  workerId: string;
  worker: string;
  siteId: string;
  at: number;
  detail: string;
  /** What the gate did: refused check-ins never reach the chain. */
  gate: "Refused" | "Recorded";
  /** When PayrollEngine.settlePay can first include this day (grace period end). */
  settlesAt: number;
  status: AttStatus;
  note?: string;
};

export type LogAction = "Approved" | "Rejected" | "Flagged" | "Verified" | "Cleared" | "Quality hold" | "Evidence added" | "Confirmed" | "Excluded" | "Signed off";
export type LogEntry = { id: string; at: number; action: LogAction; subject: string; ref: string; siteId: string; by: string; reason?: string; signature: string; txHash: string; chain: ChainState };

export type Inspector = { id: string; name: string; siteIds: string[]; wallet: string; since: string };

/** Licensed annual ceiling per site and mineral, set by the regulator (MineSiteRegistry.extractionCeiling). */
export type Cap = { siteId: string; mineral: string; ceilingKg: number };

/** Hours each kind of item may wait before it counts as late. */
export const SLA_HOURS: Record<SubKind | "lot", number> = { production: 24, worker: 72, lot: 48 };
/** Weighbridge vs declared weight: above 0.5% is flagged, above 2% the contract refuses it. */
export const WEIGHT_WARN = 0.005;
export const WEIGHT_MAX = 0.02;
export const MOISTURE_MAX = 5;
export const GRADE_TOLERANCE = 3;
export const REGULATED: WorkerRole[] = ["Blaster", "Mining Engineer", "HSE Officer", "Electrician"];
export const INSP_AUDIENCE = "inspector";
export const INTERNAL_AUDITOR = "Internal auditor";
export const sign = (by: string, ref: string, at: number) => `${simHash(`${by}|${ref}|${at}|sig`)}${simHash(`${ref}|${by}`).slice(2, 68)}`;

export const tags = (prefix: string, from: number, n: number) => Array.from({ length: n }, (_, i) => `${prefix}-${from + i}`);

export const inspectorSeed = {
  /** The signed-in inspector seat. */
  inspectors: [{ id: "SEAT-01", name: "Site inspector", siteIds: [], wallet: "", since: "" }] as Inspector[],
  inspectorSessionId: "SEAT-01",

  caps: [] as Cap[],

  submissions: [] as Submission[],

  lotChecks: [] as LotCheck[],

  escalations: [] as Escalation[],

  attAnomalies: [] as AttAnomaly[],

  inspLog: [] as LogEntry[],
};

/** The miner-side shift reports behind the seeded production items, so both portals show the same reports. */
export const inspectorShiftReports = inspectorSeed.submissions
  .filter((x): x is ProductionSub => x.kind === "production")
  .map((x) => ({ id: x.reportId, siteId: x.siteId, date: new Date(x.at).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }), shift: x.shift, crew: x.crew, outputKg: x.declaredKg, hours: x.hours, notes: x.notes, by: x.by }));
