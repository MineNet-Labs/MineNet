import { newMockEvent } from "matchstick-as"
import { ethereum, Address, BigInt, Bytes } from "@graphprotocol/graph-ts"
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
  Unpaused
} from "../generated/LotPassport/LotPassport"

export function createApprovalEvent(
  owner: Address,
  approved: Address,
  tokenId: BigInt
): Approval {
  let approvalEvent = changetype<Approval>(newMockEvent())

  approvalEvent.parameters = new Array()

  approvalEvent.parameters.push(
    new ethereum.EventParam("owner", ethereum.Value.fromAddress(owner))
  )
  approvalEvent.parameters.push(
    new ethereum.EventParam("approved", ethereum.Value.fromAddress(approved))
  )
  approvalEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )

  return approvalEvent
}

export function createApprovalForAllEvent(
  owner: Address,
  operator: Address,
  approved: boolean
): ApprovalForAll {
  let approvalForAllEvent = changetype<ApprovalForAll>(newMockEvent())

  approvalForAllEvent.parameters = new Array()

  approvalForAllEvent.parameters.push(
    new ethereum.EventParam("owner", ethereum.Value.fromAddress(owner))
  )
  approvalForAllEvent.parameters.push(
    new ethereum.EventParam("operator", ethereum.Value.fromAddress(operator))
  )
  approvalForAllEvent.parameters.push(
    new ethereum.EventParam("approved", ethereum.Value.fromBoolean(approved))
  )

  return approvalForAllEvent
}

export function createCustodyChangedEvent(
  tokenId: BigInt,
  from: Address,
  to: Address
): CustodyChanged {
  let custodyChangedEvent = changetype<CustodyChanged>(newMockEvent())

  custodyChangedEvent.parameters = new Array()

  custodyChangedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  custodyChangedEvent.parameters.push(
    new ethereum.EventParam("from", ethereum.Value.fromAddress(from))
  )
  custodyChangedEvent.parameters.push(
    new ethereum.EventParam("to", ethereum.Value.fromAddress(to))
  )

  return custodyChangedEvent
}

export function createEscrowLockChangedEvent(
  tokenId: BigInt,
  locked: boolean
): EscrowLockChanged {
  let escrowLockChangedEvent = changetype<EscrowLockChanged>(newMockEvent())

  escrowLockChangedEvent.parameters = new Array()

  escrowLockChangedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  escrowLockChangedEvent.parameters.push(
    new ethereum.EventParam("locked", ethereum.Value.fromBoolean(locked))
  )

  return escrowLockChangedEvent
}

export function createEscrowSetEvent(escrow: Address): EscrowSet {
  let escrowSetEvent = changetype<EscrowSet>(newMockEvent())

  escrowSetEvent.parameters = new Array()

  escrowSetEvent.parameters.push(
    new ethereum.EventParam("escrow", ethereum.Value.fromAddress(escrow))
  )

  return escrowSetEvent
}

export function createFinancingSetEvent(financing: Address): FinancingSet {
  let financingSetEvent = changetype<FinancingSet>(newMockEvent())

  financingSetEvent.parameters = new Array()

  financingSetEvent.parameters.push(
    new ethereum.EventParam("financing", ethereum.Value.fromAddress(financing))
  )

  return financingSetEvent
}

export function createFlagRaisedEvent(
  flagId: BigInt,
  tokenId: BigInt,
  raisedBy: Address,
  evidenceHash: Bytes
): FlagRaised {
  let flagRaisedEvent = changetype<FlagRaised>(newMockEvent())

  flagRaisedEvent.parameters = new Array()

  flagRaisedEvent.parameters.push(
    new ethereum.EventParam("flagId", ethereum.Value.fromUnsignedBigInt(flagId))
  )
  flagRaisedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  flagRaisedEvent.parameters.push(
    new ethereum.EventParam("raisedBy", ethereum.Value.fromAddress(raisedBy))
  )
  flagRaisedEvent.parameters.push(
    new ethereum.EventParam(
      "evidenceHash",
      ethereum.Value.fromFixedBytes(evidenceHash)
    )
  )

  return flagRaisedEvent
}

export function createFlagResolvedEvent(
  flagId: BigInt,
  tokenId: BigInt,
  status: i32,
  resolutionHash: Bytes
): FlagResolved {
  let flagResolvedEvent = changetype<FlagResolved>(newMockEvent())

  flagResolvedEvent.parameters = new Array()

  flagResolvedEvent.parameters.push(
    new ethereum.EventParam("flagId", ethereum.Value.fromUnsignedBigInt(flagId))
  )
  flagResolvedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  flagResolvedEvent.parameters.push(
    new ethereum.EventParam(
      "status",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(status))
    )
  )
  flagResolvedEvent.parameters.push(
    new ethereum.EventParam(
      "resolutionHash",
      ethereum.Value.fromFixedBytes(resolutionHash)
    )
  )

  return flagResolvedEvent
}

export function createInspectionRegistrySetEvent(
  inspectionRegistry: Address
): InspectionRegistrySet {
  let inspectionRegistrySetEvent =
    changetype<InspectionRegistrySet>(newMockEvent())

  inspectionRegistrySetEvent.parameters = new Array()

  inspectionRegistrySetEvent.parameters.push(
    new ethereum.EventParam(
      "inspectionRegistry",
      ethereum.Value.fromAddress(inspectionRegistry)
    )
  )

  return inspectionRegistrySetEvent
}

