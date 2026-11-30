// Internal company inspector: sample data. The inspector seat is a company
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
export const INTERNAL_AUDITOR = "Marie-Claire Uwera";

const H = 3_600_000;
const NOW = Date.now();
const ago = (h: number) => NOW - h * H;
const DAY = (d: number) => new Date(NOW + d * 24 * H).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
export const sign = (by: string, ref: string, at: number) => `${simHash(`${by}|${ref}|${at}|sig`)}${simHash(`${ref}|${by}`).slice(2, 68)}`;
const decided = (by: string, ref: string, at: number, reason?: string, verifiedKg?: number): Decision => ({ by, at, reason, verifiedKg, signature: sign(by, ref, at), txHash: simHash(`${ref}|${at}|tx`), chain: "confirmed" });
const log = (id: string, h: number, action: LogAction, subject: string, ref: string, siteId: string, by: string, reason: string): LogEntry => ({ id, at: ago(h), action, subject, ref, siteId, by, reason, signature: sign(by, ref, ago(h)), txHash: simHash(`${ref}|${ago(h)}|tx`), chain: "confirmed" });

const THEO = "Théoneste Habiyaremye";
const JOSI = "Josiane Mukandayisenga";

const prod = (id: string, siteId: string, h: number, p: Omit<ProductionSub, "id" | "siteId" | "at" | "kind" | "status" | "file" | "byRole" | "slipNo"> & { status?: SubStatus; decision?: Decision }): ProductionSub => ({
  id,
  siteId,
  at: ago(h),
  kind: "production",
  status: p.status ?? "Pending",
  byRole: "Shift supervisor",
  slipNo: `WS-${id.slice(-4)}-${siteId.slice(0, 3).toUpperCase()}`,
  file: `Weighbridge_ticket_${id}.jpg`,
  ...p,
});

const worker = (id: string, siteId: string, h: number, w: Omit<WorkerSub, "id" | "siteId" | "at" | "kind" | "status" | "by" | "byRole">): WorkerSub => ({ id, siteId, at: ago(h), kind: "worker", status: "Pending", by: "Alice Umutoni", byRole: "Site HR", ...w });

export const tags = (prefix: string, from: number, n: number) => Array.from({ length: n }, (_, i) => `${prefix}-${from + i}`);

