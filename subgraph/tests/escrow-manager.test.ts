import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { BigInt, Bytes, Address } from "@graphprotocol/graph-ts"
import { DeliveryConfirmed } from "../generated/schema"
import { DeliveryConfirmed as DeliveryConfirmedEvent } from "../generated/EscrowManager/EscrowManager"
import { handleDeliveryConfirmed } from "../src/escrow-manager"
import { createDeliveryConfirmedEvent } from "./escrow-manager-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let orderId = BigInt.fromI32(234)
    let deliveredAt = BigInt.fromI32(234)
    let newDeliveryConfirmedEvent = createDeliveryConfirmedEvent(
      orderId,
      deliveredAt
    )
    handleDeliveryConfirmed(newDeliveryConfirmedEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("DeliveryConfirmed created and stored", () => {
    assert.entityCount("DeliveryConfirmed", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "DeliveryConfirmed",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "orderId",
      "234"
    )
    assert.fieldEquals(
      "DeliveryConfirmed",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "deliveredAt",
      "234"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
