import { newMockEvent } from "matchstick-as"
import { ethereum, BigInt, Address, Bytes } from "@graphprotocol/graph-ts"
import {
  CheckpointRecorded,
  ConditionFlagged,
  CustomsAuthoritySet,
  CustomsHoldLifted,
  CustomsHoldPlaced,
  CustomsRequiredCertsUpdated,
  CustomsStatusChanged,
  DefaultToleranceUpdated,
  DeliveryManagerSet,
  GradeAttested,
  GradeDeclared,
  GradeDiscrepancy,
  GradeDiscrepancyThresholdUpdated,
  InspectionAssignerSet,
  LotFlagged,
  LotSplit,
  MassBalanceMismatch,
  ModuleSet,
  ParticipantAssigned,
  ParticipantUnassigned,
  Paused,
  SplitterSet,
  ToleranceUpdated,
  Unpaused,
  WeightRebaselined
} from "../generated/SupplyChain/SupplyChain"

export function createCheckpointRecordedEvent(
  tokenId: BigInt,
  index: BigInt,
  cpType: i32,
  signer: Address,
  measuredQty: BigInt,
  referenceQty: BigInt,
  hopDeviationBps: i32,
  cumulativeDeviationBps: i32,
  condition: i32,
  evidenceHash: Bytes,
  locationHash: Bytes
): CheckpointRecorded {
  let checkpointRecordedEvent = changetype<CheckpointRecorded>(newMockEvent())

  checkpointRecordedEvent.parameters = new Array()

  checkpointRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  checkpointRecordedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  checkpointRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "cpType",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(cpType))
    )
  )
  checkpointRecordedEvent.parameters.push(
    new ethereum.EventParam("signer", ethereum.Value.fromAddress(signer))
  )
  checkpointRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "measuredQty",
      ethereum.Value.fromUnsignedBigInt(measuredQty)
    )
  )
  checkpointRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "referenceQty",
      ethereum.Value.fromUnsignedBigInt(referenceQty)
    )
  )
  checkpointRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "hopDeviationBps",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(hopDeviationBps))
    )
  )
  checkpointRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "cumulativeDeviationBps",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(cumulativeDeviationBps))
    )
  )
  checkpointRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "condition",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(condition))
    )
  )
  checkpointRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "evidenceHash",
      ethereum.Value.fromFixedBytes(evidenceHash)
    )
  )
  checkpointRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "locationHash",
      ethereum.Value.fromFixedBytes(locationHash)
    )
  )

  return checkpointRecordedEvent
}

export function createConditionFlaggedEvent(
  tokenId: BigInt,
  index: BigInt,
  condition: i32,
  flagId: BigInt
): ConditionFlagged {
  let conditionFlaggedEvent = changetype<ConditionFlagged>(newMockEvent())

  conditionFlaggedEvent.parameters = new Array()

  conditionFlaggedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  conditionFlaggedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  conditionFlaggedEvent.parameters.push(
    new ethereum.EventParam(
      "condition",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(condition))
    )
  )
  conditionFlaggedEvent.parameters.push(
    new ethereum.EventParam("flagId", ethereum.Value.fromUnsignedBigInt(flagId))
  )

  return conditionFlaggedEvent
}

export function createCustomsAuthoritySetEvent(
  orgId: Bytes
): CustomsAuthoritySet {
  let customsAuthoritySetEvent = changetype<CustomsAuthoritySet>(newMockEvent())

  customsAuthoritySetEvent.parameters = new Array()

  customsAuthoritySetEvent.parameters.push(
    new ethereum.EventParam("orgId", ethereum.Value.fromFixedBytes(orgId))
  )

  return customsAuthoritySetEvent
}

