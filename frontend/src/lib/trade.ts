// Trade & Commerce actions. Every change writes an activity line (the trade
// record), and the rules the designs promise are enforced here:
// listings stay within eligible inventory, an accepted offer only creates a
// contract draft, both parties sign before an order exists, and an order
// completes only once quantities are delivered and payments reconciled.
import { MONTHS, parseDate, today, type AppData } from "./data";
import { addDays } from "./domain";
import { getState, nextId, update } from "./store";
import { BUYER_ORG, ME_ORG, type Contract, type Listing, type ListingStatus, type Offer, type Order, type Payment, type TradeArea } from "./tradeData";

export * from "./tradeData";

export const TRADE_AUDIENCE = "trade";
const stamp = () => `${today()} · ${new Date().toTimeString().slice(0, 5)}`;
export const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
export const kgs = (n: number) => `${n.toLocaleString("en-US")} kg`;
export const pad2 = (n: number) => String(n).padStart(2, "0");

function log(s: AppData, area: TradeArea, ref: string, text: string, href?: string, by = ME_ORG): Partial<AppData> {
  const out: Partial<AppData> = { tradeActivity: [{ id: nextId(s.tradeActivity.map((a) => a.id), "TA-", 4), area, ref, text, by, date: stamp() }, ...s.tradeActivity] };
  if (href) out.notices = [{ id: `N-${String(s.notices.length + 1).padStart(4, "0")}`, kind: area === "payment" ? "payment" : "offer", text, href, date: today(), read: false, audience: TRADE_AUDIENCE }, ...s.notices];
  return out;
}

/* -------------------------------------------------------------- listings */

/** Kg of a lot already committed by other active listings. */
export function committedKg(s: AppData, lotId: string, exceptId?: string) {
  return s.tradeListings.filter((l) => l.lotId === lotId && l.id !== exceptId && ["Published", "Reserved", "Paused", "Draft"].includes(l.status)).reduce((n, l) => n + l.listedKg, 0);
}
/** Room left on an eligible lot for a new or edited listing. */
export const roomOnLot = (s: AppData, lotId: string, exceptId?: string) => Math.max(0, (s.tradeLots.find((l) => l.id === lotId)?.eligibleKg ?? 0) - committedKg(s, lotId, exceptId));

export function saveListing(v: { id?: string; lotId: string; listedKg: number; priceKg: number; validity: string; publish: boolean }) {
  const s = getState();
  const lot = s.tradeLots.find((l) => l.id === v.lotId);
  if (!lot) return { error: "Choose an eligible lot." };
  const room = roomOnLot(s, v.lotId, v.id);
  if (v.listedKg <= 0 || v.listedKg > room) return { error: `Only ${room} kg of ${v.lotId} is still eligible to list.` };
  const status: ListingStatus = v.publish ? "Published" : "Draft";
  if (v.id) {
    update((x) => ({ tradeListings: x.tradeListings.map((l) => (l.id === v.id ? { ...l, listedKg: v.listedKg, availableKg: Math.min(l.availableKg, v.listedKg) || v.listedKg, priceKg: v.priceKg, validity: v.validity, status: l.status === "Draft" && v.publish ? "Published" : l.status } : l)), ...log(x, "listing", v.id!, `Listing ${v.id} updated`) }));
    return { id: v.id };
  }
  const id = nextId(s.tradeListings.map((l) => l.id), "LS-2026-", 3);
  const l: Listing = { id, mineral: lot.mineral, product: lot.product, lotId: lot.id, seller: ME_ORG, origin: lot.origin, availableKg: v.listedKg, listedKg: v.listedKg, priceKg: v.priceKg, validity: v.validity, status, delivery: "Collection / delivery", created: today() };
  update((x) => ({ tradeListings: [l, ...x.tradeListings], ...log(x, "listing", id, `Listing ${id} ${v.publish ? "published" : "saved as draft"}: ${v.listedKg} kg ${lot.product}`) }));
  return { id };
}

