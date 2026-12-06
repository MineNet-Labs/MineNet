/**
 * Shared fixtures for the state-entity tests (not a test file itself).
 */
import { Address, BigInt, Bytes, ethereum } from "@graphprotocol/graph-ts"
import { createMockedFunction, newMockEvent } from "matchstick-as/assembly/index"
import { handleLotRegistered } from "../src/lot-passport"
import { createLotRegisteredEvent } from "./lot-passport-utils"
import { handleLicenceIssued } from "../src/licence-registry"
import { createLicenceIssuedEvent } from "./licence-registry-utils"
import { handleConcessionGranted, handleSiteRegistered } from "../src/mine-site-registry"
import { createConcessionGrantedEvent, createSiteRegisteredEvent } from "./mine-site-registry-utils"

/** Address newMockEvent() gives every event (so the LotPassport the handlers bind to). */
export const PASSPORT = Address.fromString(newMockEvent().address.toHexString())

export const ALICE = Address.fromString("0x00000000000000000000000000000000000a11ce")
export const BOB = Address.fromString("0x0000000000000000000000000000000000000b0b")
export const CAROL = Address.fromString("0x00000000000000000000000000000000000ca401")
export const DAVE = Address.fromString("0x0000000000000000000000000000000000000da7")

/** A bytes32 holding short ASCII text, right-padded with zeros (like Solidity's bytes32("USD")). */
export function b32(text: string): Bytes {
  let out = new Bytes(32)
  for (let i = 0; i < text.length && i < 32; i++) out[i] = text.charCodeAt(i) as u8
  return out
}

/** A bytes32 filled with one byte value, handy as a distinct hash. */
export function hash(n: i32): Bytes {
  let out = new Bytes(32)
  for (let i = 0; i < 32; i++) out[i] = n as u8
  return out
}

export function big(n: i32): BigInt {
  return BigInt.fromI32(n)
}

/** LotPassport.getLot reverts, so lots take their data from LotRegistered alone. */
export function mockGetLotReverts(tokenId: BigInt): void {
  createMockedFunction(
    PASSPORT,
    "getLot",
    "getLot(uint256):((bytes32,bytes32,uint128,uint64,uint8,bool,uint32,address))",
  )
    .withArgs([ethereum.Value.fromUnsignedBigInt(tokenId)])
    .reverts()
}

/** Registers a lot through the real LotPassport handler. */
export function registerLot(tokenId: i32, miner: Address, grams: i32): void {
  let id = big(tokenId)
  mockGetLotReverts(id)
  handleLotRegistered(createLotRegisteredEvent(id, hash(tokenId), miner, big(grams)))
}

/** Sets the block timestamp of a mock event. */
export function at<T extends ethereum.Event>(event: T, timestamp: i32): T {
  event.block.timestamp = big(timestamp)
  return event
}

/** Registers licence 1, concession 1 and site `siteId` for organisation `orgId`. */
export function registerSite(siteId: i32, orgId: Bytes): void {
  handleLicenceIssued(
    createLicenceIssuedEvent(big(1), orgId, hash(0x11), hash(0x12), big(0), big(1_000_000), hash(0x13)),
  )
  handleConcessionGranted(createConcessionGrantedEvent(big(1), orgId, big(1), hash(0x21), hash(0x22)))
  let location = new ethereum.Tuple()
  location.push(ethereum.Value.fromI32(-1_950_000))
  location.push(ethereum.Value.fromI32(30_060_000))
  location.push(ethereum.Value.fromI32(1_500))
  location.push(ethereum.Value.fromString("Western"))
  location.push(ethereum.Value.fromString("Rutsiro"))
  location.push(ethereum.Value.fromString("Gihango"))
  location.push(ethereum.Value.fromString("Bugina"))
  location.push(ethereum.Value.fromString("Kabuga"))
  handleSiteRegistered(
    createSiteRegisteredEvent(big(siteId), big(1), orgId, b32("SITE-" + siteId.toString()), location, hash(0x23)),
  )
}
