// Trade & Commerce: listings, buyer requests, offers, B2B contracts, orders
// and payment obligations. Types and initial (empty) state only (no store import), so
// the main seed can include it; actions live in ./trade.ts.

/** The signed-in company on the trade desk (selling side). */
export const ME_ORG = "Your company";
/** The same company acting on the buying side of the desk. */
export const BUYER_ORG = "Your company (buying)";

export type ListingStatus = "Published" | "Reserved" | "Paused" | "Draft" | "Expired" | "Withdrawn";
export type Listing = {
  id: string; mineral: string; product: string; lotId: string; seller: string; origin: string;
  availableKg: number; listedKg: number; priceKg: number; validity: string; status: ListingStatus; delivery: string; created: string;
};

/** Eligible lots a seller can list from (inspected, with linked source records). */
export type TradeLot = { id: string; mineral: string; product: string; eligibleKg: number; origin: string; assay: string };

export type RequestStatus = "Published" | "Receiving offers" | "Under negotiation" | "Closed";
export type BuyerRequest = {
  id: string; product: string; mineral: string; buyer: string; qtyKg: number; remainingKg: number; minKg: number; maxKg: number;
  city: string; deadline: string; status: RequestStatus; requirements: string[]; offers: number; mine?: boolean;
};

export type OfferStatus = "Pending response" | "Countered" | "Accepted" | "Rejected" | "Expired" | "Withdrawn";
export type OfferVersion = { v: number; by: string; priceKg: number; qtyKg: number; date: string; note?: string };
export type Offer = {
  id: string; mineral: string; counterparty: string; direction: "received" | "sent"; qtyKg: number; priceKg: number;
  expires: string; status: OfferStatus; listingId?: string; requestId?: string; contractId?: string; versions: OfferVersion[];
};

export type ContractStatus = "Draft" | "In review" | "Awaiting signatures" | "Active" | "Partially fulfilled" | "Fulfilled" | "Disputed";
export type ContractEvent = { date: string; text: string; by: string };
export type Contract = {
  id: string; type: string; counterparty: string; mineral: string; qtyKg: number; totalUsd: number; termEnds: string; status: ContractStatus;
  offerId?: string; signed: { seller: boolean; buyer: boolean }; payment: string; incoterm: string; events: ContractEvent[]; dispute?: string;
};

export type OrderStatus = "Awaiting confirmation" | "Confirmed" | "Processing" | "Partially fulfilled" | "Dispatched" | "Delivered" | "Completed" | "Disputed";
export type Order = {
  id: string; contractId: string; buyer: string; mineral: string; qtyKg: number; fulfilledKg: number; totalUsd: number;
  status: OrderStatus; due: string; milestone: string; deliveries: { date: string; kg: number; ref: string }[];
};

export type PayState = "Pending" | "Overdue" | "Manual record" | "Partially paid" | "Reconciled" | "Adjustment";
export type Payment = {
  id: string; milestone: "Deposit" | "Delivery" | "Final"; orderId: string; payer: string; payee: string; amountUsd: number; paidUsd: number;
  due: string; state: PayState; method?: string; reference?: string;
};

export type TradeDocKind = "Contract" | "Assay certificate" | "Invoice" | "Packing list" | "Certificate of origin" | "Delivery note" | "Payment proof";
export type TradeDoc = { id: string; name: string; kind: TradeDocKind; ref: string; party: string; date: string; fileName: string };

export type Partner = { id: string; name: string; kind: "Buyer" | "Seller" | "Buyer & seller"; country: string; city: string; verified: boolean; since: string; contact: string; email: string; minerals: string[] };

export type TradeArea = "listing" | "request" | "offer" | "contract" | "order" | "payment";
export type TradeActivity = { id: string; area: TradeArea; ref: string; text: string; by: string; date: string };

export const MINERAL_PRODUCTS: Record<string, string> = {
  Gold: "Gold concentrate", Coltan: "Coltan ore", Tantalum: "Tantalum concentrate", Cassiterite: "Cassiterite ore", Wolframite: "Wolframite ore", Tin: "Tin concentrate",
};
export const PAY_TERMS = ["30% deposit · 70% on delivery", "50% deposit · 50% on delivery", "100% on delivery", "Letter of credit"];
export const INCOTERMS = ["FCA Kigali", "DAP Kigali", "FOB Mombasa", "CIF Dar es Salaam"];
export const CONTRACT_TYPES = ["Spot purchase", "Mineral supply", "Offtake", "Framework", "Long-term supply", "Purchase"];

export const tradeSeed = {
  tradeWorkspace: "seller" as "seller" | "buyer",
  savedListings: [] as string[],
  savedRequests: [] as string[],

  tradeLots: [] as TradeLot[],

  tradeListings: [] as Listing[],

  buyerRequests: [] as BuyerRequest[],

  tradeOffers: [] as Offer[],

  contracts: [] as Contract[],

  orders: [] as Order[],

  payments: [] as Payment[],

  tradeDocs: [] as TradeDoc[],

  partners: [] as Partner[],

  tradeActivity: [] as TradeActivity[],

  /** Completed trade value by month (USD), Jun → Nov 2026. */
};
