import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { BigInt, Bytes, Address } from "@graphprotocol/graph-ts"
import { ConcessionGranted } from "../generated/schema"
import { ConcessionGranted as ConcessionGrantedEvent } from "../generated/MineSiteRegistry/MineSiteRegistry"
import { handleConcessionGranted } from "../src/mine-site-registry"
import { createConcessionGrantedEvent } from "./mine-site-registry-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let concessionId = BigInt.fromI32(234)
    let orgId = Bytes.fromI32(1234567890)
    let licenceId = BigInt.fromI32(234)
    let areaHash = Bytes.fromI32(1234567890)
    let docHash = Bytes.fromI32(1234567890)
    let newConcessionGrantedEvent = createConcessionGrantedEvent(
      concessionId,
      orgId,
      licenceId,
      areaHash,
      docHash
    )
    handleConcessionGranted(newConcessionGrantedEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("ConcessionGranted created and stored", () => {
    assert.entityCount("ConcessionGranted", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "ConcessionGranted",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "concessionId",
      "234"
    )
    assert.fieldEquals(
      "ConcessionGranted",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "orgId",
      "0xd2029649"
    )
    assert.fieldEquals(
      "ConcessionGranted",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "licenceId",
      "234"
    )
    assert.fieldEquals(
      "ConcessionGranted",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "areaHash",
      "0xd2029649"
    )
    assert.fieldEquals(
      "ConcessionGranted",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "docHash",
      "0xd2029649"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
