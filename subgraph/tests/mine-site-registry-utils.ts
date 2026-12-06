import { newMockEvent } from "matchstick-as"
import { ethereum, BigInt, Bytes, Address } from "@graphprotocol/graph-ts"
import {
  ConcessionGranted,
  ConcessionRevoked,
  ExtractionCeilingSet,
  ExtractionLotted,
  ExtractionRecorded,
  ExtractionReduced,
  InspectionRegistrySet,
  PassportSet,
  ReserveDeclared,
  ReserveVerified,
  SafetyInspected,
  SafetyMeasureRecorded,
  SafetyPolicySet,
  SiteLocationCorrected,
  SiteOperationsSet,
  SiteRegistered,
  SiteStatusChanged,
  SiteValidated,
  StaffDirectorySet,
  ValidationRequiredSet
} from "../generated/MineSiteRegistry/MineSiteRegistry"

export function createConcessionGrantedEvent(
  concessionId: BigInt,
  orgId: Bytes,
  licenceId: BigInt,
  areaHash: Bytes,
  docHash: Bytes
): ConcessionGranted {
  let concessionGrantedEvent = changetype<ConcessionGranted>(newMockEvent())

  concessionGrantedEvent.parameters = new Array()

  concessionGrantedEvent.parameters.push(
    new ethereum.EventParam(
      "concessionId",
      ethereum.Value.fromUnsignedBigInt(concessionId)
    )
  )
  concessionGrantedEvent.parameters.push(
    new ethereum.EventParam("orgId", ethereum.Value.fromFixedBytes(orgId))
  )
  concessionGrantedEvent.parameters.push(
    new ethereum.EventParam(
      "licenceId",
      ethereum.Value.fromUnsignedBigInt(licenceId)
    )
  )
  concessionGrantedEvent.parameters.push(
    new ethereum.EventParam("areaHash", ethereum.Value.fromFixedBytes(areaHash))
  )
  concessionGrantedEvent.parameters.push(
    new ethereum.EventParam("docHash", ethereum.Value.fromFixedBytes(docHash))
  )

  return concessionGrantedEvent
}

export function createConcessionRevokedEvent(
  concessionId: BigInt,
  by: Address,
  reasonHash: Bytes
): ConcessionRevoked {
  let concessionRevokedEvent = changetype<ConcessionRevoked>(newMockEvent())

  concessionRevokedEvent.parameters = new Array()

  concessionRevokedEvent.parameters.push(
    new ethereum.EventParam(
      "concessionId",
      ethereum.Value.fromUnsignedBigInt(concessionId)
    )
  )
  concessionRevokedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  concessionRevokedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return concessionRevokedEvent
}

export function createExtractionCeilingSetEvent(
  siteId: BigInt,
  mineralType: Bytes,
  ceiling: BigInt,
  docHash: Bytes
): ExtractionCeilingSet {
  let extractionCeilingSetEvent =
    changetype<ExtractionCeilingSet>(newMockEvent())

  extractionCeilingSetEvent.parameters = new Array()

  extractionCeilingSetEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  extractionCeilingSetEvent.parameters.push(
    new ethereum.EventParam(
      "mineralType",
      ethereum.Value.fromFixedBytes(mineralType)
    )
  )
  extractionCeilingSetEvent.parameters.push(
    new ethereum.EventParam(
      "ceiling",
      ethereum.Value.fromUnsignedBigInt(ceiling)
    )
  )
  extractionCeilingSetEvent.parameters.push(
    new ethereum.EventParam("docHash", ethereum.Value.fromFixedBytes(docHash))
  )

  return extractionCeilingSetEvent
}

export function createExtractionLottedEvent(
  siteId: BigInt,
  mineralType: Bytes,
  quantity: BigInt
): ExtractionLotted {
  let extractionLottedEvent = changetype<ExtractionLotted>(newMockEvent())

  extractionLottedEvent.parameters = new Array()

  extractionLottedEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  extractionLottedEvent.parameters.push(
    new ethereum.EventParam(
      "mineralType",
      ethereum.Value.fromFixedBytes(mineralType)
    )
  )
  extractionLottedEvent.parameters.push(
    new ethereum.EventParam(
      "quantity",
      ethereum.Value.fromUnsignedBigInt(quantity)
    )
  )

  return extractionLottedEvent
}

