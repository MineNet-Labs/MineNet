// Transporter (licensed haulier) portal: sample data.
//
// A trip is the transporter's side of a Transport handover (`transfers`): the
// waybill, the vehicle and driver locked at dispatch, the sealed cargo, the
// route, GPS pings, incidents, the pickup proof and the proof of delivery.
// Trips are created by the company (HQ logistics or the site manager), never
// by the transporter, and carry no commercial terms: no price, no buyer
// contract value, no royalty. Times are relative to when the demo loads.

import { simHash } from "./chain";

export const TRANSPORT_AUDIENCE = "transport";

/** Transport company this demo signs in as (a `parties` entry of kind Transporter). */
export const HAULIER_ID = "volcano";

export type Driver = { id: string; name: string; licence: string; licenceClass: string; phone: string; partyId: string; plate: string; nationalId: string; licenceExpires: string };
export type Vehicle = { plate: string; partyId: string; model: string; capacityKg: number; gpsUnit: string; ruraPermit: string; permitExpires: string; insuranceExpires: string; inspectionExpires: string };

/** Who is signed in to the transporter portal: a driver (road view) or the dispatcher / fleet owner (all 8 areas). */
export type TransportRole = "Driver" | "Dispatcher";

/** A hauling agreement with a mining company. Freight rates only: never the value of the minerals carried. */
export type HaulContract = {
  id: string;
  client: string;
  from: string;
  to: string;
  ratePerTonRwf: number;
  minChargeRwf: number;
  /** Delivery window promised under the SLA. */
  slaHours: number;
  cargoCoverUsd: number;
  insurer: string;
  validFrom: string;
  validTo: string;
  routes: string[];
  /** Agreements the dispatcher proposes start as a draft, then wait for the client. Unset = signed and in force. */
  status?: "Draft" | "Proposed";
  notes?: string;
};

/** Settlement state of a delivered trip's freight invoice (the invoice itself is derived from the trip). */
export type HaulPayment = { tripId: string; status: "Paid"; paidOn: string; reference: string };

export type Place = { name: string; lat: number; lng: number };
export type DropKind = "HQ warehouse" | "Buyer facility" | "Customs dry port" | "Airport cargo";

export type Ping = {
  id: string;
  at: number;
  /** Nearest route checkpoint, or "Off route". */
  place: string;
  lat: number;
  lng: number;
  accuracyM: number;
  /** checkpoint = the driver checked in; auto = periodic position. */
  kind: "checkpoint" | "auto";
  /** False while it waits in the phone's offline cache. */
  synced: boolean;
  /** Further than OFF_ROUTE_KM from every point on the route. */
  offRoute?: boolean;
  source: "gps" | "demo";
};

export type IncidentKind = "Breakdown or road blockage" | "Security threat or accident" | "Damaged bag or broken seal";
export type IncidentStatus = "Open" | "Acknowledged" | "Resolved";
export type TransportIncident = {
  id: string;
  tripId: string;
  kind: IncidentKind;
  note: string;
  at: number;
  lat: number;
  lng: number;
  source: "gps" | "demo";
  /** Photo taken on the phone (data URL), required for a damaged bag or seal. */
  photo?: string;
  photoName?: string;
  /** Who was alerted, by role and name. */
  alerted: string[];
  status: IncidentStatus;
  ack?: { by: string; at: number; note: string };
  txHash: string;
  synced: boolean;
};

export type Pickup = {
  at: number;
  driverId: string;
  plate: string;
  bagsCounted: number;
  sealsIntact: boolean;
  tagsScanned: string[];
  waybillScanned: "camera" | "manual" | "demo";
  lat: number;
  lng: number;
  txHash: string;
};

export type Delivery = {
  at: number;
  receiver: string;
  receiverOrg: string;
  bagsReceived: number;
  kgReceived: number;
  podId: string;
  txHash: string;
  note?: string;
};

