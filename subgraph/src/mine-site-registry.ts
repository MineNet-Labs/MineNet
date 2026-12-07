import {
  ConcessionGranted as ConcessionGrantedEvent,
  ConcessionRevoked as ConcessionRevokedEvent,
  ExtractionCeilingSet as ExtractionCeilingSetEvent,
  ExtractionLotted as ExtractionLottedEvent,
  ExtractionRecorded as ExtractionRecordedEvent,
  ExtractionReduced as ExtractionReducedEvent,
  InspectionRegistrySet as InspectionRegistrySetEvent,
  PassportSet as PassportSetEvent,
  ReserveDeclared as ReserveDeclaredEvent,
  ReserveVerified as ReserveVerifiedEvent,
  SafetyInspected as SafetyInspectedEvent,
  SafetyMeasureRecorded as SafetyMeasureRecordedEvent,
  SafetyPolicySet as SafetyPolicySetEvent,
  SiteLocationCorrected as SiteLocationCorrectedEvent,
  SiteOperationsSet as SiteOperationsSetEvent,
  SiteRegistered as SiteRegisteredEvent,
  SiteStatusChanged as SiteStatusChangedEvent,
  SiteValidated as SiteValidatedEvent,
  StaffDirectorySet as StaffDirectorySetEvent,
  ValidationRequiredSet as ValidationRequiredSetEvent,
} from "../generated/MineSiteRegistry/MineSiteRegistry"
import {
  ConcessionGranted,
  ConcessionRevoked,
  ExtractionCeilingSet,
  ExtractionLotted,
  ExtractionRecorded,
  ExtractionReduced,
  MineSiteRegistryInspectionRegistrySet,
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
  MineSiteRegistryStaffDirectorySet,
  ValidationRequiredSet,
} from "../generated/schema"
import {
  onConcessionGranted,
  onConcessionRevoked,
  onExtraction,
  onExtractionCeiling,
  onExtractionLotted,
  onExtractionReduced,
  onReserveDeclared,
  onReserveVerified,
  onSafetyInspected,
  onSiteLocationCorrected,
  onSiteRegistered,
  onSiteStatusChanged,
  onSiteValidated,
} from "./state-compliance"

