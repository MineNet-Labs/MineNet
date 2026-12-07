"use client";

// Sending MineNet transactions from the connected wallet, and the API session
// used for IPFS documents.

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState, useSyncExternalStore } from "react";
import { BaseError, ContractFunctionRevertedError, UserRejectedRequestError, type Abi, type Address, type Hash, type TransactionReceipt } from "viem";
import { useAccount, usePublicClient, useSignMessage, useSwitchChain, useWriteContract } from "wagmi";
import { toast } from "@/components/ui";
import { API_URL, anchorEvidence, sessionFor, signIn, type Visibility } from "@/lib/api";
import { CHAIN_ID } from "@/lib/chain/contracts";

export type Call = { address: Address; abi: Abi; functionName: string; args?: readonly unknown[] };
export type Sent = { hash: Hash; receipt: TransactionReceipt; result: unknown };

/** "MineSiteRegistry__InvalidLicence" → "Invalid licence". */
const humanizeError = (name: string) => {
  const base = name.includes("__") ? name.split("__").pop()! : name;
  const words = base.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** A readable reason for a failed call: the contract's custom error when there is one. */
export function explain(e: unknown): string {
  if (e instanceof BaseError) {
    const rejected = e.walk((x) => x instanceof UserRejectedRequestError);
    if (rejected) return "You cancelled the transaction in your wallet.";
    const revert = e.walk((x) => x instanceof ContractFunctionRevertedError) as ContractFunctionRevertedError | null;
    if (revert?.data?.errorName) {
      const args = revert.data.args?.length ? ` (${revert.data.args.map(String).join(", ")})` : "";
      return `${humanizeError(revert.data.errorName)}${args}`;
    }
    if (revert?.reason) return revert.reason;
    return e.shortMessage || e.message;
  }
  return e instanceof Error ? e.message : String(e);
}

/** Sends contract calls from the connected wallet on Base Sepolia. */
export function useChain() {
  const { address, chainId, isConnected } = useAccount();
  const client = usePublicClient({ chainId: CHAIN_ID });
  const { writeContractAsync } = useWriteContract();
  const { switchChainAsync } = useSwitchChain();
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);

  const send = useCallback(
    async (label: string, call: Call): Promise<Sent> => {
      if (!address || !client) throw new Error("Connect your wallet first.");
      setBusy(label);
      try {
        if (chainId !== CHAIN_ID) await switchChainAsync({ chainId: CHAIN_ID });
        // Simulate first: a contract error shows as a readable message before the wallet opens.
        const { request, result } = await client.simulateContract({ ...call, args: call.args ?? [], account: address });
        const hash = await writeContractAsync(request);
        toast(`${label}: sent, waiting for confirmation…`, "info");
        const receipt = await client.waitForTransactionReceipt({ hash });
        if (receipt.status !== "success") throw new Error(`${label} reverted on-chain.`);
        toast(`${label}: confirmed`);
        // The subgraph indexes a few seconds after the block.
        for (const ms of [3000, 8000, 15000]) setTimeout(() => void qc.invalidateQueries({ queryKey: ["subgraph"] }), ms);
        return { hash, receipt, result };
      } catch (e) {
        toast(`${label} failed: ${explain(e)}`, "error");
        throw e;
      } finally {
        setBusy(null);
      }
    },
    [address, chainId, client, qc, switchChainAsync, writeContractAsync],
  );

  /** Reads a view function. */
  const read = useCallback(
    async <T,>(call: Call): Promise<T> => {
      if (!client) throw new Error("No Base Sepolia client.");
      return (await client.readContract({ ...call, args: call.args ?? [] })) as T;
    },
    [client],
  );

  return { address: address?.toLowerCase() as Address | undefined, isConnected, wrongChain: isConnected && chainId !== CHAIN_ID, busy, send, read };
}

/* --------------------------------------------------------- API session */

const sessionListeners = new Set<() => void>();
const subscribeSession = (fn: () => void) => (sessionListeners.add(fn), () => sessionListeners.delete(fn));

/** The API session (JWT) of the connected wallet, for IPFS uploads and private files. */
export function useApiSession() {
  const { address } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const token = useSyncExternalStore(subscribeSession, () => sessionFor(address), () => null);
  const [signing, setSigning] = useState(false);

  const ensure = useCallback(async () => {
    if (!API_URL) throw new Error("Document storage is not configured (NEXT_PUBLIC_API_URL).");
    if (!address) throw new Error("Connect your wallet first.");
    const existing = sessionFor(address);
    if (existing) return existing;
    setSigning(true);
    try {
      const t = await signIn(address, (message) => signMessageAsync({ message }));
      sessionListeners.forEach((l) => l());
      return t;
    } catch (e) {
      toast(`Sign-in failed: ${explain(e)}`, "error");
      throw e;
    } finally {
      setSigning(false);
    }
  }, [address, signMessageAsync]);

  return { token, ensure, signing, enabled: Boolean(API_URL) };
}

/**
 * Pins files + data to IPFS as one evidence manifest and returns its bytes32
 * anchor, the value every `…Hash` argument takes. Signs in to the API first if needed.
 */
export function useAnchor() {
  const { ensure } = useApiSession();
  const { address } = useAccount();
  return useCallback(
    async (kind: string, v: { files?: { file: File; docType: string }[]; data?: Record<string, unknown>; visibility?: Visibility } = {}) => {
      const token = await ensure();
      const ev = await anchorEvidence(token, { kind, files: v.files, data: v.data, uploadedBy: address ?? "wallet", visibility: v.visibility ?? "PRIVATE" });
      return ev.anchor;
    },
    [address, ensure],
  );
}
