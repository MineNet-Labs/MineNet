import {
  AdjustmentCleared as AdjustmentClearedEvent,
  AdjustmentConfirmed as AdjustmentConfirmedEvent,
  AdjustmentRequested as AdjustmentRequestedEvent,
  AgreementActivated as AgreementActivatedEvent,
  AgreementAmended as AgreementAmendedEvent,
  AgreementClosed as AgreementClosedEvent,
  AgreementDeclined as AgreementDeclinedEvent,
  AgreementProposed as AgreementProposedEvent,
  AgreementSigned as AgreementSignedEvent,
  DeliveryAccepted as DeliveryAcceptedEvent,
  DeliveryArrived as DeliveryArrivedEvent,
  DeliveryClosed as DeliveryClosedEvent,
  DeliveryDispatched as DeliveryDispatchedEvent,
  DeliveryDisputed as DeliveryDisputedEvent,
  DeliveryFunded as DeliveryFundedEvent,
  DeliveryRejected as DeliveryRejectedEvent,
  DeliverySettled as DeliverySettledEvent,
  Paused as PausedEvent,
  SettlementOffered as SettlementOfferedEvent,
  TerminationRequestWithdrawn as TerminationRequestWithdrawnEvent,
  TerminationRequested as TerminationRequestedEvent,
  TransporterAccepted as TransporterAcceptedEvent,
  Unpaused as UnpausedEvent,
  Withdrawn as WithdrawnEvent,
} from "../generated/B2B/B2B"
import {
  AdjustmentCleared,
  AdjustmentConfirmed,
  AdjustmentRequested,
  AgreementActivated,
  AgreementAmended,
  AgreementClosed,
  AgreementDeclined,
  AgreementProposed,
  AgreementSigned,
  DeliveryAccepted,
  DeliveryArrived,
  DeliveryClosed,
  DeliveryDispatched,
  DeliveryDisputed,
  DeliveryFunded,
  DeliveryRejected,
  DeliverySettled,
  Paused,
  SettlementOffered,
  TerminationRequestWithdrawn,
  B2BTerminationRequested,
  TransporterAccepted,
  Unpaused,
  Withdrawn,
} from "../generated/schema"
import {
  onAdjustmentDecided,
  onAdjustmentRequested,
  onAgreementActivated,
  onAgreementAmended,
  onAgreementClosed,
  onAgreementDeclined,
  onAgreementProposed,
  onAgreementSigned,
  onDeliveryAccepted,
  onDeliveryArrived,
  onDeliveryClosed,
  onDeliveryDispatched,
  onDeliveryDisputed,
  onDeliveryFunded,
  onDeliveryRejected,
  onDeliverySettled,
  onSupplySettlementOffered,
  onTerminationRequestWithdrawn,
  onTerminationRequested,
  onTransporterAccepted,
} from "./state-b2b"

