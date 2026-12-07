import { newMockEvent } from "matchstick-as"
import { ethereum, BigInt, Address, Bytes } from "@graphprotocol/graph-ts"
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
  TerminationRequested,
  TransporterAccepted,
  Unpaused,
  Withdrawn
} from "../generated/B2B/B2B"

export function createAdjustmentClearedEvent(
  agreementId: BigInt,
  index: BigInt,
  by: Address
): AdjustmentCleared {
  let adjustmentClearedEvent = changetype<AdjustmentCleared>(newMockEvent())

  adjustmentClearedEvent.parameters = new Array()

  adjustmentClearedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  adjustmentClearedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  adjustmentClearedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return adjustmentClearedEvent
}

export function createAdjustmentConfirmedEvent(
  agreementId: BigInt,
  index: BigInt
): AdjustmentConfirmed {
  let adjustmentConfirmedEvent = changetype<AdjustmentConfirmed>(newMockEvent())

  adjustmentConfirmedEvent.parameters = new Array()

  adjustmentConfirmedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  adjustmentConfirmedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )

  return adjustmentConfirmedEvent
}

export function createAdjustmentRequestedEvent(
  agreementId: BigInt,
  index: BigInt,
  side: i32,
  quantity: BigInt,
  pricePerKg: BigInt,
  dueAt: BigInt
): AdjustmentRequested {
  let adjustmentRequestedEvent = changetype<AdjustmentRequested>(newMockEvent())

  adjustmentRequestedEvent.parameters = new Array()

  adjustmentRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  adjustmentRequestedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  adjustmentRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "side",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(side))
    )
  )
  adjustmentRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "quantity",
      ethereum.Value.fromUnsignedBigInt(quantity)
    )
  )
  adjustmentRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "pricePerKg",
      ethereum.Value.fromUnsignedBigInt(pricePerKg)
    )
  )
  adjustmentRequestedEvent.parameters.push(
    new ethereum.EventParam("dueAt", ethereum.Value.fromUnsignedBigInt(dueAt))
  )

  return adjustmentRequestedEvent
}

export function createAgreementActivatedEvent(
  agreementId: BigInt,
  version: BigInt,
  firstDueAt: BigInt,
  lastDueAt: BigInt
): AgreementActivated {
  let agreementActivatedEvent = changetype<AgreementActivated>(newMockEvent())

  agreementActivatedEvent.parameters = new Array()

  agreementActivatedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  agreementActivatedEvent.parameters.push(
    new ethereum.EventParam(
      "version",
      ethereum.Value.fromUnsignedBigInt(version)
    )
  )
  agreementActivatedEvent.parameters.push(
    new ethereum.EventParam(
      "firstDueAt",
      ethereum.Value.fromUnsignedBigInt(firstDueAt)
    )
  )
  agreementActivatedEvent.parameters.push(
    new ethereum.EventParam(
      "lastDueAt",
      ethereum.Value.fromUnsignedBigInt(lastDueAt)
    )
  )

  return agreementActivatedEvent
}

export function createAgreementAmendedEvent(
  agreementId: BigInt,
  version: BigInt,
  by: Address,
  supply: ethereum.Tuple,
  termsHash: Bytes
): AgreementAmended {
  let agreementAmendedEvent = changetype<AgreementAmended>(newMockEvent())

  agreementAmendedEvent.parameters = new Array()

  agreementAmendedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  agreementAmendedEvent.parameters.push(
    new ethereum.EventParam(
      "version",
      ethereum.Value.fromUnsignedBigInt(version)
    )
  )
  agreementAmendedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  agreementAmendedEvent.parameters.push(
    new ethereum.EventParam("supply", ethereum.Value.fromTuple(supply))
  )
  agreementAmendedEvent.parameters.push(
    new ethereum.EventParam(
      "termsHash",
      ethereum.Value.fromFixedBytes(termsHash)
    )
  )

  return agreementAmendedEvent
}

