import { newMockEvent } from "matchstick-as"
import { ethereum, Bytes, Address, BigInt } from "@graphprotocol/graph-ts"
import { FeedSet } from "../generated/MineralPriceOracle/MineralPriceOracle"

export function createFeedSetEvent(
  mineralType: Bytes,
  feed: Address,
  maxStaleness: BigInt,
  unit: Bytes
): FeedSet {
  let feedSetEvent = changetype<FeedSet>(newMockEvent())

  feedSetEvent.parameters = new Array()

  feedSetEvent.parameters.push(
    new ethereum.EventParam(
      "mineralType",
      ethereum.Value.fromFixedBytes(mineralType)
    )
  )
  feedSetEvent.parameters.push(
    new ethereum.EventParam("feed", ethereum.Value.fromAddress(feed))
  )
  feedSetEvent.parameters.push(
    new ethereum.EventParam(
      "maxStaleness",
      ethereum.Value.fromUnsignedBigInt(maxStaleness)
    )
  )
  feedSetEvent.parameters.push(
    new ethereum.EventParam("unit", ethereum.Value.fromFixedBytes(unit))
  )

  return feedSetEvent
}
