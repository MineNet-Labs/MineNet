/**
 * Loans and insurance cover on lots (LotFinance): current state.
 * Status labels follow LotFinanceLib.LoanStatus / CoverStatus.
 */
import { BigInt, Bytes } from "@graphprotocol/graph-ts"
import { Cover, Loan } from "../generated/schema"
import { getOrCreateAccount, label, lotRef } from "./state"

const LOAN_STATUS: string[] = [
  "NONE",
  "REQUESTED",
  "ACTIVE",
  "REPAID",
  "SETTLED_FROM_SALE",
  "RELEASED",
  "DECLINED",
  "CANCELLED",
]
const COVER_STATUS: string[] = ["NONE", "REQUESTED", "BOUND", "DECLINED", "CANCELLED"]

export function onLoanRequested(
  loanId: BigInt,
  tokenId: BigInt,
  borrower: Bytes,
  lender: Bytes,
  token: Bytes,
  principal: BigInt,
  amountDue: BigInt,
  term: BigInt,
  timestamp: BigInt,
): void {
  let l = new Loan(loanId.toString())
  l.lot = lotRef(tokenId)
  l.borrower = getOrCreateAccount(borrower, timestamp).id
  l.lender = getOrCreateAccount(lender, timestamp).id
  l.token = token
  l.principal = principal
  l.amountDue = amountDue
  l.outstanding = amountDue
  l.repaid = BigInt.zero()
  l.term = term
  l.status = "REQUESTED"
  l.createdAt = timestamp
  l.updatedAt = timestamp
  l.save()
}

function loan(loanId: BigInt): Loan | null {
  return Loan.load(loanId.toString())
}

export function onLoanFunded(
  loanId: BigInt,
  dueDate: BigInt,
  disbursedOnChain: boolean,
  timestamp: BigInt,
): void {
  let l = loan(loanId)
  if (l == null) return
  l.status = "ACTIVE"
  l.dueDate = dueDate
  l.disbursedOnChain = disbursedOnChain
  l.updatedAt = timestamp
  l.save()
}

export function onLoanRepayment(
  loanId: BigInt,
  amount: BigInt,
  outstanding: BigInt,
  timestamp: BigInt,
): void {
  let l = loan(loanId)
  if (l == null) return
  l.repaid = l.repaid.plus(amount)
  l.outstanding = outstanding
  l.updatedAt = timestamp
  l.save()
}

/** LoanRequestClosed and LienReleased both carry the loan's new status. */
export function setLoanStatus(loanId: BigInt, status: i32, timestamp: BigInt): void {
  let l = loan(loanId)
  if (l == null) return
  l.status = label(LOAN_STATUS, status)
  if (l.status == "REPAID" || l.status == "RELEASED") l.outstanding = BigInt.zero()
  l.updatedAt = timestamp
  l.save()
}

export function onLoanSettledFromSale(
  loanId: BigInt,
  repaid: BigInt,
  shortfall: BigInt,
  timestamp: BigInt,
): void {
  let l = loan(loanId)
  if (l == null) return
  l.status = "SETTLED_FROM_SALE"
  l.repaid = l.repaid.plus(repaid)
  l.shortfall = shortfall
  l.outstanding = BigInt.zero()
  l.updatedAt = timestamp
  l.save()
}

export function onCoverRequested(
  coverId: BigInt,
  tokenId: BigInt,
  holder: Bytes,
  insurer: Bytes,
  requestHash: Bytes,
  timestamp: BigInt,
): void {
  let c = new Cover(coverId.toString())
  c.lot = lotRef(tokenId)
  c.holder = getOrCreateAccount(holder, timestamp).id
  c.insurer = getOrCreateAccount(insurer, timestamp).id
  c.requestHash = requestHash
  c.status = "REQUESTED"
  c.createdAt = timestamp
  c.updatedAt = timestamp
  c.save()
}

export function onCoverBound(
  coverId: BigInt,
  policyHash: Bytes,
  coverUntil: BigInt,
  timestamp: BigInt,
): void {
  let c = Cover.load(coverId.toString())
  if (c == null) return
  c.status = "BOUND"
  c.policyHash = policyHash
  c.coverUntil = coverUntil
  c.updatedAt = timestamp
  c.save()
}

export function onCoverClosed(coverId: BigInt, status: i32, timestamp: BigInt): void {
  let c = Cover.load(coverId.toString())
  if (c == null) return
  c.status = label(COVER_STATUS, status)
  c.updatedAt = timestamp
  c.save()
}
