/**
 * State entities fed by WorkforceManager, SiteOperations and PayrollEngine.
 */
import { afterEach, assert, beforeEach, clearStore, describe, test } from "matchstick-as/assembly/index"
import { ethereum } from "@graphprotocol/graph-ts"
import {
  handleAttendanceRecorded,
  handlePaymentAcknowledged,
  handlePaymentRecorded,
  handleRoleAssigned,
  handleSiteSeatAssigned,
  handleWalletChangeProposed,
  handleWorkerRegistered,
  handleWorkerWalletChanged,
} from "../src/workforce-manager"
import {
  createAttendanceRecordedEvent,
  createPaymentAcknowledgedEvent,
  createPaymentRecordedEvent,
  createRoleAssignedEvent,
  createSiteSeatAssignedEvent,
  createWalletChangeProposedEvent,
  createWorkerRegisteredEvent,
  createWorkerWalletChangedEvent,
} from "./workforce-manager-utils"
import {
  handleBudgetUpdated,
  handleEmploymentEnded,
  handleHireDecided,
  handleHireSubmitted,
  handleLotQcRecorded,
  handleLotRegisteredAtSite,
  handleOutputVerified,
  handlePositionDecided,
  handlePositionRequested,
  handleReportInspected,
  handleReportSubmitted,
  handleTunnelStatusChanged,
  handleVacancyOpened,
} from "../src/site-operations"
import {
  createBudgetUpdatedEvent,
  createEmploymentEndedEvent,
  createHireDecidedEvent,
  createHireSubmittedEvent,
  createLotQcRecordedEvent,
  createLotRegisteredAtSiteEvent,
  createOutputVerifiedEvent,
  createPositionDecidedEvent,
  createPositionRequestedEvent,
  createReportInspectedEvent,
  createReportSubmittedEvent,
  createTunnelStatusChangedEvent,
  createVacancyOpenedEvent,
} from "./site-operations-utils"
import {
  handleLeaveDecided,
  handleLeaveRequested,
  handleNoShowAlert,
  handlePayPolicySet,
  handlePeriodSettled,
  handleSalaryOwed,
  handleSalaryPaid,
} from "../src/payroll-engine"
import {
  createLeaveDecidedEvent,
  createLeaveRequestedEvent,
  createNoShowAlertEvent,
  createPayPolicySetEvent,
  createPeriodSettledEvent,
  createSalaryOwedEvent,
  createSalaryPaidEvent,
} from "./payroll-engine-utils"
import { ALICE, BOB, CAROL, DAVE, b32, big, hash, registerLot, registerSite } from "./state-helpers"

const ORG = b32("ORG-MINER")
const WORKER = b32("WORKER-1")
const SITE = 4

function u(n: i32): ethereum.Value {
  return ethereum.Value.fromUnsignedBigInt(big(n))
}

/** Position 1 at SITE: requested for 2 drillers, approved, advert open. */
function openPosition(): void {
  handlePositionRequested(createPositionRequestedEvent(big(1), big(SITE), b32("DRILLER"), big(3), big(2), 0, big(5_000)))
  handlePositionDecided(createPositionDecidedEvent(big(1), big(2), ALICE, hash(1)))
  handleVacancyOpened(createVacancyOpenedEvent(big(1), big(1_000), hash(2)))
}

/** Hire 1 for WORKER in position 1, approved; WorkforceManager registers the worker. */
function hireWorker(): void {
  handleHireSubmitted(createHireSubmittedEvent(big(1), big(1), WORKER, BOB, hash(3)))
  handleHireDecided(createHireDecidedEvent(big(1), true, ALICE, hash(4)))
  handleWorkerRegistered(createWorkerRegisteredEvent(WORKER, ORG, DAVE, big(SITE)))
}

