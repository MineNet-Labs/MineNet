// Private sale offers on the Marketplace. One company signs an EIP-712 offer
// in its wallet; the other company opens the offer link and submits it with
// Marketplace.acceptOffer, which pulls the price into escrow and opens the
// order. Nothing is stored off-chain: the link carries the terms and the
// signature, and the contract checks both.

import { useSignTypedData } from "wagmi";
import { C, CHAIN_ID } from "./contracts";
import type { Address, Hex } from "viem";

export type Offer = {
  tokenId: bigint;
  seller: Address;
  buyer: Address;
  paymentToken: Address;
  amount: bigint;
  deliveryWindow: number;
  deadline: bigint;
  nonce: bigint;
  termsHash: Hex;
};
export type SignedOffer = { offer: Offer; signature: Hex; signer: Address };

export const OFFER_DOMAIN = { name: "MineNet Marketplace", version: "1", chainId: CHAIN_ID, verifyingContract: C.market.address } as const;
export const OFFER_TYPES = {
  Offer: [
    { name: "tokenId", type: "uint256" },
    { name: "seller", type: "address" },
    { name: "buyer", type: "address" },
    { name: "paymentToken", type: "address" },
    { name: "amount", type: "uint256" },
    { name: "deliveryWindow", type: "uint32" },
    { name: "deadline", type: "uint64" },
    { name: "nonce", type: "uint256" },
    { name: "termsHash", type: "bytes32" },
  ],
} as const;

/** A random 64-bit nonce: offers are cancelled by burning it (cancelOfferNonce). */
export const randomNonce = () => {
  const b = crypto.getRandomValues(new Uint32Array(2));
  return (BigInt(b[0]) << BigInt(32)) | BigInt(b[1]);
};

const b64url = (s: string) => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64url = (s: string) => atob(s.replace(/-/g, "+").replace(/_/g, "/"));

/** Packs a signed offer into a URL-safe string. */
export function encodeOffer(s: SignedOffer): string {
  const o = s.offer;
  return b64url(JSON.stringify({ ...o, tokenId: String(o.tokenId), amount: String(o.amount), deadline: String(o.deadline), nonce: String(o.nonce), signature: s.signature, signer: s.signer }));
}

/** Unpacks a signed offer, or null when the text is not one. */
export function decodeOffer(text: string): SignedOffer | null {
  try {
    const j = JSON.parse(unb64url(text.trim()));
    return {
      offer: { tokenId: BigInt(j.tokenId), seller: j.seller, buyer: j.buyer, paymentToken: j.paymentToken, amount: BigInt(j.amount), deliveryWindow: Number(j.deliveryWindow), deadline: BigInt(j.deadline), nonce: BigInt(j.nonce), termsHash: j.termsHash },
      signature: j.signature,
      signer: j.signer,
    };
  } catch {
    return null;
  }
}

/** Link the other company opens to review and accept the offer. */
export const offerLink = (s: SignedOffer) => `${typeof window === "undefined" ? "" : window.location.origin}/offer?o=${encodeOffer(s)}`;

/** Signs an offer in the wallet (EIP-712); returns the signed offer. */
export function useSignOffer() {
  const { signTypedDataAsync } = useSignTypedData();
  return async (offer: Offer, signer: Address): Promise<SignedOffer> => {
    const signature = await signTypedDataAsync({ domain: OFFER_DOMAIN, types: OFFER_TYPES, primaryType: "Offer", message: offer });
    return { offer, signature, signer };
  };
}

const KEY = "minenet:signed-offers";
/** Offers this browser signed, kept so the signer can find and cancel them; the chain is the record of acceptance. */
export function savedOffers(): SignedOffer[] {
  if (typeof window === "undefined") return [];
  return (JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]).map(decodeOffer).filter((x): x is SignedOffer => Boolean(x));
}
export function saveOffer(s: SignedOffer) {
  const all = savedOffers().filter((x) => x.offer.nonce !== s.offer.nonce || x.signer !== s.signer);
  localStorage.setItem(KEY, JSON.stringify([s, ...all].slice(0, 100).map(encodeOffer)));
}
