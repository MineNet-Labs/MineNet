import { newMockEvent } from "matchstick-as"
import { ethereum, Bytes, Address, BigInt } from "@graphprotocol/graph-ts"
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
  SchemeSet
} from "../generated/AuditRegistry/AuditRegistry"

export function createAccreditationSuspendedEvent(
  auditorOrg: Bytes,
  scheme: Bytes,
  suspended: boolean,
  by: Address,
  reasonHash: Bytes
): AccreditationSuspended {
  let accreditationSuspendedEvent =
    changetype<AccreditationSuspended>(newMockEvent())

  accreditationSuspendedEvent.parameters = new Array()

  accreditationSuspendedEvent.parameters.push(
    new ethereum.EventParam(
      "auditorOrg",
      ethereum.Value.fromFixedBytes(auditorOrg)
    )
  )
  accreditationSuspendedEvent.parameters.push(
    new ethereum.EventParam("scheme", ethereum.Value.fromFixedBytes(scheme))
  )
  accreditationSuspendedEvent.parameters.push(
    new ethereum.EventParam("suspended", ethereum.Value.fromBoolean(suspended))
  )
  accreditationSuspendedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  accreditationSuspendedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return accreditationSuspendedEvent
}

export function createAuditAcceptedEvent(
  engagementId: BigInt,
  leadAuditor: Address
): AuditAccepted {
  let auditAcceptedEvent = changetype<AuditAccepted>(newMockEvent())

  auditAcceptedEvent.parameters = new Array()

  auditAcceptedEvent.parameters.push(
    new ethereum.EventParam(
      "engagementId",
      ethereum.Value.fromUnsignedBigInt(engagementId)
    )
  )
  auditAcceptedEvent.parameters.push(
    new ethereum.EventParam(
      "leadAuditor",
      ethereum.Value.fromAddress(leadAuditor)
    )
  )

  return auditAcceptedEvent
}

export function createAuditCompletedEvent(
  engagementId: BigInt,
  subjectOrg: Bytes,
  passed: boolean,
  approved: boolean,
  summaryHash: Bytes,
  certifiedUntil: BigInt
): AuditCompleted {
  let auditCompletedEvent = changetype<AuditCompleted>(newMockEvent())

  auditCompletedEvent.parameters = new Array()

  auditCompletedEvent.parameters.push(
    new ethereum.EventParam(
      "engagementId",
      ethereum.Value.fromUnsignedBigInt(engagementId)
    )
  )
  auditCompletedEvent.parameters.push(
    new ethereum.EventParam(
      "subjectOrg",
      ethereum.Value.fromFixedBytes(subjectOrg)
    )
  )
  auditCompletedEvent.parameters.push(
    new ethereum.EventParam("passed", ethereum.Value.fromBoolean(passed))
  )
  auditCompletedEvent.parameters.push(
    new ethereum.EventParam("approved", ethereum.Value.fromBoolean(approved))
  )
  auditCompletedEvent.parameters.push(
    new ethereum.EventParam(
      "summaryHash",
      ethereum.Value.fromFixedBytes(summaryHash)
    )
  )
  auditCompletedEvent.parameters.push(
    new ethereum.EventParam(
      "certifiedUntil",
      ethereum.Value.fromUnsignedBigInt(certifiedUntil)
    )
  )

  return auditCompletedEvent
}

export function createAuditConsentedEvent(
  engagementId: BigInt,
  by: Address
): AuditConsented {
  let auditConsentedEvent = changetype<AuditConsented>(newMockEvent())

  auditConsentedEvent.parameters = new Array()

  auditConsentedEvent.parameters.push(
    new ethereum.EventParam(
      "engagementId",
      ethereum.Value.fromUnsignedBigInt(engagementId)
    )
  )
  auditConsentedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return auditConsentedEvent
}

export function createAuditEndedEvent(
  engagementId: BigInt,
  status: i32,
  by: Address
): AuditEnded {
  let auditEndedEvent = changetype<AuditEnded>(newMockEvent())

  auditEndedEvent.parameters = new Array()

  auditEndedEvent.parameters.push(
    new ethereum.EventParam(
      "engagementId",
      ethereum.Value.fromUnsignedBigInt(engagementId)
    )
  )
  auditEndedEvent.parameters.push(
    new ethereum.EventParam(
      "status",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(status))
    )
  )
  auditEndedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return auditEndedEvent
}

