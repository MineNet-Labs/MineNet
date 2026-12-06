import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { BigInt, Bytes, Address } from "@graphprotocol/graph-ts"
import { BudgetUpdated } from "../generated/schema"
import { BudgetUpdated as BudgetUpdatedEvent } from "../generated/SiteOperations/SiteOperations"
import { handleBudgetUpdated } from "../src/site-operations"
import { createBudgetUpdatedEvent } from "./site-operations-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let siteId = BigInt.fromI32(234)
    let currency = Bytes.fromI32(1234567890)
    let headcount = BigInt.fromI32(234)
    let monthlyPayroll = BigInt.fromI32(234)
    let plannedMonthlyPayroll = BigInt.fromI32(234)
    let onboardingCosts = BigInt.fromI32(234)
    let newBudgetUpdatedEvent = createBudgetUpdatedEvent(
      siteId,
      currency,
      headcount,
      monthlyPayroll,
      plannedMonthlyPayroll,
      onboardingCosts
    )
    handleBudgetUpdated(newBudgetUpdatedEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("BudgetUpdated created and stored", () => {
    assert.entityCount("BudgetUpdated", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "BudgetUpdated",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "siteId",
      "234"
    )
    assert.fieldEquals(
      "BudgetUpdated",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "currency",
      "0xd2029649"
    )
    assert.fieldEquals(
      "BudgetUpdated",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "headcount",
      "234"
    )
    assert.fieldEquals(
      "BudgetUpdated",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "monthlyPayroll",
      "234"
    )
    assert.fieldEquals(
      "BudgetUpdated",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "plannedMonthlyPayroll",
      "234"
    )
    assert.fieldEquals(
      "BudgetUpdated",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "onboardingCosts",
      "234"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
