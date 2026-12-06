import { newMockEvent } from "matchstick-as"
import { ethereum, BigInt, Bytes, Address } from "@graphprotocol/graph-ts"
import {
  CoverBound,
  CoverRequestClosed,
  CoverRequested,
  LienReleased,
  LoanFunded,
  LoanRepayment,
  LoanRequestClosed,
  LoanRequested,
  LoanSettledFromSale,
  Paused,
  Unpaused
} from "../generated/LotFinance/LotFinance"

export function createCoverBoundEvent(
  coverId: BigInt,
  policyHash: Bytes,
  coverUntil: BigInt
): CoverBound {
  let coverBoundEvent = changetype<CoverBound>(newMockEvent())

  coverBoundEvent.parameters = new Array()

  coverBoundEvent.parameters.push(
    new ethereum.EventParam(
      "coverId",
      ethereum.Value.fromUnsignedBigInt(coverId)
    )
  )
  coverBoundEvent.parameters.push(
    new ethereum.EventParam(
      "policyHash",
      ethereum.Value.fromFixedBytes(policyHash)
    )
  )
  coverBoundEvent.parameters.push(
    new ethereum.EventParam(
      "coverUntil",
      ethereum.Value.fromUnsignedBigInt(coverUntil)
    )
  )

  return coverBoundEvent
}

export function createCoverRequestClosedEvent(
  coverId: BigInt,
  status: i32
): CoverRequestClosed {
  let coverRequestClosedEvent = changetype<CoverRequestClosed>(newMockEvent())

  coverRequestClosedEvent.parameters = new Array()

  coverRequestClosedEvent.parameters.push(
    new ethereum.EventParam(
      "coverId",
      ethereum.Value.fromUnsignedBigInt(coverId)
    )
  )
  coverRequestClosedEvent.parameters.push(
    new ethereum.EventParam(
      "status",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(status))
    )
  )

  return coverRequestClosedEvent
}

export function createCoverRequestedEvent(
  coverId: BigInt,
  tokenId: BigInt,
  holder: Address,
  insurer: Address,
  requestHash: Bytes
): CoverRequested {
  let coverRequestedEvent = changetype<CoverRequested>(newMockEvent())

  coverRequestedEvent.parameters = new Array()

  coverRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "coverId",
      ethereum.Value.fromUnsignedBigInt(coverId)
    )
  )
  coverRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  coverRequestedEvent.parameters.push(
    new ethereum.EventParam("holder", ethereum.Value.fromAddress(holder))
  )
  coverRequestedEvent.parameters.push(
    new ethereum.EventParam("insurer", ethereum.Value.fromAddress(insurer))
  )
  coverRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "requestHash",
      ethereum.Value.fromFixedBytes(requestHash)
    )
  )

  return coverRequestedEvent
}

export function createLienReleasedEvent(
  loanId: BigInt,
  tokenId: BigInt,
  status: i32,
  proofHash: Bytes
): LienReleased {
  let lienReleasedEvent = changetype<LienReleased>(newMockEvent())

  lienReleasedEvent.parameters = new Array()

  lienReleasedEvent.parameters.push(
    new ethereum.EventParam("loanId", ethereum.Value.fromUnsignedBigInt(loanId))
  )
  lienReleasedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  lienReleasedEvent.parameters.push(
    new ethereum.EventParam(
      "status",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(status))
    )
  )
  lienReleasedEvent.parameters.push(
    new ethereum.EventParam(
      "proofHash",
      ethereum.Value.fromFixedBytes(proofHash)
    )
  )

  return lienReleasedEvent
}

export function createLoanFundedEvent(
  loanId: BigInt,
  dueDate: BigInt,
  disbursedOnChain: boolean
): LoanFunded {
  let loanFundedEvent = changetype<LoanFunded>(newMockEvent())

  loanFundedEvent.parameters = new Array()

  loanFundedEvent.parameters.push(
    new ethereum.EventParam("loanId", ethereum.Value.fromUnsignedBigInt(loanId))
  )
  loanFundedEvent.parameters.push(
    new ethereum.EventParam(
      "dueDate",
      ethereum.Value.fromUnsignedBigInt(dueDate)
    )
  )
  loanFundedEvent.parameters.push(
    new ethereum.EventParam(
      "disbursedOnChain",
      ethereum.Value.fromBoolean(disbursedOnChain)
    )
  )

  return loanFundedEvent
}

