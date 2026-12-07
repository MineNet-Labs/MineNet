import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { Bytes, BigInt, Address } from "@graphprotocol/graph-ts"
import { HolidaySet } from "../generated/schema"
import { HolidaySet as HolidaySetEvent } from "../generated/PayrollEngine/PayrollEngine"
import { handleHolidaySet } from "../src/payroll-engine"
import { createHolidaySetEvent } from "./payroll-engine-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let orgId = Bytes.fromI32(1234567890)
    let day = BigInt.fromI32(234)
    let holiday = true
    let newHolidaySetEvent = createHolidaySetEvent(orgId, day, holiday)
    handleHolidaySet(newHolidaySetEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("HolidaySet created and stored", () => {
    assert.entityCount("HolidaySet", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "HolidaySet",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "orgId",
      "0xd2029649"
    )
    assert.fieldEquals(
      "HolidaySet",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "day",
      "234"
    )
    assert.fieldEquals(
      "HolidaySet",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "holiday",
      "true"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
