import {
  LicenceExpired as LicenceExpiredEvent,
  LicenceExpiryReminder as LicenceExpiryReminderEvent,
  LicenceIssued as LicenceIssuedEvent,
  LicenceReinstated as LicenceReinstatedEvent,
  LicenceRenewed as LicenceRenewedEvent,
  LicenceRevoked as LicenceRevokedEvent,
  LicenceSuspended as LicenceSuspendedEvent,
  ReminderThresholdsSet as ReminderThresholdsSetEvent,
} from "../generated/LicenceRegistry/LicenceRegistry"
import {
  LicenceExpired,
  LicenceExpiryReminder,
  LicenceIssued,
  LicenceReinstated,
  LicenceRenewed,
  LicenceRevoked,
  LicenceSuspended,
  ReminderThresholdsSet,
} from "../generated/schema"
import {
  onLicenceIssued,
  onLicenceRenewed,
  setLicenceStatus,
} from "./state-compliance"

export function handleLicenceExpired(event: LicenceExpiredEvent): void {
  let entity = new LicenceExpired(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.licenceId = event.params.licenceId
  entity.orgId = event.params.orgId
  entity.validUntil = event.params.validUntil

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  setLicenceStatus(event.params.licenceId, "EXPIRED", null, event.block.timestamp)
}

export function handleLicenceExpiryReminder(
  event: LicenceExpiryReminderEvent,
): void {
  let entity = new LicenceExpiryReminder(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.licenceId = event.params.licenceId
  entity.orgId = event.params.orgId
  entity.validUntil = event.params.validUntil
  entity.secondsLeft = event.params.secondsLeft

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  setLicenceStatus(event.params.licenceId, "EXPIRING_SOON", null, event.block.timestamp)
}

export function handleLicenceIssued(event: LicenceIssuedEvent): void {
  let entity = new LicenceIssued(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.licenceId = event.params.licenceId
  entity.orgId = event.params.orgId
  entity.licenceType = event.params.licenceType
  entity.authority = event.params.authority
  entity.validFrom = event.params.validFrom
  entity.validUntil = event.params.validUntil
  entity.docHash = event.params.docHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onLicenceIssued(event.params.licenceId, event.params.orgId, event.params.licenceType, event.params.authority, event.params.validFrom, event.params.validUntil, event.params.docHash, event.block.timestamp)
}

export function handleLicenceReinstated(event: LicenceReinstatedEvent): void {
  let entity = new LicenceReinstated(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.licenceId = event.params.licenceId
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  setLicenceStatus(event.params.licenceId, "VALID", event.params.reasonHash, event.block.timestamp)
}

export function handleLicenceRenewed(event: LicenceRenewedEvent): void {
  let entity = new LicenceRenewed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.licenceId = event.params.licenceId
  entity.validUntil = event.params.validUntil
  entity.docHash = event.params.docHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onLicenceRenewed(event.params.licenceId, event.params.validUntil, event.params.docHash, event.block.timestamp)
}

export function handleLicenceRevoked(event: LicenceRevokedEvent): void {
  let entity = new LicenceRevoked(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.licenceId = event.params.licenceId
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  setLicenceStatus(event.params.licenceId, "REVOKED", event.params.reasonHash, event.block.timestamp)
}

export function handleLicenceSuspended(event: LicenceSuspendedEvent): void {
  let entity = new LicenceSuspended(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.licenceId = event.params.licenceId
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  setLicenceStatus(event.params.licenceId, "SUSPENDED", event.params.reasonHash, event.block.timestamp)
}

export function handleReminderThresholdsSet(
  event: ReminderThresholdsSetEvent,
): void {
  let entity = new ReminderThresholdsSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.thresholds = event.params.thresholds

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}
