import {
  MaxSilenceSet as MaxSilenceSetEvent,
  PositionReported as PositionReportedEvent,
  RouteDeviationReported as RouteDeviationReportedEvent,
  TamperAlert as TamperAlertEvent,
  TrackerActiveSet as TrackerActiveSetEvent,
  TrackerAttached as TrackerAttachedEvent,
  TrackerDetached as TrackerDetachedEvent,
  TrackerRegistered as TrackerRegisteredEvent,
} from "../generated/CargoTracker/CargoTracker"
import {
  MaxSilenceSet,
  PositionReported,
  RouteDeviationReported,
  TamperAlert,
  TrackerActiveSet,
  TrackerAttached,
  TrackerDetached,
  TrackerRegistered,
} from "../generated/schema"

export function handleMaxSilenceSet(event: MaxSilenceSetEvent): void {
  let entity = new MaxSilenceSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.maxSilence = event.params.maxSilence

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handlePositionReported(event: PositionReportedEvent): void {
  let entity = new PositionReported(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.shipmentId = event.params.shipmentId
  entity.trackerId = event.params.trackerId
  entity.latE6 = event.params.latE6
  entity.lonE6 = event.params.lonE6
  entity.recordedAt = event.params.recordedAt
  entity.alerts = event.params.alerts

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleRouteDeviationReported(
  event: RouteDeviationReportedEvent,
): void {
  let entity = new RouteDeviationReported(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.shipmentId = event.params.shipmentId
  entity.oracle = event.params.oracle
  entity.evidenceHash = event.params.evidenceHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleTamperAlert(event: TamperAlertEvent): void {
  let entity = new TamperAlert(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.shipmentId = event.params.shipmentId
  entity.trackerId = event.params.trackerId
  entity.recordedAt = event.params.recordedAt

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleTrackerActiveSet(event: TrackerActiveSetEvent): void {
  let entity = new TrackerActiveSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.trackerId = event.params.trackerId
  entity.active = event.params.active

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleTrackerAttached(event: TrackerAttachedEvent): void {
  let entity = new TrackerAttached(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.shipmentId = event.params.shipmentId
  entity.trackerId = event.params.trackerId
  entity.sealId = event.params.sealId
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleTrackerDetached(event: TrackerDetachedEvent): void {
  let entity = new TrackerDetached(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.shipmentId = event.params.shipmentId
  entity.trackerId = event.params.trackerId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleTrackerRegistered(event: TrackerRegisteredEvent): void {
  let entity = new TrackerRegistered(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.trackerId = event.params.trackerId
  entity.device = event.params.device

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}