describe("workers", () => {
  beforeEach(() => {
    registerSite(SITE, ORG)
  })
  afterEach(() => {
    clearStore()
  })

  test("registration, attendance, wallet change and role", () => {
    handleWorkerRegistered(createWorkerRegisteredEvent(WORKER, ORG, DAVE, big(SITE)))
    let id = WORKER.toHexString()
    assert.fieldEquals("Worker", id, "site", SITE.toString())
    assert.fieldEquals("Worker", id, "active", "true")

    handleAttendanceRecorded(createAttendanceRecordedEvent(WORKER, big(SITE), big(20_000), BOB))
    handleAttendanceRecorded(createAttendanceRecordedEvent(WORKER, big(SITE), big(20_001), BOB))
    assert.fieldEquals("Worker", id, "daysWorked", "2")
    assert.fieldEquals("Worker", id, "lastAttendanceDay", "20001")

    handleWalletChangeProposed(createWalletChangeProposedEvent(WORKER, CAROL, ALICE))
    assert.fieldEquals("Worker", id, "pendingWallet", CAROL.toHexString())
    handleWorkerWalletChanged(createWorkerWalletChangedEvent(WORKER, CAROL))
    assert.fieldEquals("Worker", id, "wallet", CAROL.toHexString())
    assert.fieldEquals("Worker", id, "pendingWallet", "null")

    handleRoleAssigned(createRoleAssignedEvent(WORKER, b32("SUPERVISOR"), true, ALICE))
    assert.fieldEquals("Worker", id, "staffRoleAllSites", "true")
  })

  test("site seats point at workers", () => {
    handleWorkerRegistered(createWorkerRegisteredEvent(WORKER, ORG, DAVE, big(SITE)))
    handleSiteSeatAssigned(createSiteSeatAssignedEvent(big(SITE), 1, WORKER, b32(""), ALICE)) // HR
    assert.fieldEquals("Site", SITE.toString(), "hr", WORKER.toHexString())
    handleSiteSeatAssigned(createSiteSeatAssignedEvent(big(SITE), 1, b32(""), WORKER, ALICE))
    assert.fieldEquals("Site", SITE.toString(), "hr", "null")
  })

  test("a cash payment waits for acknowledgement", () => {
    handleWorkerRegistered(createWorkerRegisteredEvent(WORKER, ORG, DAVE, big(SITE)))
    handlePaymentRecorded(
      createPaymentRecordedEvent(big(9), ORG, WORKER, 0, 2, b32("RWF"), big(50_000), big(36_000_000), hash(5)),
    )
    assert.fieldEquals("WorkerPayment", "9", "method", "CASH")
    assert.fieldEquals("WorkerPayment", "9", "status", "PENDING_ACK")
    assert.fieldEquals("WorkerPayment", "9", "worker", WORKER.toHexString())
    assert.fieldEquals("WorkerPayment", "9", "currency", "RWF")

    handlePaymentAcknowledged(createPaymentAcknowledgedEvent(big(9), DAVE, hash(6)))
    assert.fieldEquals("WorkerPayment", "9", "status", "ACKNOWLEDGED")
  })
})

describe("site operations", () => {
  beforeEach(() => {
    registerSite(SITE, ORG)
  })
  afterEach(() => {
    clearStore()
  })

  test("a position fills as hires are approved", () => {
    openPosition()
    assert.fieldEquals("Position", "1", "status", "OPEN")
    assert.fieldEquals("Position", "1", "title", "DRILLER")
    assert.fieldEquals("Position", "1", "approvedHeadcount", "2")

    hireWorker()
    assert.fieldEquals("Hire", "1", "status", "ACTIVE")
    assert.fieldEquals("Hire", "1", "worker", WORKER.toHexString())
    assert.fieldEquals("Position", "1", "filled", "1")
    assert.fieldEquals("Position", "1", "pending", "0")
    assert.fieldEquals("Position", "1", "status", "OPEN")

    let second = b32("WORKER-2")
    handleHireSubmitted(createHireSubmittedEvent(big(2), big(1), second, BOB, hash(3)))
    handleHireDecided(createHireDecidedEvent(big(2), true, ALICE, hash(4)))
    assert.fieldEquals("Position", "1", "filled", "2")
    assert.fieldEquals("Position", "1", "status", "FILLED")

    handleEmploymentEnded(createEmploymentEndedEvent(big(1), ALICE, hash(7)))
    assert.fieldEquals("Hire", "1", "status", "ENDED")
  })

  test("a rejected position", () => {
    handlePositionRequested(createPositionRequestedEvent(big(1), big(SITE), b32("COOK"), big(0), big(1), 1, big(90_000)))
    handlePositionDecided(createPositionDecidedEvent(big(1), big(0), ALICE, hash(1)))
    assert.fieldEquals("Position", "1", "status", "REJECTED")
    assert.fieldEquals("Position", "1", "basis", "MONTHLY")
  })

  test("reports, verified output and tunnels", () => {
    handleReportSubmitted(createReportSubmittedEvent(big(1), big(SITE), BOB, 1, big(100), big(200), hash(1)))
    assert.fieldEquals("SiteReport", "1", "kind", "SHIFT")
    assert.fieldEquals("SiteReport", "1", "status", "SUBMITTED")

    handleReportInspected(createReportInspectedEvent(big(1), true, CAROL, WORKER, hash(2)))
    let output = createOutputVerifiedEvent(big(1), big(SITE), b32("CASSITERITE"), big(1_200), big(1_150))
    handleOutputVerified(output)
    handleTunnelStatusChanged(createTunnelStatusChangedEvent(big(SITE), b32("SHAFT-3"), 0, 1, big(1)))

    assert.fieldEquals("SiteReport", "1", "status", "ACCEPTED")
    let outputId = "1-" + output.logIndex.toString()
    assert.fieldEquals("ReportOutput", outputId, "mineralName", "CASSITERITE")
    assert.fieldEquals("ReportOutput", outputId, "verified", "1150")
    let tunnel = SITE.toString() + "-" + b32("SHAFT-3").toHexString()
    assert.fieldEquals("Tunnel", tunnel, "tunnelName", "SHAFT-3")
    assert.fieldEquals("Tunnel", tunnel, "status", "ACTIVE")
  })

  test("budget per currency", () => {
    handleBudgetUpdated(createBudgetUpdatedEvent(big(SITE), b32("RWF"), big(3), big(450_000), big(150_000), big(30_000)))
    let id = SITE.toString() + "-" + b32("RWF").toHexString()
    assert.fieldEquals("SiteBudget", id, "currency", "RWF")
    assert.fieldEquals("SiteBudget", id, "headcount", "3")
    assert.fieldEquals("SiteBudget", id, "monthlyPayroll", "450000")
  })

  test("a lot registered and checked at the site", () => {
    registerLot(1, ALICE, 25_000)
    handleLotRegisteredAtSite(createLotRegisteredAtSiteEvent(big(1), big(SITE), ALICE, BOB, big(3)))
    handleLotQcRecorded(createLotQcRecordedEvent(big(1), big(SITE), CAROL, 2, big(24_900), 6_200, hash(9)))
    assert.fieldEquals("Lot", "1", "registrar", BOB.toHexString())
    assert.fieldEquals("Lot", "1", "seals", "3")
    assert.fieldEquals("Lot", "1", "siteQc", "HELD")
    assert.fieldEquals("Lot", "1", "siteQcGradeBps", "6200")
  })
})

