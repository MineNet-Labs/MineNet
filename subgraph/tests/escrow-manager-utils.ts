import { newMockEvent } from "matchstick-as"
import { ethereum, BigInt, Bytes, Address } from "@graphprotocol/graph-ts"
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
  Withdrawn
} from "../generated/EscrowManager/EscrowManager"

export function createDeliveryConfirmedEvent(
  orderId: BigInt,
  deliveredAt: BigInt
): DeliveryConfirmed {
  let deliveryConfirmedEvent = changetype<DeliveryConfirmed>(newMockEvent())

  deliveryConfirmedEvent.parameters = new Array()

  deliveryConfirmedEvent.parameters.push(
    new ethereum.EventParam(
      "orderId",
      ethereum.Value.fromUnsignedBigInt(orderId)
    )
  )
  deliveryConfirmedEvent.parameters.push(
    new ethereum.EventParam(
      "deliveredAt",
      ethereum.Value.fromUnsignedBigInt(deliveredAt)
    )
  )

  return deliveryConfirmedEvent
}

export function createDisputeOpenedEvent(
  orderId: BigInt,
  claimHash: Bytes,
  evidenceDeadline: BigInt
): DisputeOpened {
  let disputeOpenedEvent = changetype<DisputeOpened>(newMockEvent())

  disputeOpenedEvent.parameters = new Array()

  disputeOpenedEvent.parameters.push(
    new ethereum.EventParam(
      "orderId",
      ethereum.Value.fromUnsignedBigInt(orderId)
    )
  )
  disputeOpenedEvent.parameters.push(
    new ethereum.EventParam(
      "claimHash",
      ethereum.Value.fromFixedBytes(claimHash)
    )
  )
  disputeOpenedEvent.parameters.push(
    new ethereum.EventParam(
      "evidenceDeadline",
      ethereum.Value.fromUnsignedBigInt(evidenceDeadline)
    )
  )

  return disputeOpenedEvent
}

export function createDisputeResolvedEvent(
  orderId: BigInt,
  verdict: i32,
  winner: i32,
  buyerRefund: BigInt,
  sellerAmount: BigInt,
  lotToBuyer: boolean
): DisputeResolved {
  let disputeResolvedEvent = changetype<DisputeResolved>(newMockEvent())

  disputeResolvedEvent.parameters = new Array()

  disputeResolvedEvent.parameters.push(
    new ethereum.EventParam(
      "orderId",
      ethereum.Value.fromUnsignedBigInt(orderId)
    )
  )
  disputeResolvedEvent.parameters.push(
    new ethereum.EventParam(
      "verdict",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(verdict))
    )
  )
  disputeResolvedEvent.parameters.push(
    new ethereum.EventParam(
      "winner",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(winner))
    )
  )
  disputeResolvedEvent.parameters.push(
    new ethereum.EventParam(
      "buyerRefund",
      ethereum.Value.fromUnsignedBigInt(buyerRefund)
    )
  )
  disputeResolvedEvent.parameters.push(
    new ethereum.EventParam(
      "sellerAmount",
      ethereum.Value.fromUnsignedBigInt(sellerAmount)
    )
  )
  disputeResolvedEvent.parameters.push(
    new ethereum.EventParam(
      "lotToBuyer",
      ethereum.Value.fromBoolean(lotToBuyer)
    )
  )

  return disputeResolvedEvent
}

export function createDisputeRespondedEvent(
  orderId: BigInt,
  responseHash: Bytes
): DisputeResponded {
  let disputeRespondedEvent = changetype<DisputeResponded>(newMockEvent())

  disputeRespondedEvent.parameters = new Array()

  disputeRespondedEvent.parameters.push(
    new ethereum.EventParam(
      "orderId",
      ethereum.Value.fromUnsignedBigInt(orderId)
    )
  )
  disputeRespondedEvent.parameters.push(
    new ethereum.EventParam(
      "responseHash",
      ethereum.Value.fromFixedBytes(responseHash)
    )
  )

  return disputeRespondedEvent
}

export function createDisputeWindowUpdatedEvent(
  disputeWindow: BigInt
): DisputeWindowUpdated {
  let disputeWindowUpdatedEvent =
    changetype<DisputeWindowUpdated>(newMockEvent())

  disputeWindowUpdatedEvent.parameters = new Array()

  disputeWindowUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "disputeWindow",
      ethereum.Value.fromUnsignedBigInt(disputeWindow)
    )
  )

  return disputeWindowUpdatedEvent
}

