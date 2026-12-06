/**
 * Recurring B2B agreements: current state.
 *
 * B2B         -> SupplyAgreement, SupplyDelivery
 * B2BServices -> ServiceAgreement, ServiceJob
 *
 * Labels follow B2BLib (AgreementStatus, Side, DeliveryStatus) and
 * ServicesLib (ServiceKind, JobStatus), in declaration order. Deliveries and
 * jobs are created the first time one of their events is seen.
 *
 * Amending a proposal resets both signatures and the transporter's
 * acceptance; the amender's own AgreementSigned follows in the same tx.
 */
import { BigInt, Bytes } from "@graphprotocol/graph-ts"
import {
  ServiceAgreement,
  ServiceJob,
  SupplyAgreement,
  SupplyDelivery,
} from "../generated/schema"
import {
  bytes32ToString,
  getOrCreateAccount,
  getOrCreateOrganization,
  label,
  lotRef,
  mineralName,
  toInt,
} from "./state"

const AGREEMENT_STATUS: string[] = [
  "NONE",
  "PROPOSED",
  "ACTIVE",
  "COMPLETED",
  "TERMINATED",
  "REJECTED",
  "WITHDRAWN",
]
const SIDE: string[] = ["PROPOSER", "COUNTERPARTY"]
const SIDE_PROPOSER = 0
const DELIVERY_STATUS: string[] = [
  "SCHEDULED",
  "FUNDED",
  "DISPATCHED",
  "ARRIVED",
  "ACCEPTED",
  "DISPUTED",
  "SETTLED",
  "REJECTED",
  "MISSED",
  "DEFAULTED",
  "CANCELLED",
]
const SERVICE_KIND: string[] = [
  "HAULAGE",
  "STORAGE",
  "TOLL_PROCESSING",
  "TOLL_REFINING",
  "INSPECTION_ASSAY",
  "AUDIT",
  "CUSTOMS_CLEARING",
  "EQUIPMENT_RENTAL",
  "MAINTENANCE",
  "SECURITY",
  "CONSULTING",
  "LABOUR",
  "OTHER",
]
const JOB_STATUS: string[] = [
  "SCHEDULED",
  "FUNDED",
  "CLAIMED",
  "ACCEPTED",
  "DISPUTED",
  "SETTLED",
  "MISSED",
  "DEFAULTED",
  "CANCELLED",
]

/** A mineral code: a known keccak name, else the bytes32 text. */
function mineralCode(value: Bytes): string {
  let name = mineralName(value)
  return name.startsWith("0x") ? bytes32ToString(value) : name
}

function childId(agreementId: BigInt, index: BigInt): string {
  return agreementId.toString() + "-" + index.toString()
}

// ===========================================================================
// Supply agreements (B2B)
// ===========================================================================

function supply(agreementId: BigInt): SupplyAgreement | null {
  return SupplyAgreement.load(agreementId.toString())
}

function setSupplyTerms(
  a: SupplyAgreement,
  mineralType: Bytes,
  quantityPerDelivery: BigInt,
  quantityToleranceBps: i32,
  minGradeBps: i32,
  pricePerKg: BigInt,
  totalDeliveries: BigInt,
  deliveryInterval: BigInt,
  firstDeliveryOffset: BigInt,
  termsHash: Bytes,
): void {
  a.mineralType = mineralType
  a.mineralName = mineralCode(mineralType)
  a.quantityPerDelivery = quantityPerDelivery
  a.quantityToleranceBps = quantityToleranceBps
  a.minGradeBps = minGradeBps
  a.pricePerKg = pricePerKg
  a.totalDeliveries = toInt(totalDeliveries)
  a.deliveryInterval = deliveryInterval
  a.firstDeliveryOffset = firstDeliveryOffset
  a.termsHash = termsHash
}

