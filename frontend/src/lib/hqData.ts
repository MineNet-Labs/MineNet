// Company HQ commercial data: offtake agreements and buyer KYC. Only HQ negotiates
// supply agreements, signs off-take contracts and issues release orders.

export type OfftakeStatus = "Draft" | "Awaiting counterparty signature" | "Active" | "Expired";
/** Who an HQ agreement is with. Off-takes (the original kind) are with buyers. */
export type CounterpartyRole = "Buyer" | "Refinery" | "Transporter" | "Warehouse" | "Insurer" | "Financier";

/** A document attached to an agreement: its SHA-256 is part of what is signed. */
export type AgreementDoc = { name: string; size: number; sha256: string };

/**
 * An agreement HQ proposes, signs and sends to a counterparty. Buyer off-takes
 * use the volume / price fields; other roles carry their terms in `terms`.
 */
export type Offtake = {
  id: string;
  /** Counterparty name (kept as `buyer` for the original off-take agreements). */
  buyer: string;
  counterpartyRole?: CounterpartyRole;
  /** e.g. "Off-take agreement", "Haulage agreement", "Storage agreement". */
  kind?: string;
  terms?: { label: string; value: string }[];
  docs?: AgreementDoc[];
  sentOn?: string;
  mineral: string;
  /** Committed volume per month. */
  volumeKg: number;
  /** How the price is set, e.g. a benchmark × assay with a discount. */
  priceFormula: string;
  incoterm: string;
  payment: string;
  from: string;
  to: string;
  status: OfftakeStatus;
  signed: { hq: boolean; buyer: boolean };
  /** Special terms or notes for the buyer (quality bands, penalties…). */
  notes?: string;
};

/**
 * A staffing request (SiteOperations.requestPosition): site HR asks the company for people; HQ approves
 * (possibly for fewer) or rejects it (decidePosition). Only an approved position can be advertised.
 */
export type PositionStatus = "Pending" | "Approved" | "Rejected";
export type Position = {
  id: string;
  siteId: string;
  category: string;
  /** Workers already available on site for this job, and how many more are needed. */
  available: number;
  needed: number;
  dailyRateRwf: number;
  reason: string;
  requestedBy: string;
  requested: string;
  status: PositionStatus;
  approvedHeadcount?: number;
  decidedBy?: string;
  decided?: string;
  note?: string;
};

/** A vacancy advertised for an approved position (SiteOperations.openVacancy), shown on the public jobs page. */
export type JobStatus = "Draft" | "Published" | "Closed";
export type JobAdvert = {
  id: string;
  /** The approved staffing request this advert fills. */
  positionId?: string;
  title: string;
  siteId: string;
  /** Work category (Miner, Loader, Sorter…), used for the pay rate and the hire. */
  category: string;
  openings: number;
  dailyRateRwf: number;
  shift: string;
  starts: string;
  closes: string;
  requirements: string;
  description: string;
  howToApply: string;
  status: JobStatus;
  publishedOn?: string;
};

export type KycStatus = "Verified" | "Documents pending" | "Expired";
export type BuyerKyc = {
  name: string;
  country: string;
  kind: "Smelter" | "Refiner" | "Exporter" | "Trader";
  licence: string;
  /** Responsible Minerals Assurance Process status (3TG smelters and refiners). */
  rmap: "Conformant" | "Active" | "Not listed";
  kyc: KycStatus;
  checked: string;
};

export const hqSeed = {
  offtakes: [] as Offtake[],
  buyerKyc: [] as BuyerKyc[],
  positions: [] as Position[],
  jobAdverts: [] as JobAdvert[],
};
