// Government regulator inspector (RMB): helpers and actions.
//
// Protocol mapping:
// - Field / lot inspectors are enrolled and deployed to districts in InspectionRegistry, independent of the operator.
// - Provisional suspension → MineSiteRegistry.suspendSite (status Suspended: the holder cannot reactivate it);
//   lifting it → liftSuspension, only after a passing re-inspection made since the order. A whole-licence
//   suspension would be LicenceRegistry.suspendLicence.
// - Physical re-inspection of a dormant or suspended site → MineSiteRegistry.inspectSafety. A dormant site is
//   reactivated by its holder (reactivateSite), which the contract allows only after such a passing inspection.
// - Regulatory_Quarantine_Flag → LotPassport.freezeLot / unfreezeLot (REGULATE): the lot cannot be listed, sold,
//   moved or processed. Flags raised by assigned inspectors are resolved with resolveFlag.
// - Extraction ceilings → MineSiteRegistry.setExtractionCeiling.
// Directives, fines and CAPA evidence are documents: only their hashes are anchored.

import { makeNotice } from "./domain";
import { fmtNum, today, type AppData, type Notice, type ValidationStatus } from "./data";
import { simHash } from "./chain";
import { getState, nextId, update } from "./store";
import { INSP_AUDIENCE } from "./inspectorData";
import {
  RMB_AUDIENCE,
  type ChecklistAnswer,
  type Directive,
  type DirectiveKind,
  type FieldInspection,
  type InspectionReport,
  type InspectionType,
  type Recommendation,
  type RecommendationKind,
  type ReportStage,
  type QuarantineReason,
  type RmbAction,
  type RmbLog,
} from "./regulatorData";

export * from "./regulatorData";

export const rmbMe = (s: AppData) => s.rmbInspectors.find((i) => i.id === s.rmbSessionId) ?? s.rmbInspectors[0];

export type RegStatus = "Active" | "Suspended" | "Pending reactivation" | "Dormant";
/** Regulatory status of a site, from suspensions in force, pending reactivation requests and the site record. */
export function regStatus(s: AppData, siteId: string): RegStatus {
  if (s.directives.some((d) => d.siteId === siteId && d.kind === "Provisional suspension" && d.status !== "Verified")) return "Suspended";
  const site = s.sites.find((x) => x.id === siteId);
  if (site?.status === "Active") return "Active";
  if (s.reactivations.some((r) => r.siteId === siteId && r.status === "Pending")) return "Pending reactivation";
  return "Dormant";
}

export const isFrozen = (s: AppData, lotId: string) => s.quarantines.some((q) => q.lotId === lotId && q.status === "Frozen");

/** Pit-to-dispatch balance for a site and mineral: what was extracted, tagged into lots and sent out. */
export function massBalance(s: AppData, siteId: string, mineral: string) {
  const extracted = s.records.filter((r) => r.siteId === siteId && r.mineral === mineral && r.status === "Approved").reduce((n, r) => n + r.quantityKg, 0);
  const lots = s.lots.filter((l) => l.siteId === siteId && l.mineral === mineral);
  const lotted = lots.reduce((n, l) => n + l.quantityKg, 0);
  const ids = new Set(lots.map((l) => l.id));
  const dispatched = lots.filter((l) => s.transfers.some((t) => t.lotId === l.id && t.status !== "Cancelled" && ids.has(t.lotId))).reduce((n, l) => n + l.quantityKg, 0);
  return { extracted, lotted, dispatched, gap: lotted - extracted };
}

/** Recomputes the hash of what the company shows today and compares it with what was anchored. */
export const anchorIntact = (a: { payload: string; anchoredHash: string }) => simHash(a.payload) === a.anchoredHash;
/** The internal inspector's decisions carry a deterministic transaction hash the regulator can recompute. */
export const inspLogIntact = (l: { ref: string; at: number; txHash: string }) => simHash(`${l.ref}|${l.at}|tx`) === l.txHash;