export function createAgreementClosedEvent(
  agreementId: BigInt,
  status: i32,
  forCause: boolean
): AgreementClosed {
  let agreementClosedEvent = changetype<AgreementClosed>(newMockEvent())

  agreementClosedEvent.parameters = new Array()

  agreementClosedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  agreementClosedEvent.parameters.push(
    new ethereum.EventParam(
      "status",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(status))
    )
  )
  agreementClosedEvent.parameters.push(
    new ethereum.EventParam("forCause", ethereum.Value.fromBoolean(forCause))
  )

  return agreementClosedEvent
}

export function createAgreementDeclinedEvent(
  agreementId: BigInt,
  status: i32,
  by: Address,
  reasonHash: Bytes
): AgreementDeclined {
  let agreementDeclinedEvent = changetype<AgreementDeclined>(newMockEvent())

  agreementDeclinedEvent.parameters = new Array()

  agreementDeclinedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  agreementDeclinedEvent.parameters.push(
    new ethereum.EventParam(
      "status",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(status))
    )
  )
  agreementDeclinedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  agreementDeclinedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return agreementDeclinedEvent
}

export function createAgreementProposedEvent(
  agreementId: BigInt,
  proposerOrg: Bytes,
  counterpartyOrg: Bytes,
  seller: i32,
  supply: ethereum.Tuple,
  termsHash: Bytes
): AgreementProposed {
  let agreementProposedEvent = changetype<AgreementProposed>(newMockEvent())

  agreementProposedEvent.parameters = new Array()

  agreementProposedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  agreementProposedEvent.parameters.push(
    new ethereum.EventParam(
      "proposerOrg",
      ethereum.Value.fromFixedBytes(proposerOrg)
    )
  )
  agreementProposedEvent.parameters.push(
    new ethereum.EventParam(
      "counterpartyOrg",
      ethereum.Value.fromFixedBytes(counterpartyOrg)
    )
  )
  agreementProposedEvent.parameters.push(
    new ethereum.EventParam(
      "seller",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(seller))
    )
  )
  agreementProposedEvent.parameters.push(
    new ethereum.EventParam("supply", ethereum.Value.fromTuple(supply))
  )
  agreementProposedEvent.parameters.push(
    new ethereum.EventParam(
      "termsHash",
      ethereum.Value.fromFixedBytes(termsHash)
    )
  )

  return agreementProposedEvent
}

export function createAgreementSignedEvent(
  agreementId: BigInt,
  version: BigInt,
  side: i32,
  signer: Address
): AgreementSigned {
  let agreementSignedEvent = changetype<AgreementSigned>(newMockEvent())

  agreementSignedEvent.parameters = new Array()

  agreementSignedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  agreementSignedEvent.parameters.push(
    new ethereum.EventParam(
      "version",
      ethereum.Value.fromUnsignedBigInt(version)
    )
  )
  agreementSignedEvent.parameters.push(
    new ethereum.EventParam(
      "side",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(side))
    )
  )
  agreementSignedEvent.parameters.push(
    new ethereum.EventParam("signer", ethereum.Value.fromAddress(signer))
  )

  return agreementSignedEvent
}

export function createDeliveryAcceptedEvent(
  agreementId: BigInt,
  index: BigInt,
  goodsPaid: BigInt,
  buyerRefund: BigInt,
  transportFee: BigInt,
  automatic: boolean
): DeliveryAccepted {
  let deliveryAcceptedEvent = changetype<DeliveryAccepted>(newMockEvent())

  deliveryAcceptedEvent.parameters = new Array()

  deliveryAcceptedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  deliveryAcceptedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  deliveryAcceptedEvent.parameters.push(
    new ethereum.EventParam(
      "goodsPaid",
      ethereum.Value.fromUnsignedBigInt(goodsPaid)
    )
  )
  deliveryAcceptedEvent.parameters.push(
    new ethereum.EventParam(
      "buyerRefund",
      ethereum.Value.fromUnsignedBigInt(buyerRefund)
    )
  )
  deliveryAcceptedEvent.parameters.push(
    new ethereum.EventParam(
      "transportFee",
      ethereum.Value.fromUnsignedBigInt(transportFee)
    )
  )
  deliveryAcceptedEvent.parameters.push(
    new ethereum.EventParam("automatic", ethereum.Value.fromBoolean(automatic))
  )

  return deliveryAcceptedEvent
}

