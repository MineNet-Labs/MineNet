import { newMockEvent } from "matchstick-as"
import { ethereum, BigInt, Bytes, Address } from "@graphprotocol/graph-ts"
import {
  MaxSilenceSet,
  PositionReported,
  RouteDeviationReported,
  TamperAlert,
  TrackerActiveSet,
  TrackerAttached,
  TrackerDetached,
  TrackerRegistered
} from "../generated/CargoTracker/CargoTracker"

export function createMaxSilenceSetEvent(maxSilence: BigInt): MaxSilenceSet {
  let maxSilenceSetEvent = changetype<MaxSilenceSet>(newMockEvent())

  maxSilenceSetEvent.parameters = new Array()

  maxSilenceSetEvent.parameters.push(
    new ethereum.EventParam(
      "maxSilence",
      ethereum.Value.fromUnsignedBigInt(maxSilence)
    )
  )

  return maxSilenceSetEvent
}

export function createPositionReportedEvent(
  shipmentId: BigInt,
  trackerId: Bytes,
  latE6: i32,
  lonE6: i32,
  recordedAt: BigInt,
  alerts: i32
): PositionReported {
  let positionReportedEvent = changetype<PositionReported>(newMockEvent())

  positionReportedEvent.parameters = new Array()

  positionReportedEvent.parameters.push(
    new ethereum.EventParam(
      "shipmentId",
      ethereum.Value.fromUnsignedBigInt(shipmentId)
    )
  )
  positionReportedEvent.parameters.push(
    new ethereum.EventParam(
      "trackerId",
      ethereum.Value.fromFixedBytes(trackerId)
    )
  )
  positionReportedEvent.parameters.push(
    new ethereum.EventParam("latE6", ethereum.Value.fromI32(latE6))
  )
  positionReportedEvent.parameters.push(
    new ethereum.EventParam("lonE6", ethereum.Value.fromI32(lonE6))
  )
  positionReportedEvent.parameters.push(
    new ethereum.EventParam(
      "recordedAt",
      ethereum.Value.fromUnsignedBigInt(recordedAt)
    )
  )
  positionReportedEvent.parameters.push(
    new ethereum.EventParam(
      "alerts",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(alerts))
    )
  )

  return positionReportedEvent
}

export function createRouteDeviationReportedEvent(
  shipmentId: BigInt,
  oracle: Address,
  evidenceHash: Bytes
): RouteDeviationReported {
  let routeDeviationReportedEvent =
    changetype<RouteDeviationReported>(newMockEvent())

  routeDeviationReportedEvent.parameters = new Array()

  routeDeviationReportedEvent.parameters.push(
    new ethereum.EventParam(
      "shipmentId",
      ethereum.Value.fromUnsignedBigInt(shipmentId)
    )
  )
  routeDeviationReportedEvent.parameters.push(
    new ethereum.EventParam("oracle", ethereum.Value.fromAddress(oracle))
  )
  routeDeviationReportedEvent.parameters.push(
    new ethereum.EventParam(
      "evidenceHash",
      ethereum.Value.fromFixedBytes(evidenceHash)
    )
  )

  return routeDeviationReportedEvent
}

export function createTamperAlertEvent(
  shipmentId: BigInt,
  trackerId: Bytes,
  recordedAt: BigInt
): TamperAlert {
  let tamperAlertEvent = changetype<TamperAlert>(newMockEvent())

  tamperAlertEvent.parameters = new Array()

  tamperAlertEvent.parameters.push(
    new ethereum.EventParam(
      "shipmentId",
      ethereum.Value.fromUnsignedBigInt(shipmentId)
    )
  )
  tamperAlertEvent.parameters.push(
    new ethereum.EventParam(
      "trackerId",
      ethereum.Value.fromFixedBytes(trackerId)
    )
  )
  tamperAlertEvent.parameters.push(
    new ethereum.EventParam(
      "recordedAt",
      ethereum.Value.fromUnsignedBigInt(recordedAt)
    )
  )

  return tamperAlertEvent
}

export function createTrackerActiveSetEvent(
  trackerId: Bytes,
  active: boolean
): TrackerActiveSet {
  let trackerActiveSetEvent = changetype<TrackerActiveSet>(newMockEvent())

  trackerActiveSetEvent.parameters = new Array()

  trackerActiveSetEvent.parameters.push(
    new ethereum.EventParam(
      "trackerId",
      ethereum.Value.fromFixedBytes(trackerId)
    )
  )
  trackerActiveSetEvent.parameters.push(
    new ethereum.EventParam("active", ethereum.Value.fromBoolean(active))
  )

  return trackerActiveSetEvent
}

export function createTrackerAttachedEvent(
  shipmentId: BigInt,
  trackerId: Bytes,
  sealId: Bytes,
  by: Address
): TrackerAttached {
  let trackerAttachedEvent = changetype<TrackerAttached>(newMockEvent())

  trackerAttachedEvent.parameters = new Array()

  trackerAttachedEvent.parameters.push(
    new ethereum.EventParam(
      "shipmentId",
      ethereum.Value.fromUnsignedBigInt(shipmentId)
    )
  )
  trackerAttachedEvent.parameters.push(
    new ethereum.EventParam(
      "trackerId",
      ethereum.Value.fromFixedBytes(trackerId)
    )
  )
  trackerAttachedEvent.parameters.push(
    new ethereum.EventParam("sealId", ethereum.Value.fromFixedBytes(sealId))
  )
  trackerAttachedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return trackerAttachedEvent
}

export function createTrackerDetachedEvent(
  shipmentId: BigInt,
  trackerId: Bytes
): TrackerDetached {
  let trackerDetachedEvent = changetype<TrackerDetached>(newMockEvent())

  trackerDetachedEvent.parameters = new Array()

  trackerDetachedEvent.parameters.push(
    new ethereum.EventParam(
      "shipmentId",
      ethereum.Value.fromUnsignedBigInt(shipmentId)
    )
  )
  trackerDetachedEvent.parameters.push(
    new ethereum.EventParam(
      "trackerId",
      ethereum.Value.fromFixedBytes(trackerId)
    )
  )

  return trackerDetachedEvent
}

export function createTrackerRegisteredEvent(
  trackerId: Bytes,
  device: Address
): TrackerRegistered {
  let trackerRegisteredEvent = changetype<TrackerRegistered>(newMockEvent())

  trackerRegisteredEvent.parameters = new Array()

  trackerRegisteredEvent.parameters.push(
    new ethereum.EventParam(
      "trackerId",
      ethereum.Value.fromFixedBytes(trackerId)
    )
  )
  trackerRegisteredEvent.parameters.push(
    new ethereum.EventParam("device", ethereum.Value.fromAddress(device))
  )

  return trackerRegisteredEvent
}
