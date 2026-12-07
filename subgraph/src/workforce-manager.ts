import {
  AttendanceRecorded as AttendanceRecordedEvent,
  CashPolicySet as CashPolicySetEvent,
  CashRiskFlagged as CashRiskFlaggedEvent,
  PaymentAcknowledged as PaymentAcknowledgedEvent,
  PaymentDisputed as PaymentDisputedEvent,
  PaymentRecorded as PaymentRecordedEvent,
  PayrollEngineSet as PayrollEngineSetEvent,
  RoleAssigned as RoleAssignedEvent,
  RoleDefined as RoleDefinedEvent,
  SiteOperationsSet as SiteOperationsSetEvent,
  SiteSeatAssigned as SiteSeatAssignedEvent,
  WalletChangeProposed as WalletChangeProposedEvent,
  WorkerAssigned as WorkerAssignedEvent,
  WorkerRegistered as WorkerRegisteredEvent,
  WorkerStatusChanged as WorkerStatusChangedEvent,
  WorkerWalletChanged as WorkerWalletChangedEvent,
} from "../generated/WorkforceManager/WorkforceManager"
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
  WorkerWalletChanged,
} from "../generated/schema"
import {
  onAttendanceRecorded,
  onCashRiskFlagged,
  onPaymentAcknowledged,
  onPaymentDisputed,
  onPaymentRecorded,
  onRoleAssigned,
  onRoleDefined,
  onSiteSeatAssigned,
  onWalletChangeProposed,
  onWorkerAssigned,
  onWorkerRegistered,
  onWorkerStatusChanged,
  onWorkerWalletChanged,
} from "./state-workforce"

export function handleAttendanceRecorded(event: AttendanceRecordedEvent): void {
  let entity = new AttendanceRecorded(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.workerId = event.params.workerId
  entity.siteId = event.params.siteId
  entity.day = event.params.day
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onAttendanceRecorded(event.params.workerId, event.params.day, event.block.timestamp)
}

export function handleCashPolicySet(event: CashPolicySetEvent): void {
  let entity = new CashPolicySet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.cashLimitUsd = event.params.cashLimitUsd
  entity.ackWindow = event.params.ackWindow

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleCashRiskFlagged(event: CashRiskFlaggedEvent): void {
  let entity = new CashRiskFlagged(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.paymentId = event.params.paymentId
  entity.orgId = event.params.orgId
  entity.usdValue = event.params.usdValue

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onCashRiskFlagged(event.params.paymentId, event.block.timestamp)
}

export function handlePaymentAcknowledged(
  event: PaymentAcknowledgedEvent,
): void {
  let entity = new PaymentAcknowledged(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.paymentId = event.params.paymentId
  entity.by = event.params.by
  entity.receiptHash = event.params.receiptHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onPaymentAcknowledged(event.params.paymentId, event.params.by, event.params.receiptHash, event.block.timestamp)
}

export function handlePaymentDisputed(event: PaymentDisputedEvent): void {
  let entity = new PaymentDisputed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.paymentId = event.params.paymentId
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onPaymentDisputed(event.params.paymentId, event.params.by, event.params.reasonHash, event.block.timestamp)
}

export function handlePaymentRecorded(event: PaymentRecordedEvent): void {
  let entity = new PaymentRecorded(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.paymentId = event.params.paymentId
  entity.orgId = event.params.orgId
  entity.payeeId = event.params.payeeId
  entity.category = event.params.category
  entity.method = event.params.method
  entity.currency = event.params.currency
  entity.amount = event.params.amount
  entity.usdValue = event.params.usdValue
  entity.paymentRef = event.params.paymentRef

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onPaymentRecorded(event.params.paymentId, event.params.orgId, event.params.payeeId, event.params.category, event.params.method, event.params.currency, event.params.amount, event.params.usdValue, event.params.paymentRef, event.block.timestamp)
}

export function handlePayrollEngineSet(event: PayrollEngineSetEvent): void {
  let entity = new PayrollEngineSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.engine = event.params.engine

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleRoleAssigned(event: RoleAssignedEvent): void {
  let entity = new RoleAssigned(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.workerId = event.params.workerId
  entity.roleId = event.params.roleId
  entity.allSites = event.params.allSites
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onRoleAssigned(event.params.workerId, event.params.roleId, event.params.allSites, event.block.timestamp)
}

export function handleRoleDefined(event: RoleDefinedEvent): void {
  let entity = new RoleDefined(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.orgId = event.params.orgId
  entity.roleId = event.params.roleId
  entity.permissions = event.params.permissions

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onRoleDefined(event.params.orgId, event.params.roleId, event.params.permissions, event.block.timestamp)
}

export function handleSiteOperationsSet(event: SiteOperationsSetEvent): void {
  let entity = new SiteOperationsSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.siteOperations = event.params.siteOperations

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleSiteSeatAssigned(event: SiteSeatAssignedEvent): void {
  let entity = new SiteSeatAssigned(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.siteId = event.params.siteId
  entity.seat = event.params.seat
  entity.workerId = event.params.workerId
  entity.previous = event.params.previous
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onSiteSeatAssigned(event.params.siteId, event.params.seat, event.params.workerId, event.block.timestamp)
}

export function handleWalletChangeProposed(
  event: WalletChangeProposedEvent,
): void {
  let entity = new WalletChangeProposed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.workerId = event.params.workerId
  entity.wallet = event.params.wallet
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onWalletChangeProposed(event.params.workerId, event.params.wallet, event.block.timestamp)
}

export function handleWorkerAssigned(event: WorkerAssignedEvent): void {
  let entity = new WorkerAssigned(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.workerId = event.params.workerId
  entity.fromSite = event.params.fromSite
  entity.toSite = event.params.toSite

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onWorkerAssigned(event.params.workerId, event.params.toSite, event.block.timestamp)
}

export function handleWorkerRegistered(event: WorkerRegisteredEvent): void {
  let entity = new WorkerRegistered(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.workerId = event.params.workerId
  entity.orgId = event.params.orgId
  entity.wallet = event.params.wallet
  entity.siteId = event.params.siteId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onWorkerRegistered(event.params.workerId, event.params.orgId, event.params.wallet, event.params.siteId, event.block.timestamp)
}

export function handleWorkerStatusChanged(
  event: WorkerStatusChangedEvent,
): void {
  let entity = new WorkerStatusChanged(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.workerId = event.params.workerId
  entity.active = event.params.active

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onWorkerStatusChanged(event.params.workerId, event.params.active, event.block.timestamp)
}

export function handleWorkerWalletChanged(
  event: WorkerWalletChangedEvent,
): void {
  let entity = new WorkerWalletChanged(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.workerId = event.params.workerId
  entity.wallet = event.params.wallet

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onWorkerWalletChanged(event.params.workerId, event.params.wallet, event.block.timestamp)
}
