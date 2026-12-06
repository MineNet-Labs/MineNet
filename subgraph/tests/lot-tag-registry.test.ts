import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { Address, BigInt, Bytes } from "@graphprotocol/graph-ts"
import { SealBinderSet } from "../generated/schema"
import { SealBinderSet as SealBinderSetEvent } from "../generated/LotTagRegistry/LotTagRegistry"
import { handleSealBinderSet } from "../src/lot-tag-registry"
import { createSealBinderSetEvent } from "./lot-tag-registry-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let binder = Address.fromString(
      "0x0000000000000000000000000000000000000001"
    )
    let newSealBinderSetEvent = createSealBinderSetEvent(binder)
    handleSealBinderSet(newSealBinderSetEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("SealBinderSet created and stored", () => {
    assert.entityCount("SealBinderSet", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "SealBinderSet",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "binder",
      "0x0000000000000000000000000000000000000001"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
