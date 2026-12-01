// Internal company inspector: checks, extraction-cap maths and decisions.
//
// How each decision maps to the protocol:
// - Production: Approve = SiteOperations.inspectReport(truthful=true, verified weights) → the weights count toward
//   MineSiteRegistry's extraction ceiling. Reject = inspectReport(false), returned to the site. Flag = an internal
//   hold for the company auditor; the report stays Submitted on-chain until the auditor releases or upholds it.
// - Workers: the inspector verifies the file; the company still signs the hire (SiteOperations.decideHire is
//   company-only because it commits salary budget), so verification files an owner approval.
// - Lots: Clear anchors an Inspected passport event. Internal_Quality_Hold is a company hold for the auditor, not a
//   passport flag: LotPassport flags freeze the lot until a REGULATOR resolves them (that is RMB's quarantine).
// - Attendance: refused gate scans never reach WorkforceManager; anything left open must be settled before
//   PayrollEngine.settlePay (callable by anyone once the grace period passes).
// Every decision is signed and its hash anchored (simulated): pending first, confirmed after.

import { licenceState, makeEvent, makeNotice } from "./domain";
import { fmtKg, fmtNum, today, type AppData, type Notice } from "./data";
import {
  GRADE_TOLERANCE,
  INSP_AUDIENCE,
  INTERNAL_AUDITOR,
  MOISTURE_MAX,
  REGULATED,
  SLA_HOURS,
  WEIGHT_MAX,
  WEIGHT_WARN,
  sign,
  tags,
  type AttAnomaly,
  type Decision,
  type Escalation,
  type EscalationKind,
  type LogAction,
  type LogEntry,
  type LotCheck,
  type ProductionSub,
  type SubKind,
  type Submission,
  type WorkerSub,
} from "./inspectorData";
import { RMB_AUDIENCE } from "./regulatorData";
import { simHash } from "./chain";
import { getState, nextId, update } from "./store";

export * from "./inspectorData";

/* ---------------------------------------------------------------- helpers */

export const SUB_LABEL: Record<SubKind, string> = { production: "Production report", worker: "Worker onboarding" };

export function inspectorMe(s: AppData) {
  return s.inspectors.find((i) => i.id === s.inspectorSessionId) ?? s.inspectors[0];
}

/** Hours left before the item is late (negative when overdue). */
export const slaLeft = (at: number, kind: SubKind | "lot") => SLA_HOURS[kind] - (Date.now() - at) / 3_600_000;
export const isUrgent = (at: number, kind: SubKind | "lot") => slaLeft(at, kind) < SLA_HOURS[kind] * 0.25;
export const hoursUntil = (at: number) => (at - Date.now()) / 3_600_000;
export const isPast = (date: string) => Date.parse(date) < Date.now();

export function fmtAgo(at: number) {
  const m = Math.max(0, Math.round((Date.now() - at) / 60_000));
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} h ago`;
  return `${Math.round(h / 24)} days ago`;
}

export function fmtStamp(at: number) {
  const d = new Date(at);
  return `${d.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })} · ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
}

export function fmtSla(at: number, kind: SubKind | "lot") {
  const h = slaLeft(at, kind);
  if (h < 0) return `${Math.ceil(-h)} h overdue`;
  if (h < 1) return "due within 1 h";
  return `${Math.floor(h)} h left`;
}

export const shortHash = (h: string) => `${h.slice(0, 10)}…${h.slice(-6)}`;

/** Relative weight difference, signed (scale vs declared). */
export const variance = (declared: number, scale: number) => (declared ? (scale - declared) / declared : 0);

/* ------------------------------------------------------------ extraction caps */

export type CapUse = { siteId: string; mineral: string; ceiling: number; official: number; pending: number; remaining: number; pct: number; pendingPct: number };

