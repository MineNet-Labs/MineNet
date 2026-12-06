// MineNet domain types and the initial (empty) workspace state.
// The store (store.ts) starts from this and keeps what the account records in
// the browser. No sample records ship with the app.

import { chainSeed, type OfferMsg } from "./chain";
import { supplySeed } from "./supplyData";
import { complianceSeed } from "./complianceData";
import { tradeSeed } from "./tradeData";
import { teamSeed, approvalSeed } from "./roles";
import type { ExportDecl } from "./supplyData";
import type { ShiftReport } from "./people";
import { peopleSeed } from "./people";
import { walletSeed } from "./walletData";
import { inspectorSeed } from "./inspectorData";
import { regulatorSeed } from "./regulatorData";
import { customsSeed } from "./customsData";
import { transportSeed } from "./transportData";
import { coverSeed } from "./coverData";
import { hqSeed } from "./hqData";
import { signatureSeed } from "./signatureData";
import { warehouseSeed } from "./warehouseData";
import { adminSeed } from "./adminData";
export * from "./people";
export * from "./chain";

export type SiteStatus = "Active" | "Inactive";
export type Site = {
  id: string;
  name: string;
  district: string;
  location: string;
  lat: number;
  lng: number;
  status: SiteStatus;
  areaHa: number;
  lastActivity: string;
  minerals: string[];
  licence: string;
  licenceExpiry: string;
  manager: string;
  /**
   * Conflict-risk classification from the last joint validation mission (ICGLR / OECD; MineSiteRegistry.validateSite).
   * Only a Green or Yellow site within its term may produce lots; Yellow must fix the findings by `validUntil`.
   */
  validation?: SiteValidation;
};

export type ValidationStatus = "Green" | "Yellow" | "Red";
export type SiteValidation = { status: ValidationStatus; validUntil: string; report: string; by: string; on: string; findings?: string };

/** Whether a site holds a current Green or Yellow validation (MineSiteRegistry.isValidated). */
export const isValidated = (site: { validation?: SiteValidation }, now = Date.now()) =>
  !!site.validation && site.validation.status !== "Red" && Date.parse(site.validation.validUntil) > now;

export type ShaftStatus = "Operational" | "Maintenance" | "Closed";
export type Shaft = {
  id: string;
  siteId: string;
  name: string;
  depthM: number;
  mineral: string;
  status: ShaftStatus;
  lastInspection: string;
};

export type Access = "QR ready" | "Verified" | "Setup pending";
export type Worker = {
  id: string;
  name: string;
  siteId: string;
  category: string;
  access: Access;
  status: "Active" | "Inactive";
  phone: string;
  joined: string;
};

export type LotStatus = "Verified" | "Pending" | "Rejected";
/** Storage conditions declared at registration. */
export type LotStorage = { type: string; temperature: string; humidity: string };

export type Lot = {
  id: string;
  /** Name given at registration, e.g. "GOLD-250". */
  name?: string;
  mineral: string;
  quantityKg: number;
  grade: number; // %
  siteId: string;
  status: LotStatus;
  created: string;
  storage?: LotStorage;
  /** Shaft / tunnel of origin, recorded by the site team at registration. */
  shaftId?: string;
  /** ITSCI / RMTS bag tag serials scanned at the mine site, one per sealed bag. */
  tags?: string[];
  /**
   * HQ's final laboratory assay. Anchored as a document on the passport (anchorDocument): it never changes
   * `grade`, which on-chain is the owner's declaration attested by the independent inspector.
   */
  labAssay?: { grade: number; lab: string; certificate: string; date: string };
};

/**
 * What each status means in the site → inspector → HQ flow. Lots are registered
 * at the mine site only; the company's inspector makes them official; HQ then
 * sees and sells them.
 */
export const LOT_STATUS_LABEL: Record<LotStatus, string> = { Pending: "Registered at site", Verified: "Inspected (official)", Rejected: "Rejected" };

/** Passed the company inspector's QC at the site (SiteOperations.clearLotAtSite): the owner may request the independent inspection. */
export const clearedAtSite = (s: { lotChecks: { lotId: string; status: string }[] }, lotId: string) => s.lotChecks.some((c) => c.lotId === lotId && c.status === "Cleared");

/** Status words for a lot, including the "cleared at site, waiting for the independent inspection" step. */
export const lotStageLabel = (s: { lotChecks: { lotId: string; status: string }[] }, lot: { id: string; status: LotStatus }) =>
  lot.status === "Pending" && clearedAtSite(s, lot.id) ? "Cleared at site" : LOT_STATUS_LABEL[lot.status];

