/**
 * Marketplace listings, buy requests and escrow orders: current state.
 *
 * Escrow status follows EscrowLib.OrderStatus. Event order matters:
 * resolveDispute pays out (OrderSettled / OrderRefunded) BEFORE it emits
 * DisputeResolved, and completeReturn emits GoodsReturned before paying out.
 * So OrderSettled / OrderRefunded only move an ACTIVE order to SETTLED /
 * REFUNDED; a dispute's own events set RESOLVED / AWAITING_RETURN.
 */
import { BigInt, Bytes } from "@graphprotocol/graph-ts"
import { BuyRequest, Listing, Order } from "../generated/schema"
import {
  bytes32ToString,
  getOrCreateAccount,
  label,
  lotRef,
  mineralName,
  toInt,
} from "./state"

const PRICE_MODEL: string[] = ["FIXED_TOTAL", "PER_KILOGRAM"]

// ---------------------------------------------------------------------------
// Listings
// ---------------------------------------------------------------------------

export function onListingCreated(
  listingId: BigInt,
  tokenId: BigInt,
  seller: Bytes,
  paymentToken: Bytes,
  priceCurrency: Bytes,
  priceModel: i32,
  price: BigInt,
  deliveryWindow: BigInt,
  expiresAt: BigInt,
  termsHash: Bytes,
  timestamp: BigInt,
): void {
  let l = new Listing(listingId.toString())
  l.lot = lotRef(tokenId)
  l.seller = getOrCreateAccount(seller, timestamp).id
  l.paymentToken = paymentToken
  l.priceCurrency = bytes32ToString(priceCurrency)
  l.priceModel = label(PRICE_MODEL, priceModel)
  l.price = price
  l.deliveryWindow = deliveryWindow
  l.expiresAt = expiresAt
  l.termsHash = termsHash
  l.version = 1
  l.status = "ACTIVE"
  l.createdAt = timestamp
  l.updatedAt = timestamp
  l.save()
}

export function onListingUpdated(
  listingId: BigInt,
  version: BigInt,
  priceCurrency: Bytes,
  priceModel: i32,
  newPrice: BigInt,
  deliveryWindow: BigInt,
  expiresAt: BigInt,
  termsHash: Bytes,
  timestamp: BigInt,
): void {
  let l = Listing.load(listingId.toString())
  if (l == null) return
  l.version = toInt(version)
  l.priceCurrency = bytes32ToString(priceCurrency)
  l.priceModel = label(PRICE_MODEL, priceModel)
  l.price = newPrice
  l.deliveryWindow = deliveryWindow
  l.expiresAt = expiresAt
  l.termsHash = termsHash
  l.updatedAt = timestamp
  l.save()
}

export function onListingDelisted(listingId: BigInt, timestamp: BigInt): void {
  let l = Listing.load(listingId.toString())
  if (l == null) return
  l.status = "DELISTED"
  l.updatedAt = timestamp
  l.save()
}

export function onListingSold(
  listingId: BigInt,
  buyer: Bytes,
  total: BigInt,
  usdValue: BigInt,
  orderId: BigInt,
  timestamp: BigInt,
): void {
  let l = Listing.load(listingId.toString())
  if (l == null) return
  l.status = "SOLD"
  l.buyer = getOrCreateAccount(buyer, timestamp).id
  l.soldTotal = total
  l.soldUsdValue = usdValue
  l.order = orderId.toString()
  l.updatedAt = timestamp
  l.save()
  setOrderSource(orderId, "LISTING", timestamp)
}

// ---------------------------------------------------------------------------
// Buy requests
// ---------------------------------------------------------------------------

export function onBuyRequestCreated(
  requestId: BigInt,
  buyer: Bytes,
  mineralType: Bytes,
  paymentToken: Bytes,
  minQty: BigInt,
  maxQty: BigInt,
  maxPricePerKg: BigInt,
  minGradeBps: i32,
  expiresAt: BigInt,
  timestamp: BigInt,
): void {
  let r = new BuyRequest(requestId.toString())
  r.buyer = getOrCreateAccount(buyer, timestamp).id
  r.mineralType = mineralType
  r.mineralName = mineralName(mineralType)
  r.paymentToken = paymentToken
  r.minQuantity = minQty
  r.maxQuantity = maxQty
  r.maxPricePerKg = maxPricePerKg
  r.minGradeBps = minGradeBps
  r.expiresAt = expiresAt
  r.status = "OPEN"
  r.createdAt = timestamp
  r.updatedAt = timestamp
  r.save()
}

export function onBuyRequestClaimed(
  requestId: BigInt,
  tokenId: BigInt,
  seller: Bytes,
  pricePerKg: BigInt,
  total: BigInt,
  refund: BigInt,
  orderId: BigInt,
  timestamp: BigInt,
): void {
  let r = BuyRequest.load(requestId.toString())
  if (r == null) return
  r.status = "FILLED"
  r.lot = lotRef(tokenId)
  r.seller = getOrCreateAccount(seller, timestamp).id
  r.pricePerKg = pricePerKg
  r.total = total
  r.refund = refund
  r.order = orderId.toString()
  r.updatedAt = timestamp
  r.save()
  setOrderSource(orderId, "BUY_REQUEST", timestamp)
}

