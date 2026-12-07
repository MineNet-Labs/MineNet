/**
 * Workforce, site operations and payroll: current state.
 *
 * WorkforceManager  -> Worker, StaffRoleDefinition, WorkerPayment, Site seats
 * SiteOperations    -> SiteReport, ReportOutput, Tunnel, Position, Hire,
 *                      SiteBudget, and the lot's site registration / QC
 * PayrollEngine     -> PayPolicy, Holiday, LeaveRequest, PayPeriod, Hire pay
 *
 * Status labels follow WorkforceLib, SiteOpsLib and PayrollLib enums, in
 * declaration order.
 */
import { BigInt, Bytes } from "@graphprotocol/graph-ts"
import {
  Hire,
  Holiday,
  LeaveRequest,
  Lot,
  PayPeriod,
  PayPolicy,
  Position,
  ReportOutput,
  Site,
  SiteBudget,
  SiteReport,
  StaffRoleDefinition,
  Tunnel,
  Worker,
  WorkerPayment,
} from "../generated/schema"
import {
  bytes32ToString,
  getOrCreateOrganization,
  label,
  lotRef,
  mineralName,
  toInt,
} from "./state"

const PAYMENT_CATEGORY: string[] = ["SALARY", "SUPPLIER", "CONTRACTOR", "OTHER"]
const PAYMENT_METHOD: string[] = [
  "MOBILE_MONEY",
  "BANK_TRANSFER",
  "CASH",
  "STABLECOIN",
  "OTHER",
]
const METHOD_CASH = 2
const REPORT_KIND: string[] = ["PERIOD", "SHIFT"]
const TUNNEL_STATUS: string[] = ["NONE", "ACTIVE", "INACTIVE", "CLOSED"]
const PAY_BASIS: string[] = ["DAILY", "MONTHLY"]
const QC_RESULT: string[] = ["NONE", "CLEARED", "HELD"]
const LEAVE_TYPE: string[] = ["NONE", "EXCUSED", "ANNUAL", "SICK", "MATERNITY"]
/** StaffLib.SiteSeat */
const SEAT_MANAGER = 0
const SEAT_HR = 1
const SEAT_INSPECTOR = 2

const ZERO32 = Bytes.fromHexString("0x" + "00".repeat(32))

function siteRef(siteId: BigInt): string {
  return siteId.toString()
}

/** A mineral code: a known keccak name, else the bytes32 text (e.g. "CASSITERITE"). */
function mineralCode(value: Bytes): string {
  let name = mineralName(value)
  return name.startsWith("0x") ? bytes32ToString(value) : name
}

// ---------------------------------------------------------------------------
// Workers (WorkforceManager)
// ---------------------------------------------------------------------------

export function onWorkerRegistered(
  workerId: Bytes,
  orgId: Bytes,
  wallet: Bytes,
  siteId: BigInt,
  timestamp: BigInt,
): void {
  let w = new Worker(workerId)
  w.organization = getOrCreateOrganization(orgId, timestamp).id
  w.wallet = wallet
  if (!siteId.isZero()) w.site = siteRef(siteId)
  w.active = true
  w.staffRoleAllSites = false
  w.daysWorked = 0
  w.registeredAt = timestamp
  w.updatedAt = timestamp
  w.save()
}

export function onWorkerWalletChanged(workerId: Bytes, wallet: Bytes, timestamp: BigInt): void {
  let w = Worker.load(workerId)
  if (w == null) return
  w.wallet = wallet
  w.pendingWallet = null
  w.updatedAt = timestamp
  w.save()
}

export function onWalletChangeProposed(workerId: Bytes, wallet: Bytes, timestamp: BigInt): void {
  let w = Worker.load(workerId)
  if (w == null) return
  w.pendingWallet = wallet
  w.updatedAt = timestamp
  w.save()
}

export function onWorkerAssigned(workerId: Bytes, toSite: BigInt, timestamp: BigInt): void {
  let w = Worker.load(workerId)
  if (w == null) return
  w.site = toSite.isZero() ? null : siteRef(toSite)
  w.updatedAt = timestamp
  w.save()
}

export function onWorkerStatusChanged(workerId: Bytes, active: boolean, timestamp: BigInt): void {
  let w = Worker.load(workerId)
  if (w == null) return
  w.active = active
  w.updatedAt = timestamp
  w.save()
}