export function createLoanRepaymentEvent(
  loanId: BigInt,
  payer: Address,
  amount: BigInt,
  outstanding: BigInt
): LoanRepayment {
  let loanRepaymentEvent = changetype<LoanRepayment>(newMockEvent())

  loanRepaymentEvent.parameters = new Array()

  loanRepaymentEvent.parameters.push(
    new ethereum.EventParam("loanId", ethereum.Value.fromUnsignedBigInt(loanId))
  )
  loanRepaymentEvent.parameters.push(
    new ethereum.EventParam("payer", ethereum.Value.fromAddress(payer))
  )
  loanRepaymentEvent.parameters.push(
    new ethereum.EventParam("amount", ethereum.Value.fromUnsignedBigInt(amount))
  )
  loanRepaymentEvent.parameters.push(
    new ethereum.EventParam(
      "outstanding",
      ethereum.Value.fromUnsignedBigInt(outstanding)
    )
  )

  return loanRepaymentEvent
}

export function createLoanRequestClosedEvent(
  loanId: BigInt,
  status: i32
): LoanRequestClosed {
  let loanRequestClosedEvent = changetype<LoanRequestClosed>(newMockEvent())

  loanRequestClosedEvent.parameters = new Array()

  loanRequestClosedEvent.parameters.push(
    new ethereum.EventParam("loanId", ethereum.Value.fromUnsignedBigInt(loanId))
  )
  loanRequestClosedEvent.parameters.push(
    new ethereum.EventParam(
      "status",
      ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(status))
    )
  )

  return loanRequestClosedEvent
}

export function createLoanRequestedEvent(
  loanId: BigInt,
  tokenId: BigInt,
  borrower: Address,
  lender: Address,
  token: Address,
  principal: BigInt,
  amountDue: BigInt,
  term: BigInt
): LoanRequested {
  let loanRequestedEvent = changetype<LoanRequested>(newMockEvent())

  loanRequestedEvent.parameters = new Array()

  loanRequestedEvent.parameters.push(
    new ethereum.EventParam("loanId", ethereum.Value.fromUnsignedBigInt(loanId))
  )
  loanRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  loanRequestedEvent.parameters.push(
    new ethereum.EventParam("borrower", ethereum.Value.fromAddress(borrower))
  )
  loanRequestedEvent.parameters.push(
    new ethereum.EventParam("lender", ethereum.Value.fromAddress(lender))
  )
  loanRequestedEvent.parameters.push(
    new ethereum.EventParam("token", ethereum.Value.fromAddress(token))
  )
  loanRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "principal",
      ethereum.Value.fromUnsignedBigInt(principal)
    )
  )
  loanRequestedEvent.parameters.push(
    new ethereum.EventParam(
      "amountDue",
      ethereum.Value.fromUnsignedBigInt(amountDue)
    )
  )
  loanRequestedEvent.parameters.push(
    new ethereum.EventParam("term", ethereum.Value.fromUnsignedBigInt(term))
  )

  return loanRequestedEvent
}

export function createLoanSettledFromSaleEvent(
  loanId: BigInt,
  repaid: BigInt,
  shortfall: BigInt
): LoanSettledFromSale {
  let loanSettledFromSaleEvent = changetype<LoanSettledFromSale>(newMockEvent())

  loanSettledFromSaleEvent.parameters = new Array()

  loanSettledFromSaleEvent.parameters.push(
    new ethereum.EventParam("loanId", ethereum.Value.fromUnsignedBigInt(loanId))
  )
  loanSettledFromSaleEvent.parameters.push(
    new ethereum.EventParam("repaid", ethereum.Value.fromUnsignedBigInt(repaid))
  )
  loanSettledFromSaleEvent.parameters.push(
    new ethereum.EventParam(
      "shortfall",
      ethereum.Value.fromUnsignedBigInt(shortfall)
    )
  )

  return loanSettledFromSaleEvent
}

export function createPausedEvent(account: Address): Paused {
  let pausedEvent = changetype<Paused>(newMockEvent())

  pausedEvent.parameters = new Array()

  pausedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )

  return pausedEvent
}

export function createUnpausedEvent(account: Address): Unpaused {
  let unpausedEvent = changetype<Unpaused>(newMockEvent())

  unpausedEvent.parameters = new Array()

  unpausedEvent.parameters.push(
    new ethereum.EventParam("account", ethereum.Value.fromAddress(account))
  )

  return unpausedEvent
}