export function createCustomsHoldLiftedEvent(
  tokenId: BigInt,
  by: Address,
  resolutionHash: Bytes
): CustomsHoldLifted {
  let customsHoldLiftedEvent = changetype<CustomsHoldLifted>(newMockEvent())

  customsHoldLiftedEvent.parameters = new Array()

  customsHoldLiftedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  customsHoldLiftedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  customsHoldLiftedEvent.parameters.push(
    new ethereum.EventParam(
      "resolutionHash",
      ethereum.Value.fromFixedBytes(resolutionHash)
    )
  )

  return customsHoldLiftedEvent
}

export function createCustomsHoldPlacedEvent(
  tokenId: BigInt,
  by: Address,
  reasonHash: Bytes
): CustomsHoldPlaced {
  let customsHoldPlacedEvent = changetype<CustomsHoldPlaced>(newMockEvent())

  customsHoldPlacedEvent.parameters = new Array()

  customsHoldPlacedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  customsHoldPlacedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  customsHoldPlacedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return customsHoldPlacedEvent
}

export function createCustomsRequiredCertsUpdatedEvent(
  certTypes: Array<Bytes>
): CustomsRequiredCertsUpdated {
  let customsRequiredCertsUpdatedEvent =
    changetype<CustomsRequiredCertsUpdated>(newMockEvent())

  customsRequiredCertsUpdatedEvent.parameters = new Array()

  customsRequiredCertsUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "certTypes",
      ethereum.Value.fromFixedBytesArray(certTypes)
    )
  )

  return customsRequiredCertsUpdatedEvent
}

export function createCustomsStatusChangedEvent(
  tokenId: BigInt,
  status: i32
): CustomsStatusChanged {
  let customsStatusChangedEvent =
    changetype<CustomsStatusChanged>(newMockEvent())

  customsStatusChangedEvent.parameters = new Array()

  customsStatusChangedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  customsStatusChangedEvent.parameters.push(
    new ethereum.EventParam(
      "status",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(status))
    )
  )

  return customsStatusChangedEvent
}

export function createDefaultToleranceUpdatedEvent(
  hopToleranceBps: i32,
  cumulativeToleranceBps: i32
): DefaultToleranceUpdated {
  let defaultToleranceUpdatedEvent =
    changetype<DefaultToleranceUpdated>(newMockEvent())

  defaultToleranceUpdatedEvent.parameters = new Array()

  defaultToleranceUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "hopToleranceBps",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(hopToleranceBps))
    )
  )
  defaultToleranceUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "cumulativeToleranceBps",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(cumulativeToleranceBps))
    )
  )

  return defaultToleranceUpdatedEvent
}

export function createDeliveryManagerSetEvent(
  deliveryManager: Address
): DeliveryManagerSet {
  let deliveryManagerSetEvent = changetype<DeliveryManagerSet>(newMockEvent())

  deliveryManagerSetEvent.parameters = new Array()

  deliveryManagerSetEvent.parameters.push(
    new ethereum.EventParam(
      "deliveryManager",
      ethereum.Value.fromAddress(deliveryManager)
    )
  )

  return deliveryManagerSetEvent
}

export function createGradeAttestedEvent(
  tokenId: BigInt,
  index: BigInt,
  inspector: Address,
  gradeBps: i32
): GradeAttested {
  let gradeAttestedEvent = changetype<GradeAttested>(newMockEvent())

  gradeAttestedEvent.parameters = new Array()

  gradeAttestedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  gradeAttestedEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  gradeAttestedEvent.parameters.push(
    new ethereum.EventParam("inspector", ethereum.Value.fromAddress(inspector))
  )
  gradeAttestedEvent.parameters.push(
    new ethereum.EventParam(
      "gradeBps",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(gradeBps))
    )
  )

  return gradeAttestedEvent
}