export function createExtractionRecordedEvent(
  siteId: BigInt,
  mineralType: Bytes,
  quantity: BigInt,
  evidenceHash: Bytes,
  by: Address
): ExtractionRecorded {
  let extractionRecordedEvent = changetype<ExtractionRecorded>(newMockEvent())

  extractionRecordedEvent.parameters = new Array()

  extractionRecordedEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  extractionRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "mineralType",
      ethereum.Value.fromFixedBytes(mineralType)
    )
  )
  extractionRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "quantity",
      ethereum.Value.fromUnsignedBigInt(quantity)
    )
  )
  extractionRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "evidenceHash",
      ethereum.Value.fromFixedBytes(evidenceHash)
    )
  )
  extractionRecordedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return extractionRecordedEvent
}

export function createExtractionReducedEvent(
  siteId: BigInt,
  mineralType: Bytes,
  quantity: BigInt,
  reasonHash: Bytes,
  by: Address
): ExtractionReduced {
  let extractionReducedEvent = changetype<ExtractionReduced>(newMockEvent())

  extractionReducedEvent.parameters = new Array()

  extractionReducedEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  extractionReducedEvent.parameters.push(
    new ethereum.EventParam(
      "mineralType",
      ethereum.Value.fromFixedBytes(mineralType)
    )
  )
  extractionReducedEvent.parameters.push(
    new ethereum.EventParam(
      "quantity",
      ethereum.Value.fromUnsignedBigInt(quantity)
    )
  )
  extractionReducedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )
  extractionReducedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return extractionReducedEvent
}

export function createInspectionRegistrySetEvent(
  inspections: Address
): InspectionRegistrySet {
  let inspectionRegistrySetEvent =
    changetype<InspectionRegistrySet>(newMockEvent())

  inspectionRegistrySetEvent.parameters = new Array()

  inspectionRegistrySetEvent.parameters.push(
    new ethereum.EventParam(
      "inspections",
      ethereum.Value.fromAddress(inspections)
    )
  )

  return inspectionRegistrySetEvent
}

export function createPassportSetEvent(passport: Address): PassportSet {
  let passportSetEvent = changetype<PassportSet>(newMockEvent())

  passportSetEvent.parameters = new Array()

  passportSetEvent.parameters.push(
    new ethereum.EventParam("passport", ethereum.Value.fromAddress(passport))
  )

  return passportSetEvent
}

export function createReserveDeclaredEvent(
  siteId: BigInt,
  mineralType: Bytes,
  estimatedQty: BigInt,
  reportHash: Bytes,
  by: Address
): ReserveDeclared {
  let reserveDeclaredEvent = changetype<ReserveDeclared>(newMockEvent())

  reserveDeclaredEvent.parameters = new Array()

  reserveDeclaredEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  reserveDeclaredEvent.parameters.push(
    new ethereum.EventParam(
      "mineralType",
      ethereum.Value.fromFixedBytes(mineralType)
    )
  )
  reserveDeclaredEvent.parameters.push(
    new ethereum.EventParam(
      "estimatedQty",
      ethereum.Value.fromUnsignedBigInt(estimatedQty)
    )
  )
  reserveDeclaredEvent.parameters.push(
    new ethereum.EventParam(
      "reportHash",
      ethereum.Value.fromFixedBytes(reportHash)
    )
  )
  reserveDeclaredEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return reserveDeclaredEvent
}