export function fmtWhen(at: number) {
  const h = (at - Date.now()) / 3_600_000;
  const abs = Math.abs(h);
  const span = abs < 48 ? `${Math.round(abs)} h` : `${Math.round(abs / 24)} days`;
  return h >= 0 ? `in ${span}` : `${span} ago`;
}
/** Current time, read through a helper so render code stays lint-pure. */
export const nowMs = () => Date.now();
export const fmtDate = (at: number) => new Date(at).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });

/* ------------------------------------------------------------------ plumbing */

const tx = (ref: string, at: number) => simHash(`rmb|${ref}|${at}`);
const minerAlert = (s: AppData, text: string, href: string): Notice => makeNotice(s, "alert", text, href);
const inspAlert = (s: AppData, text: string, href: string): Notice => ({ ...makeNotice(s, "alert", text, href), audience: INSP_AUDIENCE });
const rmbNotice = (s: AppData, text: string, href: string): Notice => ({ ...makeNotice(s, "inspection", text, href), audience: RMB_AUDIENCE });

function logRow(s: AppData, action: RmbAction, ref: string, siteId: string, by: string, at: number, note: string): RmbLog {
  return { id: nextId(s.rmbLog.map((l) => l.id), "RLG-", 4), at, action, ref, siteId, by, note, txHash: tx(ref, at) };
}
const siteName = (s: AppData, id: string) => s.sites.find((x) => x.id === id)?.name ?? id;

/* ------------------------------------------------------------ field inspections */

export function saveInspection(id: string, answers: Record<string, ChecklistAnswer>, readings: FieldInspection["readings"], notes: string, file: boolean) {
  const me = rmbMe(getState());
  const at = Date.now();
  update((s) => {
    const fi = s.fieldInspections.find((x) => x.id === id)!;
    const failed = Object.values(answers).filter((a) => a === "fail").length;
    // Severe findings (critical safety failures, dangerous CO, or a suspension / quarantine
    // recommended from this visit) go to senior review; compliant reports publish at once.
    const severe = file && isSevere(s, id, answers, readings);
    const report: InspectionReport | undefined = file ? { stage: severe ? "Submitted" : "Published", severe, submittedBy: me.name, submittedAt: at, publishedAt: severe ? undefined : at } : undefined;
    return {
      fieldInspections: s.fieldInspections.map((x) => (x.id === id ? { ...x, answers, readings, notes, status: file ? ("Completed" as const) : ("In progress" as const), completedAt: file ? at : undefined, reportHash: file ? tx(id, at) : undefined, report } : x)),
      rmbLog: file ? [logRow(s, "Inspection filed", id, fi.siteId, me.name, at, `${fi.type}: ${failed ? `${failed} item(s) failed` : "compliant"}.`), ...s.rmbLog] : s.rmbLog,
      notices: file ? [minerAlert(s, `RMB inspection ${id} at ${siteName(s, fi.siteId)} filed: ${failed ? `${failed} finding(s)` : "compliant"}.`, "/miner/documents"), ...s.notices] : s.notices,
    };
  });
}

export function scheduleInspection(v: { siteId: string; type: InspectionType; dueAt: number; announced: boolean }) {
  const me = rmbMe(getState());
  let id = "";
  update((s) => {
    id = nextId(s.fieldInspections.map((x) => x.id), "FI-2026-", 4);
    return {
      fieldInspections: [{ id, siteId: v.siteId, type: v.type, due: v.dueAt, inspector: me.name, status: "Scheduled" as const, announced: v.announced, answers: {}, readings: {}, notes: "" }, ...s.fieldInspections],
      notices: v.announced ? [minerAlert(s, `RMB scheduled a ${v.type.toLowerCase()} at ${siteName(s, v.siteId)} for ${fmtDate(v.dueAt)}.`, "/miner"), ...s.notices] : s.notices,
    };
  });
  return id;
}

export const markOffline = (id: string) => update((s) => ({ fieldInspections: s.fieldInspections.map((x) => (x.id === id ? { ...x, offline: true } : x)) }));

/* --------------------------------------------------------- enforcement actions */

/**
 * Directive, fine or provisional suspension. A suspension stops mining at once
 * (the site turns inactive in the company's system) until remediation is verified.
 */