export function onAgreementProposed(
  agreementId: BigInt,
  proposerOrg: Bytes,
  counterpartyOrg: Bytes,
  proposer: Bytes,
  seller: i32,
  mineralType: Bytes,
  quantityPerDelivery: BigInt,
  quantityToleranceBps: i32,
  minGradeBps: i32,
  pricePerKg: BigInt,
  totalDeliveries: BigInt,
  deliveryInterval: BigInt,
  firstDeliveryOffset: BigInt,
  termsHash: Bytes,
  timestamp: BigInt,
): void {
  let a = new SupplyAgreement(agreementId.toString())
  a.proposerOrg = getOrCreateOrganization(proposerOrg, timestamp).id
  a.counterpartyOrg = getOrCreateOrganization(counterpartyOrg, timestamp).id
  a.proposer = getOrCreateAccount(proposer, timestamp).id
  a.seller = label(SIDE, seller)
  setSupplyTerms(
    a,
    mineralType,
    quantityPerDelivery,
    quantityToleranceBps,
    minGradeBps,
    pricePerKg,
    totalDeliveries,
    deliveryInterval,
    firstDeliveryOffset,
    termsHash,
  )
  a.version = 1
  a.proposerSigned = false
  a.counterpartySigned = false
  a.transporterAccepted = false
  a.status = "PROPOSED"
  a.terminationRequested = false
  a.accepted = 0
  a.settled = 0
  a.rejected = 0
  a.missed = 0
  a.defaulted = 0
  a.cancelled = 0
  a.onTime = 0
  a.gramsDelivered = BigInt.zero()
  a.createdAt = timestamp
  a.updatedAt = timestamp
  a.save()
}

export function onAgreementAmended(
  agreementId: BigInt,
  version: BigInt,
  mineralType: Bytes,
  quantityPerDelivery: BigInt,
  quantityToleranceBps: i32,
  minGradeBps: i32,
  pricePerKg: BigInt,
  totalDeliveries: BigInt,
  deliveryInterval: BigInt,
  firstDeliveryOffset: BigInt,
  termsHash: Bytes,
  timestamp: BigInt,
): void {
  let a = supply(agreementId)
  if (a == null) return
  setSupplyTerms(
    a,
    mineralType,
    quantityPerDelivery,
    quantityToleranceBps,
    minGradeBps,
    pricePerKg,
    totalDeliveries,
    deliveryInterval,
    firstDeliveryOffset,
    termsHash,
  )
  a.version = toInt(version)
  a.proposerSigned = false
  a.counterpartySigned = false
  a.transporterAccepted = false
  a.updatedAt = timestamp
  a.save()
}

export function onAgreementSigned(agreementId: BigInt, side: i32, timestamp: BigInt): void {
  let a = supply(agreementId)
  if (a == null) return
  if (side == SIDE_PROPOSER) a.proposerSigned = true
  else a.counterpartySigned = true
  a.updatedAt = timestamp
  a.save()
}

export function onTransporterAccepted(agreementId: BigInt, transporter: Bytes, timestamp: BigInt): void {
  let a = supply(agreementId)
  if (a == null) return
  a.transporter = transporter
  a.transporterAccepted = true
  a.updatedAt = timestamp
  a.save()
}

export function onAgreementActivated(
  agreementId: BigInt,
  firstDueAt: BigInt,
  lastDueAt: BigInt,
  timestamp: BigInt,
): void {
  let a = supply(agreementId)
  if (a == null) return
  a.status = "ACTIVE"
  a.firstDueAt = firstDueAt
  a.lastDueAt = lastDueAt
  a.updatedAt = timestamp
  a.save()
}

export function onAgreementDeclined(
  agreementId: BigInt,
  status: i32,
  by: Bytes,
  reasonHash: Bytes,
  timestamp: BigInt,
): void {
  let a = supply(agreementId)
  if (a == null) return
  a.status = label(AGREEMENT_STATUS, status)
  a.declinedBy = by
  a.declineReasonHash = reasonHash
  a.updatedAt = timestamp
  a.save()
}

export function onTerminationRequested(
  agreementId: BigInt,
  side: i32,
  reasonHash: Bytes,
  timestamp: BigInt,
): void {
  let a = supply(agreementId)
  if (a == null) return
  a.terminationRequested = true
  a.terminationRequestedBy = label(SIDE, side)
  a.terminationReasonHash = reasonHash
  a.updatedAt = timestamp
  a.save()
}

export function onTerminationRequestWithdrawn(agreementId: BigInt, timestamp: BigInt): void {
  let a = supply(agreementId)
  if (a == null) return
  a.terminationRequested = false
  a.terminationRequestedBy = null
  a.terminationReasonHash = null
  a.updatedAt = timestamp
  a.save()
}

