import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { BigInt, Bytes, Address } from "@graphprotocol/graph-ts"
import { LicenceExpired } from "../generated/schema"
import { LicenceExpired as LicenceExpiredEvent } from "../generated/LicenceRegistry/LicenceRegistry"
import { handleLicenceExpired } from "../src/licence-registry"
import { createLicenceExpiredEvent } from "./licence-registry-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let licenceId = BigInt.fromI32(234)
    let orgId = Bytes.fromI32(1234567890)
    let validUntil = BigInt.fromI32(234)
    let newLicenceExpiredEvent = createLicenceExpiredEvent(
      licenceId,
      orgId,
      validUntil
    )
    handleLicenceExpired(newLicenceExpiredEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("LicenceExpired created and stored", () => {
    assert.entityCount("LicenceExpired", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "LicenceExpired",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "licenceId",
      "234"
    )
    assert.fieldEquals(
      "LicenceExpired",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "orgId",
      "0xd2029649"
    )
    assert.fieldEquals(
      "LicenceExpired",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "validUntil",
      "234"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
