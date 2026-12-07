import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { Bytes, BigInt, Address } from "@graphprotocol/graph-ts"
import { AttendanceRecorded } from "../generated/schema"
import { AttendanceRecorded as AttendanceRecordedEvent } from "../generated/WorkforceManager/WorkforceManager"
import { handleAttendanceRecorded } from "../src/workforce-manager"
import { createAttendanceRecordedEvent } from "./workforce-manager-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let workerId = Bytes.fromI32(1234567890)
    let siteId = BigInt.fromI32(234)
    let day = BigInt.fromI32(234)
    let by = Address.fromString("0x0000000000000000000000000000000000000001")
    let newAttendanceRecordedEvent = createAttendanceRecordedEvent(
      workerId,
      siteId,
      day,
      by
    )
    handleAttendanceRecorded(newAttendanceRecordedEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("AttendanceRecorded created and stored", () => {
    assert.entityCount("AttendanceRecorded", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "AttendanceRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "workerId",
      "0xd2029649"
    )
    assert.fieldEquals(
      "AttendanceRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "siteId",
      "234"
    )
    assert.fieldEquals(
      "AttendanceRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "day",
      "234"
    )
    assert.fieldEquals(
      "AttendanceRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "by",
      "0x0000000000000000000000000000000000000001"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