export function handleAdjustmentCleared(event: AdjustmentClearedEvent): void {
  let entity = new AdjustmentCleared(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.index = event.params.index
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onAdjustmentDecided(event.params.agreementId, event.params.index, false, event.block.timestamp)
}

export function handleAdjustmentConfirmed(
  event: AdjustmentConfirmedEvent,
): void {
  let entity = new AdjustmentConfirmed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.index = event.params.index

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onAdjustmentDecided(event.params.agreementId, event.params.index, true, event.block.timestamp)
}

export function handleAdjustmentRequested(
  event: AdjustmentRequestedEvent,
): void {
  let entity = new AdjustmentRequested(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.index = event.params.index
  entity.side = event.params.side
  entity.quantity = event.params.quantity
  entity.pricePerKg = event.params.pricePerKg
  entity.dueAt = event.params.dueAt

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onAdjustmentRequested(event.params.agreementId, event.params.index, event.params.side, event.params.quantity, event.params.pricePerKg, event.params.dueAt, event.block.timestamp)
}

export function handleAgreementActivated(event: AgreementActivatedEvent): void {
  let entity = new AgreementActivated(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.version = event.params.version
  entity.firstDueAt = event.params.firstDueAt
  entity.lastDueAt = event.params.lastDueAt

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onAgreementActivated(event.params.agreementId, event.params.firstDueAt, event.params.lastDueAt, event.block.timestamp)
}

export function handleAgreementAmended(event: AgreementAmendedEvent): void {
  let entity = new AgreementAmended(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.version = event.params.version
  entity.by = event.params.by
  entity.supply_mineralType = event.params.supply.mineralType
  entity.supply_quantityPerDelivery = event.params.supply.quantityPerDelivery
  entity.supply_quantityToleranceBps = event.params.supply.quantityToleranceBps
  entity.supply_minGradeBps = event.params.supply.minGradeBps
  entity.supply_pricePerKg = event.params.supply.pricePerKg
  entity.supply_totalDeliveries = event.params.supply.totalDeliveries
  entity.supply_deliveryInterval = event.params.supply.deliveryInterval
  entity.supply_firstDeliveryOffset = event.params.supply.firstDeliveryOffset
  entity.termsHash = event.params.termsHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onAgreementAmended(event.params.agreementId, event.params.version, event.params.supply.mineralType, event.params.supply.quantityPerDelivery, event.params.supply.quantityToleranceBps, event.params.supply.minGradeBps, event.params.supply.pricePerKg, event.params.supply.totalDeliveries, event.params.supply.deliveryInterval, event.params.supply.firstDeliveryOffset, event.params.termsHash, event.block.timestamp)
}

export function handleAgreementClosed(event: AgreementClosedEvent): void {
  let entity = new AgreementClosed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.status = event.params.status
  entity.forCause = event.params.forCause

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onAgreementClosed(event.params.agreementId, event.params.status, event.params.forCause, event.block.timestamp)
}

export function handleAgreementDeclined(event: AgreementDeclinedEvent): void {
  let entity = new AgreementDeclined(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.status = event.params.status
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onAgreementDeclined(event.params.agreementId, event.params.status, event.params.by, event.params.reasonHash, event.block.timestamp)
}

export function handleAgreementProposed(event: AgreementProposedEvent): void {
  let entity = new AgreementProposed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.proposerOrg = event.params.proposerOrg
  entity.counterpartyOrg = event.params.counterpartyOrg
  entity.seller = event.params.seller
  entity.supply_mineralType = event.params.supply.mineralType
  entity.supply_quantityPerDelivery = event.params.supply.quantityPerDelivery
  entity.supply_quantityToleranceBps = event.params.supply.quantityToleranceBps
  entity.supply_minGradeBps = event.params.supply.minGradeBps
  entity.supply_pricePerKg = event.params.supply.pricePerKg
  entity.supply_totalDeliveries = event.params.supply.totalDeliveries
  entity.supply_deliveryInterval = event.params.supply.deliveryInterval
  entity.supply_firstDeliveryOffset = event.params.supply.firstDeliveryOffset
  entity.termsHash = event.params.termsHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onAgreementProposed(event.params.agreementId, event.params.proposerOrg, event.params.counterpartyOrg, event.transaction.from, event.params.seller, event.params.supply.mineralType, event.params.supply.quantityPerDelivery, event.params.supply.quantityToleranceBps, event.params.supply.minGradeBps, event.params.supply.pricePerKg, event.params.supply.totalDeliveries, event.params.supply.deliveryInterval, event.params.supply.firstDeliveryOffset, event.params.termsHash, event.block.timestamp)
}

export function handleAgreementSigned(event: AgreementSignedEvent): void {
  let entity = new AgreementSigned(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.version = event.params.version
  entity.side = event.params.side
  entity.signer = event.params.signer

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onAgreementSigned(event.params.agreementId, event.params.side, event.block.timestamp)
}

export function handleDeliveryAccepted(event: DeliveryAcceptedEvent): void {
  let entity = new DeliveryAccepted(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.index = event.params.index
  entity.goodsPaid = event.params.goodsPaid
  entity.buyerRefund = event.params.buyerRefund
  entity.transportFee = event.params.transportFee
  entity.automatic = event.params.automatic

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onDeliveryAccepted(event.params.agreementId, event.params.index, event.params.goodsPaid, event.params.buyerRefund, event.params.transportFee, event.params.automatic, event.block.timestamp)
}

export function handleDeliveryArrived(event: DeliveryArrivedEvent): void {
  let entity = new DeliveryArrived(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.index = event.params.index
  entity.onTime = event.params.onTime

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onDeliveryArrived(event.params.agreementId, event.params.index, event.params.onTime, event.block.timestamp)
}

export function handleDeliveryClosed(event: DeliveryClosedEvent): void {
  let entity = new DeliveryClosed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.index = event.params.index
  entity.status = event.params.status
  entity.refund = event.params.refund

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onDeliveryClosed(event.params.agreementId, event.params.index, event.params.status, event.params.refund, event.block.timestamp)
}

export function handleDeliveryDispatched(event: DeliveryDispatchedEvent): void {
  let entity = new DeliveryDispatched(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.index = event.params.index
  entity.tokenIds = event.params.tokenIds
  entity.deliveredQty = event.params.deliveredQty
  entity.shipmentId = event.params.shipmentId
  entity.evidenceHash = event.params.evidenceHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onDeliveryDispatched(event.params.agreementId, event.params.index, event.params.tokenIds, event.params.deliveredQty, event.params.shipmentId, event.params.evidenceHash, event.block.timestamp)
}

export function handleDeliveryDisputed(event: DeliveryDisputedEvent): void {
  let entity = new DeliveryDisputed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.index = event.params.index
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onDeliveryDisputed(event.params.agreementId, event.params.index, event.params.by, event.params.reasonHash, event.block.timestamp)
}

export function handleDeliveryFunded(event: DeliveryFundedEvent): void {
  let entity = new DeliveryFunded(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.index = event.params.index
  entity.goodsAmount = event.params.goodsAmount
  entity.transportFee = event.params.transportFee

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onDeliveryFunded(event.params.agreementId, event.params.index, event.params.goodsAmount, event.params.transportFee, event.block.timestamp)
}

export function handleDeliveryRejected(event: DeliveryRejectedEvent): void {
  let entity = new DeliveryRejected(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.index = event.params.index
  entity.tokenId = event.params.tokenId
  entity.feePaid = event.params.feePaid

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onDeliveryRejected(event.params.agreementId, event.params.index, event.params.tokenId, event.params.feePaid, event.block.timestamp)
}

export function handleDeliverySettled(event: DeliverySettledEvent): void {
  let entity = new DeliverySettled(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.index = event.params.index
  entity.goodsPaid = event.params.goodsPaid
  entity.buyerRefund = event.params.buyerRefund
  entity.titleTransferred = event.params.titleTransferred
  entity.arbiter = event.params.arbiter
  entity.awardHash = event.params.awardHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onDeliverySettled(event.params.agreementId, event.params.index, event.params.goodsPaid, event.params.buyerRefund, event.params.titleTransferred, event.params.arbiter, event.params.awardHash, event.block.timestamp)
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

export function handleSettlementOffered(event: SettlementOfferedEvent): void {
  let entity = new SettlementOffered(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.index = event.params.index
  entity.side = event.params.side
  entity.goodsAmount = event.params.goodsAmount

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onSupplySettlementOffered(event.params.agreementId, event.params.index, event.params.side, event.params.goodsAmount, event.block.timestamp)
}

export function handleTerminationRequestWithdrawn(
  event: TerminationRequestWithdrawnEvent,
): void {
  let entity = new TerminationRequestWithdrawn(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onTerminationRequestWithdrawn(event.params.agreementId, event.block.timestamp)
}

export function handleTerminationRequested(
  event: TerminationRequestedEvent,
): void {
  let entity = new B2BTerminationRequested(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.side = event.params.side
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onTerminationRequested(event.params.agreementId, event.params.side, event.params.reasonHash, event.block.timestamp)
}

export function handleTransporterAccepted(
  event: TransporterAcceptedEvent,
): void {
  let entity = new TransporterAccepted(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.version = event.params.version
  entity.transporter = event.params.transporter

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onTransporterAccepted(event.params.agreementId, event.params.transporter, event.block.timestamp)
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
