import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { BigInt, Bytes, Address } from "@graphprotocol/graph-ts"
import { CoverBound } from "../generated/schema"
import { CoverBound as CoverBoundEvent } from "../generated/LotFinance/LotFinance"
import { handleCoverBound } from "../src/lot-finance"
import { createCoverBoundEvent } from "./lot-finance-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let coverId = BigInt.fromI32(234)
    let policyHash = Bytes.fromI32(1234567890)
    let coverUntil = BigInt.fromI32(234)
    let newCoverBoundEvent = createCoverBoundEvent(
      coverId,
      policyHash,
      coverUntil
    )
    handleCoverBound(newCoverBoundEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("CoverBound created and stored", () => {
    assert.entityCount("CoverBound", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "CoverBound",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "coverId",
      "234"
    )
    assert.fieldEquals(
      "CoverBound",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "policyHash",
      "0xd2029649"
    )
    assert.fieldEquals(
      "CoverBound",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "coverUntil",
      "234"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
