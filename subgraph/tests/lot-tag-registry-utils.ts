import { newMockEvent } from "matchstick-as"
import { ethereum, Address, BigInt, Bytes } from "@graphprotocol/graph-ts"
import {
  SealBinderSet,
  TagBound,
  TagScanned,
  TagVoided
} from "../generated/LotTagRegistry/LotTagRegistry"

export function createSealBinderSetEvent(binder: Address): SealBinderSet {
  let sealBinderSetEvent = changetype<SealBinderSet>(newMockEvent())

  sealBinderSetEvent.parameters = new Array()

  sealBinderSetEvent.parameters.push(
    new ethereum.EventParam("binder", ethereum.Value.fromAddress(binder))
  )

  return sealBinderSetEvent
}

export function createTagBoundEvent(
  tokenId: BigInt,
  tagHash: Bytes,
  by: Address
): TagBound {
  let tagBoundEvent = changetype<TagBound>(newMockEvent())

  tagBoundEvent.parameters = new Array()

  tagBoundEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  tagBoundEvent.parameters.push(
    new ethereum.EventParam("tagHash", ethereum.Value.fromFixedBytes(tagHash))
  )
  tagBoundEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )

  return tagBoundEvent
}

export function createTagScannedEvent(
  tagHash: Bytes,
  tokenId: BigInt,
  scanner: Address,
  result: i32,
  ocrHash: Bytes,
  locationHash: Bytes
): TagScanned {
  let tagScannedEvent = changetype<TagScanned>(newMockEvent())

  tagScannedEvent.parameters = new Array()

  tagScannedEvent.parameters.push(
    new ethereum.EventParam("tagHash", ethereum.Value.fromFixedBytes(tagHash))
  )
  tagScannedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  tagScannedEvent.parameters.push(
    new ethereum.EventParam("scanner", ethereum.Value.fromAddress(scanner))
  )
  tagScannedEvent.parameters.push(
    new ethereum.EventParam(
      "result",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(result))
    )
  )
  tagScannedEvent.parameters.push(
    new ethereum.EventParam("ocrHash", ethereum.Value.fromFixedBytes(ocrHash))
  )
  tagScannedEvent.parameters.push(
    new ethereum.EventParam(
      "locationHash",
      ethereum.Value.fromFixedBytes(locationHash)
    )
  )

  return tagScannedEvent
}

export function createTagVoidedEvent(
  tokenId: BigInt,
  tagHash: Bytes,
  by: Address,
  reasonHash: Bytes
): TagVoided {
  let tagVoidedEvent = changetype<TagVoided>(newMockEvent())

  tagVoidedEvent.parameters = new Array()

  tagVoidedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  tagVoidedEvent.parameters.push(
    new ethereum.EventParam("tagHash", ethereum.Value.fromFixedBytes(tagHash))
  )
  tagVoidedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  tagVoidedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return tagVoidedEvent
}