export function capUse(s: AppData, siteId: string, mineral: string): CapUse | null {
  const cap = s.caps.find((c) => c.siteId === siteId && c.mineral === mineral);
  if (!cap) return null;
  const official = s.records.filter((r) => r.siteId === siteId && r.mineral === mineral && r.status === "Approved").reduce((n, r) => n + r.quantityKg, 0);
  const pending =
    s.submissions.filter((x): x is ProductionSub => x.kind === "production" && (x.status === "Pending" || x.status === "Flagged") && x.siteId === siteId && x.mineral === mineral).reduce((n, x) => n + x.declaredKg, 0) +
    s.records.filter((r) => r.siteId === siteId && r.mineral === mineral && r.status === "Pending").reduce((n, r) => n + r.quantityKg, 0);
  const remaining = Math.max(0, cap.ceilingKg - official);
  return { siteId, mineral, ceiling: cap.ceilingKg, official, pending, remaining, pct: (official / cap.ceilingKg) * 100, pendingPct: (pending / cap.ceilingKg) * 100 };
}

export const capTone = (pct: number) => (pct >= 100 ? "danger" : pct >= 80 ? "pending" : "success") as "danger" | "pending" | "success";

/* ------------------------------------------------------------ auto-validation */

export type CheckState = "ok" | "warn" | "fail";
export type Check = { label: string; state: CheckState; note: string };
const ck = (label: string, state: CheckState, note: string): Check => ({ label, state, note });

function weightCheck(declared: number, scale: number, what = "Weighbridge vs declared") {
  const v = variance(declared, scale);
  const pct = `${v >= 0 ? "+" : ""}${(v * 100).toFixed(2)}%`;
  const state: CheckState = Math.abs(v) > WEIGHT_MAX ? "fail" : Math.abs(v) > WEIGHT_WARN ? "warn" : "ok";
  return ck(what, state, `${fmtNum(scale, 1)} kg weighed, ${fmtNum(declared, 1)} kg declared (${pct}). ±${WEIGHT_WARN * 100}% passes, above ±${WEIGHT_MAX * 100}% is refused on-chain.`);
}

function siteCheck(s: AppData, siteId: string) {
  const site = s.sites.find((x) => x.id === siteId);
  if (!site) return ck("Site active & licensed", "fail", "Site not found.");
  const lic = licenceState(site.licenceExpiry);
  if (site.status !== "Active") return ck("Site active & licensed", "fail", `${site.name} is inactive; the contract refuses output from it.`);
  return ck("Site active & licensed", lic === "Expired" ? "fail" : lic === "Expiring" ? "warn" : "ok", `${site.licence} ${lic === "Expired" ? "expired" : "valid until"} ${site.licenceExpiry}.`);
}

const dateState = (date: string, warnDays = 30): CheckState => {
  const days = (Date.parse(date) - Date.now()) / 86_400_000;
  return days < 0 ? "fail" : days < warnDays ? "warn" : "ok";
};

/** kg per labour hour, compared with the site's other reports for the same mineral. */
function productivityCheck(s: AppData, x: ProductionSub) {
  const rate = (y: ProductionSub) => y.declaredKg / Math.max(1, y.crew * y.hours);
  const peers = s.submissions.filter((y): y is ProductionSub => y.kind === "production" && y.id !== x.id && y.siteId === x.siteId && y.mineral === x.mineral && y.status !== "Flagged");
  if (!peers.length) return ck("Productivity plausible", "ok", `${rate(x).toFixed(2)} kg per labour hour (no history to compare).`);
  const avg = peers.reduce((n, y) => n + rate(y), 0) / peers.length;
  const ratio = rate(x) / avg;
  return ck("Productivity plausible", ratio > 2 ? "warn" : "ok", `${rate(x).toFixed(2)} kg per labour hour, ${ratio.toFixed(1)}× this site's average.`);
}

export function productionChecks(s: AppData, x: ProductionSub, verifiedKg = x.scaleKg): Check[] {
  const cap = capUse(s, x.siteId, x.mineral);
  const shaft = s.shafts.find((h) => h.id === x.shaftId);
  return [
    ck("Weighbridge ticket attached", "ok", `${x.slipNo} · ${x.file}`),
    weightCheck(x.declaredKg, x.scaleKg),
    ck("Moisture", x.moisturePct > MOISTURE_MAX ? "warn" : "ok", `${x.moisturePct}% measured (max ${MOISTURE_MAX}%). Wet ore overstates the dry weight.`),
    productivityCheck(s, x),
    cap
      ? ck("Within extraction cap", verifiedKg > cap.remaining ? "fail" : cap.official + verifiedKg > cap.ceiling * 0.8 ? "warn" : "ok", `${fmtKg(cap.remaining)} of ${fmtKg(cap.ceiling)} left for ${x.mineral}; this adds ${fmtNum(verifiedKg, 1)} kg.`)
      : ck("Within extraction cap", "warn", `No ceiling is set for ${x.mineral} at this site.`),
    siteCheck(s, x.siteId),
    shaft ? ck("Shaft operational", shaft.status === "Operational" ? "ok" : "warn", `${shaft.name} is ${shaft.status.toLowerCase()}.`) : ck("Shaft operational", "warn", "No shaft recorded."),
  ];
}

