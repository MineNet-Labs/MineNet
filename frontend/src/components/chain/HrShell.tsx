"use client";

// Shared frame for the miner portal's on-chain HR pages: wallet gate, the
// "not part of a company" state, and pinning short notes (reasons, decisions)
// to IPFS so the contract stores only their hash.

import { useCallback } from "react";
import { zeroHash, type Hex } from "viem";
import { ChainGate, StorageNotice } from "./ChainUI";
import { useAnchor } from "./useChain";
import { useCompanyHr } from "@/lib/chain/hr";

/** Renders children with the company's HR data once a company wallet is connected. */
export function HrGate({ what, children }: { what: string; children: (hr: ReturnType<typeof useCompanyHr>) => React.ReactNode }) {
  return (
    <ChainGate what={what}>
      <HrInner>{children}</HrInner>
    </ChainGate>
  );
}

function HrInner({ children }: { children: (hr: ReturnType<typeof useCompanyHr>) => React.ReactNode }) {
  const hr = useCompanyHr();
  if (hr.loading) return <p className="text-sm text-ink/60">Reading your company&apos;s records on-chain…</p>;
  if (!hr.org)
    return (
      <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">
        This wallet is not part of a mining company on-chain yet. RMB registers the company; the company account then appoints site managers and HR.
      </p>
    );
  return (
    <div className="space-y-5">
      <StorageNotice />
      {children(hr)}
    </div>
  );
}

/**
 * Pins a short text (a reason, a decision note) to IPFS and returns the
 * bytes32 the contract stores; empty text gives the zero hash.
 */
export function useNote() {
  const anchor = useAnchor();
  return useCallback(
    async (kind: string, text: string | undefined, extra: Record<string, unknown> = {}): Promise<Hex> =>
      text?.trim() ? anchor(kind, { data: { text: text.trim(), ...extra } }) : zeroHash,
    [anchor],
  );
}
