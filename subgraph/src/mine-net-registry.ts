import {
  ActionRolesSet as ActionRolesSetEvent,
  CompanyRegistered as CompanyRegisteredEvent,
  DefaultAdminDelayChangeCanceled as DefaultAdminDelayChangeCanceledEvent,
  DefaultAdminDelayChangeScheduled as DefaultAdminDelayChangeScheduledEvent,
  DefaultAdminTransferCanceled as DefaultAdminTransferCanceledEvent,
  DefaultAdminTransferScheduled as DefaultAdminTransferScheduledEvent,
  LicenceUpdated as LicenceUpdatedEvent,
  OrgPayoutSet as OrgPayoutSetEvent,
  OrgReinstated as OrgReinstatedEvent,
  OrgSuspended as OrgSuspendedEvent,
  ParticipantOnboarded as ParticipantOnboardedEvent,
  ParticipantReinstated as ParticipantReinstatedEvent,
  ParticipantRoleChanged as ParticipantRoleChangedEvent,
  ParticipantRoleSet as ParticipantRoleSetEvent,
  ParticipantSuspended as ParticipantSuspendedEvent,
  RoleAdminChanged as RoleAdminChangedEvent,
  RoleAuthoritySet as RoleAuthoritySetEvent,
  RoleGranted as RoleGrantedEvent,
  RoleRequestApproved as RoleRequestApprovedEvent,
  RoleRequestCancelled as RoleRequestCancelledEvent,
  RoleRequestRejected as RoleRequestRejectedEvent,
  RoleRequested as RoleRequestedEvent,
  RoleRevoked as RoleRevokedEvent,
  RoleRevokedByAuthority as RoleRevokedByAuthorityEvent
} from "../generated/MineNetRegistry/MineNetRegistry"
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
} from "../generated/schema"
import {
  decideRoleRequest,
  grantRole,
  onCompanyRegistered,
  onParticipantOnboarded,
  onRoleRequested,
  revokeRole,
  setAccountLicence,
  setAccountSuspended,
  setOrganizationPayout,
  setOrganizationSuspended,
} from "./state"

