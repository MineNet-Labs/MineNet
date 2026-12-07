/**
 * Certificates, licences, concessions, sites and per-site extraction:
 * current state.
 */
import { BigInt, Bytes } from "@graphprotocol/graph-ts"
import {
  Certificate,
  Concession,
  Licence,
  Site,
  SiteMineral,
} from "../generated/schema"
import {
  certTypeName,
  getOrCreateAccount,
  getOrCreateOrganization,
  label,
  licenceTypeName,
  lotRef,
  mineralName,
} from "./state"

const SITE_STATUS: string[] = ["NONE", "ACTIVE", "DORMANT", "CLOSED", "SUSPENDED"]
const SITE_VALIDATION: string[] = ["UNVALIDATED", "GREEN", "YELLOW", "RED"]

// ---------------------------------------------------------------------------
// Certificates
// ---------------------------------------------------------------------------

export function onCertificateIssued(
  certId: BigInt,
  tokenId: BigInt,
  certType: Bytes,
  issuer: Bytes,
  expiresAt: BigInt,
  docHash: Bytes,
  timestamp: BigInt,
): void {
  let c = new Certificate(certId.toString())
  c.lot = lotRef(tokenId)
  c.certType = certType
  c.certTypeName = certTypeName(certType)
  c.issuer = getOrCreateAccount(issuer, timestamp).id
  c.expiresAt = expiresAt
  c.docHash = docHash
  c.revoked = false
  c.issuedAt = timestamp
  c.save()
}

export function onCertificateRevoked(
  certId: BigInt,
  by: Bytes,
  reasonHash: Bytes,
  timestamp: BigInt,
): void {
  let c = Certificate.load(certId.toString())
  if (c == null) return
  c.revoked = true
  c.revokedBy = by
  c.revokeReasonHash = reasonHash
  c.revokedAt = timestamp
  c.save()
}

// ---------------------------------------------------------------------------
// Licences
// ---------------------------------------------------------------------------

export function onLicenceIssued(
  licenceId: BigInt,
  orgId: Bytes,
  licenceType: Bytes,
  authority: Bytes,
  validFrom: BigInt,
  validUntil: BigInt,
  docHash: Bytes,
  timestamp: BigInt,
): void {
  let l = new Licence(licenceId.toString())
  l.organization = getOrCreateOrganization(orgId, timestamp).id
  l.licenceType = licenceType
  l.licenceTypeName = licenceTypeName(licenceType)
  l.authority = authority
  l.validFrom = validFrom
  l.validUntil = validUntil
  l.docHash = docHash
  l.status = "VALID"
  l.issuedAt = timestamp
  l.updatedAt = timestamp
  l.save()
}

export function onLicenceRenewed(
  licenceId: BigInt,
  validUntil: BigInt,
  docHash: Bytes,
  timestamp: BigInt,
): void {
  let l = Licence.load(licenceId.toString())
  if (l == null) return
  l.validUntil = validUntil
  l.docHash = docHash
  l.status = "VALID"
  l.updatedAt = timestamp
  l.save()
}

/**
 * EXPIRING_SOON only replaces VALID (a reminder never revives a suspended or
 * revoked licence). Other statuses are set as given.
 */
export function setLicenceStatus(
  licenceId: BigInt,
  status: string,
  reasonHash: Bytes | null,
  timestamp: BigInt,
): void {
  let l = Licence.load(licenceId.toString())
  if (l == null) return
  if (status == "EXPIRING_SOON" && l.status != "VALID") return
  l.status = status
  if (reasonHash !== null) l.lastReasonHash = reasonHash
  l.updatedAt = timestamp
  l.save()
}

// ---------------------------------------------------------------------------
// Concessions and sites
// ---------------------------------------------------------------------------

export function onConcessionGranted(
  concessionId: BigInt,
  orgId: Bytes,
  licenceId: BigInt,
  areaHash: Bytes,
  docHash: Bytes,
  timestamp: BigInt,
): void {
  let c = new Concession(concessionId.toString())
  c.organization = getOrCreateOrganization(orgId, timestamp).id
  c.licence = licenceId.toString()
  c.areaHash = areaHash
  c.docHash = docHash
  c.revoked = false
  c.grantedAt = timestamp
  c.updatedAt = timestamp
  c.save()
}

export function onConcessionRevoked(
  concessionId: BigInt,
  reasonHash: Bytes,
  timestamp: BigInt,
): void {
  let c = Concession.load(concessionId.toString())
  if (c == null) return
  c.revoked = true
  c.revokeReasonHash = reasonHash
  c.updatedAt = timestamp
  c.save()
}

