/**
 * State entities fed by InspectionRegistry and AuditRegistry.
 */
import { afterEach, assert, beforeEach, clearStore, describe, test } from "matchstick-as/assembly/index"
import { ethereum } from "@graphprotocol/graph-ts"
import {
  handleInspectionAssigned,
  handleInspectionCompleted,
  handleInspectionDeclined,
  handleInspectorDeployed,
  handleInspectorRemoved,
  handleInspectorateSet,
} from "../src/inspection-registry"
import {
  createInspectionAssignedEvent,
  createInspectionCompletedEvent,
  createInspectionDeclinedEvent,
  createInspectorDeployedEvent,
  createInspectorRemovedEvent,
  createInspectorateSetEvent,
} from "./inspection-registry-utils"
import {
  handleAccreditationSuspended,
  handleAuditAccepted,
  handleAuditCompleted,
  handleAuditEnded,
  handleAuditReported,
  handleAuditRequested,
  handleAuditorAccredited,
  handleConflictSet,
  handleSchemeSet,
} from "../src/audit-registry"
import {
  createAccreditationSuspendedEvent,
  createAuditAcceptedEvent,
  createAuditCompletedEvent,
  createAuditEndedEvent,
  createAuditReportedEvent,
  createAuditRequestedEvent,
  createAuditorAccreditedEvent,
  createConflictSetEvent,
  createSchemeSetEvent,
} from "./audit-registry-utils"
import { handleParticipantOnboarded } from "../src/mine-net-registry"
import { createParticipantOnboardedEvent } from "./mine-net-registry-utils"
import { keccakOf } from "../src/state"
import { ALICE, BOB, CAROL, DAVE, b32, big, hash, registerLot } from "./state-helpers"

const RMB = b32("ORG-RMB")
const AUDIT_FIRM = b32("ORG-AUDITOR")
const COMPANY = b32("ORG-MINER")
const ACCREDITOR = b32("ORG-ACCREDITOR")
const SCHEME = b32("OECD-DDG")
const DISTRICT = b32("RUTSIRO")

describe("inspections", () => {
  beforeEach(() => {
    registerLot(1, ALICE, 25_000)
    handleInspectorateSet(createInspectorateSetEvent(RMB, 1, DAVE))
    handleInspectorDeployed(createInspectorDeployedEvent(BOB, RMB, [DISTRICT], DAVE))
    handleInspectorDeployed(createInspectorDeployedEvent(CAROL, RMB, [DISTRICT], DAVE))
  })
  afterEach(() => {
    clearStore()
  })

  test("inspectorate and inspectors", () => {
    assert.fieldEquals("Organization", RMB.toHexString(), "inspectorateKind", "STATE_INSPECTORATE")
    assert.fieldEquals("Inspector", BOB.toHexString(), "inspectorate", RMB.toHexString())
    assert.fieldEquals("Inspector", BOB.toHexString(), "enrolled", "true")
    handleInspectorRemoved(createInspectorRemovedEvent(BOB, DAVE, hash(1)))
    assert.fieldEquals("Inspector", BOB.toHexString(), "enrolled", "false")
  })

  test("assigned then completed", () => {
    handleInspectionAssigned(createInspectionAssignedEvent(big(1), BOB, ALICE, DISTRICT, big(500), big(1)))
    assert.fieldEquals("Inspection", "1-1", "status", "ASSIGNED")
    assert.fieldEquals("Lot", "1", "currentInspection", "1-1")
    assert.fieldEquals("Inspector", BOB.toHexString(), "activeAssignments", "1")

    handleInspectionCompleted(createInspectionCompletedEvent(big(1), BOB, big(1)))
    assert.fieldEquals("Inspection", "1-1", "status", "COMPLETED")
    assert.fieldEquals("Inspector", BOB.toHexString(), "activeAssignments", "0")
    assert.fieldEquals("Inspector", BOB.toHexString(), "completed", "1")
  })

  test("declined, then reassigned", () => {
    handleInspectionAssigned(createInspectionAssignedEvent(big(1), BOB, ALICE, DISTRICT, big(500), big(1)))
    handleInspectionDeclined(createInspectionDeclinedEvent(big(1), BOB, hash(2)))
    handleInspectionAssigned(createInspectionAssignedEvent(big(1), CAROL, ALICE, DISTRICT, big(900), big(2)))

    assert.fieldEquals("Inspection", "1-1", "status", "DECLINED")
    assert.fieldEquals("Inspection", "1-2", "status", "ASSIGNED")
    assert.fieldEquals("Lot", "1", "currentInspection", "1-2")
    assert.fieldEquals("Inspector", BOB.toHexString(), "activeAssignments", "0")
    assert.fieldEquals("Inspector", BOB.toHexString(), "declined", "1")
    assert.fieldEquals("Inspector", CAROL.toHexString(), "activeAssignments", "1")
  })

  test("an overdue round expires when the lot is reassigned", () => {
    handleInspectionAssigned(createInspectionAssignedEvent(big(1), BOB, ALICE, DISTRICT, big(500), big(1)))
    handleInspectionAssigned(createInspectionAssignedEvent(big(1), CAROL, ALICE, DISTRICT, big(900), big(2)))
    assert.fieldEquals("Inspection", "1-1", "status", "EXPIRED")
    assert.fieldEquals("Inspector", BOB.toHexString(), "activeAssignments", "0")
  })
})

