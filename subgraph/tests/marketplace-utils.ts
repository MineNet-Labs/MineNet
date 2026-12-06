import { newMockEvent } from "matchstick-as"
import { ethereum, BigInt, Address, Bytes } from "@graphprotocol/graph-ts"
import {
  BuyRequestCancelled,
  BuyRequestClaimed,
  BuyRequestCreated,
  EIP712DomainChanged,
  ListingCreated,
  ListingDelisted,
  ListingSold,
  ListingUpdated,
  LotSplitForRequest,
  OfferAccepted,
  OfferNonceCancelled,
  Paused,
  PreferredCurrencySet,
  Unpaused,
  Withdrawn
} from "../generated/Marketplace/Marketplace"

export function createBuyRequestCancelledEvent(
  requestId: BigInt,
  refund: BigInt
): BuyRequestCancelled {
  let buyRequestCancelledEvent = changetype<BuyRequestCancelled>(newMockEvent())

  buyRequestCancelledEvent.parameters = new Array()

  buyRequestCancelledEvent.parameters.push(
    new ethereum.EventParam(
      "requestId",
      ethereum.Value.fromUnsignedBigInt(requestId)
    )
  )
  buyRequestCancelledEvent.parameters.push(
    new ethereum.EventParam("refund", ethereum.Value.fromUnsignedBigInt(refund))
  )

  return buyRequestCancelledEvent
}

export function createBuyRequestClaimedEvent(
  requestId: BigInt,
  tokenId: BigInt,
  seller: Address,
  pricePerKg: BigInt,
  total: BigInt,
  refund: BigInt,
  orderId: BigInt
): BuyRequestClaimed {
  let buyRequestClaimedEvent = changetype<BuyRequestClaimed>(newMockEvent())

  buyRequestClaimedEvent.parameters = new Array()

  buyRequestClaimedEvent.parameters.push(
    new ethereum.EventParam(
      "requestId",
      ethereum.Value.fromUnsignedBigInt(requestId)
    )
  )
  buyRequestClaimedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  buyRequestClaimedEvent.parameters.push(
    new ethereum.EventParam("seller", ethereum.Value.fromAddress(seller))
  )
  buyRequestClaimedEvent.parameters.push(
    new ethereum.EventParam(
      "pricePerKg",
      ethereum.Value.fromUnsignedBigInt(pricePerKg)
    )
  )
  buyRequestClaimedEvent.parameters.push(
    new ethereum.EventParam("total", ethereum.Value.fromUnsignedBigInt(total))
  )
  buyRequestClaimedEvent.parameters.push(
    new ethereum.EventParam("refund", ethereum.Value.fromUnsignedBigInt(refund))
  )
  buyRequestClaimedEvent.parameters.push(
    new ethereum.EventParam(
      "orderId",
      ethereum.Value.fromUnsignedBigInt(orderId)
    )
  )

  return buyRequestClaimedEvent
}

export function createBuyRequestCreatedEvent(
  requestId: BigInt,
  buyer: Address,
  mineralType: Bytes,
  paymentToken: Address,
  minQty: BigInt,
  maxQty: BigInt,
  maxPricePerKg: BigInt,
  minGradeBps: i32,
  expiresAt: BigInt
): BuyRequestCreated {
  let buyRequestCreatedEvent = changetype<BuyRequestCreated>(newMockEvent())

  buyRequestCreatedEvent.parameters = new Array()

  buyRequestCreatedEvent.parameters.push(
    new ethereum.EventParam(
      "requestId",
      ethereum.Value.fromUnsignedBigInt(requestId)
    )
  )
  buyRequestCreatedEvent.parameters.push(
    new ethereum.EventParam("buyer", ethereum.Value.fromAddress(buyer))
  )
  buyRequestCreatedEvent.parameters.push(
    new ethereum.EventParam(
      "mineralType",
      ethereum.Value.fromFixedBytes(mineralType)
    )
  )
  buyRequestCreatedEvent.parameters.push(
    new ethereum.EventParam(
      "paymentToken",
      ethereum.Value.fromAddress(paymentToken)
    )
  )
  buyRequestCreatedEvent.parameters.push(
    new ethereum.EventParam("minQty", ethereum.Value.fromUnsignedBigInt(minQty))
  )
  buyRequestCreatedEvent.parameters.push(
    new ethereum.EventParam("maxQty", ethereum.Value.fromUnsignedBigInt(maxQty))
  )
  buyRequestCreatedEvent.parameters.push(
    new ethereum.EventParam(
      "maxPricePerKg",
      ethereum.Value.fromUnsignedBigInt(maxPricePerKg)
    )
  )
  buyRequestCreatedEvent.parameters.push(
    new ethereum.EventParam(
      "minGradeBps",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(minGradeBps))
    )
  )
  buyRequestCreatedEvent.parameters.push(
    new ethereum.EventParam(
      "expiresAt",
      ethereum.Value.fromUnsignedBigInt(expiresAt)
    )
  )

  return buyRequestCreatedEvent
}

