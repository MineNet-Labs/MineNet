import {
  assert,
  describe,
  test,
  clearStore,
  beforeAll,
  afterAll
} from "matchstick-as/assembly/index"
import { BigInt, Address, Bytes } from "@graphprotocol/graph-ts"
import { CheckpointRecorded } from "../generated/schema"
import { CheckpointRecorded as CheckpointRecordedEvent } from "../generated/DeliveryManager/DeliveryManager"
import { handleCheckpointRecorded } from "../src/delivery-manager"
import { createCheckpointRecordedEvent } from "./delivery-manager-utils"

// Tests structure (matchstick-as >=0.5.0)
// https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#tests-structure

describe("Describe entity assertions", () => {
  beforeAll(() => {
    let shipmentId = BigInt.fromI32(234)
    let reporter = Address.fromString(
      "0x0000000000000000000000000000000000000001"
    )
    let locationHash = Bytes.fromI32(1234567890)
    let dataHash = Bytes.fromI32(1234567890)
    let at = BigInt.fromI32(234)
    let newCheckpointRecordedEvent = createCheckpointRecordedEvent(
      shipmentId,
      reporter,
      locationHash,
      dataHash,
      at
    )
    handleCheckpointRecorded(newCheckpointRecordedEvent)
  })

  afterAll(() => {
    clearStore()
  })

  // For more test scenarios, see:
  // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#write-a-unit-test

  test("CheckpointRecorded created and stored", () => {
    assert.entityCount("DeliveryManagerCheckpointRecorded", 1)

    // 0xa16081f360e3847006db660bae1c6d1b2e17ec2a is the default address used in newMockEvent() function
    assert.fieldEquals(
      "DeliveryManagerCheckpointRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "shipmentId",
      "234"
    )
    assert.fieldEquals(
      "DeliveryManagerCheckpointRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "reporter",
      "0x0000000000000000000000000000000000000001"
    )
    assert.fieldEquals(
      "DeliveryManagerCheckpointRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "locationHash",
      "0xd2029649"
    )
    assert.fieldEquals(
      "DeliveryManagerCheckpointRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "dataHash",
      "0xd2029649"
    )
    assert.fieldEquals(
      "DeliveryManagerCheckpointRecorded",
      "0xa16081f360e3847006db660bae1c6d1b2e17ec2a01000000",
      "at",
      "234"
    )

    // More assert options:
    // https://thegraph.com/docs/en/subgraphs/developing/creating/unit-testing-framework/#asserts
  })
})