function doIssueDirective(v: { siteId: string; kind: DirectiveKind; finding: string; required: string; dueDays: number; amountRwf?: number; inspectionId?: string }) {
  const me = rmbMe(getState());
  const at = Date.now();
  let id = "";
  update((s) => {
    id = nextId(s.directives.map((d) => d.id), "DIR-2026-", 3);
    const d: Directive = { id, siteId: v.siteId, kind: v.kind, finding: v.finding, required: v.required, inspectionId: v.inspectionId, issuedAt: at, dueAt: at + v.dueDays * 86_400_000, amountRwf: v.amountRwf, by: me.name, status: "Open", evidence: [], txHash: tx(id, at) };
    const name = siteName(s, v.siteId);
    const out: Partial<AppData> = {
      directives: [d, ...s.directives],
      rmbLog: [logRow(s, v.kind === "Fine" ? "Fine" : v.kind === "Provisional suspension" ? "Suspension" : "Directive", id, v.siteId, me.name, at, v.finding), ...s.rmbLog],
      notices: [
        minerAlert(s, v.kind === "Provisional suspension" ? `RMB provisionally suspended ${name}: ${v.finding} Mining is locked until remediation is verified.` : v.kind === "Fine" ? `RMB fined ${name} RWF ${fmtNum(v.amountRwf ?? 0)}: ${v.finding}` : `RMB directive ${id} for ${name}: ${v.required}`, "/miner/mining-sites"),
        ...(v.kind === "Provisional suspension" ? [inspAlert(s, `${name} is suspended by RMB; production cannot be approved.`, "/inspector/caps")] : []),
        ...s.notices,
      ],
    };
    if (v.kind === "Provisional suspension") out.sites = s.sites.map((x) => (x.id === v.siteId ? { ...x, status: "Inactive" as const } : x));
    if (v.kind === "Fine")
      out.txns = [{ id: nextId(s.txns.filter((t) => t.direction === "out").map((t) => t.id), "TXN-OUT-2611-", 3), direction: "out" as const, party: "Rwanda Mining Board", ref: `Fine ${id} · ${name}`, amount: v.amountRwf ?? 0, currency: "RWF" as const, method: "Bank Transfer", date: today(), status: "Pending" as const }, ...s.txns];
    return out;
  });
  return id;
}

/** Physical re-inspection after a suspension order; lifting needs a passed one (liftSuspension). */
export function recordDirectiveSafety(id: string, passed: boolean, note: string) {
  const me = rmbMe(getState());
  update((s) => ({ directives: s.directives.map((d) => (d.id === id ? { ...d, safety: { at: Date.now(), by: me.name, passed, note } } : d)) }));
}

/** Verify the remediation (lifting a suspension) or reject the fix. */
function doDecideRemediation(id: string, verify: boolean, note: string) {
  const s0 = getState();
  const d0 = s0.directives.find((x) => x.id === id);
  if (verify && d0?.kind === "Provisional suspension" && !d0.safety?.passed) return { ok: false, error: "Record a passing re-inspection first: the contract only lifts a suspension after one." };
  const me = rmbMe(s0);
  const at = Date.now();
  update((s) => {
    const d = s.directives.find((x) => x.id === id)!;
    const name = siteName(s, d.siteId);
    const lift = verify && d.kind === "Provisional suspension";
    return {
      directives: s.directives.map((x) => (x.id === id ? { ...x, status: verify ? ("Verified" as const) : ("Fix rejected" as const), decision: { by: me.name, at, note, txHash: tx(`${id}-decision`, at) } } : x)),
      sites: lift ? s.sites.map((x) => (x.id === d.siteId ? { ...x, status: "Active" as const, lastActivity: today() } : x)) : s.sites,
      rmbLog: [logRow(s, lift ? "Suspension lifted" : verify ? "Directive" : "Fix rejected", id, d.siteId, me.name, at, note), ...s.rmbLog],
      notices: [minerAlert(s, verify ? `RMB verified your remediation for ${id}${lift ? `; ${name} may resume mining` : ""}.` : `RMB rejected the fix for ${id} at ${name}: ${note}`, "/miner/mining-sites"), ...s.notices],
    };
  });
  return { ok: true };
}

