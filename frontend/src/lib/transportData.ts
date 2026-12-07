

export const TRANSPORT_AUDIENCE = "transport";

/** The signed-in transport company (its `parties` entry, once registered). */
export const HAULIER_ID = "haulier";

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

export const transportSeed = {
  drivers: [] as Driver[],
  vehicles: [] as Vehicle[],
  /** The driver using the road view, once drivers are added. */
  driverSessionId: "",
  /** The fleet owner signs in as dispatcher; drivers get the road view. */
  transportRole: "Dispatcher" as TransportRole,

  haulContracts: [] as HaulContract[],
  haulPayments: [] as HaulPayment[],

  trips: [] as Trip[],

  transportIncidents: [] as TransportIncident[],
};
