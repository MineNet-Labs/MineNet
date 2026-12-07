import { newMockEvent } from "matchstick-as"
import { ethereum, BigInt, Bytes, Address } from "@graphprotocol/graph-ts"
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
  VacancyOpened
} from "../generated/SiteOperations/SiteOperations"

export function createBudgetUpdatedEvent(
  siteId: BigInt,
  currency: Bytes,
  headcount: BigInt,
  monthlyPayroll: BigInt,
  plannedMonthlyPayroll: BigInt,
  onboardingCosts: BigInt
): BudgetUpdated {
  let budgetUpdatedEvent = changetype<BudgetUpdated>(newMockEvent())

  budgetUpdatedEvent.parameters = new Array()

  budgetUpdatedEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  budgetUpdatedEvent.parameters.push(
    new ethereum.EventParam("currency", ethereum.Value.fromFixedBytes(currency))
  )
  budgetUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "headcount",
      ethereum.Value.fromUnsignedBigInt(headcount)
    )
  )
  budgetUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "monthlyPayroll",
      ethereum.Value.fromUnsignedBigInt(monthlyPayroll)
    )
  )
  budgetUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "plannedMonthlyPayroll",
      ethereum.Value.fromUnsignedBigInt(plannedMonthlyPayroll)
    )
  )
  budgetUpdatedEvent.parameters.push(
    new ethereum.EventParam(
      "onboardingCosts",
      ethereum.Value.fromUnsignedBigInt(onboardingCosts)
    )
  )

  return budgetUpdatedEvent
}

export function createEmploymentEndedEvent(
  hireId: BigInt,
  by: Address,
  reasonHash: Bytes
): EmploymentEnded {
  let employmentEndedEvent = changetype<EmploymentEnded>(newMockEvent())

  employmentEndedEvent.parameters = new Array()

  employmentEndedEvent.parameters.push(
    new ethereum.EventParam("hireId", ethereum.Value.fromUnsignedBigInt(hireId))
  )
  employmentEndedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  employmentEndedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return employmentEndedEvent
}

export function createHireDecidedEvent(
  hireId: BigInt,
  approved: boolean,
  by: Address,
  noteHash: Bytes
): HireDecided {
  let hireDecidedEvent = changetype<HireDecided>(newMockEvent())

  hireDecidedEvent.parameters = new Array()

  hireDecidedEvent.parameters.push(
    new ethereum.EventParam("hireId", ethereum.Value.fromUnsignedBigInt(hireId))
  )
  hireDecidedEvent.parameters.push(
    new ethereum.EventParam("approved", ethereum.Value.fromBoolean(approved))
  )
  hireDecidedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  hireDecidedEvent.parameters.push(
    new ethereum.EventParam("noteHash", ethereum.Value.fromFixedBytes(noteHash))
  )

  return hireDecidedEvent
}

export function createHireSubmittedEvent(
  hireId: BigInt,
  positionId: BigInt,
  workerId: Bytes,
  by: Address,
  contractHash: Bytes
): HireSubmitted {
  let hireSubmittedEvent = changetype<HireSubmitted>(newMockEvent())

  hireSubmittedEvent.parameters = new Array()

  hireSubmittedEvent.parameters.push(
    new ethereum.EventParam("hireId", ethereum.Value.fromUnsignedBigInt(hireId))
  )
  hireSubmittedEvent.parameters.push(
    new ethereum.EventParam(
      "positionId",
      ethereum.Value.fromUnsignedBigInt(positionId)
    )
  )
  hireSubmittedEvent.parameters.push(
    new ethereum.EventParam("workerId", ethereum.Value.fromFixedBytes(workerId))
  )
  hireSubmittedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  hireSubmittedEvent.parameters.push(
    new ethereum.EventParam(
      "contractHash",
      ethereum.Value.fromFixedBytes(contractHash)
    )
  )

  return hireSubmittedEvent
}

export function createLotModulesSetEvent(
  passport: Address,
  supplyChain: Address,
  tags: Address
): LotModulesSet {
  let lotModulesSetEvent = changetype<LotModulesSet>(newMockEvent())

  lotModulesSetEvent.parameters = new Array()

  lotModulesSetEvent.parameters.push(
    new ethereum.EventParam("passport", ethereum.Value.fromAddress(passport))
  )
  lotModulesSetEvent.parameters.push(
    new ethereum.EventParam(
      "supplyChain",
      ethereum.Value.fromAddress(supplyChain)
    )
  )
  lotModulesSetEvent.parameters.push(
    new ethereum.EventParam("tags", ethereum.Value.fromAddress(tags))
  )

  return lotModulesSetEvent
}