export function createEIP712DomainChangedEvent(): EIP712DomainChanged {
  let eip712DomainChangedEvent = changetype<EIP712DomainChanged>(newMockEvent())

  eip712DomainChangedEvent.parameters = new Array()

  return eip712DomainChangedEvent
}

export function createListingCreatedEvent(
  listingId: BigInt,
  tokenId: BigInt,
  seller: Address,
  paymentToken: Address,
  priceCurrency: Bytes,
  priceModel: i32,
  price: BigInt,
  deliveryWindow: BigInt,
  expiresAt: BigInt,
  termsHash: Bytes
): ListingCreated {
  let listingCreatedEvent = changetype<ListingCreated>(newMockEvent())

  listingCreatedEvent.parameters = new Array()

  listingCreatedEvent.parameters.push(
    new ethereum.EventParam(
      "listingId",
      ethereum.Value.fromUnsignedBigInt(listingId)
    )
  )
  listingCreatedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  listingCreatedEvent.parameters.push(
    new ethereum.EventParam("seller", ethereum.Value.fromAddress(seller))
  )
  listingCreatedEvent.parameters.push(
    new ethereum.EventParam(
      "paymentToken",
      ethereum.Value.fromAddress(paymentToken)
    )
  )
  listingCreatedEvent.parameters.push(
    new ethereum.EventParam(
      "priceCurrency",
      ethereum.Value.fromFixedBytes(priceCurrency)
    )
  )
  listingCreatedEvent.parameters.push(
    new ethereum.EventParam(
      "priceModel",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(priceModel))
    )
  )
  listingCreatedEvent.parameters.push(
    new ethereum.EventParam("price", ethereum.Value.fromUnsignedBigInt(price))
  )
  listingCreatedEvent.parameters.push(
    new ethereum.EventParam(
      "deliveryWindow",
      ethereum.Value.fromUnsignedBigInt(deliveryWindow)
    )
  )
  listingCreatedEvent.parameters.push(
    new ethereum.EventParam(
      "expiresAt",
      ethereum.Value.fromUnsignedBigInt(expiresAt)
    )
  )
  listingCreatedEvent.parameters.push(
    new ethereum.EventParam(
      "termsHash",
      ethereum.Value.fromFixedBytes(termsHash)
    )
  )

  return listingCreatedEvent
}

export function createListingDelistedEvent(
  listingId: BigInt,
  tokenId: BigInt,
  by: Address
): ListingDelisted {
  let listingDelistedEvent = changetype<ListingDelisted>(newMockEvent())

  listingDelistedEvent.parameters = new Array()

  listingDelistedEvent.parameters.push(
    new ethereum.EventParam(
      "listingId",
      ethereum.Value.fromUnsignedBigInt(listingId)
    )
  )
  listingDelistedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  listingDelistedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return listingDelistedEvent
}

export function createListingSoldEvent(
  listingId: BigInt,
  tokenId: BigInt,
  buyer: Address,
  total: BigInt,
  usdValue: BigInt,
  orderId: BigInt
): ListingSold {
  let listingSoldEvent = changetype<ListingSold>(newMockEvent())

  listingSoldEvent.parameters = new Array()

  listingSoldEvent.parameters.push(
    new ethereum.EventParam(
      "listingId",
      ethereum.Value.fromUnsignedBigInt(listingId)
    )
  )
  listingSoldEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  listingSoldEvent.parameters.push(
    new ethereum.EventParam("buyer", ethereum.Value.fromAddress(buyer))
  )
  listingSoldEvent.parameters.push(
    new ethereum.EventParam("total", ethereum.Value.fromUnsignedBigInt(total))
  )
  listingSoldEvent.parameters.push(
    new ethereum.EventParam(
      "usdValue",
      ethereum.Value.fromUnsignedBigInt(usdValue)
    )
  )
  listingSoldEvent.parameters.push(
    new ethereum.EventParam(
      "orderId",
      ethereum.Value.fromUnsignedBigInt(orderId)
    )
  )

  return listingSoldEvent
}

export function createListingUpdatedEvent(
  listingId: BigInt,
  version: BigInt,
  priceCurrency: Bytes,
  priceModel: i32,
  oldPrice: BigInt,
  newPrice: BigInt,
  deliveryWindow: BigInt,
  expiresAt: BigInt,
  termsHash: Bytes
): ListingUpdated {
  let listingUpdatedEvent = changetype<ListingUpdated>(newMockEvent())

  listingUpdatedEvent.parameters = new Array()

  listingUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "listingId",
      ethereum.Value.fromUnsignedBigInt(listingId)
    )
  )
  listingUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "version",
      ethereum.Value.fromUnsignedBigInt(version)
    )
  )
  listingUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "priceCurrency",
      ethereum.Value.fromFixedBytes(priceCurrency)
    )
  )
  listingUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "priceModel",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(priceModel))
    )
  )
  listingUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "oldPrice",
      ethereum.Value.fromUnsignedBigInt(oldPrice)
    )
  )
  listingUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "newPrice",
      ethereum.Value.fromUnsignedBigInt(newPrice)
    )
  )
  listingUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "deliveryWindow",
      ethereum.Value.fromUnsignedBigInt(deliveryWindow)
    )
  )
  listingUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "expiresAt",
      ethereum.Value.fromUnsignedBigInt(expiresAt)
    )
  )
  listingUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "termsHash",
      ethereum.Value.fromFixedBytes(termsHash)
    )
  )

  return listingUpdatedEvent
}

