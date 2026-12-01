// Government regulator inspector (RMB): sample data. The inspector is enrolled by
// the inspectorate in InspectionRegistry, deployed to districts, and independent of
// every operator it inspects. It reads operational records and writes only
// regulatory outcomes: inspection reports, directives, suspensions, quarantines and
// reactivation clearances. Times are relative to when the demo loads.

import { simHash } from "./chain";

/** Same sidebar, different button permissions: field inspectors recommend, senior regulators give the final approval. */
export type RmbRank = "Field Inspector" | "Senior Regulator";
export type RmbInspector = { id: string; name: string; title: string; badge: string; body: "RMB" | "ITSCI"; districts: string[]; wallet: string; rank: RmbRank };

/** Report lifecycle after the field inspector submits: severe findings go to senior review first. */
export type ReportStage = "Submitted" | "Under senior review" | "Published";
export type InspectionReport = { stage: ReportStage; severe: boolean; submittedBy: string; submittedAt: number; reviewer?: string; publishedAt?: number; note?: string };

/** A field inspector's recommendation that needs the senior regulator's final approval. */
export type RecommendationKind = "Provisional suspension" | "Quarantine" | "Lift suspension" | "Reactivation";
export type Recommendation = {
  id: string;
  kind: RecommendationKind;
  siteId: string;
  /** What it concerns: the lot, directive or reactivation request. */
  ref: string;
  summary: string;
  by: string;
  at: number;
  inspectionId?: string;
  status: "Pending" | "Approved" | "Rejected";
  decision?: { by: string; at: number; note: string };
  /** Arguments replayed when the senior regulator approves. */
  payload: Record<string, unknown>;
};

/** Approved Mine Development Plan and REMA environmental certificate per site. */
export type Permit = { siteId: string; mdp: { number: string; approved: string; expires: string }; eia: { number: string; expires: string } };

export type ReactivationStatus = "Pending" | "Approved" | "Rejected";
export type Reactivation = {
  id: string;
  siteId: string;
  at: number;
  by: string;
  reason: string;
  docs: { kind: "EIA certificate" | "RMB letter" | "Mine plan" | "Remediation evidence"; number: string; issued: string; expires?: string; file: string }[];
  /** Physical re-inspection: MineSiteRegistry.inspectSafety on the dormant site. */
  safety?: { at: number; by: string; passed: boolean; note: string };
  status: ReactivationStatus;
  decision?: { by: string; at: number; reason?: string; txHash: string };
};

export type ChecklistAnswer = "pass" | "fail" | "na";
export type InspectionType = "Routine quarterly" | "Spot check" | "Re-inspection" | "Incident follow-up";
export type FieldStatus = "Scheduled" | "In progress" | "Completed";
export type FieldInspection = {
  id: string;
  siteId: string;
  type: InspectionType;
  /** Epoch ms of the planned visit. */
  due: number;
  inspector: string;
  status: FieldStatus;
  /** Unannounced visits are not shown to the operator before they happen. */
  announced: boolean;
  answers: Record<string, ChecklistAnswer>;
  readings: { gasPpm?: number; o2Pct?: number; dischargePh?: number };
  notes: string;
  completedAt?: number;
  reportHash?: string;
  offline?: boolean;
  /** Set when the field inspector submits; seed reports without it count as published. */
  report?: InspectionReport;
};

export type DirectiveKind = "Compliance directive" | "Fine" | "Provisional suspension";
export type DirectiveStatus = "Open" | "Remediation submitted" | "Verified" | "Fix rejected";
export type Directive = {
  id: string;
  siteId: string;
  kind: DirectiveKind;
  finding: string;
  required: string;
  inspectionId?: string;
  issuedAt: number;
  dueAt: number;
  amountRwf?: number;
  by: string;
  status: DirectiveStatus;
  evidence: { at: number; by: string; text: string; file?: string }[];
  /** Suspensions only: the physical re-inspection made after the order (MineSiteRegistry.inspectSafety). */
  safety?: { at: number; by: string; passed: boolean; note: string };
  decision?: { by: string; at: number; note: string; txHash: string };
  txHash: string;
};

