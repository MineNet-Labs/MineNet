import {
  Approval as ApprovalEvent,
  ApprovalForAll as ApprovalForAllEvent,
  CustodyChanged as CustodyChangedEvent,
  EscrowLockChanged as EscrowLockChangedEvent,
  EscrowSet as EscrowSetEvent,
  FinancingSet as FinancingSetEvent,
  FlagRaised as FlagRaisedEvent,
  FlagResolved as FlagResolvedEvent,
  InspectionRegistrySet as InspectionRegistrySetEvent,
  LockerSet as LockerSetEvent,
  LotRegistered as LotRegisteredEvent,
  LotSiteRecorded as LotSiteRecordedEvent,
  LotStatusChanged as LotStatusChangedEvent,
  ModuleSet as ModuleSetEvent,
  PassportEventRecorded as PassportEventRecordedEvent,
  Paused as PausedEvent,
  SiteRegistrySet as SiteRegistrySetEvent,
  Transfer as TransferEvent,
  Unpaused as UnpausedEvent,
} from "../generated/LotPassport/LotPassport"
import {
  Approval,
  ApprovalForAll,
  CustodyChanged,
  EscrowLockChanged,
  EscrowSet,
  FinancingSet,
  FlagRaised,
  FlagResolved,
  InspectionRegistrySet,
  LockerSet,
  LotRegistered,
  LotSiteRecorded,
  LotStatusChanged,
  ModuleSet,
  PassportEventRecorded,
  Paused,
  SiteRegistrySet,
  Transfer,
  Unpaused,
} from "../generated/schema"
import {
  onCustodyChanged,
  onEscrowLockChanged,
  onFlagRaised,
  onFlagResolved,
  onLotRegistered,
  onLotSiteRecorded,
  onLotStatusChanged,
  onLotTransfer,
  onPassportEvent,
} from "./state"

export function handleApproval(event: ApprovalEvent): void {
  let entity = new Approval(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.owner = event.params.owner
  entity.approved = event.params.approved
  entity.tokenId = event.params.tokenId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleApprovalForAll(event: ApprovalForAllEvent): void {
  let entity = new ApprovalForAll(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.owner = event.params.owner
  entity.operator = event.params.operator
  entity.approved = event.params.approved

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleCustodyChanged(event: CustodyChangedEvent): void {
  let entity = new CustodyChanged(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.from = event.params.from
  entity.to = event.params.to

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onCustodyChanged(event.address, event.params.tokenId, event.params.to, event.block.timestamp)
}

export function handleEscrowLockChanged(event: EscrowLockChangedEvent): void {
  let entity = new EscrowLockChanged(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.locked = event.params.locked

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onEscrowLockChanged(event.address, event.params.tokenId, event.params.locked, event.block.timestamp)
}

export function handleEscrowSet(event: EscrowSetEvent): void {
  let entity = new EscrowSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.escrow = event.params.escrow

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleFinancingSet(event: FinancingSetEvent): void {
  let entity = new FinancingSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.financing = event.params.financing

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleFlagRaised(event: FlagRaisedEvent): void {
  let entity = new FlagRaised(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.flagId = event.params.flagId
  entity.tokenId = event.params.tokenId
  entity.raisedBy = event.params.raisedBy
  entity.evidenceHash = event.params.evidenceHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onFlagRaised(event.address, event.params.flagId, event.params.tokenId, event.params.raisedBy, event.params.evidenceHash, event.block.timestamp)
}

export function handleFlagResolved(event: FlagResolvedEvent): void {
  let entity = new FlagResolved(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.flagId = event.params.flagId
  entity.tokenId = event.params.tokenId
  entity.status = event.params.status
  entity.resolutionHash = event.params.resolutionHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onFlagResolved(event.address, event.params.flagId, event.params.tokenId, event.params.status, event.params.resolutionHash, event.block.timestamp)
}

export function handleInspectionRegistrySet(
  event: InspectionRegistrySetEvent,
): void {
  let entity = new InspectionRegistrySet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.inspectionRegistry = event.params.inspectionRegistry

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleLockerSet(event: LockerSetEvent): void {
  let entity = new LockerSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.locker = event.params.locker
  entity.enabled = event.params.enabled

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleLotRegistered(event: LotRegisteredEvent): void {
  let entity = new LotRegistered(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.lotId = event.params.lotId
  entity.miner = event.params.miner
  entity.quantity = event.params.quantity

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onLotRegistered(event.address, event.params.tokenId, event.params.lotId, event.params.miner, event.params.quantity, event.block.timestamp)
}

export function handleLotSiteRecorded(event: LotSiteRecordedEvent): void {
  let entity = new LotSiteRecorded(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.siteId = event.params.siteId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onLotSiteRecorded(event.address, event.params.tokenId, event.params.siteId, event.block.timestamp)
}

export function handleLotStatusChanged(event: LotStatusChangedEvent): void {
  let entity = new LotStatusChanged(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.status = event.params.status

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onLotStatusChanged(event.address, event.params.tokenId, event.params.status, event.block.timestamp)
}

export function handleModuleSet(event: ModuleSetEvent): void {
  let entity = new ModuleSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.module = event.params.module
  entity.enabled = event.params.enabled

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handlePassportEventRecorded(
  event: PassportEventRecordedEvent,
): void {
  let entity = new PassportEventRecorded(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.index = event.params.index
  entity.eventType = event.params.eventType
  entity.actor = event.params.actor
  entity.counterparty = event.params.counterparty
  entity.dataHash = event.params.dataHash
  entity.corrects = event.params.corrects

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onPassportEvent(event.address, event.params.tokenId, event.params.index, event.params.eventType, event.params.actor, event.params.counterparty, event.params.dataHash, event.params.corrects, event)
}

export function handlePaused(event: PausedEvent): void {
  let entity = new Paused(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.account = event.params.account

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleSiteRegistrySet(event: SiteRegistrySetEvent): void {
  let entity = new SiteRegistrySet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.siteRegistry = event.params.siteRegistry

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleTransfer(event: TransferEvent): void {
  let entity = new Transfer(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.from = event.params.from
  entity.to = event.params.to
  entity.tokenId = event.params.tokenId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onLotTransfer(event.address, event.params.tokenId, event.params.to, event.block.timestamp)
}

export function handleUnpaused(event: UnpausedEvent): void {
  let entity = new Unpaused(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.account = event.params.account

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}
