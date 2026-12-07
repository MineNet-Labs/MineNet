import {
  CoverBound as CoverBoundEvent,
  CoverRequestClosed as CoverRequestClosedEvent,
  CoverRequested as CoverRequestedEvent,
  LienReleased as LienReleasedEvent,
  LoanFunded as LoanFundedEvent,
  LoanRepayment as LoanRepaymentEvent,
  LoanRequestClosed as LoanRequestClosedEvent,
  LoanRequested as LoanRequestedEvent,
  LoanSettledFromSale as LoanSettledFromSaleEvent,
  Paused as PausedEvent,
  Unpaused as UnpausedEvent,
} from "../generated/LotFinance/LotFinance"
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
  Unpaused,
} from "../generated/schema"
import {
  onCoverBound,
  onCoverClosed,
  onCoverRequested,
  onLoanFunded,
  onLoanRepayment,
  onLoanRequested,
  onLoanSettledFromSale,
  setLoanStatus,
} from "./state-finance"

export function handleCoverBound(event: CoverBoundEvent): void {
  let entity = new CoverBound(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.coverId = event.params.coverId
  entity.policyHash = event.params.policyHash
  entity.coverUntil = event.params.coverUntil

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onCoverBound(event.params.coverId, event.params.policyHash, event.params.coverUntil, event.block.timestamp)
}

export function handleCoverRequestClosed(event: CoverRequestClosedEvent): void {
  let entity = new CoverRequestClosed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.coverId = event.params.coverId
  entity.status = event.params.status

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onCoverClosed(event.params.coverId, event.params.status, event.block.timestamp)
}

export function handleCoverRequested(event: CoverRequestedEvent): void {
  let entity = new CoverRequested(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.coverId = event.params.coverId
  entity.tokenId = event.params.tokenId
  entity.holder = event.params.holder
  entity.insurer = event.params.insurer
  entity.requestHash = event.params.requestHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onCoverRequested(event.params.coverId, event.params.tokenId, event.params.holder, event.params.insurer, event.params.requestHash, event.block.timestamp)
}

export function handleLienReleased(event: LienReleasedEvent): void {
  let entity = new LienReleased(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.loanId = event.params.loanId
  entity.tokenId = event.params.tokenId
  entity.status = event.params.status
  entity.proofHash = event.params.proofHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  setLoanStatus(event.params.loanId, event.params.status, event.block.timestamp)
}

export function handleLoanFunded(event: LoanFundedEvent): void {
  let entity = new LoanFunded(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.loanId = event.params.loanId
  entity.dueDate = event.params.dueDate
  entity.disbursedOnChain = event.params.disbursedOnChain

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onLoanFunded(event.params.loanId, event.params.dueDate, event.params.disbursedOnChain, event.block.timestamp)
}

export function handleLoanRepayment(event: LoanRepaymentEvent): void {
  let entity = new LoanRepayment(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.loanId = event.params.loanId
  entity.payer = event.params.payer
  entity.amount = event.params.amount
  entity.outstanding = event.params.outstanding

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onLoanRepayment(event.params.loanId, event.params.amount, event.params.outstanding, event.block.timestamp)
}

export function handleLoanRequestClosed(event: LoanRequestClosedEvent): void {
  let entity = new LoanRequestClosed(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.loanId = event.params.loanId
  entity.status = event.params.status

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  setLoanStatus(event.params.loanId, event.params.status, event.block.timestamp)
}

export function handleLoanRequested(event: LoanRequestedEvent): void {
  let entity = new LoanRequested(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.loanId = event.params.loanId
  entity.tokenId = event.params.tokenId
  entity.borrower = event.params.borrower
  entity.lender = event.params.lender
  entity.token = event.params.token
  entity.principal = event.params.principal
  entity.amountDue = event.params.amountDue
  entity.term = event.params.term

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onLoanRequested(event.params.loanId, event.params.tokenId, event.params.borrower, event.params.lender, event.params.token, event.params.principal, event.params.amountDue, event.params.term, event.block.timestamp)
}

export function handleLoanSettledFromSale(
  event: LoanSettledFromSaleEvent,
): void {
  let entity = new LoanSettledFromSale(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.loanId = event.params.loanId
  entity.repaid = event.params.repaid
  entity.shortfall = event.params.shortfall

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onLoanSettledFromSale(event.params.loanId, event.params.repaid, event.params.shortfall, event.block.timestamp)
}

export function handlePaused(event: PausedEvent): void {
  let entity = new Paused(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.account = event.params.account

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleUnpaused(event: UnpausedEvent): void {
  let entity = new Unpaused(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.account = event.params.account

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}
