import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { BigInt, Address, Bytes } from "@graphprotocol/graph-ts"
import { BuyRequestCancelled } from "../generated/schema"
import { BuyRequestCancelled as BuyRequestCancelledEvent } from "../generated/Marketplace/Marketplace"
import { handleBuyRequestCancelled } from "../src/marketplace"
import { createBuyRequestCancelledEvent } from "./marketplace-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let requestId = BigInt.fromI32(234)
    let refund = BigInt.fromI32(234)
    let newBuyRequestCancelledEvent = createBuyRequestCancelledEvent(
      requestId,
      refund
    )
    handleBuyRequestCancelled(newBuyRequestCancelledEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("BuyRequestCancelled created and stored", () => {
    assert.entityCount("BuyRequestCancelled", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "BuyRequestCancelled",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "requestId",
      "234"
    )
    assert.fieldEquals(
      "BuyRequestCancelled",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "refund",
      "234"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