export function createDisputeWithdrawnEvent(orderId: BigInt): DisputeWithdrawn {
  let disputeWithdrawnEvent = changetype<DisputeWithdrawn>(newMockEvent())

  disputeWithdrawnEvent.parameters = new Array()

  disputeWithdrawnEvent.parameters.push(
    new ethereum.EventParam(
      "orderId",
      ethereum.Value.fromUnsignedBigInt(orderId)
    )
  )

  return disputeWithdrawnEvent
}

export function createEvidenceSubmittedEvent(
  orderId: BigInt,
  index: BigInt,
  by: Address,
  onChain: boolean,
  checkpointIndex: BigInt,
  independent: boolean,
  docHash: Bytes
): EvidenceSubmitted {
  let evidenceSubmittedEvent = changetype<EvidenceSubmitted>(newMockEvent())

  evidenceSubmittedEvent.parameters = new Array()

  evidenceSubmittedEvent.parameters.push(
    new ethereum.EventParam(
      "orderId",
      ethereum.Value.fromUnsignedBigInt(orderId)
    )
  )
  evidenceSubmittedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  evidenceSubmittedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  evidenceSubmittedEvent.parameters.push(
    new ethereum.EventParam("onChain", ethereum.Value.fromBoolean(onChain))
  )
  evidenceSubmittedEvent.parameters.push(
    new ethereum.EventParam(
      "checkpointIndex",
      ethereum.Value.fromUnsignedBigInt(checkpointIndex)
    )
  )
  evidenceSubmittedEvent.parameters.push(
    new ethereum.EventParam(
      "independent",
      ethereum.Value.fromBoolean(independent)
    )
  )
  evidenceSubmittedEvent.parameters.push(
    new ethereum.EventParam("docHash", ethereum.Value.fromFixedBytes(docHash))
  )

  return evidenceSubmittedEvent
}

export function createFeeUpdatedEvent(
  feeBps: i32,
  treasury: Address
): FeeUpdated {
  let feeUpdatedEvent = changetype<FeeUpdated>(newMockEvent())

  feeUpdatedEvent.parameters = new Array()

  feeUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "feeBps",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(feeBps))
    )
  )
  feeUpdatedEvent.parameters.push(
    new ethereum.EventParam("treasury", ethereum.Value.fromAddress(treasury))
  )

  return feeUpdatedEvent
}

export function createGoodsReturnedEvent(orderId: BigInt): GoodsReturned {
  let goodsReturnedEvent = changetype<GoodsReturned>(newMockEvent())

  goodsReturnedEvent.parameters = new Array()

  goodsReturnedEvent.parameters.push(
    new ethereum.EventParam(
      "orderId",
      ethereum.Value.fromUnsignedBigInt(orderId)
    )
  )

  return goodsReturnedEvent
}

export function createMarketplaceSetEvent(
  marketplace: Address
): MarketplaceSet {
  let marketplaceSetEvent = changetype<MarketplaceSet>(newMockEvent())

  marketplaceSetEvent.parameters = new Array()

  marketplaceSetEvent.parameters.push(
    new ethereum.EventParam(
      "marketplace",
      ethereum.Value.fromAddress(marketplace)
    )
  )

  return marketplaceSetEvent
}

export function createOrderOpenedEvent(
  orderId: BigInt,
  tokenId: BigInt,
  buyer: Address,
  seller: Address,
  paymentToken: Address,
  amount: BigInt,
  usdValue: BigInt,
  deliveryDeadline: BigInt
): OrderOpened {
  let orderOpenedEvent = changetype<OrderOpened>(newMockEvent())

  orderOpenedEvent.parameters = new Array()

  orderOpenedEvent.parameters.push(
    new ethereum.EventParam(
      "orderId",
      ethereum.Value.fromUnsignedBigInt(orderId)
    )
  )
  orderOpenedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  orderOpenedEvent.parameters.push(
    new ethereum.EventParam("buyer", ethereum.Value.fromAddress(buyer))
  )
  orderOpenedEvent.parameters.push(
    new ethereum.EventParam("seller", ethereum.Value.fromAddress(seller))
  )
  orderOpenedEvent.parameters.push(
    new ethereum.EventParam(
      "paymentToken",
      ethereum.Value.fromAddress(paymentToken)
    )
  )
  orderOpenedEvent.parameters.push(
    new ethereum.EventParam("amount", ethereum.Value.fromUnsignedBigInt(amount))
  )
  orderOpenedEvent.parameters.push(
    new ethereum.EventParam(
      "usdValue",
      ethereum.Value.fromUnsignedBigInt(usdValue)
    )
  )
  orderOpenedEvent.parameters.push(
    new ethereum.EventParam(
      "deliveryDeadline",
      ethereum.Value.fromUnsignedBigInt(deliveryDeadline)
    )
  )

  return orderOpenedEvent
}

