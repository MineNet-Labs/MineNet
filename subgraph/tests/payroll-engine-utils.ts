import { newMockEvent } from "matchstick-as"
import { ethereum, Bytes, BigInt, Address } from "@graphprotocol/graph-ts"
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
  SalaryPaid
} from "../generated/PayrollEngine/PayrollEngine"

export function createHolidaySetEvent(
  orgId: Bytes,
  day: BigInt,
  holiday: boolean
): HolidaySet {
  let holidaySetEvent = changetype<HolidaySet>(newMockEvent())

  holidaySetEvent.parameters = new Array()

  holidaySetEvent.parameters.push(
    new ethereum.EventParam("orgId", ethereum.Value.fromFixedBytes(orgId))
  )
  holidaySetEvent.parameters.push(
    new ethereum.EventParam("day", ethereum.Value.fromUnsignedBigInt(day))
  )
  holidaySetEvent.parameters.push(
    new ethereum.EventParam("holiday", ethereum.Value.fromBoolean(holiday))
  )

  return holidaySetEvent
}

export function createLeaveDecidedEvent(
  requestId: BigInt,
  approved: boolean,
  by: Address,
  noteHash: Bytes
): LeaveDecided {
  let leaveDecidedEvent = changetype<LeaveDecided>(newMockEvent())

  leaveDecidedEvent.parameters = new Array()

  leaveDecidedEvent.parameters.push(
    new ethereum.EventParam(
      "requestId",
      ethereum.Value.fromUnsignedBigInt(requestId)
    )
  )
  leaveDecidedEvent.parameters.push(
    new ethereum.EventParam("approved", ethereum.Value.fromBoolean(approved))
  )
  leaveDecidedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  leaveDecidedEvent.parameters.push(
    new ethereum.EventParam("noteHash", ethereum.Value.fromFixedBytes(noteHash))
  )

  return leaveDecidedEvent
}

export function createLeaveRecordedEvent(
  hireId: BigInt,
  day: BigInt,
  leaveType: i32,
  by: Address,
  reasonHash: Bytes
): LeaveRecorded {
  let leaveRecordedEvent = changetype<LeaveRecorded>(newMockEvent())

  leaveRecordedEvent.parameters = new Array()

  leaveRecordedEvent.parameters.push(
    new ethereum.EventParam("hireId", ethereum.Value.fromUnsignedBigInt(hireId))
  )
  leaveRecordedEvent.parameters.push(
    new ethereum.EventParam("day", ethereum.Value.fromUnsignedBigInt(day))
  )
  leaveRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "leaveType",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(leaveType))
    )
  )
  leaveRecordedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  leaveRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return leaveRecordedEvent
}

export function createLeaveRequestedEvent(
  requestId: BigInt,
  hireId: BigInt,
  leaveType: i32,
  dayList: Array<BigInt>,
  reasonHash: Bytes
): LeaveRequested {
  let leaveRequestedEvent = changetype<LeaveRequested>(newMockEvent())

  leaveRequestedEvent.parameters = new Array()

  leaveRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "requestId",
      ethereum.Value.fromUnsignedBigInt(requestId)
    )
  )
  leaveRequestedEvent.parameters.push(
    new ethereum.EventParam("hireId", ethereum.Value.fromUnsignedBigInt(hireId))
  )
  leaveRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "leaveType",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(leaveType))
    )
  )
  leaveRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "dayList",
      ethereum.Value.fromUnsignedBigIntArray(dayList)
    )
  )
  leaveRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return leaveRequestedEvent
}

export function createNoShowAlertEvent(
  hireId: BigInt,
  inPeriod: BigInt,
  total: BigInt
): NoShowAlert {
  let noShowAlertEvent = changetype<NoShowAlert>(newMockEvent())

  noShowAlertEvent.parameters = new Array()

  noShowAlertEvent.parameters.push(
    new ethereum.EventParam("hireId", ethereum.Value.fromUnsignedBigInt(hireId))
  )
  noShowAlertEvent.parameters.push(
    new ethereum.EventParam(
      "inPeriod",
      ethereum.Value.fromUnsignedBigInt(inPeriod)
    )
  )
  noShowAlertEvent.parameters.push(
    new ethereum.EventParam("total", ethereum.Value.fromUnsignedBigInt(total))
  )

  return noShowAlertEvent
}

