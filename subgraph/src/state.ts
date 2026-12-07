/**
 * State entities: the current view of accounts, organisations and lots.
 *
 * The generated handlers keep writing one immutable entity per event (the
 * audit log). They also call the functions here, which update Account,
 * Organization, RoleRequest, Lot, PassportEntry, LotFlag and Protocol.
 * Functions take plain values, not event classes, so any data source can
 * call them.
 */
import {
  Address,
  BigInt,
  ByteArray,
  Bytes,
  crypto,
  ethereum,
} from "@graphprotocol/graph-ts"
import { LotPassport as LotPassportContract } from "../generated/LotPassport/LotPassport"
import {
  Account,
  Lot,
  LotFlag,
  Organization,
  PassportEntry,
  Protocol,
  RoleRequest,
} from "../generated/schema"

const I32_MAX = BigInt.fromI32(2147483647)

/**
 * A uint32 (or wider) event value as an Int field. BigInt.toI32() aborts the
 * whole subgraph when the value does not fit, so out-of-range values saturate
 * at 2^31 - 1 instead of halting indexing.
 */
export function toInt(value: BigInt): i32 {
  return value.gt(I32_MAX) ? 2147483647 : value.toI32()
}

const PROTOCOL_ID = "minenet"
const ZERO_ADDRESS = Address.zero()

// ---------------------------------------------------------------------------
// bytes32 labels
// ---------------------------------------------------------------------------

/** Role names as used on-chain: keccak256("<NAME>_ROLE"). */
const ROLE_NAMES: string[] = [
  "MINER",
  "REFINERY",
  "TRANSPORTER",
  "BUYER",
  "WAREHOUSE",
  "INSPECTOR",
  "AUDITOR",
  "REGULATOR",
  "ORACLE",
  "PROCESSOR",
  "CUSTOMS",
  "ACCREDITOR",
  "FINANCIER",
  "INSURER",
]

/** Mineral types: keccak256("<NAME>"). */
const MINERAL_NAMES: string[] = [
  "GOLD",
  "CASSITERITE",
  "COLTAN",
  "WOLFRAMITE",
  "TIN",
  "TANTALUM",
  "TUNGSTEN",
]

/** Certificate types: keccak256("<NAME>"). */
const CERT_TYPE_NAMES: string[] = [
  "ICGLR_CERTIFICATE",
  "EXPORT_PERMIT",
  "ROYALTY_RECEIPT",
  "ASSAY_CERTIFICATE",
]

/** Licence types: keccak256("<NAME>"). */
const LICENCE_TYPE_NAMES: string[] = [
  "MINING_LICENCE",
  "TRANSPORT_LICENCE",
  "EXPORT_LICENCE",
  "TRADING_LICENCE",
  "PROCESSING_LICENCE",
  "REFINING_LICENCE",
]

export function keccakOf(text: string): Bytes {
  return Bytes.fromByteArray(crypto.keccak256(ByteArray.fromUTF8(text)))
}

export function roleName(role: Bytes): string {
  if (role.equals(Bytes.fromHexString("0x" + "00".repeat(32)))) {
    return "DEFAULT_ADMIN"
  }
  for (let i = 0; i < ROLE_NAMES.length; i++) {
    if (role.equals(keccakOf(ROLE_NAMES[i] + "_ROLE"))) return ROLE_NAMES[i]
  }
  return role.toHexString()
}

function hashedName(value: Bytes, names: string[]): string {
  for (let i = 0; i < names.length; i++) {
    if (value.equals(keccakOf(names[i]))) return names[i]
  }
  return value.toHexString()
}

export function mineralName(mineral: Bytes): string {
  return hashedName(mineral, MINERAL_NAMES)
}

export function certTypeName(certType: Bytes): string {
  return hashedName(certType, CERT_TYPE_NAMES)
}

export function licenceTypeName(licenceType: Bytes): string {
  return hashedName(licenceType, LICENCE_TYPE_NAMES)
}

/**
 * A bytes32 holding a short string (right-padded ASCII, e.g. "USD"): the
 * string, or the hex when it isn't printable text.
 */
