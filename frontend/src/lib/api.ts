// Client for the MineNet API (backend/api): wallet sign-in, IPFS document
// storage and evidence anchors.
//
// Files go to IPFS through the API, encrypted unless PUBLIC. A set of files and
// data becomes one evidence manifest pinned to IPFS; its sha256 (= the CID
// digest) is the bytes32 anchor passed to the contracts (docsHash, reportHash,
// podHash...). The API never signs transactions: the wallet does.

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/* ------------------------------------------------------------- session */

const KEY = (address: string) => `minenet.api.session.${address.toLowerCase()}`;
type Session = { token: string; at: number };
/**
 * The API sign-in lasts as long as the wallet session: it is cleared when the
 * wallet disconnects. Tokens are issued for 7 days; an expired one is replaced
 * by signing in again on the next upload.
 */
const MAX_AGE = 7 * 86_400_000;

export function sessionFor(address?: string) {
  if (!address || typeof window === "undefined") return null;
  try {
    const s = JSON.parse(localStorage.getItem(KEY(address)) ?? "null") as Session | null;
    return s && Date.now() - s.at < MAX_AGE ? s.token : null;
  } catch {
    return null;
  }
}
export const clearSession = (address: string) => localStorage.removeItem(KEY(address));

/** Sign in with the wallet (EIP-191): the API returns a JWT for this address. */
export async function signIn(address: string, signMessage: (message: string) => Promise<string>) {
  const { message } = await request<{ message: string }>("/auth/wallet/nonce", { method: "POST", json: { walletAddress: address } });
  const signature = await signMessage(message);
  const res = await request<{ accessToken: string }>("/auth/wallet/verify", { method: "POST", json: { walletAddress: address, signature } });
  localStorage.setItem(KEY(address), JSON.stringify({ token: res.accessToken, at: Date.now() } satisfies Session));
  return res.accessToken;
}

/* ------------------------------------------------------------- requests */

type Opts = { method?: string; json?: unknown; form?: FormData; token?: string | null; raw?: boolean };

async function request<T>(path: string, o: Opts = {}): Promise<T> {
  if (!API_URL) throw new ApiError("Document storage is not configured (NEXT_PUBLIC_API_URL).", 0);
  const headers: Record<string, string> = {};
  if (o.json !== undefined) headers["content-type"] = "application/json";
  if (o.token) headers.authorization = `Bearer ${o.token}`;
  const res = await fetch(`${API_URL}${path}`, { method: o.method ?? "GET", headers, body: o.form ?? (o.json !== undefined ? JSON.stringify(o.json) : undefined) });
  if (!res.ok) {
    let msg = `${res.status} ${res.statusText}`;
    try {
      const j = (await res.json()) as { message?: string | string[] };
      if (j.message) msg = Array.isArray(j.message) ? j.message.join("; ") : j.message;
    } catch {
      /* not JSON */
    }
    throw new ApiError(msg, res.status);
  }
  return (o.raw ? res : await res.json()) as T;
}

/* ------------------------------------------------------------ documents */

export type StoredDocument = { id: string; fileName: string; mimeType: string; size: number; cid: string | null; sha256Hash: string; gatewayUrl: string | null; visibility: "PRIVATE" | "PUBLIC" };
export type Evidence = { id: string; anchorHash: string; manifestCid: string; kind: string; visibility: "PRIVATE" | "PUBLIC"; gatewayUrl: string | null };
export type Visibility = "PRIVATE" | "PUBLIC";

/** Pins one file to IPFS (encrypted unless PUBLIC). */
export function uploadDocument(token: string, file: File, docType: string, uploadedBy: string, visibility: Visibility = "PRIVATE") {
  const form = new FormData();
  form.append("file", file);
  form.append("docType", docType);
  form.append("uploadedBy", uploadedBy);
  form.append("visibility", visibility);
  return request<StoredDocument>("/documents/upload", { method: "POST", form, token });
}

/** Bundles documents and/or data into one manifest on IPFS; returns its bytes32 anchor. */
export function createEvidence(token: string, v: { kind: string; documentIds?: string[]; data?: Record<string, unknown>; visibility?: Visibility }) {
  return request<Evidence>("/evidence", { method: "POST", json: v, token });
}

