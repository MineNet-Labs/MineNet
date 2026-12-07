import {
  AccreditationSuspended as AccreditationSuspendedEvent,
  AuditAccepted as AuditAcceptedEvent,
  AuditCompleted as AuditCompletedEvent,
  AuditConsented as AuditConsentedEvent,
  AuditEnded as AuditEndedEvent,
  AuditReported as AuditReportedEvent,
  AuditRequested as AuditRequestedEvent,
  AuditorAccredited as AuditorAccreditedEvent,
  ConflictSet as ConflictSetEvent,
  SchemeSet as SchemeSetEvent,
} from "../generated/AuditRegistry/AuditRegistry"
import {
  AccreditationSuspended,
  AuditAccepted,
  AuditCompleted,
  AuditConsented,
  AuditEnded,
  AuditReported,
  AuditRequested,
  AuditorAccredited,
  ConflictSet,
  SchemeSet,
} from "../generated/schema"
import {
  onAccreditationSuspended,
  onAuditAccepted,
  onAuditCompleted,
  onAuditConsented,
  onAuditEnded,
  onAuditReported,
  onAuditRequested,
  onAuditorAccredited,
  onConflictSet,
  onSchemeSet,
} from "./state-oversight"

export function handleAccreditationSuspended(
  event: AccreditationSuspendedEvent,
): void {
  let entity = new AccreditationSuspended(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.auditorOrg = event.params.auditorOrg
  entity.scheme = event.params.scheme
  entity.suspended = event.params.suspended
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onAccreditationSuspended(event.params.auditorOrg, event.params.scheme, event.params.suspended, event.params.reasonHash, event.block.timestamp)
}

export function handleAuditAccepted(event: AuditAcceptedEvent): void {
  let entity = new AuditAccepted(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.engagementId = event.params.engagementId
  entity.leadAuditor = event.params.leadAuditor

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onAuditAccepted(event.params.engagementId, event.params.leadAuditor, event.block.timestamp)
}

export function handleAuditCompleted(event: AuditCompletedEvent): void {
  let entity = new AuditCompleted(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.engagementId = event.params.engagementId
  entity.subjectOrg = event.params.subjectOrg
  entity.passed = event.params.passed
  entity.approved = event.params.approved
  entity.summaryHash = event.params.summaryHash
  entity.certifiedUntil = event.params.certifiedUntil

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onAuditCompleted(event.params.engagementId, event.params.passed, event.params.approved, event.params.summaryHash, event.params.certifiedUntil, event.block.timestamp)
}

export function handleAuditConsented(event: AuditConsentedEvent): void {
  let entity = new AuditConsented(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.engagementId = event.params.engagementId
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onAuditConsented(event.params.engagementId, event.block.timestamp)
}

export function handleAuditEnded(event: AuditEndedEvent): void {
  let entity = new AuditEnded(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.engagementId = event.params.engagementId
  entity.status = event.params.status
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onAuditEnded(event.params.engagementId, event.params.status, event.params.by, event.block.timestamp)
}

export function handleAuditReported(event: AuditReportedEvent): void {
  let entity = new AuditReported(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.engagementId = event.params.engagementId
  entity.passed = event.params.passed
  entity.reportHash = event.params.reportHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onAuditReported(event.params.engagementId, event.params.passed, event.params.reportHash, event.block.timestamp)
}

export function handleAuditRequested(event: AuditRequestedEvent): void {
  let entity = new AuditRequested(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.engagementId = event.params.engagementId
  entity.scheme = event.params.scheme
  entity.subjectOrg = event.params.subjectOrg
  entity.auditorOrg = event.params.auditorOrg
  entity.requestedBy = event.params.requestedBy

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onAuditRequested(event.params.engagementId, event.params.scheme, event.params.subjectOrg, event.params.auditorOrg, event.params.requestedBy, event.block.timestamp)
}

export function handleAuditorAccredited(event: AuditorAccreditedEvent): void {
  let entity = new AuditorAccredited(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.auditorOrg = event.params.auditorOrg
  entity.scheme = event.params.scheme
  entity.expiresAt = event.params.expiresAt
  entity.by = event.params.by
  entity.docHash = event.params.docHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onAuditorAccredited(event.params.auditorOrg, event.params.scheme, event.params.expiresAt, event.params.by, event.params.docHash, event.block.timestamp)
}

export function handleConflictSet(event: ConflictSetEvent): void {
  let entity = new ConflictSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.auditorOrg = event.params.auditorOrg
  entity.subjectOrg = event.params.subjectOrg
  entity.conflicted = event.params.conflicted
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onConflictSet(event.params.auditorOrg, event.params.subjectOrg, event.params.conflicted, event.params.by, event.params.reasonHash, event.block.timestamp)
}

export function handleSchemeSet(event: SchemeSetEvent): void {
  let entity = new SchemeSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.scheme = event.params.scheme
  entity.config_enabled = event.params.config.enabled
  entity.config_reviewRequired = event.params.config.reviewRequired
  entity.config_maxConsecutive = event.params.config.maxConsecutive
  entity.config_accreditorOrg = event.params.config.accreditorOrg
  entity.config_validity = event.params.config.validity
  entity.config_coolingOff = event.params.config.coolingOff

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onSchemeSet(event.params.scheme, event.params.config.enabled, event.params.config.reviewRequired, event.params.config.maxConsecutive, event.params.config.accreditorOrg, event.params.config.validity, event.params.config.coolingOff, event.block.timestamp)
}
