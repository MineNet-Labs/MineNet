// Compliance & oversight actions. Each decision writes an activity line,
// and failures (a failed inspection, a rejected record) open a case so
// nothing is lost between teams.
import { today, type AppData } from "./data";
import { getState, nextId, update } from "./store";
import type { CaseStatus, CoArea, CoActivity, CoCase, CoDoc, CoInspection, Facility, FacilityStatus, Priority, Verification } from "./complianceData";

export * from "./complianceData";

export const CO_AUDIENCE = "compliance";
/** The signed-in compliance officer (shown in the topbar and on records). */
export const ME = "Compliance officer";
const stamp = () => `${today()} · ${new Date().toTimeString().slice(0, 5)}`;

function log(s: AppData, area: CoArea, text: string, tag: CoActivity["tag"], notify = false): Partial<AppData> {
  const out: Partial<AppData> = { coActivity: [{ id: nextId(s.coActivity.map((a) => a.id), "CA-", 4), area, text, actor: ME, date: stamp(), tag }, ...s.coActivity] };
  if (notify) out.notices = [{ id: `N-${String(s.notices.length + 1).padStart(4, "0")}`, kind: "alert", text, href: "/compliance/cases", date: today(), read: false, audience: CO_AUDIENCE }, ...s.notices];
  return out;
}

export const facilityName = (s: AppData, id: string) => s.facilities.find((f) => f.id === id)?.name ?? id;

/** Opens a case; returns its id. */
export function openCase(s: AppData, v: { ref: string; issue: string; responsible: string; severity: Priority; stage: CoCase["stage"]; note?: string }): { id: string; patch: Partial<AppData> } {
  const id = nextId(s.cases.map((c) => c.id), "CC-2026-", 4);
  const c: CoCase = { id, ref: v.ref, issue: v.issue, responsible: v.responsible, opened: today(), age: "just now", status: v.severity === "High" ? "Action Required" : "Pending Review", severity: v.severity, stage: v.stage, notes: v.note ? [{ by: ME, date: today(), text: v.note }] : [] };
  return { id, patch: { cases: [c, ...s.cases], ...log(s, "case", `Opened case ${id} on ${v.ref}: ${v.issue}`, "Flagged", v.severity === "High") } };
}

export function createCase(v: Parameters<typeof openCase>[1]) {
  let id = "";
  update((s) => {
    const r = openCase(s, v);
    id = r.id;
    return r.patch;
  });
  return id;
}

/* ---------------------------------------------------------- inspections */

export function scheduleInspection(v: Omit<CoInspection, "id" | "status">) {
  const s = getState();
  const id = nextId(s.coInspections.map((i) => i.id), "INSP-2025-", 4);
  update((x) => ({ coInspections: [{ ...v, id, status: "Scheduled" as const }, ...x.coInspections], ...log(x, "inspection", `${v.type} ${id} scheduled at ${facilityName(x, v.facilityId)} for ${v.due}`, "Info") }));
  return id;
}

export function setInspection(i: CoInspection, patch: Partial<CoInspection>, text: string) {
  update((s) => ({ coInspections: s.coInspections.map((x) => (x.id === i.id ? { ...x, ...patch } : x)), ...log(s, "inspection", text, "Info") }));
}

/** Records the result; a failure opens a case on the facility and flags it for review. */
export function completeInspection(i: CoInspection, result: "Pass" | "Fail", findings: string) {
  update((s) => {
    const base: Partial<AppData> = {
      coInspections: s.coInspections.map((x) => (x.id === i.id ? { ...x, status: "Completed" as const, result, findings, completed: today() } : x)),
      facilities: s.facilities.map((f) => (f.id === i.facilityId ? { ...f, lastAudit: today(), compliance: result === "Pass" ? f.compliance === "Non-Compliant" ? "Requires Attention" : f.compliance : "Non-Compliant", status: result === "Fail" ? ("Under Review" as const) : f.status } : f)),
      ...log(s, "inspection", `Inspection ${i.id} completed at ${facilityName(s, i.facilityId)}: ${result}`, result === "Pass" ? "Completed" : "Flagged"),
    };
    if (result === "Pass") return base;
    const merged = { ...s, ...base } as AppData;
    return { ...base, ...openCase(merged, { ref: i.facilityId, issue: `${i.type} failed at ${facilityName(s, i.facilityId)}`, responsible: "Facility Manager", severity: "High", stage: "Processing", note: findings }).patch };
  });
}

/* --------------------------------------------------------- verification */