export function workerChecks(s: AppData, x: WorkerSub): Check[] {
  const regulated = REGULATED.includes(x.role);
  return [
    ck("National ID", x.nationalId.replace(/\D/g, "").length === 16 ? "ok" : "fail", `${x.nationalId} (16 digits, NIDA format)`),
    ck("Signed contract", x.contractSigned ? "ok" : "fail", x.contractSigned ? `Signed by both sides · starts ${x.contractStart} · RWF ${fmtNum(x.dailyRate)} a day` : "Contract uploaded without the worker's signature."),
    regulated
      ? x.cert
        ? ck("Mandatory licence", dateState(x.cert.expires, 60), `${x.cert.number} from ${x.cert.issuer}, ${dateState(x.cert.expires) === "fail" ? "expired" : "valid until"} ${x.cert.expires}.`)
        : ck("Mandatory licence", "fail", `${x.role} is a regulated role and needs a licence.`)
      : ck("Mandatory licence", "ok", `${x.role} is not a regulated role.`),
    ck("Medical fitness", dateState(x.medicalExpires), `${dateState(x.medicalExpires) === "fail" ? "Expired" : "Valid until"} ${x.medicalExpires}.`),
    siteCheck(s, x.siteId),
  ];
}

export function lotChecksFor(s: AppData, x: LotCheck): Check[] {
  const lot = s.lots.find((l) => l.id === x.lotId);
  return [
    ck("Bag seals & tags", x.tagMismatch.length ? "fail" : x.tags.length !== x.bags ? "warn" : "ok", x.tagMismatch.length ? `${x.tagMismatch.join(", ")} not found in the ${x.lotId} register.` : `${x.tags.length} of ${x.bags} seals scanned and matched.`),
    weightCheck(x.declaredKg, x.scaleKg, "Lot weight"),
    ck("Moisture", x.moisturePct > MOISTURE_MAX ? "warn" : "ok", `${x.moisturePct}% (max ${MOISTURE_MAX}%).`),
    ck("Assay vs declared grade", Math.abs(x.assayGrade - x.declaredGrade) > GRADE_TOLERANCE ? "fail" : Math.abs(x.assayGrade - x.declaredGrade) > 1 ? "warn" : "ok", `${x.assayGrade}% assayed, ${x.declaredGrade}% declared (±${GRADE_TOLERANCE} pts allowed).`),
    lot ? ck("Lot passport", "ok", `${lot.id} · ${fmtKg(lot.quantityKg)} · ${lot.status}`) : ck("Lot passport", "fail", "No passport for this lot."),
    ...(s.quarantines.some((q) => q.lotId === x.lotId && q.status === "Frozen")
      ? [ck("No regulatory quarantine", "fail", "RMB has frozen this lot (LotPassport.freezeLot). Only the regulator can lift it.")]
      : []),
    siteCheck(s, x.siteId),
  ];
}

export function checksFor(s: AppData, x: Submission, verifiedKg?: number) {
  return x.kind === "production" ? productionChecks(s, x, verifiedKg) : workerChecks(s, x);
}
export const hasFail = (c: Check[]) => c.some((x) => x.state === "fail");

/* --------------------------------------------------------- shared plumbing */

const minerNotice = (s: AppData, text: string, href: string, kind: Notice["kind"] = "inspection"): Notice => makeNotice(s, kind, text, href);
const inspNotice = (s: AppData, kind: Notice["kind"], text: string, href: string): Notice => ({ ...makeNotice(s, kind, text, href), audience: INSP_AUDIENCE });

function logEntry(s: AppData, action: LogAction, subject: string, ref: string, siteId: string, by: string, at: number, reason?: string): LogEntry {
  return { id: nextId(s.inspLog.map((l) => l.id), "LOG-", 4), at, action, subject, ref, siteId, by, reason, signature: sign(by, ref, at), txHash: simHash(`${ref}|${at}|tx`), chain: "pending" };
}