/** Demo only: stands in for the company uploading proof of remediation. */
export function submitRemediation(id: string, text: string, file?: string) {
  update((s) => {
    const d = s.directives.find((x) => x.id === id)!;
    return {
      directives: s.directives.map((x) => (x.id === id ? { ...x, status: "Remediation submitted" as const, evidence: [...x.evidence, { at: Date.now(), by: "Company (demo)", text, file }] } : x)),
      notices: [rmbNotice(s, `Remediation evidence submitted for ${id} (${siteName(s, d.siteId)})`, "/regulator/remediation"), ...s.notices],
    };
  });
}

/* ---------------------------------------------------------------- quarantine */

function doFreezeLot(lotId: string, reason: QuarantineReason, detail: string) {
  const s0 = getState();
  const lot = s0.lots.find((l) => l.id === lotId);
  if (!lot) return { ok: false, error: `${lotId} has no passport.` };
  if (isFrozen(s0, lotId)) return { ok: false, error: `${lotId} is already frozen.` };
  const me = rmbMe(s0);
  const at = Date.now();
  update((s) => {
    const id = nextId(s.quarantines.map((q) => q.id), "QRN-", 4);
    return {
      quarantines: [{ id, lotId, siteId: lot.siteId, reason, detail, at, by: me.name, status: "Frozen" as const, txHash: tx(id, at) }, ...s.quarantines],
      rmbLog: [logRow(s, "Quarantine", id, lot.siteId, me.name, at, `${lotId} frozen: ${reason.toLowerCase()}.`), ...s.rmbLog],
      notices: [minerAlert(s, `RMB placed a regulatory quarantine on ${lotId} (${reason}). It cannot be moved, blended, listed or sold.`, `/miner/mineral-lots/${lotId}`), inspAlert(s, `${lotId} is under RMB quarantine.`, "/inspector/lots"), ...s.notices],
    };
  });
  return { ok: true };
}

export function liftQuarantine(id: string, note: string) {
  const me = rmbMe(getState());
  const at = Date.now();
  update((s) => {
    const q = s.quarantines.find((x) => x.id === id)!;
    return {
      quarantines: s.quarantines.map((x) => (x.id === id ? { ...x, status: "Lifted" as const, liftedAt: at, note } : x)),
      rmbLog: [logRow(s, "Quarantine lifted", id, q.siteId, me.name, at, note), ...s.rmbLog],
      notices: [minerAlert(s, `RMB lifted the quarantine on ${q.lotId}: ${note}`, `/miner/mineral-lots/${q.lotId}`), ...s.notices],
    };
  });
}

/* --------------------------------------------------------- conflict-risk validation */

/**
 * Records a joint validation mission's outcome at a site (MineSiteRegistry.validateSite): Green (conflict-free),
 * Yellow (findings to fix by the deadline) or Red (no production or export). Red stops lot registration at once.
 */
export function validateSite(siteId: string, status: ValidationStatus, validUntil: string, report: string, findings: string) {
  const s0 = getState();
  if (!s0.sites.some((x) => x.id === siteId)) return { ok: false, error: "Unknown site." };
  if (!report.trim()) return { ok: false, error: "Enter the mission report number." };
  if (!(Date.parse(validUntil) > Date.now())) return { ok: false, error: "The term must end in the future." };
  if (status !== "Green" && !findings.trim()) return { ok: false, error: "Record the mission's findings." };
  const me = rmbMe(s0);
  const at = Date.now();
  update((s) => {
    const name = siteName(s, siteId);
    return {
      sites: s.sites.map((x) => (x.id === siteId ? { ...x, validation: { status, validUntil, report: report.trim(), by: me.name, on: today(), findings: findings.trim() || undefined } } : x)),
      rmbLog: [logRow(s, "Site validated", report.trim(), siteId, me.name, at, `${name} validated ${status} until ${validUntil}.`), ...s.rmbLog],
      notices: [minerAlert(s, status === "Red" ? `${name} was validated Red: it cannot produce or export minerals.` : status === "Yellow" ? `${name} was validated Yellow: fix the findings by ${validUntil}.` : `${name} was validated Green (conflict-free) until ${validUntil}.`, `/miner/mining-sites/${siteId}`), ...s.notices],
    };
  });
  return { ok: true };
}

