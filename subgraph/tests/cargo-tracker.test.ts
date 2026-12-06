import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { BigInt, Bytes, Address } from "@graphprotocol/graph-ts"
import { MaxSilenceSet } from "../generated/schema"
import { MaxSilenceSet as MaxSilenceSetEvent } from "../generated/CargoTracker/CargoTracker"
import { handleMaxSilenceSet } from "../src/cargo-tracker"
import { createMaxSilenceSetEvent } from "./cargo-tracker-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let maxSilence = BigInt.fromI32(234)
    let newMaxSilenceSetEvent = createMaxSilenceSetEvent(maxSilence)
    handleMaxSilenceSet(newMaxSilenceSetEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("MaxSilenceSet created and stored", () => {
    assert.entityCount("MaxSilenceSet", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "MaxSilenceSet",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "maxSilence",
      "234"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
