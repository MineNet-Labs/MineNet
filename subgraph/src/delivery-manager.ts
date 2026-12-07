import {
  CheckpointRecorded as CheckpointRecordedEvent,
  Dispatched as DispatchedEvent,
  EtaUpdated as EtaUpdatedEvent,
  ExceptionReported as ExceptionReportedEvent,
  HoldChoiceMade as HoldChoiceMadeEvent,
  HoldResolved as HoldResolvedEvent,
  ReceiverNamed as ReceiverNamedEvent,
  ShipmentArrived as ShipmentArrivedEvent,
  ShipmentCancelled as ShipmentCancelledEvent,
  ShipmentCreated as ShipmentCreatedEvent,
  ShipmentDelivered as ShipmentDeliveredEvent,
  ShipmentPickedUp as ShipmentPickedUpEvent,
  StaffDirectorySet as StaffDirectorySetEvent,
} from "../generated/DeliveryManager/DeliveryManager"
import {
  DeliveryManagerCheckpointRecorded,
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
  StaffDirectorySet,
} from "../generated/schema"
import {
  onArrived,
  onCheckpoint,
  onDelivered,
  onDispatched,
  onEtaUpdated,
  onExceptionReported,
  onHoldResolved,
  onPickedUp,
  onReceiverNamed,
  onShipmentCancelled,
  onShipmentCreated,
} from "./state-logistics"

export function handleCheckpointRecorded(event: CheckpointRecordedEvent): void {
  let entity = new DeliveryManagerCheckpointRecorded(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.shipmentId = event.params.shipmentId
  entity.reporter = event.params.reporter
  entity.locationHash = event.params.locationHash
  entity.dataHash = event.params.dataHash
  entity.at = event.params.at

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onCheckpoint(event.params.shipmentId, event.block.timestamp)
}

export function handleDispatched(event: DispatchedEvent): void {
  let entity = new Dispatched(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.shipmentId = event.params.shipmentId
  entity.dispatchedBy = event.params.dispatchedBy
  entity.plateNo = event.params.plateNo
  entity.driverRef = event.params.driverRef
  entity.receiverRef = event.params.receiverRef
  entity.weights = event.params.weights

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onDispatched(event.params.shipmentId, event.params.plateNo, event.params.driverRef, event.params.receiverRef, event.params.weights, event.block.timestamp)
}

export function handleEtaUpdated(event: EtaUpdatedEvent): void {
  let entity = new EtaUpdated(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.shipmentId = event.params.shipmentId
  entity.newEta = event.params.newEta
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onEtaUpdated(event.params.shipmentId, event.params.newEta, event.block.timestamp)
}

export function handleExceptionReported(event: ExceptionReportedEvent): void {
  let entity = new ExceptionReported(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.shipmentId = event.params.shipmentId
  entity.kind = event.params.kind
  entity.reporter = event.params.reporter
  entity.evidenceHash = event.params.evidenceHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onExceptionReported(event.address, event.params.shipmentId, event.params.kind, event.block.timestamp)
}

export function handleHoldChoiceMade(event: HoldChoiceMadeEvent): void {
  let entity = new HoldChoiceMade(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.shipmentId = event.params.shipmentId
  entity.party = event.params.party
  entity.choice = event.params.choice

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleHoldResolved(event: HoldResolvedEvent): void {
  let entity = new HoldResolved(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.shipmentId = event.params.shipmentId
  entity.by = event.params.by
  entity.cancelled = event.params.cancelled
  entity.resolutionHash = event.params.resolutionHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onHoldResolved(event.params.shipmentId, event.block.timestamp)
}

export function handleReceiverNamed(event: ReceiverNamedEvent): void {
  let entity = new ReceiverNamed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.shipmentId = event.params.shipmentId
  entity.receiverRef = event.params.receiverRef

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onReceiverNamed(event.params.shipmentId, event.params.receiverRef, event.block.timestamp)
}

export function handleShipmentArrived(event: ShipmentArrivedEvent): void {
  let entity = new ShipmentArrived(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.shipmentId = event.params.shipmentId
  entity.at = event.params.at
  entity.evidenceHash = event.params.evidenceHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onArrived(event.params.shipmentId, event.params.at, event.block.timestamp)
}

export function handleShipmentCancelled(event: ShipmentCancelledEvent): void {
  let entity = new ShipmentCancelled(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.shipmentId = event.params.shipmentId
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onShipmentCancelled(event.params.shipmentId, event.params.reasonHash, event.block.timestamp)
}

export function handleShipmentCreated(event: ShipmentCreatedEvent): void {
  let entity = new ShipmentCreated(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.shipmentId = event.params.shipmentId
  entity.shipper = event.params.shipper
  entity.carrier = event.params.carrier
  entity.consignee = event.params.consignee
  entity.tokenIds = event.params.tokenIds
  entity.eta = event.params.eta
  entity.sealId = event.params.sealId
  entity.routeHash = event.params.routeHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onShipmentCreated(event.params.shipmentId, event.params.shipper, event.params.carrier, event.params.consignee, event.params.tokenIds, event.params.eta, event.params.sealId, event.params.routeHash, event.block.timestamp)
}

export function handleShipmentDelivered(event: ShipmentDeliveredEvent): void {
  let entity = new ShipmentDelivered(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.shipmentId = event.params.shipmentId
  entity.at = event.params.at
  entity.onTime = event.params.onTime
  entity.podHash = event.params.podHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onDelivered(event.params.shipmentId, event.params.at, event.params.onTime, event.params.podHash, event.block.timestamp)
}

export function handleShipmentPickedUp(event: ShipmentPickedUpEvent): void {
  let entity = new ShipmentPickedUp(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.shipmentId = event.params.shipmentId
  entity.at = event.params.at
  entity.evidenceHash = event.params.evidenceHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onPickedUp(event.params.shipmentId, event.params.at, event.block.timestamp)
}

export function handleStaffDirectorySet(event: StaffDirectorySetEvent): void {
  let entity = new StaffDirectorySet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.staffDirectory = event.params.staffDirectory

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}
