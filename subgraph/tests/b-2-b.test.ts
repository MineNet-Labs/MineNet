import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { BigInt, Address, Bytes } from "@graphprotocol/graph-ts"
import { AdjustmentCleared } from "../generated/schema"
import { AdjustmentCleared as AdjustmentClearedEvent } from "../generated/B2B/B2B"
import { handleAdjustmentCleared } from "../src/b-2-b"
import { createAdjustmentClearedEvent } from "./b-2-b-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let agreementId = BigInt.fromI32(234)
    let index = BigInt.fromI32(234)
    let by = Address.fromString("0x0000000000000000000000000000000000000001")
    let newAdjustmentClearedEvent = createAdjustmentClearedEvent(
      agreementId,
      index,
      by
    )
    handleAdjustmentCleared(newAdjustmentClearedEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("AdjustmentCleared created and stored", () => {
    assert.entityCount("AdjustmentCleared", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "AdjustmentCleared",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "agreementId",
      "234"
    )
    assert.fieldEquals(
      "AdjustmentCleared",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "index",
      "234"
    )
    assert.fieldEquals(
      "AdjustmentCleared",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "by",
      "0x0000000000000000000000000000000000000001"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