export function createAuditReportedEvent(
  engagementId: BigInt,
  passed: boolean,
  reportHash: Bytes
): AuditReported {
  let auditReportedEvent = changetype<AuditReported>(newMockEvent())

  auditReportedEvent.parameters = new Array()

  auditReportedEvent.parameters.push(
    new ethereum.EventParam(
      "engagementId",
      ethereum.Value.fromUnsignedBigInt(engagementId)
    )
  )
  auditReportedEvent.parameters.push(
    new ethereum.EventParam("passed", ethereum.Value.fromBoolean(passed))
  )
  auditReportedEvent.parameters.push(
    new ethereum.EventParam(
      "reportHash",
      ethereum.Value.fromFixedBytes(reportHash)
    )
  )

  return auditReportedEvent
}

export function createAuditRequestedEvent(
  engagementId: BigInt,
  scheme: Bytes,
  subjectOrg: Bytes,
  auditorOrg: Bytes,
  requestedBy: Address
): AuditRequested {
  let auditRequestedEvent = changetype<AuditRequested>(newMockEvent())

  auditRequestedEvent.parameters = new Array()

  auditRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "engagementId",
      ethereum.Value.fromUnsignedBigInt(engagementId)
    )
  )
  auditRequestedEvent.parameters.push(
    new ethereum.EventParam("scheme", ethereum.Value.fromFixedBytes(scheme))
  )
  auditRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "subjectOrg",
      ethereum.Value.fromFixedBytes(subjectOrg)
    )
  )
  auditRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "auditorOrg",
      ethereum.Value.fromFixedBytes(auditorOrg)
    )
  )
  auditRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "requestedBy",
      ethereum.Value.fromAddress(requestedBy)
    )
  )

  return auditRequestedEvent
}

export function createAuditorAccreditedEvent(
  auditorOrg: Bytes,
  scheme: Bytes,
  expiresAt: BigInt,
  by: Address,
  docHash: Bytes
): AuditorAccredited {
  let auditorAccreditedEvent = changetype<AuditorAccredited>(newMockEvent())

  auditorAccreditedEvent.parameters = new Array()

  auditorAccreditedEvent.parameters.push(
    new ethereum.EventParam(
      "auditorOrg",
      ethereum.Value.fromFixedBytes(auditorOrg)
    )
  )
  auditorAccreditedEvent.parameters.push(
    new ethereum.EventParam("scheme", ethereum.Value.fromFixedBytes(scheme))
  )
  auditorAccreditedEvent.parameters.push(
    new ethereum.EventParam(
      "expiresAt",
      ethereum.Value.fromUnsignedBigInt(expiresAt)
    )
  )
  auditorAccreditedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  auditorAccreditedEvent.parameters.push(
    new ethereum.EventParam("docHash", ethereum.Value.fromFixedBytes(docHash))
  )

  return auditorAccreditedEvent
}

export function createConflictSetEvent(
  auditorOrg: Bytes,
  subjectOrg: Bytes,
  conflicted: boolean,
  by: Address,
  reasonHash: Bytes
): ConflictSet {
  let conflictSetEvent = changetype<ConflictSet>(newMockEvent())

  conflictSetEvent.parameters = new Array()

  conflictSetEvent.parameters.push(
    new ethereum.EventParam(
      "auditorOrg",
      ethereum.Value.fromFixedBytes(auditorOrg)
    )
  )
  conflictSetEvent.parameters.push(
    new ethereum.EventParam(
      "subjectOrg",
      ethereum.Value.fromFixedBytes(subjectOrg)
    )
  )
  conflictSetEvent.parameters.push(
    new ethereum.EventParam(
      "conflicted",
      ethereum.Value.fromBoolean(conflicted)
    )
  )
  conflictSetEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  conflictSetEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return conflictSetEvent
}

export function createSchemeSetEvent(
  scheme: Bytes,
  config: ethereum.Tuple
): SchemeSet {
  let schemeSetEvent = changetype<SchemeSet>(newMockEvent())

  schemeSetEvent.parameters = new Array()

  schemeSetEvent.parameters.push(
    new ethereum.EventParam("scheme", ethereum.Value.fromFixedBytes(scheme))
  )
  schemeSetEvent.parameters.push(
    new ethereum.EventParam("config", ethereum.Value.fromTuple(config))
  )

  return schemeSetEvent
}
