import {
  BudgetUpdated as BudgetUpdatedEvent,
  EmploymentEnded as EmploymentEndedEvent,
  HireDecided as HireDecidedEvent,
  HireSubmitted as HireSubmittedEvent,
  LotModulesSet as LotModulesSetEvent,
  LotQcRecorded as LotQcRecordedEvent,
  LotRegisteredAtSite as LotRegisteredAtSiteEvent,
  OutputVerified as OutputVerifiedEvent,
  PositionClosed as PositionClosedEvent,
  PositionDecided as PositionDecidedEvent,
  PositionRequested as PositionRequestedEvent,
  ReportInspected as ReportInspectedEvent,
  ReportSubmitted as ReportSubmittedEvent,
  TerminationRequested as TerminationRequestedEvent,
  TunnelStatusChanged as TunnelStatusChangedEvent,
  VacancyOpened as VacancyOpenedEvent,
} from "../generated/SiteOperations/SiteOperations"
import {
  BudgetUpdated,
  EmploymentEnded,
  HireDecided,
  HireSubmitted,
  LotModulesSet,
  LotQcRecorded,
  LotRegisteredAtSite,
  OutputVerified,
  PositionClosed,
  PositionDecided,
  PositionRequested,
  ReportInspected,
  ReportSubmitted,
  TerminationRequested,
  TunnelStatusChanged,
  VacancyOpened,
} from "../generated/schema"
import {
  onBudgetUpdated,
  onEmploymentEnded,
  onHireDecided,
  onHireSubmitted,
  onLotQcRecorded,
  onLotRegisteredAtSite,
  onOutputVerified,
  onPositionClosed,
  onPositionDecided,
  onPositionRequested,
  onReportInspected,
  onReportSubmitted,
  onTerminationRequested,
  onTunnelStatusChanged,
  onVacancyOpened,
} from "./state-workforce"

