import {
  CurrencySet as CurrencySetEvent,
  SettlementTokenSet as SettlementTokenSetEvent,
} from "../generated/CurrencyManager/CurrencyManager"
import { CurrencySet, SettlementTokenSet } from "../generated/schema"

export function handleCurrencySet(event: CurrencySetEvent): void {
  let entity = new CurrencySet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.code = event.params.code
  entity.decimals = event.params.decimals
  entity.usdFeed = event.params.usdFeed
  entity.maxStaleness = event.params.maxStaleness
  entity.enabled = event.params.enabled

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleSettlementTokenSet(event: SettlementTokenSetEvent): void {
  let entity = new SettlementTokenSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.token = event.params.token
  entity.currency = event.params.currency
  entity.decimals = event.params.decimals
  entity.enabled = event.params.enabled

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}