export function onAttendanceRecorded(workerId: Bytes, day: BigInt, timestamp: BigInt): void {
  let w = Worker.load(workerId)
  if (w == null) return
  // One AttendanceRecorded per worker and day: the contract rejects duplicates.
  w.daysWorked = w.daysWorked + 1
  let last = w.lastAttendanceDay
  if (last === null || day.gt(last)) w.lastAttendanceDay = day
  w.updatedAt = timestamp
  w.save()
}

export function onRoleDefined(
  orgId: Bytes,
  roleId: Bytes,
  permissions: BigInt,
  timestamp: BigInt,
): void {
  let id = orgId.concat(roleId)
  let r = StaffRoleDefinition.load(id)
  if (r == null) {
    r = new StaffRoleDefinition(id)
    r.organization = getOrCreateOrganization(orgId, timestamp).id
    r.roleId = roleId
  }
  r.permissions = permissions
  r.updatedAt = timestamp
  r.save()
}

export function onRoleAssigned(
  workerId: Bytes,
  roleId: Bytes,
  allSites: boolean,
  timestamp: BigInt,
): void {
  let w = Worker.load(workerId)
  if (w == null) return
  if (roleId.equals(ZERO32)) {
    w.staffRole = null
    w.staffRoleAllSites = false
  } else {
    w.staffRole = roleId
    w.staffRoleAllSites = allSites
  }
  w.updatedAt = timestamp
  w.save()
}

export function onSiteSeatAssigned(
  siteId: BigInt,
  seat: i32,
  workerId: Bytes,
  timestamp: BigInt,
): void {
  let s = Site.load(siteRef(siteId))
  if (s == null) return
  let holder: Bytes | null = workerId.equals(ZERO32) ? null : workerId
  if (seat == SEAT_MANAGER) s.manager = holder
  else if (seat == SEAT_HR) s.hr = holder
  else if (seat == SEAT_INSPECTOR) s.inspector = holder
  s.updatedAt = timestamp
  s.save()
}

// ---------------------------------------------------------------------------
// Payments (WorkforceManager)
// ---------------------------------------------------------------------------

export function onPaymentRecorded(
  paymentId: BigInt,
  orgId: Bytes,
  payeeId: Bytes,
  category: i32,
  method: i32,
  currency: Bytes,
  amount: BigInt,
  usdValue: BigInt,
  paymentRef: Bytes,
  timestamp: BigInt,
): void {
  let p = new WorkerPayment(paymentId.toString())
  p.organization = getOrCreateOrganization(orgId, timestamp).id
  p.payeeId = payeeId
  if (Worker.load(payeeId) != null) p.worker = payeeId
  p.category = label(PAYMENT_CATEGORY, category)
  p.method = label(PAYMENT_METHOD, method)
  p.status = method == METHOD_CASH ? "PENDING_ACK" : "CONFIRMED"
  p.cashRisk = false
  p.currency = bytes32ToString(currency)
  p.amount = amount
  p.usdValue = usdValue
  p.paymentRef = paymentRef
  p.recordedAt = timestamp
  p.updatedAt = timestamp
  p.save()
}

export function onCashRiskFlagged(paymentId: BigInt, timestamp: BigInt): void {
  let p = WorkerPayment.load(paymentId.toString())
  if (p == null) return
  p.cashRisk = true
  p.updatedAt = timestamp
  p.save()
}

export function onPaymentAcknowledged(
  paymentId: BigInt,
  by: Bytes,
  receiptHash: Bytes,
  timestamp: BigInt,
): void {
  let p = WorkerPayment.load(paymentId.toString())
  if (p == null) return
  p.status = "ACKNOWLEDGED"
  p.acknowledgedBy = by
  p.receiptHash = receiptHash
  p.updatedAt = timestamp
  p.save()
}

export function onPaymentDisputed(
  paymentId: BigInt,
  by: Bytes,
  reasonHash: Bytes,
  timestamp: BigInt,
): void {
  let p = WorkerPayment.load(paymentId.toString())
  if (p == null) return
  p.status = "DISPUTED"
  p.disputedBy = by
  p.disputeReasonHash = reasonHash
  p.updatedAt = timestamp
  p.save()
}

// ---------------------------------------------------------------------------
// Reports and tunnels (SiteOperations)
// ---------------------------------------------------------------------------

export function onReportSubmitted(
  reportId: BigInt,
  siteId: BigInt,
  by: Bytes,
  kind: i32,
  periodStart: BigInt,
  periodEnd: BigInt,
  reportHash: Bytes,
  timestamp: BigInt,
): void {
  let r = new SiteReport(reportId.toString())
  r.site = siteRef(siteId)
  r.submittedBy = by
  r.kind = label(REPORT_KIND, kind)
  r.periodStart = periodStart
  r.periodEnd = periodEnd
  r.reportHash = reportHash
  r.status = "SUBMITTED"
  r.submittedAt = timestamp
  r.save()
}

