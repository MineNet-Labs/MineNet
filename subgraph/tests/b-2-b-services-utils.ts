import { newMockEvent } from "matchstick-as"
import { ethereum, BigInt, Address, Bytes } from "@graphprotocol/graph-ts"
import {
  AgreementClosed,
  AgreementDeclined,
  AgreementSigned,
  JobAccepted,
  JobClaimed,
  JobClosed,
  JobDisputed,
  JobFunded,
  JobSettled,
  Paused,
  ServiceActivated,
  ServiceAmended,
  ServiceProposed,
  SettlementOffered,
  TerminationRequestWithdrawn,
  TerminationRequested,
  Unpaused,
  Withdrawn
} from "../generated/B2BServices/B2BServices"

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

export function createJobAcceptedEvent(
  agreementId: BigInt,
  index: BigInt,
  amount: BigInt,
  refund: BigInt,
  automatic: boolean
): JobAccepted {
  let jobAcceptedEvent = changetype<JobAccepted>(newMockEvent())

  jobAcceptedEvent.parameters = new Array()

  jobAcceptedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  jobAcceptedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  jobAcceptedEvent.parameters.push(
    new ethereum.EventParam("amount", ethereum.Value.fromUnsignedBigInt(amount))
  )
  jobAcceptedEvent.parameters.push(
    new ethereum.EventParam("refund", ethereum.Value.fromUnsignedBigInt(refund))
  )
  jobAcceptedEvent.parameters.push(
    new ethereum.EventParam("automatic", ethereum.Value.fromBoolean(automatic))
  )

  return jobAcceptedEvent
}

export function createJobClaimedEvent(
  agreementId: BigInt,
  index: BigInt,
  refs: Array<BigInt>,
  units: BigInt,
  amount: BigInt,
  evidenceHash: Bytes
): JobClaimed {
  let jobClaimedEvent = changetype<JobClaimed>(newMockEvent())

  jobClaimedEvent.parameters = new Array()

  jobClaimedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  jobClaimedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  jobClaimedEvent.parameters.push(
    new ethereum.EventParam(
      "refs",
      ethereum.Value.fromUnsignedBigIntArray(refs)
    )
  )
  jobClaimedEvent.parameters.push(
    new ethereum.EventParam("units", ethereum.Value.fromUnsignedBigInt(units))
  )
  jobClaimedEvent.parameters.push(
    new ethereum.EventParam("amount", ethereum.Value.fromUnsignedBigInt(amount))
  )
  jobClaimedEvent.parameters.push(
    new ethereum.EventParam(
      "evidenceHash",
      ethereum.Value.fromFixedBytes(evidenceHash)
    )
  )

  return jobClaimedEvent
}

export function createJobClosedEvent(
  agreementId: BigInt,
  index: BigInt,
  status: i32,
  refund: BigInt
): JobClosed {
  let jobClosedEvent = changetype<JobClosed>(newMockEvent())

  jobClosedEvent.parameters = new Array()

  jobClosedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  jobClosedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  jobClosedEvent.parameters.push(
    new ethereum.EventParam(
      "status",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(status))
    )
  )
  jobClosedEvent.parameters.push(
    new ethereum.EventParam("refund", ethereum.Value.fromUnsignedBigInt(refund))
  )

  return jobClosedEvent
}

export function createJobDisputedEvent(
  agreementId: BigInt,
  index: BigInt,
  reasonHash: Bytes
): JobDisputed {
  let jobDisputedEvent = changetype<JobDisputed>(newMockEvent())

  jobDisputedEvent.parameters = new Array()

  jobDisputedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  jobDisputedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  jobDisputedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return jobDisputedEvent
}

export function createJobFundedEvent(
  agreementId: BigInt,
  index: BigInt,
  amount: BigInt
): JobFunded {
  let jobFundedEvent = changetype<JobFunded>(newMockEvent())

  jobFundedEvent.parameters = new Array()

  jobFundedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  jobFundedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  jobFundedEvent.parameters.push(
    new ethereum.EventParam("amount", ethereum.Value.fromUnsignedBigInt(amount))
  )

  return jobFundedEvent
}

