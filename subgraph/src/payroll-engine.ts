import {
  HolidaySet as HolidaySetEvent,
  LeaveDecided as LeaveDecidedEvent,
  LeaveRecorded as LeaveRecordedEvent,
  LeaveRequested as LeaveRequestedEvent,
  NoShowAlert as NoShowAlertEvent,
  OvertimeAuthorized as OvertimeAuthorizedEvent,
  PayPolicySet as PayPolicySetEvent,
  PeriodSettled as PeriodSettledEvent,
  RosterSet as RosterSetEvent,
  SalaryOwed as SalaryOwedEvent,
  SalaryPaid as SalaryPaidEvent,
} from "../generated/PayrollEngine/PayrollEngine"
import {
  HolidaySet,
  LeaveDecided,
  LeaveRecorded,
  LeaveRequested,
  NoShowAlert,
  OvertimeAuthorized,
  PayPolicySet,
  PeriodSettled,
  RosterSet,
  SalaryOwed,
  SalaryPaid,
} from "../generated/schema"
import {
  onHolidaySet,
  onLeaveDecided,
  onLeaveRequested,
  onNoShowAlert,
  onPayPolicySet,
  onPeriodSettled,
  onRosterSet,
  onSalaryOwed,
  onSalaryPaid,
} from "./state-workforce"

export function handleHolidaySet(event: HolidaySetEvent): void {
  let entity = new HolidaySet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.orgId = event.params.orgId
  entity.day = event.params.day
  entity.holiday = event.params.holiday

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onHolidaySet(event.params.orgId, event.params.day, event.params.holiday, event.block.timestamp)
}

export function handleLeaveDecided(event: LeaveDecidedEvent): void {
  let entity = new LeaveDecided(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.requestId = event.params.requestId
  entity.approved = event.params.approved
  entity.by = event.params.by
  entity.noteHash = event.params.noteHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onLeaveDecided(event.params.requestId, event.params.approved, event.params.by, event.params.noteHash, event.block.timestamp)
}

export function handleLeaveRecorded(event: LeaveRecordedEvent): void {
  let entity = new LeaveRecorded(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.hireId = event.params.hireId
  entity.day = event.params.day
  entity.leaveType = event.params.leaveType
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleLeaveRequested(event: LeaveRequestedEvent): void {
  let entity = new LeaveRequested(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.requestId = event.params.requestId
  entity.hireId = event.params.hireId
  entity.leaveType = event.params.leaveType
  entity.dayList = event.params.dayList
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onLeaveRequested(event.params.requestId, event.params.hireId, event.params.leaveType, event.params.dayList, event.params.reasonHash, event.block.timestamp)
}

export function handleNoShowAlert(event: NoShowAlertEvent): void {
  let entity = new NoShowAlert(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.hireId = event.params.hireId
  entity.inPeriod = event.params.inPeriod
  entity.total = event.params.total

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onNoShowAlert(event.params.hireId, event.params.total, event.block.timestamp)
}

export function handleOvertimeAuthorized(event: OvertimeAuthorizedEvent): void {
  let entity = new OvertimeAuthorized(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.hireId = event.params.hireId
  entity.day = event.params.day
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handlePayPolicySet(event: PayPolicySetEvent): void {
  let entity = new PayPolicySet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.siteId = event.params.siteId
  entity.policy_payer = event.params.policy.payer
  entity.policy_workdays = event.params.policy.workdays
  entity.policy_graceDays = event.params.policy.graceDays
  entity.policy_noShowAlert = event.params.policy.noShowAlert
  entity.policy_absencePenaltyBps = event.params.policy.absencePenaltyBps
  entity.policy_restDayOvertimeBps = event.params.policy.restDayOvertimeBps
  entity.policy_holidayOvertimeBps = event.params.policy.holidayOvertimeBps
  entity.policy_primary = event.params.policy.primary
  entity.policy_secondary = event.params.policy.secondary

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onPayPolicySet(event.params.siteId, event.params.policy.payer, event.params.policy.workdays, event.params.policy.graceDays, event.params.policy.noShowAlert, event.params.policy.absencePenaltyBps, event.params.policy.restDayOvertimeBps, event.params.policy.holidayOvertimeBps, event.params.policy.primary, event.params.policy.secondary, event.block.timestamp)
}

export function handlePeriodSettled(event: PeriodSettledEvent): void {
  let entity = new PeriodSettled(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.hireId = event.params.hireId
  entity.period = event.params.period
  entity.pay_worked = event.params.pay.worked
  entity.pay_restOvertime = event.params.pay.restOvertime
  entity.pay_holidayOvertime = event.params.pay.holidayOvertime
  entity.pay_paidLeave = event.params.pay.paidLeave
  entity.pay_excused = event.params.pay.excused
  entity.pay_unexcused = event.params.pay.unexcused
  entity.pay_gross = event.params.pay.gross
  entity.pay_deductions = event.params.pay.deductions
  entity.pay_penalty = event.params.pay.penalty
  entity.pay_net = event.params.pay.net

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onPeriodSettled(event.params.hireId, event.params.period, event.params.pay.worked, event.params.pay.restOvertime, event.params.pay.holidayOvertime, event.params.pay.paidLeave, event.params.pay.excused, event.params.pay.unexcused, event.params.pay.gross, event.params.pay.deductions, event.params.pay.penalty, event.params.pay.net, event.block.timestamp)
}

export function handleRosterSet(event: RosterSetEvent): void {
  let entity = new RosterSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.hireId = event.params.hireId
  entity.workdays = event.params.workdays
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onRosterSet(event.params.hireId, event.params.workdays, event.block.timestamp)
}

export function handleSalaryOwed(event: SalaryOwedEvent): void {
  let entity = new SalaryOwed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.hireId = event.params.hireId
  entity.owed = event.params.owed

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onSalaryOwed(event.params.hireId, event.params.owed, event.block.timestamp)
}

export function handleSalaryPaid(event: SalaryPaidEvent): void {
  let entity = new SalaryPaid(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.hireId = event.params.hireId
  entity.token = event.params.token
  entity.amount = event.params.amount
  entity.paymentId = event.params.paymentId
  entity.fallback_ = event.params.fallback_

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onSalaryPaid(event.params.hireId, event.block.timestamp)
}