export function createReserveVerifiedEvent(
  siteId: BigInt,
  mineralType: Bytes,
  by: Address,
  reportHash: Bytes
): ReserveVerified {
  let reserveVerifiedEvent = changetype<ReserveVerified>(newMockEvent())

  reserveVerifiedEvent.parameters = new Array()

  reserveVerifiedEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  reserveVerifiedEvent.parameters.push(
    new ethereum.EventParam(
      "mineralType",
      ethereum.Value.fromFixedBytes(mineralType)
    )
  )
  reserveVerifiedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  reserveVerifiedEvent.parameters.push(
    new ethereum.EventParam(
      "reportHash",
      ethereum.Value.fromFixedBytes(reportHash)
    )
  )

  return reserveVerifiedEvent
}

export function createSafetyInspectedEvent(
  siteId: BigInt,
  inspector: Address,
  passed: boolean,
  reportHash: Bytes
): SafetyInspected {
  let safetyInspectedEvent = changetype<SafetyInspected>(newMockEvent())

  safetyInspectedEvent.parameters = new Array()

  safetyInspectedEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  safetyInspectedEvent.parameters.push(
    new ethereum.EventParam("inspector", ethereum.Value.fromAddress(inspector))
  )
  safetyInspectedEvent.parameters.push(
    new ethereum.EventParam("passed", ethereum.Value.fromBoolean(passed))
  )
  safetyInspectedEvent.parameters.push(
    new ethereum.EventParam(
      "reportHash",
      ethereum.Value.fromFixedBytes(reportHash)
    )
  )

  return safetyInspectedEvent
}

export function createSafetyMeasureRecordedEvent(
  siteId: BigInt,
  measure: i32,
  by: Address,
  evidenceHash: Bytes
): SafetyMeasureRecorded {
  let safetyMeasureRecordedEvent =
    changetype<SafetyMeasureRecorded>(newMockEvent())

  safetyMeasureRecordedEvent.parameters = new Array()

  safetyMeasureRecordedEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  safetyMeasureRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "measure",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(measure))
    )
  )
  safetyMeasureRecordedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  safetyMeasureRecordedEvent.parameters.push(
    new ethereum.EventParam(
      "evidenceHash",
      ethereum.Value.fromFixedBytes(evidenceHash)
    )
  )

  return safetyMeasureRecordedEvent
}

export function createSafetyPolicySetEvent(
  gracePeriod: BigInt,
  recheckInterval: BigInt
): SafetyPolicySet {
  let safetyPolicySetEvent = changetype<SafetyPolicySet>(newMockEvent())

  safetyPolicySetEvent.parameters = new Array()

  safetyPolicySetEvent.parameters.push(
    new ethereum.EventParam(
      "gracePeriod",
      ethereum.Value.fromUnsignedBigInt(gracePeriod)
    )
  )
  safetyPolicySetEvent.parameters.push(
    new ethereum.EventParam(
      "recheckInterval",
      ethereum.Value.fromUnsignedBigInt(recheckInterval)
    )
  )

  return safetyPolicySetEvent
}

export function createSiteLocationCorrectedEvent(
  siteId: BigInt,
  location: ethereum.Tuple,
  surveyHash: Bytes,
  by: Address
): SiteLocationCorrected {
  let siteLocationCorrectedEvent =
    changetype<SiteLocationCorrected>(newMockEvent())

  siteLocationCorrectedEvent.parameters = new Array()

  siteLocationCorrectedEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  siteLocationCorrectedEvent.parameters.push(
    new ethereum.EventParam("location", ethereum.Value.fromTuple(location))
  )
  siteLocationCorrectedEvent.parameters.push(
    new ethereum.EventParam(
      "surveyHash",
      ethereum.Value.fromFixedBytes(surveyHash)
    )
  )
  siteLocationCorrectedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return siteLocationCorrectedEvent
}

export function createSiteOperationsSetEvent(
  siteOperations: Address
): SiteOperationsSet {
  let siteOperationsSetEvent = changetype<SiteOperationsSet>(newMockEvent())

  siteOperationsSetEvent.parameters = new Array()

  siteOperationsSetEvent.parameters.push(
    new ethereum.EventParam(
      "siteOperations",
      ethereum.Value.fromAddress(siteOperations)
    )
  )

  return siteOperationsSetEvent
}

