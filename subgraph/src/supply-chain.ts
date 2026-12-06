import {
  CheckpointRecorded as CheckpointRecordedEvent,
  ConditionFlagged as ConditionFlaggedEvent,
  CustomsAuthoritySet as CustomsAuthoritySetEvent,
  CustomsHoldLifted as CustomsHoldLiftedEvent,
  CustomsHoldPlaced as CustomsHoldPlacedEvent,
  CustomsRequiredCertsUpdated as CustomsRequiredCertsUpdatedEvent,
  CustomsStatusChanged as CustomsStatusChangedEvent,
  DefaultToleranceUpdated as DefaultToleranceUpdatedEvent,
  DeliveryManagerSet as DeliveryManagerSetEvent,
  GradeAttested as GradeAttestedEvent,
  GradeDeclared as GradeDeclaredEvent,
  GradeDiscrepancy as GradeDiscrepancyEvent,
  GradeDiscrepancyThresholdUpdated as GradeDiscrepancyThresholdUpdatedEvent,
  InspectionAssignerSet as InspectionAssignerSetEvent,
  LotFlagged as LotFlaggedEvent,
  LotSplit as LotSplitEvent,
  MassBalanceMismatch as MassBalanceMismatchEvent,
  ModuleSet as ModuleSetEvent,
  ParticipantAssigned as ParticipantAssignedEvent,
  ParticipantUnassigned as ParticipantUnassignedEvent,
  Paused as PausedEvent,
  SplitterSet as SplitterSetEvent,
  ToleranceUpdated as ToleranceUpdatedEvent,
  Unpaused as UnpausedEvent,
  WeightRebaselined as WeightRebaselinedEvent,
} from "../generated/SupplyChain/SupplyChain"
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
  SupplyChainSplitterSet,
  ToleranceUpdated,
  Unpaused,
  WeightRebaselined,
} from "../generated/schema"
import {
  onCustomsHold,
  onCustomsStatus,
  onGrade,
  onLotSplit,
  onWeightRebaselined,
} from "./state"

export function handleCheckpointRecorded(event: CheckpointRecordedEvent): void {
  let entity = new CheckpointRecorded(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.index = event.params.index
  entity.cpType = event.params.cpType
  entity.signer = event.params.signer
  entity.measuredQty = event.params.measuredQty
  entity.referenceQty = event.params.referenceQty
  entity.hopDeviationBps = event.params.hopDeviationBps
  entity.cumulativeDeviationBps = event.params.cumulativeDeviationBps
  entity.condition = event.params.condition
  entity.evidenceHash = event.params.evidenceHash
  entity.locationHash = event.params.locationHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleConditionFlagged(event: ConditionFlaggedEvent): void {
  let entity = new ConditionFlagged(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.index = event.params.index
  entity.condition = event.params.condition
  entity.flagId = event.params.flagId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleCustomsAuthoritySet(
  event: CustomsAuthoritySetEvent,
): void {
  let entity = new CustomsAuthoritySet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.orgId = event.params.orgId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleCustomsHoldLifted(event: CustomsHoldLiftedEvent): void {
  let entity = new CustomsHoldLifted(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.by = event.params.by
  entity.resolutionHash = event.params.resolutionHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onCustomsHold(event.params.tokenId, false, event.block.timestamp)
}

export function handleCustomsHoldPlaced(event: CustomsHoldPlacedEvent): void {
  let entity = new CustomsHoldPlaced(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onCustomsHold(event.params.tokenId, true, event.block.timestamp)
}

export function handleCustomsRequiredCertsUpdated(
  event: CustomsRequiredCertsUpdatedEvent,
): void {
  let entity = new CustomsRequiredCertsUpdated(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.certTypes = event.params.certTypes

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleCustomsStatusChanged(
  event: CustomsStatusChangedEvent,
): void {
  let entity = new CustomsStatusChanged(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.status = event.params.status

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onCustomsStatus(event.params.tokenId, event.params.status, event.block.timestamp)
}

export function handleDefaultToleranceUpdated(
  event: DefaultToleranceUpdatedEvent,
): void {
  let entity = new DefaultToleranceUpdated(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.hopToleranceBps = event.params.hopToleranceBps
  entity.cumulativeToleranceBps = event.params.cumulativeToleranceBps

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleDeliveryManagerSet(event: DeliveryManagerSetEvent): void {
  let entity = new DeliveryManagerSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.deliveryManager = event.params.deliveryManager

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleGradeAttested(event: GradeAttestedEvent): void {
  let entity = new GradeAttested(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.index = event.params.index
  entity.inspector = event.params.inspector
  entity.gradeBps = event.params.gradeBps

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onGrade(event.params.tokenId, event.params.gradeBps, true, event.block.timestamp)
}

export function handleGradeDeclared(event: GradeDeclaredEvent): void {
  let entity = new GradeDeclared(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.owner = event.params.owner
  entity.gradeBps = event.params.gradeBps

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onGrade(event.params.tokenId, event.params.gradeBps, false, event.block.timestamp)
}

export function handleGradeDiscrepancy(event: GradeDiscrepancyEvent): void {
  let entity = new GradeDiscrepancy(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.declaredBps = event.params.declaredBps
  entity.attestedBps = event.params.attestedBps

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleGradeDiscrepancyThresholdUpdated(
  event: GradeDiscrepancyThresholdUpdatedEvent,
): void {
  let entity = new GradeDiscrepancyThresholdUpdated(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.thresholdBps = event.params.thresholdBps

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleInspectionAssignerSet(
  event: InspectionAssignerSetEvent,
): void {
  let entity = new InspectionAssignerSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.assigner = event.params.assigner

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleLotFlagged(event: LotFlaggedEvent): void {
  let entity = new LotFlagged(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash
  entity.flagId = event.params.flagId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleLotSplit(event: LotSplitEvent): void {
  let entity = new LotSplit(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.parentId = event.params.parentId
  entity.childIds = event.params.childIds
  entity.weights = event.params.weights
  entity.splitHash = event.params.splitHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onLotSplit(event.params.parentId, event.params.childIds, event.block.timestamp)
}

export function handleMassBalanceMismatch(
  event: MassBalanceMismatchEvent,
): void {
  let entity = new MassBalanceMismatch(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.index = event.params.index
  entity.referenceQty = event.params.referenceQty
  entity.measuredQty = event.params.measuredQty
  entity.flagId = event.params.flagId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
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

export function handleParticipantAssigned(
  event: ParticipantAssignedEvent,
): void {
  let entity = new ParticipantAssigned(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.account = event.params.account
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleParticipantUnassigned(
  event: ParticipantUnassignedEvent,
): void {
  let entity = new ParticipantUnassigned(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.account = event.params.account
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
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

export function handleSplitterSet(event: SplitterSetEvent): void {
  let entity = new SupplyChainSplitterSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.splitter = event.params.splitter
  entity.enabled = event.params.enabled

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleToleranceUpdated(event: ToleranceUpdatedEvent): void {
  let entity = new ToleranceUpdated(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.mineralType = event.params.mineralType
  entity.toleranceBps = event.params.toleranceBps

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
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

export function handleWeightRebaselined(event: WeightRebaselinedEvent): void {
  let entity = new WeightRebaselined(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.regulator = event.params.regulator
  entity.newQty = event.params.newQty
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onWeightRebaselined(event.params.tokenId, event.params.newQty, event.block.timestamp)
}