export function createDeliveryArrivedEvent(
  agreementId: BigInt,
  index: BigInt,
  onTime: boolean
): DeliveryArrived {
  let deliveryArrivedEvent = changetype<DeliveryArrived>(newMockEvent())

  deliveryArrivedEvent.parameters = new Array()

  deliveryArrivedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  deliveryArrivedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  deliveryArrivedEvent.parameters.push(
    new ethereum.EventParam("onTime", ethereum.Value.fromBoolean(onTime))
  )

  return deliveryArrivedEvent
}

export function createDeliveryClosedEvent(
  agreementId: BigInt,
  index: BigInt,
  status: i32,
  refund: BigInt
): DeliveryClosed {
  let deliveryClosedEvent = changetype<DeliveryClosed>(newMockEvent())

  deliveryClosedEvent.parameters = new Array()

  deliveryClosedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  deliveryClosedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  deliveryClosedEvent.parameters.push(
    new ethereum.EventParam(
      "status",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(status))
    )
  )
  deliveryClosedEvent.parameters.push(
    new ethereum.EventParam("refund", ethereum.Value.fromUnsignedBigInt(refund))
  )

  return deliveryClosedEvent
}

export function createDeliveryDispatchedEvent(
  agreementId: BigInt,
  index: BigInt,
  tokenIds: Array<BigInt>,
  deliveredQty: BigInt,
  shipmentId: BigInt,
  evidenceHash: Bytes
): DeliveryDispatched {
  let deliveryDispatchedEvent = changetype<DeliveryDispatched>(newMockEvent())

  deliveryDispatchedEvent.parameters = new Array()

  deliveryDispatchedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  deliveryDispatchedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  deliveryDispatchedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenIds",
      ethereum.Value.fromUnsignedBigIntArray(tokenIds)
    )
  )
  deliveryDispatchedEvent.parameters.push(
    new ethereum.EventParam(
      "deliveredQty",
      ethereum.Value.fromUnsignedBigInt(deliveredQty)
    )
  )
  deliveryDispatchedEvent.parameters.push(
    new ethereum.EventParam(
      "shipmentId",
      ethereum.Value.fromUnsignedBigInt(shipmentId)
    )
  )
  deliveryDispatchedEvent.parameters.push(
    new ethereum.EventParam(
      "evidenceHash",
      ethereum.Value.fromFixedBytes(evidenceHash)
    )
  )

  return deliveryDispatchedEvent
}

export function createDeliveryDisputedEvent(
  agreementId: BigInt,
  index: BigInt,
  by: Address,
  reasonHash: Bytes
): DeliveryDisputed {
  let deliveryDisputedEvent = changetype<DeliveryDisputed>(newMockEvent())

  deliveryDisputedEvent.parameters = new Array()

  deliveryDisputedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  deliveryDisputedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  deliveryDisputedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  deliveryDisputedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return deliveryDisputedEvent
}

export function createDeliveryFundedEvent(
  agreementId: BigInt,
  index: BigInt,
  goodsAmount: BigInt,
  transportFee: BigInt
): DeliveryFunded {
  let deliveryFundedEvent = changetype<DeliveryFunded>(newMockEvent())

  deliveryFundedEvent.parameters = new Array()

  deliveryFundedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  deliveryFundedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  deliveryFundedEvent.parameters.push(
    new ethereum.EventParam(
      "goodsAmount",
      ethereum.Value.fromUnsignedBigInt(goodsAmount)
    )
  )
  deliveryFundedEvent.parameters.push(
    new ethereum.EventParam(
      "transportFee",
      ethereum.Value.fromUnsignedBigInt(transportFee)
    )
  )

  return deliveryFundedEvent
}

