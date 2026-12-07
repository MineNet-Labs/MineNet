import { newMockEvent } from "matchstick-as"
import { ethereum, BigInt, Address, Bytes } from "@graphprotocol/graph-ts"
import {
  CheckpointRecorded,
  Dispatched,
  EtaUpdated,
  ExceptionReported,
  HoldChoiceMade,
  HoldResolved,
  ReceiverNamed,
  ShipmentArrived,
  ShipmentCancelled,
  ShipmentCreated,
  ShipmentDelivered,
  ShipmentPickedUp,
  StaffDirectorySet
} from "../generated/DeliveryManager/DeliveryManager"

export function createCheckpointRecordedEvent(
  shipmentId: BigInt,
  reporter: Address,
  locationHash: Bytes,
  dataHash: Bytes,
  at: BigInt
): CheckpointRecorded {
  let checkpointRecordedEvent = changetype<CheckpointRecorded>(newMockEvent())

  checkpointRecordedEvent.parameters = new Array()

  checkpointRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "shipmentId",
      ethereum.Value.fromUnsignedBigInt(shipmentId)
    )
  )
  checkpointRecordedEvent.parameters.push(
    new ethereum.EventParam("reporter", ethereum.Value.fromAddress(reporter))
  )
  checkpointRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "locationHash",
      ethereum.Value.fromFixedBytes(locationHash)
    )
  )
  checkpointRecordedEvent.parameters.push(
    new ethereum.EventParam("dataHash", ethereum.Value.fromFixedBytes(dataHash))
  )
  checkpointRecordedEvent.parameters.push(
    new ethereum.EventParam("at", ethereum.Value.fromUnsignedBigInt(at))
  )

  return checkpointRecordedEvent
}

export function createDispatchedEvent(
  shipmentId: BigInt,
  dispatchedBy: Address,
  plateNo: Bytes,
  driverRef: Bytes,
  receiverRef: Bytes,
  weights: Array<BigInt>
): Dispatched {
  let dispatchedEvent = changetype<Dispatched>(newMockEvent())

  dispatchedEvent.parameters = new Array()

  dispatchedEvent.parameters.push(
    new ethereum.EventParam(
      "shipmentId",
      ethereum.Value.fromUnsignedBigInt(shipmentId)
    )
  )
  dispatchedEvent.parameters.push(
    new ethereum.EventParam(
      "dispatchedBy",
      ethereum.Value.fromAddress(dispatchedBy)
    )
  )
  dispatchedEvent.parameters.push(
    new ethereum.EventParam("plateNo", ethereum.Value.fromFixedBytes(plateNo))
  )
  dispatchedEvent.parameters.push(
    new ethereum.EventParam(
      "driverRef",
      ethereum.Value.fromFixedBytes(driverRef)
    )
  )
  dispatchedEvent.parameters.push(
    new ethereum.EventParam(
      "receiverRef",
      ethereum.Value.fromFixedBytes(receiverRef)
    )
  )
  dispatchedEvent.parameters.push(
    new ethereum.EventParam(
      "weights",
      ethereum.Value.fromUnsignedBigIntArray(weights)
    )
  )

  return dispatchedEvent
}

export function createEtaUpdatedEvent(
  shipmentId: BigInt,
  newEta: BigInt,
  reasonHash: Bytes
): EtaUpdated {
  let etaUpdatedEvent = changetype<EtaUpdated>(newMockEvent())

  etaUpdatedEvent.parameters = new Array()

  etaUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "shipmentId",
      ethereum.Value.fromUnsignedBigInt(shipmentId)
    )
  )
  etaUpdatedEvent.parameters.push(
    new ethereum.EventParam("newEta", ethereum.Value.fromUnsignedBigInt(newEta))
  )
  etaUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return etaUpdatedEvent
}