export function onAgreementClosed(
  agreementId: BigInt,
  status: i32,
  forCause: boolean,
  timestamp: BigInt,
): void {
  let a = supply(agreementId)
  if (a == null) return
  a.status = label(AGREEMENT_STATUS, status)
  a.closedForCause = forCause
  a.terminationRequested = false
  a.updatedAt = timestamp
  a.save()
}

// ---------------------------------------------------------------------------
// Deliveries
// ---------------------------------------------------------------------------

function delivery(agreementId: BigInt, index: BigInt, timestamp: BigInt): SupplyDelivery {
  let id = childId(agreementId, index)
  let d = SupplyDelivery.load(id)
  if (d == null) {
    d = new SupplyDelivery(id)
    d.agreement = agreementId.toString()
    d.index = index
    d.status = "SCHEDULED"
    d.lots = []
    d.adjustmentPending = false
    d.updatedAt = timestamp
  }
  return d
}

export function onDeliveryFunded(
  agreementId: BigInt,
  index: BigInt,
  goodsAmount: BigInt,
  transportFee: BigInt,
  timestamp: BigInt,
): void {
  let d = delivery(agreementId, index, timestamp)
  d.status = "FUNDED"
  d.goodsFunded = goodsAmount
  d.transportFee = transportFee
  d.updatedAt = timestamp
  d.save()
}

export function onDeliveryDispatched(
  agreementId: BigInt,
  index: BigInt,
  tokenIds: BigInt[],
  deliveredQty: BigInt,
  shipmentId: BigInt,
  evidenceHash: Bytes,
  timestamp: BigInt,
): void {
  let d = delivery(agreementId, index, timestamp)
  let lots: string[] = []
  for (let i = 0; i < tokenIds.length; i++) lots.push(lotRef(tokenIds[i]))
  d.status = "DISPATCHED"
  d.lots = lots
  d.deliveredQty = deliveredQty
  d.shipmentId = shipmentId
  d.evidenceHash = evidenceHash
  d.updatedAt = timestamp
  d.save()
}

export function onDeliveryArrived(
  agreementId: BigInt,
  index: BigInt,
  onTime: boolean,
  timestamp: BigInt,
): void {
  let d = delivery(agreementId, index, timestamp)
  d.status = "ARRIVED"
  d.onTime = onTime
  d.updatedAt = timestamp
  d.save()
  if (!onTime) return
  let a = supply(agreementId)
  if (a == null) return
  a.onTime = a.onTime + 1
  a.updatedAt = timestamp
  a.save()
}

function addGrams(a: SupplyAgreement, d: SupplyDelivery): void {
  let qty = d.deliveredQty
  if (qty !== null) a.gramsDelivered = a.gramsDelivered.plus(qty)
}

export function onDeliveryAccepted(
  agreementId: BigInt,
  index: BigInt,
  goodsPaid: BigInt,
  buyerRefund: BigInt,
  transportFee: BigInt,
  automatic: boolean,
  timestamp: BigInt,
): void {
  let d = delivery(agreementId, index, timestamp)
  d.status = "ACCEPTED"
  d.goodsPaid = goodsPaid
  d.buyerRefund = buyerRefund
  d.transportFee = transportFee
  d.automaticAcceptance = automatic
  d.titleTransferred = true
  d.updatedAt = timestamp
  d.save()
  let a = supply(agreementId)
  if (a == null) return
  a.accepted = a.accepted + 1
  addGrams(a, d)
  a.updatedAt = timestamp
  a.save()
}

export function onDeliveryDisputed(
  agreementId: BigInt,
  index: BigInt,
  by: Bytes,
  reasonHash: Bytes,
  timestamp: BigInt,
): void {
  let d = delivery(agreementId, index, timestamp)
  d.status = "DISPUTED"
  d.disputedBy = by
  d.disputeReasonHash = reasonHash
  d.updatedAt = timestamp
  d.save()
}

export function onSupplySettlementOffered(
  agreementId: BigInt,
  index: BigInt,
  side: i32,
  goodsAmount: BigInt,
  timestamp: BigInt,
): void {
  let d = delivery(agreementId, index, timestamp)
  if (side == SIDE_PROPOSER) d.proposerOffer = goodsAmount
  else d.counterpartyOffer = goodsAmount
  d.updatedAt = timestamp
  d.save()
}