export function createDeliveryRejectedEvent(
  agreementId: BigInt,
  index: BigInt,
  tokenId: BigInt,
  feePaid: boolean
): DeliveryRejected {
  let deliveryRejectedEvent = changetype<DeliveryRejected>(newMockEvent())

  deliveryRejectedEvent.parameters = new Array()

  deliveryRejectedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  deliveryRejectedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  deliveryRejectedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  deliveryRejectedEvent.parameters.push(
    new ethereum.EventParam("feePaid", ethereum.Value.fromBoolean(feePaid))
  )

  return deliveryRejectedEvent
}

export function createDeliverySettledEvent(
  agreementId: BigInt,
  index: BigInt,
  goodsPaid: BigInt,
  buyerRefund: BigInt,
  titleTransferred: boolean,
  arbiter: Address,
  awardHash: Bytes
): DeliverySettled {
  let deliverySettledEvent = changetype<DeliverySettled>(newMockEvent())

  deliverySettledEvent.parameters = new Array()

  deliverySettledEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  deliverySettledEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  deliverySettledEvent.parameters.push(
    new ethereum.EventParam(
      "goodsPaid",
      ethereum.Value.fromUnsignedBigInt(goodsPaid)
    )
  )
  deliverySettledEvent.parameters.push(
    new ethereum.EventParam(
      "buyerRefund",
      ethereum.Value.fromUnsignedBigInt(buyerRefund)
    )
  )
  deliverySettledEvent.parameters.push(
    new ethereum.EventParam(
      "titleTransferred",
      ethereum.Value.fromBoolean(titleTransferred)
    )
  )
  deliverySettledEvent.parameters.push(
    new ethereum.EventParam("arbiter", ethereum.Value.fromAddress(arbiter))
  )
  deliverySettledEvent.parameters.push(
    new ethereum.EventParam(
      "awardHash",
      ethereum.Value.fromFixedBytes(awardHash)
    )
  )

  return deliverySettledEvent
}

export function createPausedEvent(account: Address): Paused {
  let pausedEvent = changetype<Paused>(newMockEvent())

  pausedEvent.parameters = new Array()

  pausedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )

  return pausedEvent
}

export function createSettlementOfferedEvent(
  agreementId: BigInt,
  index: BigInt,
  side: i32,
  goodsAmount: BigInt
): SettlementOffered {
  let settlementOfferedEvent = changetype<SettlementOffered>(newMockEvent())

  settlementOfferedEvent.parameters = new Array()

  settlementOfferedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  settlementOfferedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  settlementOfferedEvent.parameters.push(
    new ethereum.EventParam(
      "side",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(side))
    )
  )
  settlementOfferedEvent.parameters.push(
    new ethereum.EventParam(
      "goodsAmount",
      ethereum.Value.fromUnsignedBigInt(goodsAmount)
    )
  )

  return settlementOfferedEvent
}

export function createTerminationRequestWithdrawnEvent(
  agreementId: BigInt
): TerminationRequestWithdrawn {
  let terminationRequestWithdrawnEvent =
    changetype<TerminationRequestWithdrawn>(newMockEvent())

  terminationRequestWithdrawnEvent.parameters = new Array()

  terminationRequestWithdrawnEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )

  return terminationRequestWithdrawnEvent
}

export function createTerminationRequestedEvent(
  agreementId: BigInt,
  side: i32,
  reasonHash: Bytes
): TerminationRequested {
  let terminationRequestedEvent =
    changetype<TerminationRequested>(newMockEvent())

  terminationRequestedEvent.parameters = new Array()

  terminationRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  terminationRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "side",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(side))
    )
  )
  terminationRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return terminationRequestedEvent
}

export function createTransporterAcceptedEvent(
  agreementId: BigInt,
  version: BigInt,
  transporter: Address
): TransporterAccepted {
  let transporterAcceptedEvent = changetype<TransporterAccepted>(newMockEvent())

  transporterAcceptedEvent.parameters = new Array()

  transporterAcceptedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  transporterAcceptedEvent.parameters.push(
    new ethereum.EventParam(
      "version",
      ethereum.Value.fromUnsignedBigInt(version)
    )
  )
  transporterAcceptedEvent.parameters.push(
    new ethereum.EventParam(
      "transporter",
      ethereum.Value.fromAddress(transporter)
    )
  )

  return transporterAcceptedEvent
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