export type RecordStatus = "Approved" | "Pending" | "Rejected";
export type ExtractionRecord = {
  id: string;
  siteId: string;
  shaftId?: string;
  mineral: string;
  quantityKg: number;
  date: string;
  status: RecordStatus;
};

export type InspectionStatus = "Pending" | "Scheduled" | "In Progress" | "Completed" | "Rejected";
export type Inspection = {
  id: string;
  lotId: string;
  mineral: string;
  siteId: string;
  shaft: string;
  submitted: string;
  type: string;
  inspector?: string;
  status: InspectionStatus;
  /** Filled in by the inspector when the inspection is completed or rejected. */
  result?: { grade: number; sampleId: string; method: string; findings: string; date: string };
};

export type BuyerRequest = {
  id: string;
  buyer: string;
  verified: boolean;
  offers: number;
  mineral: string;
  remainingT: number;
  requiredT: number;
  grade: string;
  city: string;
  country: string;
  deadline: string;
  inDays: number;
  pricePerKg: number; // indicative, USD
  notes: string;
};

export type Listing = {
  id: string;
  lotId: string;
  mineral: string;
  quantityKg: number;
  pricePerKg: number;
  currency: "USD" | "RWF";
  location: string;
  status: "Active" | "Sold" | "Withdrawn";
  offers: number;
  posted: string;
  notes?: string;
};

export type OfferStatus = "Sent" | "Countered" | "Accepted" | "Declined";
export type Offer = {
  id: string;
  requestId: string;
  lotId: string;
  quantityKg: number;
  pricePerKg: number;
  currency: "USD" | "RWF";
  status: OfferStatus;
  sent: string;
  /** Negotiation thread, oldest first. */
  history?: OfferMsg[];
};

export type TxnStatus = "Received" | "Paid" | "Pending" | "Processing" | "Failed";
export type Txn = {
  id: string;
  direction: "in" | "out";
  party: string;
  ref: string;
  amount: number;
  currency: "RWF" | "USD";
  method: string;
  date: string;
  status: TxnStatus;
};

export type Doc = {
  id: string;
  name: string;
  kind: "Mining Licence" | "Export Permit" | "Transport Permit" | "Environmental" | "Certificate" | "Tax" | "Company" | "Other";
  siteId?: string;
  number: string;
  issued: string;
  expires?: string;
  fileName: string;
};

/* --------------------------------------------------------------- helpers */

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Today as "Mon DD, YYYY" (the format used across the app). */
export function today() {
  const d = new Date();
  return `${MONTHS[d.getMonth()]} ${String(d.getDate()).padStart(2, "0")}, ${d.getFullYear()}`;
}

/** Parses "Aug 28, 2025" → timestamp (for sorting). */
export function parseDate(s: string) {
  const t = Date.parse(s);
  return Number.isNaN(t) ? 0 : t;
}

export const fmtKg = (kg: number) => (kg >= 1000 ? `${+(kg / 1000).toFixed(2)} t` : `${kg} kg`);
export const fmtNum = (n: number, decimals = 0) =>
  n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

export const MINERALS = ["Gold", "Coltan", "Cassiterite", "Wolframite", "Tantalum", "Tin"];
export const WORK_CATEGORIES = ["Miner", "Loader", "Sorter", "Mineral Sorter", "Site assistant", "Transport support", "Supervisor"];

/* ------------------------------------------------------------------ seed */

export const seed = {
  sites: [] as Site[],

  shafts: [] as Shaft[],

  workers: [] as Worker[],

  lots: [] as Lot[],

  records: [] as ExtractionRecord[],

  inspections: [] as Inspection[],

  requests: [] as BuyerRequest[],

  listings: [] as Listing[],

  offers: [] as Offer[],

  txns: [] as Txn[],

  docs: [] as Doc[],

  ...chainSeed,

  ...supplySeed,

  ...complianceSeed,

  ...peopleSeed,

  ...walletSeed,
  ...warehouseSeed,

  ...tradeSeed,

  ...inspectorSeed,

  ...regulatorSeed,

  ...customsSeed,

  ...transportSeed,

  ...coverSeed,

  ...hqSeed,

  ...signatureSeed,

  ...adminSeed,
  declarations: [] as ExportDecl[],
  shiftReports: [] as ShiftReport[],

  members: teamSeed,
  approvals: approvalSeed,
  /** Who is using the portal: the account owner seat until a team invite is accepted. */
  sessionMemberId: "M-001",
};

export type AppData = typeof seed;