export function createOvertimeAuthorizedEvent(
  hireId: BigInt,
  day: BigInt,
  by: Address,
  reasonHash: Bytes
): OvertimeAuthorized {
  let overtimeAuthorizedEvent = changetype<OvertimeAuthorized>(newMockEvent())

  overtimeAuthorizedEvent.parameters = new Array()

  overtimeAuthorizedEvent.parameters.push(
    new ethereum.EventParam("hireId", ethereum.Value.fromUnsignedBigInt(hireId))
  )
  overtimeAuthorizedEvent.parameters.push(
    new ethereum.EventParam("day", ethereum.Value.fromUnsignedBigInt(day))
  )
  overtimeAuthorizedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  overtimeAuthorizedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return overtimeAuthorizedEvent
}

export function createPayPolicySetEvent(
  siteId: BigInt,
  policy: ethereum.Tuple
): PayPolicySet {
  let payPolicySetEvent = changetype<PayPolicySet>(newMockEvent())

  payPolicySetEvent.parameters = new Array()

  payPolicySetEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  payPolicySetEvent.parameters.push(
    new ethereum.EventParam("policy", ethereum.Value.fromTuple(policy))
  )

  return payPolicySetEvent
}

export function createPeriodSettledEvent(
  hireId: BigInt,
  period: BigInt,
  pay: ethereum.Tuple
): PeriodSettled {
  let periodSettledEvent = changetype<PeriodSettled>(newMockEvent())

  periodSettledEvent.parameters = new Array()

  periodSettledEvent.parameters.push(
    new ethereum.EventParam("hireId", ethereum.Value.fromUnsignedBigInt(hireId))
  )
  periodSettledEvent.parameters.push(
    new ethereum.EventParam("period", ethereum.Value.fromUnsignedBigInt(period))
  )
  periodSettledEvent.parameters.push(
    new ethereum.EventParam("pay", ethereum.Value.fromTuple(pay))
  )

  return periodSettledEvent
}

export function createRosterSetEvent(
  hireId: BigInt,
  workdays: i32,
  by: Address
): RosterSet {
  let rosterSetEvent = changetype<RosterSet>(newMockEvent())

  rosterSetEvent.parameters = new Array()

  rosterSetEvent.parameters.push(
    new ethereum.EventParam("hireId", ethereum.Value.fromUnsignedBigInt(hireId))
  )
  rosterSetEvent.parameters.push(
    new ethereum.EventParam(
      "workdays",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(workdays))
    )
  )
  rosterSetEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return rosterSetEvent
}

export function createSalaryOwedEvent(
  hireId: BigInt,
  owed: BigInt
): SalaryOwed {
  let salaryOwedEvent = changetype<SalaryOwed>(newMockEvent())

  salaryOwedEvent.parameters = new Array()

  salaryOwedEvent.parameters.push(
    new ethereum.EventParam("hireId", ethereum.Value.fromUnsignedBigInt(hireId))
  )
  salaryOwedEvent.parameters.push(
    new ethereum.EventParam("owed", ethereum.Value.fromUnsignedBigInt(owed))
  )

  return salaryOwedEvent
}

export function createSalaryPaidEvent(
  hireId: BigInt,
  token: Address,
  amount: BigInt,
  paymentId: BigInt,
  fallback_: boolean
): SalaryPaid {
  let salaryPaidEvent = changetype<SalaryPaid>(newMockEvent())

  salaryPaidEvent.parameters = new Array()

  salaryPaidEvent.parameters.push(
    new ethereum.EventParam("hireId", ethereum.Value.fromUnsignedBigInt(hireId))
  )
  salaryPaidEvent.parameters.push(
    new ethereum.EventParam("token", ethereum.Value.fromAddress(token))
  )
  salaryPaidEvent.parameters.push(
    new ethereum.EventParam("amount", ethereum.Value.fromUnsignedBigInt(amount))
  )
  salaryPaidEvent.parameters.push(
    new ethereum.EventParam(
      "paymentId",
      ethereum.Value.fromUnsignedBigInt(paymentId)
    )
  )
  salaryPaidEvent.parameters.push(
    new ethereum.EventParam("fallback_", ethereum.Value.fromBoolean(fallback_))
  )

  return salaryPaidEvent
}