export function createLotQcRecordedEvent(
  tokenId: BigInt,
  siteId: BigInt,
  inspector: Address,
  result: i32,
  scaleQty: BigInt,
  gradeBps: i32,
  reportHash: Bytes
): LotQcRecorded {
  let lotQcRecordedEvent = changetype<LotQcRecorded>(newMockEvent())

  lotQcRecordedEvent.parameters = new Array()

  lotQcRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  lotQcRecordedEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  lotQcRecordedEvent.parameters.push(
    new ethereum.EventParam("inspector", ethereum.Value.fromAddress(inspector))
  )
  lotQcRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "result",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(result))
    )
  )
  lotQcRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "scaleQty",
      ethereum.Value.fromUnsignedBigInt(scaleQty)
    )
  )
  lotQcRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "gradeBps",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(gradeBps))
    )
  )
  lotQcRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "reportHash",
      ethereum.Value.fromFixedBytes(reportHash)
    )
  )

  return lotQcRecordedEvent
}

export function createLotRegisteredAtSiteEvent(
  tokenId: BigInt,
  siteId: BigInt,
  company: Address,
  registrar: Address,
  seals: BigInt
): LotRegisteredAtSite {
  let lotRegisteredAtSiteEvent = changetype<LotRegisteredAtSite>(newMockEvent())

  lotRegisteredAtSiteEvent.parameters = new Array()

  lotRegisteredAtSiteEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  lotRegisteredAtSiteEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  lotRegisteredAtSiteEvent.parameters.push(
    new ethereum.EventParam("company", ethereum.Value.fromAddress(company))
  )
  lotRegisteredAtSiteEvent.parameters.push(
    new ethereum.EventParam("registrar", ethereum.Value.fromAddress(registrar))
  )
  lotRegisteredAtSiteEvent.parameters.push(
    new ethereum.EventParam("seals", ethereum.Value.fromUnsignedBigInt(seals))
  )

  return lotRegisteredAtSiteEvent
}

export function createOutputVerifiedEvent(
  reportId: BigInt,
  siteId: BigInt,
  mineralType: Bytes,
  estimated: BigInt,
  verified: BigInt
): OutputVerified {
  let outputVerifiedEvent = changetype<OutputVerified>(newMockEvent())

  outputVerifiedEvent.parameters = new Array()

  outputVerifiedEvent.parameters.push(
    new ethereum.EventParam(
      "reportId",
      ethereum.Value.fromUnsignedBigInt(reportId)
    )
  )
  outputVerifiedEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  outputVerifiedEvent.parameters.push(
    new ethereum.EventParam(
      "mineralType",
      ethereum.Value.fromFixedBytes(mineralType)
    )
  )
  outputVerifiedEvent.parameters.push(
    new ethereum.EventParam(
      "estimated",
      ethereum.Value.fromUnsignedBigInt(estimated)
    )
  )
  outputVerifiedEvent.parameters.push(
    new ethereum.EventParam(
      "verified",
      ethereum.Value.fromUnsignedBigInt(verified)
    )
  )

  return outputVerifiedEvent
}

export function createPositionClosedEvent(
  positionId: BigInt,
  releasedSlots: BigInt,
  by: Address,
  reasonHash: Bytes
): PositionClosed {
  let positionClosedEvent = changetype<PositionClosed>(newMockEvent())

  positionClosedEvent.parameters = new Array()

  positionClosedEvent.parameters.push(
    new ethereum.EventParam(
      "positionId",
      ethereum.Value.fromUnsignedBigInt(positionId)
    )
  )
  positionClosedEvent.parameters.push(
    new ethereum.EventParam(
      "releasedSlots",
      ethereum.Value.fromUnsignedBigInt(releasedSlots)
    )
  )
  positionClosedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  positionClosedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return positionClosedEvent
}

export function createPositionDecidedEvent(
  positionId: BigInt,
  approvedHeadcount: BigInt,
  by: Address,
  noteHash: Bytes
): PositionDecided {
  let positionDecidedEvent = changetype<PositionDecided>(newMockEvent())

  positionDecidedEvent.parameters = new Array()

  positionDecidedEvent.parameters.push(
    new ethereum.EventParam(
      "positionId",
      ethereum.Value.fromUnsignedBigInt(positionId)
    )
  )
  positionDecidedEvent.parameters.push(
    new ethereum.EventParam(
      "approvedHeadcount",
      ethereum.Value.fromUnsignedBigInt(approvedHeadcount)
    )
  )
  positionDecidedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  positionDecidedEvent.parameters.push(
    new ethereum.EventParam("noteHash", ethereum.Value.fromFixedBytes(noteHash))
  )

  return positionDecidedEvent
}

export function createPositionRequestedEvent(
  positionId: BigInt,
  siteId: BigInt,
  title: Bytes,
  available: BigInt,
  headcount: BigInt,
  basis: i32,
  rate: BigInt
): PositionRequested {
  let positionRequestedEvent = changetype<PositionRequested>(newMockEvent())

  positionRequestedEvent.parameters = new Array()

  positionRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "positionId",
      ethereum.Value.fromUnsignedBigInt(positionId)
    )
  )
  positionRequestedEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  positionRequestedEvent.parameters.push(
    new ethereum.EventParam("title", ethereum.Value.fromFixedBytes(title))
  )
  positionRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "available",
      ethereum.Value.fromUnsignedBigInt(available)
    )
  )
  positionRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "headcount",
      ethereum.Value.fromUnsignedBigInt(headcount)
    )
  )
  positionRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "basis",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(basis))
    )
  )
  positionRequestedEvent.parameters.push(
    new ethereum.EventParam("rate", ethereum.Value.fromUnsignedBigInt(rate))
  )

  return positionRequestedEvent
}

