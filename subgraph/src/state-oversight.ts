/**
 * Inspections (InspectionRegistry) and audits (AuditRegistry): current state.
 * Status labels follow InspectionLib and AuditLib enums, in declaration order.
 */
import { BigInt, Bytes } from "@graphprotocol/graph-ts"
import {
  Account,
  AuditConflict,
  AuditEngagement,
  AuditScheme,
  AuditorAccreditation,
  Inspection,
  Inspector,
  Lot,
} from "../generated/schema"
import {
  bytes32ToString,
  getOrCreateAccount,
  getOrCreateOrganization,
  label,
  lotRef,
  toInt,
} from "./state"

const INSPECTORATE_KIND: string[] = ["NONE", "STATE_INSPECTORATE", "TRACEABILITY_OPERATOR"]
const ENGAGEMENT_STATUS: string[] = [
  "NONE",
  "REQUESTED",
  "FIELDWORK",
  "IN_REVIEW",
  "COMPLETED",
  "DECLINED",
  "CANCELLED",
  "LAPSED",
]

// ---------------------------------------------------------------------------
// Inspectorates and inspectors
// ---------------------------------------------------------------------------

export function onInspectorateSet(orgId: Bytes, kind: i32, timestamp: BigInt): void {
  let org = getOrCreateOrganization(orgId, timestamp)
  org.inspectorateKind = kind == 0 ? null : label(INSPECTORATE_KIND, kind)
  org.updatedAt = timestamp
  org.save()
}

function getOrCreateInspector(address: Bytes, timestamp: BigInt): Inspector {
  let i = Inspector.load(address)
  if (i == null) {
    i = new Inspector(address)
    i.account = getOrCreateAccount(address, timestamp).id
    i.coverage = []
    i.enrolled = false
    i.available = false
    i.activeAssignments = 0
    i.completed = 0
    i.declined = 0
    i.deployedAt = timestamp
    i.updatedAt = timestamp
  }
  return i
}

export function onInspectorDeployed(
  inspector: Bytes,
  inspectorateOrg: Bytes,
  coverage: Bytes[],
  timestamp: BigInt,
): void {
  let i = getOrCreateInspector(inspector, timestamp)
  i.inspectorate = getOrCreateOrganization(inspectorateOrg, timestamp).id
  i.coverage = coverage
  i.enrolled = true
  i.available = true
  i.removeReasonHash = null
  i.deployedAt = timestamp
  i.updatedAt = timestamp
  i.save()
}

export function onInspectorRemoved(inspector: Bytes, reasonHash: Bytes, timestamp: BigInt): void {
  let i = Inspector.load(inspector)
  if (i == null) return
  i.enrolled = false
  i.available = false
  i.removeReasonHash = reasonHash
  i.updatedAt = timestamp
  i.save()
}

export function onAvailabilitySet(inspector: Bytes, available: boolean, timestamp: BigInt): void {
  let i = Inspector.load(inspector)
  if (i == null) return
  i.available = available
  i.updatedAt = timestamp
  i.save()
}

function releaseAssignment(inspector: Bytes, timestamp: BigInt): void {
  let i = Inspector.load(inspector)
  if (i == null) return
  if (i.activeAssignments > 0) i.activeAssignments = i.activeAssignments - 1
  i.updatedAt = timestamp
  i.save()
}

// ---------------------------------------------------------------------------
// Inspection rounds
// ---------------------------------------------------------------------------

function inspectionId(tokenId: BigInt, round: BigInt): string {
  return tokenId.toString() + "-" + round.toString()
}

/** The lot's open round, if any. */
function currentInspection(tokenId: BigInt): Inspection | null {
  let lot = Lot.load(lotRef(tokenId))
  if (lot == null) return null
  let id = lot.currentInspection
  if (id === null) return null
  return Inspection.load(id)
}