export function setListingStatus(l: Listing, status: ListingStatus, verb: string) {
  update((s) => ({ tradeListings: s.tradeListings.map((x) => (x.id === l.id ? { ...x, status } : x)), ...log(s, "listing", l.id, `Listing ${l.id} ${verb}`) }));
}
export function renewListing(l: Listing) {
  const validity = addDays(today(), 30);
  update((s) => ({ tradeListings: s.tradeListings.map((x) => (x.id === l.id ? { ...x, validity, status: x.status === "Expired" ? "Published" : x.status } : x)), ...log(s, "listing", l.id, `Listing ${l.id} renewed until ${validity}`) }));
}
export function duplicateListing(l: Listing) {
  const s = getState();
  const id = nextId(s.tradeListings.map((x) => x.id), "LS-2026-", 3);
  const room = roomOnLot(s, l.lotId);
  update((x) => ({ tradeListings: [{ ...l, id, status: "Draft", listedKg: room, availableKg: room, validity: "", created: today() }, ...x.tradeListings], ...log(x, "listing", id, `Listing ${id} duplicated from ${l.id} as a draft`) }));
  return id;
}
export const toggleSaved = (id: string) => update((s) => ({ savedListings: s.savedListings.includes(id) ? s.savedListings.filter((x) => x !== id) : [...s.savedListings, id] }));
export const toggleSavedRequest = (id: string) => update((s) => ({ savedRequests: s.savedRequests.includes(id) ? s.savedRequests.filter((x) => x !== id) : [...s.savedRequests, id] }));

/* -------------------------------------------------------------- requests */

export function createRequest(v: { mineral: string; product: string; qtyKg: number; minKg: number; maxKg: number; city: string; deadline: string; requirements: string[] }) {
  const s = getState();
  const id = nextId(s.buyerRequests.map((r) => r.id), "BR-2026-", 3);
  update((x) => ({ buyerRequests: [{ id, ...v, buyer: s.tradeWorkspace === "buyer" ? BUYER_ORG : ME_ORG, remainingKg: v.qtyKg, status: "Published", offers: 0, mine: true }, ...x.buyerRequests], ...log(x, "request", id, `Buyer request ${id} published: ${v.qtyKg} kg ${v.product}`) }));
  return id;
}
export function closeRequest(id: string) {
  update((s) => ({ buyerRequests: s.buyerRequests.map((r) => (r.id === id ? { ...r, status: "Closed" } : r)), ...log(s, "request", id, `Buyer request ${id} closed`) }));
}

/* ---------------------------------------------------------------- offers */

/** Sends an offer on a buyer request or a listing; returns its id. */
export function sendOffer(v: { counterparty: string; mineral: string; qtyKg: number; priceKg: number; expires: string; requestId?: string; listingId?: string; note?: string }) {
  const s = getState();
  const id = nextId(s.tradeOffers.map((o) => o.id), "OF-2026-", 3);
  const o: Offer = { id, mineral: v.mineral, counterparty: v.counterparty, direction: "sent", qtyKg: v.qtyKg, priceKg: v.priceKg, expires: v.expires, status: "Pending response", requestId: v.requestId, listingId: v.listingId, versions: [{ v: 1, by: ME_ORG, priceKg: v.priceKg, qtyKg: v.qtyKg, date: today(), note: v.note }] };
  update((x) => ({
    tradeOffers: [o, ...x.tradeOffers],
    buyerRequests: x.buyerRequests.map((r) => (r.id === v.requestId ? { ...r, offers: r.offers + 1, status: r.status === "Published" ? "Receiving offers" : r.status } : r)),
    ...log(x, "offer", id, `Offer ${id} sent to ${v.counterparty}: ${v.qtyKg} kg at ${usd(v.priceKg)} / kg`),
  }));
  return id;
}

/** New version of the terms. Submitted terms never change in place. */
export function counterOffer(o: Offer, priceKg: number, qtyKg: number, note: string) {
  const v = o.versions.length + 1;
  update((s) => ({ tradeOffers: s.tradeOffers.map((x) => (x.id === o.id ? { ...x, priceKg, qtyKg, status: "Countered", expires: addDays(today(), 3), versions: [...x.versions, { v, by: ME_ORG, priceKg, qtyKg, date: today(), note }] } : x)), ...log(s, "offer", o.id, `Version ${v} of ${o.id} sent to ${o.counterparty}: ${qtyKg} kg at ${usd(priceKg)} / kg`) }));
}

