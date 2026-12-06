// Warehouse actions and the rules the system runs by itself. People only do
// the physical work and the judgement calls: check seals, weigh, photograph,
// move goods, count, sign handovers, investigate disputes and set rates.
// Everything else (holds, receipts, invoices, reminders, escalation, blocks)
// happens here.

import { fmtNum, parseDate, simHash, today, type AppData } from "./data";
import { getState, nextId, update } from "./store";
import { USD_PER_KG } from "./supplyData";
import {
  ESCALATE_AFTER_DAYS, LONG_STAY_DAYS, PERMISSIONS, TOLERANCE_PCT, WH_AUDIENCE, WH_NAME,
  type CaseKind, type WhAction, type WhCase, type WhLot, type WhRelease, type WhStaff,
} from "./warehouseData";

export * from "./warehouseData";

/* ------------------------------------------------------------- helpers */

export const DAY = 86_400_000;
export const daysSince = (d: string) => Math.max(0, Math.floor((Date.now() - parseDate(d)) / DAY));
export const parseDays = (from: string, to: string) => Math.max(0, Math.round((parseDate(to) - parseDate(from)) / DAY));
export const daysUntil = (d: string) => Math.ceil((parseDate(d) - Date.now()) / DAY);
export const kgFmt = (n: number) => (n >= 1000 ? `${fmtNum(n / 1000, 2)} t` : `${fmtNum(n)} kg`);
export const rwf = (n: number) => `RWF ${fmtNum(Math.round(n))}`;
export const usd = (n: number) => `$${fmtNum(Math.round(n))}`;
export const fmtKgDays = (n: number) => `${fmtNum(n)} kg·days`;
const tx = (seed: string) => { const h = simHash(seed); return `${h.slice(0, 6)}…${h.slice(-4)}`; };

export const me = (s: AppData): WhStaff => s.whStaff.find((x) => x.id === s.whMe) ?? s.whStaff[0];
export const can = (s: AppData, a: WhAction) => PERMISSIONS[a].roles.includes(me(s).role);
/** Throws a friendly error when the current person's role can't do this. */
function guard(a: WhAction) {
  const s = getState();
  if (!can(s, a)) throw new Error(`Your role (${me(s).role}) can't ${PERMISSIONS[a].label.toLowerCase()}.`);
  return me(s).name;
}
export function attempt(fn: () => void): string | undefined {
  try { fn(); } catch (e) { return (e as Error).message; }
}

export const depositorName = (s: AppData, id: string) => s.whDepositors.find((d) => d.id === id)?.name ?? id;
export const usedKg = (s: AppData, bay: string) => s.whLots.filter((l) => l.bay === bay && l.status !== "Released").reduce((n, l) => n + l.kg, 0);
export const bayRoom = (s: AppData, bay: string) => (s.whBays.find((b) => b.id === bay)?.capacityKg ?? 0) - usedKg(s, bay);
export const lotValueUsd = (l: { mineral: string; kg: number }) => (USD_PER_KG[l.mineral] ?? 0) * l.kg;
export const inStore = (s: AppData) => s.whLots.filter((l) => l.status !== "Released");

/** Best bay for a lot: allowed for the mineral and with the most room. */
export function suggestBay(s: AppData, mineral: string, kg: number) {
  return s.whBays
    .filter((b) => b.zone !== "Quarantine" && b.minerals.includes(mineral) && bayRoom(s, b.id) >= kg)
    .sort((a, b) => bayRoom(s, b.id) - bayRoom(s, a.id))[0]?.id;
}
export function checkBay(s: AppData, bay: string, mineral: string, kg: number) {
  const b = s.whBays.find((x) => x.id === bay);
  if (!b) return "Pick a bay.";
  if (!b.minerals.includes(mineral)) return `${b.id} can't hold ${mineral} (${b.zone}).`;
  if (bayRoom(s, bay) < kg) return `${b.id} has room for ${kgFmt(Math.max(0, bayRoom(s, bay)))} only.`;
}

/** Live health of a document from its expiry date. */
export function docState(expires: string) {
  const d = daysUntil(expires);
  return d < 0 ? ("Expired" as const) : d <= 60 ? ("Expiring" as const) : ("Valid" as const);
}
/** Receiving stops while the bonded storage licence is expired. */
export const receivingBlocked = (s: AppData) => s.whDocs.find((d) => d.blocksReceiving && docState(d.expires) === "Expired");

