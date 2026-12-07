import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { Bytes, Address, BigInt } from "@graphprotocol/graph-ts"
import { ActionRolesSet } from "../generated/schema"
import { ActionRolesSet as ActionRolesSetEvent } from "../generated/MineNetRegistry/MineNetRegistry"
import { handleActionRolesSet } from "../src/mine-net-registry"
import { createActionRolesSetEvent } from "./mine-net-registry-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let action = Bytes.fromI32(1234567890)
    let roles = [Bytes.fromI32(1234567890)]
    let newActionRolesSetEvent = createActionRolesSetEvent(action, roles)
    handleActionRolesSet(newActionRolesSetEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("ActionRolesSet created and stored", () => {
    assert.entityCount("ActionRolesSet", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "ActionRolesSet",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "action",
      "0xd2029649"
    )
    assert.fieldEquals(
      "ActionRolesSet",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "roles",
      "[0xd2029649]"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
