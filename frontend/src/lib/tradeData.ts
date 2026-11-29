// Trade & Commerce: listings, buyer requests, offers, B2B contracts, orders
// and payment obligations. Types and sample data only (no store import), so
// the main seed can include it; actions live in ./trade.ts.

export const ME_ORG = "Kamonyi Minerals";
export const BUYER_ORG = "Goldline Trading";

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

const L = (id: string, mineral: string, lotId: string, seller: string, origin: string, availableKg: number, listedKg: number, priceKg: number, validity: string, status: ListingStatus): Listing =>
  ({ id, mineral, product: MINERAL_PRODUCTS[mineral], lotId, seller, origin, availableKg, listedKg, priceKg, validity, status, delivery: "Collection / delivery", created: "Sep 01, 2026" });

const V = (v: number, by: string, priceKg: number, qtyKg: number, date: string, note?: string): OfferVersion => ({ v, by, priceKg, qtyKg, date, note });

export const tradeSeed = {
  tradeWorkspace: "seller" as "seller" | "buyer",
  savedListings: ["LS-2026-016"] as string[],
  savedRequests: [] as string[],

  tradeLots: [
    { id: "LOT-RW-1047", mineral: "Gold", product: "Gold concentrate", eligibleKg: 200, origin: "Kamonyi", assay: "ASY-2026-0418" },
    { id: "LOT-RW-1046", mineral: "Coltan", product: "Coltan ore", eligibleKg: 850, origin: "Kamonyi", assay: "ASY-2026-0411" },
    { id: "LOT-RW-1044", mineral: "Tantalum", product: "Tantalum concentrate", eligibleKg: 500, origin: "Kamonyi", assay: "ASY-2026-0402" },
    { id: "LOT-RW-1043", mineral: "Gold", product: "Gold concentrate", eligibleKg: 80, origin: "Kamonyi", assay: "ASY-2026-0398" },
    { id: "LOT-RW-1042", mineral: "Cassiterite", product: "Cassiterite ore", eligibleKg: 600, origin: "Kamonyi", assay: "ASY-2026-0390" },
    { id: "LOT-RW-1041", mineral: "Wolframite", product: "Wolframite ore", eligibleKg: 320, origin: "Kamonyi", assay: "ASY-2026-0381" },
    { id: "LOT-RW-1048", mineral: "Coltan", product: "Coltan ore", eligibleKg: 400, origin: "Kamonyi", assay: "ASY-2026-0422" },
  ] as TradeLot[],

  tradeListings: [
    L("LS-2026-024", "Gold", "LOT-RW-1047", ME_ORG, "Kamonyi", 120, 200, 300, "Dec 30, 2026", "Published"),
    L("LS-2026-023", "Coltan", "LOT-RW-1046", ME_ORG, "Kamonyi", 850, 850, 65, "Dec 15, 2026", "Published"),
    L("LS-2026-022", "Tantalum", "LOT-RW-1044", ME_ORG, "Kamonyi", 420, 500, 92, "Dec 12, 2026", "Reserved"),
    L("LS-2026-021", "Gold", "LOT-RW-1043", ME_ORG, "Kamonyi", 80, 80, 310, "Dec 01, 2026", "Paused"),
    L("LS-2026-020", "Cassiterite", "LOT-RW-1042", ME_ORG, "Kamonyi", 600, 600, 28, "", "Draft"),
    L("LS-2026-019", "Wolframite", "LOT-RW-1041", ME_ORG, "Kamonyi", 320, 320, 42, "Dec 03, 2026", "Published"),
    L("LS-2026-018", "Coltan", "LOT-RW-1048", ME_ORG, "Kamonyi", 0, 400, 64, "Oct 30, 2026", "Expired"),
    L("LS-2026-017", "Coltan", "LOT-MU-2210", "Musanze Resources", "Musanze", 850, 850, 65, "Dec 20, 2026", "Published"),
    L("LS-2026-016", "Tantalum", "LOT-NY-3301", "Nyabihu Mining", "Nyabihu", 420, 420, 92, "Dec 18, 2026", "Published"),
    L("LS-2026-015", "Gold", "LOT-RH-0912", "Ruhango Cooperative", "Ruhango", 80, 80, 310, "Dec 22, 2026", "Published"),
    L("LS-2026-014", "Cassiterite", "LOT-RB-4410", "Rubavu Minerals", "Rubavu", 600, 600, 28, "Jan 10, 2027", "Published"),
    L("LS-2026-013", "Wolframite", "LOT-RT-1180", "Kivu Mining", "Rutsiro", 320, 320, 42, "Jan 05, 2027", "Published"),
  ] as Listing[],

  buyerRequests: [
    { id: "BR-2026-031", product: "Gold concentrate", mineral: "Gold", buyer: "Goldline Trading", qtyKg: 120, remainingKg: 120, minKg: 280, maxKg: 310, city: "Kigali", deadline: "Dec 15, 2026", status: "Receiving offers", requirements: ["linked official assay", "partial supply allowed", "bank transfer"], offers: 4, mine: true },
    { id: "BR-2026-030", product: "Coltan ore", mineral: "Coltan", buyer: "Kivu Metals", qtyKg: 1200, remainingKg: 1200, minKg: 60, maxKg: 68, city: "Rubavu", deadline: "Dec 20, 2026", status: "Under negotiation", requirements: ["linked official assay", "partial supply allowed", "bank transfer"], offers: 6 },
    { id: "BR-2026-029", product: "Cassiterite ore", mineral: "Cassiterite", buyer: "East Africa Smelters", qtyKg: 2000, remainingKg: 2000, minKg: 26, maxKg: 30, city: "Kigali", deadline: "Dec 28, 2026", status: "Published", requirements: ["linked official assay", "partial supply allowed", "bank transfer"], offers: 4 },
    { id: "BR-2026-028", product: "Tantalum concentrate", mineral: "Tantalum", buyer: "Great Lakes Metals", qtyKg: 300, remainingKg: 100, minKg: 88, maxKg: 95, city: "Kigali", deadline: "Dec 10, 2026", status: "Receiving offers", requirements: ["linked official assay", "full lot only", "letter of credit"], offers: 2 },
    { id: "BR-2026-027", product: "Wolframite ore", mineral: "Wolframite", buyer: "Goldline Trading", qtyKg: 500, remainingKg: 500, minKg: 40, maxKg: 45, city: "Kigali", deadline: "Jan 08, 2027", status: "Published", requirements: ["linked official assay", "partial supply allowed", "bank transfer"], offers: 1, mine: true },
    { id: "BR-2026-026", product: "Coltan ore", mineral: "Coltan", buyer: "Goldline Trading", qtyKg: 800, remainingKg: 0, minKg: 62, maxKg: 66, city: "Kigali", deadline: "Oct 20, 2026", status: "Closed", requirements: ["linked official assay", "bank transfer"], offers: 5, mine: true },
  ] as BuyerRequest[],

  tradeOffers: [
    { id: "OF-2026-041", mineral: "Gold", counterparty: "Goldline Trading", direction: "received", qtyKg: 120, priceKg: 300, expires: "Nov 28, 2026", status: "Pending response", requestId: "BR-2026-031", listingId: "LS-2026-024", versions: [V(1, ME_ORG, 310, 120, "Nov 20, 2026"), V(2, "Goldline Trading", 295, 120, "Nov 24, 2026", "Counteroffer"), V(3, "Goldline Trading", 300, 120, "Nov 26, 2026", "Final counteroffer, payment by bank transfer")] },
    { id: "OF-2026-040", mineral: "Coltan", counterparty: "Kivu Metals", direction: "sent", qtyKg: 800, priceKg: 65, expires: "Sep 20, 2026", status: "Accepted", contractId: "CT-2026-017", requestId: "BR-2026-030", versions: [V(1, ME_ORG, 65, 800, "Sep 12, 2026")] },
    { id: "OF-2026-039", mineral: "Gold", counterparty: "Goldline Trading", direction: "received", qtyKg: 80, priceKg: 310, expires: "Oct 03, 2026", status: "Accepted", contractId: "CT-2026-015", versions: [V(1, "Goldline Trading", 310, 80, "Sep 28, 2026")] },
    { id: "OF-2026-038", mineral: "Tantalum", counterparty: "Great Lakes Metals", direction: "received", qtyKg: 200, priceKg: 92, expires: "Dec 04, 2026", status: "Pending response", requestId: "BR-2026-028", listingId: "LS-2026-022", versions: [V(1, "Great Lakes Metals", 92, 200, "Nov 25, 2026")] },
    { id: "OF-2026-037", mineral: "Coltan", counterparty: "Goldline Trading", direction: "sent", qtyKg: 150, priceKg: 65, expires: "Sep 29, 2026", status: "Expired", versions: [V(1, ME_ORG, 65, 150, "Sep 22, 2026")] },
    { id: "OF-2026-036", mineral: "Cassiterite", counterparty: "Kivu Metals", direction: "received", qtyKg: 600, priceKg: 28, expires: "—", status: "Rejected", versions: [V(1, "Kivu Metals", 24, 600, "Sep 18, 2026", "Below floor price")] },
    { id: "OF-2026-035", mineral: "Wolframite", counterparty: "East Africa Smelters", direction: "received", qtyKg: 320, priceKg: 41, expires: "Dec 06, 2026", status: "Countered", listingId: "LS-2026-019", versions: [V(1, "East Africa Smelters", 39, 320, "Nov 22, 2026"), V(2, ME_ORG, 41, 320, "Nov 25, 2026", "Counter at USD 41 / kg")] },
    { id: "OF-2026-034", mineral: "Cassiterite", counterparty: "East Africa Smelters", direction: "sent", qtyKg: 600, priceKg: 28, expires: "Dec 08, 2026", status: "Pending response", requestId: "BR-2026-029", versions: [V(1, ME_ORG, 28, 600, "Nov 26, 2026")] },
    { id: "OF-2026-033", mineral: "Gold", counterparty: "Goldline Trading", direction: "received", qtyKg: 120, priceKg: 300, expires: "Sep 30, 2026", status: "Accepted", contractId: "CT-2026-018", versions: [V(1, "Goldline Trading", 300, 120, "Sep 25, 2026")] },
  ] as Offer[],

  contracts: [
    { id: "CT-2026-018", type: "Spot purchase", counterparty: "Goldline Trading", mineral: "Gold", qtyKg: 120, totalUsd: 36000, termEnds: "Dec 15, 2026", status: "Awaiting signatures", offerId: "OF-2026-033", signed: { seller: false, buyer: true }, payment: "30% deposit · 70% on delivery", incoterm: "DAP Kigali", events: [{ date: "Nov 22, 2026", text: "Draft created from accepted offer OF-2026-033", by: ME_ORG }, { date: "Nov 24, 2026", text: "Sent for signature", by: ME_ORG }, { date: "Nov 25, 2026", text: "Signed by Goldline Trading", by: "Goldline Trading" }] },
    { id: "CT-2026-017", type: "Mineral supply", counterparty: "Kivu Metals", mineral: "Coltan", qtyKg: 800, totalUsd: 52000, termEnds: "Dec 30, 2026", status: "Active", offerId: "OF-2026-040", signed: { seller: true, buyer: true }, payment: "30% deposit · 70% on delivery", incoterm: "FCA Kigali", events: [{ date: "Sep 20, 2026", text: "Draft created from accepted offer OF-2026-040", by: ME_ORG }, { date: "Sep 24, 2026", text: "Signed by both parties", by: "Kivu Metals" }, { date: "Sep 24, 2026", text: "Order ORD-2026-027 created", by: "MineNet" }] },
    { id: "CT-2026-016", type: "Offtake", counterparty: "Great Lakes Metals", mineral: "Tantalum", qtyKg: 200, totalUsd: 18400, termEnds: "Dec 31, 2026", status: "Partially fulfilled", signed: { seller: true, buyer: true }, payment: "50% deposit · 50% on delivery", incoterm: "DAP Kigali", events: [{ date: "Aug 30, 2026", text: "Signed by both parties", by: "Great Lakes Metals" }] },
    { id: "CT-2026-015", type: "Framework", counterparty: "Goldline Trading", mineral: "Gold", qtyKg: 80, totalUsd: 24800, termEnds: "Dec 31, 2026", status: "Draft", offerId: "OF-2026-039", signed: { seller: false, buyer: false }, payment: "100% on delivery", incoterm: "DAP Kigali", events: [{ date: "Oct 03, 2026", text: "Draft created from accepted offer OF-2026-039", by: ME_ORG }] },
    { id: "CT-2026-014", type: "Long-term supply", counterparty: "East Africa Smelters", mineral: "Cassiterite", qtyKg: 600, totalUsd: 16800, termEnds: "Jun 30, 2027", status: "In review", signed: { seller: false, buyer: false }, payment: "Letter of credit", incoterm: "FOB Mombasa", events: [{ date: "Nov 10, 2026", text: "Shared with East Africa Smelters for review", by: ME_ORG }] },
    { id: "CT-2026-013", type: "Purchase", counterparty: "Kivu Metals", mineral: "Coltan", qtyKg: 150, totalUsd: 9750, termEnds: "Dec 20, 2026", status: "Disputed", signed: { seller: true, buyer: true }, payment: "100% on delivery", incoterm: "FCA Kigali", dispute: "Buyer reports 4 kg short on delivery DN-0882", events: [{ date: "Sep 02, 2026", text: "Signed by both parties", by: "Kivu Metals" }, { date: "Oct 18, 2026", text: "Dispute raised: buyer reports 4 kg short on delivery DN-0882", by: "Kivu Metals" }] },
    { id: "CT-2026-012", type: "Purchase", counterparty: "Goldline Trading", mineral: "Gold", qtyKg: 80, totalUsd: 24800, termEnds: "Nov 30, 2026", status: "Fulfilled", signed: { seller: true, buyer: true }, payment: "100% on delivery", incoterm: "DAP Kigali", events: [{ date: "Aug 12, 2026", text: "Signed by both parties", by: "Goldline Trading" }, { date: "Oct 05, 2026", text: "Fulfilled and settled", by: "MineNet" }] },
    { id: "CT-2026-011", type: "Mineral supply", counterparty: "East Africa Smelters", mineral: "Cassiterite", qtyKg: 600, totalUsd: 16800, termEnds: "Oct 31, 2026", status: "Fulfilled", signed: { seller: true, buyer: true }, payment: "30% deposit · 70% on delivery", incoterm: "FOB Mombasa", events: [{ date: "Jul 14, 2026", text: "Signed by both parties", by: "East Africa Smelters" }] },
  ] as Contract[],

  orders: [
    { id: "ORD-2026-027", contractId: "CT-2026-017", buyer: "Kivu Metals", mineral: "Coltan", qtyKg: 800, fulfilledKg: 300, totalUsd: 52000, status: "Partially fulfilled", due: "Dec 15, 2026", milestone: "Final delivery", deliveries: [{ date: "Oct 30, 2026", kg: 300, ref: "DN-0901" }] },
    { id: "ORD-2026-026", contractId: "CT-2026-016", buyer: "Great Lakes Metals", mineral: "Tantalum", qtyKg: 200, fulfilledKg: 0, totalUsd: 18400, status: "Confirmed", due: "Dec 05, 2026", milestone: "Allocation", deliveries: [] },
    { id: "ORD-2026-025", contractId: "CT-2026-012", buyer: "Goldline Trading", mineral: "Gold", qtyKg: 80, fulfilledKg: 80, totalUsd: 24800, status: "Delivered", due: "Nov 20, 2026", milestone: "Final payment", deliveries: [{ date: "Nov 18, 2026", kg: 80, ref: "DN-0910" }] },
    { id: "ORD-2026-024", contractId: "CT-2026-011", buyer: "East Africa Smelters", mineral: "Cassiterite", qtyKg: 600, fulfilledKg: 600, totalUsd: 16800, status: "Completed", due: "Oct 25, 2026", milestone: "Closed", deliveries: [{ date: "Oct 10, 2026", kg: 600, ref: "DN-0874" }] },
    { id: "ORD-2026-023", contractId: "CT-2026-013", buyer: "Kivu Metals", mineral: "Coltan", qtyKg: 150, fulfilledKg: 150, totalUsd: 9750, status: "Disputed", due: "Oct 15, 2026", milestone: "Dispute resolution", deliveries: [{ date: "Oct 12, 2026", kg: 150, ref: "DN-0882" }] },
    { id: "ORD-2026-022", contractId: "CT-2026-018", buyer: "Goldline Trading", mineral: "Gold", qtyKg: 100, fulfilledKg: 0, totalUsd: 30000, status: "Awaiting confirmation", due: "Dec 18, 2026", milestone: "Confirmation", deliveries: [] },
    { id: "ORD-2026-021", contractId: "CT-2026-016", buyer: "Great Lakes Metals", mineral: "Tantalum", qtyKg: 100, fulfilledKg: 0, totalUsd: 9200, status: "Processing", due: "Dec 02, 2026", milestone: "Dispatch", deliveries: [] },
    { id: "ORD-2026-020", contractId: "CT-2026-016", buyer: "Great Lakes Metals", mineral: "Tantalum", qtyKg: 100, fulfilledKg: 100, totalUsd: 9200, status: "Dispatched", due: "Nov 30, 2026", milestone: "Delivery confirmation", deliveries: [{ date: "Nov 25, 2026", kg: 100, ref: "DN-0915" }] },
  ] as Order[],

  payments: [
    { id: "PAY-2026-062", milestone: "Final", orderId: "ORD-2026-025", payer: "Goldline Trading", payee: ME_ORG, amountUsd: 8400, paidUsd: 0, due: "Nov 20, 2026", state: "Overdue" },
    { id: "PAY-2026-061", milestone: "Deposit", orderId: "ORD-2026-027", payer: "Kivu Metals", payee: ME_ORG, amountUsd: 15600, paidUsd: 0, due: "Dec 02, 2026", state: "Pending" },
    { id: "PAY-2026-060", milestone: "Delivery", orderId: "ORD-2026-026", payer: "Great Lakes Metals", payee: ME_ORG, amountUsd: 9200, paidUsd: 9200, due: "Dec 05, 2026", state: "Manual record", method: "Bank transfer", reference: "BK-TRX-55120" },
    { id: "PAY-2026-059", milestone: "Final", orderId: "ORD-2026-024", payer: "East Africa Smelters", payee: ME_ORG, amountUsd: 16800, paidUsd: 16800, due: "Oct 25, 2026", state: "Reconciled", method: "Bank transfer", reference: "BK-TRX-54871" },
    { id: "PAY-2026-058", milestone: "Deposit", orderId: "ORD-2026-023", payer: "Kivu Metals", payee: ME_ORG, amountUsd: 2925, paidUsd: 2925, due: "Sep 20, 2026", state: "Reconciled", method: "Bank transfer", reference: "BK-TRX-53990" },
    { id: "PAY-2026-057", milestone: "Final", orderId: "ORD-2026-022", payer: "Goldline Trading", payee: ME_ORG, amountUsd: 21000, paidUsd: 0, due: "Dec 18, 2026", state: "Pending" },
    { id: "PAY-2026-056", milestone: "Deposit", orderId: "ORD-2026-022", payer: "Goldline Trading", payee: ME_ORG, amountUsd: 9000, paidUsd: 4500, due: "Dec 01, 2026", state: "Partially paid", method: "Bank transfer", reference: "BK-TRX-55002" },
    { id: "PAY-2026-055", milestone: "Delivery", orderId: "ORD-2026-025", payer: "Goldline Trading", payee: ME_ORG, amountUsd: 16400, paidUsd: 16400, due: "Nov 18, 2026", state: "Reconciled", method: "Bank transfer", reference: "BK-TRX-54990" },
    { id: "PAY-2026-054", milestone: "Final", orderId: "ORD-2026-023", payer: "Kivu Metals", payee: ME_ORG, amountUsd: 6825, paidUsd: 0, due: "Oct 20, 2026", state: "Overdue" },
  ] as Payment[],

  tradeDocs: [
    { id: "TD-0012", name: "Purchase agreement CT-2026-018", kind: "Contract", ref: "CT-2026-018", party: "Goldline Trading", date: "Nov 22, 2026", fileName: "CT-2026-018.pdf" },
    { id: "TD-0011", name: "Assay certificate ASY-2026-0418", kind: "Assay certificate", ref: "LS-2026-024", party: "Rwanda Mines Board", date: "Nov 02, 2026", fileName: "ASY-2026-0418.pdf" },
    { id: "TD-0010", name: "Commercial invoice INV-2026-118", kind: "Invoice", ref: "ORD-2026-025", party: "Goldline Trading", date: "Nov 18, 2026", fileName: "INV-2026-118.pdf" },
    { id: "TD-0009", name: "Delivery note DN-0910", kind: "Delivery note", ref: "ORD-2026-025", party: "Goldline Trading", date: "Nov 18, 2026", fileName: "DN-0910.pdf" },
    { id: "TD-0008", name: "Packing list PL-2026-077", kind: "Packing list", ref: "ORD-2026-027", party: "Kivu Metals", date: "Oct 30, 2026", fileName: "PL-2026-077.pdf" },
    { id: "TD-0007", name: "Certificate of origin COO-2026-0312", kind: "Certificate of origin", ref: "ORD-2026-024", party: "Rwanda Mines Board", date: "Oct 08, 2026", fileName: "COO-2026-0312.pdf" },
    { id: "TD-0006", name: "Payment proof BK-TRX-54871", kind: "Payment proof", ref: "PAY-2026-059", party: "East Africa Smelters", date: "Oct 25, 2026", fileName: "BK-TRX-54871.pdf" },
    { id: "TD-0005", name: "Supply agreement CT-2026-017", kind: "Contract", ref: "CT-2026-017", party: "Kivu Metals", date: "Sep 24, 2026", fileName: "CT-2026-017.pdf" },
  ] as TradeDoc[],

  partners: [
    { id: "PT-001", name: "Goldline Trading", kind: "Buyer", country: "Rwanda", city: "Kigali", verified: true, since: "Mar 2024", contact: "Aline Mukamana", email: "trade@goldline.rw", minerals: ["Gold", "Coltan", "Wolframite"] },
    { id: "PT-002", name: "Kivu Metals", kind: "Buyer", country: "Rwanda", city: "Rubavu", verified: true, since: "Jan 2025", contact: "Patrick Habimana", email: "buying@kivumetals.rw", minerals: ["Coltan", "Cassiterite"] },
    { id: "PT-003", name: "Great Lakes Metals", kind: "Buyer", country: "Rwanda", city: "Kigali", verified: true, since: "Jun 2025", contact: "Diane Uwase", email: "ops@greatlakesmetals.com", minerals: ["Tantalum", "Coltan"] },
    { id: "PT-004", name: "East Africa Smelters", kind: "Buyer", country: "Kenya", city: "Mombasa", verified: true, since: "Aug 2024", contact: "James Otieno", email: "procurement@easmelters.co.ke", minerals: ["Cassiterite", "Wolframite", "Tin"] },
    { id: "PT-005", name: "Musanze Resources", kind: "Seller", country: "Rwanda", city: "Musanze", verified: true, since: "Feb 2025", contact: "Eric Nshimiyimana", email: "sales@musanzeres.rw", minerals: ["Coltan"] },
    { id: "PT-006", name: "Nyabihu Mining", kind: "Seller", country: "Rwanda", city: "Nyabihu", verified: true, since: "Apr 2025", contact: "Claudine Ingabire", email: "info@nyabihumining.rw", minerals: ["Tantalum"] },
    { id: "PT-007", name: "Ruhango Cooperative", kind: "Seller", country: "Rwanda", city: "Ruhango", verified: false, since: "Oct 2026", contact: "Jean Paul Mugisha", email: "coop@ruhango.rw", minerals: ["Gold"] },
    { id: "PT-008", name: "Rubavu Minerals", kind: "Buyer & seller", country: "Rwanda", city: "Rubavu", verified: true, since: "Nov 2024", contact: "Sandrine Umutoni", email: "trade@rubavuminerals.rw", minerals: ["Cassiterite", "Coltan"] },
  ] as Partner[],

  tradeActivity: [
    { id: "TA-0012", area: "offer", ref: "OF-2026-041", text: "Goldline Trading sent version 3 of offer OF-2026-041", by: "Goldline Trading", date: "Nov 26, 2026 · 14:10" },
    { id: "TA-0011", area: "offer", ref: "OF-2026-034", text: "Offer OF-2026-034 sent to East Africa Smelters", by: ME_ORG, date: "Nov 26, 2026 · 09:32" },
    { id: "TA-0010", area: "contract", ref: "CT-2026-018", text: "Goldline Trading signed CT-2026-018", by: "Goldline Trading", date: "Nov 25, 2026 · 16:45" },
    { id: "TA-0009", area: "order", ref: "ORD-2026-020", text: "100 kg dispatched on ORD-2026-020 (DN-0915)", by: ME_ORG, date: "Nov 25, 2026 · 11:20" },
    { id: "TA-0008", area: "payment", ref: "PAY-2026-062", text: "Final payment PAY-2026-062 is overdue", by: "MineNet", date: "Nov 21, 2026 · 08:00" },
    { id: "TA-0007", area: "order", ref: "ORD-2026-025", text: "ORD-2026-025 delivered: 80 kg received by Goldline Trading", by: "Goldline Trading", date: "Nov 18, 2026 · 15:02" },
    { id: "TA-0006", area: "listing", ref: "LS-2026-024", text: "Listing LS-2026-024 published", by: ME_ORG, date: "Nov 02, 2026 · 10:15" },
    { id: "TA-0005", area: "order", ref: "ORD-2026-027", text: "300 kg delivered on ORD-2026-027 (DN-0901)", by: ME_ORG, date: "Oct 30, 2026 · 13:40" },
    { id: "TA-0004", area: "payment", ref: "PAY-2026-059", text: "PAY-2026-059 reconciled against BK-TRX-54871", by: ME_ORG, date: "Oct 25, 2026 · 09:05" },
    { id: "TA-0003", area: "contract", ref: "CT-2026-013", text: "Kivu Metals raised a dispute on CT-2026-013", by: "Kivu Metals", date: "Oct 18, 2026 · 12:30" },
  ] as TradeActivity[],

  /** Completed trade value by month (USD), Jun → Nov 2026. */
  tradeSeries: [58000, 84000, 74000, 118000, 108000, 146000],
};
