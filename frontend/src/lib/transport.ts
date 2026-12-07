// Transporter actions: the driver's side of a Transport handover.
//
// Custody (shared with the miner portal's `transfers`):
//   Confirmation 1 · HQ release   → the handover exists (the owner created or approved it)
//   Confirmation 2 · site dispatch → transfer.senderConfirmed (the site manager released it at the gate)
//   Pickup                         → transfer.receiverConfirmed, status "In transit" (custody to the transporter)
//   Delivery                       → the receiving officer confirms, status "Delivered" (custody released)
// Protocol mapping: pickup is the DeliveryManager handover signed by the driver and plate locked at
// dispatch (`dispatch` stores the plate and a driver hash); GPS pings, incidents and the proof of
// delivery are Web2 records whose hashes are anchored.
//
// Guardrails enforced here, not only in the UI:
// - Trips are never created by the transporter; they come from `transfers` and the seeded dispatches.
// - Only the trip's driver, in the trip's vehicle, can sign the pickup.
// - Trips carry no commercial terms (no price, contract value or royalty).

import { makeEvent, makeNotice, siteManagerOf } from "./domain";
import { simHash, type AppData, type Notice } from "./data";
import type { Transfer } from "./chain";
import { getState, nextId, update } from "./store";
import { CO_AUDIENCE } from "./compliance";
import { INTERNAL_AUDITOR } from "./inspectorData";
import { HAULIER_ID, OFF_ROUTE_KM, PLACES, SILENT_MIN, TRANSPORT_AUDIENCE, type Driver, type IncidentKind, type Place, type Ping, type Trip, type TransportIncident } from "./transportData";

export * from "./transportData";

/** Stands in for the signed-in user before any driver is added (the fleet owner). */
const NO_DRIVER: Driver = { id: "", name: "Fleet owner", licence: "", licenceClass: "", phone: "", partyId: HAULIER_ID, plate: "", nationalId: "", licenceExpires: "" };
export const driverMe = (s: AppData): Driver => s.drivers.find((d) => d.id === s.driverSessionId) ?? s.drivers[0] ?? NO_DRIVER;
export const haulier = (s: AppData) => s.parties.find((p) => p.id === HAULIER_ID);
export const driverName = (s: AppData, id: string) => s.drivers.find((d) => d.id === id)?.name ?? "Unassigned";

/* ------------------------------------------------------------------ stages */

export type TripStage = "Awaiting release" | "Ready for pickup" | "In transit" | "Arrived" | "Delivered";
export function stageOf(t: Trip): TripStage {
  if (t.delivered) return "Delivered";
  if (t.arrived) return "Arrived";
  if (t.pickedUp) return "In transit";
  if (t.hqRelease && t.siteDispatch) return "Ready for pickup";
  return "Awaiting release";
}
export const isActive = (t: Trip) => !t.delivered;

/* ------------------------------------------------------------- trip list */

const ROUTES: Record<string, Place[]> = {
  nyabihu: [PLACES.mukamira, PLACES.musanze, PLACES.base, PLACES.nyirangarama, PLACES.shyorongi, PLACES.nyabugogo],
  musanze: [PLACES.base, PLACES.nyirangarama, PLACES.shyorongi, PLACES.nyabugogo],
  gatumba: [PLACES.ngororero, PLACES.muhanga, PLACES.kamonyi, PLACES.nyamirambo],
};

function dropFor(to: string): Trip["dropoff"] {
  const t = to.toLowerCase();
  if (t.includes("airport")) return { ...PLACES.airport, name: to, kind: "Airport cargo" };
  if (t.includes("dry port") || t.includes("masaka")) return { ...PLACES.dryPort, name: to, kind: "Customs dry port" };
  if (t.includes("warehouse")) return { ...PLACES.hqWarehouse, name: to, kind: "HQ warehouse" };
  return { ...PLACES.hqWarehouse, name: to, kind: "Buyer facility" };
}