/** Marks the anchoring transaction confirmed once the (simulated) block lands. */
function confirmLater(logId: string, ref: string) {
  setTimeout(() => {
    const done = <T extends { id: string; decision?: Decision }>(rows: T[]) => rows.map((x) => (x.id === ref && x.decision ? { ...x, decision: { ...x.decision, chain: "confirmed" as const } } : x));
    update((s) => ({ inspLog: s.inspLog.map((l) => (l.id === logId ? { ...l, chain: "confirmed" as const } : l)), submissions: done(s.submissions), lotChecks: done(s.lotChecks) }));
  }, 2500);
}

function escalation(s: AppData, kind: EscalationKind, ref: string, subject: string, siteId: string, reason: string, by: string, at: number, file?: string): Escalation {
  return { id: nextId(s.escalations.map((e) => e.id), "ESC-", 4), kind, ref, subject, siteId, reason, raisedBy: by, at, auditor: INTERNAL_AUDITOR, status: "With auditor", thread: [{ by, role: "Inspector", at, text: reason, file }] };
}

type Result = { ok: boolean; error?: string };
const fail = (error: string): Result => ({ ok: false, error });

/* -------------------------------------------------------- production reports */

/**
 * Approve (verified weights count toward the cap and become official
 * extraction), reject back to the site, or flag to the internal auditor.
 */
export function decideProduction(id: string, action: "approve" | "reject" | "flag", opts: { reason?: string; verifiedKg?: number } = {}): Result {
  const s0 = getState();
  const x = s0.submissions.find((y): y is ProductionSub => y.id === id && y.kind === "production");
  if (!x || x.status !== "Pending") return fail("Already decided.");
  if (action === "approve" && hasFail(productionChecks(s0, x, opts.verifiedKg))) return fail("Fix the failed checks first, or reject / flag it.");
  if (action !== "approve" && !opts.reason?.trim()) return fail("Give a reason.");
  const me = inspectorMe(s0);
  const at = Date.now();
  const kg = opts.verifiedKg ?? x.scaleKg;
  let logId = "";

  update((s) => {
    const site = s.sites.find((y) => y.id === x.siteId)?.name;
    const entry = logEntry(s, action === "approve" ? "Approved" : action === "reject" ? "Rejected" : "Flagged", SUB_LABEL.production, x.id, x.siteId, me.name, at, action === "approve" ? `Verified ${fmtNum(kg, 1)} kg ${x.mineral} against ticket ${x.slipNo}.` : opts.reason);
    logId = entry.id;
    const decision: Decision = { by: me.name, at, reason: opts.reason, verifiedKg: action === "approve" ? kg : undefined, signature: entry.signature, txHash: entry.txHash, chain: "pending" };
    const status = action === "approve" ? "Approved" : action === "reject" ? "Rejected" : "Flagged";
    const out: Partial<AppData> = {
      submissions: s.submissions.map((y) => (y.id === x.id ? ({ ...y, status, decision } as Submission) : y)),
      inspLog: [entry, ...s.inspLog],
    };
    if (action === "approve") {
      out.records = [{ id: nextId(s.records.map((r) => r.id), "ER-2025-", 4), siteId: x.siteId, shaftId: x.shaftId, mineral: x.mineral, quantityKg: kg, date: today(), status: "Approved" as const }, ...s.records];
      out.notices = [minerNotice(s, `Inspector verified ${fmtNum(kg, 1)} kg ${x.mineral} from ${x.reportId} at ${site}; it is now official extraction.`, "/miner/extraction-records"), ...s.notices];
    } else if (action === "reject") {
      out.notices = [minerNotice(s, `Shift report ${x.reportId} at ${site} was returned: ${opts.reason}`, "/miner/site-reports"), ...s.notices];
    } else {
      out.escalations = [escalation(s, "Production report", x.id, `${x.reportId} · ${fmtNum(x.declaredKg, 1)} kg ${x.mineral}, ${site}`, x.siteId, opts.reason!, me.name, at, x.file), ...s.escalations];
      out.notices = [minerNotice(s, `Shift report ${x.reportId} at ${site} is on internal hold with the auditor.`, "/miner/site-reports", "alert"), ...s.notices];
    }
    return out;
  });
  confirmLater(logId, x.id);
  return { ok: true };
}