export function handleActionRolesSet(event: ActionRolesSetEvent): void {
  let entity = new ActionRolesSet(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.action = event.params.action
  entity.roles = event.params.roles

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleCompanyRegistered(event: CompanyRegisteredEvent): void {
  let entity = new CompanyRegistered(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.orgId = event.params.orgId
  entity.account = event.params.account
  entity.role = event.params.role
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onCompanyRegistered(event.params.orgId, event.params.account, event.params.role, event.block.timestamp)
}

export function handleDefaultAdminDelayChangeCanceled(
  event: DefaultAdminDelayChangeCanceledEvent
): void {
  let entity = new DefaultAdminDelayChangeCanceled(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleDefaultAdminDelayChangeScheduled(
  event: DefaultAdminDelayChangeScheduledEvent
): void {
  let entity = new DefaultAdminDelayChangeScheduled(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.newDelay = event.params.newDelay
  entity.effectSchedule = event.params.effectSchedule

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleDefaultAdminTransferCanceled(
  event: DefaultAdminTransferCanceledEvent
): void {
  let entity = new DefaultAdminTransferCanceled(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleDefaultAdminTransferScheduled(
  event: DefaultAdminTransferScheduledEvent
): void {
  let entity = new DefaultAdminTransferScheduled(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.newAdmin = event.params.newAdmin
  entity.acceptSchedule = event.params.acceptSchedule

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleLicenceUpdated(event: LicenceUpdatedEvent): void {
  let entity = new LicenceUpdated(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.account = event.params.account
  entity.licenceHash = event.params.licenceHash
  entity.licenceExpiry = event.params.licenceExpiry

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  setAccountLicence(event.params.account, event.params.licenceHash, event.params.licenceExpiry, event.block.timestamp)
}

export function handleOrgPayoutSet(event: OrgPayoutSetEvent): void {
  let entity = new OrgPayoutSet(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.orgId = event.params.orgId
  entity.payout = event.params.payout

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  setOrganizationPayout(event.params.orgId, event.params.payout, event.block.timestamp)
}

export function handleOrgReinstated(event: OrgReinstatedEvent): void {
  let entity = new OrgReinstated(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.orgId = event.params.orgId
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  setOrganizationSuspended(event.params.orgId, false, event.block.timestamp)
}

export function handleOrgSuspended(event: OrgSuspendedEvent): void {
  let entity = new OrgSuspended(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.orgId = event.params.orgId
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  setOrganizationSuspended(event.params.orgId, true, event.block.timestamp)
}

export function handleParticipantOnboarded(
  event: ParticipantOnboardedEvent
): void {
  let entity = new ParticipantOnboarded(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.account = event.params.account
  entity.role = event.params.role
  entity.orgId = event.params.orgId
  entity.licenceHash = event.params.licenceHash
  entity.licenceExpiry = event.params.licenceExpiry

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onParticipantOnboarded(event.params.account, event.params.orgId, event.params.licenceHash, event.params.licenceExpiry, event.block.timestamp)
}

export function handleParticipantReinstated(
  event: ParticipantReinstatedEvent
): void {
  let entity = new ParticipantReinstated(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.account = event.params.account
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  setAccountSuspended(event.params.account, false, event.block.timestamp)
}

export function handleParticipantRoleChanged(
  event: ParticipantRoleChangedEvent
): void {
  let entity = new ParticipantRoleChanged(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.account = event.params.account
  entity.fromRole = event.params.fromRole
  entity.toRole = event.params.toRole

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleParticipantRoleSet(event: ParticipantRoleSetEvent): void {
  let entity = new ParticipantRoleSet(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.role = event.params.role
  entity.enabled = event.params.enabled

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleParticipantSuspended(
  event: ParticipantSuspendedEvent
): void {
  let entity = new ParticipantSuspended(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.account = event.params.account
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  setAccountSuspended(event.params.account, true, event.block.timestamp)
}

export function handleRoleAdminChanged(event: RoleAdminChangedEvent): void {
  let entity = new RoleAdminChanged(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.role = event.params.role
  entity.previousAdminRole = event.params.previousAdminRole
  entity.newAdminRole = event.params.newAdminRole

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleRoleAuthoritySet(event: RoleAuthoritySetEvent): void {
  let entity = new RoleAuthoritySet(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.role = event.params.role
  entity.authority = event.params.authority

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleRoleGranted(event: RoleGrantedEvent): void {
  let entity = new RoleGranted(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.role = event.params.role
  entity.account = event.params.account
  entity.sender = event.params.sender

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  grantRole(event.params.account, event.params.role, event.block.timestamp)
}

export function handleRoleRequestApproved(
  event: RoleRequestApprovedEvent
): void {
  let entity = new RoleRequestApproved(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.account = event.params.account
  entity.role = event.params.role
  entity.by = event.params.by
  entity.decisionHash = event.params.decisionHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  decideRoleRequest(event.params.account, event.params.role, "APPROVED", event.params.by, event.params.decisionHash, event.block.timestamp)
}

export function handleRoleRequestCancelled(
  event: RoleRequestCancelledEvent
): void {
  let entity = new RoleRequestCancelled(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.account = event.params.account
  entity.role = event.params.role

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  decideRoleRequest(event.params.account, event.params.role, "CANCELLED", null, null, event.block.timestamp)
}

export function handleRoleRequestRejected(
  event: RoleRequestRejectedEvent
): void {
  let entity = new RoleRequestRejected(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.account = event.params.account
  entity.role = event.params.role
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  decideRoleRequest(event.params.account, event.params.role, "REJECTED", event.params.by, event.params.reasonHash, event.block.timestamp)
}

export function handleRoleRequested(event: RoleRequestedEvent): void {
  let entity = new RoleRequested(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.account = event.params.account
  entity.role = event.params.role
  entity.authority = event.params.authority
  entity.evidenceHash = event.params.evidenceHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onRoleRequested(event.params.account, event.params.role, event.params.authority, event.params.evidenceHash, event.block.timestamp)
}

export function handleRoleRevoked(event: RoleRevokedEvent): void {
  let entity = new RoleRevoked(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.role = event.params.role
  entity.account = event.params.account
  entity.sender = event.params.sender

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  revokeRole(event.params.account, event.params.role, event.block.timestamp)
}

export function handleRoleRevokedByAuthority(
  event: RoleRevokedByAuthorityEvent
): void {
  let entity = new RoleRevokedByAuthority(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.account = event.params.account
  entity.role = event.params.role
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}
