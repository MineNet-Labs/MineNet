"use client";

// Shared frame for the miner portal's on-chain HR pages: wallet gate, the
// "not part of a company" state, and pinning short notes (reasons, decisions)
// to IPFS so the contract stores only their hash.

import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { zeroHash, type Address, type Hex } from "viem";
import { ChainGate, StorageNotice, useMe } from "./ChainUI";
import { useAnchor, useChain } from "./useChain";
import { C, short32 } from "@/lib/chain/contracts";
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

/** Any company's frame (buyers, refineries, traders…): wallet gate plus the wallet's organisation on-chain. */
export function OrgGate({ what, children }: { what: string; children: (me: ReturnType<typeof useMe> & { orgId: string; address: Address }) => React.ReactNode }) {
  return (
    <ChainGate what={what}>
      <OrgInner>{children}</OrgInner>
    </ChainGate>
  );
}

function OrgInner({ children }: { children: (me: ReturnType<typeof useMe> & { orgId: string; address: Address }) => React.ReactNode }) {
  const me = useMe();
  if (me.isLoading) return <p className="text-sm text-ink/60">Reading your company on-chain…</p>;
  if (!me.orgId || !me.address)
    return <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">This wallet is not part of a registered company on-chain yet. Your licensing authority registers the company first.</p>;
  return (
    <div className="space-y-5">
      <StorageNotice />
      {children({ ...me, orgId: me.orgId, address: me.address })}
    </div>
  );
}

/** StaffLib.MANAGE_HIRING: may request positions and submit hires for the company's approval. */
export const MANAGE_HIRING = 1 << 9;
const SITE_MANAGER_ROLE = short32("SITE_MANAGER");

/**
 * Whether the company's site managers may submit workers. Built-in, only the HR seat may; the company account
 * grants it by redefining its SITE_MANAGER role with `MANAGE_HIRING` added (WorkforceManager.defineRole), keeping
 * every other permission the role has.
 */
export function useManagerHiring(org: string | null) {
  const { read, send } = useChain();
  const q = useQuery({
    queryKey: ["manager-hiring", org],
    enabled: Boolean(org),
    queryFn: () => read<number>({ ...C.workforce, functionName: "rolePermissions", args: [org as Hex, SITE_MANAGER_ROLE] }),
  });
  const perms = q.data;
  const allow = useCallback(async () => {
    if (perms == null) throw new Error("Site manager permissions not read yet.");
    await send("Let site managers submit workers", { ...C.workforce, functionName: "defineRole", args: [SITE_MANAGER_ROLE, perms | MANAGE_HIRING] });
    await q.refetch();
  }, [perms, send, q]);
  return { canHire: perms == null ? null : (perms & MANAGE_HIRING) !== 0, allow };
}