/** A trip for a Transport handover made in the miner portal that has no trip record yet. */
function fromTransfer(s: AppData, x: Transfer): Trip | null {
  const lot = s.lots.find((l) => l.id === x.lotId);
  if (!lot) return null;
  const site = s.sites.find((v) => v.id === lot.siteId);
  const atGate = !!site && x.from === site.name;
  const created = Date.parse(x.created) || Date.now();
  const driver = s.drivers.find((d) => d.plate === x.vehicle);
  const units = Math.max(1, Math.ceil(lot.quantityKg / 50));
  const n = x.id.replace(/\D+/g, "");
  return {
    id: `TRP-${n}`,
    waybill: `WAY-${new Date(created).getFullYear()}-${n}`,
    transferId: x.id,
    lotId: lot.id,
    mineral: lot.mineral,
    units,
    packaging: "bags",
    grossKg: Math.round(lot.quantityKg * 1.02 * 10) / 10,
    tags: [],
    seal: x.seal,
    pickup: { name: atGate ? `${x.from} site gate` : x.from, lat: site?.lat ?? PLACES.hqWarehouse.lat, lng: site?.lng ?? PLACES.hqWarehouse.lng, kind: atGate ? "Mine site gate" : "HQ warehouse" },
    dropoff: dropFor(x.to),
    route: (site && ROUTES[site.id]) ?? [],
    partyId: x.partyId,
    driverId: driver?.id ?? "",
    plate: x.vehicle ?? "",
    assignedBy: x.senderBy ?? "Company HQ",
    hqRelease: { at: created, by: "Company HQ" },
    siteDispatch: x.senderConfirmed ? { at: created, by: x.senderBy ?? "Site manager" } : undefined,
    eta: created + 8 * 3_600_000,
    pings: [],
    ...(x.status === "In transit" || x.status === "Delivered"
      ? { pickedUp: { at: created, driverId: driver?.id ?? "", plate: x.vehicle ?? "", bagsCounted: units, sealsIntact: true, tagsScanned: [], waybillScanned: "manual" as const, lat: site?.lat ?? 0, lng: site?.lng ?? 0, txHash: simHash(`haul|${x.id}|pickup`) } }
      : {}),
    ...(x.status === "Delivered" ? { delivered: { at: created, receiver: x.to, receiverOrg: x.to, bagsReceived: units, kgReceived: lot.quantityKg, podId: `POD-${n}`, txHash: simHash(`haul|${x.id}|pod`) } } : {}),
  };
}

/** Every trip of this haulier: stored trips plus handovers from the miner portal not yet on a trip. */
export function tripsOf(s: AppData): Trip[] {
  const known = new Set(s.trips.map((t) => t.transferId).filter(Boolean));
  const derived = s.transfers
    .filter((x) => x.kind === "Transport" && x.partyId === HAULIER_ID && x.status !== "Cancelled" && x.status !== "Stored" && !known.has(x.id))
    .map((x) => fromTransfer(s, x))
    .filter((t): t is Trip => !!t);
  return [...s.trips, ...derived];
}

/** Store a derived trip so it can be updated. */
function ensureTrip(s: AppData, id: string): Trip[] {
  if (s.trips.some((t) => t.id === id)) return s.trips;
  const t = tripsOf(s).find((x) => x.id === id);
  return t ? [t, ...s.trips] : s.trips;
}

/* -------------------------------------------------------------- geography */

export function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

/** The whole path: pickup, checkpoints, drop-off. */
export const pathOf = (t: Trip): Place[] => [t.pickup, ...t.route, t.dropoff];

export function nearest(t: Trip, pos: { lat: number; lng: number }) {
  return pathOf(t)
    .map((p) => ({ place: p, km: km(p, pos) }))
    .sort((a, b) => a.km - b.km)[0];
}