export function createExceptionReportedEvent(
  shipmentId: BigInt,
  kind: i32,
  reporter: Address,
  evidenceHash: Bytes
): ExceptionReported {
  let exceptionReportedEvent = changetype<ExceptionReported>(newMockEvent())

  exceptionReportedEvent.parameters = new Array()

  exceptionReportedEvent.parameters.push(
    new ethereum.EventParam(
      "shipmentId",
      ethereum.Value.fromUnsignedBigInt(shipmentId)
    )
  )
  exceptionReportedEvent.parameters.push(
    new ethereum.EventParam(
      "kind",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(kind))
    )
  )
  exceptionReportedEvent.parameters.push(
    new ethereum.EventParam("reporter", ethereum.Value.fromAddress(reporter))
  )
  exceptionReportedEvent.parameters.push(
    new ethereum.EventParam(
      "evidenceHash",
      ethereum.Value.fromFixedBytes(evidenceHash)
    )
  )

  return exceptionReportedEvent
}

export function createHoldChoiceMadeEvent(
  shipmentId: BigInt,
  party: Address,
  choice: i32
): HoldChoiceMade {
  let holdChoiceMadeEvent = changetype<HoldChoiceMade>(newMockEvent())

  holdChoiceMadeEvent.parameters = new Array()

  holdChoiceMadeEvent.parameters.push(
    new ethereum.EventParam(
      "shipmentId",
      ethereum.Value.fromUnsignedBigInt(shipmentId)
    )
  )
  holdChoiceMadeEvent.parameters.push(
    new ethereum.EventParam("party", ethereum.Value.fromAddress(party))
  )
  holdChoiceMadeEvent.parameters.push(
    new ethereum.EventParam(
      "choice",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(choice))
    )
  )

  return holdChoiceMadeEvent
}

export function createHoldResolvedEvent(
  shipmentId: BigInt,
  by: Address,
  cancelled: boolean,
  resolutionHash: Bytes
): HoldResolved {
  let holdResolvedEvent = changetype<HoldResolved>(newMockEvent())

  holdResolvedEvent.parameters = new Array()

  holdResolvedEvent.parameters.push(
    new ethereum.EventParam(
      "shipmentId",
      ethereum.Value.fromUnsignedBigInt(shipmentId)
    )
  )
  holdResolvedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  holdResolvedEvent.parameters.push(
    new ethereum.EventParam("cancelled", ethereum.Value.fromBoolean(cancelled))
  )
  holdResolvedEvent.parameters.push(
    new ethereum.EventParam(
      "resolutionHash",
      ethereum.Value.fromFixedBytes(resolutionHash)
    )
  )

  return holdResolvedEvent
}

export function createReceiverNamedEvent(
  shipmentId: BigInt,
  receiverRef: Bytes
): ReceiverNamed {
  let receiverNamedEvent = changetype<ReceiverNamed>(newMockEvent())

  receiverNamedEvent.parameters = new Array()

  receiverNamedEvent.parameters.push(
    new ethereum.EventParam(
      "shipmentId",
      ethereum.Value.fromUnsignedBigInt(shipmentId)
    )
  )
  receiverNamedEvent.parameters.push(
    new ethereum.EventParam(
      "receiverRef",
      ethereum.Value.fromFixedBytes(receiverRef)
    )
  )

  return receiverNamedEvent
}

export function createShipmentArrivedEvent(
  shipmentId: BigInt,
  at: BigInt,
  evidenceHash: Bytes
): ShipmentArrived {
  let shipmentArrivedEvent = changetype<ShipmentArrived>(newMockEvent())

  shipmentArrivedEvent.parameters = new Array()

  shipmentArrivedEvent.parameters.push(
    new ethereum.EventParam(
      "shipmentId",
      ethereum.Value.fromUnsignedBigInt(shipmentId)
    )
  )
  shipmentArrivedEvent.parameters.push(
    new ethereum.EventParam("at", ethereum.Value.fromUnsignedBigInt(at))
  )
  shipmentArrivedEvent.parameters.push(
    new ethereum.EventParam(
      "evidenceHash",
      ethereum.Value.fromFixedBytes(evidenceHash)
    )
  )

  return shipmentArrivedEvent
}

export function createShipmentCancelledEvent(
  shipmentId: BigInt,
  reasonHash: Bytes
): ShipmentCancelled {
  let shipmentCancelledEvent = changetype<ShipmentCancelled>(newMockEvent())

  shipmentCancelledEvent.parameters = new Array()

  shipmentCancelledEvent.parameters.push(
    new ethereum.EventParam(
      "shipmentId",
      ethereum.Value.fromUnsignedBigInt(shipmentId)
    )
  )
  shipmentCancelledEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return shipmentCancelledEvent
}