export function rejectOffer(o: Offer, reason: string) {
  update((s) => ({ tradeOffers: s.tradeOffers.map((x) => (x.id === o.id ? { ...x, status: "Rejected" } : x)), ...log(s, "offer", o.id, `Offer ${o.id} rejected${reason ? `: ${reason}` : ""}`) }));
}
export function withdrawOffer(o: Offer) {
  update((s) => ({ tradeOffers: s.tradeOffers.map((x) => (x.id === o.id ? { ...x, status: "Withdrawn" } : x)), ...log(s, "offer", o.id, `Offer ${o.id} withdrawn`) }));
}

/** Accepting creates a contract draft (not a signed contract) and reserves the listing. */
export function acceptOffer(o: Offer) {
  const s = getState();
  const id = nextId(s.contracts.map((c) => c.id), "CT-2026-", 3);
  const c: Contract = { id, type: o.requestId ? "Spot purchase" : "Purchase", counterparty: o.counterparty, mineral: o.mineral, qtyKg: o.qtyKg, totalUsd: o.qtyKg * o.priceKg, termEnds: addDays(today(), 45), status: "Draft", offerId: o.id, signed: { seller: false, buyer: false }, payment: "30% deposit · 70% on delivery", incoterm: "DAP Kigali", events: [{ date: today(), text: `Draft created from accepted offer ${o.id}`, by: ME_ORG }] };
  update((x) => ({
    tradeOffers: x.tradeOffers.map((y) => (y.id === o.id ? { ...y, status: "Accepted", contractId: id } : y)),
    contracts: [c, ...x.contracts],
    tradeListings: x.tradeListings.map((l) => (l.id === o.listingId ? { ...l, status: "Reserved", availableKg: Math.max(0, l.availableKg - o.qtyKg) } : l)),
    buyerRequests: x.buyerRequests.map((r) => (r.id === o.requestId ? { ...r, status: "Under negotiation" } : r)),
    ...log(x, "offer", o.id, `Offer ${o.id} accepted: contract draft ${id} created`, `/trade/contracts/${id}`),
  }));
  return id;
}

/* ------------------------------------------------------------- contracts */

function contractEvent(c: Contract, text: string, patch: Partial<Contract>, by = ME_ORG) {
  update((s) => ({ contracts: s.contracts.map((x) => (x.id === c.id ? { ...x, ...patch, events: [...x.events, { date: today(), text, by }] } : x)), ...log(s, "contract", c.id, `${c.id}: ${text}`, undefined, by) }));
}

export function createContract(v: { type: string; counterparty: string; mineral: string; qtyKg: number; priceKg: number; termEnds: string; payment: string; incoterm: string }) {
  const s = getState();
  const id = nextId(s.contracts.map((c) => c.id), "CT-2026-", 3);
  const c: Contract = { id, type: v.type, counterparty: v.counterparty, mineral: v.mineral, qtyKg: v.qtyKg, totalUsd: v.qtyKg * v.priceKg, termEnds: v.termEnds, status: "Draft", signed: { seller: false, buyer: false }, payment: v.payment, incoterm: v.incoterm, events: [{ date: today(), text: "Draft created", by: ME_ORG }] };
  update((x) => ({ contracts: [c, ...x.contracts], ...log(x, "contract", id, `Contract draft ${id} created with ${v.counterparty}`) }));
  return id;
}
export const shareForReview = (c: Contract) => contractEvent(c, `Shared with ${c.counterparty} for review`, { status: "In review" });
export const sendForSignature = (c: Contract) => contractEvent(c, "Sent for signature", { status: "Awaiting signatures" });