export function createGradeDeclaredEvent(
  tokenId: BigInt,
  owner: Address,
  gradeBps: i32
): GradeDeclared {
  let gradeDeclaredEvent = changetype<GradeDeclared>(newMockEvent())

  gradeDeclaredEvent.parameters = new Array()

  gradeDeclaredEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  gradeDeclaredEvent.parameters.push(
    new ethereum.EventParam("owner", ethereum.Value.fromAddress(owner))
  )
  gradeDeclaredEvent.parameters.push(
    new ethereum.EventParam(
      "gradeBps",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(gradeBps))
    )
  )

  return gradeDeclaredEvent
}

export function createGradeDiscrepancyEvent(
  tokenId: BigInt,
  declaredBps: i32,
  attestedBps: i32
): GradeDiscrepancy {
  let gradeDiscrepancyEvent = changetype<GradeDiscrepancy>(newMockEvent())

  gradeDiscrepancyEvent.parameters = new Array()

  gradeDiscrepancyEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  gradeDiscrepancyEvent.parameters.push(
    new ethereum.EventParam(
      "declaredBps",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(declaredBps))
    )
  )
  gradeDiscrepancyEvent.parameters.push(
    new ethereum.EventParam(
      "attestedBps",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(attestedBps))
    )
  )

  return gradeDiscrepancyEvent
}

export function createGradeDiscrepancyThresholdUpdatedEvent(
  thresholdBps: i32
): GradeDiscrepancyThresholdUpdated {
  let gradeDiscrepancyThresholdUpdatedEvent =
    changetype<GradeDiscrepancyThresholdUpdated>(newMockEvent())

  gradeDiscrepancyThresholdUpdatedEvent.parameters = new Array()

  gradeDiscrepancyThresholdUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "thresholdBps",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(thresholdBps))
    )
  )

  return gradeDiscrepancyThresholdUpdatedEvent
}

export function createInspectionAssignerSetEvent(
  assigner: Address
): InspectionAssignerSet {
  let inspectionAssignerSetEvent =
    changetype<InspectionAssignerSet>(newMockEvent())

  inspectionAssignerSetEvent.parameters = new Array()

  inspectionAssignerSetEvent.parameters.push(
    new ethereum.EventParam("assigner", ethereum.Value.fromAddress(assigner))
  )

  return inspectionAssignerSetEvent
}

export function createLotFlaggedEvent(
  tokenId: BigInt,
  by: Address,
  reasonHash: Bytes,
  flagId: BigInt
): LotFlagged {
  let lotFlaggedEvent = changetype<LotFlagged>(newMockEvent())

  lotFlaggedEvent.parameters = new Array()

  lotFlaggedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  lotFlaggedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  lotFlaggedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )
  lotFlaggedEvent.parameters.push(
    new ethereum.EventParam("flagId", ethereum.Value.fromUnsignedBigInt(flagId))
  )

  return lotFlaggedEvent
}

export function createLotSplitEvent(
  parentId: BigInt,
  childIds: Array<BigInt>,
  weights: Array<BigInt>,
  splitHash: Bytes
): LotSplit {
  let lotSplitEvent = changetype<LotSplit>(newMockEvent())

  lotSplitEvent.parameters = new Array()

  lotSplitEvent.parameters.push(
    new ethereum.EventParam(
      "parentId",
      ethereum.Value.fromUnsignedBigInt(parentId)
    )
  )
  lotSplitEvent.parameters.push(
    new ethereum.EventParam(
      "childIds",
      ethereum.Value.fromUnsignedBigIntArray(childIds)
    )
  )
  lotSplitEvent.parameters.push(
    new ethereum.EventParam(
      "weights",
      ethereum.Value.fromUnsignedBigIntArray(weights)
    )
  )
  lotSplitEvent.parameters.push(
    new ethereum.EventParam(
      "splitHash",
      ethereum.Value.fromFixedBytes(splitHash)
    )
  )

  return lotSplitEvent
}