export function bytes32ToString(value: Bytes): string {
  let end = value.length
  while (end > 0 && value[end - 1] == 0) end--
  if (end == 0) return ""
  let out = ""
  for (let i = 0; i < end; i++) {
    let c = value[i]
    if (c < 32 || c > 126) return value.toHexString()
    out += String.fromCharCode(c)
  }
  return out
}

const LOT_STATUS: string[] = [
  "NONE",
  "REGISTERED",
  "INSPECTED",
  "REJECTED",
  "CONSUMED",
]

/** PassportLib.EventType, in declaration order. */
const PASSPORT_EVENTS: string[] = [
  "REGISTRATION",
  "DOCUMENT",
  "INSPECTION",
  "OWNERSHIP_TRANSFER",
  "CUSTODY_INITIATED",
  "CUSTODY_CONFIRMED",
  "CUSTODY_CANCELLED",
  "PROCESSING_INPUT",
  "PROCESSING_OUTPUT",
  "FLAG_RAISED",
  "FLAG_RESOLVED",
  "FROZEN",
  "UNFROZEN",
  "CORRECTION",
  "LIEN",
  "LIEN_RELEASED",
  "INSURED",
]
const EVENT_FROZEN = 11
const EVENT_UNFROZEN = 12

const FLAG_STATUS: string[] = ["NONE", "OPEN", "DISMISSED", "UPHELD"]
const FLAG_UPHELD = 3

const CUSTOMS_STATUS: string[] = ["NONE", "DECLARED", "RELEASED", "EXITED"]

export function label(names: string[], index: i32): string {
  return index >= 0 && index < names.length
    ? names[index]
    : "UNKNOWN_" + index.toString()
}

// ---------------------------------------------------------------------------
// Protocol counters
// ---------------------------------------------------------------------------

function protocol(): Protocol {
  let p = Protocol.load(PROTOCOL_ID)
  if (p == null) {
    p = new Protocol(PROTOCOL_ID)
    p.accounts = 0
    p.organizations = 0
    p.lots = 0
    p.gramsRegistered = BigInt.zero()
    p.openFlags = 0
    p.frozenLots = 0
  }
  return p
}

// ---------------------------------------------------------------------------
// Accounts and organisations
// ---------------------------------------------------------------------------

export function getOrCreateAccount(address: Bytes, timestamp: BigInt): Account {
  let account = Account.load(address)
  if (account == null) {
    account = new Account(address)
    account.roles = []
    account.roleNames = []
    account.onboarded = false
    account.suspended = false
    account.createdAt = timestamp
    account.updatedAt = timestamp
    account.save()
    // The zero address only stands in for "no owner" (mint/burn).
    if (!address.equals(ZERO_ADDRESS)) {
      let p = protocol()
      p.accounts = p.accounts + 1
      p.save()
    }
  }
  return account
}

export function getOrCreateOrganization(
  orgId: Bytes,
  timestamp: BigInt,
): Organization {
  let org = Organization.load(orgId)
  if (org == null) {
    org = new Organization(orgId)
    org.registered = false
    org.suspended = false
    org.createdAt = timestamp
    org.updatedAt = timestamp
    org.save()
    let p = protocol()
    p.organizations = p.organizations + 1
    p.save()
  }
  return org
}

export function onParticipantOnboarded(
  account: Bytes,
  orgId: Bytes,
  licenceHash: Bytes,
  licenceExpiry: BigInt,
  timestamp: BigInt,
): void {
  getOrCreateOrganization(orgId, timestamp)
  let a = getOrCreateAccount(account, timestamp)
  a.organization = orgId
  a.onboarded = true
  a.onboardedAt = timestamp
  a.licenceHash = licenceHash
  a.licenceExpiry = licenceExpiry
  a.updatedAt = timestamp
  a.save()
}

export function onCompanyRegistered(
  orgId: Bytes,
  account: Bytes,
  role: Bytes,
  timestamp: BigInt,
): void {
  getOrCreateAccount(account, timestamp)
  let org = getOrCreateOrganization(orgId, timestamp)
  org.admin = account
  org.role = role
  org.roleName = roleName(role)
  org.registered = true
  org.updatedAt = timestamp
  org.save()
}

export function setOrganizationSuspended(
  orgId: Bytes,
  suspended: boolean,
  timestamp: BigInt,
): void {
  let org = getOrCreateOrganization(orgId, timestamp)
  org.suspended = suspended
  org.updatedAt = timestamp
  org.save()
}