export function handleConcessionGranted(event: ConcessionGrantedEvent): void {
  let entity = new ConcessionGranted(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.concessionId = event.params.concessionId
  entity.orgId = event.params.orgId
  entity.licenceId = event.params.licenceId
  entity.areaHash = event.params.areaHash
  entity.docHash = event.params.docHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onConcessionGranted(event.params.concessionId, event.params.orgId, event.params.licenceId, event.params.areaHash, event.params.docHash, event.block.timestamp)
}

export function handleConcessionRevoked(event: ConcessionRevokedEvent): void {
  let entity = new ConcessionRevoked(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.concessionId = event.params.concessionId
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onConcessionRevoked(event.params.concessionId, event.params.reasonHash, event.block.timestamp)
}

export function handleExtractionCeilingSet(
  event: ExtractionCeilingSetEvent,
): void {
  let entity = new ExtractionCeilingSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.siteId = event.params.siteId
  entity.mineralType = event.params.mineralType
  entity.ceiling = event.params.ceiling
  entity.docHash = event.params.docHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onExtractionCeiling(event.params.siteId, event.params.mineralType, event.params.ceiling, event.block.timestamp)
}

export function handleExtractionLotted(event: ExtractionLottedEvent): void {
  let entity = new ExtractionLotted(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.siteId = event.params.siteId
  entity.mineralType = event.params.mineralType
  entity.quantity = event.params.quantity

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onExtractionLotted(event.params.siteId, event.params.mineralType, event.params.quantity, event.block.timestamp)
}

export function handleExtractionRecorded(event: ExtractionRecordedEvent): void {
  let entity = new ExtractionRecorded(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.siteId = event.params.siteId
  entity.mineralType = event.params.mineralType
  entity.quantity = event.params.quantity
  entity.evidenceHash = event.params.evidenceHash
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onExtraction(event.params.siteId, event.params.mineralType, event.params.quantity, event.block.timestamp)
}

export function handleExtractionReduced(event: ExtractionReducedEvent): void {
  let entity = new ExtractionReduced(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.siteId = event.params.siteId
  entity.mineralType = event.params.mineralType
  entity.quantity = event.params.quantity
  entity.reasonHash = event.params.reasonHash
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onExtractionReduced(event.params.siteId, event.params.mineralType, event.params.quantity, event.block.timestamp)
}

export function handleInspectionRegistrySet(
  event: InspectionRegistrySetEvent,
): void {
  let entity = new MineSiteRegistryInspectionRegistrySet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.inspections = event.params.inspections

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handlePassportSet(event: PassportSetEvent): void {
  let entity = new PassportSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.passport = event.params.passport

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleReserveDeclared(event: ReserveDeclaredEvent): void {
  let entity = new ReserveDeclared(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.siteId = event.params.siteId
  entity.mineralType = event.params.mineralType
  entity.estimatedQty = event.params.estimatedQty
  entity.reportHash = event.params.reportHash
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onReserveDeclared(event.params.siteId, event.params.mineralType, event.params.estimatedQty, event.block.timestamp)
}

export function handleReserveVerified(event: ReserveVerifiedEvent): void {
  let entity = new ReserveVerified(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.siteId = event.params.siteId
  entity.mineralType = event.params.mineralType
  entity.by = event.params.by
  entity.reportHash = event.params.reportHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onReserveVerified(event.params.siteId, event.params.mineralType, event.block.timestamp)
}

export function handleSafetyInspected(event: SafetyInspectedEvent): void {
  let entity = new SafetyInspected(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.siteId = event.params.siteId
  entity.inspector = event.params.inspector
  entity.passed = event.params.passed
  entity.reportHash = event.params.reportHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onSafetyInspected(event.params.siteId, event.params.passed, event.block.timestamp)
}

export function handleSafetyMeasureRecorded(
  event: SafetyMeasureRecordedEvent,
): void {
  let entity = new SafetyMeasureRecorded(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.siteId = event.params.siteId
  entity.measure = event.params.measure
  entity.by = event.params.by
  entity.evidenceHash = event.params.evidenceHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleSafetyPolicySet(event: SafetyPolicySetEvent): void {
  let entity = new SafetyPolicySet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.gracePeriod = event.params.gracePeriod
  entity.recheckInterval = event.params.recheckInterval

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleSiteLocationCorrected(
  event: SiteLocationCorrectedEvent,
): void {
  let entity = new SiteLocationCorrected(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.siteId = event.params.siteId
  entity.location_latitude = event.params.location.latitude
  entity.location_longitude = event.params.location.longitude
  entity.location_elevation = event.params.location.elevation
  entity.location_province = event.params.location.province
  entity.location_district = event.params.location.district
  entity.location_sector = event.params.location.sector
  entity.location_cell = event.params.location.cell
  entity.location_village = event.params.location.village
  entity.surveyHash = event.params.surveyHash
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onSiteLocationCorrected(event.params.siteId, event.params.location.latitude, event.params.location.longitude, event.params.location.elevation, event.params.location.province, event.params.location.district, event.params.location.sector, event.params.location.cell, event.params.location.village, event.params.surveyHash, event.block.timestamp)
}

export function handleSiteOperationsSet(event: SiteOperationsSetEvent): void {
  let entity = new SiteOperationsSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.siteOperations = event.params.siteOperations

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleSiteRegistered(event: SiteRegisteredEvent): void {
  let entity = new SiteRegistered(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.siteId = event.params.siteId
  entity.concessionId = event.params.concessionId
  entity.orgId = event.params.orgId
  entity.siteRef = event.params.siteRef
  entity.location_latitude = event.params.location.latitude
  entity.location_longitude = event.params.location.longitude
  entity.location_elevation = event.params.location.elevation
  entity.location_province = event.params.location.province
  entity.location_district = event.params.location.district
  entity.location_sector = event.params.location.sector
  entity.location_cell = event.params.location.cell
  entity.location_village = event.params.location.village
  entity.surveyHash = event.params.surveyHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onSiteRegistered(event.params.siteId, event.params.concessionId, event.params.orgId, event.params.siteRef, event.params.location.latitude, event.params.location.longitude, event.params.location.elevation, event.params.location.province, event.params.location.district, event.params.location.sector, event.params.location.cell, event.params.location.village, event.params.surveyHash, event.block.timestamp)
}

export function handleSiteStatusChanged(event: SiteStatusChangedEvent): void {
  let entity = new SiteStatusChanged(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.siteId = event.params.siteId
  entity.status = event.params.status
  entity.by = event.params.by
  entity.evidenceHash = event.params.evidenceHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onSiteStatusChanged(event.params.siteId, event.params.status, event.block.timestamp)
}

export function handleSiteValidated(event: SiteValidatedEvent): void {
  let entity = new SiteValidated(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.siteId = event.params.siteId
  entity.status = event.params.status
  entity.validUntil = event.params.validUntil
  entity.reportHash = event.params.reportHash
  entity.regulator = event.params.regulator

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onSiteValidated(event.params.siteId, event.params.status, event.params.validUntil, event.block.timestamp)
}

export function handleStaffDirectorySet(event: StaffDirectorySetEvent): void {
  let entity = new MineSiteRegistryStaffDirectorySet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.staff = event.params.staff

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleValidationRequiredSet(
  event: ValidationRequiredSetEvent,
): void {
  let entity = new ValidationRequiredSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.required = event.params.required

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}