export function setVerification(v: Verification, patch: Partial<Verification>) {
  update((s) => ({ verifications: s.verifications.map((x) => (x.id === v.id ? { ...x, ...patch } : x)) }));
}

export function decideVerification(v: Verification, approve: boolean, note: string) {
  update((s) => {
    const base: Partial<AppData> = {
      verifications: s.verifications.map((x) => (x.id === v.id ? { ...x, status: approve ? ("Approved" as const) : ("Rejected" as const), note, decided: today() } : x)),
      ...log(s, "verification", `${v.type} for ${v.ref} ${approve ? "approved" : "rejected"}`, approve ? "Approved" : "Flagged"),
    };
    if (approve) return base;
    const merged = { ...s, ...base } as AppData;
    return { ...base, ...openCase(merged, { ref: v.ref, issue: `${v.type} rejected: ${note}`, responsible: v.submittedBy, severity: v.priority, stage: v.ref.startsWith("EXP") ? "Export" : v.ref.startsWith("BATCH") ? "Processing" : "Mining Origin", note }).patch };
  });
}

export function submitVerification(v: Omit<Verification, "id" | "status" | "checks" | "submitted">) {
  const s = getState();
  const id = nextId(s.verifications.map((x) => x.id), "VER-2025-", 4);
  update((x) => ({
    verifications: [{ ...v, id, status: "Pending" as const, submitted: today(), checks: ["Issuer and signature match the register", "Lot ID, weight and grade match the passport", "Dates are valid and not expired", "No duplicate submission for this lot"].map((label) => ({ label })) }, ...x.verifications],
    ...log(x, "verification", `${v.type} for ${v.ref} added to the queue`, "Pending"),
  }));
  return id;
}

/* ---------------------------------------------------------------- cases */

export function setCase(c: CoCase, status: CaseStatus, note?: string) {
  update((s) => ({
    cases: s.cases.map((x) => (x.id === c.id ? { ...x, status, notes: note ? [...x.notes, { by: ME, date: today(), text: note }] : x.notes } : x)),
    ...log(s, "case", `${status === "Closed" ? "Closed" : status === "Resolved" ? "Resolved" : status === "Escalated" ? "Escalated" : "Updated"} case ${c.id}`, status === "Closed" || status === "Resolved" ? "Completed" : status === "Escalated" ? "Flagged" : "Review", status === "Escalated"),
  }));
}

export function addCaseNote(c: CoCase, text: string) {
  update((s) => ({ cases: s.cases.map((x) => (x.id === c.id ? { ...x, notes: [...x.notes, { by: ME, date: today(), text }] } : x)) }));
}

/* ---------------------------------------------------------- facilities */

export function registerFacility(v: Omit<Facility, "id" | "status" | "compliance" | "lastAudit">) {
  const s = getState();
  const id = nextId(s.facilities.map((f) => f.id), "FAC-", 3);
  update((x) => ({ facilities: [...x.facilities, { ...v, id, status: "Under Review" as const, compliance: "Requires Attention" as const, lastAudit: "—" }], ...log(x, "site", `New facility registered: ${v.name}`, "Info") }));
  return id;
}

export function setFacilityStatus(f: Facility, status: FacilityStatus, reason: string) {
  update((s) => ({ facilities: s.facilities.map((x) => (x.id === f.id ? { ...x, status } : x)), ...log(s, "site", `${f.name} ${status === "Suspended" ? "suspended" : status === "Operational" ? "cleared to operate" : "put under review"}: ${reason}`, status === "Suspended" ? "Flagged" : "Review", status === "Suspended") }));
}

/* ------------------------------------------------------------ documents */

export function uploadDoc(v: Omit<CoDoc, "id" | "status" | "date" | "uploadedBy">) {
  const s = getState();
  const id = nextId(s.coDocs.map((d) => d.id), "CD-", 4);
  update((x) => ({ coDocs: [{ ...v, id, status: "Pending Review" as const, date: today(), uploadedBy: ME }, ...x.coDocs], ...log(x, "document", `${v.name} uploaded`, "Pending") }));
  return id;
}

export function setDoc(d: CoDoc, patch: Partial<CoDoc>, text: string) {
  update((s) => ({ coDocs: s.coDocs.map((x) => (x.id === d.id ? { ...x, ...patch } : x)), ...log(s, "document", text, patch.status === "Verified" ? "Verified" : "Info") }));
}

/** Days until a date (negative when past). */
export const daysLeft = (date?: string) => (date ? Math.round((Date.parse(date) - Date.now()) / 86_400_000) : Infinity);