export const lateInbound = (s: AppData) => s.whInbound.filter((i) => i.status === "Expected" && daysUntil(i.eta) < 0);
export const longStay = (s: AppData) => inStore(s).filter((l) => daysSince(l.received) > LONG_STAY_DAYS);
export const openCases = (s: AppData) => s.whCases.filter((c) => c.status === "Open" || c.status === "Investigating");
export const owedBy = (s: AppData, depositorId: string) => s.whInvoices.filter((i) => i.depositorId === depositorId && (i.status === "Unpaid" || i.status === "Overdue")).reduce((n, i) => n + i.amount, 0);

/** Everything that must be true before a lot can leave, with the reason when it isn't. */
export function releaseChecks(s: AppData, r: WhRelease) {
  const lot = s.whLots.find((l) => l.id === r.lotId);
  const receipt = s.whReceipts.find((w) => w.lotId === r.lotId && w.status !== "Released" && w.status !== "Cancelled");
  const holds = s.whCases.filter((c) => c.lotId === r.lotId && (c.status === "Open" || c.status === "Investigating" || c.status === "Escalated"));
  const owed = owedBy(s, r.requestedBy);
  return [
    { key: "owner", label: "Requester owns the lot", ok: !!lot && lot.depositorId === r.requestedBy, why: lot ? `The lot belongs to ${depositorName(s, lot.depositorId)}.` : "The lot isn't in store." },
    { key: "escrow", label: "Buyer's payment released from escrow", ok: r.escrowReleased, why: "The escrow for this sale hasn't been released yet." },
    { key: "hold", label: "No compliance or discrepancy hold", ok: !!lot && holds.length === 0 && lot.status !== "On hold" && lot.status !== "Quarantined", why: holds.length ? `Open case ${holds.map((c) => c.id).join(", ")}.` : "The lot is on hold." },
    { key: "pledge", label: "Warehouse receipt not pledged", ok: receipt?.status !== "Pledged", why: `Receipt ${receipt?.id} is pledged to ${receipt?.lender}.` },
    { key: "fees", label: "Storage fees paid", ok: owed === 0 || !!r.feeOverride, why: `${depositorName(s, r.requestedBy)} owes ${rwf(owed)}.` },
  ];
}

/* ------------------------------------------------------------ logging */

function log(s: AppData, text: string, by: string, href?: string, notify = false, kind: "custody" | "alert" | "payment" | "licence" | "inspection" = "custody"): Partial<AppData> {
  const out: Partial<AppData> = { whActivity: [{ id: nextId(s.whActivity.map((a) => a.id), "WA-", 4), text, date: today(), by, href }, ...s.whActivity] };
  if (notify) out.notices = [{ id: `N-${String(s.notices.length + 1).padStart(4, "0")}`, kind, text, href: href ?? "/warehouse", date: today(), read: false, audience: WH_AUDIENCE }, ...s.notices];
  return out;
}
const lotEvent = (lots: WhLot[], id: string, text: string, by: string, patch: Partial<WhLot> = {}) =>
  lots.map((l) => (l.id === id ? { ...l, ...patch, history: [...l.history, { date: today(), text, by }] } : l));

function openCase(s: AppData, lotId: string, kind: CaseKind, detail: string): WhCase {
  return { id: nextId(s.whCases.map((c) => c.id), "DSC-", 4), lotId, kind, detail, opened: today(), status: "Open", auto: true };
}

/* ----------------------------------------------------------- receiving */

