// Company HQ commercial data: offtake agreements and buyer KYC. Only HQ negotiates
// supply agreements, signs off-take contracts and issues release orders.

export type OfftakeStatus = "Draft" | "Awaiting counterparty signature" | "Active" | "Expired";
export type Offtake = {
  id: string;
  buyer: string;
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
};