/* ------------------------------------------------------- worker onboarding */

/**
 * Verify a new worker's file. The company signs the hire on-chain, so a
 * verified file becomes an approval for the owner, who adds the worker.
 */
export function decideWorker(id: string, verify: boolean, reason?: string): Result {
  const s0 = getState();
  const x = s0.submissions.find((y): y is WorkerSub => y.id === id && y.kind === "worker");
  if (!x || x.status !== "Pending") return fail("Already decided.");
  if (verify && hasFail(workerChecks(s0, x))) return fail("Fix the failed checks first, or reject with a reason.");
  if (!verify && !reason?.trim()) return fail("Give a reason so site HR can correct it.");
  const me = inspectorMe(s0);
  const at = Date.now();
  let logId = "";
  update((s) => {
    const site = s.sites.find((y) => y.id === x.siteId)?.name;
    const entry = logEntry(s, verify ? "Verified" : "Rejected", SUB_LABEL.worker, x.id, x.siteId, me.name, at, verify ? `${x.role}; ID, signed contract${x.cert ? `, ${x.cert.number}` : ""} and medical verified. Sent to the company to sign the hire.` : reason);
    logId = entry.id;
    const approvalId = verify ? nextId(s.approvals.map((a) => a.id), "APR-", 4) : undefined;
    const hr = s.members.find((m) => m.role === "HR");
    return {
      submissions: s.submissions.map((y) => (y.id === x.id ? ({ ...y, status: verify ? "Approved" : "Rejected", approvalId, decision: { by: me.name, at, reason, signature: entry.signature, txHash: entry.txHash, chain: "pending" } } as Submission) : y)),
      approvals: verify
        ? [
            {
              id: approvalId!,
              kind: "New worker",
              summary: `Hire ${x.name} as ${x.role} (verified by inspector ${me.name})`,
              siteId: x.siteId,
              requestedBy: hr?.name ?? x.by,
              memberId: hr?.id ?? "M-003",
              requested: today(),
              status: "Pending" as const,
              adds: [{ to: "workers" as const, item: { id: nextId(s.workers.map((w) => w.id), "WRK-", 4), name: x.name, siteId: x.siteId, category: x.role, access: "Setup pending", status: "Active", phone: x.phone, joined: today() } }],
            },
            ...s.approvals,
          ]
        : s.approvals,
      inspLog: [entry, ...s.inspLog],
      notices: [minerNotice(s, verify ? `Inspector verified ${x.name} (${x.role}) for ${site}. Approve the hire to make them active.` : `Onboarding of ${x.name} was returned to HR: ${reason}`, verify ? "/miner/approvals" : "/miner/workers", verify ? "alert" : "inspection"), ...s.notices],
    };
  });
  confirmLater(logId, x.id);
  return { ok: true };
}

/* ------------------------------------------------------------- mineral lots */

/** The open internal check for a lot (waiting on the inspector or held for the auditor), if any. */
export const openLotCheck = (s: AppData, lotId: string) => s.lotChecks.find((c) => c.lotId === lotId && (c.status === "Pending" || c.status === "On hold"));

/**
 * The company sends a registered lot to its own site inspector. Only the
 * inspector's clearance verifies a lot, and only a verified lot can be listed
 * on the marketplace. Scale and assay readings stand in for the weighbridge and
 * site lab (demo): declared weight less a little handling loss, grade a shade under.
 */