export function receive(inboundId: string, v: { gross: number; tare: number; sealOk: boolean; sealSeen: string; bay: string; photos: string[]; driverSigned: boolean }) {
  const by = guard("receive");
  const s = getState();
  if (receivingBlocked(s)) throw new Error("Receiving is blocked: the bonded storage licence has expired.");
  const inb = s.whInbound.find((i) => i.id === inboundId);
  if (!inb || inb.status !== "Expected") throw new Error("This arrival was already handled.");
  if (!v.driverSigned) throw new Error("The driver must sign the handover.");
  const net = v.gross - v.tare;
  if (net <= 0) throw new Error("Gross weight must be more than the tare.");
  const diffPct = +(((net - inb.dispatchedKg) / inb.dispatchedKg) * 100).toFixed(2);
  const sealOk = v.sealOk && v.sealSeen.trim().toUpperCase() === inb.seal;
  const problem = !sealOk ? "Broken seal" : Math.abs(diffPct) > TOLERANCE_PCT ? "Weight mismatch" : null;
  // A problem lot goes to quarantine, whatever bay was picked.
  const bay = problem ? "Q-01" : v.bay;
  const err = checkBay(s, bay, inb.mineral, net);
  if (err) throw new Error(err);

  update((x) => {
    const lot: WhLot = {
      id: inb.lotId, mineral: inb.mineral, grade: inb.grade, kg: net, depositorId: inb.depositorId, bay, status: problem ? "On hold" : "Available",
      received: today(), seal: inb.seal,
      history: [{ date: today(), text: `Received ${kgFmt(net)} against ${kgFmt(inb.dispatchedKg)} dispatched (${diffPct > 0 ? "+" : ""}${diffPct}%), seal ${sealOk ? "intact" : `NOT matching (${v.sealSeen || "missing"})`}, stored in ${bay}`, by }],
    };
    const cases = problem
      ? [openCase(x, lot.id, problem, problem === "Broken seal" ? `Seal ${v.sealSeen || "missing"} found; ${inb.seal} expected.` : `${kgFmt(net)} weighed against ${kgFmt(inb.dispatchedKg)} dispatched (${diffPct}%, allowed ±${TOLERANCE_PCT}%).`), ...x.whCases]
      : x.whCases;
    const receipt = { id: `WR-${lot.id.replace(/\D/g, "").slice(-4)}`, lotId: lot.id, depositorId: lot.depositorId, kg: net, issued: today(), status: "Active" as const, tx: tx(`${lot.id}${net}`) };
    const text = problem ? `${problem} on ${lot.id} (${diffPct}%). Lot held in quarantine and case opened` : `${lot.id} received: ${kgFmt(net)}, seal intact, stored in ${bay}. Receipt ${receipt.id} issued to ${depositorName(x, lot.depositorId)}`;
    return {
      whInbound: x.whInbound.map((i) => (i.id === inboundId ? { ...i, status: problem ? ("Disputed" as const) : ("Received" as const), receipt: { gross: v.gross, tare: v.tare, net, sealOk, sealSeen: v.sealSeen, bay, photos: v.photos, date: today(), by, diffPct, driverSigned: true } } : i)),
      whLots: [lot, ...x.whLots.filter((l) => l.id !== lot.id)],
      whCases: cases,
      whReceipts: [receipt, ...x.whReceipts],
      ...log(x, text, by, problem ? "/warehouse/discrepancies" : `/warehouse/stock/${lot.id}`, true, problem ? "alert" : "custody"),
    };
  });
  return problem;
}

/* ------------------------------------------------------------- storage */

export function moveLot(lotId: string, bay: string) {
  const by = guard("move");
  const s = getState();
  const lot = s.whLots.find((l) => l.id === lotId)!;
  if (lot.bay === bay) throw new Error("The lot is already in that bay.");
  const err = checkBay(s, bay, lot.mineral, lot.kg);
  if (err) throw new Error(err);
  update((x) => ({ whLots: lotEvent(x.whLots, lotId, `Moved from ${lot.bay} to ${bay}`, by, { bay }), ...log(x, `${lotId} moved from ${lot.bay} to ${bay}`, by, `/warehouse/stock/${lotId}`) }));
}

/* ------------------------------------------------------------ releases */

export function setFeeOverride(id: string, on: boolean) {
  const by = guard("fees");
  update((x) => ({ whReleases: x.whReleases.map((r) => (r.id === id ? { ...r, feeOverride: on } : r)), ...log(x, `Fee block ${on ? "overridden" : "restored"} for ${id}`, by, `/warehouse/releases/${id}`) }));
}