export type QuarantineReason = "Untagged ore" | "Origin fraud / mixing" | "Licence / cap violation";
export type Quarantine = { id: string; lotId: string; siteId: string; reason: QuarantineReason; detail: string; at: number; by: string; status: "Frozen" | "Lifted"; liftedAt?: number; note?: string; txHash: string };

export type TagBatch = { id: string; siteId: string; mineral: string; from: number; count: number; used: number; issuedAt: number; agent: string; prefix: string };

export type TechRole = "Mining Engineer" | "Geologist" | "HSE Officer" | "Licensed Blaster";
export type SiteWorkforce = {
  siteId: string;
  tech: { role: TechRole; name?: string; cert?: string; certExpires?: string }[];
  rssbPct: number;
  insurancePct: number;
  minorsFound: number;
  ageChecked: number;
  underground: number;
  surface: number;
};

export type IncidentReview = { incidentId: string; rootCause?: string; medical?: string; signedOff?: { by: string; at: number } };

/** Records the company anchored on-chain. `payload` is what their database shows today. */
export type Anchor = { id: string; kind: "Production total" | "Tag transfer" | "Safety log"; ref: string; siteId: string; payload: string; anchoredHash: string; at: number };

export type RmbAction = "Inspection filed" | "Report published" | "Recommendation" | "Recommendation rejected" | "Directive" | "Fine" | "Suspension" | "Suspension lifted" | "Fix rejected" | "Quarantine" | "Quarantine lifted" | "Reactivation approved" | "Reactivation rejected" | "Incident closed" | "Ledger verified" | "Site validated";
export type RmbLog = { id: string; at: number; action: RmbAction; ref: string; siteId: string; by: string; note: string; txHash: string };

/* --------------------------------------------------------------- constants */

export const RMB_AUDIENCE = "regulator";
export const REQUIRED_TECH: TechRole[] = ["Mining Engineer", "Geologist", "HSE Officer", "Licensed Blaster"];
export const ROYALTY_RATE: Record<string, number> = { Gold: 0.06, Coltan: 0.04, Tantalum: 0.04, Cassiterite: 0.04, Tin: 0.04, Wolframite: 0.04 };
/** Reference price per kg (USD) used for royalty estimates in the demo. */
export const REF_PRICE: Record<string, number> = { Gold: 62000, Coltan: 45, Tantalum: 160, Cassiterite: 18, Tin: 26, Wolframite: 14 };

export const CHECKLIST: { section: "Underground & pit safety" | "Environmental compliance"; items: { id: string; label: string }[] }[] = [
  {
    section: "Underground & pit safety",
    items: [
      { id: "timber", label: "Tunnel timbering and roof supports in place" },
      { id: "vent", label: "Ventilation working; airflow at the face" },
      { id: "gas", label: "Gas and oxygen levels within limits" },
      { id: "magazine", label: "Explosives magazine locked, logged, licensed blaster present" },
      { id: "ppe", label: "PPE worn (helmet, lamp, boots, self-rescuer)" },
      { id: "egress", label: "Second means of escape and emergency plan" },
    ],
  },
  {
    section: "Environmental compliance",
    items: [
      { id: "tailings", label: "Tailings stored and contained" },
      { id: "ponds", label: "Sedimentation ponds maintained" },
      { id: "discharge", label: "Water discharge clear and within pH limits" },
      { id: "rehab", label: "Land rehabilitation on schedule" },
    ],
  },
];

const H = 3_600_000;
const NOW = Date.now();
const ago = (h: number) => NOW - h * H;
const ahead = (h: number) => NOW + h * H;
const DAY = (d: number) => new Date(NOW + d * 24 * H).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
const tx = (ref: string, at: number) => simHash(`rmb|${ref}|${at}`);

const GILBERT = "Eng. Gilbert Nsabimana";
const YVONNE = "Yvonne Mukamurenzi";

const passAll = (fail: string[] = []) => Object.fromEntries(CHECKLIST.flatMap((s) => s.items).map((i) => [i.id, fail.includes(i.id) ? "fail" : "pass"])) as Record<string, ChecklistAnswer>;