/* --------------------------------------------------------------- reactivation */

export function recordSafety(id: string, passed: boolean, note: string) {
  const me = rmbMe(getState());
  update((s) => ({ reactivations: s.reactivations.map((r) => (r.id === id ? { ...r, safety: { at: Date.now(), by: me.name, passed, note } } : r)) }));
}

/** Reactivation clearance: needs a passed physical re-inspection, a valid EIA and a mine plan. */
function doDecideReactivation(id: string, approve: boolean, reason?: string) {
  const s0 = getState();
  const r = s0.reactivations.find((x) => x.id === id);
  if (!r || r.status !== "Pending") return { ok: false, error: "Already decided." };
  if (approve && reactivationBlockers(s0, id).length) return { ok: false, error: "Resolve the blockers first." };
  if (!approve && !reason?.trim()) return { ok: false, error: "Give a reason." };
  const me = rmbMe(s0);
  const at = Date.now();
  update((s) => {
    const name = siteName(s, r.siteId);
    let docs = s.docs;
    if (approve)
      for (const d of r.docs)
        docs = [{ id: nextId(docs.map((z) => z.id), "DOC-", 3), name: `${d.kind} – ${name}`, kind: d.kind === "EIA certificate" ? "Environmental" : "Other", siteId: r.siteId, number: d.number, issued: d.issued, expires: d.expires, fileName: d.file }, ...docs];
    return {
      reactivations: s.reactivations.map((x) => (x.id === id ? { ...x, status: approve ? ("Approved" as const) : ("Rejected" as const), decision: { by: me.name, at, reason, txHash: tx(id, at) } } : x)),
      sites: approve ? s.sites.map((x) => (x.id === r.siteId ? { ...x, status: "Active" as const, lastActivity: today() } : x)) : s.sites,
      docs,
      rmbLog: [logRow(s, approve ? "Reactivation approved" : "Reactivation rejected", id, r.siteId, me.name, at, approve ? `${name} cleared to resume mining.` : reason!), ...s.rmbLog],
      notices: [minerAlert(s, approve ? `RMB cleared ${name} for reactivation.` : `RMB rejected the reactivation of ${name}: ${reason}`, `/miner/mining-sites/${r.siteId}`), ...s.notices],
    };
  });
  return { ok: true };
}

export function reactivationBlockers(s: AppData, id: string) {
  const r = s.reactivations.find((x) => x.id === id)!;
  const out: string[] = [];
  if (!r.safety) out.push("No physical re-inspection recorded yet.");
  else if (!r.safety.passed) out.push("The last re-inspection failed.");
  const eia = r.docs.find((d) => d.kind === "EIA certificate");
  if (!eia) out.push("EIA certificate missing.");
  else if (eia.expires && Date.parse(eia.expires) < Date.now()) out.push(`EIA ${eia.number} expired ${eia.expires}.`);
  if (!r.docs.some((d) => d.kind === "Mine plan")) out.push("Approved mine development plan missing.");
  if (s.directives.some((d) => d.siteId === r.siteId && d.kind === "Provisional suspension" && d.status !== "Verified")) out.push("A provisional suspension is still in force; verify its remediation first.");
  return out;
}

/* --------------------------------------------------------------------- ledger */

export function logVerification(ref: string, siteId: string, intact: boolean) {
  const me = rmbMe(getState());
  const at = Date.now();
  update((s) => ({ rmbLog: [logRow(s, "Ledger verified", ref, siteId, me.name, at, intact ? "Hash matches the anchored record." : "MISMATCH: the company's record differs from what was anchored."), ...s.rmbLog] }));
}


/* ------------------------------------------------------- roles & final approval */

/** Senior regulators give the final approval; field inspectors recommend. */
export const isSenior = (s: AppData) => rmbMe(s).rank === "Senior Regulator";