export function release(id: string, v: { kg: number; newSeal: string; transporterSigned: boolean }) {
  const by = guard("release");
  const s = getState();
  const r = s.whReleases.find((x) => x.id === id)!;
  const failed = releaseChecks(s, r).filter((c) => !c.ok);
  if (failed.length) throw new Error(`Blocked: ${failed.map((c) => c.why).join(" ")}`);
  if (!v.transporterSigned) throw new Error("The transporter must sign the handover.");
  if (!/^SL-\d{4,}$/i.test(v.newSeal.trim())) throw new Error("Enter the new seal number (e.g. SL-48901).");
  const lot = s.whLots.find((l) => l.id === r.lotId)!;
  const diff = Math.abs(((v.kg - lot.kg) / lot.kg) * 100);
  if (diff > TOLERANCE_PCT) throw new Error(`The weight (${kgFmt(v.kg)}) differs from stock (${kgFmt(lot.kg)}) by ${diff.toFixed(1)}%. Re-weigh or open a case first.`);
  const seal = v.newSeal.trim().toUpperCase();
  update((x) => ({
    whReleases: x.whReleases.map((y) => (y.id === id ? { ...y, status: "Released" as const, handover: { kg: v.kg, newSeal: seal, date: today(), by, transporterSigned: true } } : y)),
    whLots: lotEvent(x.whLots, lot.id, `Released ${kgFmt(v.kg)} to ${r.transporter} for ${r.destination}, new seal ${seal}`, by, { status: "Released", released: today(), seal }),
    whReceipts: x.whReceipts.map((w) => (w.lotId === lot.id && w.status === "Active" ? { ...w, status: "Released" as const } : w)),
    ...log(x, `${lot.id} released to ${r.transporter} (${r.destination}), new seal ${seal}. Dispatch note issued, receipt closed`, by, `/warehouse/releases/${id}`, true),
  }));
}

export function rejectRelease(id: string, note: string) {
  const by = guard("release");
  update((x) => {
    const r = x.whReleases.find((y) => y.id === id)!;
    return {
      whReleases: x.whReleases.map((y) => (y.id === id ? { ...y, status: "Rejected" as const, note } : y)),
      whLots: x.whLots.map((l) => (l.id === r.lotId && l.status === "Reserved" ? { ...l, status: "Available" as const } : l)),
      ...log(x, `Release ${id} rejected: ${note}`, by, `/warehouse/releases/${id}`, true),
    };
  });
}

/* ---------------------------------------------------- holds and cases */

export function raiseCase(lotId: string, kind: CaseKind, detail: string) {
  const by = me(getState()).name;
  update((x) => ({
    whCases: [{ ...openCase(x, lotId, kind, detail), auto: false }, ...x.whCases],
    whLots: lotEvent(x.whLots, lotId, `Put on hold: ${kind.toLowerCase()}`, by, { status: "On hold" }),
    ...log(x, `${kind} case opened on ${lotId}`, by, "/warehouse/discrepancies", true, "alert"),
  }));
}

export function investigate(id: string, findings: string) {
  const by = guard("resolve");
  update((x) => ({ whCases: x.whCases.map((c) => (c.id === id ? { ...c, status: "Investigating" as const, findings } : c)), ...log(x, `Findings recorded on ${id}`, by, "/warehouse/discrepancies") }));
}

export function resolveCase(id: string, findings: string, acceptKg?: number) {
  const by = guard("resolve");
  update((x) => {
    const c = x.whCases.find((y) => y.id === id)!;
    const others = x.whCases.some((y) => y.id !== id && y.lotId === c.lotId && (y.status === "Open" || y.status === "Investigating" || y.status === "Escalated"));
    const lot = x.whLots.find((l) => l.id === c.lotId);
    const bay = lot && lot.bay === "Q-01" ? suggestBay({ ...x, whLots: x.whLots.filter((l) => l.id !== lot.id) }, lot.mineral, acceptKg ?? lot.kg) ?? lot.bay : lot?.bay;
    return {
      whCases: x.whCases.map((y) => (y.id === id ? { ...y, status: "Resolved" as const, findings, closed: today() } : y)),
      whLots: lot && !others ? lotEvent(x.whLots, lot.id, `Case ${id} resolved${acceptKg ? `, weight accepted at ${kgFmt(acceptKg)}` : ""}; back in stock${bay !== lot.bay ? ` in ${bay}` : ""}`, by, { status: "Available", kg: acceptKg ?? lot.kg, bay }) : x.whLots,
      whReceipts: acceptKg ? x.whReceipts.map((w) => (w.lotId === c.lotId && w.status !== "Released" ? { ...w, kg: acceptKg } : w)) : x.whReceipts,
      whInbound: x.whInbound.map((i) => (i.lotId === c.lotId && i.status === "Disputed" && !others ? { ...i, status: "Received" as const } : i)),
      ...log(x, `Case ${id} on ${c.lotId} resolved`, by, "/warehouse/discrepancies", true),
    };
  });
}