/** Checkpoints passed so far (a check-in within 3 km), by index in the path. */
export function reached(t: Trip): Set<number> {
  const path = pathOf(t);
  const out = new Set<number>();
  if (t.pickedUp) out.add(0);
  for (const p of t.pings) path.forEach((pt, i) => km(pt, p) < 3 && out.add(i));
  if (t.arrived) out.add(path.length - 1);
  return out;
}

/** Minutes since the last position while in transit. */
export function silentMinutes(t: Trip): number | null {
  if (stageOf(t) !== "In transit") return null;
  const last = Math.max(t.pickedUp?.at ?? 0, ...t.pings.map((p) => p.at));
  return Math.round((Date.now() - last) / 60_000);
}
export const isSilent = (t: Trip) => (silentMinutes(t) ?? 0) > SILENT_MIN;
/** Current time, read in one place (pages render client-only; seed times are relative). */
export const nowMs = () => Date.now();

/* --------------------------------------------------------------- plumbing */

type Result = { ok: boolean; error?: string };
const minerNotice = (s: AppData, text: string, lotId: string): Notice => makeNotice(s, "custody", text, `/miner/mineral-lots/${lotId}`);
const auditNotice = (s: AppData, text: string): Notice => ({ ...makeNotice(s, "custody", text, "/compliance"), audience: CO_AUDIENCE });
const selfNotice = (s: AppData, text: string, href: string): Notice => ({ ...makeNotice(s, "custody", text, href), audience: TRANSPORT_AUDIENCE });

function patchTrip(s: AppData, id: string, fn: (t: Trip) => Trip): Trip[] {
  return ensureTrip(s, id).map((t) => (t.id === id ? fn(t) : t));
}

function patchTransfer(s: AppData, transferId: string | undefined, patch: Partial<Transfer>) {
  return transferId ? s.transfers.map((x) => (x.id === transferId ? { ...x, ...patch } : x)) : s.transfers;
}

export type Position = { lat: number; lng: number; accuracyM: number; source: "gps" | "demo" };

/* ------------------------------------------------------------------ pickup */

/** Why this driver may not sign the pickup, or null when they may. */
export function pickupLock(s: AppData, t: Trip): string | null {
  const me = driverMe(s);
  const stage = stageOf(t);
  if (s.transportRole === "Dispatcher" && stage === "Ready for pickup") return "Dispatchers cannot sign a pickup. The driver locked to this trip signs it at the gate.";
  if (stage === "Awaiting release") return !t.hqRelease ? "Waiting for Confirmation 1: HQ has not released this movement." : "Waiting for Confirmation 2: the site has not released the cargo at the gate.";
  if (stage !== "Ready for pickup") return "This trip has already been picked up.";
  if (!t.driverId) return "No driver is assigned to this trip yet. HQ logistics must assign one; transporters cannot assign themselves.";
  if (t.driverId !== me.id) return `Locked to ${driverName(s, t.driverId)} (${t.driverId}). Only the driver registered at dispatch can sign the pickup.`;
  return null;
}

