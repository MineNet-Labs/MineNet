// Read-only access to MineNet's on-chain data through The Graph.
//
// The subgraph (subgraph/ in this repo) indexes every MineNet contract on Base
// Sepolia. The URL comes from NEXT_PUBLIC_SUBGRAPH_URL; queries run in the
// browser through React Query, so results are cached and refetched in the
// background. Values arrive as strings (BigInt / Bytes); the helpers at the end
// turn them into display units (grams → kg, bps → %, seconds → dates).

import { useQuery } from "@tanstack/react-query";

/** Studio query URL of the deployed subgraph (set per environment in Vercel). */
export const SUBGRAPH_URL = process.env.NEXT_PUBLIC_SUBGRAPH_URL ?? "";
export const EXPLORER = "https://sepolia.basescan.org";

export class SubgraphError extends Error {}

/** Runs one GraphQL query against the subgraph. */
export async function querySubgraph<T>(query: string, variables: Record<string, unknown> = {}, signal?: AbortSignal): Promise<T> {
  if (!SUBGRAPH_URL) throw new SubgraphError("The subgraph URL is not configured (NEXT_PUBLIC_SUBGRAPH_URL).");
  const res = await fetch(SUBGRAPH_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query, variables }),
    signal,
  });
  if (!res.ok) throw new SubgraphError(`The subgraph answered ${res.status}.`);
  const json = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (json.errors?.length) throw new SubgraphError(json.errors.map((e) => e.message).join("; "));
  if (!json.data) throw new SubgraphError("The subgraph returned no data.");
  return json.data;
}

/** React Query hook for a subgraph query. `enabled` defaults to true when the URL is set. */
export function useSubgraph<T>(key: readonly unknown[], query: string, variables: Record<string, unknown> = {}, opts: { enabled?: boolean; refetchMs?: number } = {}) {
  return useQuery({
    queryKey: ["subgraph", ...key],
    queryFn: ({ signal }) => querySubgraph<T>(query, variables, signal),
    enabled: Boolean(SUBGRAPH_URL) && (opts.enabled ?? true),
    staleTime: 15_000,
    refetchInterval: opts.refetchMs ?? 30_000,
    retry: 1,
  });
}

/* ------------------------------------------------------------------ types */

export type Meta = { block: { number: number; timestamp: number | null }; hasIndexingErrors: boolean };
export type Protocol = { accounts: number; organizations: number; lots: number; gramsRegistered: string; openFlags: number; frozenLots: number };
export type AccountRef = { id: string };
export type LotSummary = {
  id: string;
  mineralName: string | null;
  quantity: string;
  status: string;
  frozen: boolean;
  customsStatus: string;
  attestedGradeBps: number | null;
  declaredGradeBps: number | null;
  registeredAt: string;
  owner: AccountRef;
  site: { id: string; district: string; province: string } | null;
};
export type PassportEvent = { id: string; index: string; eventName: string; actor: string; counterparty: string; dataHash: string; timestamp: string; transactionHash: string; lot?: { id: string; mineralName: string | null } };
export type ListingSummary = {
  id: string;
  price: string;
  priceCurrency: string;
  priceModel: string;
  status: string;
  expiresAt: string;
  createdAt: string;
  seller: AccountRef;
  lot: { id: string; mineralName: string | null; quantity: string; attestedGradeBps: number | null; declaredGradeBps: number | null };
};
export type SiteSummary = { id: string; district: string; province: string; status: string; validation: string; validUntil: string | null; registeredAt: string; organization: { id: string } };

export type LotDetail = LotSummary & {
  tokenId: string;
  lotId: string;
  registeredQuantity: string;
  miner: AccountRef | null;
  custodian: AccountRef | null;
  regulatorHold: boolean;
  openFlags: number;
  escrowLocked: boolean;
  customsHold: boolean;
  siteQc: string | null;
  parent: { id: string } | null;
  children: { id: string; quantity: string; status: string }[];
  history: PassportEvent[];
  flags: { id: string; status: string; raisedBy: string; raisedAt: string; resolvedAt: string | null }[];
  certificates: { id: string; certTypeName: string; issuer: AccountRef; issuedAt: string; expiresAt: string; revoked: boolean }[];
  listings: { id: string; status: string; price: string; priceCurrency: string; priceModel: string; createdAt: string }[];
  orders: { id: string; status: string; buyer: AccountRef; seller: AccountRef; usdValue: string; createdAt: string }[];
  shipments: { id: string; status: string; carrier: AccountRef; consignee: AccountRef; eta: string; createdAt: string }[];
  loans: { id: string; status: string; principal: string; outstanding: string; lender: AccountRef }[];
  covers: { id: string; status: string; insurer: AccountRef; coverUntil: string | null }[];
};

export type AccountDetail = {
  id: string;
  roleNames: string[];
  onboarded: boolean;
  onboardedAt: string | null;
  suspended: boolean;
  licenceExpiry: string | null;
  createdAt: string;
  organization: { id: string; roleName: string | null; registered: boolean; suspended: boolean } | null;
  lotsOwned: LotSummary[];
  lotsInCustody: LotSummary[];
  roleRequests: { id: string; roleName: string; status: string; requestedAt: string; decidedAt: string | null }[];
};

/* ---------------------------------------------------------------- queries */

const LOT_FIELDS = `id mineralName quantity status frozen customsStatus attestedGradeBps declaredGradeBps registeredAt owner { id } site { id district province }`;
const EVENT_FIELDS = `id index eventName actor counterparty dataHash timestamp transactionHash`;