export function requestLotInspection(lotId: string, by: string, destination: LotCheck["destination"] = "Marketplace listing", scannedTags?: string[]): Result {
  const s0 = getState();
  const lot = s0.lots.find((l) => l.id === lotId);
  if (!lot) return fail("Lot not found.");
  if (lot.status !== "Pending") return fail(`${lotId} is already ${lot.status.toLowerCase()}.`);
  if (openLotCheck(s0, lotId)) return fail("This lot is already with the inspector.");
  update((s) => {
    const id = nextId(s.lotChecks.map((c) => c.id), "QC-", 4);
    const bags = scannedTags?.length || Math.max(1, Math.ceil(lot.quantityKg / 50));
    const prefix = `ITSCI-${lot.siteId.slice(0, 2).toUpperCase()}`;
    const check: LotCheck = {
      id,
      lotId,
      siteId: lot.siteId,
      mineral: lot.mineral,
      bags,
      tags: scannedTags?.length ? scannedTags : tags(prefix, 50000 + Number(lotId.replace(/\D/g, "")) * 40, bags),
      tagMismatch: [],
      declaredKg: lot.quantityKg,
      scaleKg: +(lot.quantityKg * 0.998).toFixed(1),
      moisturePct: 2.1,
      declaredGrade: lot.grade,
      assayGrade: +Math.max(0, lot.grade - 0.3).toFixed(1),
      destination,
      at: Date.now(),
      by,
      status: "Pending",
    };
    const site = s.sites.find((x) => x.id === lot.siteId)?.name ?? lot.siteId;
    return {
      lotChecks: [check, ...s.lotChecks],
      events: [...s.events, makeEvent(s, lotId, "Inspection requested", by, "Miner", `Sent to the company inspector for ${destination.toLowerCase()} (${id})`)],
      notices: [inspNotice(s, "inspection", `${lotId} (${fmtNum(lot.quantityKg, 1)} kg ${lot.mineral}) at ${site} is waiting for weighing and QC.`, `/inspector/lots?q=${id}`), ...s.notices],
    };
  });
  return { ok: true };
}

/** Clear a lot (anchors an Inspected passport event) or place an Internal_Quality_Hold for the auditor. */
export function decideLot(id: string, clear: boolean, reason?: string): Result {
  const s0 = getState();
  const x = s0.lotChecks.find((y) => y.id === id);
  if (!x || x.status !== "Pending") return fail("Already decided.");
  if (clear && hasFail(lotChecksFor(s0, x))) return fail("Fix the failed checks first, or place a quality hold.");
  if (!clear && !reason?.trim()) return fail("Give a reason for the hold.");
  const me = inspectorMe(s0);
  const at = Date.now();
  let logId = "";
  update((s) => {
    const site = s.sites.find((y) => y.id === x.siteId)?.name;
    const entry = logEntry(s, clear ? "Cleared" : "Quality hold", "Mineral lot", x.id, x.siteId, me.name, at, clear ? `${x.lotId} cleared for ${x.destination.toLowerCase()}: ${x.tags.length} seals matched, ${x.assayGrade}% grade.` : `Internal_Quality_Hold → auditor: ${reason}`);
    logId = entry.id;
    return {
      lotChecks: s.lotChecks.map((y) => (y.id === x.id ? { ...y, status: clear ? ("Cleared" as const) : ("On hold" as const), decision: { by: me.name, at, reason, signature: entry.signature, txHash: entry.txHash, chain: "pending" as const } } : y)),
      // SiteOperations.clearLotAtSite: internal QC only. The lot stays Registered until an independent inspector
      // passes it (LotPassport.submitInspection); clearing lets the owner request that inspection.
      events: clear ? [...s.events, makeEvent(s, x.lotId, "Cleared at site", me.name, "Inspector", `Site QC: ${fmtNum(x.scaleKg, 1)} kg, ${x.assayGrade}% grade, ${x.tags.length} seals verified`)] : s.events,
      escalations: clear ? s.escalations : [escalation(s, "Mineral lot", x.id, `${x.lotId} · ${fmtNum(x.scaleKg, 1)} kg ${x.mineral}, ${site}`, x.siteId, reason!, me.name, at), ...s.escalations],
      inspLog: [entry, ...s.inspLog],
      notices: [minerNotice(s, clear ? `${x.lotId} passed site QC: request its independent inspection to make it official.` : `${x.lotId} is on an internal quality hold at ${site}; it cannot be dispatched or listed until the auditor decides.`, `/miner/mineral-lots/${x.lotId}`, clear ? "inspection" : "alert"), ...s.notices],
    };
  });
  confirmLater(logId, x.id);
  return { ok: true };
}

/* ------------------------------------------------------- attendance anomalies */