export function acceptPickup(tripId: string, v: { plate: string; bagsCounted: number; sealsIntact: boolean; tagsScanned: string[]; waybillScanned: "camera" | "manual" | "demo"; pos: Position }): Result {
  const s0 = getState();
  const t = tripsOf(s0).find((x) => x.id === tripId);
  if (!t) return { ok: false, error: "Trip not found." };
  const lock = pickupLock(s0, t);
  if (lock) return { ok: false, error: lock };
  if (v.plate.replace(/\s+/g, "").toUpperCase() !== t.plate.replace(/\s+/g, "").toUpperCase()) return { ok: false, error: `Plate mismatch: this trip is locked to ${t.plate}.` };
  if (v.bagsCounted !== t.units) return { ok: false, error: `Count is ${v.bagsCounted}, the waybill says ${t.units}. Do not accept: report it to HQ.` };
  if (!v.sealsIntact) return { ok: false, error: "A seal is not intact. Do not accept: report a broken seal instead." };
  const me = driverMe(s0);
  const at = Date.now();
  const party = haulier(s0);
  update((s) => {
    const first = nearest(t, v.pos);
    const ping: Ping = { id: `PG-${tripId.slice(4)}-${t.pings.length + 1}`, at, place: t.pickup.name, lat: v.pos.lat, lng: v.pos.lng, accuracyM: v.pos.accuracyM, kind: "checkpoint", synced: true, source: v.pos.source, offRoute: first.km > OFF_ROUTE_KM };
    return {
      trips: patchTrip(s, tripId, (x) => ({
        ...x,
        pickedUp: { at, driverId: me.id, plate: t.plate, bagsCounted: v.bagsCounted, sealsIntact: true, tagsScanned: v.tagsScanned, waybillScanned: v.waybillScanned, lat: v.pos.lat, lng: v.pos.lng, txHash: simHash(`haul|${tripId}|pickup|${at}`) },
        pings: [ping, ...x.pings],
      })),
      transfers: patchTransfer(s, t.transferId, { receiverConfirmed: true, status: "In transit" }),
      events: [makeEvent(s, t.lotId, "Handover", party?.name ?? "Transporter", "Transporter", `Custody to ${party?.name ?? "transporter"} · ${t.plate} · driver ${me.name} · ${t.units} ${t.packaging}, seal ${t.seal} intact`), ...s.events],
      notices: [minerNotice(s, `${t.lotId} picked up at ${t.pickup.name} by ${me.name} (${t.plate}). Waybill ${t.waybill} in transit.`, t.lotId), ...s.notices],
    };
  });
  return { ok: true };
}

/* ------------------------------------------------------------- in transit */

/** Record a position. Offline, it waits in the phone's cache (synced: false) until signal returns. */
export function checkIn(tripId: string, pos: Position, online: boolean, kind: Ping["kind"] = "checkpoint"): Result & { offRoute?: boolean; place?: string } {
  const s0 = getState();
  const t = tripsOf(s0).find((x) => x.id === tripId);
  if (!t || stageOf(t) !== "In transit") return { ok: false, error: "Only a trip in transit can check in." };
  const near = nearest(t, pos);
  const offRoute = near.km > OFF_ROUTE_KM;
  const place = offRoute ? `Off route · ${near.km.toFixed(1)} km from ${near.place.name}` : near.place.name;
  const at = Date.now();
  update((s) => ({
    trips: patchTrip(s, tripId, (x) => ({ ...x, pings: [{ id: `PG-${tripId.slice(4)}-${x.pings.length + 1}`, at, place, lat: pos.lat, lng: pos.lng, accuracyM: pos.accuracyM, kind, synced: online, offRoute, source: pos.source }, ...x.pings] })),
    notices: online && offRoute ? [minerNotice(s, `Route deviation on ${t.waybill}: ${t.plate} is ${near.km.toFixed(1)} km from the planned route near ${near.place.name}.`, t.lotId), ...s.notices] : s.notices,
  }));
  return { ok: true, offRoute, place };
}

/** Signal is back: upload cached pings and incidents. Returns how many records were sent. */
export function syncCache(): number {
  const s0 = getState();
  const pings = s0.trips.flatMap((t) => t.pings.filter((p) => !p.synced).map((p) => ({ t, p })));
  const incidents = s0.transportIncidents.filter((i) => !i.synced);
  if (!pings.length && !incidents.length) return 0;
  update((s) => {
    const notices = [...s.notices];
    for (const { t, p } of pings) if (p.offRoute) notices.unshift(minerNotice(s, `Route deviation on ${t.waybill} (synced late): ${p.place}.`, t.lotId));
    for (const i of incidents) {
      const t = s.trips.find((x) => x.id === i.tripId);
      if (t) notices.unshift(minerNotice(s, `${i.kind} on ${t.waybill} (sent when signal returned): ${i.note}`, t.lotId), auditNotice(s, `Transport incident ${i.id} on ${t.waybill}: ${i.kind}`));
    }
    return {
      trips: s.trips.map((t) => ({ ...t, pings: t.pings.map((p) => (p.synced ? p : { ...p, synced: true })) })),
      transportIncidents: s.transportIncidents.map((i) => (i.synced ? i : { ...i, synced: true })),
      notices,
    };
  });
  return pings.length + incidents.length;
}