export function onReportInspected(
  reportId: BigInt,
  truthful: boolean,
  inspector: Bytes,
  inspectorId: Bytes,
  findingsHash: Bytes,
  timestamp: BigInt,
): void {
  let r = SiteReport.load(reportId.toString())
  if (r == null) return
  r.status = truthful ? "ACCEPTED" : "REJECTED"
  r.inspectedBy = inspector
  r.inspectorId = inspectorId
  r.findingsHash = findingsHash
  r.inspectedAt = timestamp
  r.save()
}

export function onOutputVerified(
  reportId: BigInt,
  siteId: BigInt,
  mineralType: Bytes,
  estimated: BigInt,
  verified: BigInt,
  logIndex: BigInt,
  timestamp: BigInt,
): void {
  // A report may list a mineral twice, so key on the log, not the mineral.
  let o = new ReportOutput(reportId.toString() + "-" + logIndex.toString())
  o.report = reportId.toString()
  o.site = siteRef(siteId)
  o.mineralType = mineralType
  o.mineralName = mineralCode(mineralType)
  o.estimated = estimated
  o.verified = verified
  o.timestamp = timestamp
  o.save()
}

export function onTunnelStatusChanged(
  siteId: BigInt,
  tunnelId: Bytes,
  to: i32,
  reportId: BigInt,
  timestamp: BigInt,
): void {
  let id = siteId.toString() + "-" + tunnelId.toHexString()
  let t = Tunnel.load(id)
  if (t == null) {
    t = new Tunnel(id)
    t.site = siteRef(siteId)
    t.tunnelId = tunnelId
    t.tunnelName = bytes32ToString(tunnelId)
  }
  t.status = label(TUNNEL_STATUS, to)
  t.lastReport = reportId.toString()
  t.updatedAt = timestamp
  t.save()
}

// ---------------------------------------------------------------------------
// Positions, hires and budgets (SiteOperations)
// ---------------------------------------------------------------------------

export function onPositionRequested(
  positionId: BigInt,
  siteId: BigInt,
  title: Bytes,
  available: BigInt,
  headcount: BigInt,
  basis: i32,
  rate: BigInt,
  by: Bytes,
  timestamp: BigInt,
): void {
  let p = new Position(positionId.toString())
  p.site = siteRef(siteId)
  p.title = bytes32ToString(title)
  p.available = toInt(available)
  p.requestedHeadcount = toInt(headcount)
  p.basis = label(PAY_BASIS, basis)
  p.rate = rate
  p.status = "REQUESTED"
  p.filled = 0
  p.pending = 0
  p.requestedBy = by
  p.createdAt = timestamp
  p.updatedAt = timestamp
  p.save()
}

export function onPositionDecided(
  positionId: BigInt,
  approvedHeadcount: BigInt,
  by: Bytes,
  noteHash: Bytes,
  timestamp: BigInt,
): void {
  let p = Position.load(positionId.toString())
  if (p == null) return
  p.approvedHeadcount = toInt(approvedHeadcount)
  p.status = approvedHeadcount.isZero() ? "REJECTED" : "APPROVED"
  p.decidedBy = by
  p.decisionNoteHash = noteHash
  p.updatedAt = timestamp
  p.save()
}

export function onVacancyOpened(
  positionId: BigInt,
  closesAt: BigInt,
  advertHash: Bytes,
  timestamp: BigInt,
): void {
  let p = Position.load(positionId.toString())
  if (p == null) return
  p.status = "OPEN"
  p.advertClosesAt = closesAt
  p.advertHash = advertHash
  p.updatedAt = timestamp
  p.save()
}

export function onPositionClosed(positionId: BigInt, reasonHash: Bytes, timestamp: BigInt): void {
  let p = Position.load(positionId.toString())
  if (p == null) return
  p.status = "CLOSED"
  p.closeReasonHash = reasonHash
  p.updatedAt = timestamp
  p.save()
}

