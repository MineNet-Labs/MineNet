import { newMockEvent } from "matchstick-as"
import { ethereum, Bytes, BigInt, Address } from "@graphprotocol/graph-ts"
import {
  AttendanceRecorded,
  CashPolicySet,
  CashRiskFlagged,
  PaymentAcknowledged,
  PaymentDisputed,
  PaymentRecorded,
  PayrollEngineSet,
  RoleAssigned,
  RoleDefined,
  SiteOperationsSet,
  SiteSeatAssigned,
  WalletChangeProposed,
  WorkerAssigned,
  WorkerRegistered,
  WorkerStatusChanged,
  WorkerWalletChanged
} from "../generated/WorkforceManager/WorkforceManager"

export function createAttendanceRecordedEvent(
  workerId: Bytes,
  siteId: BigInt,
  day: BigInt,
  by: Address
): AttendanceRecorded {
  let attendanceRecordedEvent = changetype<AttendanceRecorded>(newMockEvent())

  attendanceRecordedEvent.parameters = new Array()

  attendanceRecordedEvent.parameters.push(
    new ethereum.EventParam("workerId", ethereum.Value.fromFixedBytes(workerId))
  )
  attendanceRecordedEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  attendanceRecordedEvent.parameters.push(
    new ethereum.EventParam("day", ethereum.Value.fromUnsignedBigInt(day))
  )
  attendanceRecordedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return attendanceRecordedEvent
}

export function createCashPolicySetEvent(
  cashLimitUsd: BigInt,
  ackWindow: BigInt
): CashPolicySet {
  let cashPolicySetEvent = changetype<CashPolicySet>(newMockEvent())

  cashPolicySetEvent.parameters = new Array()

  cashPolicySetEvent.parameters.push(
    new ethereum.EventParam(
      "cashLimitUsd",
      ethereum.Value.fromUnsignedBigInt(cashLimitUsd)
    )
  )
  cashPolicySetEvent.parameters.push(
    new ethereum.EventParam(
      "ackWindow",
      ethereum.Value.fromUnsignedBigInt(ackWindow)
    )
  )

  return cashPolicySetEvent
}

export function createCashRiskFlaggedEvent(
  paymentId: BigInt,
  orgId: Bytes,
  usdValue: BigInt
): CashRiskFlagged {
  let cashRiskFlaggedEvent = changetype<CashRiskFlagged>(newMockEvent())

  cashRiskFlaggedEvent.parameters = new Array()

  cashRiskFlaggedEvent.parameters.push(
    new ethereum.EventParam(
      "paymentId",
      ethereum.Value.fromUnsignedBigInt(paymentId)
    )
  )
  cashRiskFlaggedEvent.parameters.push(
    new ethereum.EventParam("orgId", ethereum.Value.fromFixedBytes(orgId))
  )
  cashRiskFlaggedEvent.parameters.push(
    new ethereum.EventParam(
      "usdValue",
      ethereum.Value.fromUnsignedBigInt(usdValue)
    )
  )

  return cashRiskFlaggedEvent
}

export function createPaymentAcknowledgedEvent(
  paymentId: BigInt,
  by: Address,
  receiptHash: Bytes
): PaymentAcknowledged {
  let paymentAcknowledgedEvent = changetype<PaymentAcknowledged>(newMockEvent())

  paymentAcknowledgedEvent.parameters = new Array()

  paymentAcknowledgedEvent.parameters.push(
    new ethereum.EventParam(
      "paymentId",
      ethereum.Value.fromUnsignedBigInt(paymentId)
    )
  )
  paymentAcknowledgedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  paymentAcknowledgedEvent.parameters.push(
    new ethereum.EventParam(
      "receiptHash",
      ethereum.Value.fromFixedBytes(receiptHash)
    )
  )

  return paymentAcknowledgedEvent
}

export function createPaymentDisputedEvent(
  paymentId: BigInt,
  by: Address,
  reasonHash: Bytes
): PaymentDisputed {
  let paymentDisputedEvent = changetype<PaymentDisputed>(newMockEvent())

  paymentDisputedEvent.parameters = new Array()

  paymentDisputedEvent.parameters.push(
    new ethereum.EventParam(
      "paymentId",
      ethereum.Value.fromUnsignedBigInt(paymentId)
    )
  )
  paymentDisputedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  paymentDisputedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return paymentDisputedEvent
}

