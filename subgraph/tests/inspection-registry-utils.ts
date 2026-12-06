import { newMockEvent } from "matchstick-as"
import { ethereum, Address, BigInt, Bytes } from "@graphprotocol/graph-ts"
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
  VrfConfigSet
} from "../generated/InspectionRegistry/InspectionRegistry"

export function createAvailabilitySetEvent(
  inspector: Address,
  available: boolean
): AvailabilitySet {
  let availabilitySetEvent = changetype<AvailabilitySet>(newMockEvent())

  availabilitySetEvent.parameters = new Array()

  availabilitySetEvent.parameters.push(
    new ethereum.EventParam("inspector", ethereum.Value.fromAddress(inspector))
  )
  availabilitySetEvent.parameters.push(
    new ethereum.EventParam("available", ethereum.Value.fromBoolean(available))
  )

  return availabilitySetEvent
}

export function createDrawFailedEvent(
  tokenId: BigInt,
  requestId: BigInt
): DrawFailed {
  let drawFailedEvent = changetype<DrawFailed>(newMockEvent())

  drawFailedEvent.parameters = new Array()

  drawFailedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  drawFailedEvent.parameters.push(
    new ethereum.EventParam(
      "requestId",
      ethereum.Value.fromUnsignedBigInt(requestId)
    )
  )

  return drawFailedEvent
}

export function createDrawRequestedEvent(
  tokenId: BigInt,
  requestId: BigInt,
  requestedBy: Address
): DrawRequested {
  let drawRequestedEvent = changetype<DrawRequested>(newMockEvent())

  drawRequestedEvent.parameters = new Array()

  drawRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  drawRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "requestId",
      ethereum.Value.fromUnsignedBigInt(requestId)
    )
  )
  drawRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "requestedBy",
      ethereum.Value.fromAddress(requestedBy)
    )
  )

  return drawRequestedEvent
}

export function createInspectionAssignedEvent(
  tokenId: BigInt,
  inspector: Address,
  requestedBy: Address,
  coverage: Bytes,
  dueBy: BigInt,
  round: BigInt
): InspectionAssigned {
  let inspectionAssignedEvent = changetype<InspectionAssigned>(newMockEvent())

  inspectionAssignedEvent.parameters = new Array()

  inspectionAssignedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  inspectionAssignedEvent.parameters.push(
    new ethereum.EventParam("inspector", ethereum.Value.fromAddress(inspector))
  )
  inspectionAssignedEvent.parameters.push(
    new ethereum.EventParam(
      "requestedBy",
      ethereum.Value.fromAddress(requestedBy)
    )
  )
  inspectionAssignedEvent.parameters.push(
    new ethereum.EventParam("coverage", ethereum.Value.fromFixedBytes(coverage))
  )
  inspectionAssignedEvent.parameters.push(
    new ethereum.EventParam("dueBy", ethereum.Value.fromUnsignedBigInt(dueBy))
  )
  inspectionAssignedEvent.parameters.push(
    new ethereum.EventParam("round", ethereum.Value.fromUnsignedBigInt(round))
  )

  return inspectionAssignedEvent
}

export function createInspectionCompletedEvent(
  tokenId: BigInt,
  inspector: Address,
  round: BigInt
): InspectionCompleted {
  let inspectionCompletedEvent = changetype<InspectionCompleted>(newMockEvent())

  inspectionCompletedEvent.parameters = new Array()

  inspectionCompletedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  inspectionCompletedEvent.parameters.push(
    new ethereum.EventParam("inspector", ethereum.Value.fromAddress(inspector))
  )
  inspectionCompletedEvent.parameters.push(
    new ethereum.EventParam("round", ethereum.Value.fromUnsignedBigInt(round))
  )

  return inspectionCompletedEvent
}