export function createShipmentCreatedEvent(
  shipmentId: BigInt,
  shipper: Address,
  carrier: Address,
  consignee: Address,
  tokenIds: Array<BigInt>,
  eta: BigInt,
  sealId: Bytes,
  routeHash: Bytes
): ShipmentCreated {
  let shipmentCreatedEvent = changetype<ShipmentCreated>(newMockEvent())

  shipmentCreatedEvent.parameters = new Array()

  shipmentCreatedEvent.parameters.push(
    new ethereum.EventParam(
      "shipmentId",
      ethereum.Value.fromUnsignedBigInt(shipmentId)
    )
  )
  shipmentCreatedEvent.parameters.push(
    new ethereum.EventParam("shipper", ethereum.Value.fromAddress(shipper))
  )
  shipmentCreatedEvent.parameters.push(
    new ethereum.EventParam("carrier", ethereum.Value.fromAddress(carrier))
  )
  shipmentCreatedEvent.parameters.push(
    new ethereum.EventParam("consignee", ethereum.Value.fromAddress(consignee))
  )
  shipmentCreatedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenIds",
      ethereum.Value.fromUnsignedBigIntArray(tokenIds)
    )
  )
  shipmentCreatedEvent.parameters.push(
    new ethereum.EventParam("eta", ethereum.Value.fromUnsignedBigInt(eta))
  )
  shipmentCreatedEvent.parameters.push(
    new ethereum.EventParam("sealId", ethereum.Value.fromFixedBytes(sealId))
  )
  shipmentCreatedEvent.parameters.push(
    new ethereum.EventParam(
      "routeHash",
      ethereum.Value.fromFixedBytes(routeHash)
    )
  )

  return shipmentCreatedEvent
}

export function createShipmentDeliveredEvent(
  shipmentId: BigInt,
  at: BigInt,
  onTime: boolean,
  podHash: Bytes
): ShipmentDelivered {
  let shipmentDeliveredEvent = changetype<ShipmentDelivered>(newMockEvent())

  shipmentDeliveredEvent.parameters = new Array()

  shipmentDeliveredEvent.parameters.push(
    new ethereum.EventParam(
      "shipmentId",
      ethereum.Value.fromUnsignedBigInt(shipmentId)
    )
  )
  shipmentDeliveredEvent.parameters.push(
    new ethereum.EventParam("at", ethereum.Value.fromUnsignedBigInt(at))
  )
  shipmentDeliveredEvent.parameters.push(
    new ethereum.EventParam("onTime", ethereum.Value.fromBoolean(onTime))
  )
  shipmentDeliveredEvent.parameters.push(
    new ethereum.EventParam("podHash", ethereum.Value.fromFixedBytes(podHash))
  )

  return shipmentDeliveredEvent
}

export function createShipmentPickedUpEvent(
  shipmentId: BigInt,
  at: BigInt,
  evidenceHash: Bytes
): ShipmentPickedUp {
  let shipmentPickedUpEvent = changetype<ShipmentPickedUp>(newMockEvent())

  shipmentPickedUpEvent.parameters = new Array()

  shipmentPickedUpEvent.parameters.push(
    new ethereum.EventParam(
      "shipmentId",
      ethereum.Value.fromUnsignedBigInt(shipmentId)
    )
  )
  shipmentPickedUpEvent.parameters.push(
    new ethereum.EventParam("at", ethereum.Value.fromUnsignedBigInt(at))
  )
  shipmentPickedUpEvent.parameters.push(
    new ethereum.EventParam(
      "evidenceHash",
      ethereum.Value.fromFixedBytes(evidenceHash)
    )
  )

  return shipmentPickedUpEvent
}

export function createStaffDirectorySetEvent(
  staffDirectory: Address
): StaffDirectorySet {
  let staffDirectorySetEvent = changetype<StaffDirectorySet>(newMockEvent())

  staffDirectorySetEvent.parameters = new Array()

  staffDirectorySetEvent.parameters.push(
    new ethereum.EventParam(
      "staffDirectory",
      ethereum.Value.fromAddress(staffDirectory)
    )
  )

  return staffDirectorySetEvent
}
