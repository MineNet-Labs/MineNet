import { newMockEvent } from "matchstick-as"
import { ethereum, BigInt, Bytes, Address } from "@graphprotocol/graph-ts"
import {
  LicenceExpired,
  LicenceExpiryReminder,
  LicenceIssued,
  LicenceReinstated,
  LicenceRenewed,
  LicenceRevoked,
  LicenceSuspended,
  ReminderThresholdsSet
} from "../generated/LicenceRegistry/LicenceRegistry"

export function createLicenceExpiredEvent(
  licenceId: BigInt,
  orgId: Bytes,
  validUntil: BigInt
): LicenceExpired {
  let licenceExpiredEvent = changetype<LicenceExpired>(newMockEvent())

  licenceExpiredEvent.parameters = new Array()

  licenceExpiredEvent.parameters.push(
    new ethereum.EventParam(
      "licenceId",
      ethereum.Value.fromUnsignedBigInt(licenceId)
    )
  )
  licenceExpiredEvent.parameters.push(
    new ethereum.EventParam("orgId", ethereum.Value.fromFixedBytes(orgId))
  )
  licenceExpiredEvent.parameters.push(
    new ethereum.EventParam(
      "validUntil",
      ethereum.Value.fromUnsignedBigInt(validUntil)
    )
  )

  return licenceExpiredEvent
}

export function createLicenceExpiryReminderEvent(
  licenceId: BigInt,
  orgId: Bytes,
  validUntil: BigInt,
  secondsLeft: BigInt
): LicenceExpiryReminder {
  let licenceExpiryReminderEvent =
    changetype<LicenceExpiryReminder>(newMockEvent())

  licenceExpiryReminderEvent.parameters = new Array()

  licenceExpiryReminderEvent.parameters.push(
    new ethereum.EventParam(
      "licenceId",
      ethereum.Value.fromUnsignedBigInt(licenceId)
    )
  )
  licenceExpiryReminderEvent.parameters.push(
    new ethereum.EventParam("orgId", ethereum.Value.fromFixedBytes(orgId))
  )
  licenceExpiryReminderEvent.parameters.push(
    new ethereum.EventParam(
      "validUntil",
      ethereum.Value.fromUnsignedBigInt(validUntil)
    )
  )
  licenceExpiryReminderEvent.parameters.push(
    new ethereum.EventParam(
      "secondsLeft",
      ethereum.Value.fromUnsignedBigInt(secondsLeft)
    )
  )

  return licenceExpiryReminderEvent
}

export function createLicenceIssuedEvent(
  licenceId: BigInt,
  orgId: Bytes,
  licenceType: Bytes,
  authority: Bytes,
  validFrom: BigInt,
  validUntil: BigInt,
  docHash: Bytes
): LicenceIssued {
  let licenceIssuedEvent = changetype<LicenceIssued>(newMockEvent())

  licenceIssuedEvent.parameters = new Array()

  licenceIssuedEvent.parameters.push(
    new ethereum.EventParam(
      "licenceId",
      ethereum.Value.fromUnsignedBigInt(licenceId)
    )
  )
  licenceIssuedEvent.parameters.push(
    new ethereum.EventParam("orgId", ethereum.Value.fromFixedBytes(orgId))
  )
  licenceIssuedEvent.parameters.push(
    new ethereum.EventParam(
      "licenceType",
      ethereum.Value.fromFixedBytes(licenceType)
    )
  )
  licenceIssuedEvent.parameters.push(
    new ethereum.EventParam(
      "authority",
      ethereum.Value.fromFixedBytes(authority)
    )
  )
  licenceIssuedEvent.parameters.push(
    new ethereum.EventParam(
      "validFrom",
      ethereum.Value.fromUnsignedBigInt(validFrom)
    )
  )
  licenceIssuedEvent.parameters.push(
    new ethereum.EventParam(
      "validUntil",
      ethereum.Value.fromUnsignedBigInt(validUntil)
    )
  )
  licenceIssuedEvent.parameters.push(
    new ethereum.EventParam("docHash", ethereum.Value.fromFixedBytes(docHash))
  )

  return licenceIssuedEvent
}

export function createLicenceReinstatedEvent(
  licenceId: BigInt,
  by: Address,
  reasonHash: Bytes
): LicenceReinstated {
  let licenceReinstatedEvent = changetype<LicenceReinstated>(newMockEvent())

  licenceReinstatedEvent.parameters = new Array()

  licenceReinstatedEvent.parameters.push(
    new ethereum.EventParam(
      "licenceId",
      ethereum.Value.fromUnsignedBigInt(licenceId)
    )
  )
  licenceReinstatedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  licenceReinstatedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return licenceReinstatedEvent
}

export function createLicenceRenewedEvent(
  licenceId: BigInt,
  validUntil: BigInt,
  docHash: Bytes
): LicenceRenewed {
  let licenceRenewedEvent = changetype<LicenceRenewed>(newMockEvent())

  licenceRenewedEvent.parameters = new Array()

  licenceRenewedEvent.parameters.push(
    new ethereum.EventParam(
      "licenceId",
      ethereum.Value.fromUnsignedBigInt(licenceId)
    )
  )
  licenceRenewedEvent.parameters.push(
    new ethereum.EventParam(
      "validUntil",
      ethereum.Value.fromUnsignedBigInt(validUntil)
    )
  )
  licenceRenewedEvent.parameters.push(
    new ethereum.EventParam("docHash", ethereum.Value.fromFixedBytes(docHash))
  )

  return licenceRenewedEvent
}

export function createLicenceRevokedEvent(
  licenceId: BigInt,
  by: Address,
  reasonHash: Bytes
): LicenceRevoked {
  let licenceRevokedEvent = changetype<LicenceRevoked>(newMockEvent())

  licenceRevokedEvent.parameters = new Array()

  licenceRevokedEvent.parameters.push(
    new ethereum.EventParam(
      "licenceId",
      ethereum.Value.fromUnsignedBigInt(licenceId)
    )
  )
  licenceRevokedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  licenceRevokedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return licenceRevokedEvent
}

export function createLicenceSuspendedEvent(
  licenceId: BigInt,
  by: Address,
  reasonHash: Bytes
): LicenceSuspended {
  let licenceSuspendedEvent = changetype<LicenceSuspended>(newMockEvent())

  licenceSuspendedEvent.parameters = new Array()

  licenceSuspendedEvent.parameters.push(
    new ethereum.EventParam(
      "licenceId",
      ethereum.Value.fromUnsignedBigInt(licenceId)
    )
  )
  licenceSuspendedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  licenceSuspendedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return licenceSuspendedEvent
}

export function createReminderThresholdsSetEvent(
  thresholds: Array<BigInt>
): ReminderThresholdsSet {
  let reminderThresholdsSetEvent =
    changetype<ReminderThresholdsSet>(newMockEvent())

  reminderThresholdsSetEvent.parameters = new Array()

  reminderThresholdsSetEvent.parameters.push(
    new ethereum.EventParam(
      "thresholds",
      ethereum.Value.fromUnsignedBigIntArray(thresholds)
    )
  )

  return reminderThresholdsSetEvent
}