export function onInspectionAssigned(
  tokenId: BigInt,
  inspector: Bytes,
  requestedBy: Bytes,
  coverage: Bytes,
  dueBy: BigInt,
  round: BigInt,
  timestamp: BigInt,
): void {
  // A new round closes the previous one: still ASSIGNED means it ran out of time.
  let previous = currentInspection(tokenId)
  if (previous != null && previous.status == "ASSIGNED") {
    previous.status = "EXPIRED"
    previous.closedAt = timestamp
    previous.save()
    releaseAssignment(previous.inspector, timestamp)
  }

  let ins = getOrCreateInspector(inspector, timestamp)
  ins.activeAssignments = ins.activeAssignments + 1
  ins.updatedAt = timestamp
  ins.save()

  let a = new Inspection(inspectionId(tokenId, round))
  a.lot = lotRef(tokenId)
  a.inspector = inspector
  a.requestedBy = requestedBy
  a.coverage = coverage
  a.round = toInt(round)
  a.dueBy = dueBy
  a.status = "ASSIGNED"
  a.assignedAt = timestamp
  a.save()

  let lot = Lot.load(lotRef(tokenId))
  if (lot == null) return
  lot.currentInspection = a.id
  lot.updatedAt = timestamp
  lot.save()
}

export function onInspectionCompleted(
  tokenId: BigInt,
  inspector: Bytes,
  round: BigInt,
  timestamp: BigInt,
): void {
  let a = Inspection.load(inspectionId(tokenId, round))
  if (a == null) return
  a.status = "COMPLETED"
  a.closedAt = timestamp
  a.save()

  let i = Inspector.load(inspector)
  if (i == null) return
  if (i.activeAssignments > 0) i.activeAssignments = i.activeAssignments - 1
  i.completed = i.completed + 1
  i.updatedAt = timestamp
  i.save()
}

export function onInspectionDeclined(
  tokenId: BigInt,
  inspector: Bytes,
  reasonHash: Bytes,
  timestamp: BigInt,
): void {
  let a = currentInspection(tokenId)
  if (a == null || !a.inspector.equals(inspector)) return
  a.status = "DECLINED"
  a.declineReasonHash = reasonHash
  a.closedAt = timestamp
  a.save()

  let i = Inspector.load(inspector)
  if (i == null) return
  if (i.activeAssignments > 0) i.activeAssignments = i.activeAssignments - 1
  i.declined = i.declined + 1
  i.updatedAt = timestamp
  i.save()
}

// ---------------------------------------------------------------------------
// Audit schemes, accreditations and conflicts
// ---------------------------------------------------------------------------

export function onSchemeSet(
  scheme: Bytes,
  enabled: boolean,
  reviewRequired: boolean,
  maxConsecutive: i32,
  accreditorOrg: Bytes,
  validity: BigInt,
  coolingOff: BigInt,
  timestamp: BigInt,
): void {
  let s = AuditScheme.load(scheme)
  if (s == null) {
    s = new AuditScheme(scheme)
    s.name = bytes32ToString(scheme)
  }
  s.enabled = enabled
  s.reviewRequired = reviewRequired
  s.maxConsecutive = maxConsecutive
  s.accreditor = getOrCreateOrganization(accreditorOrg, timestamp).id
  s.validity = validity
  s.coolingOff = coolingOff
  s.updatedAt = timestamp
  s.save()
}

export function onAuditorAccredited(
  auditorOrg: Bytes,
  scheme: Bytes,
  expiresAt: BigInt,
  by: Bytes,
  docHash: Bytes,
  timestamp: BigInt,
): void {
  let id = auditorOrg.concat(scheme)
  let a = AuditorAccreditation.load(id)
  if (a == null) {
    a = new AuditorAccreditation(id)
    a.auditor = getOrCreateOrganization(auditorOrg, timestamp).id
    a.scheme = scheme
  }
  a.expiresAt = expiresAt
  a.suspended = false
  a.accreditedBy = by
  a.docHash = docHash
  a.updatedAt = timestamp
  a.save()
}