export function createJobSettledEvent(
  agreementId: BigInt,
  index: BigInt,
  amount: BigInt,
  refund: BigInt,
  arbiter: Address,
  awardHash: Bytes
): JobSettled {
  let jobSettledEvent = changetype<JobSettled>(newMockEvent())

  jobSettledEvent.parameters = new Array()

  jobSettledEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  jobSettledEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  jobSettledEvent.parameters.push(
    new ethereum.EventParam("amount", ethereum.Value.fromUnsignedBigInt(amount))
  )
  jobSettledEvent.parameters.push(
    new ethereum.EventParam("refund", ethereum.Value.fromUnsignedBigInt(refund))
  )
  jobSettledEvent.parameters.push(
    new ethereum.EventParam("arbiter", ethereum.Value.fromAddress(arbiter))
  )
  jobSettledEvent.parameters.push(
    new ethereum.EventParam(
      "awardHash",
      ethereum.Value.fromFixedBytes(awardHash)
    )
  )

  return jobSettledEvent
}

export function createPausedEvent(account: Address): Paused {
  let pausedEvent = changetype<Paused>(newMockEvent())

  pausedEvent.parameters = new Array()

  pausedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )

  return pausedEvent
}

export function createServiceActivatedEvent(
  agreementId: BigInt,
  version: BigInt,
  firstDueAt: BigInt,
  lastDueAt: BigInt
): ServiceActivated {
  let serviceActivatedEvent = changetype<ServiceActivated>(newMockEvent())

  serviceActivatedEvent.parameters = new Array()

  serviceActivatedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  serviceActivatedEvent.parameters.push(
    new ethereum.EventParam(
      "version",
      ethereum.Value.fromUnsignedBigInt(version)
    )
  )
  serviceActivatedEvent.parameters.push(
    new ethereum.EventParam(
      "firstDueAt",
      ethereum.Value.fromUnsignedBigInt(firstDueAt)
    )
  )
  serviceActivatedEvent.parameters.push(
    new ethereum.EventParam(
      "lastDueAt",
      ethereum.Value.fromUnsignedBigInt(lastDueAt)
    )
  )

  return serviceActivatedEvent
}

export function createServiceAmendedEvent(
  agreementId: BigInt,
  version: BigInt,
  by: Address,
  service: ethereum.Tuple,
  termsHash: Bytes
): ServiceAmended {
  let serviceAmendedEvent = changetype<ServiceAmended>(newMockEvent())

  serviceAmendedEvent.parameters = new Array()

  serviceAmendedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  serviceAmendedEvent.parameters.push(
    new ethereum.EventParam(
      "version",
      ethereum.Value.fromUnsignedBigInt(version)
    )
  )
  serviceAmendedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  serviceAmendedEvent.parameters.push(
    new ethereum.EventParam("service", ethereum.Value.fromTuple(service))
  )
  serviceAmendedEvent.parameters.push(
    new ethereum.EventParam(
      "termsHash",
      ethereum.Value.fromFixedBytes(termsHash)
    )
  )

  return serviceAmendedEvent
}

export function createServiceProposedEvent(
  agreementId: BigInt,
  proposerOrg: Bytes,
  counterpartyOrg: Bytes,
  service: ethereum.Tuple,
  termsHash: Bytes
): ServiceProposed {
  let serviceProposedEvent = changetype<ServiceProposed>(newMockEvent())

  serviceProposedEvent.parameters = new Array()

  serviceProposedEvent.parameters.push(
    new ethereum.EventParam(
      "agreementId",
      ethereum.Value.fromUnsignedBigInt(agreementId)
    )
  )
  serviceProposedEvent.parameters.push(
    new ethereum.EventParam(
      "proposerOrg",
      ethereum.Value.fromFixedBytes(proposerOrg)
    )
  )
  serviceProposedEvent.parameters.push(
    new ethereum.EventParam(
      "counterpartyOrg",
      ethereum.Value.fromFixedBytes(counterpartyOrg)
    )
  )
  serviceProposedEvent.parameters.push(
    new ethereum.EventParam("service", ethereum.Value.fromTuple(service))
  )
  serviceProposedEvent.parameters.push(
    new ethereum.EventParam(
      "termsHash",
      ethereum.Value.fromFixedBytes(termsHash)
    )
  )

  return serviceProposedEvent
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