export function createOrderRefundedEvent(
  orderId: BigInt,
  amount: BigInt
): OrderRefunded {
  let orderRefundedEvent = changetype<OrderRefunded>(newMockEvent())

  orderRefundedEvent.parameters = new Array()

  orderRefundedEvent.parameters.push(
    new ethereum.EventParam(
      "orderId",
      ethereum.Value.fromUnsignedBigInt(orderId)
    )
  )
  orderRefundedEvent.parameters.push(
    new ethereum.EventParam("amount", ethereum.Value.fromUnsignedBigInt(amount))
  )

  return orderRefundedEvent
}

export function createOrderSettledEvent(
  orderId: BigInt,
  sellerAmount: BigInt,
  fee: BigInt
): OrderSettled {
  let orderSettledEvent = changetype<OrderSettled>(newMockEvent())

  orderSettledEvent.parameters = new Array()

  orderSettledEvent.parameters.push(
    new ethereum.EventParam(
      "orderId",
      ethereum.Value.fromUnsignedBigInt(orderId)
    )
  )
  orderSettledEvent.parameters.push(
    new ethereum.EventParam(
      "sellerAmount",
      ethereum.Value.fromUnsignedBigInt(sellerAmount)
    )
  )
  orderSettledEvent.parameters.push(
    new ethereum.EventParam("fee", ethereum.Value.fromUnsignedBigInt(fee))
  )

  return orderSettledEvent
}

export function createPausedEvent(account: Address): Paused {
  let pausedEvent = changetype<Paused>(newMockEvent())

  pausedEvent.parameters = new Array()

  pausedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )

  return pausedEvent
}

export function createRequiredCertTypesUpdatedEvent(
  certTypes: Array<Bytes>
): RequiredCertTypesUpdated {
  let requiredCertTypesUpdatedEvent =
    changetype<RequiredCertTypesUpdated>(newMockEvent())

  requiredCertTypesUpdatedEvent.parameters = new Array()

  requiredCertTypesUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "certTypes",
      ethereum.Value.fromFixedBytesArray(certTypes)
    )
  )

  return requiredCertTypesUpdatedEvent
}

export function createReturnAddressSetEvent(
  orderId: BigInt,
  custodian: Address
): ReturnAddressSet {
  let returnAddressSetEvent = changetype<ReturnAddressSet>(newMockEvent())

  returnAddressSetEvent.parameters = new Array()

  returnAddressSetEvent.parameters.push(
    new ethereum.EventParam(
      "orderId",
      ethereum.Value.fromUnsignedBigInt(orderId)
    )
  )
  returnAddressSetEvent.parameters.push(
    new ethereum.EventParam("custodian", ethereum.Value.fromAddress(custodian))
  )

  return returnAddressSetEvent
}

export function createReturnDefaultedEvent(orderId: BigInt): ReturnDefaulted {
  let returnDefaultedEvent = changetype<ReturnDefaulted>(newMockEvent())

  returnDefaultedEvent.parameters = new Array()

  returnDefaultedEvent.parameters.push(
    new ethereum.EventParam(
      "orderId",
      ethereum.Value.fromUnsignedBigInt(orderId)
    )
  )

  return returnDefaultedEvent
}

export function createReturnRequiredEvent(
  orderId: BigInt,
  returnDeadline: BigInt
): ReturnRequired {
  let returnRequiredEvent = changetype<ReturnRequired>(newMockEvent())

  returnRequiredEvent.parameters = new Array()

  returnRequiredEvent.parameters.push(
    new ethereum.EventParam(
      "orderId",
      ethereum.Value.fromUnsignedBigInt(orderId)
    )
  )
  returnRequiredEvent.parameters.push(
    new ethereum.EventParam(
      "returnDeadline",
      ethereum.Value.fromUnsignedBigInt(returnDeadline)
    )
  )

  return returnRequiredEvent
}

export function createTitleFinalizedEvent(
  orderId: BigInt,
  tokenId: BigInt
): TitleFinalized {
  let titleFinalizedEvent = changetype<TitleFinalized>(newMockEvent())

  titleFinalizedEvent.parameters = new Array()

  titleFinalizedEvent.parameters.push(
    new ethereum.EventParam(
      "orderId",
      ethereum.Value.fromUnsignedBigInt(orderId)
    )
  )
  titleFinalizedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )

  return titleFinalizedEvent
}

export function createTitlePendingEvent(
  orderId: BigInt,
  tokenId: BigInt
): TitlePending {
  let titlePendingEvent = changetype<TitlePending>(newMockEvent())

  titlePendingEvent.parameters = new Array()

  titlePendingEvent.parameters.push(
    new ethereum.EventParam(
      "orderId",
      ethereum.Value.fromUnsignedBigInt(orderId)
    )
  )
  titlePendingEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )

  return titlePendingEvent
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
