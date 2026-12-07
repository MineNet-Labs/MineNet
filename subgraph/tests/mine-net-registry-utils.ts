import { newMockEvent } from "matchstick-as"
import { ethereum, Bytes, Address, BigInt } from "@graphprotocol/graph-ts"
import {
  ActionRolesSet,
  CompanyRegistered,
  DefaultAdminDelayChangeCanceled,
  DefaultAdminDelayChangeScheduled,
  DefaultAdminTransferCanceled,
  DefaultAdminTransferScheduled,
  LicenceUpdated,
  OrgPayoutSet,
  OrgReinstated,
  OrgSuspended,
  ParticipantOnboarded,
  ParticipantReinstated,
  ParticipantRoleChanged,
  ParticipantRoleSet,
  ParticipantSuspended,
  RoleAdminChanged,
  RoleAuthoritySet,
  RoleGranted,
  RoleRequestApproved,
  RoleRequestCancelled,
  RoleRequestRejected,
  RoleRequested,
  RoleRevoked,
  RoleRevokedByAuthority
} from "../generated/MineNetRegistry/MineNetRegistry"

export function createActionRolesSetEvent(
  action: Bytes,
  roles: Array<Bytes>
): ActionRolesSet {
  let actionRolesSetEvent = changetype<ActionRolesSet>(newMockEvent())

  actionRolesSetEvent.parameters = new Array()

  actionRolesSetEvent.parameters.push(
    new ethereum.EventParam("action", ethereum.Value.fromFixedBytes(action))
  )
  actionRolesSetEvent.parameters.push(
    new ethereum.EventParam("roles", ethereum.Value.fromFixedBytesArray(roles))
  )

  return actionRolesSetEvent
}

export function createCompanyRegisteredEvent(
  orgId: Bytes,
  account: Address,
  role: Bytes,
  by: Address
): CompanyRegistered {
  let companyRegisteredEvent = changetype<CompanyRegistered>(newMockEvent())

  companyRegisteredEvent.parameters = new Array()

  companyRegisteredEvent.parameters.push(
    new ethereum.EventParam("orgId", ethereum.Value.fromFixedBytes(orgId))
  )
  companyRegisteredEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )
  companyRegisteredEvent.parameters.push(
    new ethereum.EventParam("role", ethereum.Value.fromFixedBytes(role))
  )
  companyRegisteredEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return companyRegisteredEvent
}

export function createDefaultAdminDelayChangeCanceledEvent(): DefaultAdminDelayChangeCanceled {
  let defaultAdminDelayChangeCanceledEvent =
    changetype<DefaultAdminDelayChangeCanceled>(newMockEvent())

  defaultAdminDelayChangeCanceledEvent.parameters = new Array()

  return defaultAdminDelayChangeCanceledEvent
}

export function createDefaultAdminDelayChangeScheduledEvent(
  newDelay: BigInt,
  effectSchedule: BigInt
): DefaultAdminDelayChangeScheduled {
  let defaultAdminDelayChangeScheduledEvent =
    changetype<DefaultAdminDelayChangeScheduled>(newMockEvent())

  defaultAdminDelayChangeScheduledEvent.parameters = new Array()

  defaultAdminDelayChangeScheduledEvent.parameters.push(
    new ethereum.EventParam(
      "newDelay",
      ethereum.Value.fromUnsignedBigInt(newDelay)
    )
  )
  defaultAdminDelayChangeScheduledEvent.parameters.push(
    new ethereum.EventParam(
      "effectSchedule",
      ethereum.Value.fromUnsignedBigInt(effectSchedule)
    )
  )

  return defaultAdminDelayChangeScheduledEvent
}

export function createDefaultAdminTransferCanceledEvent(): DefaultAdminTransferCanceled {
  let defaultAdminTransferCanceledEvent =
    changetype<DefaultAdminTransferCanceled>(newMockEvent())

  defaultAdminTransferCanceledEvent.parameters = new Array()

  return defaultAdminTransferCanceledEvent
}

