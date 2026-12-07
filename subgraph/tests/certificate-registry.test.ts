import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { BigInt, Bytes, Address } from "@graphprotocol/graph-ts"
import { CertificateIssued } from "../generated/schema"
import { CertificateIssued as CertificateIssuedEvent } from "../generated/CertificateRegistry/CertificateRegistry"
import { handleCertificateIssued } from "../src/certificate-registry"
import { createCertificateIssuedEvent } from "./certificate-registry-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let certId = BigInt.fromI32(234)
    let tokenId = BigInt.fromI32(234)
    let certType = Bytes.fromI32(1234567890)
    let issuer = Address.fromString(
      "0x0000000000000000000000000000000000000001"
    )
    let expiresAt = BigInt.fromI32(234)
    let docHash = Bytes.fromI32(1234567890)
    let newCertificateIssuedEvent = createCertificateIssuedEvent(
      certId,
      tokenId,
      certType,
      issuer,
      expiresAt,
      docHash
    )
    handleCertificateIssued(newCertificateIssuedEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("CertificateIssued created and stored", () => {
    assert.entityCount("CertificateIssued", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "CertificateIssued",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "certId",
      "234"
    )
    assert.fieldEquals(
      "CertificateIssued",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "tokenId",
      "234"
    )
    assert.fieldEquals(
      "CertificateIssued",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "certType",
      "0xd2029649"
    )
    assert.fieldEquals(
      "CertificateIssued",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "issuer",
      "0x0000000000000000000000000000000000000001"
    )
    assert.fieldEquals(
      "CertificateIssued",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "expiresAt",
      "234"
    )
    assert.fieldEquals(
      "CertificateIssued",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "docHash",
      "0xd2029649"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