export function onHireSubmitted(
  hireId: BigInt,
  positionId: BigInt,
  workerId: Bytes,
  by: Bytes,
  contractHash: Bytes,
  timestamp: BigInt,
): void {
  let p = Position.load(positionId.toString())
  if (p == null) return
  p.pending = p.pending + 1
  p.updatedAt = timestamp
  p.save()

  let h = new Hire(hireId.toString())
  h.position = p.id
  h.site = p.site
  h.worker = workerId
  h.workerId = workerId
  h.status = "PENDING"
  h.submittedBy = by
  h.contractHash = contractHash
  h.terminationRequested = false
  h.roster = 0
  h.settledPeriods = 0
  h.unexcusedAbsences = 0
  h.noShowAlerts = 0
  h.totalGross = BigInt.zero()
  h.totalNet = BigInt.zero()
  h.owed = BigInt.zero()
  h.salaryPayments = 0
  h.submittedAt = timestamp
  h.updatedAt = timestamp
  h.save()
}

export function onHireDecided(
  hireId: BigInt,
  approved: boolean,
  by: Bytes,
  noteHash: Bytes,
  timestamp: BigInt,
): void {
  let h = Hire.load(hireId.toString())
  if (h == null) return
  h.status = approved ? "ACTIVE" : "REJECTED"
  h.decidedBy = by
  h.decisionNoteHash = noteHash
  if (approved) h.startedAt = timestamp
  h.updatedAt = timestamp
  h.save()

  let p = Position.load(h.position)
  if (p == null) return
  p.pending = p.pending - 1
  if (approved) {
    p.filled = p.filled + 1
    // Nullable Int getters return 0 when unset: 0 means no headcount approved yet.
    let approvedHeadcount = p.approvedHeadcount
    if (approvedHeadcount > 0 && p.filled == approvedHeadcount) p.status = "FILLED"
  }
  p.updatedAt = timestamp
  p.save()
}

export function onTerminationRequested(hireId: BigInt, reasonHash: Bytes, timestamp: BigInt): void {
  let h = Hire.load(hireId.toString())
  if (h == null) return
  h.terminationRequested = true
  h.terminationReasonHash = reasonHash
  h.updatedAt = timestamp
  h.save()
}

export function onEmploymentEnded(hireId: BigInt, reasonHash: Bytes, timestamp: BigInt): void {
  let h = Hire.load(hireId.toString())
  if (h == null) return
  h.status = "ENDED"
  h.terminationReasonHash = reasonHash
  h.endedAt = timestamp
  h.updatedAt = timestamp
  h.save()
}

export function onBudgetUpdated(
  siteId: BigInt,
  currency: Bytes,
  headcount: BigInt,
  monthlyPayroll: BigInt,
  plannedMonthlyPayroll: BigInt,
  onboardingCosts: BigInt,
  timestamp: BigInt,
): void {
  let id = siteId.toString() + "-" + currency.toHexString()
  let b = SiteBudget.load(id)
  if (b == null) {
    b = new SiteBudget(id)
    b.site = siteRef(siteId)
    b.currency = bytes32ToString(currency)
  }
  b.headcount = toInt(headcount)
  b.monthlyPayroll = monthlyPayroll
  b.plannedMonthlyPayroll = plannedMonthlyPayroll
  b.onboardingCosts = onboardingCosts
  b.updatedAt = timestamp
  b.save()
}

// ---------------------------------------------------------------------------
// Lots registered and checked at the site (SiteOperations)
// ---------------------------------------------------------------------------

export function onLotRegisteredAtSite(
  tokenId: BigInt,
  registrar: Bytes,
  seals: BigInt,
  timestamp: BigInt,
): void {
  // LotPassport's LotRegistered runs first (same tx, earlier log), so the lot exists.
  let lot = Lot.load(lotRef(tokenId))
  if (lot == null) return
  lot.registrar = registrar
  lot.seals = seals
  lot.updatedAt = timestamp
  lot.save()
}

export function onLotQcRecorded(
  tokenId: BigInt,
  inspector: Bytes,
  result: i32,
  scaleQty: BigInt,
  gradeBps: i32,
  reportHash: Bytes,
  timestamp: BigInt,
): void {
  let lot = Lot.load(lotRef(tokenId))
  if (lot == null) return
  lot.siteQc = label(QC_RESULT, result)
  lot.siteQcScaleQty = scaleQty
  lot.siteQcGradeBps = gradeBps
  lot.siteQcBy = inspector
  lot.siteQcReportHash = reportHash
  lot.updatedAt = timestamp
  lot.save()
}

// ---------------------------------------------------------------------------
// Payroll (PayrollEngine)
// ---------------------------------------------------------------------------