/** Anchored with the payload of the time; a later edit makes the payload differ. */
const anchor = (id: string, kind: Anchor["kind"], ref: string, siteId: string, payload: string, h: number, editedTo?: string): Anchor => ({ id, kind, ref, siteId, payload: editedTo ?? payload, anchoredHash: simHash(payload), at: ago(h) });

export const regulatorSeed = {
  rmbInspectors: [
    { id: "RMB-INS-014", name: GILBERT, title: "Mine Inspector (Mining Engineer)", badge: "RMB/MI/014", body: "RMB", districts: ["Nyabihu", "Musanze", "Rubavu", "Ngororero", "Rusizi", "Nyamasheke"], wallet: "0x4C2e…77aB", rank: "Field Inspector" },
    { id: "RMB-INS-021", name: YVONNE, title: "Environmental Inspector", badge: "RMB/EI/021", body: "RMB", districts: ["Gasabo", "Ruhango", "Kamonyi", "Rulindo"], wallet: "0x9f01…D3c4", rank: "Field Inspector" },
    { id: "RMB-DIR-003", name: "Dr. Claudine Uwamahoro", title: "Director of Mining Inspection", badge: "RMB/DIR/003", body: "RMB", districts: ["Gasabo", "Ruhango", "Nyabihu", "Musanze", "Rubavu", "Ngororero", "Rusizi", "Kamonyi", "Rulindo", "Nyamasheke"], wallet: "0x71bD…0e5A", rank: "Senior Regulator" },
  ] as RmbInspector[],
  rmbSessionId: "RMB-INS-014",
  rmbRecommendations: [] as Recommendation[],

  permits: [
    { siteId: "kigali", mdp: { number: "MDP-2025-081", approved: "Mar 14, 2025", expires: "Mar 14, 2027" }, eia: { number: "EIA-2024-112", expires: DAY(500) } },
    { siteId: "ruhango", mdp: { number: "MDP-2025-082", approved: "Jan 30, 2025", expires: "Jan 30, 2027" }, eia: { number: "EIA-2024-098", expires: DAY(410) } },
    { siteId: "nyabihu", mdp: { number: "MDP-2025-083", approved: "Nov 02, 2024", expires: "Nov 02, 2026" }, eia: { number: "EIA-2023-071", expires: DAY(40) } },
    { siteId: "musanze", mdp: { number: "MDP-2023-087", approved: "Sep 05, 2023", expires: "Sep 05, 2025" }, eia: { number: "EIA-2023-064", expires: DAY(120) } },
    { siteId: "rubavu", mdp: { number: "MDP-RBV-2026-v2", approved: "—", expires: "—" }, eia: { number: "EIA-2026-0141", expires: DAY(1420) } },
    { siteId: "gatumba", mdp: { number: "MDP-2025-090", approved: "Jun 21, 2025", expires: "Jun 21, 2027" }, eia: { number: "EIA-2024-033", expires: DAY(700) } },
    { siteId: "kamonyi", mdp: { number: "MDP-2025-091", approved: "Feb 11, 2025", expires: "Feb 11, 2027" }, eia: { number: "EIA-2024-140", expires: DAY(380) } },
    { siteId: "rulindo", mdp: { number: "MDP-2025-093", approved: "Aug 09, 2025", expires: "Aug 09, 2027" }, eia: { number: "EIA-2025-015", expires: DAY(820) } },
    { siteId: "rusizi", mdp: { number: "MDP-2025-095", approved: "Oct 30, 2025", expires: "Oct 30, 2027" }, eia: { number: "EIA-2025-022", expires: DAY(900) } },
    { siteId: "nyamasheke", mdp: { number: "MDP-2021-058", approved: "Jul 01, 2021", expires: "Jul 01, 2026" }, eia: { number: "EIA-2021-0077", expires: DAY(-75) } },
  ] as Permit[],

  reactivations: [
    {
      id: "REA-0007", siteId: "rubavu", at: ago(60), by: "Jean Uwimana (owner)", status: "Pending",
      reason: "Shaft C-01 rehabilitated after the 2025 closure; requesting reactivation for coltan.",
      safety: { at: ago(20), by: GILBERT, passed: true, note: "Timbering replaced on C-01 levels 1–2; ventilation fan installed; magazine re-licensed." },
      docs: [
        { kind: "EIA certificate", number: "EIA-2026-0141", issued: DAY(-40), expires: DAY(1420), file: "EIA_Rubavu_2026.pdf" },
        { kind: "Mine plan", number: "MDP-RBV-2026-v2", issued: DAY(-21), file: "Mine_plan_Rubavu_v2.pdf" },
        { kind: "Remediation evidence", number: "REM-RBV-03", issued: DAY(-12), file: "C-01_timbering_photos.zip" },
      ],
    },
    {
      id: "REA-0006", siteId: "nyamasheke", at: ago(100), by: "Jean Uwimana (owner)", status: "Pending",
      reason: "Wolframite operations to resume under the renewed licence.",
      docs: [
        { kind: "EIA certificate", number: "EIA-2021-0077", issued: DAY(-1900), expires: DAY(-75), file: "EIA_Nyamasheke_2021.pdf" },
        { kind: "RMB letter", number: "RMB/MIN/2026/3122", issued: DAY(-30), file: "RMB_letter_Nyamasheke.pdf" },
      ],
    },
  ] as Reactivation[],

  fieldInspections: [
    { id: "FI-2026-0141", siteId: "nyabihu", type: "Incident follow-up", due: ahead(20), inspector: GILBERT, status: "Scheduled", announced: false, answers: {}, readings: {}, notes: "" },
    { id: "FI-2026-0140", siteId: "musanze", type: "Routine quarterly", due: ahead(52), inspector: GILBERT, status: "Scheduled", announced: true, answers: {}, readings: {}, notes: "" },
    { id: "FI-2026-0139", siteId: "rubavu", type: "Re-inspection", due: ago(20), inspector: GILBERT, status: "Completed", announced: true, answers: passAll(["rehab"]), readings: { gasPpm: 4, o2Pct: 20.6, dischargePh: 7.1 }, notes: "Rehabilitation of the old pit is partial but agreed in the plan.", completedAt: ago(20), reportHash: tx("FI-2026-0139", ago(20)) },
    { id: "FI-2026-0137", siteId: "gatumba", type: "Spot check", due: ago(6), inspector: GILBERT, status: "In progress", announced: false, answers: { timber: "pass", vent: "pass", gas: "fail", magazine: "pass" }, readings: { gasPpm: 38, o2Pct: 19.1 }, notes: "CO at 38 ppm on level 3 near the new vein." },
    { id: "FI-2026-0133", siteId: "musanze", type: "Routine quarterly", due: ago(400), inspector: GILBERT, status: "Completed", announced: true, answers: passAll(["ponds", "discharge"]), readings: { gasPpm: 6, o2Pct: 20.8, dischargePh: 5.2 }, notes: "Sedimentation pond overflowing into the stream after rain; discharge pH 5.2.", completedAt: ago(400), reportHash: tx("FI-2026-0133", ago(400)) },
    { id: "FI-2026-0129", siteId: "rusizi", type: "Routine quarterly", due: ago(30), inspector: GILBERT, status: "Scheduled", announced: true, answers: {}, readings: {}, notes: "" },
    { id: "FI-2026-0138", siteId: "kamonyi", type: "Routine quarterly", due: ahead(70), inspector: YVONNE, status: "Scheduled", announced: true, answers: {}, readings: {}, notes: "" },
  ] as FieldInspection[],

  directives: [
    {
      id: "DIR-2026-031", siteId: "musanze", kind: "Compliance directive", finding: "Sedimentation pond overflowing into the Mpenge stream; discharge pH 5.2.", required: "Desilt and enlarge pond 2, add lime dosing, and show three days of discharge pH ≥ 6.5.",
      inspectionId: "FI-2026-0133", issuedAt: ago(400), dueAt: ago(-80), by: GILBERT, status: "Remediation submitted", txHash: tx("DIR-2026-031", ago(400)),
      evidence: [{ at: ago(30), by: "Eric Nshimiyimana (site manager)", text: "Pond 2 desilted and enlarged; lime doser installed. pH log attached: 6.8, 6.9, 7.0.", file: "Musanze_pond2_remediation.pdf" }],
    },
    {
      id: "DIR-2026-030", siteId: "musanze", kind: "Fine", finding: "Water discharge below pH limits (repeat finding).", required: "Pay the fine within 30 days.", amountRwf: 1_500_000,
      inspectionId: "FI-2026-0133", issuedAt: ago(400), dueAt: ago(-320), by: GILBERT, status: "Open", txHash: tx("DIR-2026-030", ago(400)), evidence: [],
    },
    {
      id: "DIR-2026-027", siteId: "nyamasheke", kind: "Provisional suspension", finding: "EIA certificate EIA-2021-0077 expired; operations continued.", required: "Renew the EIA with REMA and file a new mine development plan before reactivation.",
      issuedAt: ago(900), dueAt: ago(200), by: GILBERT, status: "Open", txHash: tx("DIR-2026-027", ago(900)), evidence: [],
    },
  ] as Directive[],

  quarantines: [
    { id: "QRN-0004", lotId: "LOT-00126", siteId: "musanze", reason: "Origin fraud / mixing", detail: "Tag ITSCI-MS-31744 belongs to a batch issued to an artisanal pit outside the concession; assay grade 4.4 points below declared.", at: ago(10), by: GILBERT, status: "Frozen", txHash: tx("QRN-0004", ago(10)) },
    { id: "QRN-0002", lotId: "LOT-00116", siteId: "rulindo", reason: "Licence / cap violation", detail: "Lot registered while shaft RT-01 was under maintenance order.", at: ago(1900), by: YVONNE, status: "Lifted", liftedAt: ago(1700), note: "Production records reconciled; order had been lifted the day before.", txHash: tx("QRN-0002", ago(1900)) },
  ] as Quarantine[],

  tagBatches: [
    { id: "TB-GT-48", siteId: "gatumba", mineral: "Cassiterite", prefix: "ITSCI-GT", from: 48200, count: 50, used: 38, issuedAt: ago(200), agent: "ITSCI field agent · Ngororero" },
    { id: "TB-GT-47", siteId: "gatumba", mineral: "Cassiterite", prefix: "ITSCI-GT", from: 47100, count: 40, used: 40, issuedAt: ago(700), agent: "ITSCI field agent · Ngororero" },
    { id: "TB-MS-31", siteId: "musanze", mineral: "Coltan", prefix: "ITSCI-MS", from: 31740, count: 4, used: 4, issuedAt: ago(300), agent: "ITSCI field agent · Musanze" },
    { id: "TB-RH-22", siteId: "ruhango", mineral: "Coltan", prefix: "ITSCI-RH", from: 22000, count: 30, used: 25, issuedAt: ago(500), agent: "ITSCI field agent · Ruhango" },
    { id: "TB-NB-19", siteId: "nyabihu", mineral: "Tantalum", prefix: "ITSCI-NB", from: 19300, count: 20, used: 4, issuedAt: ago(800), agent: "ITSCI field agent · Nyabihu" },
  ] as TagBatch[],

  siteWorkforce: [
    { siteId: "kigali", tech: [{ role: "Mining Engineer", name: "Eng. Paul Rutayisire", cert: "IER-0412", certExpires: DAY(300) }, { role: "Geologist", name: "Dr. Annet Kayitesi", cert: "GSR-118", certExpires: DAY(500) }, { role: "HSE Officer", name: "Emmanuel Twizerimana", cert: "NEBOSH-IGC-1180", certExpires: DAY(540) }, { role: "Licensed Blaster", name: "Damascène Ntawukuriryayo", cert: "RMB-BL-1904", certExpires: DAY(200) }], rssbPct: 100, insurancePct: 98, minorsFound: 0, ageChecked: 64, underground: 18, surface: 22 },
    { siteId: "ruhango", tech: [{ role: "Mining Engineer", name: "Eng. Alexis Mugenzi", cert: "IER-0533", certExpires: DAY(150) }, { role: "Geologist" }, { role: "HSE Officer", name: "Chantal Uwera", cert: "HSE-RSB-221", certExpires: DAY(90) }, { role: "Licensed Blaster", name: "Félicien Hategeka", cert: "RMB-BL-2010", certExpires: DAY(400) }], rssbPct: 94, insurancePct: 88, minorsFound: 0, ageChecked: 51, underground: 12, surface: 19 },
    { siteId: "nyabihu", tech: [{ role: "Mining Engineer", name: "Sandrine Uwase", cert: "IER-0877", certExpires: DAY(-12) }, { role: "Geologist", name: "Jean-Pierre Habimana", cert: "GSR-201", certExpires: DAY(600) }, { role: "HSE Officer", name: "Grace Mukeshimana", cert: "HSE-RSB-305", certExpires: DAY(220) }, { role: "Licensed Blaster", name: "Obed Nzabonimpa", cert: "RMB-BL-1777", certExpires: DAY(30) }], rssbPct: 97, insurancePct: 95, minorsFound: 0, ageChecked: 47, underground: 14, surface: 16 },
    { siteId: "musanze", tech: [{ role: "Mining Engineer", name: "Eng. Fidèle Ndayambaje", cert: "IER-0699", certExpires: DAY(420) }, { role: "Geologist", name: "Aimée Mukarugwiza", cert: "GSR-176", certExpires: DAY(350) }, { role: "HSE Officer" }, { role: "Licensed Blaster", name: "Théogène Bizimungu", cert: "RMB-BL-2133", certExpires: DAY(260) }], rssbPct: 81, insurancePct: 76, minorsFound: 1, ageChecked: 58, underground: 16, surface: 21 },
    { siteId: "gatumba", tech: [{ role: "Mining Engineer", name: "Eng. Marc Habineza", cert: "IER-0301", certExpires: DAY(700) }, { role: "Geologist", name: "Dr. Esther Nyirahabimana", cert: "GSR-090", certExpires: DAY(800) }, { role: "HSE Officer", name: "Emmanuel Twagirayezu", cert: "HSE-RSB-140", certExpires: DAY(310) }, { role: "Licensed Blaster", name: "Fabrice Nkundimana", cert: "RMB-BL-2291", certExpires: DAY(410) }], rssbPct: 100, insurancePct: 100, minorsFound: 0, ageChecked: 72, underground: 22, surface: 26 },
    { siteId: "rubavu", tech: [{ role: "Mining Engineer", name: "Eng. Alexis Mugenzi", cert: "IER-0533", certExpires: DAY(150) }, { role: "Geologist" }, { role: "HSE Officer" }, { role: "Licensed Blaster" }], rssbPct: 100, insurancePct: 100, minorsFound: 0, ageChecked: 4, underground: 0, surface: 4 },
    { siteId: "rusizi", tech: [{ role: "Mining Engineer", name: "Eng. Benoît Iyakaremye", cert: "IER-0950", certExpires: DAY(900) }, { role: "Geologist", name: "Liliane Mutesi", cert: "GSR-260", certExpires: DAY(700) }, { role: "HSE Officer", name: "Joseph Munyaneza", cert: "HSE-RSB-402", certExpires: DAY(600) }, { role: "Licensed Blaster", name: "Elias Twahirwa", cert: "RMB-BL-2390", certExpires: DAY(500) }], rssbPct: 99, insurancePct: 97, minorsFound: 0, ageChecked: 20, underground: 6, surface: 9 },
    { siteId: "nyamasheke", tech: [{ role: "Mining Engineer" }, { role: "Geologist" }, { role: "HSE Officer" }, { role: "Licensed Blaster" }], rssbPct: 0, insurancePct: 0, minorsFound: 0, ageChecked: 0, underground: 0, surface: 0 },
  ] as SiteWorkforce[],

  incidentReviews: [
    { incidentId: "INC-0011", rootCause: "Main fan bearing failure; detector had drifted 0.4% low.", medical: "No injuries.", signedOff: { by: "Théoneste Habiyaremye", at: ago(1500) } },
    { incidentId: "INC-0012", medical: "Miner treated at Shyira hospital; RSSB occupational injury claim OCC-25-4410 filed." },
  ] as IncidentReview[],

  anchors: [
    anchor("ANC-0301", "Production total", "Gatumba · Cassiterite · Aug", "gatumba", "site=gatumba;mineral=Cassiterite;month=2025-08;verifiedKg=340", 2200),
    anchor("ANC-0302", "Production total", "Musanze · Coltan · Jul", "musanze", "site=musanze;mineral=Coltan;month=2025-07;verifiedKg=210", 2900, "site=musanze;mineral=Coltan;month=2025-07;verifiedKg=270"),
    anchor("ANC-0303", "Tag transfer", "ITSCI-GT-47100…47135 → Kigali HQ", "gatumba", "tags=ITSCI-GT-47100..47135;lot=LOT-00120;to=Kigali HQ;kg=1797.2", 230),
    anchor("ANC-0304", "Safety log", "Gatumba G-01 gas log · Aug 19", "gatumba", "site=gatumba;shaft=G-01;date=2025-08-19;o2Min=17.9;evacuated=3h", 2300),
    anchor("ANC-0305", "Safety log", "Nyabihu N-03 roof bolting · Aug 26", "nyabihu", "site=nyabihu;shaft=N-03;date=2025-08-26;bolts=24;inspected=Grace Mukeshimana", 2100),
    anchor("ANC-0306", "Tag transfer", "ITSCI-MS-31740…31745 → Musanze store", "musanze", "tags=ITSCI-MS-31740..31743;lot=LOT-00126;to=Musanze store;kg=251.2", 40, "tags=ITSCI-MS-31740..31745;lot=LOT-00126;to=Musanze store;kg=251.2"),
  ] as Anchor[],

  rmbLog: [
    { id: "RLG-0040", at: ago(10), action: "Quarantine", ref: "QRN-0004", siteId: "musanze", by: GILBERT, note: "LOT-00126 frozen: origin fraud / mixing.", txHash: tx("QRN-0004", ago(10)) },
    { id: "RLG-0039", at: ago(20), action: "Inspection filed", ref: "FI-2026-0139", siteId: "rubavu", by: GILBERT, note: "Re-inspection of C-01 passed (safety inspection recorded on the dormant site).", txHash: tx("FI-2026-0139", ago(20)) },
    { id: "RLG-0036", at: ago(400), action: "Directive", ref: "DIR-2026-031", siteId: "musanze", by: GILBERT, note: "Sedimentation pond overflow; remediate within 20 days.", txHash: tx("DIR-2026-031", ago(400)) },
    { id: "RLG-0035", at: ago(400), action: "Fine", ref: "DIR-2026-030", siteId: "musanze", by: GILBERT, note: "RWF 1,500,000 for repeat discharge breach.", txHash: tx("DIR-2026-030", ago(400)) },
    { id: "RLG-0031", at: ago(900), action: "Suspension", ref: "DIR-2026-027", siteId: "nyamasheke", by: GILBERT, note: "Provisional suspension: expired EIA.", txHash: tx("DIR-2026-027", ago(900)) },
  ] as RmbLog[],

  /** Royalties the operator declared and paid, per site and mineral (USD). */
  royaltiesPaid: [
    { siteId: "kigali", mineral: "Gold", paidUsd: 1_850_000 },
    { siteId: "ruhango", mineral: "Gold", paidUsd: 2_440_000 },
    { siteId: "kamonyi", mineral: "Gold", paidUsd: 2_437_000 },
    { siteId: "gatumba", mineral: "Cassiterite", paidUsd: 716 },
    { siteId: "gatumba", mineral: "Wolframite", paidUsd: 255 },
    { siteId: "musanze", mineral: "Coltan", paidUsd: 790 },
    { siteId: "nyabihu", mineral: "Coltan", paidUsd: 1224 },
    { siteId: "nyabihu", mineral: "Tantalum", paidUsd: 2752 },
    { siteId: "rulindo", mineral: "Cassiterite", paidUsd: 684 },
  ],
};