export function handleBudgetUpdated(event: BudgetUpdatedEvent): void {
  let entity = new BudgetUpdated(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.siteId = event.params.siteId
  entity.currency = event.params.currency
  entity.headcount = event.params.headcount
  entity.monthlyPayroll = event.params.monthlyPayroll
  entity.plannedMonthlyPayroll = event.params.plannedMonthlyPayroll
  entity.onboardingCosts = event.params.onboardingCosts

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onBudgetUpdated(event.params.siteId, event.params.currency, event.params.headcount, event.params.monthlyPayroll, event.params.plannedMonthlyPayroll, event.params.onboardingCosts, event.block.timestamp)
}

export function handleEmploymentEnded(event: EmploymentEndedEvent): void {
  let entity = new EmploymentEnded(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.hireId = event.params.hireId
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onEmploymentEnded(event.params.hireId, event.params.reasonHash, event.block.timestamp)
}

export function handleHireDecided(event: HireDecidedEvent): void {
  let entity = new HireDecided(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.hireId = event.params.hireId
  entity.approved = event.params.approved
  entity.by = event.params.by
  entity.noteHash = event.params.noteHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onHireDecided(event.params.hireId, event.params.approved, event.params.by, event.params.noteHash, event.block.timestamp)
}

export function handleHireSubmitted(event: HireSubmittedEvent): void {
  let entity = new HireSubmitted(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.hireId = event.params.hireId
  entity.positionId = event.params.positionId
  entity.workerId = event.params.workerId
  entity.by = event.params.by
  entity.contractHash = event.params.contractHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onHireSubmitted(event.params.hireId, event.params.positionId, event.params.workerId, event.params.by, event.params.contractHash, event.block.timestamp)
}

export function handleLotModulesSet(event: LotModulesSetEvent): void {
  let entity = new LotModulesSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.passport = event.params.passport
  entity.supplyChain = event.params.supplyChain
  entity.tags = event.params.tags

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleLotQcRecorded(event: LotQcRecordedEvent): void {
  let entity = new LotQcRecorded(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.siteId = event.params.siteId
  entity.inspector = event.params.inspector
  entity.result = event.params.result
  entity.scaleQty = event.params.scaleQty
  entity.gradeBps = event.params.gradeBps
  entity.reportHash = event.params.reportHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onLotQcRecorded(event.params.tokenId, event.params.inspector, event.params.result, event.params.scaleQty, event.params.gradeBps, event.params.reportHash, event.block.timestamp)
}

export function handleLotRegisteredAtSite(
  event: LotRegisteredAtSiteEvent,
): void {
  let entity = new LotRegisteredAtSite(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.siteId = event.params.siteId
  entity.company = event.params.company
  entity.registrar = event.params.registrar
  entity.seals = event.params.seals

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onLotRegisteredAtSite(event.params.tokenId, event.params.registrar, event.params.seals, event.block.timestamp)
}

export function handleOutputVerified(event: OutputVerifiedEvent): void {
  let entity = new OutputVerified(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.reportId = event.params.reportId
  entity.siteId = event.params.siteId
  entity.mineralType = event.params.mineralType
  entity.estimated = event.params.estimated
  entity.verified = event.params.verified

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onOutputVerified(event.params.reportId, event.params.siteId, event.params.mineralType, event.params.estimated, event.params.verified, event.logIndex, event.block.timestamp)
}

export function handlePositionClosed(event: PositionClosedEvent): void {
  let entity = new PositionClosed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.positionId = event.params.positionId
  entity.releasedSlots = event.params.releasedSlots
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onPositionClosed(event.params.positionId, event.params.reasonHash, event.block.timestamp)
}

export function handlePositionDecided(event: PositionDecidedEvent): void {
  let entity = new PositionDecided(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.positionId = event.params.positionId
  entity.approvedHeadcount = event.params.approvedHeadcount
  entity.by = event.params.by
  entity.noteHash = event.params.noteHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onPositionDecided(event.params.positionId, event.params.approvedHeadcount, event.params.by, event.params.noteHash, event.block.timestamp)
}

export function handlePositionRequested(event: PositionRequestedEvent): void {
  let entity = new PositionRequested(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.positionId = event.params.positionId
  entity.siteId = event.params.siteId
  entity.title = event.params.title
  entity.available = event.params.available
  entity.headcount = event.params.headcount
  entity.basis = event.params.basis
  entity.rate = event.params.rate

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onPositionRequested(event.params.positionId, event.params.siteId, event.params.title, event.params.available, event.params.headcount, event.params.basis, event.params.rate, event.transaction.from, event.block.timestamp)
}

export function handleReportInspected(event: ReportInspectedEvent): void {
  let entity = new ReportInspected(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.reportId = event.params.reportId
  entity.truthful = event.params.truthful
  entity.inspector = event.params.inspector
  entity.inspectorId = event.params.inspectorId
  entity.findingsHash = event.params.findingsHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onReportInspected(event.params.reportId, event.params.truthful, event.params.inspector, event.params.inspectorId, event.params.findingsHash, event.block.timestamp)
}

export function handleReportSubmitted(event: ReportSubmittedEvent): void {
  let entity = new ReportSubmitted(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.reportId = event.params.reportId
  entity.siteId = event.params.siteId
  entity.by = event.params.by
  entity.kind = event.params.kind
  entity.periodStart = event.params.periodStart
  entity.periodEnd = event.params.periodEnd
  entity.reportHash = event.params.reportHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onReportSubmitted(event.params.reportId, event.params.siteId, event.params.by, event.params.kind, event.params.periodStart, event.params.periodEnd, event.params.reportHash, event.block.timestamp)
}

export function handleTerminationRequested(
  event: TerminationRequestedEvent,
): void {
  let entity = new TerminationRequested(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.hireId = event.params.hireId
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onTerminationRequested(event.params.hireId, event.params.reasonHash, event.block.timestamp)
}

export function handleTunnelStatusChanged(
  event: TunnelStatusChangedEvent,
): void {
  let entity = new TunnelStatusChanged(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.siteId = event.params.siteId
  entity.tunnelId = event.params.tunnelId
  entity.from = event.params.from
  entity.to = event.params.to
  entity.reportId = event.params.reportId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onTunnelStatusChanged(event.params.siteId, event.params.tunnelId, event.params.to, event.params.reportId, event.block.timestamp)
}

export function handleVacancyOpened(event: VacancyOpenedEvent): void {
  let entity = new VacancyOpened(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.positionId = event.params.positionId
  entity.closesAt = event.params.closesAt
  entity.advertHash = event.params.advertHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onVacancyOpened(event.params.positionId, event.params.closesAt, event.params.advertHash, event.block.timestamp)
}
