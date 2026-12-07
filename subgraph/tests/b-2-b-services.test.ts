import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { BigInt, Address, Bytes } from "@graphprotocol/graph-ts"
import { AgreementClosed } from "../generated/schema"
import { AgreementClosed as AgreementClosedEvent } from "../generated/B2BServices/B2BServices"
import { handleAgreementClosed } from "../src/b-2-b-services"
import { createAgreementClosedEvent } from "./b-2-b-services-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let agreementId = BigInt.fromI32(234)
    let status = 123
    let forCause = true
    let newAgreementClosedEvent = createAgreementClosedEvent(
      agreementId,
      status,
      forCause
    )
    handleAgreementClosed(newAgreementClosedEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("AgreementClosed created and stored", () => {
    assert.entityCount("AgreementClosed", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "AgreementClosed",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "agreementId",
      "234"
    )
    assert.fieldEquals(
      "AgreementClosed",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "status",
      "123"
    )
    assert.fieldEquals(
      "AgreementClosed",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "forCause",
      "true"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
