/**
 * State entities fed by MineNetRegistry, LotPassport, SupplyChain, Marketplace,
 * EscrowManager, LotFinance and MineSiteRegistry.
 */
import { afterEach, assert, describe, test, clearStore } from "matchstick-as/assembly/index"
import { BigInt } from "@graphprotocol/graph-ts"
import {
  handleCompanyRegistered,
  handleParticipantOnboarded,
  handleRoleGranted,
  handleRoleRequestApproved,
  handleRoleRequested,
  handleRoleRevoked,
} from "../src/mine-net-registry"
import {
  createCompanyRegisteredEvent,
  createParticipantOnboardedEvent,
  createRoleGrantedEvent,
  createRoleRequestApprovedEvent,
  createRoleRequestedEvent,
  createRoleRevokedEvent,
} from "./mine-net-registry-utils"
import {
  handleFlagRaised,
  handleFlagResolved,
  handlePassportEventRecorded,
  handleTransfer,
} from "../src/lot-passport"
import {
  createFlagRaisedEvent,
  createFlagResolvedEvent,
  createPassportEventRecordedEvent,
  createTransferEvent,
} from "./lot-passport-utils"
import { handleGradeDeclared, handleWeightRebaselined } from "../src/supply-chain"
import { createGradeDeclaredEvent, createWeightRebaselinedEvent } from "./supply-chain-utils"
import { handleListingCreated, handleListingSold } from "../src/marketplace"
import { createListingCreatedEvent, createListingSoldEvent } from "./marketplace-utils"
import { handleOrderOpened, handleOrderSettled } from "../src/escrow-manager"
import { createOrderOpenedEvent, createOrderSettledEvent } from "./escrow-manager-utils"
import { handleLoanFunded, handleLoanRepayment, handleLoanRequested } from "../src/lot-finance"
import {
  createLoanFundedEvent,
  createLoanRepaymentEvent,
  createLoanRequestedEvent,
} from "./lot-finance-utils"
import { handleExtractionLotted, handleExtractionRecorded } from "../src/mine-site-registry"
import {
  createExtractionLottedEvent,
  createExtractionRecordedEvent,
} from "./mine-site-registry-utils"
import { keccakOf } from "../src/state"
import { ALICE, BOB, CAROL, b32, big, hash, registerLot, registerSite } from "./state-helpers"

const ORG = b32("ORG-MINER")
const MINER_ROLE = keccakOf("MINER_ROLE")
const BUYER_ROLE = keccakOf("BUYER_ROLE")

describe("accounts and organisations", () => {
  afterEach(() => {
    clearStore()
  })

  test("onboarding links the account to its organisation", () => {
    handleCompanyRegistered(createCompanyRegisteredEvent(ORG, ALICE, MINER_ROLE, BOB))
    handleParticipantOnboarded(createParticipantOnboardedEvent(ALICE, MINER_ROLE, ORG, hash(1), big(500)))

    let a = ALICE.toHexString()
    assert.fieldEquals("Account", a, "onboarded", "true")
    assert.fieldEquals("Account", a, "organization", ORG.toHexString())
    assert.fieldEquals("Account", a, "licenceExpiry", "500")
    assert.fieldEquals("Organization", ORG.toHexString(), "registered", "true")
    assert.fieldEquals("Organization", ORG.toHexString(), "roleName", "MINER")
    assert.fieldEquals("Protocol", "minenet", "organizations", "1")
  })

  test("roles are granted once and can be revoked", () => {
    handleRoleGranted(createRoleGrantedEvent(MINER_ROLE, ALICE, BOB))
    handleRoleGranted(createRoleGrantedEvent(MINER_ROLE, ALICE, BOB))
    handleRoleGranted(createRoleGrantedEvent(BUYER_ROLE, ALICE, BOB))
    assert.fieldEquals("Account", ALICE.toHexString(), "roleNames", "[MINER, BUYER]")

    handleRoleRevoked(createRoleRevokedEvent(MINER_ROLE, ALICE, BOB))
    assert.fieldEquals("Account", ALICE.toHexString(), "roleNames", "[BUYER]")
  })

  test("a role request is approved by its authority", () => {
    handleRoleRequested(createRoleRequestedEvent(ALICE, BUYER_ROLE, hash(9), hash(2)))
    let id = ALICE.concat(BUYER_ROLE).toHexString()
    assert.fieldEquals("RoleRequest", id, "status", "PENDING")

    handleRoleRequestApproved(createRoleRequestApprovedEvent(ALICE, BUYER_ROLE, BOB, hash(3)))
    assert.fieldEquals("RoleRequest", id, "status", "APPROVED")
    assert.fieldEquals("RoleRequest", id, "decidedBy", BOB.toHexString())
  })
})