export function onBuyRequestCancelled(
  requestId: BigInt,
  refund: BigInt,
  timestamp: BigInt,
): void {
  let r = BuyRequest.load(requestId.toString())
  if (r == null) return
  r.status = "CANCELLED"
  r.refund = refund
  r.updatedAt = timestamp
  r.save()
}

export function onOfferAccepted(orderId: BigInt, timestamp: BigInt): void {
  setOrderSource(orderId, "OFFER", timestamp)
}

// ---------------------------------------------------------------------------
// Escrow orders
// ---------------------------------------------------------------------------

function setOrderSource(orderId: BigInt, source: string, timestamp: BigInt): void {
  let o = Order.load(orderId.toString())
  if (o == null) return
  o.source = source
  o.updatedAt = timestamp
  o.save()
}

export function onOrderOpened(
  orderId: BigInt,
  tokenId: BigInt,
  buyer: Bytes,
  seller: Bytes,
  paymentToken: Bytes,
  amount: BigInt,
  usdValue: BigInt,
  deliveryDeadline: BigInt,
  timestamp: BigInt,
): void {
  let o = new Order(orderId.toString())
  o.lot = lotRef(tokenId)
  o.buyer = getOrCreateAccount(buyer, timestamp).id
  o.seller = getOrCreateAccount(seller, timestamp).id
  o.paymentToken = paymentToken
  o.amount = amount
  o.usdValue = usdValue
  o.deliveryDeadline = deliveryDeadline
  o.status = "ACTIVE"
  o.titlePending = false
  o.titleFinalized = false
  o.evidenceCount = 0
  o.createdAt = timestamp
  o.updatedAt = timestamp
  o.save()
}

/** Loads an order; null when it was opened before this data source's start block. */
function order(orderId: BigInt): Order | null {
  return Order.load(orderId.toString())
}

export function onDeliveryConfirmed(
  orderId: BigInt,
  deliveredAt: BigInt,
  timestamp: BigInt,
): void {
  let o = order(orderId)
  if (o == null) return
  o.deliveredAt = deliveredAt
  o.updatedAt = timestamp
  o.save()
}

export function onOrderSettled(
  orderId: BigInt,
  sellerAmount: BigInt,
  fee: BigInt,
  timestamp: BigInt,
): void {
  let o = order(orderId)
  if (o == null) return
  o.sellerAmount = sellerAmount
  o.fee = fee
  if (o.status == "ACTIVE") o.status = "SETTLED"
  o.updatedAt = timestamp
  o.save()
}

export function onOrderRefunded(
  orderId: BigInt,
  amount: BigInt,
  timestamp: BigInt,
): void {
  let o = order(orderId)
  if (o == null) return
  o.refunded = amount
  if (o.status == "ACTIVE") o.status = "REFUNDED"
  o.updatedAt = timestamp
  o.save()
}

export function onDisputeOpened(
  orderId: BigInt,
  claimHash: Bytes,
  evidenceDeadline: BigInt,
  timestamp: BigInt,
): void {
  let o = order(orderId)
  if (o == null) return
  o.status = "DISPUTED"
  o.disputeClaimHash = claimHash
  o.disputeEvidenceDeadline = evidenceDeadline
  o.updatedAt = timestamp
  o.save()
}

export function onDisputeWithdrawn(orderId: BigInt, timestamp: BigInt): void {
  let o = order(orderId)
  if (o == null) return
  o.status = "ACTIVE"
  o.updatedAt = timestamp
  o.save()
}

export function onEvidenceSubmitted(orderId: BigInt, timestamp: BigInt): void {
  let o = order(orderId)
  if (o == null) return
  o.evidenceCount = o.evidenceCount + 1
  o.updatedAt = timestamp
  o.save()
}

export function onDisputeResolved(
  orderId: BigInt,
  verdict: i32,
  winner: i32,
  buyerRefund: BigInt,
  sellerAmount: BigInt,
  lotToBuyer: boolean,
  timestamp: BigInt,
): void {
  let o = order(orderId)
  if (o == null) return
  o.status = "RESOLVED"
  o.disputeVerdict = verdict
  o.disputeWinner = winner
  o.refunded = buyerRefund
  o.sellerAmount = sellerAmount
  o.lotToBuyer = lotToBuyer
  o.updatedAt = timestamp
  o.save()
}

export function onReturnRequired(
  orderId: BigInt,
  returnDeadline: BigInt,
  timestamp: BigInt,
): void {
  let o = order(orderId)
  if (o == null) return
  o.status = "AWAITING_RETURN"
  o.returnDeadline = returnDeadline
  o.updatedAt = timestamp
  o.save()
}

/** GoodsReturned and ReturnDefaulted both close an AWAITING_RETURN order. */
export function onReturnClosed(orderId: BigInt, timestamp: BigInt): void {
  let o = order(orderId)
  if (o == null) return
  o.status = "RESOLVED"
  o.updatedAt = timestamp
  o.save()
}

export function onTitle(
  orderId: BigInt,
  finalized: boolean,
  timestamp: BigInt,
): void {
  let o = order(orderId)
  if (o == null) return
  if (finalized) {
    o.titleFinalized = true
    o.titlePending = false
  } else {
    o.titlePending = true
  }
  o.updatedAt = timestamp
  o.save()
}
