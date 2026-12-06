import {
  CertificateIssued as CertificateIssuedEvent,
  CertificateRevoked as CertificateRevokedEvent,
  CertificateTypeConfigured as CertificateTypeConfiguredEvent,
  SplitLinked as SplitLinkedEvent,
  SplitterSet as SplitterSetEvent,
} from "../generated/CertificateRegistry/CertificateRegistry"
import {
  CertificateIssued,
  CertificateRevoked,
  CertificateTypeConfigured,
  SplitLinked,
  SplitterSet,
} from "../generated/schema"
import {
  onCertificateIssued,
  onCertificateRevoked,
} from "./state-compliance"

export function handleCertificateIssued(event: CertificateIssuedEvent): void {
  let entity = new CertificateIssued(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.certId = event.params.certId
  entity.tokenId = event.params.tokenId
  entity.certType = event.params.certType
  entity.issuer = event.params.issuer
  entity.expiresAt = event.params.expiresAt
  entity.docHash = event.params.docHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onCertificateIssued(event.params.certId, event.params.tokenId, event.params.certType, event.params.issuer, event.params.expiresAt, event.params.docHash, event.block.timestamp)
}

export function handleCertificateRevoked(event: CertificateRevokedEvent): void {
  let entity = new CertificateRevoked(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.certId = event.params.certId
  entity.tokenId = event.params.tokenId
  entity.by = event.params.by
  entity.reasonHash = event.params.reasonHash

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()

  // state
  onCertificateRevoked(event.params.certId, event.params.by, event.params.reasonHash, event.block.timestamp)
}

export function handleCertificateTypeConfigured(
  event: CertificateTypeConfiguredEvent,
): void {
  let entity = new CertificateTypeConfigured(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.certType = event.params.certType
  entity.issuerRole = event.params.issuerRole

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleSplitLinked(event: SplitLinkedEvent): void {
  let entity = new SplitLinked(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.childId = event.params.childId
  entity.parentId = event.params.parentId

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}

export function handleSplitterSet(event: SplitterSetEvent): void {
  let entity = new SplitterSet(
    event.transaction.hash.concatI32(event.logIndex.toI32()),
  )
  entity.splitter = event.params.splitter

  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash

  entity.save()
}