export function createDefaultAdminTransferScheduledEvent(
  newAdmin: Address,
  acceptSchedule: BigInt
): DefaultAdminTransferScheduled {
  let defaultAdminTransferScheduledEvent =
    changetype<DefaultAdminTransferScheduled>(newMockEvent())

  defaultAdminTransferScheduledEvent.parameters = new Array()

  defaultAdminTransferScheduledEvent.parameters.push(
    new ethereum.EventParam("newAdmin", ethereum.Value.fromAddress(newAdmin))
  )
  defaultAdminTransferScheduledEvent.parameters.push(
    new ethereum.EventParam(
      "acceptSchedule",
      ethereum.Value.fromUnsignedBigInt(acceptSchedule)
    )
  )

  return defaultAdminTransferScheduledEvent
}

export function createLicenceUpdatedEvent(
  account: Address,
  licenceHash: Bytes,
  licenceExpiry: BigInt
): LicenceUpdated {
  let licenceUpdatedEvent = changetype<LicenceUpdated>(newMockEvent())

  licenceUpdatedEvent.parameters = new Array()

  licenceUpdatedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )
  licenceUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "licenceHash",
      ethereum.Value.fromFixedBytes(licenceHash)
    )
  )
  licenceUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "licenceExpiry",
      ethereum.Value.fromUnsignedBigInt(licenceExpiry)
    )
  )

  return licenceUpdatedEvent
}

export function createOrgPayoutSetEvent(
  orgId: Bytes,
  payout: Address
): OrgPayoutSet {
  let orgPayoutSetEvent = changetype<OrgPayoutSet>(newMockEvent())

  orgPayoutSetEvent.parameters = new Array()

  orgPayoutSetEvent.parameters.push(
    new ethereum.EventParam("orgId", ethereum.Value.fromFixedBytes(orgId))
  )
  orgPayoutSetEvent.parameters.push(
    new ethereum.EventParam("payout", ethereum.Value.fromAddress(payout))
  )

  return orgPayoutSetEvent
}

export function createOrgReinstatedEvent(
  orgId: Bytes,
  by: Address,
  reasonHash: Bytes
): OrgReinstated {
  let orgReinstatedEvent = changetype<OrgReinstated>(newMockEvent())

  orgReinstatedEvent.parameters = new Array()

  orgReinstatedEvent.parameters.push(
    new ethereum.EventParam("orgId", ethereum.Value.fromFixedBytes(orgId))
  )
  orgReinstatedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  orgReinstatedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return orgReinstatedEvent
}

export function createOrgSuspendedEvent(
  orgId: Bytes,
  by: Address,
  reasonHash: Bytes
): OrgSuspended {
  let orgSuspendedEvent = changetype<OrgSuspended>(newMockEvent())

  orgSuspendedEvent.parameters = new Array()

  orgSuspendedEvent.parameters.push(
    new ethereum.EventParam("orgId", ethereum.Value.fromFixedBytes(orgId))
  )
  orgSuspendedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  orgSuspendedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return orgSuspendedEvent
}

export function createParticipantOnboardedEvent(
  account: Address,
  role: Bytes,
  orgId: Bytes,
  licenceHash: Bytes,
  licenceExpiry: BigInt
): ParticipantOnboarded {
  let participantOnboardedEvent =
    changetype<ParticipantOnboarded>(newMockEvent())

  participantOnboardedEvent.parameters = new Array()

  participantOnboardedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )
  participantOnboardedEvent.parameters.push(
    new ethereum.EventParam("role", ethereum.Value.fromFixedBytes(role))
  )
  participantOnboardedEvent.parameters.push(
    new ethereum.EventParam("orgId", ethereum.Value.fromFixedBytes(orgId))
  )
  participantOnboardedEvent.parameters.push(
    new ethereum.EventParam(
      "licenceHash",
      ethereum.Value.fromFixedBytes(licenceHash)
    )
  )
  participantOnboardedEvent.parameters.push(
    new ethereum.EventParam(
      "licenceExpiry",
      ethereum.Value.fromUnsignedBigInt(licenceExpiry)
    )
  )

  return participantOnboardedEvent
}

