import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { Bytes, Address, BigInt } from "@graphprotocol/graph-ts"
import { CurrencySet } from "../generated/schema"
import { CurrencySet as CurrencySetEvent } from "../generated/CurrencyManager/CurrencyManager"
import { handleCurrencySet } from "../src/currency-manager"
import { createCurrencySetEvent } from "./currency-manager-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let code = Bytes.fromI32(1234567890)
    let decimals = 123
    let usdFeed = Address.fromString(
      "0x0000000000000000000000000000000000000001"
    )
    let maxStaleness = BigInt.fromI32(234)
    let enabled = true
    let newCurrencySetEvent = createCurrencySetEvent(
      code,
      decimals,
      usdFeed,
      maxStaleness,
      enabled
    )
    handleCurrencySet(newCurrencySetEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("CurrencySet created and stored", () => {
    assert.entityCount("CurrencySet", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "CurrencySet",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "code",
      "0xd2029649"
    )
    assert.fieldEquals(
      "CurrencySet",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "decimals",
      "123"
    )
    assert.fieldEquals(
      "CurrencySet",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "usdFeed",
      "0x0000000000000000000000000000000000000001"
    )
    assert.fieldEquals(
      "CurrencySet",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "maxStaleness",
      "234"
    )
    assert.fieldEquals(
      "CurrencySet",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "enabled",
      "true"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