export function onDeliverySettled(
  agreementId: BigInt,
  index: BigInt,
  goodsPaid: BigInt,
  buyerRefund: BigInt,
  titleTransferred: boolean,
  arbiter: Bytes,
  awardHash: Bytes,
  timestamp: BigInt,
): void {
  let d = delivery(agreementId, index, timestamp)
  d.status = "SETTLED"
  d.goodsPaid = goodsPaid
  d.buyerRefund = buyerRefund
  d.titleTransferred = titleTransferred
  d.arbiter = arbiter
  d.awardHash = awardHash
  d.updatedAt = timestamp
  d.save()
  let a = supply(agreementId)
  if (a == null) return
  a.settled = a.settled + 1
  if (titleTransferred) addGrams(a, d)
  a.updatedAt = timestamp
  a.save()
}

export function onDeliveryRejected(
  agreementId: BigInt,
  index: BigInt,
  tokenId: BigInt,
  feePaid: boolean,
  timestamp: BigInt,
): void {
  let d = delivery(agreementId, index, timestamp)
  d.status = "REJECTED"
  d.rejectedLot = lotRef(tokenId)
  d.feePaid = feePaid
  d.titleTransferred = false
  d.updatedAt = timestamp
  d.save()
  let a = supply(agreementId)
  if (a == null) return
  a.rejected = a.rejected + 1
  a.updatedAt = timestamp
  a.save()
}

export function onDeliveryClosed(
  agreementId: BigInt,
  index: BigInt,
  status: i32,
  refund: BigInt,
  timestamp: BigInt,
): void {
  let d = delivery(agreementId, index, timestamp)
  d.status = label(DELIVERY_STATUS, status)
  d.refund = refund
  d.adjustmentPending = false
  d.updatedAt = timestamp
  d.save()
  let a = supply(agreementId)
  if (a == null) return
  if (d.status == "MISSED") a.missed = a.missed + 1
  else if (d.status == "DEFAULTED") a.defaulted = a.defaulted + 1
  else if (d.status == "CANCELLED") a.cancelled = a.cancelled + 1
  a.updatedAt = timestamp
  a.save()
}

export function onAdjustmentRequested(
  agreementId: BigInt,
  index: BigInt,
  side: i32,
  quantity: BigInt,
  pricePerKg: BigInt,
  dueAt: BigInt,
  timestamp: BigInt,
): void {
  let d = delivery(agreementId, index, timestamp)
  d.adjustmentPending = true
  d.adjustmentRequestedBy = label(SIDE, side)
  d.adjustedQuantity = quantity
  d.adjustedPricePerKg = pricePerKg
  d.adjustedDueAt = dueAt
  d.updatedAt = timestamp
  d.save()
}

/** Confirmed: the adjusted figures now apply. Cleared: they are dropped. */
export function onAdjustmentDecided(
  agreementId: BigInt,
  index: BigInt,
  confirmed: boolean,
  timestamp: BigInt,
): void {
  let d = delivery(agreementId, index, timestamp)
  d.adjustmentPending = false
  if (!confirmed) {
    d.adjustmentRequestedBy = null
    d.adjustedQuantity = null
    d.adjustedPricePerKg = null
    d.adjustedDueAt = null
  }
  d.updatedAt = timestamp
  d.save()
}

// ===========================================================================
// Service agreements (B2BServices)
// ===========================================================================

function service(agreementId: BigInt): ServiceAgreement | null {
  return ServiceAgreement.load(agreementId.toString())
}

function setServiceTerms(
  a: ServiceAgreement,
  kind: i32,
  provider: i32,
  ratePerUnit: BigInt,
  maxUnitsPerJob: BigInt,
  totalJobs: BigInt,
  jobInterval: BigInt,
  firstJobOffset: BigInt,
  termsHash: Bytes,
): void {
  a.kind = label(SERVICE_KIND, kind)
  a.provider = label(SIDE, provider)
  a.ratePerUnit = ratePerUnit
  a.maxUnitsPerJob = maxUnitsPerJob
  a.totalJobs = toInt(totalJobs)
  a.jobInterval = jobInterval
  a.firstJobOffset = firstJobOffset
  a.termsHash = termsHash
}

