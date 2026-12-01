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
  offtakes: [
    { id: "OFT-2026-007", buyer: "H.C. Starck Tantalum", mineral: "Tantalum", volumeKg: 400, priceFormula: "Ta2O5 benchmark × assay % − 6%", incoterm: "FCA Kigali airport", payment: "Letter of credit at sight", from: "Jan 01, 2026", to: "Dec 31, 2026", status: "Active", signed: { hq: true, buyer: true } },
    { id: "OFT-2026-009", buyer: "Malaysia Smelting Corporation", mineral: "Cassiterite", volumeKg: 3000, priceFormula: "LME tin × Sn assay % − 12%", incoterm: "FCA Kigali dry port", payment: "Bank escrow, released on assay", from: "Mar 01, 2026", to: "Feb 28, 2027", status: "Active", signed: { hq: true, buyer: true } },
    { id: "OFT-2026-012", buyer: "Umicore Trading", mineral: "Coltan", volumeKg: 800, priceFormula: "Ta2O5 benchmark × assay % − 9%", incoterm: "FCA Kigali airport", payment: "30% advance · 70% on assay", from: "Dec 01, 2026", to: "Nov 30, 2027", status: "Awaiting counterparty signature", signed: { hq: true, buyer: false } },
    { id: "OFT-2026-013", buyer: "Ningxia Orient Tantalum", mineral: "Coltan", volumeKg: 500, priceFormula: "Ta2O5 benchmark × assay % − 10%", incoterm: "FOB Dar es Salaam", payment: "Letter of credit at sight", from: "Jan 01, 2027", to: "Dec 31, 2027", status: "Draft", signed: { hq: false, buyer: false } },
    { id: "OFT-2025-004", buyer: "Thailand Smelting & Refining (Thaisarco)", mineral: "Cassiterite", volumeKg: 2000, priceFormula: "LME tin × Sn assay % − 13%", incoterm: "FCA Kigali dry port", payment: "Bank escrow", from: "Jan 01, 2025", to: "Dec 31, 2025", status: "Expired", signed: { hq: true, buyer: true } },
  ] as Offtake[],
  buyerKyc: [
    { name: "H.C. Starck Tantalum", country: "Germany", kind: "Smelter", licence: "RMB export buyer reg. EB-0211", rmap: "Conformant", kyc: "Verified", checked: "Jan 12, 2026" },
    { name: "Malaysia Smelting Corporation", country: "Malaysia", kind: "Smelter", licence: "RMB export buyer reg. EB-0187", rmap: "Conformant", kyc: "Verified", checked: "Feb 20, 2026" },
    { name: "Umicore Trading", country: "Belgium", kind: "Refiner", licence: "RMB export buyer reg. EB-0240", rmap: "Conformant", kyc: "Documents pending", checked: "Nov 21, 2026" },
    { name: "Ningxia Orient Tantalum", country: "China", kind: "Smelter", licence: "RMB export buyer reg. EB-0198", rmap: "Active", kyc: "Verified", checked: "Sep 02, 2026" },
    { name: "Thailand Smelting & Refining (Thaisarco)", country: "Thailand", kind: "Smelter", licence: "RMB export buyer reg. EB-0145", rmap: "Conformant", kyc: "Expired", checked: "Oct 30, 2025" },
    { name: "Rwanda Minerals Export SA", country: "Rwanda", kind: "Exporter", licence: "RMB export licence EXL-2025-031", rmap: "Not listed", kyc: "Verified", checked: "Aug 14, 2026" },
  ] as BuyerKyc[],
  positions: [
    { id: "POS-2026-021", siteId: "nyabihu", category: "Miner", available: 2, needed: 6, dailyRateRwf: 6500, reason: "Second shift at N-03 after the new ventilation fan.", requestedBy: "Alice Umutoni", requested: "Nov 24, 2026", status: "Approved", approvedHeadcount: 6, decidedBy: "Jean Uwimana", decided: "Nov 26, 2026" },
    { id: "POS-2026-022", siteId: "gatumba", category: "Mineral Sorter", available: 3, needed: 4, dailyRateRwf: 5000, reason: "Washing-yard backlog since the October output increase.", requestedBy: "Alice Umutoni", requested: "Nov 27, 2026", status: "Approved", approvedHeadcount: 4, decidedBy: "Jean Uwimana", decided: "Nov 29, 2026" },
    { id: "POS-2026-023", siteId: "musanze", category: "Supervisor", available: 0, needed: 1, dailyRateRwf: 15000, reason: "Licensed blaster for the Coltan shafts (current permit holder retiring).", requestedBy: "Alice Umutoni", requested: "Nov 30, 2026", status: "Pending" },
  ] as Position[],
  jobAdverts: [
    { id: "JOB-2026-014", positionId: "POS-2026-021", title: "Underground miners (2 shifts)", siteId: "nyabihu", category: "Miner", openings: 6, dailyRateRwf: 6500, shift: "Day or night shift, 8 h", starts: "Dec 08, 2026", closes: "Dec 12, 2026", requirements: "18+ with national ID · RSSB medical check · underground experience preferred", description: "Drilling, mucking and timbering at shafts N-01 and N-03. Safety boots, helmet and lamp provided.", howToApply: "Bring your national ID to the Nyabihu Mine site office (Mon–Sat, 7:00–15:00) or call +250 788 112 340.", status: "Published", publishedOn: "Nov 28, 2026" },
    { id: "JOB-2026-015", positionId: "POS-2026-022", title: "Mineral sorters", siteId: "gatumba", category: "Mineral Sorter", openings: 4, dailyRateRwf: 5000, shift: "Day shift, 8 h", starts: "Dec 15, 2026", closes: "Dec 10, 2026", requirements: "18+ with national ID · able to read basic numbers", description: "Hand-sorting and washing cassiterite concentrate at the Gatumba processing yard.", howToApply: "Apply at the Gatumba Mine site office or send your name and ID number by SMS to +250 788 445 019.", status: "Published", publishedOn: "Nov 30, 2026" },
    { id: "JOB-2026-016", positionId: "POS-2026-023", title: "Licensed blaster", siteId: "musanze", category: "Supervisor", openings: 1, dailyRateRwf: 15000, shift: "Day shift", starts: "Jan 05, 2027", closes: "Dec 20, 2026", requirements: "Valid RMB blasting permit · 3 years' experience", description: "Plans and fires blasts for the Coltan shafts under the site manager.", howToApply: "Send your permit and CV to jobs@uwimana-coop.rw.", status: "Draft" },
  ] as JobAdvert[],
};
