import {
  DeliveryConfirmed as DeliveryConfirmedEvent,
  DisputeOpened as DisputeOpenedEvent,
  DisputeResolved as DisputeResolvedEvent,
  DisputeResponded as DisputeRespondedEvent,
  DisputeWindowUpdated as DisputeWindowUpdatedEvent,
  DisputeWithdrawn as DisputeWithdrawnEvent,
  EvidenceSubmitted as EvidenceSubmittedEvent,
  FeeUpdated as FeeUpdatedEvent,
  GoodsReturned as GoodsReturnedEvent,
  MarketplaceSet as MarketplaceSetEvent,
  OrderOpened as OrderOpenedEvent,
  OrderRefunded as OrderRefundedEvent,
  OrderSettled as OrderSettledEvent,
  Paused as PausedEvent,
  RequiredCertTypesUpdated as RequiredCertTypesUpdatedEvent,
  ReturnAddressSet as ReturnAddressSetEvent,
  ReturnDefaulted as ReturnDefaultedEvent,
  ReturnRequired as ReturnRequiredEvent,
  TitleFinalized as TitleFinalizedEvent,
  TitlePending as TitlePendingEvent,
  Unpaused as UnpausedEvent,
  Withdrawn as WithdrawnEvent,
} from "../generated/EscrowManager/EscrowManager"
import {
  DeliveryConfirmed,
  DisputeOpened,
  DisputeResolved,
  DisputeResponded,
  DisputeWindowUpdated,
  DisputeWithdrawn,
  EvidenceSubmitted,
  FeeUpdated,
  GoodsReturned,
  MarketplaceSet,
  OrderOpened,
  OrderRefunded,
  OrderSettled,
  Paused,
  RequiredCertTypesUpdated,
  ReturnAddressSet,
  ReturnDefaulted,
  ReturnRequired,
  TitleFinalized,
  TitlePending,
  Unpaused,
  Withdrawn,
} from "../generated/schema"
import {
  onDeliveryConfirmed,
  onDisputeOpened,
  onDisputeResolved,
  onDisputeWithdrawn,
  onEvidenceSubmitted,
  onOrderOpened,
  onOrderRefunded,
  onOrderSettled,
  onReturnClosed,
  onReturnRequired,
  onTitle,
} from "./state-market"

export function handleDeliveryConfirmed(event: DeliveryConfirmedEvent): void {
  let entity = new DeliveryConfirmed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.orderId = event.params.orderId
  entity.deliveredAt = event.params.deliveredAt

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onDeliveryConfirmed(event.params.orderId, event.params.deliveredAt, event.block.timestamp)
}