export function escalateCase(id: string, auto = false) {
  const by = auto ? "System" : guard("resolve");
  update((x) => {
    const c = x.whCases.find((y) => y.id === id)!;
    const text = `${WH_NAME}: ${c.kind.toLowerCase()} on ${c.lotId} escalated for review (${c.detail})`;
    return {
      whCases: x.whCases.map((y) => (y.id === id ? { ...y, status: "Escalated" as const } : y)),
      // The auditor sees it in the compliance portal's bell.
      notices: [{ id: `N-${String(x.notices.length + 1).padStart(4, "0")}`, kind: "alert" as const, text, href: "/compliance/cases", date: today(), read: false, audience: "compliance" }, ...x.notices],
      ...log({ ...x, notices: x.notices }, `Case ${id} escalated to the auditor${auto ? ` (open over ${ESCALATE_AFTER_DAYS} days)` : ""}`, by, "/warehouse/discrepancies"),
    };
  });
}

/* --------------------------------------------------------------- counts */

export function scheduleCount(kind: "Full count" | "Spot check", date: string, bays: string[]) {
  const by = guard("count");
  if (!bays.length) throw new Error("Pick at least one bay.");
  update((x) => ({ whCounts: [{ id: nextId(x.whCounts.map((c) => c.id), "CNT-", 4), kind, date, bays, status: "Scheduled" as const, lines: [] }, ...x.whCounts], ...log(x, `${kind} scheduled for ${date} (${bays.join(", ")})`, by, "/warehouse/counts") }));
}

/** The lots to count in a count's bays, with what the records say. */
export const countSheet = (s: AppData, bays: string[]) => inStore(s).filter((l) => bays.includes(l.bay)).map((l) => ({ lotId: l.id, expected: l.kg }));

export function recordCount(id: string, counted: Record<string, number>) {
  const by = guard("count");
  update((x) => {
    const c = x.whCounts.find((y) => y.id === id)!;
    const lines = countSheet(x, c.bays).map((l) => ({ ...l, counted: counted[l.lotId] }));
    if (lines.some((l) => l.counted === undefined || Number.isNaN(l.counted))) throw new Error("Enter a count for every lot.");
    // Every difference becomes a discrepancy case automatically.
    let cases = x.whCases;
    let lots = x.whLots;
    for (const l of lines.filter((y) => y.counted !== y.expected)) {
      const kc = openCase({ ...x, whCases: cases }, l.lotId, "Count variance", `${c.kind} ${id} counted ${kgFmt(l.counted!)} against ${kgFmt(l.expected)} recorded.`);
      cases = [kc, ...cases];
      lots = lotEvent(lots, l.lotId, `Count variance on ${id}: ${kgFmt(l.counted!)} counted`, by, { status: "On hold" });
    }
    const variances = lines.filter((y) => y.counted !== y.expected).length;
    return {
      whCounts: x.whCounts.map((y) => (y.id === id ? { ...y, status: "Counted" as const, lines, countedBy: by } : y)),
      whCases: cases,
      whLots: lots,
      ...log(x, `${c.kind} ${id} recorded: ${lines.length} lots, ${variances ? `${variances} variance${variances > 1 ? "s" : ""} opened as cases` : "no variances"}`, by, "/warehouse/counts", variances > 0, "alert"),
    };
  });
}

export function approveCount(id: string) {
  const by = guard("approveCount");
  const c = getState().whCounts.find((y) => y.id === id)!;
  if (c.countedBy === by) throw new Error("The person who counted can't sign it off. Ask a supervisor.");
  update((x) => ({ whCounts: x.whCounts.map((y) => (y.id === id ? { ...y, status: "Approved" as const, approvedBy: by } : y)), ...log(x, `Count ${id} signed off`, by, "/warehouse/counts") }));
}

/* ------------------------------------------------------------ receipts */

export function pledgeReceipt(id: string, lender: string) {
  const by = me(getState()).name;
  update((x) => ({ whReceipts: x.whReceipts.map((w) => (w.id === id ? { ...w, status: "Pledged" as const, lender } : w)), ...log(x, `Receipt ${id} pledged to ${lender}; release blocked until the loan is repaid`, by, "/warehouse/receipts", true, "payment") }));
}
export function unpledgeReceipt(id: string) {
  const by = me(getState()).name;
  update((x) => ({ whReceipts: x.whReceipts.map((w) => (w.id === id ? { ...w, status: "Active" as const, lender: undefined } : w)), ...log(x, `Pledge on receipt ${id} lifted (loan repaid)`, by, "/warehouse/receipts") }));
}