/** Confirm the day as worked, exclude it from pay, or flag it to the auditor. Must happen before settlement. */
export function decideAttendance(id: string, action: "confirm" | "exclude" | "flag", note: string): Result {
  const s0 = getState();
  const a = s0.attAnomalies.find((y) => y.id === id);
  if (!a || a.status !== "Open") return fail("Already decided.");
  if (!note.trim()) return fail("Add a note.");
  const me = inspectorMe(s0);
  const at = Date.now();
  let logId = "";
  update((s) => {
    const entry = logEntry(s, action === "confirm" ? "Confirmed" : action === "exclude" ? "Excluded" : "Flagged", "Attendance", a.id, a.siteId, me.name, at, `${a.worker} · ${a.kind}: ${note}`);
    logId = entry.id;
    return {
      attAnomalies: s.attAnomalies.map((y): AttAnomaly => (y.id === a.id ? { ...y, status: action === "confirm" ? "Confirmed" : action === "exclude" ? "Excluded" : "Flagged", note } : y)),
      escalations: action === "flag" ? [escalation(s, "Attendance", a.id, `${a.worker} · ${a.kind}`, a.siteId, note, me.name, at), ...s.escalations] : s.escalations,
      inspLog: [entry, ...s.inspLog],
      notices: action === "exclude" ? [minerNotice(s, `${a.worker}'s ${a.kind.toLowerCase()} was excluded from the next pay run by the inspector.`, "/miner/attendance", "payment"), ...s.notices] : s.notices,
    };
  });
  confirmLater(logId, a.id);
  return { ok: true };
}

/* ------------------------------------------------------------------ incidents */

/**
 * The site inspector investigates an accident or hazard report and signs it off:
 * root cause plus, when anyone was hurt, the medical / insurance follow-up.
 * The signed investigation goes to the company and to the RMB regulator, who
 * receives it read-only and can still enforce.
 */
export function saveIncidentInvestigation(incidentId: string, rootCause: string, medical: string, signOff: boolean): Result {
  const s0 = getState();
  const inc = s0.incidents.find((i) => i.id === incidentId);
  if (!inc) return fail("Incident not found.");
  if (s0.incidentReviews.find((r) => r.incidentId === incidentId)?.signedOff) return fail("Already signed off.");
  if (signOff && (!rootCause.trim() || (inc.injured > 0 && !medical.trim()))) return fail("Root cause and, if anyone was injured, the medical follow-up are required to sign off.");
  const me = inspectorMe(s0);
  const at = Date.now();
  let logId = "";
  update((s) => {
    const has = s.incidentReviews.some((r) => r.incidentId === incidentId);
    const row = { incidentId, rootCause, medical, signedOff: signOff ? { by: me.name, at } : undefined };
    const out: Partial<AppData> = { incidentReviews: has ? s.incidentReviews.map((r) => (r.incidentId === incidentId ? row : r)) : [row, ...s.incidentReviews] };
    if (signOff) {
      const entry = logEntry(s, "Signed off", "Incident", inc.id, inc.siteId, me.name, at, rootCause);
      logId = entry.id;
      const site = s.sites.find((x) => x.id === inc.siteId)?.name ?? inc.siteId;
      out.incidents = s.incidents.map((i) => (i.id === incidentId ? { ...i, status: "Closed" as const } : i));
      out.inspLog = [entry, ...s.inspLog];
      out.notices = [
        { ...makeNotice(s, "inspection", `Inspector ${me.name} signed off incident ${inc.id} (${inc.kind}) at ${site}; investigation report received.`, `/regulator/incidents?q=${inc.id}`), audience: RMB_AUDIENCE },
        minerNotice(s, `Inspector ${me.name} signed off incident ${inc.id} at ${site}.`, "/miner/incidents"),
        ...s.notices,
      ];
    }
    return out;
  });
  if (logId) confirmLater(logId, incidentId);
  return { ok: true };
}

/* --------------------------------------------------------------- escalations */

export function addEvidence(id: string, text: string, file?: string): Result {
  const s0 = getState();
  const e = s0.escalations.find((y) => y.id === id);
  if (!e || e.status === "Upheld" || e.status === "Released") return fail("This escalation is closed.");
  if (!text.trim()) return fail("Describe the evidence.");
  const me = inspectorMe(s0);
  const at = Date.now();
  let logId = "";
  update((s) => {
    const entry = logEntry(s, "Evidence added", "Escalation", e.id, e.siteId, me.name, at, file ? `${text} (${file})` : text);
    logId = entry.id;
    return {
      escalations: s.escalations.map((y): Escalation => (y.id === e.id ? { ...y, status: "With auditor", thread: [...y.thread, { by: me.name, role: "Inspector", at, text, file }] } : y)),
      inspLog: [entry, ...s.inspLog],
    };
  });
  confirmLater(logId, e.id);
  return { ok: true };
}