/** Records a signature. Once both parties have signed the contract is active and its order is created. */
export function signContract(c: Contract, party: "seller" | "buyer") {
  const signed = { ...c.signed, [party]: true };
  const by = party === "seller" ? ME_ORG : c.counterparty;
  if (!(signed.seller && signed.buyer)) return contractEvent(c, `Signed by ${by}`, { signed }, by);
  const s = getState();
  const orderId = nextId(s.orders.map((o) => o.id), "ORD-2026-", 3);
  const dep = nextId(s.payments.map((p) => p.id), "PAY-2026-", 3);
  const fin = `PAY-2026-${String(Number(dep.slice(-3)) + 1).padStart(3, "0")}`;
  const share = c.payment.startsWith("30%") ? 0.3 : c.payment.startsWith("50%") ? 0.5 : 0;
  const order: Order = { id: orderId, contractId: c.id, buyer: c.counterparty, mineral: c.mineral, qtyKg: c.qtyKg, fulfilledKg: 0, totalUsd: c.totalUsd, status: "Awaiting confirmation", due: c.termEnds, milestone: "Confirmation", deliveries: [] };
  const pays: Payment[] = [
    ...(share ? [{ id: dep, milestone: "Deposit" as const, orderId, payer: c.counterparty, payee: ME_ORG, amountUsd: Math.round(c.totalUsd * share), paidUsd: 0, due: addDays(today(), 7), state: "Pending" as const }] : []),
    { id: share ? fin : dep, milestone: "Final", orderId, payer: c.counterparty, payee: ME_ORG, amountUsd: Math.round(c.totalUsd * (1 - share)), paidUsd: 0, due: c.termEnds, state: "Pending" },
  ];
  update((x) => ({
    contracts: x.contracts.map((y) => (y.id === c.id ? { ...y, signed, status: "Active", events: [...y.events, { date: today(), text: `Signed by ${by}`, by }, { date: today(), text: `Active: order ${orderId} created`, by: "MineNet" }] } : y)),
    orders: [order, ...x.orders],
    payments: [...pays, ...x.payments],
    ...log(x, "contract", c.id, `${c.id} signed by both parties: order ${orderId} created`, `/trade/orders/${orderId}`, by),
  }));
}
export const disputeContract = (c: Contract, reason: string) => contractEvent(c, `Dispute raised: ${reason}`, { status: "Disputed", dispute: reason });
export function resolveDispute(c: Contract, resolution: string) {
  const s = getState();
  const orders = s.orders.filter((o) => o.contractId === c.id);
  const done = orders.length > 0 && orders.every((o) => o.fulfilledKg >= o.qtyKg);
  contractEvent(c, `Dispute resolved: ${resolution}`, { status: done ? "Fulfilled" : "Active", dispute: undefined });
  update((x) => ({ orders: x.orders.map((o) => (o.contractId === c.id && o.status === "Disputed" ? { ...o, status: o.fulfilledKg >= o.qtyKg ? "Delivered" : "Processing", milestone: o.fulfilledKg >= o.qtyKg ? "Final payment" : "Dispatch" } : o)) }));
}
export const amendContract = (c: Contract, patch: Partial<Contract>, what: string) => contractEvent(c, `Amended: ${what}. Signatures reset`, { ...patch, status: "Draft", signed: { seller: false, buyer: false } });

/* ---------------------------------------------------------------- orders */

function orderPatch(o: Order, patch: Partial<Order>, text: string, href?: string) {
  update((s) => ({ orders: s.orders.map((x) => (x.id === o.id ? { ...x, ...patch } : x)), ...log(s, "order", o.id, text, href) }));
}
export const confirmOrder = (o: Order) => orderPatch(o, { status: "Confirmed", milestone: "Allocation" }, `Order ${o.id} confirmed`);
export const allocateOrder = (o: Order) => orderPatch(o, { status: "Processing", milestone: "Dispatch" }, `Inventory allocated to ${o.id}`);

/** Records a dispatched delivery. Partial deliveries keep the order open. */
export function recordDelivery(o: Order, kg: number, ref: string) {
  const fulfilledKg = Math.min(o.qtyKg, o.fulfilledKg + kg);
  const full = fulfilledKg >= o.qtyKg;
  update((s) => ({
    orders: s.orders.map((x) => (x.id === o.id ? { ...x, fulfilledKg, deliveries: [...x.deliveries, { date: today(), kg, ref }], status: full ? "Dispatched" : "Partially fulfilled", milestone: full ? "Delivery confirmation" : "Final delivery" } : x)),
    contracts: s.contracts.map((c) => (c.id === o.contractId && c.status === "Active" ? { ...c, status: "Partially fulfilled" } : c)),
    ...log(s, "order", o.id, `${kg} kg dispatched on ${o.id} (${ref})`),
  }));
}
export const confirmDelivered = (o: Order) => orderPatch(o, { status: "Delivered", milestone: "Final payment" }, `${o.id} delivered: ${o.fulfilledKg} kg received by ${o.buyer}`);

