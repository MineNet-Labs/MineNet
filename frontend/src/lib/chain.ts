// Lot passport, custody, escrow, financing and insurance: types and initial
// (empty) state. Mirrors the on-chain model in project.md (ERC-721 lot passport with
// signed events). Until the contracts are wired in, hashes are simulated.

export type OrgStatus = "Validated" | "Pending" | "Suspended";
export type Org = {
  name: string;
  kind: string;
  rdbNumber: string;
  tin: string;
  regulator: string;
  licence: string;
  licenceIssued: string;
  licenceExpiry: string;
  status: OrgStatus;
  validatedBy: string;
  validatedOn: string;
  validatedUntil: string;
  suspensionReason?: string;
  renewalRequested?: string;
  wallet: string;
  contact: string;
  email: string;
  phone: string;
  address: string;
};

export type EventKind =
  | "Registered"
  | "Inspection requested"
  | "Cleared at site"
  | "Inspected"
  | "Assayed"
  | "Listed"
  | "Sold"
  | "Escrow locked"
  | "Handover"
  | "In transit"
  | "Delivered"
  | "Stored"
  | "Escrow released"
  | "Financed"
  | "Lien released"
  | "Insured"
  | "Document added";

export type LotEvent = {
  id: string;
  lotId: string;
  kind: EventKind;
  actor: string;
  role: string;
  date: string;
  detail: string;
  hash: string;
};

export type PartyKind = "Transporter" | "Warehouse" | "Financier" | "Insurer";
export type Party = { id: string; name: string; kind: PartyKind; location: string; licence: string; regulator: string };

export type TransferStatus = "Awaiting handover" | "In transit" | "Delivered" | "Stored" | "Cancelled";
export type Transfer = {
  id: string;
  lotId: string;
  kind: "Transport" | "Warehouse";
  partyId: string;
  from: string;
  to: string;
  seal: string;
  vehicle?: string;
  status: TransferStatus;
  senderConfirmed: boolean;
  /** Who released the lot (the site manager when it leaves a mine site). */
  senderBy?: string;
  receiverConfirmed: boolean;
  created: string;
};

export type EscrowStatus = "Locked" | "Released" | "Refunded";
export type Escrow = {
  id: string;
  lotId: string;
  offerId?: string;
  buyer: string;
  amount: number;
  currency: "USD" | "RWF";
  status: EscrowStatus;
  locked: string;
  released?: string;
  lienRepaid?: number;
};

export type LoanStatus = "Requested" | "Active" | "Repaid" | "Declined";
export type Loan = {
  id: string;
  lotId: string;
  financierId: string;
  amount: number;
  currency: "USD" | "RWF";
  ratePct: number;
  termDays: number;
  status: LoanStatus;
  requested: string;
  due?: string;
  purpose: string;
};

export type PolicyStatus = "Requested" | "Quoted" | "Active" | "Expired" | "Declined";
export type Policy = {
  id: string;
  lotId: string;
  insurerId: string;
  cover: "Storage" | "Transit" | "Storage & transit";
  sumInsured: number;
  premium: number;
  currency: "USD" | "RWF";
  status: PolicyStatus;
  from: string;
  to: string;
};

export type ClaimStatus = "Filed" | "Approved" | "Rejected";
export type Claim = { id: string; policyId: string; lotId: string; reason: string; amount: number; currency: "USD" | "RWF"; status: ClaimStatus; filed: string; decided?: string; note?: string };

export type NoticeKind = "inspection" | "licence" | "offer" | "custody" | "payment" | "finance" | "alert";
/** `audience` is "miner" (default) or "insurer:<partyId>". */
export type Notice = { id: string; kind: NoticeKind; text: string; href: string; date: string; read: boolean; audience?: string };

export type OfferMsg = { by: "You" | "Buyer"; pricePerKg: number; quantityKg: number; note?: string; date: string };

/** Deterministic stand-in for an on-chain transaction hash. */
export function simHash(input: string) {
  let h1 = 0x811c9dc5;
  let out = "";
  for (let round = 0; round < 8; round++) {
    for (let i = 0; i < input.length; i++) h1 = Math.imul(h1 ^ (input.charCodeAt(i) + round), 16777619) >>> 0;
    out += h1.toString(16).padStart(8, "0");
  }
  return `0x${out}`;
}

export const chainSeed = {
  /** The signed-in company. Filled from the role registration; validated by the regulator. */
  org: {
    name: "",
    kind: "",
    rdbNumber: "",
    tin: "",
    regulator: "Rwanda Mines, Petroleum and Gas Board (RMB)",
    licence: "",
    licenceIssued: "",
    licenceExpiry: "",
    status: "Pending",
    validatedBy: "",
    validatedOn: "",
    validatedUntil: "",
    wallet: "",
    contact: "",
    email: "",
    phone: "",
    address: "",
  } as Org,

  parties: [] as Party[],

  events: [] as LotEvent[],

  transfers: [] as Transfer[],

  escrows: [] as Escrow[],

  loans: [] as Loan[],

  policies: [] as Policy[],

  claims: [] as Claim[],

  /** Which insurer is using the insurer portal (GROUP_INSURER until sign-in sets it). */
  insurerSessionId: "insurer",
  /** Premium rates (share of value per month) each insurer quotes with; set in the insurer portal. */
  insurerRates: {} as Record<string, Record<Policy["cover"], number>>,

  notices: [] as Notice[],
};