export type Trip = {
  id: string;
  waybill: string;
  /** The Transport handover this trip carries, when it came from the miner portal. */
  transferId?: string;
  lotId: string;
  mineral: string;
  units: number;
  packaging: "bags" | "drums";
  /** Declared gross weight: mineral plus packaging. */
  grossKg: number;
  /** ITSCI / RMTS bag tags, one per bag or drum. */
  tags: string[];
  seal: string;
  pickup: Place & { kind: "Mine site gate" | "HQ warehouse" };
  dropoff: Place & { kind: DropKind };
  /** Checkpoints between pickup and drop-off, in order. */
  route: Place[];
  partyId: string;
  /** Driver and plate locked at dispatch: only they can sign the pickup. */
  driverId: string;
  plate: string;
  assignedBy: string;
  /** Confirmation 1: HQ approved the movement. */
  hqRelease?: { at: number; by: string };
  /** Confirmation 2: the site (or warehouse) released the cargo at the gate. */
  siteDispatch?: { at: number; by: string };
  eta: number;
  pickedUp?: Pickup;
  pings: Ping[];
  arrived?: { at: number; lat: number; lng: number };
  delivered?: Delivery;
};

/** A position further than this from the route is flagged as a deviation. */
export const OFF_ROUTE_KM = 8;
/** No position for this long while in transit counts as an unexplained stop. */
export const SILENT_MIN = 45;

/* ------------------------------------------------------------------ places */

export const PLACES = {
  nyabihuGate: { name: "Nyabihu Mine site gate", lat: -1.6505, lng: 29.5092 },
  mukamira: { name: "Mukamira", lat: -1.6253, lng: 29.5235 },
  musanze: { name: "Musanze town", lat: -1.4994, lng: 29.6346 },
  base: { name: "Base (Rulindo)", lat: -1.6103, lng: 29.8517 },
  nyirangarama: { name: "Nyirangarama", lat: -1.6689, lng: 29.9548 },
  shyorongi: { name: "Shyorongi", lat: -1.8547, lng: 30.0187 },
  nyabugogo: { name: "Nyabugogo, Kigali", lat: -1.9395, lng: 30.0443 },
  hqWarehouse: { name: "Kigali Central Warehouse (Masoro)", lat: -1.9142, lng: 30.1426 },
  airport: { name: "Kigali Int'l Airport cargo", lat: -1.9686, lng: 30.1395 },
  dryPort: { name: "Kigali dry port (Masaka)", lat: -1.9879, lng: 30.1972 },
  gatumbaGate: { name: "Gatumba Mine site gate", lat: -1.8601, lng: 29.6012 },
  ngororero: { name: "Ngororero", lat: -1.8669, lng: 29.6283 },
  muhanga: { name: "Muhanga", lat: -2.0844, lng: 29.7566 },
  kamonyi: { name: "Kamonyi", lat: -2.0006, lng: 29.9003 },
  nyamirambo: { name: "Nyamirambo, Kigali", lat: -1.9781, lng: 30.0443 },
  musanzeGate: { name: "Musanze Mine site gate", lat: -1.5008, lng: 29.6301 },
  rubavuGate: { name: "Coltan Site (Rubavu) gate", lat: -1.6795, lng: 29.3602 },
  buyerKigali: { name: "Rwanda Minerals Export SA, Kigali", lat: -1.9536, lng: 30.0927 },
} satisfies Record<string, Place>;

const NYABIHU_KIGALI = [PLACES.mukamira, PLACES.musanze, PLACES.base, PLACES.nyirangarama, PLACES.shyorongi, PLACES.nyabugogo];
const MUSANZE_KIGALI = [PLACES.base, PLACES.nyirangarama, PLACES.shyorongi, PLACES.nyabugogo];
const GATUMBA_KIGALI = [PLACES.ngororero, PLACES.muhanga, PLACES.kamonyi, PLACES.nyamirambo];
const RUBAVU_KIGALI = [PLACES.mukamira, PLACES.musanze, PLACES.base, PLACES.nyirangarama, PLACES.shyorongi, PLACES.nyabugogo];

/* ------------------------------------------------------------------- seed */