/* ------------------------------------------------------------- billing */

/** This month's invoices: every depositor's kg in store × 30 days × their rate. */
export function issueInvoices() {
  const by = guard("fees");
  const s = getState();
  const month = new Date().toLocaleString("en-US", { month: "long", year: "numeric" });
  if (s.whInvoices.some((i) => i.month === month)) throw new Error(`Invoices for ${month} are already issued.`);
  update((x) => {
    let ids = x.whInvoices.map((i) => i.id);
    const due = new Date(Date.now() + 30 * DAY);
    const dueStr = due.toLocaleString("en-US", { month: "short", day: "2-digit", year: "numeric" });
    const fresh = x.whDepositors
      .map((d) => {
        const kgDays = inStore(x).filter((l) => l.depositorId === d.id).reduce((n, l) => n + l.kg * Math.min(30, daysSince(l.received) || 1), 0);
        const id = nextId(ids, "INV-", 4);
        ids = [...ids, id];
        return { id, depositorId: d.id, month, kgDays, amount: Math.round(kgDays * d.rateRwf), issued: today(), due: dueStr, status: "Unpaid" as const, reminders: 0 };
      })
      .filter((i) => i.amount > 0);
    return { whInvoices: [...fresh, ...x.whInvoices], ...log(x, `Invoices issued for ${month}: ${fresh.length} depositors, ${rwf(fresh.reduce((n, i) => n + i.amount, 0))}`, by, "/warehouse/billing") };
  });
}
export function markPaid(id: string) {
  const by = me(getState()).name;
  update((x) => ({ whInvoices: x.whInvoices.map((i) => (i.id === id ? { ...i, status: "Paid" as const, paid: today() } : i)), ...log(x, `Payment for ${id} received in the warehouse wallet`, by, "/warehouse/billing", true, "payment") }));
}
export function waive(id: string) {
  const by = guard("fees");
  update((x) => ({ whInvoices: x.whInvoices.map((i) => (i.id === id ? { ...i, status: "Waived" as const } : i)), ...log(x, `${id} waived`, by, "/warehouse/billing") }));
}
export function remind(id: string) {
  const by = me(getState()).name;
  update((x) => {
    const i = x.whInvoices.find((y) => y.id === id)!;
    return { whInvoices: x.whInvoices.map((y) => (y.id === id ? { ...y, reminders: y.reminders + 1 } : y)), ...log(x, `Reminder sent to ${depositorName(x, i.depositorId)} for ${id} (${rwf(i.amount)})`, by, "/warehouse/billing") };
  });
}
export function setRate(depositorId: string, rateRwf: number) {
  const by = guard("fees");
  if (!(rateRwf > 0)) throw new Error("Enter a rate above 0.");
  update((x) => ({ whDepositors: x.whDepositors.map((d) => (d.id === depositorId ? { ...d, rateRwf } : d)), ...log(x, `Storage rate for ${depositorName(x, depositorId)} set to ${rwf(rateRwf)} per kg per day`, by, "/warehouse/depositors") }));
}

/* ------------------------------------------- documents and inspections */

export function renewDoc(id: string, expires: string, file: string) {
  const by = guard("documents");
  if (daysUntil(expires) <= 0) throw new Error("The new expiry date must be in the future.");
  update((x) => ({ whDocs: x.whDocs.map((d) => (d.id === id ? { ...d, expires, file } : d)), ...log(x, `${x.whDocs.find((d) => d.id === id)?.name} renewed until ${expires}`, by, "/warehouse/documents", true, "licence") }));
}
export function completeFinding(inspId: string, fid: string) {
  const by = me(getState()).name;
  update((x) => ({
    whInspections: x.whInspections.map((i) => {
      if (i.id !== inspId) return i;
      const findings = i.findings.map((f) => (f.id === fid ? { ...f, done: true, doneOn: today() } : f));
      return { ...i, findings, status: findings.every((f) => f.done) ? ("Closed" as const) : i.status };
    }),
    ...log(x, `Corrective action done for inspection ${inspId}`, by, "/warehouse/inspections"),
  }));
}

/* ------------------------------------------------------------ insurance */