export function onServiceProposed(
  agreementId: BigInt,
  proposerOrg: Bytes,
  counterpartyOrg: Bytes,
  proposer: Bytes,
  kind: i32,
  provider: i32,
  ratePerUnit: BigInt,
  maxUnitsPerJob: BigInt,
  totalJobs: BigInt,
  jobInterval: BigInt,
  firstJobOffset: BigInt,
  termsHash: Bytes,
  timestamp: BigInt,
): void {
  let a = new ServiceAgreement(agreementId.toString())
  a.proposerOrg = getOrCreateOrganization(proposerOrg, timestamp).id
  a.counterpartyOrg = getOrCreateOrganization(counterpartyOrg, timestamp).id
  a.proposer = getOrCreateAccount(proposer, timestamp).id
  setServiceTerms(a, kind, provider, ratePerUnit, maxUnitsPerJob, totalJobs, jobInterval, firstJobOffset, termsHash)
  a.version = 1
  a.proposerSigned = false
  a.counterpartySigned = false
  a.status = "PROPOSED"
  a.terminationRequested = false
  a.accepted = 0
  a.settled = 0
  a.missed = 0
  a.defaulted = 0
  a.cancelled = 0
  a.unitsBilled = BigInt.zero()
  a.createdAt = timestamp
  a.updatedAt = timestamp
  a.save()
}

export function onServiceAmended(
  agreementId: BigInt,
  version: BigInt,
  kind: i32,
  provider: i32,
  ratePerUnit: BigInt,
  maxUnitsPerJob: BigInt,
  totalJobs: BigInt,
  jobInterval: BigInt,
  firstJobOffset: BigInt,
  termsHash: Bytes,
  timestamp: BigInt,
): void {
  let a = service(agreementId)
  if (a == null) return
  setServiceTerms(a, kind, provider, ratePerUnit, maxUnitsPerJob, totalJobs, jobInterval, firstJobOffset, termsHash)
  a.version = toInt(version)
  a.proposerSigned = false
  a.counterpartySigned = false
  a.updatedAt = timestamp
  a.save()
}

export function onServiceSigned(agreementId: BigInt, side: i32, timestamp: BigInt): void {
  let a = service(agreementId)
  if (a == null) return
  if (side == SIDE_PROPOSER) a.proposerSigned = true
  else a.counterpartySigned = true
  a.updatedAt = timestamp
  a.save()
}

export function onServiceActivated(
  agreementId: BigInt,
  firstDueAt: BigInt,
  lastDueAt: BigInt,
  timestamp: BigInt,
): void {
  let a = service(agreementId)
  if (a == null) return
  a.status = "ACTIVE"
  a.firstDueAt = firstDueAt
  a.lastDueAt = lastDueAt
  a.updatedAt = timestamp
  a.save()
}

export function onServiceDeclined(
  agreementId: BigInt,
  status: i32,
  by: Bytes,
  reasonHash: Bytes,
  timestamp: BigInt,
): void {
  let a = service(agreementId)
  if (a == null) return
  a.status = label(AGREEMENT_STATUS, status)
  a.declinedBy = by
  a.declineReasonHash = reasonHash
  a.updatedAt = timestamp
  a.save()
}

export function onServiceTerminationRequested(
  agreementId: BigInt,
  side: i32,
  reasonHash: Bytes,
  timestamp: BigInt,
): void {
  let a = service(agreementId)
  if (a == null) return
  a.terminationRequested = true
  a.terminationRequestedBy = label(SIDE, side)
  a.terminationReasonHash = reasonHash
  a.updatedAt = timestamp
  a.save()
}

export function onServiceTerminationRequestWithdrawn(agreementId: BigInt, timestamp: BigInt): void {
  let a = service(agreementId)
  if (a == null) return
  a.terminationRequested = false
  a.terminationRequestedBy = null
  a.terminationReasonHash = null
  a.updatedAt = timestamp
  a.save()
}

