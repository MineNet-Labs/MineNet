import { newMockEvent } from "matchstick-as"
import { ethereum, Bytes, Address, BigInt } from "@graphprotocol/graph-ts"
import {
  CurrencySet,
  SettlementTokenSet
} from "../generated/CurrencyManager/CurrencyManager"

export function createCurrencySetEvent(
  code: Bytes,
  decimals: i32,
  usdFeed: Address,
  maxStaleness: BigInt,
  enabled: boolean
): CurrencySet {
  let currencySetEvent = changetype<CurrencySet>(newMockEvent())

  currencySetEvent.parameters = new Array()

  currencySetEvent.parameters.push(
    new ethereum.EventParam("code", ethereum.Value.fromFixedBytes(code))
  )
  currencySetEvent.parameters.push(
    new ethereum.EventParam(
      "decimals",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(decimals))
    )
  )
  currencySetEvent.parameters.push(
    new ethereum.EventParam("usdFeed", ethereum.Value.fromAddress(usdFeed))
  )
  currencySetEvent.parameters.push(
    new ethereum.EventParam(
      "maxStaleness",
      ethereum.Value.fromUnsignedBigInt(maxStaleness)
    )
  )
  currencySetEvent.parameters.push(
    new ethereum.EventParam("enabled", ethereum.Value.fromBoolean(enabled))
  )

  return currencySetEvent
}

export function createSettlementTokenSetEvent(
  token: Address,
  currency: Bytes,
  decimals: i32,
  enabled: boolean
): SettlementTokenSet {
  let settlementTokenSetEvent = changetype<SettlementTokenSet>(newMockEvent())

  settlementTokenSetEvent.parameters = new Array()

  settlementTokenSetEvent.parameters.push(
    new ethereum.EventParam("token", ethereum.Value.fromAddress(token))
  )
  settlementTokenSetEvent.parameters.push(
    new ethereum.EventParam("currency", ethereum.Value.fromFixedBytes(currency))
  )
  settlementTokenSetEvent.parameters.push(
    new ethereum.EventParam(
      "decimals",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(decimals))
    )
  )
  settlementTokenSetEvent.parameters.push(
    new ethereum.EventParam("enabled", ethereum.Value.fromBoolean(enabled))
  )

  return settlementTokenSetEvent
}