export function createClaim(lotId: string, reason: string, amountUsd: number, submit: boolean) {
  const by = me(getState()).name;
  update((x) => ({
    whClaims: [{ id: nextId(x.whClaims.map((c) => c.id), "WCL-", 4), lotId, reason, amountUsd, status: submit ? ("Submitted" as const) : ("Draft" as const), created: today() }, ...x.whClaims],
    ...log(x, `Insurance claim ${submit ? "submitted" : "drafted"} for ${lotId} (${usd(amountUsd)})`, by, "/warehouse/insurance", submit, "payment"),
  }));
}
export const submitClaim = (id: string) => update((x) => ({ whClaims: x.whClaims.map((c) => (c.id === id ? { ...c, status: "Submitted" as const } : c)), ...log(x, `Claim ${id} submitted to ${x.whPolicy?.insurer ?? "the insurer"}`, me(x).name, "/warehouse/insurance") }));

/** Records (or replaces) the goods-in-storage policy. `expires` is a yyyy-mm-dd date. */
export function setPolicy(v: { insurer: string; number: string; coverUsd: number; expires: string }) {
  const expires = new Date(`${v.expires}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
  update((x) => ({ whPolicy: { insurer: v.insurer, number: v.number, coverUsd: v.coverUsd, expires }, ...log(x, `Storage policy ${v.number} recorded with ${v.insurer}`, me(x).name, "/warehouse/insurance") }));
}

/* ----------------------------------------------------------------- team */

export function addStaff(v: { name: string; role: WhStaff["role"]; wallet: string; phone: string }) {
  const by = guard("team");
  if (!/^0x[0-9a-f]{6,}/i.test(v.wallet.trim())) throw new Error("Enter the person's wallet address (0x…).");
  update((x) => ({ whStaff: [...x.whStaff, { id: nextId(x.whStaff.map((m) => m.id), "ST-", 2), ...v, active: true, added: today() }], ...log(x, `${v.name} added as ${v.role}`, by, "/warehouse/team") }));
}
export function setStaff(id: string, patch: Partial<WhStaff>) {
  const by = guard("team");
  const s = getState();
  if (id === s.whMe && (patch.active === false || (patch.role && patch.role !== "Manager"))) throw new Error("You can't remove or demote yourself.");
  update((x) => ({ whStaff: x.whStaff.map((m) => (m.id === id ? { ...m, ...patch } : m)), ...log(x, `${x.whStaff.find((m) => m.id === id)?.name}: ${patch.active === false ? "removed" : `role set to ${patch.role}`}`, by, "/warehouse/team") }));
}
export const viewAs = (id: string) => update(() => ({ whMe: id }));

/* ------------------------------------------- the rules that run alone */

/**
 * Runs on every visit and every minute: escalates stale cases, marks overdue
 * invoices, and sends the expiry reminders (60, 30 and 7 days ahead) once.
 */
export function runWarehouseRules() {
  const s = getState();
  for (const c of s.whCases.filter((y) => y.status === "Open" && daysSince(y.opened) > ESCALATE_AFTER_DAYS)) escalateCase(c.id, true);
  const overdue = s.whInvoices.filter((i) => i.status === "Unpaid" && daysUntil(i.due) < 0);
  if (overdue.length) update((x) => ({ whInvoices: x.whInvoices.map((i) => (overdue.some((o) => o.id === i.id) ? { ...i, status: "Overdue" as const } : i)) }));
  for (const d of s.whDocs) {
    const left = daysUntil(d.expires);
    const step = [7, 30, 60].find((n) => left <= n && left >= 0);
    const text = left < 0 ? `${d.name} has expired${d.blocksReceiving ? ": receiving is blocked until it's renewed" : ""}` : step ? `${d.name} expires in ${left} day${left === 1 ? "" : "s"} (${d.expires})` : "";
    if (text && !getState().notices.some((n) => n.audience === WH_AUDIENCE && n.text.startsWith(`${d.name} ${left < 0 ? "has expired" : "expires"}`) && (left < 0 || n.text.includes(`(${d.expires})`)) && noticeStep(n.text) === (step ?? -1)))
      update((x) => ({ notices: [{ id: `N-${String(x.notices.length + 1).padStart(4, "0")}`, kind: "licence" as const, text, href: "/warehouse/documents", date: today(), read: false, audience: WH_AUDIENCE }, ...x.notices] }));
  }
}
/** Which reminder band (60/30/7) a notice belongs to, so each is sent once. */
function noticeStep(text: string) {
  const m = text.match(/expires in (\d+) day/);
  if (!m) return -1;
  const n = Number(m[1]);
  return [7, 30, 60].find((x) => n <= x) ?? -1;
}