/* --------------------------------------------------------------- incidents */

export const INCIDENT_KINDS: { kind: IncidentKind; hint: string; photo: boolean }[] = [
  { kind: "Breakdown or road blockage", hint: "Truck broken down, landslide, closed road or long queue.", photo: false },
  { kind: "Security threat or accident", hint: "Attempted theft, threats, a crash or injury. Get to safety first.", photo: false },
  { kind: "Damaged bag or broken seal", hint: "A torn bag, a missing tag or a seal that is not intact. Photo required.", photo: true },
];

/** Alert HQ, the site manager and the internal auditor at once, so a delay is not mistaken for theft. */
export function reportIncident(tripId: string, v: { kind: IncidentKind; note: string; photo?: string; photoName?: string; pos: Position }, online: boolean): Result & { id?: string } {
  const s0 = getState();
  const t = tripsOf(s0).find((x) => x.id === tripId);
  if (!t || !isActive(t)) return { ok: false, error: "Incidents can only be reported on an active trip." };
  if (v.kind === "Damaged bag or broken seal" && !v.photo) return { ok: false, error: "Take a photo of the damaged bag or seal first." };
  if (!v.note.trim()) return { ok: false, error: "Say briefly what happened." };
  const lot = s0.lots.find((l) => l.id === t.lotId);
  const site = lot ? s0.sites.find((x) => x.id === lot.siteId) : undefined;
  const mgr = lot ? siteManagerOf(s0, lot.siteId) : undefined;
  const alerted = ["Company HQ", `Site manager, ${mgr?.name ?? site?.name ?? "origin site"}`, `Internal auditor, ${INTERNAL_AUDITOR}`];
  const at = Date.now();
  const id = nextId(s0.transportIncidents.map((i) => i.id), "INC-T-", 4);
  const inc: TransportIncident = { id, tripId, kind: v.kind, note: v.note.trim(), at, lat: v.pos.lat, lng: v.pos.lng, source: v.pos.source, photo: v.photo, photoName: v.photoName, alerted, status: "Open", txHash: simHash(`haul|${id}|${at}`), synced: online };
  update((s) => ({
    trips: ensureTrip(s, tripId),
    transportIncidents: [inc, ...s.transportIncidents],
    notices: online
      ? [minerNotice(s, `${v.kind} on ${t.waybill} (${t.plate}): ${inc.note}`, t.lotId), auditNotice(s, `Transport incident ${id} on ${t.waybill}: ${v.kind}`), ...s.notices]
      : s.notices,
  }));
  return { ok: true, id };
}

/** Demo stand-in for HQ logistics acknowledging an incident. */
export function acknowledgeIncident(id: string, note: string, resolve = false) {
  update((s) => ({
    transportIncidents: s.transportIncidents.map((i) => (i.id === id ? { ...i, status: resolve ? "Resolved" : "Acknowledged", ack: { by: "HQ logistics", at: Date.now(), note } } : i)),
    notices: [selfNotice(s, `HQ ${resolve ? "closed" : "acknowledged"} ${id}: ${note}`, "/transporter/incidents"), ...s.notices],
  }));
}

/* ---------------------------------------------------------------- delivery */