const H = 3_600_000;
const NOW = Date.now();
const ago = (h: number) => NOW - h * H;
const ahead = (h: number) => NOW + h * H;
const tags = (prefix: string, from: number, n: number) => Array.from({ length: n }, (_, i) => `${prefix}-${from + i}`);
const hash = (ref: string) => simHash(`haul|${ref}`);
const ping = (id: string, p: Place, h: number, kind: Ping["kind"] = "checkpoint", synced = true): Ping => ({ id, at: ago(h), place: p.name, lat: p.lat, lng: p.lng, accuracyM: 12, kind, synced, source: "demo" });

const ERIC = "DRV-VF-014";
const JEAN = "DRV-VF-022";
const CLAUDE = "DRV-VF-031";

export const transportSeed = {
  drivers: [
    { id: ERIC, name: "Eric Habimana", licence: "RW-DL-0441872", licenceClass: "C (heavy goods)", phone: "078 ••• 3310", partyId: HAULIER_ID, plate: "RAD 412 K", nationalId: "1 1988 8 0123456 1 21", licenceExpires: "Aug 30, 2028" },
    { id: JEAN, name: "Jean Bosco Nkurunziza", licence: "RW-DL-0390115", licenceClass: "C (heavy goods)", phone: "072 ••• 8841", partyId: HAULIER_ID, plate: "RAE 207 C", nationalId: "1 1985 8 0456789 1 09", licenceExpires: "Feb 14, 2027" },
    { id: CLAUDE, name: "Claude Mugisha", licence: "RW-DL-0517730", licenceClass: "C1 (medium goods)", phone: "073 ••• 1290", partyId: HAULIER_ID, plate: "RAF 118 B", nationalId: "1 1992 8 0789012 1 44", licenceExpires: "Dec 20, 2026" },
  ] as Driver[],
  vehicles: [
    { plate: "RAD 412 K", partyId: HAULIER_ID, model: "Isuzu FVR 7.5 t, closed box", capacityKg: 7500, gpsUnit: "Teltonika FMB920 · 352093081124", ruraPermit: "RURA-GT-2025-0412", permitExpires: "Jun 30, 2027", insuranceExpires: "Mar 31, 2027", inspectionExpires: "May 15, 2027" },
    { plate: "RAE 207 C", partyId: HAULIER_ID, model: "Mitsubishi Fuso Canter 4 t, closed box", capacityKg: 4000, gpsUnit: "Teltonika FMB920 · 352093081377", ruraPermit: "RURA-GT-2025-0207", permitExpires: "Jan 31, 2027", insuranceExpires: "Dec 18, 2026", inspectionExpires: "Apr 02, 2027" },
    { plate: "RAF 118 B", partyId: HAULIER_ID, model: "Toyota Dyna 3 t, secured cage", capacityKg: 3000, gpsUnit: "Teltonika FMB920 · 352093081902", ruraPermit: "RURA-GT-2024-0118", permitExpires: "Nov 15, 2026", insuranceExpires: "Feb 28, 2027", inspectionExpires: "Jan 10, 2027" },
  ] as Vehicle[],
  driverSessionId: ERIC,
  transportRole: "Driver" as TransportRole,

  haulContracts: [
    { id: "HC-2026-014", client: "Uwimana Mining Cooperative", from: "Nyabihu Mine site gate", to: "Kigali Central Warehouse (Masoro)", ratePerTonRwf: 185_000, minChargeRwf: 60_000, slaHours: 8, cargoCoverUsd: 250_000, insurer: "Isange Assurance", validFrom: "Jan 01, 2026", validTo: "Dec 31, 2026", routes: ["Nyabihu – Mukamira – Musanze – Base – Kigali"] },
    { id: "HC-2026-015", client: "Uwimana Mining Cooperative", from: "Gatumba Mine site gate", to: "Kigali dry port (Masaka) or Kigali Central Warehouse", ratePerTonRwf: 165_000, minChargeRwf: 55_000, slaHours: 10, cargoCoverUsd: 250_000, insurer: "Isange Assurance", validFrom: "Jan 01, 2026", validTo: "Dec 31, 2026", routes: ["Gatumba – Ngororero – Muhanga – Kamonyi – Kigali"] },
    { id: "HC-2026-021", client: "Uwimana Mining Cooperative", from: "Musanze / Nyabihu sites", to: "Kigali Int'l Airport cargo", ratePerTonRwf: 210_000, minChargeRwf: 75_000, slaHours: 7, cargoCoverUsd: 500_000, insurer: "Isange Assurance", validFrom: "Mar 01, 2026", validTo: "Feb 28, 2027", routes: ["Musanze – Base – Kigali (airport)"] },
    { id: "HC-2025-009", client: "Uwimana Mining Cooperative", from: "Coltan Site (Rubavu) gate", to: "Kigali Central Warehouse (Masoro)", ratePerTonRwf: 195_000, minChargeRwf: 60_000, slaHours: 9, cargoCoverUsd: 150_000, insurer: "Isange Assurance", validFrom: "Jan 01, 2025", validTo: "Dec 31, 2025", routes: ["Rubavu – Mukamira – Musanze – Kigali"] },
  ] as HaulContract[],
  haulPayments: [
    { tripId: "TRP-0398", status: "Paid", paidOn: "Nov 27, 2026", reference: "BK-RTGS-118402" },
  ] as HaulPayment[],

  trips: [
    // Ready: both confirmations in, waiting for Eric at the gate.
    {
      id: "TRP-0412", waybill: "WAY-2026-412", lotId: "LOT-00122", mineral: "Tantalum", units: 4, packaging: "drums", grossKg: 204.4,
      tags: tags("ITSCI-NB", 19300, 4), seal: "SL-50214",
      pickup: { ...PLACES.nyabihuGate, kind: "Mine site gate" }, dropoff: { ...PLACES.hqWarehouse, kind: "HQ warehouse" },
      route: NYABIHU_KIGALI, partyId: HAULIER_ID, driverId: ERIC, plate: "RAD 412 K", assignedBy: "HQ logistics (Uwimana Mining Cooperative)",
      hqRelease: { at: ago(20), by: "Jean Uwimana, owner" }, siteDispatch: { at: ago(1.5), by: "Site manager, Nyabihu Mine" },
      eta: ahead(5), pings: [],
    },
    // Waiting for the site to release it (Confirmation 2 not yet given).
    {
      id: "TRP-0414", waybill: "WAY-2026-414", lotId: "LOT-00126", mineral: "Coltan", units: 6, packaging: "bags", grossKg: 263.1,
      tags: tags("ITSCI-MS", 20410, 6), seal: "SL-50233",
      pickup: { ...PLACES.musanzeGate, kind: "Mine site gate" }, dropoff: { ...PLACES.dryPort, kind: "Customs dry port" },
      route: MUSANZE_KIGALI, partyId: HAULIER_ID, driverId: ERIC, plate: "RAD 412 K", assignedBy: "HQ logistics (Uwimana Mining Cooperative)",
      hqRelease: { at: ago(6), by: "Jean Uwimana, owner" },
      eta: ahead(28), pings: [],
    },
    // On the road: Nyabihu → Kigali, last pings cached offline in the hills.
    {
      id: "TRP-0409", waybill: "WAY-2026-409", lotId: "LOT-00123", mineral: "Coltan", units: 6, packaging: "bags", grossKg: 305.8,
      tags: tags("ITSCI-MS", 18820, 6), seal: "SL-50188",
      pickup: { ...PLACES.nyabihuGate, kind: "Mine site gate" }, dropoff: { ...PLACES.airport, kind: "Airport cargo" },
      route: NYABIHU_KIGALI, partyId: HAULIER_ID, driverId: ERIC, plate: "RAD 412 K", assignedBy: "HQ logistics (Uwimana Mining Cooperative)",
      hqRelease: { at: ago(30), by: "Jean Uwimana, owner" }, siteDispatch: { at: ago(4.2), by: "Site manager, Nyabihu Mine" },
      eta: ahead(1.5),
      pickedUp: { at: ago(4), driverId: ERIC, plate: "RAD 412 K", bagsCounted: 6, sealsIntact: true, tagsScanned: tags("ITSCI-MS", 18820, 6), waybillScanned: "camera", lat: PLACES.nyabihuGate.lat, lng: PLACES.nyabihuGate.lng, txHash: hash("TRP-0409-pickup") },
      pings: [
        ping("PG-0409-4", PLACES.base, 0.6, "auto", false),
        ping("PG-0409-3", PLACES.musanze, 1.9),
        ping("PG-0409-2", PLACES.mukamira, 3.4),
        ping("PG-0409-1", PLACES.nyabihuGate, 4),
      ],
    },
    // The miner portal's handover TRF-0003 (LOT-00117 to the buyer), on the road now.
    {
      id: "TRP-0400", waybill: "WAY-2026-400", transferId: "TRF-0003", lotId: "LOT-00117", mineral: "Wolframite", units: 18, packaging: "bags", grossKg: 918.2,
      tags: tags("ITSCI-GT", 4870, 18), seal: "SL-48812",
      pickup: { ...PLACES.gatumbaGate, kind: "Mine site gate" }, dropoff: { ...PLACES.buyerKigali, kind: "Buyer facility" },
      route: GATUMBA_KIGALI, partyId: HAULIER_ID, driverId: ERIC, plate: "RAD 412 K", assignedBy: "Site manager, Gatumba Mine",
      hqRelease: { at: ago(26), by: "Jean Uwimana, owner" }, siteDispatch: { at: ago(2.8), by: "Site manager, Gatumba Mine" },
      eta: ahead(2),
      pickedUp: { at: ago(2.6), driverId: ERIC, plate: "RAD 412 K", bagsCounted: 18, sealsIntact: true, tagsScanned: [], waybillScanned: "camera", lat: PLACES.gatumbaGate.lat, lng: PLACES.gatumbaGate.lng, txHash: hash("TRP-0400-pickup") },
      pings: [ping("PG-0400-3", PLACES.muhanga, 0.4), ping("PG-0400-2", PLACES.ngororero, 1.9), ping("PG-0400-1", PLACES.gatumbaGate, 2.6)],
    },
    // Jean's truck: arrived at the dry port, waiting for the receiving officer.
    {
      id: "TRP-0407", waybill: "WAY-2026-407", lotId: "LOT-00120", mineral: "Cassiterite", units: 36, packaging: "bags", grossKg: 1830.6,
      tags: tags("ITSCI-GT", 5100, 36), seal: "SL-50121",
      pickup: { ...PLACES.gatumbaGate, kind: "Mine site gate" }, dropoff: { ...PLACES.dryPort, kind: "Customs dry port" },
      route: GATUMBA_KIGALI, partyId: HAULIER_ID, driverId: JEAN, plate: "RAE 207 C", assignedBy: "HQ logistics (Uwimana Mining Cooperative)",
      hqRelease: { at: ago(40), by: "Jean Uwimana, owner" }, siteDispatch: { at: ago(9.2), by: "Site manager, Gatumba Mine" },
      eta: ago(0.5),
      pickedUp: { at: ago(9), driverId: JEAN, plate: "RAE 207 C", bagsCounted: 36, sealsIntact: true, tagsScanned: [], waybillScanned: "camera", lat: PLACES.gatumbaGate.lat, lng: PLACES.gatumbaGate.lng, txHash: hash("TRP-0407-pickup") },
      pings: [ping("PG-0407-3", PLACES.dryPort, 0.7), ping("PG-0407-2", PLACES.muhanga, 5.5), ping("PG-0407-1", PLACES.gatumbaGate, 9)],
      arrived: { at: ago(0.7), lat: PLACES.dryPort.lat, lng: PLACES.dryPort.lng },
    },
    // History: delivered with proof of delivery.
    {
      id: "TRP-0403", waybill: "WAY-2026-403", lotId: "LOT-00119", mineral: "Gold", units: 4, packaging: "drums", grossKg: 628.4,
      tags: tags("ITSCI-KG", 4410, 4), seal: "SL-50077",
      pickup: { ...PLACES.hqWarehouse, kind: "HQ warehouse" }, dropoff: { ...PLACES.airport, kind: "Airport cargo" },
      route: [], partyId: HAULIER_ID, driverId: ERIC, plate: "RAD 412 K", assignedBy: "HQ logistics (Uwimana Mining Cooperative)",
      hqRelease: { at: ago(80), by: "Jean Uwimana, owner" }, siteDispatch: { at: ago(74.3), by: "Warehouse officer, Kigali Central" },
      eta: ago(73),
      pickedUp: { at: ago(74), driverId: ERIC, plate: "RAD 412 K", bagsCounted: 4, sealsIntact: true, tagsScanned: tags("ITSCI-KG", 4410, 4), waybillScanned: "camera", lat: PLACES.hqWarehouse.lat, lng: PLACES.hqWarehouse.lng, txHash: hash("TRP-0403-pickup") },
      pings: [ping("PG-0403-2", PLACES.airport, 73.2), ping("PG-0403-1", PLACES.hqWarehouse, 74)],
      arrived: { at: ago(73.2), lat: PLACES.airport.lat, lng: PLACES.airport.lng },
      delivered: { at: ago(73), receiver: "Aimable Kayitare", receiverOrg: "RRA Customs, airport cargo", bagsReceived: 4, kgReceived: 628.1, podId: "POD-2026-0403", txHash: hash("TRP-0403-pod") },
    },
    {
      id: "TRP-0398", waybill: "WAY-2026-398", lotId: "LOT-00121", mineral: "Tin", units: 3, packaging: "bags", grossKg: 153.4,
      tags: tags("ITSCI-RB", 3310, 3), seal: "SL-49907",
      pickup: { ...PLACES.rubavuGate, kind: "Mine site gate" }, dropoff: { ...PLACES.hqWarehouse, kind: "HQ warehouse" },
      route: RUBAVU_KIGALI, partyId: HAULIER_ID, driverId: ERIC, plate: "RAD 412 K", assignedBy: "HQ logistics (Uwimana Mining Cooperative)",
      hqRelease: { at: ago(170), by: "Jean Uwimana, owner" }, siteDispatch: { at: ago(150.4), by: "Site manager, Coltan Site (Rubavu)" },
      eta: ago(145),
      pickedUp: { at: ago(150), driverId: ERIC, plate: "RAD 412 K", bagsCounted: 3, sealsIntact: true, tagsScanned: tags("ITSCI-RB", 3310, 3), waybillScanned: "manual", lat: PLACES.rubavuGate.lat, lng: PLACES.rubavuGate.lng, txHash: hash("TRP-0398-pickup") },
      pings: [ping("PG-0398-3", PLACES.hqWarehouse, 145.6), ping("PG-0398-2", PLACES.musanze, 148), ping("PG-0398-1", PLACES.rubavuGate, 150)],
      arrived: { at: ago(145.6), lat: PLACES.hqWarehouse.lat, lng: PLACES.hqWarehouse.lng },
      delivered: { at: ago(145.2), receiver: "Clarisse Ingabire", receiverOrg: "Kigali Central Warehouse", bagsReceived: 3, kgReceived: 152.9, podId: "POD-2026-0398", txHash: hash("TRP-0398-pod"), note: "One bag re-taped at the depot; seal intact." },
    },
  ] as Trip[],

  transportIncidents: [
    {
      id: "INC-T-0031", tripId: "TRP-0398", kind: "Breakdown or road blockage", note: "Landslide on the Rubavu–Mukamira road; waited for the road crew to clear one lane.",
      at: ago(148.5), lat: PLACES.mukamira.lat, lng: PLACES.mukamira.lng, source: "demo", alerted: ["Company HQ", "Site manager, Coltan Site (Rubavu)", "Internal auditor, Marie-Claire Uwera"],
      status: "Resolved", ack: { by: "HQ logistics", at: ago(148.2), note: "Delay approved; ETA moved 2 h." }, txHash: hash("INC-T-0031"), synced: true,
    },
  ] as TransportIncident[],
};