export function onPayPolicySet(
  siteId: BigInt,
  payer: Bytes,
  workdays: i32,
  graceDays: i32,
  noShowAlert: i32,
  absencePenaltyBps: i32,
  restDayOvertimeBps: i32,
  holidayOvertimeBps: i32,
  primary: Bytes,
  secondary: Bytes,
  timestamp: BigInt,
): void {
  let id = siteRef(siteId)
  let p = PayPolicy.load(id)
  if (p == null) {
    p = new PayPolicy(id)
    p.site = id
  }
  p.payer = payer
  p.workdays = workdays
  p.graceDays = graceDays
  p.noShowAlert = noShowAlert
  p.absencePenaltyBps = absencePenaltyBps
  p.restDayOvertimeBps = restDayOvertimeBps
  p.holidayOvertimeBps = holidayOvertimeBps
  p.primaryToken = primary
  p.secondaryToken = secondary
  p.updatedAt = timestamp
  p.save()
}

export function onHolidaySet(orgId: Bytes, day: BigInt, holiday: boolean, timestamp: BigInt): void {
  let id = orgId.toHexString() + "-" + day.toString()
  let h = Holiday.load(id)
  if (h == null) {
    h = new Holiday(id)
    h.organization = getOrCreateOrganization(orgId, timestamp).id
    h.day = day
  }
  h.holiday = holiday
  h.updatedAt = timestamp
  h.save()
}

export function onRosterSet(hireId: BigInt, workdays: i32, timestamp: BigInt): void {
  let h = Hire.load(hireId.toString())
  if (h == null) return
  h.roster = workdays
  h.updatedAt = timestamp
  h.save()
}

export function onLeaveRequested(
  requestId: BigInt,
  hireId: BigInt,
  leaveType: i32,
  days: BigInt[],
  reasonHash: Bytes,
  timestamp: BigInt,
): void {
  let r = new LeaveRequest(requestId.toString())
  r.hire = hireId.toString()
  r.leaveType = label(LEAVE_TYPE, leaveType)
  r.days = days
  r.reasonHash = reasonHash
  r.status = "PENDING"
  r.requestedAt = timestamp
  r.save()
}

export function onLeaveDecided(
  requestId: BigInt,
  approved: boolean,
  by: Bytes,
  noteHash: Bytes,
  timestamp: BigInt,
): void {
  let r = LeaveRequest.load(requestId.toString())
  if (r == null) return
  r.status = approved ? "APPROVED" : "REJECTED"
  r.decidedBy = by
  r.decisionNoteHash = noteHash
  r.decidedAt = timestamp
  r.save()
}

export function onPeriodSettled(
  hireId: BigInt,
  period: BigInt,
  worked: BigInt,
  restOvertime: BigInt,
  holidayOvertime: BigInt,
  paidLeave: BigInt,
  excused: BigInt,
  unexcused: BigInt,
  gross: BigInt,
  deductions: BigInt,
  penalty: BigInt,
  net: BigInt,
  timestamp: BigInt,
): void {
  let pp = new PayPeriod(hireId.toString() + "-" + period.toString())
  pp.hire = hireId.toString()
  pp.period = toInt(period)
  pp.worked = toInt(worked)
  pp.restOvertime = toInt(restOvertime)
  pp.holidayOvertime = toInt(holidayOvertime)
  pp.paidLeave = toInt(paidLeave)
  pp.excused = toInt(excused)
  pp.unexcused = toInt(unexcused)
  pp.gross = gross
  pp.deductions = deductions
  pp.penalty = penalty
  pp.net = net
  pp.settledAt = timestamp
  pp.save()

  let h = Hire.load(hireId.toString())
  if (h == null) return
  h.settledPeriods = h.settledPeriods + 1
  h.totalGross = h.totalGross.plus(gross)
  h.totalNet = h.totalNet.plus(net)
  h.updatedAt = timestamp
  h.save()
}

export function onNoShowAlert(hireId: BigInt, total: BigInt, timestamp: BigInt): void {
  let h = Hire.load(hireId.toString())
  if (h == null) return
  h.noShowAlerts = h.noShowAlerts + 1
  h.unexcusedAbsences = toInt(total)
  h.updatedAt = timestamp
  h.save()
}

/** A successful payment clears everything owed (PayrollEngine pays the due amount plus the owed balance). */
export function onSalaryPaid(hireId: BigInt, timestamp: BigInt): void {
  let h = Hire.load(hireId.toString())
  if (h == null) return
  h.salaryPayments = h.salaryPayments + 1
  h.owed = BigInt.zero()
  h.updatedAt = timestamp
  h.save()
}

export function onSalaryOwed(hireId: BigInt, owed: BigInt, timestamp: BigInt): void {
  let h = Hire.load(hireId.toString())
  if (h == null) return
  h.owed = owed
  h.updatedAt = timestamp
  h.save()
}
