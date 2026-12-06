import {
  BuyRequestCancelled as BuyRequestCancelledEvent,
  BuyRequestClaimed as BuyRequestClaimedEvent,
  BuyRequestCreated as BuyRequestCreatedEvent,
  EIP712DomainChanged as EIP712DomainChangedEvent,
  ListingCreated as ListingCreatedEvent,
  ListingDelisted as ListingDelistedEvent,
  ListingSold as ListingSoldEvent,
  ListingUpdated as ListingUpdatedEvent,
  LotSplitForRequest as LotSplitForRequestEvent,
  OfferAccepted as OfferAcceptedEvent,
  OfferNonceCancelled as OfferNonceCancelledEvent,
  Paused as PausedEvent,
  PreferredCurrencySet as PreferredCurrencySetEvent,
  Unpaused as UnpausedEvent,
  Withdrawn as WithdrawnEvent,
} from "../generated/Marketplace/Marketplace"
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
  Withdrawn,
} from "../generated/schema"
import {
  onBuyRequestCancelled,
  onBuyRequestClaimed,
  onBuyRequestCreated,
  onListingCreated,
  onListingDelisted,
  onListingSold,
  onListingUpdated,
  onOfferAccepted,
} from "./state-market"

export function handleBuyRequestCancelled(
  event: BuyRequestCancelledEvent,
): void {
  let entity = new BuyRequestCancelled(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.requestId = event.params.requestId
  entity.refund = event.params.refund

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onBuyRequestCancelled(event.params.requestId, event.params.refund, event.block.timestamp)
}

export function handleBuyRequestClaimed(event: BuyRequestClaimedEvent): void {
  let entity = new BuyRequestClaimed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.requestId = event.params.requestId
  entity.tokenId = event.params.tokenId
  entity.seller = event.params.seller
  entity.pricePerKg = event.params.pricePerKg
  entity.total = event.params.total
  entity.refund = event.params.refund
  entity.orderId = event.params.orderId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onBuyRequestClaimed(event.params.requestId, event.params.tokenId, event.params.seller, event.params.pricePerKg, event.params.total, event.params.refund, event.params.orderId, event.block.timestamp)
}

export function handleBuyRequestCreated(event: BuyRequestCreatedEvent): void {
  let entity = new BuyRequestCreated(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.requestId = event.params.requestId
  entity.buyer = event.params.buyer
  entity.mineralType = event.params.mineralType
  entity.paymentToken = event.params.paymentToken
  entity.minQty = event.params.minQty
  entity.maxQty = event.params.maxQty
  entity.maxPricePerKg = event.params.maxPricePerKg
  entity.minGradeBps = event.params.minGradeBps
  entity.expiresAt = event.params.expiresAt

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onBuyRequestCreated(event.params.requestId, event.params.buyer, event.params.mineralType, event.params.paymentToken, event.params.minQty, event.params.maxQty, event.params.maxPricePerKg, event.params.minGradeBps, event.params.expiresAt, event.block.timestamp)
}

export function handleEIP712DomainChanged(
  event: EIP712DomainChangedEvent,
): void {
  let entity = new EIP712DomainChanged(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleListingCreated(event: ListingCreatedEvent): void {
  let entity = new ListingCreated(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.listingId = event.params.listingId
  entity.tokenId = event.params.tokenId
  entity.seller = event.params.seller
  entity.paymentToken = event.params.paymentToken
  entity.priceCurrency = event.params.priceCurrency
  entity.priceModel = event.params.priceModel
  entity.price = event.params.price
  entity.deliveryWindow = event.params.deliveryWindow
  entity.expiresAt = event.params.expiresAt
  entity.termsHash = event.params.termsHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onListingCreated(event.params.listingId, event.params.tokenId, event.params.seller, event.params.paymentToken, event.params.priceCurrency, event.params.priceModel, event.params.price, event.params.deliveryWindow, event.params.expiresAt, event.params.termsHash, event.block.timestamp)
}

export function handleListingDelisted(event: ListingDelistedEvent): void {
  let entity = new ListingDelisted(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.listingId = event.params.listingId
  entity.tokenId = event.params.tokenId
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onListingDelisted(event.params.listingId, event.block.timestamp)
}

export function handleListingSold(event: ListingSoldEvent): void {
  let entity = new ListingSold(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.listingId = event.params.listingId
  entity.tokenId = event.params.tokenId
  entity.buyer = event.params.buyer
  entity.total = event.params.total
  entity.usdValue = event.params.usdValue
  entity.orderId = event.params.orderId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onListingSold(event.params.listingId, event.params.buyer, event.params.total, event.params.usdValue, event.params.orderId, event.block.timestamp)
}

export function handleListingUpdated(event: ListingUpdatedEvent): void {
  let entity = new ListingUpdated(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.listingId = event.params.listingId
  entity.version = event.params.version
  entity.priceCurrency = event.params.priceCurrency
  entity.priceModel = event.params.priceModel
  entity.oldPrice = event.params.oldPrice
  entity.newPrice = event.params.newPrice
  entity.deliveryWindow = event.params.deliveryWindow
  entity.expiresAt = event.params.expiresAt
  entity.termsHash = event.params.termsHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onListingUpdated(event.params.listingId, event.params.version, event.params.priceCurrency, event.params.priceModel, event.params.newPrice, event.params.deliveryWindow, event.params.expiresAt, event.params.termsHash, event.block.timestamp)
}

export function handleLotSplitForRequest(event: LotSplitForRequestEvent): void {
  let entity = new LotSplitForRequest(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.requestId = event.params.requestId
  entity.parentId = event.params.parentId
  entity.soldId = event.params.soldId
  entity.weight = event.params.weight

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleOfferAccepted(event: OfferAcceptedEvent): void {
  let entity = new OfferAccepted(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.offerHash = event.params.offerHash
  entity.tokenId = event.params.tokenId
  entity.seller = event.params.seller
  entity.buyer = event.params.buyer
  entity.amount = event.params.amount
  entity.orderId = event.params.orderId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onOfferAccepted(event.params.orderId, event.block.timestamp)
}

export function handleOfferNonceCancelled(
  event: OfferNonceCancelledEvent,
): void {
  let entity = new OfferNonceCancelled(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.account = event.params.account
  entity.nonce = event.params.nonce

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handlePaused(event: PausedEvent): void {
  let entity = new Paused(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.account = event.params.account

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handlePreferredCurrencySet(
  event: PreferredCurrencySetEvent,
): void {
  let entity = new PreferredCurrencySet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.account = event.params.account
  entity.currency = event.params.currency

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleUnpaused(event: UnpausedEvent): void {
  let entity = new Unpaused(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.account = event.params.account

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleWithdrawn(event: WithdrawnEvent): void {
  let entity = new Withdrawn(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.token = event.params.token
  entity.account = event.params.account
  entity.amount = event.params.amount

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}
