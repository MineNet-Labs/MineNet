import {
  MaxDeviationSet as MaxDeviationSetEvent,
  RatePosted as RatePostedEvent,
} from "../generated/OracleRateFeed/OracleRateFeed"
import { MaxDeviationSet, RatePosted } from "../generated/schema"

export function handleMaxDeviationSet(event: MaxDeviationSetEvent): void {
  let entity = new MaxDeviationSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.maxDeviationBps = event.params.maxDeviationBps

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleRatePosted(event: RatePostedEvent): void {
  let entity = new RatePosted(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.roundId = event.params.roundId
  entity.answer = event.params.answer
  entity.reporter = event.params.reporter

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}