export function createParticipantReinstatedEvent(
  account: Address,
  by: Address,
  reasonHash: Bytes
): ParticipantReinstated {
  let participantReinstatedEvent =
    changetype<ParticipantReinstated>(newMockEvent())

  participantReinstatedEvent.parameters = new Array()

  participantReinstatedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )
  participantReinstatedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  participantReinstatedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return participantReinstatedEvent
}

export function createParticipantRoleChangedEvent(
  account: Address,
  fromRole: Bytes,
  toRole: Bytes
): ParticipantRoleChanged {
  let participantRoleChangedEvent =
    changetype<ParticipantRoleChanged>(newMockEvent())

  participantRoleChangedEvent.parameters = new Array()

  participantRoleChangedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )
  participantRoleChangedEvent.parameters.push(
    new ethereum.EventParam("fromRole", ethereum.Value.fromFixedBytes(fromRole))
  )
  participantRoleChangedEvent.parameters.push(
    new ethereum.EventParam("toRole", ethereum.Value.fromFixedBytes(toRole))
  )

  return participantRoleChangedEvent
}

export function createParticipantRoleSetEvent(
  role: Bytes,
  enabled: boolean
): ParticipantRoleSet {
  let participantRoleSetEvent = changetype<ParticipantRoleSet>(newMockEvent())

  participantRoleSetEvent.parameters = new Array()

  participantRoleSetEvent.parameters.push(
    new ethereum.EventParam("role", ethereum.Value.fromFixedBytes(role))
  )
  participantRoleSetEvent.parameters.push(
    new ethereum.EventParam("enabled", ethereum.Value.fromBoolean(enabled))
  )

  return participantRoleSetEvent
}

export function createParticipantSuspendedEvent(
  account: Address,
  by: Address,
  reasonHash: Bytes
): ParticipantSuspended {
  let participantSuspendedEvent =
    changetype<ParticipantSuspended>(newMockEvent())

  participantSuspendedEvent.parameters = new Array()

  participantSuspendedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )
  participantSuspendedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  participantSuspendedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return participantSuspendedEvent
}

export function createRoleAdminChangedEvent(
  role: Bytes,
  previousAdminRole: Bytes,
  newAdminRole: Bytes
): RoleAdminChanged {
  let roleAdminChangedEvent = changetype<RoleAdminChanged>(newMockEvent())

  roleAdminChangedEvent.parameters = new Array()

  roleAdminChangedEvent.parameters.push(
    new ethereum.EventParam("role", ethereum.Value.fromFixedBytes(role))
  )
  roleAdminChangedEvent.parameters.push(
    new ethereum.EventParam(
      "previousAdminRole",
      ethereum.Value.fromFixedBytes(previousAdminRole)
    )
  )
  roleAdminChangedEvent.parameters.push(
    new ethereum.EventParam(
      "newAdminRole",
      ethereum.Value.fromFixedBytes(newAdminRole)
    )
  )

  return roleAdminChangedEvent
}

export function createRoleAuthoritySetEvent(
  role: Bytes,
  authority: Bytes
): RoleAuthoritySet {
  let roleAuthoritySetEvent = changetype<RoleAuthoritySet>(newMockEvent())

  roleAuthoritySetEvent.parameters = new Array()

  roleAuthoritySetEvent.parameters.push(
    new ethereum.EventParam("role", ethereum.Value.fromFixedBytes(role))
  )
  roleAuthoritySetEvent.parameters.push(
    new ethereum.EventParam(
      "authority",
      ethereum.Value.fromFixedBytes(authority)
    )
  )

  return roleAuthoritySetEvent
}

export function createRoleGrantedEvent(
  role: Bytes,
  account: Address,
  sender: Address
): RoleGranted {
  let roleGrantedEvent = changetype<RoleGranted>(newMockEvent())

  roleGrantedEvent.parameters = new Array()

  roleGrantedEvent.parameters.push(
    new ethereum.EventParam("role", ethereum.Value.fromFixedBytes(role))
  )
  roleGrantedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )
  roleGrantedEvent.parameters.push(
    new ethereum.EventParam("sender", ethereum.Value.fromAddress(sender))
  )

  return roleGrantedEvent
}

