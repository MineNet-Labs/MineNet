// Group cover for mine workers and goods-in-transit certificates: the insurer side of
// the workforce and transport flows.
//
// Rules (MineNet insurance policy):
// - HQ approves a new worker → a cover request reaches the insurer automatically. An
//   active worker with no cover record IS that request, so hires made anywhere in the
//   app show up without extra wiring. Until the insurer activates cover, the worker's
//   QR badge stays blocked for underground entry.
// - HQ offboards a worker (status Inactive) → cover ends at the end of the billing
//   cycle (month end) and the worker drops out of premium billing after it.
// - A safety incident at a site lets the insurer check QR attendance and the anchored
//   HSE log for that day during a claim investigation.
// - A transporter starts a trip → a Cargo-in-Transit cover certificate is issued for
//   the waybill and closes when the cargo is delivered.

import { simHash, today, type AppData, type Worker } from "./data";
import { referenceUsdPerKg } from "./domain";
import { nextId, update } from "./store";
import { stageOf, tripsOf, type Trip } from "./transport";
import { insurerNotice } from "./insurer";
import { GROUP_INSURER, type PremiumInvoice, type WorkerCover } from "./coverData";

export * from "./coverData";

/** Monthly worker premium (RWF): underground roles carry more risk. */
export const UNDERGROUND = new Set(["Miner", "Loader", "Driller", "Blaster"]);
export const workerPremium = (w: Worker) => (UNDERGROUND.has(w.category) ? 4500 : 2500);
/** Transit premium: share of the cargo's sum insured, per trip. */
export const TRANSIT_RATE = 0.0015;

const monthEnd = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
};

/* ------------------------------------------------------------- workers */

/** A worker's cover as the insurer and the gate see it. */
export function coverOf(s: AppData, w: Worker): WorkerCover {
  const rec = s.workerCovers.find((c) => c.workerId === w.id);
  if (!rec) {
    // No record: an active worker is an open cover request (sent when HQ approved the hire).
    return w.status === "Active" ? { workerId: w.id, insurerId: GROUP_INSURER, status: "Requested", requested: w.joined } : { workerId: w.id, insurerId: GROUP_INSURER, status: "Ended", requested: w.joined };
  }
  // Offboarded while covered: cover runs to the end of the billing cycle.
  if (w.status === "Inactive" && rec.status === "Active") return { ...rec, status: "Ending", endsOn: monthEnd() };
  return rec;
}

/** Underground entry needs active cover (QR badge unlocked). */
export const undergroundCleared = (s: AppData, w: Worker) => coverOf(s, w).status === "Active";

export const coverRequests = (s: AppData, insurerId = GROUP_INSURER) => s.workers.filter((w) => coverOf(s, w).status === "Requested" && insurerId === GROUP_INSURER);
/** Workers billed this cycle: active cover, plus offboarded workers until month end. */
export const billedWorkers = (s: AppData) => s.workers.filter((w) => ["Active", "Ending"].includes(coverOf(s, w).status));

export function decideCover(workerIds: string[], activate: boolean, note?: string) {
  update((s) => {
    const ids = new Set(workerIds);
    const kept = s.workerCovers.filter((c) => !ids.has(c.workerId));
    const added: WorkerCover[] = s.workers
      .filter((w) => ids.has(w.id))
      .map((w) => ({ workerId: w.id, insurerId: GROUP_INSURER, status: activate ? "Active" : "Declined", requested: coverOf(s, w).requested, activated: activate ? today() : undefined, note }));
    const names = s.workers.filter((w) => ids.has(w.id)).map((w) => w.name);
    const msg = activate ? `Insurance cover active for ${names.join(", ")}: QR badge unlocked for underground entry.` : `Insurance cover declined for ${names.join(", ")}${note ? `: ${note}` : ""}. Underground entry stays blocked.`;
    return {
      workerCovers: [...added, ...kept],
      notices: [{ id: `N-${String(s.notices.length + 1).padStart(4, "0")}`, kind: "finance" as const, text: msg, href: "/miner/workers", date: today(), read: false }, ...s.notices],
    };
  });
}

/* ------------------------------------------------------- transit cover */

export type TransitCert = { id: string; tripId: string; waybill: string; lotId: string; mineral: string; route: string; plate: string; sumInsuredUsd: number; premiumUsd: number; issued: number; status: "Active" | "Closed"; insurerId: string };