export function createReportInspectedEvent(
  reportId: BigInt,
  truthful: boolean,
  inspector: Address,
  inspectorId: Bytes,
  findingsHash: Bytes
): ReportInspected {
  let reportInspectedEvent = changetype<ReportInspected>(newMockEvent())

  reportInspectedEvent.parameters = new Array()

  reportInspectedEvent.parameters.push(
    new ethereum.EventParam(
      "reportId",
      ethereum.Value.fromUnsignedBigInt(reportId)
    )
  )
  reportInspectedEvent.parameters.push(
    new ethereum.EventParam("truthful", ethereum.Value.fromBoolean(truthful))
  )
  reportInspectedEvent.parameters.push(
    new ethereum.EventParam("inspector", ethereum.Value.fromAddress(inspector))
  )
  reportInspectedEvent.parameters.push(
    new ethereum.EventParam(
      "inspectorId",
      ethereum.Value.fromFixedBytes(inspectorId)
    )
  )
  reportInspectedEvent.parameters.push(
    new ethereum.EventParam(
      "findingsHash",
      ethereum.Value.fromFixedBytes(findingsHash)
    )
  )

  return reportInspectedEvent
}

export function createReportSubmittedEvent(
  reportId: BigInt,
  siteId: BigInt,
  by: Address,
  kind: i32,
  periodStart: BigInt,
  periodEnd: BigInt,
  reportHash: Bytes
): ReportSubmitted {
  let reportSubmittedEvent = changetype<ReportSubmitted>(newMockEvent())

  reportSubmittedEvent.parameters = new Array()

  reportSubmittedEvent.parameters.push(
    new ethereum.EventParam(
      "reportId",
      ethereum.Value.fromUnsignedBigInt(reportId)
    )
  )
  reportSubmittedEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  reportSubmittedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  reportSubmittedEvent.parameters.push(
    new ethereum.EventParam(
      "kind",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(kind))
    )
  )
  reportSubmittedEvent.parameters.push(
    new ethereum.EventParam(
      "periodStart",
      ethereum.Value.fromUnsignedBigInt(periodStart)
    )
  )
  reportSubmittedEvent.parameters.push(
    new ethereum.EventParam(
      "periodEnd",
      ethereum.Value.fromUnsignedBigInt(periodEnd)
    )
  )
  reportSubmittedEvent.parameters.push(
    new ethereum.EventParam(
      "reportHash",
      ethereum.Value.fromFixedBytes(reportHash)
    )
  )

  return reportSubmittedEvent
}

export function createTerminationRequestedEvent(
  hireId: BigInt,
  by: Address,
  reasonHash: Bytes
): TerminationRequested {
  let terminationRequestedEvent =
    changetype<TerminationRequested>(newMockEvent())

  terminationRequestedEvent.parameters = new Array()

  terminationRequestedEvent.parameters.push(
    new ethereum.EventParam("hireId", ethereum.Value.fromUnsignedBigInt(hireId))
  )
  terminationRequestedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  terminationRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return terminationRequestedEvent
}

export function createTunnelStatusChangedEvent(
  siteId: BigInt,
  tunnelId: Bytes,
  from: i32,
  to: i32,
  reportId: BigInt
): TunnelStatusChanged {
  let tunnelStatusChangedEvent = changetype<TunnelStatusChanged>(newMockEvent())

  tunnelStatusChangedEvent.parameters = new Array()

  tunnelStatusChangedEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  tunnelStatusChangedEvent.parameters.push(
    new ethereum.EventParam("tunnelId", ethereum.Value.fromFixedBytes(tunnelId))
  )
  tunnelStatusChangedEvent.parameters.push(
    new ethereum.EventParam(
      "from",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(from))
    )
  )
  tunnelStatusChangedEvent.parameters.push(
    new ethereum.EventParam(
      "to",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(to))
    )
  )
  tunnelStatusChangedEvent.parameters.push(
    new ethereum.EventParam(
      "reportId",
      ethereum.Value.fromUnsignedBigInt(reportId)
    )
  )

  return tunnelStatusChangedEvent
}

export function createVacancyOpenedEvent(
  positionId: BigInt,
  closesAt: BigInt,
  advertHash: Bytes
): VacancyOpened {
  let vacancyOpenedEvent = changetype<VacancyOpened>(newMockEvent())

  vacancyOpenedEvent.parameters = new Array()

  vacancyOpenedEvent.parameters.push(
    new ethereum.EventParam(
      "positionId",
      ethereum.Value.fromUnsignedBigInt(positionId)
    )
  )
  vacancyOpenedEvent.parameters.push(
    new ethereum.EventParam(
      "closesAt",
      ethereum.Value.fromUnsignedBigInt(closesAt)
    )
  )
  vacancyOpenedEvent.parameters.push(
    new ethereum.EventParam(
      "advertHash",
      ethereum.Value.fromFixedBytes(advertHash)
    )
  )

  return vacancyOpenedEvent
}
