import {
  AvailabilitySet as AvailabilitySetEvent,
  DrawFailed as DrawFailedEvent,
  DrawRequested as DrawRequestedEvent,
  InspectionAssigned as InspectionAssignedEvent,
  InspectionCompleted as InspectionCompletedEvent,
  InspectionDeclined as InspectionDeclinedEvent,
  InspectionWindowSet as InspectionWindowSetEvent,
  InspectorDeployed as InspectorDeployedEvent,
  InspectorRemoved as InspectorRemovedEvent,
  InspectorateSet as InspectorateSetEvent,
  SiteQcSet as SiteQcSetEvent,
  VrfConfigSet as VrfConfigSetEvent,
} from "../generated/InspectionRegistry/InspectionRegistry"
import {
  AvailabilitySet,
  DrawFailed,
  DrawRequested,
  InspectionAssigned,
  InspectionCompleted,
  InspectionDeclined,
  InspectionWindowSet,
  InspectorDeployed,
  InspectorRemoved,
  InspectorateSet,
  SiteQcSet,
  VrfConfigSet,
} from "../generated/schema"
import {
  onAvailabilitySet,
  onInspectionAssigned,
  onInspectionCompleted,
  onInspectionDeclined,
  onInspectorDeployed,
  onInspectorRemoved,
  onInspectorateSet,
} from "./state-oversight"

export function handleAvailabilitySet(event: AvailabilitySetEvent): void {
  let entity = new AvailabilitySet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.inspector = event.params.inspector
  entity.available = event.params.available

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onAvailabilitySet(event.params.inspector, event.params.available, event.block.timestamp)
}

export function handleDrawFailed(event: DrawFailedEvent): void {
  let entity = new DrawFailed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.requestId = event.params.requestId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleDrawRequested(event: DrawRequestedEvent): void {
  let entity = new DrawRequested(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.requestId = event.params.requestId
  entity.requestedBy = event.params.requestedBy

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleInspectionAssigned(event: InspectionAssignedEvent): void {
  let entity = new InspectionAssigned(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.inspector = event.params.inspector
  entity.requestedBy = event.params.requestedBy
  entity.coverage = event.params.coverage
  entity.dueBy = event.params.dueBy
  entity.round = event.params.round

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onInspectionAssigned(event.params.tokenId, event.params.inspector, event.params.requestedBy, event.params.coverage, event.params.dueBy, event.params.round, event.block.timestamp)
}

export function handleInspectionCompleted(
  event: InspectionCompletedEvent,
): void {
  let entity = new InspectionCompleted(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.inspector = event.params.inspector
  entity.round = event.params.round

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onInspectionCompleted(event.params.tokenId, event.params.inspector, event.params.round, event.block.timestamp)
}

export function handleInspectionDeclined(event: InspectionDeclinedEvent): void {
  let entity = new InspectionDeclined(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.inspector = event.params.inspector
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onInspectionDeclined(event.params.tokenId, event.params.inspector, event.params.reasonHash, event.block.timestamp)
}

export function handleInspectionWindowSet(
  event: InspectionWindowSetEvent,
): void {
  let entity = new InspectionWindowSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.inspectionWindow = event.params.inspectionWindow

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleInspectorDeployed(event: InspectorDeployedEvent): void {
  let entity = new InspectorDeployed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.inspector = event.params.inspector
  entity.inspectorateOrg = event.params.inspectorateOrg
  entity.coverage = event.params.coverage
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onInspectorDeployed(event.params.inspector, event.params.inspectorateOrg, event.params.coverage, event.block.timestamp)
}

export function handleInspectorRemoved(event: InspectorRemovedEvent): void {
  let entity = new InspectorRemoved(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.inspector = event.params.inspector
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onInspectorRemoved(event.params.inspector, event.params.reasonHash, event.block.timestamp)
}

export function handleInspectorateSet(event: InspectorateSetEvent): void {
  let entity = new InspectorateSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.orgId = event.params.orgId
  entity.kind = event.params.kind
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onInspectorateSet(event.params.orgId, event.params.kind, event.block.timestamp)
}

export function handleSiteQcSet(event: SiteQcSetEvent): void {
  let entity = new SiteQcSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.qc = event.params.qc

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleVrfConfigSet(event: VrfConfigSetEvent): void {
  let entity = new VrfConfigSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.coordinator = event.params.coordinator
  entity.keyHash = event.params.keyHash
  entity.subId = event.params.subId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}