/** The driver is at the destination: the handover QR is shown to the receiving officer. */
export function markArrived(tripId: string, pos: Position): Result {
  const s0 = getState();
  const t = tripsOf(s0).find((x) => x.id === tripId);
  if (!t || stageOf(t) !== "In transit") return { ok: false, error: "Only a trip in transit can arrive." };
  const at = Date.now();
  update((s) => ({
    trips: patchTrip(s, tripId, (x) => ({ ...x, arrived: { at, lat: pos.lat, lng: pos.lng }, pings: [{ id: `PG-${tripId.slice(4)}-${x.pings.length + 1}`, at, place: x.dropoff.name, lat: pos.lat, lng: pos.lng, accuracyM: pos.accuracyM, kind: "checkpoint", synced: true, source: pos.source }, ...x.pings] })),
    notices: [minerNotice(s, `${t.waybill} arrived at ${t.dropoff.name}; waiting for the receiving officer.`, t.lotId), ...s.notices],
  }));
  return { ok: true };
}

/** The receiving officer verified the cargo and confirmed receipt: custody released. */
export function confirmReceipt(tripId: string, v: { receiver: string; receiverOrg: string; bagsReceived: number; kgReceived: number; note?: string }): Result {
  const s0 = getState();
  const t = tripsOf(s0).find((x) => x.id === tripId);
  if (!t || stageOf(t) !== "Arrived") return { ok: false, error: "The truck must have arrived first." };
  const at = Date.now();
  const n = tripId.replace(/\D+/g, "");
  const short = v.bagsReceived !== t.units;
  const net = t.grossKg ? (v.kgReceived - t.grossKg) / t.grossKg : 0;
  const discrepancy = short || Math.abs(net) > 0.005;
  const note = [v.note?.trim(), discrepancy ? `Discrepancy: ${v.bagsReceived}/${t.units} ${t.packaging}, ${v.kgReceived} kg vs ${t.grossKg} kg declared.` : ""].filter(Boolean).join(" ");
  update((s) => ({
    trips: patchTrip(s, tripId, (x) => ({ ...x, delivered: { at, receiver: v.receiver, receiverOrg: v.receiverOrg, bagsReceived: v.bagsReceived, kgReceived: v.kgReceived, podId: `POD-${new Date(at).getFullYear()}-${n}`, txHash: simHash(`haul|${tripId}|pod|${at}`), note: note || undefined } })),
    transfers: patchTransfer(s, t.transferId, { status: "Delivered" }),
    events: [makeEvent(s, t.lotId, "Delivered", v.receiverOrg, "Receiver", `Received from ${t.plate} · ${v.bagsReceived}/${t.units} ${t.packaging} · ${v.kgReceived} kg · ${v.receiver}`), ...s.events],
    notices: [
      minerNotice(s, `${t.lotId} delivered to ${v.receiverOrg}; ${v.receiver} confirmed receipt.${discrepancy ? " Discrepancy recorded." : ""}`, t.lotId),
      ...(discrepancy ? [auditNotice(s, `Delivery discrepancy on ${t.waybill}: ${note}`)] : []),
      selfNotice(s, `${t.waybill} delivered. Custody released; proof of delivery POD-${new Date(at).getFullYear()}-${n} signed.`, "/transporter/deliveries"),
      ...s.notices,
    ],
  }));
  return { ok: true };
}