export function createPaymentRecordedEvent(
  paymentId: BigInt,
  orgId: Bytes,
  payeeId: Bytes,
  category: i32,
  method: i32,
  currency: Bytes,
  amount: BigInt,
  usdValue: BigInt,
  paymentRef: Bytes
): PaymentRecorded {
  let paymentRecordedEvent = changetype<PaymentRecorded>(newMockEvent())

  paymentRecordedEvent.parameters = new Array()

  paymentRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "paymentId",
      ethereum.Value.fromUnsignedBigInt(paymentId)
    )
  )
  paymentRecordedEvent.parameters.push(
    new ethereum.EventParam("orgId", ethereum.Value.fromFixedBytes(orgId))
  )
  paymentRecordedEvent.parameters.push(
    new ethereum.EventParam("payeeId", ethereum.Value.fromFixedBytes(payeeId))
  )
  paymentRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "category",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(category))
    )
  )
  paymentRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "method",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(method))
    )
  )
  paymentRecordedEvent.parameters.push(
    new ethereum.EventParam("currency", ethereum.Value.fromFixedBytes(currency))
  )
  paymentRecordedEvent.parameters.push(
    new ethereum.EventParam("amount", ethereum.Value.fromUnsignedBigInt(amount))
  )
  paymentRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "usdValue",
      ethereum.Value.fromUnsignedBigInt(usdValue)
    )
  )
  paymentRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "paymentRef",
      ethereum.Value.fromFixedBytes(paymentRef)
    )
  )

  return paymentRecordedEvent
}

export function createPayrollEngineSetEvent(engine: Address): PayrollEngineSet {
  let payrollEngineSetEvent = changetype<PayrollEngineSet>(newMockEvent())

  payrollEngineSetEvent.parameters = new Array()

  payrollEngineSetEvent.parameters.push(
    new ethereum.EventParam("engine", ethereum.Value.fromAddress(engine))
  )

  return payrollEngineSetEvent
}

export function createRoleAssignedEvent(
  workerId: Bytes,
  roleId: Bytes,
  allSites: boolean,
  by: Address
): RoleAssigned {
  let roleAssignedEvent = changetype<RoleAssigned>(newMockEvent())

  roleAssignedEvent.parameters = new Array()

  roleAssignedEvent.parameters.push(
    new ethereum.EventParam("workerId", ethereum.Value.fromFixedBytes(workerId))
  )
  roleAssignedEvent.parameters.push(
    new ethereum.EventParam("roleId", ethereum.Value.fromFixedBytes(roleId))
  )
  roleAssignedEvent.parameters.push(
    new ethereum.EventParam("allSites", ethereum.Value.fromBoolean(allSites))
  )
  roleAssignedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return roleAssignedEvent
}

export function createRoleDefinedEvent(
  orgId: Bytes,
  roleId: Bytes,
  permissions: BigInt
): RoleDefined {
  let roleDefinedEvent = changetype<RoleDefined>(newMockEvent())

  roleDefinedEvent.parameters = new Array()

  roleDefinedEvent.parameters.push(
    new ethereum.EventParam("orgId", ethereum.Value.fromFixedBytes(orgId))
  )
  roleDefinedEvent.parameters.push(
    new ethereum.EventParam("roleId", ethereum.Value.fromFixedBytes(roleId))
  )
  roleDefinedEvent.parameters.push(
    new ethereum.EventParam(
      "permissions",
      ethereum.Value.fromUnsignedBigInt(permissions)
    )
  )

  return roleDefinedEvent
}

export function createSiteOperationsSetEvent(
  siteOperations: Address
): SiteOperationsSet {
  let siteOperationsSetEvent = changetype<SiteOperationsSet>(newMockEvent())

  siteOperationsSetEvent.parameters = new Array()

  siteOperationsSetEvent.parameters.push(
    new ethereum.EventParam(
      "siteOperations",
      ethereum.Value.fromAddress(siteOperations)
    )
  )

  return siteOperationsSetEvent
}