export function onAccreditationSuspended(
  auditorOrg: Bytes,
  scheme: Bytes,
  suspended: boolean,
  reasonHash: Bytes,
  timestamp: BigInt,
): void {
  let a = AuditorAccreditation.load(auditorOrg.concat(scheme))
  if (a == null) return
  a.suspended = suspended
  a.lastReasonHash = reasonHash
  a.updatedAt = timestamp
  a.save()
}

export function onConflictSet(
  auditorOrg: Bytes,
  subjectOrg: Bytes,
  conflicted: boolean,
  by: Bytes,
  reasonHash: Bytes,
  timestamp: BigInt,
): void {
  let id = auditorOrg.concat(subjectOrg)
  let c = AuditConflict.load(id)
  if (c == null) {
    c = new AuditConflict(id)
    c.auditor = getOrCreateOrganization(auditorOrg, timestamp).id
    c.subject = getOrCreateOrganization(subjectOrg, timestamp).id
  }
  c.conflicted = conflicted
  c.declaredBy = by
  c.reasonHash = reasonHash
  c.updatedAt = timestamp
  c.save()
}

// ---------------------------------------------------------------------------
// Engagements
// ---------------------------------------------------------------------------

export function onAuditRequested(
  engagementId: BigInt,
  scheme: Bytes,
  subjectOrg: Bytes,
  auditorOrg: Bytes,
  requestedBy: Bytes,
  timestamp: BigInt,
): void {
  let e = new AuditEngagement(engagementId.toString())
  e.scheme = scheme
  e.subject = getOrCreateOrganization(subjectOrg, timestamp).id
  e.auditor = getOrCreateOrganization(auditorOrg, timestamp).id
  e.requestedBy = requestedBy
  e.status = "REQUESTED"
  // Consent is implicit when the audited company asks for the audit itself.
  e.subjectConsented = false
  let requester = Account.load(requestedBy)
  if (requester != null) {
    let requesterOrg = requester.organization
    if (requesterOrg !== null) e.subjectConsented = requesterOrg.equals(subjectOrg)
  }
  e.requestedAt = timestamp
  e.updatedAt = timestamp
  e.save()
}

function engagement(engagementId: BigInt): AuditEngagement | null {
  return AuditEngagement.load(engagementId.toString())
}

export function onAuditConsented(engagementId: BigInt, timestamp: BigInt): void {
  let e = engagement(engagementId)
  if (e == null) return
  e.subjectConsented = true
  e.updatedAt = timestamp
  e.save()
}

export function onAuditAccepted(engagementId: BigInt, leadAuditor: Bytes, timestamp: BigInt): void {
  let e = engagement(engagementId)
  if (e == null) return
  e.status = "FIELDWORK"
  e.leadAuditor = leadAuditor
  e.updatedAt = timestamp
  e.save()
}

export function onAuditEnded(engagementId: BigInt, status: i32, by: Bytes, timestamp: BigInt): void {
  let e = engagement(engagementId)
  if (e == null) return
  e.status = label(ENGAGEMENT_STATUS, status)
  e.endedBy = by
  e.updatedAt = timestamp
  e.save()
}

/** Without a required review, AuditCompleted follows in the same transaction. */
export function onAuditReported(
  engagementId: BigInt,
  passed: boolean,
  reportHash: Bytes,
  timestamp: BigInt,
): void {
  let e = engagement(engagementId)
  if (e == null) return
  e.status = "IN_REVIEW"
  e.passed = passed
  e.reportHash = reportHash
  e.updatedAt = timestamp
  e.save()
}

export function onAuditCompleted(
  engagementId: BigInt,
  passed: boolean,
  approved: boolean,
  summaryHash: Bytes,
  certifiedUntil: BigInt,
  timestamp: BigInt,
): void {
  let e = engagement(engagementId)
  if (e == null) return
  e.status = "COMPLETED"
  e.passed = passed
  e.approved = approved
  e.summaryHash = summaryHash
  e.certifiedUntil = certifiedUntil
  e.completedAt = timestamp
  e.updatedAt = timestamp
  e.save()
}
