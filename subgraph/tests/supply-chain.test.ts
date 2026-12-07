import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { BigInt, Address, Bytes } from "@graphprotocol/graph-ts"
import { CheckpointRecorded } from "../generated/schema"
import { CheckpointRecorded as CheckpointRecordedEvent } from "../generated/SupplyChain/SupplyChain"
import { handleCheckpointRecorded } from "../src/supply-chain"
import { createCheckpointRecordedEvent } from "./supply-chain-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let tokenId = BigInt.fromI32(234)
    let index = BigInt.fromI32(234)
    let cpType = 123
    let signer = Address.fromString(
      "0x0000000000000000000000000000000000000001"
    )
    let measuredQty = BigInt.fromI32(234)
    let referenceQty = BigInt.fromI32(234)
    let hopDeviationBps = 123
    let cumulativeDeviationBps = 123
    let condition = 123
    let evidenceHash = Bytes.fromI32(1234567890)
    let locationHash = Bytes.fromI32(1234567890)
    let newCheckpointRecordedEvent = createCheckpointRecordedEvent(
      tokenId,
      index,
      cpType,
      signer,
      measuredQty,
      referenceQty,
      hopDeviationBps,
      cumulativeDeviationBps,
      condition,
      evidenceHash,
      locationHash
    )
    handleCheckpointRecorded(newCheckpointRecordedEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("CheckpointRecorded created and stored", () => {
    assert.entityCount("CheckpointRecorded", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "CheckpointRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "tokenId",
      "234"
    )
    assert.fieldEquals(
      "CheckpointRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "index",
      "234"
    )
    assert.fieldEquals(
      "CheckpointRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "cpType",
      "123"
    )
    assert.fieldEquals(
      "CheckpointRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "signer",
      "0x0000000000000000000000000000000000000001"
    )
    assert.fieldEquals(
      "CheckpointRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "measuredQty",
      "234"
    )
    assert.fieldEquals(
      "CheckpointRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "referenceQty",
      "234"
    )
    assert.fieldEquals(
      "CheckpointRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "hopDeviationBps",
      "123"
    )
    assert.fieldEquals(
      "CheckpointRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "cumulativeDeviationBps",
      "123"
    )
    assert.fieldEquals(
      "CheckpointRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "condition",
      "123"
    )
    assert.fieldEquals(
      "CheckpointRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "evidenceHash",
      "0xd2029649"
    )
    assert.fieldEquals(
      "CheckpointRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "locationHash",
      "0xd2029649"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
