import { FeedSet as FeedSetEvent } from "../generated/MineralPriceOracle/MineralPriceOracle"
import { FeedSet } from "../generated/schema"

export function handleFeedSet(event: FeedSetEvent): void {
  let entity = new FeedSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.mineralType = event.params.mineralType
  entity.feed = event.params.feed
  entity.maxStaleness = event.params.maxStaleness
  entity.unit = event.params.unit

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}