export function createSiteSeatAssignedEvent(
  siteId: BigInt,
  seat: i32,
  workerId: Bytes,
  previous: Bytes,
  by: Address
): SiteSeatAssigned {
  let siteSeatAssignedEvent = changetype<SiteSeatAssigned>(newMockEvent())

  siteSeatAssignedEvent.parameters = new Array()

  siteSeatAssignedEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  siteSeatAssignedEvent.parameters.push(
    new ethereum.EventParam(
      "seat",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(seat))
    )
  )
  siteSeatAssignedEvent.parameters.push(
    new ethereum.EventParam("workerId", ethereum.Value.fromFixedBytes(workerId))
  )
  siteSeatAssignedEvent.parameters.push(
    new ethereum.EventParam("previous", ethereum.Value.fromFixedBytes(previous))
  )
  siteSeatAssignedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return siteSeatAssignedEvent
}

export function createWalletChangeProposedEvent(
  workerId: Bytes,
  wallet: Address,
  by: Address
): WalletChangeProposed {
  let walletChangeProposedEvent =
    changetype<WalletChangeProposed>(newMockEvent())

  walletChangeProposedEvent.parameters = new Array()

  walletChangeProposedEvent.parameters.push(
    new ethereum.EventParam("workerId", ethereum.Value.fromFixedBytes(workerId))
  )
  walletChangeProposedEvent.parameters.push(
    new ethereum.EventParam("wallet", ethereum.Value.fromAddress(wallet))
  )
  walletChangeProposedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return walletChangeProposedEvent
}

export function createWorkerAssignedEvent(
  workerId: Bytes,
  fromSite: BigInt,
  toSite: BigInt
): WorkerAssigned {
  let workerAssignedEvent = changetype<WorkerAssigned>(newMockEvent())

  workerAssignedEvent.parameters = new Array()

  workerAssignedEvent.parameters.push(
    new ethereum.EventParam("workerId", ethereum.Value.fromFixedBytes(workerId))
  )
  workerAssignedEvent.parameters.push(
    new ethereum.EventParam(
      "fromSite",
      ethereum.Value.fromUnsignedBigInt(fromSite)
    )
  )
  workerAssignedEvent.parameters.push(
    new ethereum.EventParam("toSite", ethereum.Value.fromUnsignedBigInt(toSite))
  )

  return workerAssignedEvent
}

export function createWorkerRegisteredEvent(
  workerId: Bytes,
  orgId: Bytes,
  wallet: Address,
  siteId: BigInt
): WorkerRegistered {
  let workerRegisteredEvent = changetype<WorkerRegistered>(newMockEvent())

  workerRegisteredEvent.parameters = new Array()

  workerRegisteredEvent.parameters.push(
    new ethereum.EventParam("workerId", ethereum.Value.fromFixedBytes(workerId))
  )
  workerRegisteredEvent.parameters.push(
    new ethereum.EventParam("orgId", ethereum.Value.fromFixedBytes(orgId))
  )
  workerRegisteredEvent.parameters.push(
    new ethereum.EventParam("wallet", ethereum.Value.fromAddress(wallet))
  )
  workerRegisteredEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )

  return workerRegisteredEvent
}

export function createWorkerStatusChangedEvent(
  workerId: Bytes,
  active: boolean
): WorkerStatusChanged {
  let workerStatusChangedEvent = changetype<WorkerStatusChanged>(newMockEvent())

  workerStatusChangedEvent.parameters = new Array()

  workerStatusChangedEvent.parameters.push(
    new ethereum.EventParam("workerId", ethereum.Value.fromFixedBytes(workerId))
  )
  workerStatusChangedEvent.parameters.push(
    new ethereum.EventParam("active", ethereum.Value.fromBoolean(active))
  )

  return workerStatusChangedEvent
}

export function createWorkerWalletChangedEvent(
  workerId: Bytes,
  wallet: Address
): WorkerWalletChanged {
  let workerWalletChangedEvent = changetype<WorkerWalletChanged>(newMockEvent())

  workerWalletChangedEvent.parameters = new Array()

  workerWalletChangedEvent.parameters.push(
    new ethereum.EventParam("workerId", ethereum.Value.fromFixedBytes(workerId))
  )
  workerWalletChangedEvent.parameters.push(
    new ethereum.EventParam("wallet", ethereum.Value.fromAddress(wallet))
  )

  return workerWalletChangedEvent
}
