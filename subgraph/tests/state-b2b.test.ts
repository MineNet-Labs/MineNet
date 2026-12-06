/**
 * State entities fed by B2B (supply agreements) and B2BServices (service agreements).
 */
import { afterEach, assert, clearStore, describe, test } from "matchstick-as/assembly/index"
import { ethereum } from "@graphprotocol/graph-ts"
import {
  handleAdjustmentCleared,
  handleAdjustmentRequested,
  handleAgreementActivated,
  handleAgreementAmended,
  handleAgreementClosed,
  handleAgreementProposed,
  handleAgreementSigned,
  handleDeliveryAccepted,
  handleDeliveryArrived,
  handleDeliveryClosed,
  handleDeliveryDispatched,
  handleDeliveryFunded,
  handleTransporterAccepted,
} from "../src/b-2-b"
import {
  createAdjustmentClearedEvent,
  createAdjustmentRequestedEvent,
  createAgreementActivatedEvent,
  createAgreementAmendedEvent,
  createAgreementClosedEvent,
  createAgreementProposedEvent,
  createAgreementSignedEvent,
  createDeliveryAcceptedEvent,
  createDeliveryArrivedEvent,
  createDeliveryClosedEvent,
  createDeliveryDispatchedEvent,
  createDeliveryFundedEvent,
  createTransporterAcceptedEvent,
} from "./b-2-b-utils"
import {
  handleAgreementSigned as handleServiceSigned,
  handleJobAccepted,
  handleJobClaimed,
  handleJobClosed,
  handleJobFunded,
  handleServiceActivated,
  handleServiceProposed,
} from "../src/b-2-b-services"
import {
  createAgreementSignedEvent as createServiceSignedEvent,
  createJobAcceptedEvent,
  createJobClaimedEvent,
  createJobClosedEvent,
  createJobFundedEvent,
  createServiceActivatedEvent,
  createServiceProposedEvent,
} from "./b-2-b-services-utils"
import { keccakOf } from "../src/state"
import { ALICE, BOB, CAROL, b32, big, hash, registerLot } from "./state-helpers"

const MINER = b32("ORG-MINER")
const REFINERY = b32("ORG-REFINERY")

function u(n: i32): ethereum.Value {
  return ethereum.Value.fromUnsignedBigInt(big(n))
}

function supplyTerms(gramsPerDelivery: i32): ethereum.Tuple {
  let t = new ethereum.Tuple()
  t.push(ethereum.Value.fromFixedBytes(keccakOf("CASSITERITE")))
  t.push(u(gramsPerDelivery))
  t.push(u(200)) // tolerance bps
  t.push(u(6_000)) // min grade bps
  t.push(u(15)) // price per kg
  t.push(u(12)) // deliveries
  t.push(u(2_592_000)) // interval
  t.push(u(604_800)) // first offset
  return t
}

/** The proposer's account is the transaction sender. */
function proposeSupply(): void {
  let e = createAgreementProposedEvent(big(1), MINER, REFINERY, 1, supplyTerms(100_000), hash(1))
  e.transaction.from = ALICE
  handleAgreementProposed(e)
}