const CRITICAL = ["timber", "vent", "gas", "magazine"];
/** Carbon monoxide at or above this (ppm) is treated as a severe finding. */
const CO_SEVERE = 25;
function isSevere(s: AppData, inspectionId: string, answers: Record<string, ChecklistAnswer>, readings: FieldInspection["readings"]) {
  return CRITICAL.some((k) => answers[k] === "fail") || (readings.gasPpm ?? 0) >= CO_SEVERE || s.rmbRecommendations.some((r) => r.inspectionId === inspectionId && r.status === "Pending");
}

/** Where a filed report stands; reports filed before the senior review existed count as published. */
export const reportStage = (fi: FieldInspection): ReportStage | null => fi.report?.stage ?? (fi.status === "Completed" ? "Published" : null);

function recommend(kind: RecommendationKind, siteId: string, ref: string, summary: string, payload: Record<string, unknown>, inspectionId?: string) {
  const me = rmbMe(getState());
  const at = Date.now();
  let id = "";
  update((s) => {
    id = nextId(s.rmbRecommendations.map((r) => r.id), "REC-", 4);
    const rec: Recommendation = { id, kind, siteId, ref, summary, by: me.name, at, inspectionId, status: "Pending", payload };
    return {
      rmbRecommendations: [rec, ...s.rmbRecommendations],
      // A severe finding sends the visit's report back to senior review.
      fieldInspections: inspectionId
        ? s.fieldInspections.map((x) => (x.id === inspectionId && x.status === "Completed" && x.report?.stage !== "Under senior review" ? { ...x, report: { ...(x.report ?? { submittedBy: me.name, submittedAt: at }), stage: "Submitted" as const, severe: true, publishedAt: undefined } } : x))
        : s.fieldInspections,
      rmbLog: [logRow(s, "Recommendation", id, siteId, me.name, at, `${kind}: ${summary}`), ...s.rmbLog],
      notices: [rmbNotice(s, `${me.name} recommends: ${kind.toLowerCase()} at ${siteName(s, siteId)}. Awaiting senior approval.`, "/regulator/reports"), ...s.notices],
    };
  });
  return id;
}

/** Provisional suspensions issued by a field inspector are recommendations until a senior approves. */
export function issueDirective(v: Parameters<typeof doIssueDirective>[0]): { id: string; recommended: boolean } {
  if (v.kind === "Provisional suspension" && !isSenior(getState())) return { id: recommend("Provisional suspension", v.siteId, v.siteId, v.finding, v, v.inspectionId), recommended: true };
  return { id: doIssueDirective(v), recommended: false };
}

export function freezeLot(lotId: string, reason: QuarantineReason, detail: string): { ok: boolean; error?: string; recommended?: boolean } {
  const s = getState();
  if (isSenior(s)) return doFreezeLot(lotId, reason, detail);
  const lot = s.lots.find((l) => l.id === lotId);
  if (!lot) return { ok: false, error: `${lotId} has no passport.` };
  if (isFrozen(s, lotId)) return { ok: false, error: `${lotId} is already frozen.` };
  if (s.rmbRecommendations.some((r) => r.kind === "Quarantine" && r.ref === lotId && r.status === "Pending")) return { ok: false, error: `A quarantine of ${lotId} is already waiting for senior approval.` };
  recommend("Quarantine", lot.siteId, lotId, `${lotId}: ${reason}. ${detail}`, { lotId, reason, detail });
  return { ok: true, recommended: true };
}

/** Lifting a suspension: the field inspector recommends after re-inspection; the senior signs off. */
export function decideRemediation(id: string, verify: boolean, note: string): { ok: boolean; error?: string; recommended?: boolean } {
  const s = getState();
  const d = s.directives.find((x) => x.id === id);
  if (verify && d?.kind === "Provisional suspension" && !isSenior(s)) {
    if (!d.safety?.passed) return { ok: false, error: "Record a passing re-inspection first: the contract only lifts a suspension after one." };
    recommend("Lift suspension", d.siteId, id, `Lift ${id}: ${note}`, { id, note });
    return { ok: true, recommended: true };
  }
  return doDecideRemediation(id, verify, note);
}

