import { newMockEvent } from "matchstick-as"
import { ethereum, BigInt, Bytes, Address } from "@graphprotocol/graph-ts"
import {
  CertificateIssued,
  CertificateRevoked,
  CertificateTypeConfigured,
  SplitLinked,
  SplitterSet
} from "../generated/CertificateRegistry/CertificateRegistry"

export function createCertificateIssuedEvent(
  certId: BigInt,
  tokenId: BigInt,
  certType: Bytes,
  issuer: Address,
  expiresAt: BigInt,
  docHash: Bytes
): CertificateIssued {
  let certificateIssuedEvent = changetype<CertificateIssued>(newMockEvent())

  certificateIssuedEvent.parameters = new Array()

  certificateIssuedEvent.parameters.push(
    new ethereum.EventParam("certId", ethereum.Value.fromUnsignedBigInt(certId))
  )
  certificateIssuedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  certificateIssuedEvent.parameters.push(
    new ethereum.EventParam("certType", ethereum.Value.fromFixedBytes(certType))
  )
  certificateIssuedEvent.parameters.push(
    new ethereum.EventParam("issuer", ethereum.Value.fromAddress(issuer))
  )
  certificateIssuedEvent.parameters.push(
    new ethereum.EventParam(
      "expiresAt",
      ethereum.Value.fromUnsignedBigInt(expiresAt)
    )
  )
  certificateIssuedEvent.parameters.push(
    new ethereum.EventParam("docHash", ethereum.Value.fromFixedBytes(docHash))
  )

  return certificateIssuedEvent
}

export function createCertificateRevokedEvent(
  certId: BigInt,
  tokenId: BigInt,
  by: Address,
  reasonHash: Bytes
): CertificateRevoked {
  let certificateRevokedEvent = changetype<CertificateRevoked>(newMockEvent())

  certificateRevokedEvent.parameters = new Array()

  certificateRevokedEvent.parameters.push(
    new ethereum.EventParam("certId", ethereum.Value.fromUnsignedBigInt(certId))
  )
  certificateRevokedEvent.parameters.push(
    new ethereum.EventParam(
      "tokenId",
      ethereum.Value.fromUnsignedBigInt(tokenId)
    )
  )
  certificateRevokedEvent.parameters.push(
    new ethereum.EventParam("by", ethereum.Value.fromAddress(by))
  )
  certificateRevokedEvent.parameters.push(
    new ethereum.EventParam(
      "reasonHash",
      ethereum.Value.fromFixedBytes(reasonHash)
    )
  )

  return certificateRevokedEvent
}

export function createCertificateTypeConfiguredEvent(
  certType: Bytes,
  issuerRole: Bytes
): CertificateTypeConfigured {
  let certificateTypeConfiguredEvent =
    changetype<CertificateTypeConfigured>(newMockEvent())

  certificateTypeConfiguredEvent.parameters = new Array()

  certificateTypeConfiguredEvent.parameters.push(
    new ethereum.EventParam("certType", ethereum.Value.fromFixedBytes(certType))
  )
  certificateTypeConfiguredEvent.parameters.push(
    new ethereum.EventParam(
      "issuerRole",
      ethereum.Value.fromFixedBytes(issuerRole)
    )
  )

  return certificateTypeConfiguredEvent
}

export function createSplitLinkedEvent(
  childId: BigInt,
  parentId: BigInt
): SplitLinked {
  let splitLinkedEvent = changetype<SplitLinked>(newMockEvent())

  splitLinkedEvent.parameters = new Array()

  splitLinkedEvent.parameters.push(
    new ethereum.EventParam(
      "childId",
      ethereum.Value.fromUnsignedBigInt(childId)
    )
  )
  splitLinkedEvent.parameters.push(
    new ethereum.EventParam(
      "parentId",
      ethereum.Value.fromUnsignedBigInt(parentId)
    )
  )

  return splitLinkedEvent
}

export function createSplitterSetEvent(splitter: Address): SplitterSet {
  let splitterSetEvent = changetype<SplitterSet>(newMockEvent())

  splitterSetEvent.parameters = new Array()

  splitterSetEvent.parameters.push(
    new ethereum.EventParam("splitter", ethereum.Value.fromAddress(splitter))
  )

  return splitterSetEvent
}