/** One certificate per trip, issued at pickup and closed on delivery (Transporter Starts High-Value Trip). */
export function transitCertOf(s: AppData, t: Trip): TransitCert | null {
  if (!t.pickedUp) return null;
  const sum = Math.round(t.grossKg * referenceUsdPerKg(t.mineral));
  return {
    id: `GIT-${t.id.replace(/\D+/g, "")}`,
    tripId: t.id,
    waybill: t.waybill,
    lotId: t.lotId,
    mineral: t.mineral,
    route: `${t.pickup.name} → ${t.dropoff.name}`,
    plate: t.plate,
    sumInsuredUsd: sum,
    premiumUsd: Math.round(sum * TRANSIT_RATE),
    issued: t.pickedUp.at,
    status: stageOf(t) === "Delivered" ? "Closed" : "Active",
    insurerId: GROUP_INSURER,
  };
}
export const transitCerts = (s: AppData) => tripsOf(s).map((t) => transitCertOf(s, t)).filter((c): c is TransitCert => !!c);

/* ------------------------------------------------------------- claims */

/** Incidents that may lead to a claim: injuries at a site, and damage or attacks in transit. */
export function claimableIncidents(s: AppData) {
  const safety = s.incidents.filter((i) => i.injured > 0 || i.severity === "High").map((i) => ({ key: i.id, source: "Safety" as const, id: i.id, title: `${i.kind} · ${i.severity}`, where: i.siteId, date: i.date, detail: i.description, injured: i.injured }));
  const transit = s.transportIncidents.filter((i) => i.kind !== "Breakdown or road blockage").map((i) => ({ key: i.id, source: "Transit" as const, id: i.id, title: i.kind, where: i.tripId, date: new Date(i.at).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }), detail: i.note, injured: 0 }));
  return [...safety, ...transit];
}

/** What the insurer can verify for a site incident: QR attendance that day and the anchored HSE log. */
export function dutyEvidence(s: AppData, siteId: string, date: string) {
  const day = new Date(date);
  const iso = Number.isNaN(day.getTime()) ? "" : `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
  const ids = new Set(s.workers.filter((w) => w.siteId === siteId).map((w) => w.id));
  const present = s.attendance.filter((a) => ids.has(a.workerId) && a.date === iso && (a.status === "Present" || a.status === "Half day")).length;
  return { present, onRoster: ids.size, hseHash: simHash(`hse|${siteId}|${date}`) };
}

export function openIncidentClaim(source: "Safety" | "Transit", incidentId: string) {
  update((s) => {
    const id = nextId(s.incidentClaims.map((c) => c.id), "ICL-", 4);
    return {
      incidentClaims: [{ id, source, incidentId, insurerId: GROUP_INSURER, opened: today(), status: "Under review" as const, currency: source === "Safety" ? ("RWF" as const) : ("USD" as const) }, ...s.incidentClaims],
      notices: [insurerNotice(s, GROUP_INSURER, "finance", `Claim ${id} opened for incident ${incidentId}`, "/insurer/claims"), ...s.notices],
    };
  });
}

export function decideIncidentClaim(id: string, approve: boolean, note: string, amount?: number) {
  update((s) => ({ incidentClaims: s.incidentClaims.map((c) => (c.id === id ? { ...c, status: approve ? "Approved" : "Rejected", note, amount: approve ? amount : undefined } : c)) }));
}

/* ------------------------------------------------------------ billing */

export function currentBill(s: AppData) {
  const workers = billedWorkers(s);
  const monthAgo = Date.now() - 30 * 86_400_000;
  const certs = transitCerts(s).filter((c) => c.issued > monthAgo);
  const lots = s.policies.filter((p) => p.insurerId === GROUP_INSURER && p.status === "Active");
  const lotPremiumUsd = lots.filter((p) => p.currency === "USD").reduce((n, p) => n + p.premium, 0);
  return {
    month: new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" }),
    workers,
    workerPremiumRwf: workers.reduce((n, w) => n + workerPremium(w), 0),
    certs,
    transitPremiumUsd: certs.reduce((n, c) => n + c.premiumUsd, 0),
    lots,
    lotPremiumUsd,
  };
}

export function issueInvoice() {
  update((s) => {
    const b = currentBill(s);
    if (s.premiumInvoices.some((i) => i.month === b.month)) return {};
    const id = nextId(s.premiumInvoices.map((i) => i.id), "PRM-", 4);
    const inv: PremiumInvoice = { id, insurerId: GROUP_INSURER, month: b.month, workers: b.workers.length, workerPremiumRwf: b.workerPremiumRwf, transits: b.certs.length, transitPremiumUsd: b.transitPremiumUsd, lotPremiumUsd: b.lotPremiumUsd, issued: today(), status: "Issued" };
    return {
      premiumInvoices: [inv, ...s.premiumInvoices],
      notices: [{ id: `N-${String(s.notices.length + 1).padStart(4, "0")}`, kind: "finance" as const, text: `Premium invoice ${id} for ${b.month}: ${b.workers.length} insured workers and ${b.certs.length} transit certificates`, href: "/miner/insurance", date: today(), read: false }, ...s.notices],
    };
  });
}

export function markInvoicePaid(id: string) {
  update((s) => ({ premiumInvoices: s.premiumInvoices.map((i) => (i.id === id ? { ...i, status: "Paid", paid: today() } : i)) }));
}