export function setOrganizationPayout(
  orgId: Bytes,
  payout: Bytes,
  timestamp: BigInt,
): void {
  let org = getOrCreateOrganization(orgId, timestamp)
  org.payout = payout
  org.updatedAt = timestamp
  org.save()
}

export function setAccountSuspended(
  account: Bytes,
  suspended: boolean,
  timestamp: BigInt,
): void {
  let a = getOrCreateAccount(account, timestamp)
  a.suspended = suspended
  a.updatedAt = timestamp
  a.save()
}

export function setAccountLicence(
  account: Bytes,
  licenceHash: Bytes,
  licenceExpiry: BigInt,
  timestamp: BigInt,
): void {
  let a = getOrCreateAccount(account, timestamp)
  a.licenceHash = licenceHash
  a.licenceExpiry = licenceExpiry
  a.updatedAt = timestamp
  a.save()
}

export function grantRole(account: Bytes, role: Bytes, timestamp: BigInt): void {
  let a = getOrCreateAccount(account, timestamp)
  let roles = a.roles
  for (let i = 0; i < roles.length; i++) {
    if (roles[i].equals(role)) return
  }
  roles.push(role)
  let names = a.roleNames
  names.push(roleName(role))
  a.roles = roles
  a.roleNames = names
  a.updatedAt = timestamp
  a.save()
}

export function revokeRole(account: Bytes, role: Bytes, timestamp: BigInt): void {
  let a = Account.load(account)
  if (a == null) return
  let roles: Bytes[] = []
  let names: string[] = []
  let current = a.roles
  for (let i = 0; i < current.length; i++) {
    if (!current[i].equals(role)) {
      roles.push(current[i])
      names.push(roleName(current[i]))
    }
  }
  a.roles = roles
  a.roleNames = names
  a.updatedAt = timestamp
  a.save()
}

// ---------------------------------------------------------------------------
// Role requests
// ---------------------------------------------------------------------------

function roleRequestId(account: Bytes, role: Bytes): Bytes {
  return account.concat(role)
}

export function onRoleRequested(
  account: Bytes,
  role: Bytes,
  authority: Bytes,
  evidenceHash: Bytes,
  timestamp: BigInt,
): void {
  getOrCreateAccount(account, timestamp)
  // A new request replaces a decided one for the same role.
  let r = new RoleRequest(roleRequestId(account, role))
  r.account = account
  r.role = role
  r.roleName = roleName(role)
  r.authority = authority
  r.status = "PENDING"
  r.evidenceHash = evidenceHash
  r.requestedAt = timestamp
  r.save()
}

export function decideRoleRequest(
  account: Bytes,
  role: Bytes,
  status: string,
  by: Bytes | null,
  decisionHash: Bytes | null,
  timestamp: BigInt,
): void {
  let r = RoleRequest.load(roleRequestId(account, role))
  if (r == null) return
  r.status = status
  r.decidedBy = by
  r.decisionHash = decisionHash
  r.decidedAt = timestamp
  r.save()
}

// ---------------------------------------------------------------------------
// Lots
// ---------------------------------------------------------------------------

function isFrozen(lot: Lot): boolean {
  return lot.regulatorHold || lot.openFlags > 0
}

/** Saves the lot, keeping Protocol.frozenLots in step with its frozen flag. */
function saveLot(lot: Lot, timestamp: BigInt): void {
  let frozen = isFrozen(lot)
  if (frozen != lot.frozen) {
    let p = protocol()
    p.frozenLots = p.frozenLots + (frozen ? 1 : -1)
    p.save()
    lot.frozen = frozen
  }
  lot.updatedAt = timestamp
  lot.save()
}

/**
 * Loads a lot, creating it on first sight. The ERC-721 mint (Transfer from
 * zero) arrives before LotRegistered, so either may create it; the details
 * come from LotPassport.getLot.
 */