/** Uploads `files` and bundles them with `data`: the one call behind every on-chain hash. */
export async function anchorEvidence(
  token: string,
  v: { kind: string; files?: { file: File; docType: string }[]; data?: Record<string, unknown>; uploadedBy: string; visibility?: Visibility },
) {
  const docs = [];
  for (const f of v.files ?? []) docs.push(await uploadDocument(token, f.file, f.docType, v.uploadedBy, v.visibility));
  const ev = await createEvidence(token, { kind: v.kind, documentIds: docs.map((d) => d.id), data: v.data, visibility: v.visibility });
  return { ...ev, anchor: asBytes32(ev.anchorHash), documents: docs };
}

/** Tells the API which transaction carried an anchor (it checks the receipt). Best effort. */
export async function confirmEvidence(token: string, anchor: string, txHash: string) {
  try {
    await request(`/evidence/${anchor}/confirm`, { method: "POST", json: { txHash }, token });
  } catch {
    /* the indexer links it later */
  }
}

export type ManifestFile = { docType?: string; mimeType?: string; size?: number; name?: string; cid?: string; sha256?: string };
export type ResolvedEvidence = {
  anchorHash: string;
  cid: string | null;
  gatewayUrl: string | null;
  verified?: boolean;
  manifest?: { kind?: string; visibility?: Visibility; createdAt?: string; data?: Record<string, unknown>; files?: ManifestFile[]; dataFile?: ManifestFile | null };
  [k: string]: unknown;
};
/** Public: an anchor (bytes32) or CID → its manifest from IPFS, hash-checked. */
/* ----------------------------------------------------- role requests */

/** An onboarding application from /register, waiting for its licensing authority. */
export type RoleApplication = { id: string; walletAddress: string; role: string; orgName: string; email: string; status: "PENDING" | "APPROVED" | "REJECTED"; docs: string[]; details: Record<string, unknown> | null; createdAt: string };
/** Public: anyone may apply; the regulator then registers the company on-chain. */
export const submitRoleApplication = (v: { walletAddress: string; role: string; orgName: string; email: string; docs?: string[]; details?: Record<string, unknown> }) =>
  request<RoleApplication>("/access/role-requests", { method: "POST", json: v });
export const listRoleApplications = (token: string, status = "PENDING") => request<RoleApplication[]>(`/access/role-requests?status=${status}`, { token });
export const decideRoleApplication = (token: string, id: string, status: "APPROVED" | "REJECTED", decidedBy: string) =>
  request<RoleApplication>(`/access/role-requests/${id}/decide`, { method: "PATCH", json: { status, decidedBy }, token });

export const resolveEvidence = (ref: string) => request<ResolvedEvidence>(`/evidence/resolve/${ref}`);

/** File `index` of an evidence bundle, fetched from IPFS, verified and decrypted (access-checked). */
export async function evidenceFile(token: string | null, anchor: string, index: number) {
  const res = await request<Response>(`/evidence/${anchor}/files/${index}`, { token, raw: true });
  return res.blob();
}

/** One stored bundle as the API lists it: who stored it, what it holds, whether it reached the chain. */
export type EvidenceRow = {
  id: string;
  anchorHash: string;
  kind: string;
  visibility: Visibility;
  createdBy: string | null;
  createdAt: string;
  lotId: string | null;
  organizationId: string | null;
  anchoredTxHash: string | null;
  anchoredContract: string | null;
  anchoredFunction: string | null;
  gatewayUrl: string | null;
  files: { index: number; fileName: string | null; mimeType: string | null; sizeBytes: number | null; docType: string | null }[];
};
export type Pager = { page: number; pages: number; limit: number; from: number; to: number; total: number };

/** Bundles the signed-in wallet may read, newest first (regulators, auditors and admins: all of them). */
export function listEvidence(token: string, q: { page: number; limit?: number; kind?: string; anchored?: "true" | "false" }) {
  const p = new URLSearchParams({ page: String(q.page), limit: String(q.limit ?? 20) });
  if (q.kind) p.set("kind", q.kind);
  if (q.anchored) p.set("anchored", q.anchored);
  return request<{ data: EvidenceRow[]; pager: Pager }>(`/evidence?${p}`, { token });
}

/** "0xabc…" (64 hex) → bytes32; tolerates a missing 0x. */
export const asBytes32 = (h: string) => (`0x${h.replace(/^0x/, "").padStart(64, "0")}` as `0x${string}`);