export function createLotSplitForRequestEvent(
  requestId: BigInt,
  parentId: BigInt,
  soldId: BigInt,
  weight: BigInt
): LotSplitForRequest {
  let lotSplitForRequestEvent = changetype<LotSplitForRequest>(newMockEvent())

  lotSplitForRequestEvent.parameters = new Array()

  lotSplitForRequestEvent.parameters.push(
    new ethereum.EventParam(
      "requestId",
      ethereum.Value.fromUnsignedBigInt(requestId)
    )
  )
  lotSplitForRequestEvent.parameters.push(
    new ethereum.EventParam(
      "parentId",
      ethereum.Value.fromUnsignedBigInt(parentId)
    )
  )
  lotSplitForRequestEvent.parameters.push(
    new ethereum.EventParam("soldId", ethereum.Value.fromUnsignedBigInt(soldId))
  )
  lotSplitForRequestEvent.parameters.push(
    new ethereum.EventParam("weight", ethereum.Value.fromUnsignedBigInt(weight))
  )

  return lotSplitForRequestEvent
}

export function createOfferAcceptedEvent(
  offerHash: Bytes,
  tokenId: BigInt,
  seller: Address,
  buyer: Address,
  amount: BigInt,
  orderId: BigInt
): OfferAccepted {
  let offerAcceptedEvent = changetype<OfferAccepted>(newMockEvent())

  offerAcceptedEvent.parameters = new Array()

  offerAcceptedEvent.parameters.push(
    new ethereum.EventParam(
      "offerHash",
      ethereum.Value.fromFixedBytes(offerHash)
    )
  )
  offerAcceptedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  offerAcceptedEvent.parameters.push(
    new ethereum.EventParam("seller", ethereum.Value.fromAddress(seller))
  )
  offerAcceptedEvent.parameters.push(
    new ethereum.EventParam("buyer", ethereum.Value.fromAddress(buyer))
  )
  offerAcceptedEvent.parameters.push(
    new ethereum.EventParam("amount", ethereum.Value.fromUnsignedBigInt(amount))
  )
  offerAcceptedEvent.parameters.push(
    new ethereum.EventParam(
      "orderId",
      ethereum.Value.fromUnsignedBigInt(orderId)
    )
  )

  return offerAcceptedEvent
}

export function createOfferNonceCancelledEvent(
  account: Address,
  nonce: BigInt
): OfferNonceCancelled {
  let offerNonceCancelledEvent = changetype<OfferNonceCancelled>(newMockEvent())

  offerNonceCancelledEvent.parameters = new Array()

  offerNonceCancelledEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )
  offerNonceCancelledEvent.parameters.push(
    new ethereum.EventParam("nonce", ethereum.Value.fromUnsignedBigInt(nonce))
  )

  return offerNonceCancelledEvent
}

export function createPausedEvent(account: Address): Paused {
  let pausedEvent = changetype<Paused>(newMockEvent())

  pausedEvent.parameters = new Array()

  pausedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )

  return pausedEvent
}

export function createPreferredCurrencySetEvent(
  account: Address,
  currency: Bytes
): PreferredCurrencySet {
  let preferredCurrencySetEvent =
    changetype<PreferredCurrencySet>(newMockEvent())

  preferredCurrencySetEvent.parameters = new Array()

  preferredCurrencySetEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )
  preferredCurrencySetEvent.parameters.push(
    new ethereum.EventParam("currency", ethereum.Value.fromFixedBytes(currency))
  )

  return preferredCurrencySetEvent
}

export function createUnpausedEvent(account: Address): Unpaused {
  let unpausedEvent = changetype<Unpaused>(newMockEvent())

  unpausedEvent.parameters = new Array()

  unpausedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )

  return unpausedEvent
}

export function createWithdrawnEvent(
  token: Address,
  account: Address,
  amount: BigInt
): Withdrawn {
  let withdrawnEvent = changetype<Withdrawn>(newMockEvent())

  withdrawnEvent.parameters = new Array()

  withdrawnEvent.parameters.push(
    new ethereum.EventParam("token", ethereum.Value.fromAddress(token))
  )
  withdrawnEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )
  withdrawnEvent.parameters.push(
    new ethereum.EventParam("amount", ethereum.Value.fromUnsignedBigInt(amount))
  )

  return withdrawnEvent
}