export function getOrCreateLot(
  passport: Address,
  tokenId: BigInt,
  timestamp: BigInt,
): Lot {
  let id = tokenId.toString()
  let lot = Lot.load(id)
  if (lot != null) return lot

  lot = new Lot(id)
  lot.tokenId = tokenId
  lot.lotId = Bytes.fromHexString("0x" + "00".repeat(32))
  lot.quantity = BigInt.zero()
  lot.registeredQuantity = BigInt.zero()
  lot.status = "REGISTERED"
  lot.owner = getOrCreateAccount(ZERO_ADDRESS, timestamp).id
  lot.regulatorHold = false
  lot.openFlags = 0
  lot.frozen = false
  lot.escrowLocked = false
  lot.customsStatus = "NONE"
  lot.customsHold = false
  lot.registeredAt = timestamp
  lot.updatedAt = timestamp

  let call = LotPassportContract.bind(passport).try_getLot(tokenId)
  if (!call.reverted) {
    let data = call.value
    lot.lotId = data.lotId
    lot.mineralType = data.mineralType
    lot.mineralName = mineralName(data.mineralType)
    lot.quantity = data.quantity
    lot.registeredQuantity = data.quantity
    lot.status = label(LOT_STATUS, data.status)
    if (data.registeredAt.gt(BigInt.zero())) lot.registeredAt = data.registeredAt
    if (!data.custodian.equals(ZERO_ADDRESS)) {
      lot.custodian = getOrCreateAccount(data.custodian, timestamp).id
    }
  }
  lot.save()
  return lot
}

export function onLotRegistered(
  passport: Address,
  tokenId: BigInt,
  lotId: Bytes,
  miner: Bytes,
  quantity: BigInt,
  timestamp: BigInt,
): void {
  let lot = getOrCreateLot(passport, tokenId, timestamp)
  lot.lotId = lotId
  lot.miner = getOrCreateAccount(miner, timestamp).id
  lot.quantity = quantity
  lot.registeredQuantity = quantity
  if (lot.custodian === null) lot.custodian = miner
  saveLot(lot, timestamp)

  let p = protocol()
  p.lots = p.lots + 1
  p.gramsRegistered = p.gramsRegistered.plus(quantity)
  p.save()
}

export function onLotTransfer(
  passport: Address,
  tokenId: BigInt,
  to: Bytes,
  timestamp: BigInt,
): void {
  let lot = getOrCreateLot(passport, tokenId, timestamp)
  lot.owner = getOrCreateAccount(to, timestamp).id
  saveLot(lot, timestamp)
}

export function onCustodyChanged(
  passport: Address,
  tokenId: BigInt,
  to: Bytes,
  timestamp: BigInt,
): void {
  let lot = getOrCreateLot(passport, tokenId, timestamp)
  lot.custodian = getOrCreateAccount(to, timestamp).id
  saveLot(lot, timestamp)
}

export function onLotStatusChanged(
  passport: Address,
  tokenId: BigInt,
  status: i32,
  timestamp: BigInt,
): void {
  let lot = getOrCreateLot(passport, tokenId, timestamp)
  lot.status = label(LOT_STATUS, status)
  saveLot(lot, timestamp)
}

export function onLotSiteRecorded(
  passport: Address,
  tokenId: BigInt,
  siteId: BigInt,
  timestamp: BigInt,
): void {
  let lot = getOrCreateLot(passport, tokenId, timestamp)
  lot.siteId = siteId
  lot.site = siteId.toString()
  saveLot(lot, timestamp)
}

export function onEscrowLockChanged(
  passport: Address,
  tokenId: BigInt,
  locked: boolean,
  timestamp: BigInt,
): void {
  let lot = getOrCreateLot(passport, tokenId, timestamp)
  lot.escrowLocked = locked
  saveLot(lot, timestamp)
}

export function onPassportEvent(
  passport: Address,
  tokenId: BigInt,
  index: BigInt,
  eventType: i32,
  actor: Bytes,
  counterparty: Bytes,
  dataHash: Bytes,
  corrects: BigInt,
  event: ethereum.Event,
): void {
  let timestamp = event.block.timestamp
  let lot = getOrCreateLot(passport, tokenId, timestamp)

  let entry = new PassportEntry(tokenId.toString() + "-" + index.toString())
  entry.lot = lot.id
  entry.index = index
  entry.eventType = eventType
  entry.eventName = label(PASSPORT_EVENTS, eventType)
  entry.actor = actor
  entry.counterparty = counterparty
  entry.dataHash = dataHash
  entry.corrects = corrects
  entry.timestamp = timestamp
  entry.transactionHash = event.transaction.hash
  entry.save()

  // Regulator freeze / unfreeze are only visible as passport events.
  if (eventType == EVENT_FROZEN) {
    lot.regulatorHold = true
    saveLot(lot, timestamp)
  } else if (eventType == EVENT_UNFROZEN) {
    lot.regulatorHold = false
    saveLot(lot, timestamp)
  }
}