describe("lots", () => {
  afterEach(() => {
    clearStore()
  })

  test("registration creates the lot and counts it", () => {
    registerLot(1, ALICE, 25_000)
    assert.fieldEquals("Lot", "1", "quantity", "25000")
    assert.fieldEquals("Lot", "1", "miner", ALICE.toHexString())
    assert.fieldEquals("Lot", "1", "custodian", ALICE.toHexString())
    assert.fieldEquals("Lot", "1", "status", "REGISTERED")
    assert.fieldEquals("Protocol", "minenet", "lots", "1")
    assert.fieldEquals("Protocol", "minenet", "gramsRegistered", "25000")
  })

  test("transfer moves ownership", () => {
    registerLot(1, ALICE, 25_000)
    handleTransfer(createTransferEvent(ALICE, BOB, big(1)))
    assert.fieldEquals("Lot", "1", "owner", BOB.toHexString())
  })

  test("an open flag freezes the lot until it is dismissed", () => {
    registerLot(1, ALICE, 25_000)
    handleFlagRaised(createFlagRaisedEvent(big(7), big(1), BOB, hash(4)))
    assert.fieldEquals("Lot", "1", "frozen", "true")
    assert.fieldEquals("Lot", "1", "openFlags", "1")
    assert.fieldEquals("Protocol", "minenet", "frozenLots", "1")

    handleFlagResolved(createFlagResolvedEvent(big(7), big(1), 2, hash(5))) // DISMISSED
    assert.fieldEquals("LotFlag", "7", "status", "DISMISSED")
    assert.fieldEquals("Lot", "1", "frozen", "false")
    assert.fieldEquals("Protocol", "minenet", "frozenLots", "0")
  })

  test("an upheld flag leaves the lot under regulator hold", () => {
    registerLot(1, ALICE, 25_000)
    handleFlagRaised(createFlagRaisedEvent(big(7), big(1), BOB, hash(4)))
    handleFlagResolved(createFlagResolvedEvent(big(7), big(1), 3, hash(5))) // UPHELD
    assert.fieldEquals("Lot", "1", "regulatorHold", "true")
    assert.fieldEquals("Lot", "1", "frozen", "true")
  })

  test("passport events build the history; FROZEN sets the hold", () => {
    registerLot(1, ALICE, 25_000)
    handlePassportEventRecorded(
      createPassportEventRecordedEvent(big(1), big(0), 0, ALICE, ALICE, hash(6), BigInt.zero()),
    )
    handlePassportEventRecorded(
      createPassportEventRecordedEvent(big(1), big(1), 11, BOB, ALICE, hash(7), BigInt.zero()),
    )
    assert.fieldEquals("PassportEntry", "1-0", "eventName", "REGISTRATION")
    assert.fieldEquals("PassportEntry", "1-1", "eventName", "FROZEN")
    assert.fieldEquals("Lot", "1", "regulatorHold", "true")
  })

  test("supply chain updates grade and weight", () => {
    registerLot(1, ALICE, 25_000)
    handleGradeDeclared(createGradeDeclaredEvent(big(1), ALICE, 6_500))
    handleWeightRebaselined(createWeightRebaselinedEvent(big(1), BOB, big(24_000), hash(8)))
    assert.fieldEquals("Lot", "1", "declaredGradeBps", "6500")
    assert.fieldEquals("Lot", "1", "quantity", "24000")
    assert.fieldEquals("Lot", "1", "registeredQuantity", "25000")
  })
})

describe("market, escrow and finance", () => {
  afterEach(() => {
    clearStore()
  })

  test("a listing sold through escrow settles the order", () => {
    registerLot(1, ALICE, 25_000)
    handleListingCreated(
      createListingCreatedEvent(big(3), big(1), ALICE, CAROL, b32("USD"), 1, big(40), big(86_400), big(9_999), hash(1)),
    )
    assert.fieldEquals("Listing", "3", "priceCurrency", "USD")
    assert.fieldEquals("Listing", "3", "priceModel", "PER_KILOGRAM")

    handleOrderOpened(createOrderOpenedEvent(big(5), big(1), BOB, ALICE, CAROL, big(1_000), big(1_000), big(99)))
    handleListingSold(createListingSoldEvent(big(3), big(1), BOB, big(1_000), big(1_000), big(5)))
    assert.fieldEquals("Listing", "3", "status", "SOLD")
    assert.fieldEquals("Order", "5", "source", "LISTING")

    handleOrderSettled(createOrderSettledEvent(big(5), big(990), big(10)))
    assert.fieldEquals("Order", "5", "status", "SETTLED")
    assert.fieldEquals("Order", "5", "fee", "10")
  })

  test("a loan tracks repayments", () => {
    registerLot(1, ALICE, 25_000)
    handleLoanRequested(
      createLoanRequestedEvent(big(2), big(1), ALICE, BOB, CAROL, big(1_000), big(1_100), big(3_600)),
    )
    handleLoanFunded(createLoanFundedEvent(big(2), big(10_000), true))
    handleLoanRepayment(createLoanRepaymentEvent(big(2), ALICE, big(600), big(500)))
    assert.fieldEquals("Loan", "2", "status", "ACTIVE")
    assert.fieldEquals("Loan", "2", "repaid", "600")
    assert.fieldEquals("Loan", "2", "outstanding", "500")
  })
})

describe("sites", () => {
  afterEach(() => {
    clearStore()
  })

  test("site registration and extraction totals", () => {
    registerSite(4, ORG)
    assert.fieldEquals("Site", "4", "district", "Rutsiro")
    assert.fieldEquals("Site", "4", "status", "ACTIVE")
    assert.fieldEquals("Site", "4", "latitude", "-1950000")

    let gold = keccakOf("GOLD")
    handleExtractionRecorded(createExtractionRecordedEvent(big(4), gold, big(800), hash(1), ALICE))
    handleExtractionRecorded(createExtractionRecordedEvent(big(4), gold, big(200), hash(2), ALICE))
    handleExtractionLotted(createExtractionLottedEvent(big(4), gold, big(600)))
    let id = "4-" + gold.toHexString()
    assert.fieldEquals("SiteMineral", id, "mineralName", "GOLD")
    assert.fieldEquals("SiteMineral", id, "extracted", "1000")
    assert.fieldEquals("SiteMineral", id, "lotted", "600")
  })
})

