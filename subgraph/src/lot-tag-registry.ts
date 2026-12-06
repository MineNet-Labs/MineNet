import {
  SealBinderSet as SealBinderSetEvent,
  TagBound as TagBoundEvent,
  TagScanned as TagScannedEvent,
  TagVoided as TagVoidedEvent,
} from "../generated/LotTagRegistry/LotTagRegistry"
import {
  SealBinderSet,
  TagBound,
  TagScanned,
  TagVoided,
} from "../generated/schema"

export function handleSealBinderSet(event: SealBinderSetEvent): void {
  let entity = new SealBinderSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.binder = event.params.binder

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleTagBound(event: TagBoundEvent): void {
  let entity = new TagBound(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.tagHash = event.params.tagHash
  entity.by = event.params.by

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleTagScanned(event: TagScannedEvent): void {
  let entity = new TagScanned(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tagHash = event.params.tagHash
  entity.tokenId = event.params.tokenId
  entity.scanner = event.params.scanner
  entity.result = event.params.result
  entity.ocrHash = event.params.ocrHash
  entity.locationHash = event.params.locationHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleTagVoided(event: TagVoidedEvent): void {
  let entity = new TagVoided(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.tokenId = event.params.tokenId
  entity.tagHash = event.params.tagHash
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}