function scheme(reviewRequired: boolean): ethereum.Tuple {
  let config = new ethereum.Tuple()
  config.push(ethereum.Value.fromBoolean(true))
  config.push(ethereum.Value.fromBoolean(reviewRequired))
  config.push(ethereum.Value.fromUnsignedBigInt(big(3)))
  config.push(ethereum.Value.fromFixedBytes(ACCREDITOR))
  config.push(ethereum.Value.fromUnsignedBigInt(big(31_536_000)))
  config.push(ethereum.Value.fromUnsignedBigInt(big(63_072_000)))
  return config
}

describe("audits", () => {
  beforeEach(() => {
    handleSchemeSet(createSchemeSetEvent(SCHEME, scheme(true)))
    handleAuditorAccredited(createAuditorAccreditedEvent(AUDIT_FIRM, SCHEME, big(99_999), DAVE, hash(1)))
  })
  afterEach(() => {
    clearStore()
  })

  test("scheme, accreditation and conflicts", () => {
    assert.fieldEquals("AuditScheme", SCHEME.toHexString(), "name", "OECD-DDG")
    assert.fieldEquals("AuditScheme", SCHEME.toHexString(), "maxConsecutive", "3")
    let accreditation = AUDIT_FIRM.concat(SCHEME).toHexString()
    assert.fieldEquals("AuditorAccreditation", accreditation, "expiresAt", "99999")

    handleAccreditationSuspended(createAccreditationSuspendedEvent(AUDIT_FIRM, SCHEME, true, DAVE, hash(2)))
    assert.fieldEquals("AuditorAccreditation", accreditation, "suspended", "true")

    handleConflictSet(createConflictSetEvent(AUDIT_FIRM, COMPANY, true, BOB, hash(3)))
    assert.fieldEquals("AuditConflict", AUDIT_FIRM.concat(COMPANY).toHexString(), "conflicted", "true")
  })

  test("engagement requested by the company itself, reviewed and completed", () => {
    handleParticipantOnboarded(createParticipantOnboardedEvent(ALICE, keccakOf("MINER_ROLE"), COMPANY, hash(4), big(0)))
    handleAuditRequested(createAuditRequestedEvent(big(1), SCHEME, COMPANY, AUDIT_FIRM, ALICE))
    assert.fieldEquals("AuditEngagement", "1", "status", "REQUESTED")
    assert.fieldEquals("AuditEngagement", "1", "subjectConsented", "true")

    handleAuditAccepted(createAuditAcceptedEvent(big(1), BOB))
    assert.fieldEquals("AuditEngagement", "1", "status", "FIELDWORK")

    handleAuditReported(createAuditReportedEvent(big(1), true, hash(5)))
    assert.fieldEquals("AuditEngagement", "1", "status", "IN_REVIEW")

    handleAuditCompleted(createAuditCompletedEvent(big(1), COMPANY, true, true, hash(6), big(40_000_000)))
    assert.fieldEquals("AuditEngagement", "1", "status", "COMPLETED")
    assert.fieldEquals("AuditEngagement", "1", "certifiedUntil", "40000000")
  })

  test("engagement requested by a buyer needs consent and can be declined", () => {
    handleAuditRequested(createAuditRequestedEvent(big(2), SCHEME, COMPANY, AUDIT_FIRM, CAROL))
    assert.fieldEquals("AuditEngagement", "2", "subjectConsented", "false")
    handleAuditEnded(createAuditEndedEvent(big(2), 5, BOB)) // DECLINED
    assert.fieldEquals("AuditEngagement", "2", "status", "DECLINED")
  })
})