export function onFlagRaised(
  passport: Address,
  flagId: BigInt,
  tokenId: BigInt,
  raisedBy: Bytes,
  evidenceHash: Bytes,
  timestamp: BigInt,
): void {
  let lot = getOrCreateLot(passport, tokenId, timestamp)
  let flag = new LotFlag(flagId.toString())
  flag.lot = lot.id
  flag.raisedBy = raisedBy
  flag.evidenceHash = evidenceHash
  flag.status = "OPEN"
  flag.raisedAt = timestamp
  flag.save()

  lot.openFlags = lot.openFlags + 1
  saveLot(lot, timestamp)
  let p = protocol()
  p.openFlags = p.openFlags + 1
  p.save()
}

export function onFlagResolved(
  passport: Address,
  flagId: BigInt,
  tokenId: BigInt,
  status: i32,
  resolutionHash: Bytes,
  timestamp: BigInt,
): void {
  let lot = getOrCreateLot(passport, tokenId, timestamp)
  let flag = LotFlag.load(flagId.toString())
  let wasOpen = false
  if (flag != null) {
    wasOpen = flag.status == "OPEN"
    flag.status = label(FLAG_STATUS, status)
    flag.resolutionHash = resolutionHash
    flag.resolvedAt = timestamp
    flag.save()
  }
  if (wasOpen) {
    lot.openFlags = lot.openFlags > 0 ? lot.openFlags - 1 : 0
    let p = protocol()
    p.openFlags = p.openFlags > 0 ? p.openFlags - 1 : 0
    p.save()
  }
  // An upheld flag puts the lot under regulator hold (LotPassport.resolveFlag).
  if (status == FLAG_UPHELD) lot.regulatorHold = true
  saveLot(lot, timestamp)
}

// --- SupplyChain -------------------------------------------------------------
// SupplyChain events carry LotPassport token ids; lots are created by the
// passport first, so these only update lots that exist.

export function onLotSplit(
  parentId: BigInt,
  childIds: BigInt[],
  timestamp: BigInt,
): void {
  let parent = Lot.load(parentId.toString())
  if (parent == null) return
  for (let i = 0; i < childIds.length; i++) {
    let child = Lot.load(childIds[i].toString())
    if (child != null) {
      child.parent = parent.id
      saveLot(child, timestamp)
    }
  }
}

export function onWeightRebaselined(
  tokenId: BigInt,
  newQty: BigInt,
  timestamp: BigInt,
): void {
  let lot = Lot.load(tokenId.toString())
  if (lot == null) return
  lot.quantity = newQty
  saveLot(lot, timestamp)
}

export function onGrade(
  tokenId: BigInt,
  gradeBps: i32,
  attested: boolean,
  timestamp: BigInt,
): void {
  let lot = Lot.load(tokenId.toString())
  if (lot == null) return
  if (attested) lot.attestedGradeBps = gradeBps
  else lot.declaredGradeBps = gradeBps
  saveLot(lot, timestamp)
}

export function onCustomsStatus(
  tokenId: BigInt,
  status: i32,
  timestamp: BigInt,
): void {
  let lot = Lot.load(tokenId.toString())
  if (lot == null) return
  lot.customsStatus = label(CUSTOMS_STATUS, status)
  saveLot(lot, timestamp)
}

export function onCustomsHold(
  tokenId: BigInt,
  held: boolean,
  timestamp: BigInt,
): void {
  let lot = Lot.load(tokenId.toString())
  if (lot == null) return
  lot.customsHold = held
  saveLot(lot, timestamp)
}

/** Id of a lot entity for a LotPassport token id (the lot may not be indexed yet). */
export function lotRef(tokenId: BigInt): string {
  return tokenId.toString()
}
