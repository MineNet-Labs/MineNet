import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { Bytes, Address, BigInt } from "@graphprotocol/graph-ts"
import { AccreditationSuspended } from "../generated/schema"
import { AccreditationSuspended as AccreditationSuspendedEvent } from "../generated/AuditRegistry/AuditRegistry"
import { handleAccreditationSuspended } from "../src/audit-registry"
import { createAccreditationSuspendedEvent } from "./audit-registry-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let auditorOrg = Bytes.fromI32(1234567890)
    let scheme = Bytes.fromI32(1234567890)
    let suspended = true
    let by = Address.fromString("0x0000000000000000000000000000000000000001")
    let reasonHash = Bytes.fromI32(1234567890)
    let newAccreditationSuspendedEvent = createAccreditationSuspendedEvent(
      auditorOrg,
      scheme,
      suspended,
      by,
      reasonHash
    )
    handleAccreditationSuspended(newAccreditationSuspendedEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("AccreditationSuspended created and stored", () => {
    assert.entityCount("AccreditationSuspended", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "AccreditationSuspended",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "auditorOrg",
      "0xd2029649"
    )
    assert.fieldEquals(
      "AccreditationSuspended",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "scheme",
      "0xd2029649"
    )
    assert.fieldEquals(
      "AccreditationSuspended",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "suspended",
      "true"
    )
    assert.fieldEquals(
      "AccreditationSuspended",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "by",
      "0x0000000000000000000000000000000000000001"
    )
    assert.fieldEquals(
      "AccreditationSuspended",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "reasonHash",
      "0xd2029649"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
