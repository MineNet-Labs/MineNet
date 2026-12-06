import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { Bytes, Address, BigInt } from "@graphprotocol/graph-ts"
import { FeedSet } from "../generated/schema"
import { FeedSet as FeedSetEvent } from "../generated/MineralPriceOracle/MineralPriceOracle"
import { handleFeedSet } from "../src/mineral-price-oracle"
import { createFeedSetEvent } from "./mineral-price-oracle-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let mineralType = Bytes.fromI32(1234567890)
    let feed = Address.fromString("0x0000000000000000000000000000000000000001")
    let maxStaleness = BigInt.fromI32(234)
    let unit = Bytes.fromI32(1234567890)
    let newFeedSetEvent = createFeedSetEvent(
      mineralType,
      feed,
      maxStaleness,
      unit
    )
    handleFeedSet(newFeedSetEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("FeedSet created and stored", () => {
    assert.entityCount("FeedSet", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "FeedSet",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "mineralType",
      "0xd2029649"
    )
    assert.fieldEquals(
      "FeedSet",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "feed",
      "0x0000000000000000000000000000000000000001"
    )
    assert.fieldEquals(
      "FeedSet",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "maxStaleness",
      "234"
    )
    assert.fieldEquals(
      "FeedSet",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "unit",
      "0xd2029649"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