export function createLockerSetEvent(
  locker: Address,
  enabled: boolean
): LockerSet {
  let lockerSetEvent = changetype<LockerSet>(newMockEvent())

  lockerSetEvent.parameters = new Array()

  lockerSetEvent.parameters.push(
    new ethereum.EventParam("locker", ethereum.Value.fromAddress(locker))
  )
  lockerSetEvent.parameters.push(
    new ethereum.EventParam("enabled", ethereum.Value.fromBoolean(enabled))
  )

  return lockerSetEvent
}

export function createLotRegisteredEvent(
  tokenId: BigInt,
  lotId: Bytes,
  miner: Address,
  quantity: BigInt
): LotRegistered {
  let lotRegisteredEvent = changetype<LotRegistered>(newMockEvent())

  lotRegisteredEvent.parameters = new Array()

  lotRegisteredEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  lotRegisteredEvent.parameters.push(
    new ethereum.EventParam("lotId", ethereum.Value.fromFixedBytes(lotId))
  )
  lotRegisteredEvent.parameters.push(
    new ethereum.EventParam("miner", ethereum.Value.fromAddress(miner))
  )
  lotRegisteredEvent.parameters.push(
    new ethereum.EventParam(
      "quantity",
      ethereum.Value.fromUnsignedBigInt(quantity)
    )
  )

  return lotRegisteredEvent
}

export function createLotSiteRecordedEvent(
  tokenId: BigInt,
  siteId: BigInt
): LotSiteRecorded {
  let lotSiteRecordedEvent = changetype<LotSiteRecorded>(newMockEvent())

  lotSiteRecordedEvent.parameters = new Array()

  lotSiteRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  lotSiteRecordedEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )

  return lotSiteRecordedEvent
}

export function createLotStatusChangedEvent(
  tokenId: BigInt,
  status: i32
): LotStatusChanged {
  let lotStatusChangedEvent = changetype<LotStatusChanged>(newMockEvent())

  lotStatusChangedEvent.parameters = new Array()

  lotStatusChangedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  lotStatusChangedEvent.parameters.push(
    new ethereum.EventParam(
      "status",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(status))
    )
  )

  return lotStatusChangedEvent
}

export function createModuleSetEvent(
  module: Address,
  enabled: boolean
): ModuleSet {
  let moduleSetEvent = changetype<ModuleSet>(newMockEvent())

  moduleSetEvent.parameters = new Array()

  moduleSetEvent.parameters.push(
    new ethereum.EventParam("module", ethereum.Value.fromAddress(module))
  )
  moduleSetEvent.parameters.push(
    new ethereum.EventParam("enabled", ethereum.Value.fromBoolean(enabled))
  )

  return moduleSetEvent
}

export function createPassportEventRecordedEvent(
  tokenId: BigInt,
  index: BigInt,
  eventType: i32,
  actor: Address,
  counterparty: Address,
  dataHash: Bytes,
  corrects: BigInt
): PassportEventRecorded {
  let passportEventRecordedEvent =
    changetype<PassportEventRecorded>(newMockEvent())

  passportEventRecordedEvent.parameters = new Array()

  passportEventRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  passportEventRecordedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  passportEventRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "eventType",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(eventType))
    )
  )
  passportEventRecordedEvent.parameters.push(
    new ethereum.EventParam("actor", ethereum.Value.fromAddress(actor))
  )
  passportEventRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "counterparty",
      ethereum.Value.fromAddress(counterparty)
    )
  )
  passportEventRecordedEvent.parameters.push(
    new ethereum.EventParam("dataHash", ethereum.Value.fromFixedBytes(dataHash))
  )
  passportEventRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "corrects",
      ethereum.Value.fromUnsignedBigInt(corrects)
    )
  )

  return passportEventRecordedEvent
}

export function createPausedEvent(account: Address): Paused {
  let pausedEvent = changetype<Paused>(newMockEvent())

  pausedEvent.parameters = new Array()

  pausedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )

  return pausedEvent
}

export function createSiteRegistrySetEvent(
  siteRegistry: Address
): SiteRegistrySet {
  let siteRegistrySetEvent = changetype<SiteRegistrySet>(newMockEvent())

  siteRegistrySetEvent.parameters = new Array()

  siteRegistrySetEvent.parameters.push(
    new ethereum.EventParam(
      "siteRegistry",
      ethereum.Value.fromAddress(siteRegistry)
    )
  )

  return siteRegistrySetEvent
}

export function createTransferEvent(
  from: Address,
  to: Address,
  tokenId: BigInt
): Transfer {
  let transferEvent = changetype<Transfer>(newMockEvent())

  transferEvent.parameters = new Array()

  transferEvent.parameters.push(
    new ethereum.EventParam("from", ethereum.Value.fromAddress(from))
  )
  transferEvent.parameters.push(
    new ethereum.EventParam("to", ethereum.Value.fromAddress(to))
  )
  transferEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )

  return transferEvent
}

export function createUnpausedEvent(account: Address): Unpaused {
  let unpausedEvent = changetype<Unpaused>(newMockEvent())

  unpausedEvent.parameters = new Array()

  unpausedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )

  return unpausedEvent
}