export const inspectorSeed = {
  inspectors: [
    { id: "SEAT-01", name: THEO, siteIds: ["kigali", "ruhango", "nyabihu", "musanze", "gatumba", "rubavu"], wallet: "0x7a3F…c91E", since: "Apr 14, 2025" },
    { id: "SEAT-02", name: JOSI, siteIds: ["kamonyi", "rulindo", "rusizi", "nyamasheke"], wallet: "0x19bD…4a07", since: "May 02, 2025" },
  ] as Inspector[],
  inspectorSessionId: "SEAT-01",

  caps: [
    { siteId: "kigali", mineral: "Gold", ceilingKg: 700 },
    { siteId: "kigali", mineral: "Coltan", ceilingKg: 400 },
    { siteId: "ruhango", mineral: "Gold", ceilingKg: 1000 },
    { siteId: "ruhango", mineral: "Cassiterite", ceilingKg: 1500 },
    { siteId: "nyabihu", mineral: "Coltan", ceilingKg: 800 },
    { siteId: "nyabihu", mineral: "Tantalum", ceilingKg: 600 },
    { siteId: "musanze", mineral: "Coltan", ceilingKg: 650 },
    { siteId: "gatumba", mineral: "Cassiterite", ceilingKg: 1000 },
    { siteId: "gatumba", mineral: "Wolframite", ceilingKg: 800 },
    { siteId: "rubavu", mineral: "Coltan", ceilingKg: 500 },
    { siteId: "kamonyi", mineral: "Gold", ceilingKg: 1200 },
    { siteId: "rulindo", mineral: "Cassiterite", ceilingKg: 950 },
    { siteId: "rusizi", mineral: "Gold", ceilingKg: 400 },
    { siteId: "nyamasheke", mineral: "Wolframite", ceilingKg: 300 },
  ] as Cap[],

  submissions: [
    prod("PRD-0112", "kigali", 3, { reportId: "SR-0112", shift: "Night", shaftId: "K-04", mineral: "Gold", crew: 14, hours: 9, declaredKg: 42, scaleKg: 41.9, moisturePct: 0.4, by: "Olivier Nsengiyumva", notes: "Steady night shift, hoist serviced at 02:00." }),
    prod("PRD-0111", "gatumba", 7, { reportId: "SR-0111", shift: "Day", shaftId: "G-01", mineral: "Cassiterite", crew: 22, hours: 10, declaredKg: 180, scaleKg: 178.6, moisturePct: 3.1, by: "Diane Uwamahoro", notes: "New vein on level 3. Sorting finished on site." }),
    prod("PRD-0110", "musanze", 20, { reportId: "SR-0110", shift: "Day", shaftId: "M-02", mineral: "Coltan", crew: 16, hours: 9, declaredKg: 64, scaleKg: 61.2, moisturePct: 6.8, by: "Eric Nshimiyimana", notes: "Wet ore after rain; drying racks full." }),
    prod("PRD-0109", "nyabihu", 30, { reportId: "SR-0109", shift: "Night", shaftId: "N-01", mineral: "Coltan", crew: 12, hours: 8, declaredKg: 55, scaleKg: 55.1, moisturePct: 1.2, by: "Grace Mukeshimana", notes: "Normal output." }),
    prod("PRD-0108", "ruhango", 11, { reportId: "SR-0108", shift: "Day", shaftId: "R-01", mineral: "Gold", crew: 18, hours: 9, declaredKg: 38, scaleKg: 38, moisturePct: 0.3, by: "Claude Mugisha", notes: "Pump on R-01 replaced." }),
    prod("PRD-0107", "kamonyi", 9, { reportId: "SR-0107", shift: "Day", shaftId: "KM-01", mineral: "Gold", crew: 15, hours: 9, declaredKg: 46, scaleKg: 45.8, moisturePct: 0.5, by: "Patrick Habimana", notes: "Good day." }),
    prod("PRD-0106", "kigali", 50, { reportId: "SR-0106", shift: "Day", shaftId: "K-01", mineral: "Gold", crew: 13, hours: 9, declaredKg: 40, scaleKg: 39.8, moisturePct: 0.4, by: "Olivier Nsengiyumva", notes: "Routine shift.", status: "Approved", decision: decided(THEO, "PRD-0106", ago(46), undefined, 39.8) }),
    prod("PRD-0105", "musanze", 70, { reportId: "SR-0105", shift: "Night", shaftId: "M-02", mineral: "Coltan", crew: 11, hours: 8, declaredKg: 70, scaleKg: 63, moisturePct: 2.2, by: "Eric Nshimiyimana", notes: "Output estimated, scale offline part of the shift.", status: "Rejected", decision: decided(THEO, "PRD-0105", ago(66), "Ticket shows 63 kg, 10% below the declared 70 kg. Re-weigh and re-submit with a full ticket.") }),
    prod("PRD-0104", "ruhango", 30, { reportId: "SR-0104", shift: "Night", shaftId: "R-01", mineral: "Gold", crew: 9, hours: 8, declaredKg: 61, scaleKg: 61, moisturePct: 0.4, by: "Claude Mugisha", notes: "Exceptional night: 61 kg from a crew of 9.", status: "Flagged", decision: decided(THEO, "PRD-0104", ago(28), "Output per labour hour is 3× the site average for a 9-person night crew; ticket printed before the shift ended.") }),

    worker("WRK-ON-031", "gatumba", 26, { file: "Blasting_permit_RMB-BL-2291.pdf", name: "Fabrice Nkundimana", nationalId: "1 1990 8 0045671 2 18", phone: "078 ••• 3391", role: "Blaster", dailyRate: 9000, contractStart: DAY(3), contractSigned: true, cert: { number: "RMB-BL-2291", issuer: "Rwanda Mines, Petroleum & Gas Board", expires: DAY(410) }, medicalExpires: DAY(180) }),
    worker("WRK-ON-030", "nyabihu", 40, { file: "Engineer_registration_IER-0877.pdf", name: "Sandrine Uwase", nationalId: "1 1994 7 0012284 1 09", phone: "072 ••• 8810", role: "Mining Engineer", dailyRate: 15000, contractStart: DAY(7), contractSigned: true, cert: { number: "IER-0877", issuer: "Institution of Engineers Rwanda", expires: DAY(-12) }, medicalExpires: DAY(200) }),
    worker("WRK-ON-029", "ruhango", 80, { file: "Employment_contract_WRK-ON-029.pdf", name: "Jean de Dieu Hakizimana", nationalId: "1 1998 8 0067120 3 44", phone: "079 ••• 1022", role: "Driller", dailyRate: 7000, contractStart: DAY(1), contractSigned: false, medicalExpires: DAY(20) }),
    worker("WRK-ON-028", "kigali", 18, { file: "HSE_certificate_RSB-HSE-1180.pdf", name: "Emmanuel Twizerimana", nationalId: "1 1988 8 0031190 4 71", phone: "078 ••• 6604", role: "HSE Officer", dailyRate: 11000, contractStart: DAY(5), contractSigned: true, cert: { number: "NEBOSH-IGC-1180", issuer: "NEBOSH / RSB recognised", expires: DAY(540) }, medicalExpires: DAY(240) }),
    worker("WRK-ON-027", "rulindo", 30, { file: "Employment_contract_WRK-ON-027.pdf", name: "Claudine Iradukunda", nationalId: "1 1999 7 0081263 2 05", phone: "073 ••• 4410", role: "Sorter", dailyRate: 5000, contractStart: DAY(2), contractSigned: true, medicalExpires: DAY(300) }),
  ] as Submission[],

  lotChecks: [
    { id: "QC-0021", lotId: "LOT-00125", siteId: "gatumba", mineral: "Cassiterite", bags: 28, tags: tags("ITSCI-GT", 48210, 28), tagMismatch: [], declaredKg: 1400, scaleKg: 1396.5, moisturePct: 2.4, declaredGrade: 67.5, assayGrade: 66.9, destination: "HQ warehouse", at: ago(14), by: "Diane Uwamahoro", status: "Pending" },
    { id: "QC-0020", lotId: "LOT-00126", siteId: "musanze", mineral: "Coltan", bags: 6, tags: tags("ITSCI-MS", 31740, 6), tagMismatch: ["ITSCI-MS-31744"], declaredKg: 260, scaleKg: 251.2, moisturePct: 6.1, declaredGrade: 33.0, assayGrade: 28.6, destination: "Marketplace listing", at: ago(36), by: "Eric Nshimiyimana", status: "Pending" },
    { id: "QC-0019", lotId: "LOT-00118", siteId: "ruhango", mineral: "Coltan", bags: 10, tags: tags("ITSCI-RH", 22015, 10), tagMismatch: [], declaredKg: 480, scaleKg: 481.1, moisturePct: 1.6, declaredGrade: 31.5, assayGrade: 31.2, destination: "Marketplace listing", at: ago(52), by: "Claude Mugisha", status: "Pending" },
    { id: "QC-0018", lotId: "LOT-00120", siteId: "gatumba", mineral: "Cassiterite", bags: 36, tags: tags("ITSCI-GT", 47100, 36), tagMismatch: [], declaredKg: 1800, scaleKg: 1797.2, moisturePct: 1.9, declaredGrade: 68.4, assayGrade: 68.4, destination: "HQ warehouse", at: ago(240), by: "Diane Uwamahoro", status: "Cleared", decision: decided(THEO, "QC-0018", ago(236)) },
  ] as LotCheck[],

  escalations: [
    {
      id: "ESC-0012", kind: "Production report", ref: "PRD-0104", subject: "SR-0104 · 61 kg Gold, Ruhango", siteId: "ruhango", raisedBy: THEO, at: ago(28), auditor: "Marie-Claire Uwera", status: "Evidence requested",
      reason: "Output per labour hour is 3× the site average for a 9-person night crew; ticket printed before the shift ended.",
      thread: [
        { by: THEO, role: "Inspector", at: ago(28), text: "Placed on internal hold. Weighbridge ticket WS-0104-RUH is time-stamped 04:10, shift ended 06:00.", file: "Weighbridge_ticket_PRD-0104.jpg" },
        { by: "Marie-Claire Uwera", role: "Auditor", at: ago(6), text: "Please attach the gate log for the night crew and the CCTV still of the scale at 04:10." },
      ],
    },
    {
      id: "ESC-0011", kind: "Mineral lot", ref: "TRF-0012", subject: "LOT-00120 dispatch to Kigali HQ", siteId: "gatumba", raisedBy: THEO, at: ago(9), auditor: "Marie-Claire Uwera", status: "With auditor",
      reason: "HQ weighbridge recorded 1,762 kg; 1,797.2 kg left Gatumba (−1.95%). Seal GT-47118 reported loose on arrival.",
      thread: [{ by: THEO, role: "Inspector", at: ago(9), text: "Both tickets attached. Seal photo from HQ receiving attached.", file: "HQ_receiving_seal_GT-47118.jpg" }],
    },
    {
      id: "ESC-0009", kind: "Mineral lot", ref: "QC-0016", subject: "LOT-00122 Tantalum, Nyabihu", siteId: "nyabihu", raisedBy: THEO, at: ago(190), auditor: "Marie-Claire Uwera", status: "Released", resolvedAt: ago(150),
      reason: "Receiver confirmed 199.1 kg; dispatch ticket showed 200 kg.",
      thread: [
        { by: THEO, role: "Inspector", at: ago(190), text: "Difference −0.45%. Holding until reconciled." },
        { by: "Marie-Claire Uwera", role: "Auditor", at: ago(150), text: "Released: within tolerance, moisture loss in transit confirmed by re-assay." },
      ],
    },
  ] as Escalation[],

  attAnomalies: [
    { id: "ATT-0091", kind: "Unclosed underground shift", workerId: "WRK-0028", worker: "Jean Bosco Hakizimana", siteId: "gatumba", at: ago(5), gate: "Recorded", settlesAt: NOW + 50 * H, status: "Open", detail: "Entered shaft G-01 at 06:02; no exit scan and cap lamp not returned to the lamp room." },
    { id: "ATT-0090", kind: "Day-off QR scan", workerId: "WRK-0025", worker: "Clarisse Ingabire", siteId: "musanze", at: ago(16), gate: "Refused", settlesAt: NOW + 30 * H, status: "Open", detail: "Scanned at the Musanze gate at 06:12 on what would be a 7th consecutive day (1-in-7 fatigue lock). No overtime authorised." },
    { id: "ATT-0089", kind: "Duplicate gate scan", workerId: "WRK-0029", worker: "Claudine Uwase", siteId: "kigali", at: ago(20), gate: "Recorded", settlesAt: NOW + 26 * H, status: "Open", detail: "Badge scanned at the main gate and at the K-04 headframe 3 minutes apart (1.8 km)." },
    { id: "ATT-0088", kind: "Scan at another site", workerId: "WRK-0030", worker: "Innocent Niyonzima", siteId: "musanze", at: ago(26), gate: "Refused", settlesAt: NOW + 20 * H, status: "Open", detail: "Musanze worker's badge presented at the Nyabihu gate. Check-in refused: not on that site's roster." },
    { id: "ATT-0087", kind: "Day-off QR scan", workerId: "WRK-0022", worker: "Eric Ndayisaba", siteId: "ruhango", at: ago(30), gate: "Refused", settlesAt: NOW + 6 * H, status: "Open", detail: "Scan on a public holiday (HQ calendar). Supervisor says the worker was called in for pump repairs." },
    { id: "ATT-0084", kind: "Unclosed underground shift", workerId: "WRK-0038", worker: "Thierry Mugabo", siteId: "nyabihu", at: ago(80), gate: "Recorded", settlesAt: ago(20), status: "Confirmed", note: "Exit logged by hand at 15:40 (reader fault at N-01). Lamp returned.", detail: "Entered N-03 at 06:00; no exit scan." },
  ] as AttAnomaly[],

  inspLog: [
    log("LOG-0102", 28, "Flagged", "Production report", "PRD-0104", "ruhango", THEO, "Internal hold → auditor: output 3× site average; ticket printed before shift end."),
    log("LOG-0101", 46, "Approved", "Production report", "PRD-0106", "kigali", THEO, "Verified 39.8 kg Gold against ticket WS-0106-KIG."),
    log("LOG-0100", 66, "Rejected", "Production report", "PRD-0105", "musanze", THEO, "Ticket shows 63 kg, 10% below the declared 70 kg. Re-weigh and re-submit with a full ticket."),
    log("LOG-0099", 72, "Confirmed", "Attendance", "ATT-0084", "nyabihu", THEO, "Exit logged by hand at 15:40 (reader fault at N-01). Lamp returned."),
    log("LOG-0098", 236, "Cleared", "Mineral lot", "QC-0018", "gatumba", THEO, "LOT-00120 cleared for HQ warehouse: 36 seals matched, 68.4% Sn."),
    log("LOG-0097", 300, "Verified", "Worker onboarding", "WRK-ON-026", "ruhango", THEO, "Loader; ID, signed contract and medical verified. Sent to the company to sign the hire."),
    log("LOG-0096", 410, "Approved", "Production report", "PRD-0101", "kamonyi", JOSI, "Verified 52 kg Gold."),
  ] as LogEntry[],
};

/** The miner-side shift reports behind the seeded production items, so both portals show the same reports. */
export const inspectorShiftReports = inspectorSeed.submissions
  .filter((x): x is ProductionSub => x.kind === "production")
  .map((x) => ({ id: x.reportId, siteId: x.siteId, date: new Date(x.at).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }), shift: x.shift, crew: x.crew, outputKg: x.declaredKg, hours: x.hours, notes: x.notes, by: x.by }));
