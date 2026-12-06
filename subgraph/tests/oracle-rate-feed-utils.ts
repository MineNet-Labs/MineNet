import { newMockEvent } from "matchstick-as"
import { ethereum, BigInt, Address } from "@graphprotocol/graph-ts"
import {
  MaxDeviationSet,
  RatePosted
} from "../generated/OracleRateFeed/OracleRateFeed"

export function createMaxDeviationSetEvent(
  maxDeviationBps: i32
): MaxDeviationSet {
  let maxDeviationSetEvent = changetype<MaxDeviationSet>(newMockEvent())

  maxDeviationSetEvent.parameters = new Array()

  maxDeviationSetEvent.parameters.push(
    new ethereum.EventParam(
      "maxDeviationBps",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(maxDeviationBps))
    )
  )

  return maxDeviationSetEvent
}

export function createRatePostedEvent(
  roundId: BigInt,
  answer: BigInt,
  reporter: Address
): RatePosted {
  let ratePostedEvent = changetype<RatePosted>(newMockEvent())

  ratePostedEvent.parameters = new Array()

  ratePostedEvent.parameters.push(
    new ethereum.EventParam(
      "roundId",
      ethereum.Value.fromUnsignedBigInt(roundId)
    )
  )
  ratePostedEvent.parameters.push(
    new ethereum.EventParam("answer", ethereum.Value.fromSignedBigInt(answer))
  )
  ratePostedEvent.parameters.push(
    new ethereum.EventParam("reporter", ethereum.Value.fromAddress(reporter))
  )

  return ratePostedEvent
}