export function onServiceClosed(
  agreementId: BigInt,
  status: i32,
  forCause: boolean,
  timestamp: BigInt,
): void {
  let a = service(agreementId)
  if (a == null) return
  a.status = label(AGREEMENT_STATUS, status)
  a.closedForCause = forCause
  a.terminationRequested = false
  a.updatedAt = timestamp
  a.save()
}

// ---------------------------------------------------------------------------
// Jobs
// ---------------------------------------------------------------------------

function job(agreementId: BigInt, index: BigInt, timestamp: BigInt): ServiceJob {
  let id = childId(agreementId, index)
  let j = ServiceJob.load(id)
  if (j == null) {
    j = new ServiceJob(id)
    j.agreement = agreementId.toString()
    j.index = index
    j.status = "SCHEDULED"
    j.updatedAt = timestamp
  }
  return j
}

export function onJobFunded(agreementId: BigInt, index: BigInt, amount: BigInt, timestamp: BigInt): void {
  let j = job(agreementId, index, timestamp)
  j.status = "FUNDED"
  j.funded = amount
  j.updatedAt = timestamp
  j.save()
}

export function onJobClaimed(
  agreementId: BigInt,
  index: BigInt,
  refs: BigInt[],
  units: BigInt,
  amount: BigInt,
  evidenceHash: Bytes,
  timestamp: BigInt,
): void {
  let j = job(agreementId, index, timestamp)
  j.status = "CLAIMED"
  j.refs = refs
  j.units = units
  j.amount = amount
  j.evidenceHash = evidenceHash
  j.updatedAt = timestamp
  j.save()
}

function billUnits(a: ServiceAgreement, j: ServiceJob): void {
  let units = j.units
  if (units !== null) a.unitsBilled = a.unitsBilled.plus(units)
}

export function onJobAccepted(
  agreementId: BigInt,
  index: BigInt,
  amount: BigInt,
  refund: BigInt,
  automatic: boolean,
  timestamp: BigInt,
): void {
  let j = job(agreementId, index, timestamp)
  j.status = "ACCEPTED"
  j.paid = amount
  j.refund = refund
  j.automaticAcceptance = automatic
  j.updatedAt = timestamp
  j.save()
  let a = service(agreementId)
  if (a == null) return
  a.accepted = a.accepted + 1
  billUnits(a, j)
  a.updatedAt = timestamp
  a.save()
}

export function onJobDisputed(agreementId: BigInt, index: BigInt, reasonHash: Bytes, timestamp: BigInt): void {
  let j = job(agreementId, index, timestamp)
  j.status = "DISPUTED"
  j.disputeReasonHash = reasonHash
  j.updatedAt = timestamp
  j.save()
}

export function onServiceSettlementOffered(
  agreementId: BigInt,
  index: BigInt,
  side: i32,
  amount: BigInt,
  timestamp: BigInt,
): void {
  let j = job(agreementId, index, timestamp)
  if (side == SIDE_PROPOSER) j.proposerOffer = amount
  else j.counterpartyOffer = amount
  j.updatedAt = timestamp
  j.save()
}

export function onJobSettled(
  agreementId: BigInt,
  index: BigInt,
  amount: BigInt,
  refund: BigInt,
  arbiter: Bytes,
  awardHash: Bytes,
  timestamp: BigInt,
): void {
  let j = job(agreementId, index, timestamp)
  j.status = "SETTLED"
  j.paid = amount
  j.refund = refund
  j.arbiter = arbiter
  j.awardHash = awardHash
  j.updatedAt = timestamp
  j.save()
  let a = service(agreementId)
  if (a == null) return
  a.settled = a.settled + 1
  billUnits(a, j)
  a.updatedAt = timestamp
  a.save()
}

export function onJobClosed(
  agreementId: BigInt,
  index: BigInt,
  status: i32,
  refund: BigInt,
  timestamp: BigInt,
): void {
  let j = job(agreementId, index, timestamp)
  j.status = label(JOB_STATUS, status)
  j.refund = refund
  j.updatedAt = timestamp
  j.save()
  let a = service(agreementId)
  if (a == null) return
  if (j.status == "MISSED") a.missed = a.missed + 1
  else if (j.status == "DEFAULTED") a.defaulted = a.defaulted + 1
  else if (j.status == "CANCELLED") a.cancelled = a.cancelled + 1
  a.updatedAt = timestamp
  a.save()
}