/** Reactivation clearance: the field inspector recommends; the senior gives the final sign-off. */
export function decideReactivation(id: string, approve: boolean, reason?: string): { ok: boolean; error?: string; recommended?: boolean } {
  const s = getState();
  if (approve && !isSenior(s)) {
    const r = s.reactivations.find((x) => x.id === id);
    if (!r || r.status !== "Pending") return { ok: false, error: "Already decided." };
    if (reactivationBlockers(s, id).length) return { ok: false, error: "Resolve the blockers first." };
    if (s.rmbRecommendations.some((x) => x.kind === "Reactivation" && x.ref === id && x.status === "Pending")) return { ok: false, error: "Already recommended; awaiting senior approval." };
    recommend("Reactivation", r.siteId, id, `Clear ${siteName(s, r.siteId)} to resume mining`, { id });
    return { ok: true, recommended: true };
  }
  return doDecideReactivation(id, approve, reason);
}

/** The senior regulator's final ruling on a recommendation. */
export function decideRecommendation(id: string, approve: boolean, note: string): { ok: boolean; error?: string } {
  const s0 = getState();
  if (!isSenior(s0)) return { ok: false, error: "Only a senior regulator can give the final approval." };
  const r = s0.rmbRecommendations.find((x) => x.id === id);
  if (!r || r.status !== "Pending") return { ok: false, error: "Already decided." };
  if (approve) {
    const p = r.payload;
    let res: { ok: boolean; error?: string } = { ok: true };
    if (r.kind === "Provisional suspension") doIssueDirective(p as Parameters<typeof doIssueDirective>[0]);
    else if (r.kind === "Quarantine") res = doFreezeLot(String(p.lotId), p.reason as QuarantineReason, String(p.detail));
    else if (r.kind === "Lift suspension") res = doDecideRemediation(String(p.id), true, `${String(p.note)} (recommended by ${r.by})`);
    else res = doDecideReactivation(String(p.id), true);
    if (!res.ok) return res;
  }
  const me = rmbMe(getState());
  const at = Date.now();
  update((s) => ({
    rmbRecommendations: s.rmbRecommendations.map((x) => (x.id === id ? { ...x, status: approve ? ("Approved" as const) : ("Rejected" as const), decision: { by: me.name, at, note } } : x)),
    rmbLog: approve ? s.rmbLog : [logRow(s, "Recommendation rejected", id, r.siteId, me.name, at, note), ...s.rmbLog],
    notices: [rmbNotice(s, `${me.name} ${approve ? "approved" : "rejected"} ${id} (${r.kind.toLowerCase()} at ${siteName(s, r.siteId)})${note ? `: ${note}` : ""}`, "/regulator/reports"), ...s.notices],
  }));
  return { ok: true };
}

/** Senior review of a submitted report: open it, then publish it as official. */
export function startReview(id: string) {
  const me = rmbMe(getState());
  update((s) => ({ fieldInspections: s.fieldInspections.map((x) => (x.id === id && x.report ? { ...x, report: { ...x.report, stage: "Under senior review" as const, reviewer: me.name } } : x)) }));
}

export function publishReport(id: string, note: string): { ok: boolean; error?: string } {
  const s0 = getState();
  if (!isSenior(s0)) return { ok: false, error: "Only a senior regulator can publish a report under review." };
  const fi = s0.fieldInspections.find((x) => x.id === id);
  if (fi && s0.rmbRecommendations.some((r) => r.inspectionId === id && r.status === "Pending")) return { ok: false, error: "Rule on this inspection's pending recommendations first." };
  const me = rmbMe(s0);
  const at = Date.now();
  update((s) => ({
    fieldInspections: s.fieldInspections.map((x) => (x.id === id && x.report ? { ...x, report: { ...x.report, stage: "Published" as const, reviewer: me.name, publishedAt: at, note } } : x)),
    rmbLog: [logRow(s, "Report published", id, fi?.siteId ?? "", me.name, at, note || "Published as the official inspection report."), ...s.rmbLog],
    notices: [minerAlert(s, `RMB published the official report for inspection ${id}.`, "/miner/documents"), ...s.notices],
  }));
  return { ok: true };
}
