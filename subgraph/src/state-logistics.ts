/**
 * Shipments (DeliveryManager): current state.
 *
 * ExceptionReported doesn't say whether the shipment was put on hold (only
 * some exceptions hold it), so that one handler reads getShipment().
 */
import { Address, BigInt, Bytes } from "@graphprotocol/graph-ts"
import { DeliveryManager as DeliveryManagerContract } from "../generated/DeliveryManager/DeliveryManager"
import { Shipment } from "../generated/schema"
import { getOrCreateAccount, label, lotRef } from "./state"

const EXCEPTION_KIND: string[] = [
  "DELAY",
  "DAMAGE",
  "LOSS",
  "TAMPER",
  "ROUTE_DEVIATION",
  "WEIGHT_MISMATCH",
  "SEAL_MISMATCH",
  "OTHER",
]

export function onShipmentCreated(
  shipmentId: BigInt,
  shipper: Bytes,
  carrier: Bytes,
  consignee: Bytes,
  tokenIds: BigInt[],
  eta: BigInt,
  sealId: Bytes,
  routeHash: Bytes,
  timestamp: BigInt,
): void {
  let s = new Shipment(shipmentId.toString())
  s.shipper = getOrCreateAccount(shipper, timestamp).id
  s.carrier = getOrCreateAccount(carrier, timestamp).id
  s.consignee = getOrCreateAccount(consignee, timestamp).id
  let lots: string[] = []
  for (let i = 0; i < tokenIds.length; i++) lots.push(lotRef(tokenIds[i]))
  s.lots = lots
  s.sealId = sealId
  s.routeHash = routeHash
  s.eta = eta
  s.status = "CREATED"
  s.onHold = false
  s.exceptionCount = 0
  s.checkpointCount = 0
  s.createdAt = timestamp
  s.updatedAt = timestamp
  s.save()
}

function shipment(shipmentId: BigInt): Shipment | null {
  return Shipment.load(shipmentId.toString())
}

export function onDispatched(
  shipmentId: BigInt,
  plateNo: Bytes,
  driverRef: Bytes,
  receiverRef: Bytes,
  weights: BigInt[],
  timestamp: BigInt,
): void {
  let s = shipment(shipmentId)
  if (s == null) return
  s.plateNo = plateNo
  s.driverRef = driverRef
  s.receiverRef = receiverRef
  s.dispatchedWeights = weights
  s.updatedAt = timestamp
  s.save()
}

export function onReceiverNamed(
  shipmentId: BigInt,
  receiverRef: Bytes,
  timestamp: BigInt,
): void {
  let s = shipment(shipmentId)
  if (s == null) return
  s.receiverRef = receiverRef
  s.updatedAt = timestamp
  s.save()
}

export function onPickedUp(shipmentId: BigInt, at: BigInt, timestamp: BigInt): void {
  let s = shipment(shipmentId)
  if (s == null) return
  s.status = "IN_TRANSIT"
  s.pickedUpAt = at
  s.updatedAt = timestamp
  s.save()
}

export function onCheckpoint(shipmentId: BigInt, timestamp: BigInt): void {
  let s = shipment(shipmentId)
  if (s == null) return
  s.checkpointCount = s.checkpointCount + 1
  s.updatedAt = timestamp
  s.save()
}

export function onEtaUpdated(shipmentId: BigInt, eta: BigInt, timestamp: BigInt): void {
  let s = shipment(shipmentId)
  if (s == null) return
  s.eta = eta
  s.updatedAt = timestamp
  s.save()
}

export function onArrived(shipmentId: BigInt, at: BigInt, timestamp: BigInt): void {
  let s = shipment(shipmentId)
  if (s == null) return
  s.status = "ARRIVED"
  s.arrivedAt = at
  s.updatedAt = timestamp
  s.save()
}

export function onDelivered(
  shipmentId: BigInt,
  at: BigInt,
  onTime: boolean,
  podHash: Bytes,
  timestamp: BigInt,
): void {
  let s = shipment(shipmentId)
  if (s == null) return
  s.status = "DELIVERED"
  s.deliveredAt = at
  s.deliveredOnTime = onTime
  s.podHash = podHash
  s.updatedAt = timestamp
  s.save()
}

export function onExceptionReported(
  manager: Address,
  shipmentId: BigInt,
  kind: i32,
  timestamp: BigInt,
): void {
  let s = shipment(shipmentId)
  if (s == null) return
  s.exceptionCount = s.exceptionCount + 1
  s.lastException = label(EXCEPTION_KIND, kind)
  let call = DeliveryManagerContract.bind(manager).try_getShipment(shipmentId)
  if (!call.reverted) s.onHold = call.value.onHold
  s.updatedAt = timestamp
  s.save()
}

export function onHoldResolved(shipmentId: BigInt, timestamp: BigInt): void {
  let s = shipment(shipmentId)
  if (s == null) return
  s.onHold = false
  s.updatedAt = timestamp
  s.save()
}

export function onShipmentCancelled(
  shipmentId: BigInt,
  reasonHash: Bytes,
  timestamp: BigInt,
): void {
  let s = shipment(shipmentId)
  if (s == null) return
  s.status = "CANCELLED"
  s.onHold = false
  s.cancelReasonHash = reasonHash
  s.updatedAt = timestamp
  s.save()
}