export const fmtTime = (ms: number) => new Date(ms).toLocaleString(undefined, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
export const fmtClock = (ms: number) => new Date(ms).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
export function fmtRel(ms: number) {
  const m = Math.round((ms - Date.now()) / 60_000);
  const a = Math.abs(m);
  if (a < 1) return "just now";
  const txt = a < 60 ? `${a} min` : a < 48 * 60 ? `${Math.round(a / 60)} h` : `${Math.round(a / 1440)} days`;
  return m >= 0 ? `in ${txt}` : `${txt} ago`;
}

/* ------------------------------------------------- fleet, contracts, billing */

export const isDispatcher = (s: AppData) => s.transportRole === "Dispatcher";

const DAY = 86_400_000;
/** Days until a date string (negative when past). */
export const daysUntil = (date: string, nowMs: number) => Math.floor((Date.parse(date) - nowMs) / DAY);

export type Compliance = { state: "Verified" | "Expiring" | "Blocked"; issues: string[] };
function judge(items: [string, string][], nowMs: number): Compliance {
  const issues: string[] = [];
  let expiring = false;
  for (const [label, date] of items) {
    const d = daysUntil(date, nowMs);
    if (d < 0) issues.push(`${label} expired ${date}`);
    else if (d <= 30) {
      expiring = true;
      issues.push(`${label} expires ${date}`);
    }
  }
  return { state: issues.some((i) => i.includes("expired")) ? "Blocked" : expiring ? "Expiring" : "Verified", issues };
}
/** A truck can be dispatched only with a valid RURA permit, insurance and inspection. */
export const vehicleCompliance = (v: AppData["vehicles"][number], nowMs: number) =>
  judge([["RURA permit", v.permitExpires], ["Insurance", v.insuranceExpires], ["Inspection", v.inspectionExpires]], nowMs);
export const driverCompliance = (d: AppData["drivers"][number], nowMs: number) => judge([["Driving licence", d.licenceExpires]], nowMs);

/** The agreement a trip was hauled under: matched on the pickup site. */
export function contractFor(s: AppData, t: Trip) {
  const site = t.pickup.name.split(" ")[0].toLowerCase();
  // Only agreements in force: drafts and unaccepted proposals don't bill trips.
  const signed = s.haulContracts.filter((c) => !c.status);
  return signed.find((c) => c.from.toLowerCase().includes(site)) ?? signed[0];
}

export type HaulInvoice = { id: string; tripId: string; waybill: string; contractId: string; route: string; tons: number; rateRwf: number; amountRwf: number; deliveredAt: number; dueAt: number; podId: string; podTx: string; status: "Paid" | "Pending" | "Overdue"; paidOn?: string; reference?: string };

/** One invoice per delivered trip, raised automatically on Delivered · Custody released (net 30). */
export function haulInvoices(s: AppData, nowMs: number): HaulInvoice[] {
  return tripsOf(s)
    .filter((t) => t.delivered && t.partyId === HAULIER_ID)
    .map((t) => {
      const c = contractFor(s, t);
      const tons = t.grossKg / 1000;
      const amount = Math.max(c.minChargeRwf, Math.round((tons * c.ratePerTonRwf) / 100) * 100);
      const dueAt = t.delivered!.at + 30 * DAY;
      const paid = s.haulPayments.find((p) => p.tripId === t.id);
      const inv: HaulInvoice = {
        id: `FRT-${t.id.replace(/\D+/g, "")}`,
        tripId: t.id,
        waybill: t.waybill,
        contractId: c.id,
        route: `${t.pickup.name} → ${t.dropoff.name}`,
        tons,
        rateRwf: c.ratePerTonRwf,
        amountRwf: amount,
        deliveredAt: t.delivered!.at,
        dueAt,
        podId: t.delivered!.podId,
        podTx: t.delivered!.txHash,
        status: paid ? "Paid" : nowMs > dueAt ? "Overdue" : "Pending",
        paidOn: paid?.paidOn,
        reference: paid?.reference,
      };
      return inv;
    })
    .sort((a, b) => b.deliveredAt - a.deliveredAt);
}

/** Demo stand-in for the mining company's freight payment. */
export function recordHaulPayment(tripId: string) {
  update((s) => ({
    haulPayments: [{ tripId, status: "Paid" as const, paidOn: new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }), reference: `BK-RTGS-${String(Math.floor(100000 + Math.random() * 900000))}` }, ...s.haulPayments],
  }));
}

export function setTransportRole(role: AppData["transportRole"]) {
  update(() => ({ transportRole: role }));
}