export function createMassBalanceMismatchEvent(
  tokenId: BigInt,
  index: BigInt,
  referenceQty: BigInt,
  measuredQty: BigInt,
  flagId: BigInt
): MassBalanceMismatch {
  let massBalanceMismatchEvent = changetype<MassBalanceMismatch>(newMockEvent())

  massBalanceMismatchEvent.parameters = new Array()

  massBalanceMismatchEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  massBalanceMismatchEvent.parameters.push(
    new ethereum.EventParam("index", ethereum.Value.fromUnsignedBigInt(index))
  )
  massBalanceMismatchEvent.parameters.push(
    new ethereum.EventParam(
      "referenceQty",
      ethereum.Value.fromUnsignedBigInt(referenceQty)
    )
  )
  massBalanceMismatchEvent.parameters.push(
    new ethereum.EventParam(
      "measuredQty",
      ethereum.Value.fromUnsignedBigInt(measuredQty)
    )
  )
  massBalanceMismatchEvent.parameters.push(
    new ethereum.EventParam("flagId", ethereum.Value.fromUnsignedBigInt(flagId))
  )

  return massBalanceMismatchEvent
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

export function createParticipantAssignedEvent(
  tokenId: BigInt,
  account: Address,
  by: Address
): ParticipantAssigned {
  let participantAssignedEvent = changetype<ParticipantAssigned>(newMockEvent())

  participantAssignedEvent.parameters = new Array()

  participantAssignedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  participantAssignedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )
  participantAssignedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return participantAssignedEvent
}

export function createParticipantUnassignedEvent(
  tokenId: BigInt,
  account: Address,
  by: Address
): ParticipantUnassigned {
  let participantUnassignedEvent =
    changetype<ParticipantUnassigned>(newMockEvent())

  participantUnassignedEvent.parameters = new Array()

  participantUnassignedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  participantUnassignedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )
  participantUnassignedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return participantUnassignedEvent
}

export function createPausedEvent(account: Address): Paused {
  let pausedEvent = changetype<Paused>(newMockEvent())

  pausedEvent.parameters = new Array()

  pausedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )

  return pausedEvent
}

export function createSplitterSetEvent(
  splitter: Address,
  enabled: boolean
): SplitterSet {
  let splitterSetEvent = changetype<SplitterSet>(newMockEvent())

  splitterSetEvent.parameters = new Array()

  splitterSetEvent.parameters.push(
    new ethereum.EventParam("splitter", ethereum.Value.fromAddress(splitter))
  )
  splitterSetEvent.parameters.push(
    new ethereum.EventParam("enabled", ethereum.Value.fromBoolean(enabled))
  )

  return splitterSetEvent
}

export function createToleranceUpdatedEvent(
  mineralType: Bytes,
  toleranceBps: i32
): ToleranceUpdated {
  let toleranceUpdatedEvent = changetype<ToleranceUpdated>(newMockEvent())

  toleranceUpdatedEvent.parameters = new Array()

  toleranceUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "mineralType",
      ethereum.Value.fromFixedBytes(mineralType)
    )
  )
  toleranceUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "toleranceBps",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(toleranceBps))
    )
  )

  return toleranceUpdatedEvent
}

export function createUnpausedEvent(account: Address): Unpaused {
  let unpausedEvent = changetype<Unpaused>(newMockEvent())

  unpausedEvent.parameters = new Array()

  unpausedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )

  return unpausedEvent
}

export function createWeightRebaselinedEvent(
  tokenId: BigInt,
  regulator: Address,
  newQty: BigInt,
  reasonHash: Bytes
): WeightRebaselined {
  let weightRebaselinedEvent = changetype<WeightRebaselined>(newMockEvent())

  weightRebaselinedEvent.parameters = new Array()

  weightRebaselinedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  weightRebaselinedEvent.parameters.push(
    new ethereum.EventParam("regulator", ethereum.Value.fromAddress(regulator))
  )
  weightRebaselinedEvent.parameters.push(
    new ethereum.EventParam("newQty", ethereum.Value.fromUnsignedBigInt(newQty))
  )
  weightRebaselinedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return weightRebaselinedEvent
}
