"use client";

// Sending MineNet transactions from the connected wallet, and the API session
// used for IPFS documents.

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState, useSyncExternalStore } from "react";
import { BaseError, ContractFunctionRevertedError, UserRejectedRequestError, type Abi, type Address, type Hash, type TransactionReceipt } from "viem";
import { useAccount, usePublicClient, useSignMessage, useSwitchChain, useWriteContract } from "wagmi";
import { toast } from "@/components/ui";
import { dismissToast } from "@/components/ui/Toast";
import { txUrl } from "@/lib/subgraph";
import { API_URL, ApiError, anchorEvidence, asBytes32, clearSession, sessionFor, signIn, type Visibility } from "@/lib/api";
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

/** A mined transaction that reverted (already reported with its Basescan link). */
class Reverted extends Error {}

/** Whether an error is the contract rejecting the call (as opposed to an RPC, network or wallet problem). */
function isContractRevert(e: unknown) {
  return e instanceof BaseError && Boolean(e.walk((x) => x instanceof ContractFunctionRevertedError));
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
        // Simulate first so a contract rejection shows its reason instead of a failed transaction. Only a real
        // contract revert stops here; if the check itself fails (RPC or network), the wallet still opens.
        let result: unknown;
        let request: Parameters<typeof writeContractAsync>[0] = { ...call, args: call.args ?? [], chainId: CHAIN_ID } as Parameters<typeof writeContractAsync>[0];
        try {
          const sim = await client.simulateContract({ ...call, args: call.args ?? [], account: address });
          result = sim.result;
          request = sim.request as Parameters<typeof writeContractAsync>[0];
        } catch (e) {
          if (isContractRevert(e)) throw e;
        }
        toast(`${label}: confirm in your wallet`, "info");
        const hash = await writeContractAsync(request);
        const onBasescan = { href: txUrl(hash), label: "View on Basescan" };
        const pending = toast(`${label}: sent, waiting for confirmation…`, "info", onBasescan);
        const receipt = await client.waitForTransactionReceipt({ hash });
        dismissToast(pending);
        if (receipt.status !== "success") {
          toast(`${label} reverted on-chain.`, "error", onBasescan);
          throw new Reverted(`${label} reverted on-chain.`);
        }
        toast(`${label}: confirmed`, "success", onBasescan);
        // The subgraph indexes a few seconds after the block.
        for (const ms of [3000, 8000, 15000]) setTimeout(() => void qc.invalidateQueries({ queryKey: ["subgraph"] }), ms);
        return { hash, receipt, result };
      } catch (e) {
        if (!(e instanceof Reverted)) toast(`${label} failed: ${explain(e)}`, "error");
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
    } finally {
      setSigning(false);
    }
  }, [address, signMessageAsync]);

  /** Drops the stored session (e.g. its roles are out of date); the next ensure() signs in again. */
  const reset = useCallback(() => {
    if (address) clearSession(address);
    sessionListeners.forEach((l) => l());
  }, [address]);

  return { token, ensure, reset, signing, enabled: Boolean(API_URL) };
}

/** API failures that should not block the transaction: unreachable, server errors, not configured. */
function apiUnavailable(e: unknown) {
  if (e instanceof ApiError) return e.status === 0 || e.status >= 500;
  return e instanceof TypeError; // fetch could not reach the API (offline, DNS, CORS on an error page)
}

/** Hex sha256 of bytes. */
async function sha256Hex(data: BufferSource) {
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** JSON with object keys sorted, so the same content always hashes the same. */
function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  if (v && typeof v === "object") return `{${Object.keys(v as object).sort().map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`).join(",")}}`;
  return JSON.stringify(v ?? null);
}

/**
 * Pins files + data to IPFS as one evidence manifest and returns its bytes32
 * anchor, the value every `…Hash` argument takes. Signs in to the API first if needed.
 *
 * If the API cannot be reached, the transaction still goes ahead: the same
 * content is hashed in the browser (a manifest of each file's sha256 plus the
 * data) and that hash is anchored, with a warning that the files were not
 * stored on IPFS. Cancelling the sign-in or an API refusal (e.g. not allowed)
 * still stops the action.
 */
/**
 * Document uploads to the API/IPFS. Off unless NEXT_PUBLIC_UPLOADS=on: every action then anchors only the
 * fingerprint (sha256 of the manifest) on-chain, with no sign-in and no upload.
 */
const UPLOADS_ENABLED = process.env.NEXT_PUBLIC_UPLOADS === "on";

/** The bytes32 fingerprint of an action's data and files, computed in the browser. */
async function localAnchor(kind: string, v: { files?: { file: File; docType: string }[]; data?: Record<string, unknown> }) {
  const files = [];
  for (const f of v.files ?? []) files.push({ docType: f.docType, name: f.file.name, size: f.file.size, mimeType: f.file.type, sha256: `0x${await sha256Hex(await f.file.arrayBuffer())}` });
  const manifest = { schema: "minenet.evidence/v1-local", kind, chainId: CHAIN_ID, data: v.data ?? null, files };
  return { anchor: asBytes32(await sha256Hex(new TextEncoder().encode(canonical(manifest)))), files };
}

export function useAnchor() {
  const { ensure } = useApiSession();
  const { address } = useAccount();
  return useCallback(
    async (kind: string, v: { files?: { file: File; docType: string }[]; data?: Record<string, unknown>; visibility?: Visibility } = {}) => {
      if (!UPLOADS_ENABLED) return (await localAnchor(kind, v)).anchor;
      const store = async () => {
        const token = await ensure();
        const ev = await anchorEvidence(token, { kind, files: v.files, data: v.data, uploadedBy: address ?? "wallet", visibility: v.visibility ?? "PRIVATE" });
        return ev.anchor;
      };
      try {
        try {
          return await store();
        } catch (e) {
          // An expired or revoked session: sign in again once.
          if (e instanceof ApiError && e.status === 401 && address) {
            clearSession(address);
            return await store();
          }
          throw e;
        }
      } catch (e) {
        if (!API_URL || apiUnavailable(e)) {
          const { anchor, files } = await localAnchor(kind, v);
          toast(`Document storage is unreachable, so ${files.length ? "the files were not stored on IPFS" : "the details were not stored"}; only their fingerprint goes on-chain. Keep your copies.`, "info");
          return anchor;
        }
        toast(`Could not store the documents: ${explain(e)}`, "error");
        throw e;
      }
    },
    [address, ensure],
  );
}