describe("supply agreements", () => {
  afterEach(() => {
    clearStore()
  })

  test("proposal, counter-offer, signatures and activation", () => {
    proposeSupply()
    handleAgreementSigned(createAgreementSignedEvent(big(1), big(1), 0, ALICE))
    assert.fieldEquals("SupplyAgreement", "1", "seller", "COUNTERPARTY")
    assert.fieldEquals("SupplyAgreement", "1", "mineralName", "CASSITERITE")
    assert.fieldEquals("SupplyAgreement", "1", "proposer", ALICE.toHexString())
    assert.fieldEquals("SupplyAgreement", "1", "proposerSigned", "true")

    // The counterparty amends: signatures reset, then the amender signs.
    handleAgreementAmended(createAgreementAmendedEvent(big(1), big(2), BOB, supplyTerms(120_000), hash(2)))
    handleAgreementSigned(createAgreementSignedEvent(big(1), big(2), 1, BOB))
    assert.fieldEquals("SupplyAgreement", "1", "version", "2")
    assert.fieldEquals("SupplyAgreement", "1", "quantityPerDelivery", "120000")
    assert.fieldEquals("SupplyAgreement", "1", "proposerSigned", "false")
    assert.fieldEquals("SupplyAgreement", "1", "counterpartySigned", "true")

    handleAgreementSigned(createAgreementSignedEvent(big(1), big(2), 0, ALICE))
    handleTransporterAccepted(createTransporterAcceptedEvent(big(1), big(2), CAROL))
    handleAgreementActivated(createAgreementActivatedEvent(big(1), big(2), big(1_000), big(9_000)))
    assert.fieldEquals("SupplyAgreement", "1", "status", "ACTIVE")
    assert.fieldEquals("SupplyAgreement", "1", "transporter", CAROL.toHexString())
    assert.fieldEquals("SupplyAgreement", "1", "lastDueAt", "9000")

    handleAgreementClosed(createAgreementClosedEvent(big(1), 4, true)) // TERMINATED
    assert.fieldEquals("SupplyAgreement", "1", "status", "TERMINATED")
    assert.fieldEquals("SupplyAgreement", "1", "closedForCause", "true")
  })

  test("a delivery from funding to acceptance", () => {
    proposeSupply()
    registerLot(7, BOB, 100_000)
    handleDeliveryFunded(createDeliveryFundedEvent(big(1), big(0), big(1_500), big(80)))
    assert.fieldEquals("SupplyDelivery", "1-0", "status", "FUNDED")

    handleDeliveryDispatched(createDeliveryDispatchedEvent(big(1), big(0), [big(7)], big(99_500), big(3), hash(4)))
    assert.fieldEquals("SupplyDelivery", "1-0", "lots", "[7]")
    handleDeliveryArrived(createDeliveryArrivedEvent(big(1), big(0), true))
    handleDeliveryAccepted(createDeliveryAcceptedEvent(big(1), big(0), big(1_490), big(10), big(80), false))

    assert.fieldEquals("SupplyDelivery", "1-0", "status", "ACCEPTED")
    assert.fieldEquals("SupplyAgreement", "1", "accepted", "1")
    assert.fieldEquals("SupplyAgreement", "1", "onTime", "1")
    assert.fieldEquals("SupplyAgreement", "1", "gramsDelivered", "99500")
  })

  test("adjustments and missed deliveries", () => {
    proposeSupply()
    handleAdjustmentRequested(createAdjustmentRequestedEvent(big(1), big(2), 0, big(80_000), big(16), big(5_000)))
    assert.fieldEquals("SupplyDelivery", "1-2", "adjustmentPending", "true")
    assert.fieldEquals("SupplyDelivery", "1-2", "adjustmentRequestedBy", "PROPOSER")
    handleAdjustmentCleared(createAdjustmentClearedEvent(big(1), big(2), BOB))
    assert.fieldEquals("SupplyDelivery", "1-2", "adjustmentPending", "false")
    assert.fieldEquals("SupplyDelivery", "1-2", "adjustedQuantity", "null")

    handleDeliveryClosed(createDeliveryClosedEvent(big(1), big(2), 8, big(0))) // MISSED
    assert.fieldEquals("SupplyDelivery", "1-2", "status", "MISSED")
    assert.fieldEquals("SupplyAgreement", "1", "missed", "1")
  })
})

function serviceTerms(): ethereum.Tuple {
  let t = new ethereum.Tuple()
  t.push(u(1)) // STORAGE
  t.push(u(1)) // the counterparty provides it
  t.push(u(250)) // rate per unit
  t.push(u(40)) // max units per job
  t.push(u(6)) // jobs
  t.push(u(2_592_000))
  t.push(u(0))
  return t
}

describe("service agreements", () => {
  afterEach(() => {
    clearStore()
  })

  test("a storage agreement bills its jobs", () => {
    let e = createServiceProposedEvent(big(1), MINER, REFINERY, serviceTerms(), hash(1))
    e.transaction.from = ALICE
    handleServiceProposed(e)
    assert.fieldEquals("ServiceAgreement", "1", "kind", "STORAGE")
    assert.fieldEquals("ServiceAgreement", "1", "provider", "COUNTERPARTY")

    handleServiceSigned(createServiceSignedEvent(big(1), big(1), 0, ALICE))
    handleServiceSigned(createServiceSignedEvent(big(1), big(1), 1, BOB))
    handleServiceActivated(createServiceActivatedEvent(big(1), big(1), big(100), big(900)))
    assert.fieldEquals("ServiceAgreement", "1", "status", "ACTIVE")

    handleJobFunded(createJobFundedEvent(big(1), big(0), big(10_000)))
    handleJobClaimed(createJobClaimedEvent(big(1), big(0), [big(7), big(8)], big(30), big(7_500), hash(2)))
    handleJobAccepted(createJobAcceptedEvent(big(1), big(0), big(7_500), big(2_500), true))
    assert.fieldEquals("ServiceJob", "1-0", "status", "ACCEPTED")
    assert.fieldEquals("ServiceJob", "1-0", "refs", "[7, 8]")
    assert.fieldEquals("ServiceAgreement", "1", "unitsBilled", "30")

    handleJobClosed(createJobClosedEvent(big(1), big(1), 7, big(10_000))) // DEFAULTED
    assert.fieldEquals("ServiceJob", "1-1", "status", "DEFAULTED")
    assert.fieldEquals("ServiceAgreement", "1", "defaulted", "1")
  })
})