export const OVERVIEW_QUERY = `{
  _meta { block { number timestamp } hasIndexingErrors }
  protocol(id: "minenet") { accounts organizations lots gramsRegistered openFlags frozenLots }
  lots(first: 8, orderBy: registeredAt, orderDirection: desc) { ${LOT_FIELDS} }
  passportEntries(first: 12, orderBy: timestamp, orderDirection: desc) { ${EVENT_FIELDS} lot { id mineralName } }
  listings(first: 8, where: { status: "ACTIVE" }, orderBy: createdAt, orderDirection: desc) {
    id price priceCurrency priceModel status expiresAt createdAt seller { id }
    lot { id mineralName quantity attestedGradeBps declaredGradeBps }
  }
  sites(first: 8, orderBy: registeredAt, orderDirection: desc) { id district province status validation validUntil registeredAt organization { id } }
}`;
export type Overview = { _meta: Meta; protocol: Protocol | null; lots: LotSummary[]; passportEntries: PassportEvent[]; listings: ListingSummary[]; sites: SiteSummary[] };

export const LOT_QUERY = `query Lot($id: ID!) {
  lot(id: $id) {
    ${LOT_FIELDS}
    tokenId lotId registeredQuantity regulatorHold openFlags escrowLocked customsHold siteQc
    miner { id } custodian { id } parent { id }
    children(first: 50) { id quantity status }
    history(first: 200, orderBy: index, orderDirection: asc) { ${EVENT_FIELDS} }
    flags(first: 50, orderBy: raisedAt, orderDirection: desc) { id status raisedBy raisedAt resolvedAt }
    certificates(first: 50, orderBy: issuedAt, orderDirection: desc) { id certTypeName issuer { id } issuedAt expiresAt revoked }
    listings(first: 20, orderBy: createdAt, orderDirection: desc) { id status price priceCurrency priceModel createdAt }
    orders(first: 20, orderBy: createdAt, orderDirection: desc) { id status buyer { id } seller { id } usdValue createdAt }
    shipments(first: 20, orderBy: createdAt, orderDirection: desc) { id status carrier { id } consignee { id } eta createdAt }
    loans(first: 20) { id status principal outstanding lender { id } }
    covers(first: 20) { id status insurer { id } coverUntil }
  }
}`;

export const ACCOUNT_QUERY = `query Account($id: ID!) {
  account(id: $id) {
    id roleNames onboarded onboardedAt suspended licenceExpiry createdAt
    organization { id roleName registered suspended }
    lotsOwned(first: 50, orderBy: registeredAt, orderDirection: desc) { ${LOT_FIELDS} }
    lotsInCustody(first: 50, orderBy: registeredAt, orderDirection: desc) { ${LOT_FIELDS} }
    roleRequests(first: 20, orderBy: requestedAt, orderDirection: desc) { id roleName status requestedAt decidedAt }
  }
}`;

/** Roles and status of one wallet (used in the portals for the connected wallet). */
export const ACCOUNT_ROLES_QUERY = `query AccountRoles($id: ID!) {
  account(id: $id) { id roleNames onboarded suspended organization { id roleName registered suspended } }
}`;
export type AccountRoles = { account: Pick<AccountDetail, "id" | "roleNames" | "onboarded" | "suspended" | "organization"> | null };

/* --------------------------------------------------------------- display */

/** Grams (string BigInt) → "1,234.5 kg" / "2.4 t". */
export function fmtGrams(g: string | null | undefined) {
  const kg = Number(g ?? 0) / 1000;
  if (kg >= 1000) return `${(kg / 1000).toLocaleString("en-US", { maximumFractionDigits: 2 })} t`;
  return `${kg.toLocaleString("en-US", { maximumFractionDigits: 1 })} kg`;
}
/** Basis points → "65.2%". */
export const fmtBps = (bps: number | null | undefined) => (bps == null ? "—" : `${(bps / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}%`);
/** Unix seconds (string) → "Dec 06, 2026". */
export const fmtTime = (s: string | number | null | undefined) =>
  s == null || Number(s) === 0 ? "—" : new Date(Number(s) * 1000).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
export const fmtDateTime = (s: string | number | null | undefined) =>
  s == null || Number(s) === 0 ? "—" : new Date(Number(s) * 1000).toLocaleString("en-US", { month: "short", day: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Decimals per pricing currency (CurrencyManager: USD 6, RWF whole francs). */
const CURRENCY_DECIMALS: Record<string, number> = { USD: 6, RWF: 0 };
/** An on-chain amount in `currency` units → "USD 1,250.00". */
export function fmtAmount(amount: string | null | undefined, currency = "USD") {
  const dec = CURRENCY_DECIMALS[currency] ?? 6;
  const v = Number(amount ?? 0) / 10 ** dec;
  return `${currency} ${v.toLocaleString("en-US", { minimumFractionDigits: dec ? 2 : 0, maximumFractionDigits: dec ? 2 : 0 })}`;
}
/** USD value with 6 decimals (order usdValue, soldUsdValue). */
export const fmtUsd6 = (v: string | null | undefined) => fmtAmount(v, "USD");
/** A listing price with its model, e.g. "USD 42.00 / kg". */
export const fmtPrice = (l: { price: string; priceCurrency: string; priceModel: string }) => `${fmtAmount(l.price, l.priceCurrency)}${l.priceModel === "PER_KILOGRAM" ? " / kg" : ""}`;

export const shortHex = (h: string | null | undefined) => (h ? `${h.slice(0, 6)}…${h.slice(-4)}` : "—");
/** "OWNERSHIP_TRANSFER" → "Ownership transfer". */
export const humanize = (s: string | null | undefined) => (s ? s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ") : "—");
export const txUrl = (hash: string) => `${EXPLORER}/tx/${hash}`;
export const addressUrl = (a: string) => `${EXPLORER}/address/${a}`;
export const isAddress = (s: string) => /^0x[0-9a-fA-F]{40}$/.test(s.trim());