export function handleDisputeOpened(event: DisputeOpenedEvent): void {
  let entity = new DisputeOpened(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.orderId = event.params.orderId
  entity.claimHash = event.params.claimHash
  entity.evidenceDeadline = event.params.evidenceDeadline

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onDisputeOpened(event.params.orderId, event.params.claimHash, event.params.evidenceDeadline, event.block.timestamp)
}

export function handleDisputeResolved(event: DisputeResolvedEvent): void {
  let entity = new DisputeResolved(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.orderId = event.params.orderId
  entity.verdict = event.params.verdict
  entity.winner = event.params.winner
  entity.buyerRefund = event.params.buyerRefund
  entity.sellerAmount = event.params.sellerAmount
  entity.lotToBuyer = event.params.lotToBuyer

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onDisputeResolved(event.params.orderId, event.params.verdict, event.params.winner, event.params.buyerRefund, event.params.sellerAmount, event.params.lotToBuyer, event.block.timestamp)
}

export function handleDisputeResponded(event: DisputeRespondedEvent): void {
  let entity = new DisputeResponded(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.orderId = event.params.orderId
  entity.responseHash = event.params.responseHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleDisputeWindowUpdated(
  event: DisputeWindowUpdatedEvent,
): void {
  let entity = new DisputeWindowUpdated(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.disputeWindow = event.params.disputeWindow

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleDisputeWithdrawn(event: DisputeWithdrawnEvent): void {
  let entity = new DisputeWithdrawn(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.orderId = event.params.orderId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onDisputeWithdrawn(event.params.orderId, event.block.timestamp)
}

export function handleEvidenceSubmitted(event: EvidenceSubmittedEvent): void {
  let entity = new EvidenceSubmitted(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.orderId = event.params.orderId
  entity.index = event.params.index
  entity.by = event.params.by
  entity.onChain = event.params.onChain
  entity.checkpointIndex = event.params.checkpointIndex
  entity.independent = event.params.independent
  entity.docHash = event.params.docHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onEvidenceSubmitted(event.params.orderId, event.block.timestamp)
}

export function handleFeeUpdated(event: FeeUpdatedEvent): void {
  let entity = new FeeUpdated(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.feeBps = event.params.feeBps
  entity.treasury = event.params.treasury

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleGoodsReturned(event: GoodsReturnedEvent): void {
  let entity = new GoodsReturned(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.orderId = event.params.orderId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onReturnClosed(event.params.orderId, event.block.timestamp)
}

export function handleMarketplaceSet(event: MarketplaceSetEvent): void {
  let entity = new MarketplaceSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.marketplace = event.params.marketplace

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleOrderOpened(event: OrderOpenedEvent): void {
  let entity = new OrderOpened(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.orderId = event.params.orderId
  entity.tokenId = event.params.tokenId
  entity.buyer = event.params.buyer
  entity.seller = event.params.seller
  entity.paymentToken = event.params.paymentToken
  entity.amount = event.params.amount
  entity.usdValue = event.params.usdValue
  entity.deliveryDeadline = event.params.deliveryDeadline

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onOrderOpened(event.params.orderId, event.params.tokenId, event.params.buyer, event.params.seller, event.params.paymentToken, event.params.amount, event.params.usdValue, event.params.deliveryDeadline, event.block.timestamp)
}

export function handleOrderRefunded(event: OrderRefundedEvent): void {
  let entity = new OrderRefunded(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.orderId = event.params.orderId
  entity.amount = event.params.amount

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onOrderRefunded(event.params.orderId, event.params.amount, event.block.timestamp)
}

export function handleOrderSettled(event: OrderSettledEvent): void {
  let entity = new OrderSettled(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.orderId = event.params.orderId
  entity.sellerAmount = event.params.sellerAmount
  entity.fee = event.params.fee

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onOrderSettled(event.params.orderId, event.params.sellerAmount, event.params.fee, event.block.timestamp)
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

export function handleRequiredCertTypesUpdated(
  event: RequiredCertTypesUpdatedEvent,
): void {
  let entity = new RequiredCertTypesUpdated(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.certTypes = event.params.certTypes

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleReturnAddressSet(event: ReturnAddressSetEvent): void {
  let entity = new ReturnAddressSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.orderId = event.params.orderId
  entity.custodian = event.params.custodian

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleReturnDefaulted(event: ReturnDefaultedEvent): void {
  let entity = new ReturnDefaulted(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.orderId = event.params.orderId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onReturnClosed(event.params.orderId, event.block.timestamp)
}

export function handleReturnRequired(event: ReturnRequiredEvent): void {
  let entity = new ReturnRequired(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.orderId = event.params.orderId
  entity.returnDeadline = event.params.returnDeadline

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onReturnRequired(event.params.orderId, event.params.returnDeadline, event.block.timestamp)
}

export function handleTitleFinalized(event: TitleFinalizedEvent): void {
  let entity = new TitleFinalized(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.orderId = event.params.orderId
  entity.tokenId = event.params.tokenId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onTitle(event.params.orderId, true, event.block.timestamp)
}

export function handleTitlePending(event: TitlePendingEvent): void {
  let entity = new TitlePending(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.orderId = event.params.orderId
  entity.tokenId = event.params.tokenId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onTitle(event.params.orderId, false, event.block.timestamp)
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