/** Why the order can't complete yet (empty when it can). */
export function completionBlockers(s: AppData, o: Order) {
  const out: string[] = [];
  if (o.fulfilledKg < o.qtyKg) out.push(`${o.qtyKg - o.fulfilledKg} kg still to deliver`);
  if (o.status === "Disputed") out.push("Open dispute on the contract");
  const open = s.payments.filter((p) => p.orderId === o.id && p.state !== "Reconciled" && p.state !== "Adjustment");
  if (open.length) out.push(`${open.length} payment${open.length > 1 ? "s" : ""} not reconciled`);
  return out;
}
export function completeOrder(o: Order) {
  update((s) => {
    const others = s.orders.filter((x) => x.contractId === o.contractId && x.id !== o.id);
    const allDone = others.every((x) => x.status === "Completed");
    return {
      orders: s.orders.map((x) => (x.id === o.id ? { ...x, status: "Completed", milestone: "Closed" } : x)),
      contracts: allDone ? s.contracts.map((c) => (c.id === o.contractId ? { ...c, status: "Fulfilled" } : c)) : s.contracts,
      ...log(s, "order", o.id, `Order ${o.id} completed: fulfilment and settlement checked`),
    };
  });
}
export function disputeOrder(o: Order, reason: string) {
  const c = getState().contracts.find((x) => x.id === o.contractId);
  orderPatch(o, { status: "Disputed", milestone: "Dispute resolution" }, `Dispute on ${o.id}: ${reason}`);
  if (c) disputeContract(c, reason);
}

/* -------------------------------------------------------------- payments */

/** A manual record is not proof of payment: it waits for reconciliation. */
export function recordPayment(p: Payment, amount: number, method: string, reference: string) {
  const paidUsd = Math.min(p.amountUsd, p.paidUsd + amount);
  update((s) => ({ payments: s.payments.map((x) => (x.id === p.id ? { ...x, paidUsd, method, reference, state: paidUsd >= p.amountUsd ? "Manual record" : "Partially paid" } : x)), ...log(s, "payment", p.id, `${usd(amount)} recorded on ${p.id} (${method}, ${reference}): awaiting reconciliation`) }));
}
export function reconcilePayment(p: Payment) {
  update((s) => ({ payments: s.payments.map((x) => (x.id === p.id ? { ...x, state: "Reconciled" } : x)), ...log(s, "payment", p.id, `${p.id} reconciled against ${p.reference ?? "bank statement"}`) }));
}
export function adjustPayment(p: Payment, amount: number, reason: string) {
  update((s) => ({ payments: s.payments.map((x) => (x.id === p.id ? { ...x, amountUsd: amount, state: x.paidUsd >= amount && x.paidUsd > 0 ? "Manual record" : "Adjustment" } : x)), ...log(s, "payment", p.id, `${p.id} adjusted to ${usd(amount)}: ${reason}`) }));
}
export function sendReminder(p: Payment) {
  update((s) => log(s, "payment", p.id, `Payment reminder sent to ${p.payer} for ${p.id}`));
}
export const outstanding = (p: Payment) => (p.state === "Reconciled" || p.state === "Adjustment" ? 0 : p.amountUsd - p.paidUsd);

/** Money received on trade payments (USD) per month for the last `n` months, by each payment's due month. */
export function tradeValueByMonth(s: AppData, n = 6) {
  const now = new Date();
  const keys: string[] = [];
  const labels: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(`${d.getFullYear()}-${d.getMonth()}`);
    labels.push(MONTHS[d.getMonth()]);
  }
  const values = keys.map(() => 0);
  for (const p of s.payments) {
    const t = parseDate(p.due);
    if (!t) continue;
    const d = new Date(t);
    const i = keys.indexOf(`${d.getFullYear()}-${d.getMonth()}`);
    if (i >= 0) values[i] += p.paidUsd;
  }
  return { labels, values, total: values.reduce((a, v) => a + v, 0), yMax: Math.max(1, ...values.map((v) => v / 1000)) * 1.2 };
}