export function createSiteRegisteredEvent(
  siteId: BigInt,
  concessionId: BigInt,
  orgId: Bytes,
  siteRef: Bytes,
  location: ethereum.Tuple,
  surveyHash: Bytes
): SiteRegistered {
  let siteRegisteredEvent = changetype<SiteRegistered>(newMockEvent())

  siteRegisteredEvent.parameters = new Array()

  siteRegisteredEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  siteRegisteredEvent.parameters.push(
    new ethereum.EventParam(
      "concessionId",
      ethereum.Value.fromUnsignedBigInt(concessionId)
    )
  )
  siteRegisteredEvent.parameters.push(
    new ethereum.EventParam("orgId", ethereum.Value.fromFixedBytes(orgId))
  )
  siteRegisteredEvent.parameters.push(
    new ethereum.EventParam("siteRef", ethereum.Value.fromFixedBytes(siteRef))
  )
  siteRegisteredEvent.parameters.push(
    new ethereum.EventParam("location", ethereum.Value.fromTuple(location))
  )
  siteRegisteredEvent.parameters.push(
    new ethereum.EventParam(
      "surveyHash",
      ethereum.Value.fromFixedBytes(surveyHash)
    )
  )

  return siteRegisteredEvent
}

export function createSiteStatusChangedEvent(
  siteId: BigInt,
  status: i32,
  by: Address,
  evidenceHash: Bytes
): SiteStatusChanged {
  let siteStatusChangedEvent = changetype<SiteStatusChanged>(newMockEvent())

  siteStatusChangedEvent.parameters = new Array()

  siteStatusChangedEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  siteStatusChangedEvent.parameters.push(
    new ethereum.EventParam(
      "status",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(status))
    )
  )
  siteStatusChangedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  siteStatusChangedEvent.parameters.push(
    new ethereum.EventParam(
      "evidenceHash",
      ethereum.Value.fromFixedBytes(evidenceHash)
    )
  )

  return siteStatusChangedEvent
}

export function createSiteValidatedEvent(
  siteId: BigInt,
  status: i32,
  validUntil: BigInt,
  reportHash: Bytes,
  regulator: Address
): SiteValidated {
  let siteValidatedEvent = changetype<SiteValidated>(newMockEvent())

  siteValidatedEvent.parameters = new Array()

  siteValidatedEvent.parameters.push(
    new ethereum.EventParam("siteId", ethereum.Value.fromUnsignedBigInt(siteId))
  )
  siteValidatedEvent.parameters.push(
    new ethereum.EventParam(
      "status",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(status))
    )
  )
  siteValidatedEvent.parameters.push(
    new ethereum.EventParam(
      "validUntil",
      ethereum.Value.fromUnsignedBigInt(validUntil)
    )
  )
  siteValidatedEvent.parameters.push(
    new ethereum.EventParam(
      "reportHash",
      ethereum.Value.fromFixedBytes(reportHash)
    )
  )
  siteValidatedEvent.parameters.push(
    new ethereum.EventParam("regulator", ethereum.Value.fromAddress(regulator))
  )

  return siteValidatedEvent
}

export function createStaffDirectorySetEvent(
  staff: Address
): StaffDirectorySet {
  let staffDirectorySetEvent = changetype<StaffDirectorySet>(newMockEvent())

  staffDirectorySetEvent.parameters = new Array()

  staffDirectorySetEvent.parameters.push(
    new ethereum.EventParam("staff", ethereum.Value.fromAddress(staff))
  )

  return staffDirectorySetEvent
}

export function createValidationRequiredSetEvent(
  required: boolean
): ValidationRequiredSet {
  let validationRequiredSetEvent =
    changetype<ValidationRequiredSet>(newMockEvent())

  validationRequiredSetEvent.parameters = new Array()

  validationRequiredSetEvent.parameters.push(
    new ethereum.EventParam("required", ethereum.Value.fromBoolean(required))
  )

  return validationRequiredSetEvent
}