export function createInspectionDeclinedEvent(
  tokenId: BigInt,
  inspector: Address,
  reasonHash: Bytes
): InspectionDeclined {
  let inspectionDeclinedEvent = changetype<InspectionDeclined>(newMockEvent())

  inspectionDeclinedEvent.parameters = new Array()

  inspectionDeclinedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  inspectionDeclinedEvent.parameters.push(
    new ethereum.EventParam("inspector", ethereum.Value.fromAddress(inspector))
  )
  inspectionDeclinedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return inspectionDeclinedEvent
}

export function createInspectionWindowSetEvent(
  inspectionWindow: BigInt
): InspectionWindowSet {
  let inspectionWindowSetEvent = changetype<InspectionWindowSet>(newMockEvent())

  inspectionWindowSetEvent.parameters = new Array()

  inspectionWindowSetEvent.parameters.push(
    new ethereum.EventParam(
      "inspectionWindow",
      ethereum.Value.fromUnsignedBigInt(inspectionWindow)
    )
  )

  return inspectionWindowSetEvent
}

export function createInspectorDeployedEvent(
  inspector: Address,
  inspectorateOrg: Bytes,
  coverage: Array<Bytes>,
  by: Address
): InspectorDeployed {
  let inspectorDeployedEvent = changetype<InspectorDeployed>(newMockEvent())

  inspectorDeployedEvent.parameters = new Array()

  inspectorDeployedEvent.parameters.push(
    new ethereum.EventParam("inspector", ethereum.Value.fromAddress(inspector))
  )
  inspectorDeployedEvent.parameters.push(
    new ethereum.EventParam(
      "inspectorateOrg",
      ethereum.Value.fromFixedBytes(inspectorateOrg)
    )
  )
  inspectorDeployedEvent.parameters.push(
    new ethereum.EventParam(
      "coverage",
      ethereum.Value.fromFixedBytesArray(coverage)
    )
  )
  inspectorDeployedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return inspectorDeployedEvent
}

export function createInspectorRemovedEvent(
  inspector: Address,
  by: Address,
  reasonHash: Bytes
): InspectorRemoved {
  let inspectorRemovedEvent = changetype<InspectorRemoved>(newMockEvent())

  inspectorRemovedEvent.parameters = new Array()

  inspectorRemovedEvent.parameters.push(
    new ethereum.EventParam("inspector", ethereum.Value.fromAddress(inspector))
  )
  inspectorRemovedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  inspectorRemovedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return inspectorRemovedEvent
}

export function createInspectorateSetEvent(
  orgId: Bytes,
  kind: i32,
  by: Address
): InspectorateSet {
  let inspectorateSetEvent = changetype<InspectorateSet>(newMockEvent())

  inspectorateSetEvent.parameters = new Array()

  inspectorateSetEvent.parameters.push(
    new ethereum.EventParam("orgId", ethereum.Value.fromFixedBytes(orgId))
  )
  inspectorateSetEvent.parameters.push(
    new ethereum.EventParam(
      "kind",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(kind))
    )
  )
  inspectorateSetEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return inspectorateSetEvent
}

export function createSiteQcSetEvent(qc: Address): SiteQcSet {
  let siteQcSetEvent = changetype<SiteQcSet>(newMockEvent())

  siteQcSetEvent.parameters = new Array()

  siteQcSetEvent.parameters.push(
    new ethereum.EventParam("qc", ethereum.Value.fromAddress(qc))
  )

  return siteQcSetEvent
}

export function createVrfConfigSetEvent(
  coordinator: Address,
  keyHash: Bytes,
  subId: BigInt
): VrfConfigSet {
  let vrfConfigSetEvent = changetype<VrfConfigSet>(newMockEvent())

  vrfConfigSetEvent.parameters = new Array()

  vrfConfigSetEvent.parameters.push(
    new ethereum.EventParam(
      "coordinator",
      ethereum.Value.fromAddress(coordinator)
    )
  )
  vrfConfigSetEvent.parameters.push(
    new ethereum.EventParam("keyHash", ethereum.Value.fromFixedBytes(keyHash))
  )
  vrfConfigSetEvent.parameters.push(
    new ethereum.EventParam("subId", ethereum.Value.fromUnsignedBigInt(subId))
  )

  return vrfConfigSetEvent
}
