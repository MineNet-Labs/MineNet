import {
  AgreementClosed as AgreementClosedEvent,
  AgreementDeclined as AgreementDeclinedEvent,
  AgreementSigned as AgreementSignedEvent,
  JobAccepted as JobAcceptedEvent,
  JobClaimed as JobClaimedEvent,
  JobClosed as JobClosedEvent,
  JobDisputed as JobDisputedEvent,
  JobFunded as JobFundedEvent,
  JobSettled as JobSettledEvent,
  Paused as PausedEvent,
  ServiceActivated as ServiceActivatedEvent,
  ServiceAmended as ServiceAmendedEvent,
  ServiceProposed as ServiceProposedEvent,
  SettlementOffered as SettlementOfferedEvent,
  TerminationRequestWithdrawn as TerminationRequestWithdrawnEvent,
  TerminationRequested as TerminationRequestedEvent,
  Unpaused as UnpausedEvent,
  Withdrawn as WithdrawnEvent,
} from "../generated/B2BServices/B2BServices"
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
  B2BServicesTerminationRequested,
  Unpaused,
  Withdrawn,
} from "../generated/schema"
import {
  onJobAccepted,
  onJobClaimed,
  onJobClosed,
  onJobDisputed,
  onJobFunded,
  onJobSettled,
  onServiceActivated,
  onServiceAmended,
  onServiceClosed,
  onServiceDeclined,
  onServiceProposed,
  onServiceSettlementOffered,
  onServiceSigned,
  onServiceTerminationRequestWithdrawn,
  onServiceTerminationRequested,
} from "./state-b2b"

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
  onServiceClosed(event.params.agreementId, event.params.status, event.params.forCause, event.block.timestamp)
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
  onServiceDeclined(event.params.agreementId, event.params.status, event.params.by, event.params.reasonHash, event.block.timestamp)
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
  onServiceSigned(event.params.agreementId, event.params.side, event.block.timestamp)
}

export function handleJobAccepted(event: JobAcceptedEvent): void {
  let entity = new JobAccepted(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.index = event.params.index
  entity.amount = event.params.amount
  entity.refund = event.params.refund
  entity.automatic = event.params.automatic

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onJobAccepted(event.params.agreementId, event.params.index, event.params.amount, event.params.refund, event.params.automatic, event.block.timestamp)
}

export function handleJobClaimed(event: JobClaimedEvent): void {
  let entity = new JobClaimed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.index = event.params.index
  entity.refs = event.params.refs
  entity.units = event.params.units
  entity.amount = event.params.amount
  entity.evidenceHash = event.params.evidenceHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onJobClaimed(event.params.agreementId, event.params.index, event.params.refs, event.params.units, event.params.amount, event.params.evidenceHash, event.block.timestamp)
}

export function handleJobClosed(event: JobClosedEvent): void {
  let entity = new JobClosed(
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
  onJobClosed(event.params.agreementId, event.params.index, event.params.status, event.params.refund, event.block.timestamp)
}

export function handleJobDisputed(event: JobDisputedEvent): void {
  let entity = new JobDisputed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.index = event.params.index
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onJobDisputed(event.params.agreementId, event.params.index, event.params.reasonHash, event.block.timestamp)
}

export function handleJobFunded(event: JobFundedEvent): void {
  let entity = new JobFunded(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.index = event.params.index
  entity.amount = event.params.amount

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onJobFunded(event.params.agreementId, event.params.index, event.params.amount, event.block.timestamp)
}

export function handleJobSettled(event: JobSettledEvent): void {
  let entity = new JobSettled(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.index = event.params.index
  entity.amount = event.params.amount
  entity.refund = event.params.refund
  entity.arbiter = event.params.arbiter
  entity.awardHash = event.params.awardHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onJobSettled(event.params.agreementId, event.params.index, event.params.amount, event.params.refund, event.params.arbiter, event.params.awardHash, event.block.timestamp)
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

export function handleServiceActivated(event: ServiceActivatedEvent): void {
  let entity = new ServiceActivated(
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
  onServiceActivated(event.params.agreementId, event.params.firstDueAt, event.params.lastDueAt, event.block.timestamp)
}

export function handleServiceAmended(event: ServiceAmendedEvent): void {
  let entity = new ServiceAmended(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.version = event.params.version
  entity.by = event.params.by
  entity.service_kind = event.params.service.kind
  entity.service_provider = event.params.service.provider
  entity.service_ratePerUnit = event.params.service.ratePerUnit
  entity.service_maxUnitsPerJob = event.params.service.maxUnitsPerJob
  entity.service_totalJobs = event.params.service.totalJobs
  entity.service_jobInterval = event.params.service.jobInterval
  entity.service_firstJobOffset = event.params.service.firstJobOffset
  entity.termsHash = event.params.termsHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onServiceAmended(event.params.agreementId, event.params.version, event.params.service.kind, event.params.service.provider, event.params.service.ratePerUnit, event.params.service.maxUnitsPerJob, event.params.service.totalJobs, event.params.service.jobInterval, event.params.service.firstJobOffset, event.params.termsHash, event.block.timestamp)
}

export function handleServiceProposed(event: ServiceProposedEvent): void {
  let entity = new ServiceProposed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.agreementId = event.params.agreementId
  entity.proposerOrg = event.params.proposerOrg
  entity.counterpartyOrg = event.params.counterpartyOrg
  entity.service_kind = event.params.service.kind
  entity.service_provider = event.params.service.provider
  entity.service_ratePerUnit = event.params.service.ratePerUnit
  entity.service_maxUnitsPerJob = event.params.service.maxUnitsPerJob
  entity.service_totalJobs = event.params.service.totalJobs
  entity.service_jobInterval = event.params.service.jobInterval
  entity.service_firstJobOffset = event.params.service.firstJobOffset
  entity.termsHash = event.params.termsHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onServiceProposed(event.params.agreementId, event.params.proposerOrg, event.params.counterpartyOrg, event.transaction.from, event.params.service.kind, event.params.service.provider, event.params.service.ratePerUnit, event.params.service.maxUnitsPerJob, event.params.service.totalJobs, event.params.service.jobInterval, event.params.service.firstJobOffset, event.params.termsHash, event.block.timestamp)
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
  onServiceSettlementOffered(event.params.agreementId, event.params.index, event.params.side, event.params.goodsAmount, event.block.timestamp)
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
  onServiceTerminationRequestWithdrawn(event.params.agreementId, event.block.timestamp)
}

export function handleTerminationRequested(
  event: TerminationRequestedEvent,
): void {
  let entity = new B2BServicesTerminationRequested(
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
  onServiceTerminationRequested(event.params.agreementId, event.params.side, event.params.reasonHash, event.block.timestamp)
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