describe("payroll", () => {
  beforeEach(() => {
    registerSite(SITE, ORG)
    openPosition()
    hireWorker()
  })
  afterEach(() => {
    clearStore()
  })

  test("pay policy", () => {
    let policy = new ethereum.Tuple()
    policy.push(ethereum.Value.fromAddress(ALICE))
    policy.push(u(0x1f)) // Monday to Friday
    policy.push(u(2))
    policy.push(u(3))
    policy.push(u(5_000))
    policy.push(u(15_000))
    policy.push(u(20_000))
    policy.push(ethereum.Value.fromAddress(BOB))
    policy.push(ethereum.Value.fromAddress(CAROL))
    handlePayPolicySet(createPayPolicySetEvent(big(SITE), policy))
    assert.fieldEquals("PayPolicy", SITE.toString(), "workdays", "31")
    assert.fieldEquals("PayPolicy", SITE.toString(), "holidayOvertimeBps", "20000")
    assert.fieldEquals("PayPolicy", SITE.toString(), "secondaryToken", CAROL.toHexString())
  })

  test("settled periods add up; owed pay clears when paid", () => {
    let pay = new ethereum.Tuple()
    let values = [20, 1, 0, 1, 0, 2]
    for (let i = 0; i < values.length; i++) pay.push(u(values[i]))
    pay.push(u(110_000)) // gross
    pay.push(u(10_000)) // deductions
    pay.push(u(2_500)) // penalty
    pay.push(u(97_500)) // net
    handlePeriodSettled(createPeriodSettledEvent(big(1), big(0), pay))

    assert.fieldEquals("PayPeriod", "1-0", "unexcused", "2")
    assert.fieldEquals("PayPeriod", "1-0", "net", "97500")
    assert.fieldEquals("Hire", "1", "settledPeriods", "1")
    assert.fieldEquals("Hire", "1", "totalNet", "97500")

    handleSalaryOwed(createSalaryOwedEvent(big(1), big(97_500)))
    assert.fieldEquals("Hire", "1", "owed", "97500")
    handleSalaryPaid(createSalaryPaidEvent(big(1), BOB, big(70), big(12), false))
    assert.fieldEquals("Hire", "1", "owed", "0")
    assert.fieldEquals("Hire", "1", "salaryPayments", "1")

    handleNoShowAlert(createNoShowAlertEvent(big(1), big(2), big(4)))
    assert.fieldEquals("Hire", "1", "unexcusedAbsences", "4")
    assert.fieldEquals("Hire", "1", "noShowAlerts", "1")
  })

  test("leave request decided", () => {
    handleLeaveRequested(createLeaveRequestedEvent(big(5), big(1), 3, [big(20_010), big(20_011)], hash(8)))
    assert.fieldEquals("LeaveRequest", "5", "leaveType", "SICK")
    assert.fieldEquals("LeaveRequest", "5", "days", "[20010, 20011]")
    handleLeaveDecided(createLeaveDecidedEvent(big(5), true, BOB, hash(9)))
    assert.fieldEquals("LeaveRequest", "5", "status", "APPROVED")
  })
})
