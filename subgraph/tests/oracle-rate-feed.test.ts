import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { BigInt, Address } from "@graphprotocol/graph-ts"
import { MaxDeviationSet } from "../generated/schema"
import { MaxDeviationSet as MaxDeviationSetEvent } from "../generated/OracleRateFeed/OracleRateFeed"
import { handleMaxDeviationSet } from "../src/oracle-rate-feed"
import { createMaxDeviationSetEvent } from "./oracle-rate-feed-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let maxDeviationBps = 123
    let newMaxDeviationSetEvent = createMaxDeviationSetEvent(maxDeviationBps)
    handleMaxDeviationSet(newMaxDeviationSetEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("MaxDeviationSet created and stored", () => {
    assert.entityCount("MaxDeviationSet", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "MaxDeviationSet",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "maxDeviationBps",
      "123"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
