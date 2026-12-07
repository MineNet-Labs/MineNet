import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { Address, BigInt, Bytes } from "@graphprotocol/graph-ts"
import { AvailabilitySet } from "../generated/schema"
import { AvailabilitySet as AvailabilitySetEvent } from "../generated/InspectionRegistry/InspectionRegistry"
import { handleAvailabilitySet } from "../src/inspection-registry"
import { createAvailabilitySetEvent } from "./inspection-registry-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let inspector = Address.fromString(
      "0x0000000000000000000000000000000000000001"
    )
    let available = true
    let newAvailabilitySetEvent = createAvailabilitySetEvent(
      inspector,
      available
    )
    handleAvailabilitySet(newAvailabilitySetEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("AvailabilitySet created and stored", () => {
    assert.entityCount("AvailabilitySet", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "AvailabilitySet",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "inspector",
      "0x0000000000000000000000000000000000000001"
    )
    assert.fieldEquals(
      "AvailabilitySet",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "available",
      "true"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