/**
 * Demo only: stands in for the internal auditor's portal. Releasing sends the
 * item back to the inspector's queue; upholding rejects it for good.
 */
export function auditorDecides(id: string, outcome: "request" | "uphold" | "release", text: string) {
  update((s) => {
    const e = s.escalations.find((y) => y.id === id)!;
    const at = Date.now();
    const closed = outcome !== "request";
    const out: Partial<AppData> = {
      escalations: s.escalations.map((y): Escalation => (y.id === id ? { ...y, status: outcome === "request" ? "Evidence requested" : outcome === "uphold" ? "Upheld" : "Released", resolvedAt: closed ? at : undefined, thread: [...y.thread, { by: y.auditor, role: "Auditor", at, text }] } : y)),
      notices: [inspNotice(s, "alert", `Auditor ${outcome === "request" ? "asks for evidence on" : outcome === "uphold" ? "upheld" : "released"} ${e.id} (${e.subject})`, "/inspector/escalations"), ...s.notices],
    };
    if (closed && e.kind === "Production report")
      out.submissions = s.submissions.map((x) => (x.id === e.ref ? ({ ...x, status: outcome === "uphold" ? "Rejected" : "Pending" } as Submission) : x));
    if (closed && e.kind === "Mineral lot") {
      out.lotChecks = s.lotChecks.map((x) => (x.id === e.ref ? { ...x, status: outcome === "uphold" ? ("Rejected" as const) : ("Pending" as const) } : x));
      const lotId = s.lotChecks.find((x) => x.id === e.ref)?.lotId;
      if (outcome === "uphold" && lotId) out.lots = s.lots.map((l) => (l.id === lotId ? { ...l, status: "Rejected" as const } : l));
    }
    if (closed && e.kind === "Attendance")
      out.attAnomalies = s.attAnomalies.map((x): AttAnomaly => (x.id === e.ref ? { ...x, status: outcome === "uphold" ? "Excluded" : "Confirmed", note: `Auditor: ${text}` } : x));
    return out;
  });
}

/* ------------------------------------------------------ miner integration */

/**
 * A shift report filed in the miner portal joins the inspector's queue. The
 * mineral is the shaft's (or the site's first) and the ticket weight is the
 * reported output until the weighbridge integration exists.
 */
export function queueShiftReport(r: { id: string; siteId: string; shift: "Day" | "Night"; crew: number; hours: number; outputKg: number; notes: string; by: string }) {
  update((s) => {
    const site = s.sites.find((x) => x.id === r.siteId);
    const shaft = s.shafts.find((h) => h.siteId === r.siteId && h.status === "Operational");
    const id = nextId(s.submissions.filter((x) => x.kind === "production").map((x) => x.id), "PRD-", 4);
    const sub: ProductionSub = {
      id,
      kind: "production",
      siteId: r.siteId,
      at: Date.now(),
      by: r.by,
      byRole: "Shift supervisor",
      status: "Pending",
      file: `Weighbridge_ticket_${id}.jpg`,
      reportId: r.id,
      shift: r.shift,
      shaftId: shaft?.id,
      mineral: shaft?.mineral ?? site?.minerals[0] ?? "Gold",
      crew: r.crew,
      hours: r.hours,
      declaredKg: r.outputKg,
      scaleKg: r.outputKg,
      slipNo: `WS-${id.slice(-4)}-${r.siteId.slice(0, 3).toUpperCase()}`,
      moisturePct: 1,
      notes: r.notes,
    };
    return { submissions: [sub, ...s.submissions], notices: [inspNotice(s, "inspection", `New shift report ${r.id} from ${site?.name} to verify`, `/inspector/queue?id=${id}`), ...s.notices] };
  });
}

/** The inspection state of a miner shift report, for the miner's own list. */
export function shiftReportStatus(s: AppData, reportId: string) {
  return s.submissions.find((x): x is ProductionSub => x.kind === "production" && x.reportId === reportId);
}