export function createRoleRequestApprovedEvent(
  account: Address,
  role: Bytes,
  by: Address,
  decisionHash: Bytes
): RoleRequestApproved {
  let roleRequestApprovedEvent = changetype<RoleRequestApproved>(newMockEvent())

  roleRequestApprovedEvent.parameters = new Array()

  roleRequestApprovedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )
  roleRequestApprovedEvent.parameters.push(
    new ethereum.EventParam("role", ethereum.Value.fromFixedBytes(role))
  )
  roleRequestApprovedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  roleRequestApprovedEvent.parameters.push(
    new ethereum.EventParam(
      "decisionHash",
      ethereum.Value.fromFixedBytes(decisionHash)
    )
  )

  return roleRequestApprovedEvent
}

export function createRoleRequestCancelledEvent(
  account: Address,
  role: Bytes
): RoleRequestCancelled {
  let roleRequestCancelledEvent =
    changetype<RoleRequestCancelled>(newMockEvent())

  roleRequestCancelledEvent.parameters = new Array()

  roleRequestCancelledEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )
  roleRequestCancelledEvent.parameters.push(
    new ethereum.EventParam("role", ethereum.Value.fromFixedBytes(role))
  )

  return roleRequestCancelledEvent
}

export function createRoleRequestRejectedEvent(
  account: Address,
  role: Bytes,
  by: Address,
  reasonHash: Bytes
): RoleRequestRejected {
  let roleRequestRejectedEvent = changetype<RoleRequestRejected>(newMockEvent())

  roleRequestRejectedEvent.parameters = new Array()

  roleRequestRejectedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )
  roleRequestRejectedEvent.parameters.push(
    new ethereum.EventParam("role", ethereum.Value.fromFixedBytes(role))
  )
  roleRequestRejectedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  roleRequestRejectedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return roleRequestRejectedEvent
}

export function createRoleRequestedEvent(
  account: Address,
  role: Bytes,
  authority: Bytes,
  evidenceHash: Bytes
): RoleRequested {
  let roleRequestedEvent = changetype<RoleRequested>(newMockEvent())

  roleRequestedEvent.parameters = new Array()

  roleRequestedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )
  roleRequestedEvent.parameters.push(
    new ethereum.EventParam("role", ethereum.Value.fromFixedBytes(role))
  )
  roleRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "authority",
      ethereum.Value.fromFixedBytes(authority)
    )
  )
  roleRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "evidenceHash",
      ethereum.Value.fromFixedBytes(evidenceHash)
    )
  )

  return roleRequestedEvent
}

export function createRoleRevokedEvent(
  role: Bytes,
  account: Address,
  sender: Address
): RoleRevoked {
  let roleRevokedEvent = changetype<RoleRevoked>(newMockEvent())

  roleRevokedEvent.parameters = new Array()

  roleRevokedEvent.parameters.push(
    new ethereum.EventParam("role", ethereum.Value.fromFixedBytes(role))
  )
  roleRevokedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )
  roleRevokedEvent.parameters.push(
    new ethereum.EventParam("sender", ethereum.Value.fromAddress(sender))
  )

  return roleRevokedEvent
}

export function createRoleRevokedByAuthorityEvent(
  account: Address,
  role: Bytes,
  by: Address,
  reasonHash: Bytes
): RoleRevokedByAuthority {
  let roleRevokedByAuthorityEvent =
    changetype<RoleRevokedByAuthority>(newMockEvent())

  roleRevokedByAuthorityEvent.parameters = new Array()

  roleRevokedByAuthorityEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )
  roleRevokedByAuthorityEvent.parameters.push(
    new ethereum.EventParam("role", ethereum.Value.fromFixedBytes(role))
  )
  roleRevokedByAuthorityEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  roleRevokedByAuthorityEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return roleRevokedByAuthorityEvent
}