export function onSiteRegistered(
  siteId: BigInt,
  concessionId: BigInt,
  orgId: Bytes,
  siteRef: Bytes,
  latitude: i32,
  longitude: i32,
  elevation: i32,
  province: string,
  district: string,
  sector: string,
  cell: string,
  village: string,
  surveyHash: Bytes,
  timestamp: BigInt,
): void {
  let s = new Site(siteId.toString())
  s.concession = concessionId.toString()
  s.organization = getOrCreateOrganization(orgId, timestamp).id
  s.siteRef = siteRef
  s.latitude = latitude
  s.longitude = longitude
  s.elevation = elevation
  s.province = province
  s.district = district
  s.sector = sector
  s.cell = cell
  s.village = village
  s.surveyHash = surveyHash
  s.status = "ACTIVE"
  s.validation = "UNVALIDATED"
  s.registeredAt = timestamp
  s.updatedAt = timestamp
  s.save()
}

function site(siteId: BigInt): Site | null {
  return Site.load(siteId.toString())
}

export function onSiteLocationCorrected(
  siteId: BigInt,
  latitude: i32,
  longitude: i32,
  elevation: i32,
  province: string,
  district: string,
  sector: string,
  cell: string,
  village: string,
  surveyHash: Bytes,
  timestamp: BigInt,
): void {
  let s = site(siteId)
  if (s == null) return
  s.latitude = latitude
  s.longitude = longitude
  s.elevation = elevation
  s.province = province
  s.district = district
  s.sector = sector
  s.cell = cell
  s.village = village
  s.surveyHash = surveyHash
  s.updatedAt = timestamp
  s.save()
}

export function onSiteStatusChanged(siteId: BigInt, status: i32, timestamp: BigInt): void {
  let s = site(siteId)
  if (s == null) return
  s.status = label(SITE_STATUS, status)
  s.updatedAt = timestamp
  s.save()
}

export function onSiteValidated(
  siteId: BigInt,
  validation: i32,
  validUntil: BigInt,
  timestamp: BigInt,
): void {
  let s = site(siteId)
  if (s == null) return
  s.validation = label(SITE_VALIDATION, validation)
  s.validUntil = validUntil
  s.updatedAt = timestamp
  s.save()
}

export function onSafetyInspected(siteId: BigInt, passed: boolean, timestamp: BigInt): void {
  let s = site(siteId)
  if (s == null) return
  s.lastSafetyInspectionPassed = passed
  s.lastSafetyInspectionAt = timestamp
  s.updatedAt = timestamp
  s.save()
}

// ---------------------------------------------------------------------------
// Extraction per site and mineral
// ---------------------------------------------------------------------------

function siteMineral(siteId: BigInt, mineralType: Bytes, timestamp: BigInt): SiteMineral {
  let id = siteId.toString() + "-" + mineralType.toHexString()
  let m = SiteMineral.load(id)
  if (m == null) {
    m = new SiteMineral(id)
    m.site = siteId.toString()
    m.mineralType = mineralType
    m.mineralName = mineralName(mineralType)
    m.extracted = BigInt.zero()
    m.lotted = BigInt.zero()
    m.reserveVerified = false
  }
  m.updatedAt = timestamp
  return m
}

export function onExtraction(
  siteId: BigInt,
  mineralType: Bytes,
  quantity: BigInt,
  timestamp: BigInt,
): void {
  let m = siteMineral(siteId, mineralType, timestamp)
  m.extracted = m.extracted.plus(quantity)
  m.save()
}

export function onExtractionReduced(
  siteId: BigInt,
  mineralType: Bytes,
  quantity: BigInt,
  timestamp: BigInt,
): void {
  let m = siteMineral(siteId, mineralType, timestamp)
  m.extracted = m.extracted.ge(quantity) ? m.extracted.minus(quantity) : BigInt.zero()
  m.save()
}

export function onExtractionLotted(
  siteId: BigInt,
  mineralType: Bytes,
  quantity: BigInt,
  timestamp: BigInt,
): void {
  let m = siteMineral(siteId, mineralType, timestamp)
  m.lotted = m.lotted.plus(quantity)
  m.save()
}

export function onExtractionCeiling(
  siteId: BigInt,
  mineralType: Bytes,
  ceiling: BigInt,
  timestamp: BigInt,
): void {
  let m = siteMineral(siteId, mineralType, timestamp)
  m.ceiling = ceiling
  m.save()
}

export function onReserveDeclared(
  siteId: BigInt,
  mineralType: Bytes,
  estimatedQty: BigInt,
  timestamp: BigInt,
): void {
  let m = siteMineral(siteId, mineralType, timestamp)
  m.declaredReserve = estimatedQty
  m.reserveVerified = false
  m.save()
}

export function onReserveVerified(
  siteId: BigInt,
  mineralType: Bytes,
  timestamp: BigInt,
): void {
  let m = siteMineral(siteId, mineralType, timestamp)
  m.reserveVerified = true
  m.save()
}
