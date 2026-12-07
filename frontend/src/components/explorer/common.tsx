"use client";

// Building blocks for the on-chain explorer pages (data from the subgraph).

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconAlertTriangle, IconExternalLink, IconLoader2, IconSearch } from "@tabler/icons-react";
import { StatusBadge, type BadgeTone } from "@/components/ui";
import { SUBGRAPH_URL, addressUrl, fmtBps, fmtGrams, fmtTime, humanize, isAddress, shortHex, txUrl, useSubgraph, type LotSummary, type Meta } from "@/lib/subgraph";

export const W = "mx-auto w-full max-w-[1400px] px-6 lg:px-12";
export const card = "rounded-[22px] bg-white shadow-[0_4px_24px_rgba(17,24,39,0.05)]";

const TONES: Record<string, BadgeTone> = {
  REGISTERED: "blue", INSPECTED: "success", REJECTED: "danger", CONSUMED: "neutral",
  ACTIVE: "success", SOLD: "info", DELISTED: "neutral", SETTLED: "success", REFUNDED: "neutral", DISPUTED: "danger", RESOLVED: "info", AWAITING_RETURN: "pending",
  CREATED: "blue", IN_TRANSIT: "pending", ARRIVED: "info", DELIVERED: "success", CANCELLED: "neutral",
  OPEN: "danger", DISMISSED: "neutral", UPHELD: "danger",
  PENDING: "pending", APPROVED: "success",
  GREEN: "success", YELLOW: "pending", RED: "danger", UNVALIDATED: "neutral", DORMANT: "neutral", CLOSED: "neutral", SUSPENDED: "danger",
  REVOKED: "danger", REQUESTED: "pending", REPAID: "success", SETTLED_FROM_SALE: "success", RELEASED: "neutral", DECLINED: "danger", BOUND: "success",
};
export const ChainStatus = ({ status }: { status: string }) => <StatusBadge tone={TONES[status] ?? "neutral"}>{humanize(status)}</StatusBadge>;

/** An address that opens its explorer page (and BaseScan beside it). */
export function Addr({ a, label }: { a: string | null | undefined; label?: string }) {
  if (!a || /^0x0+$/.test(a)) return <span className="text-ink/40">—</span>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <Link href={`/explorer/address/${a}`} className="font-mono text-[13px] text-[#1F5B3A] hover:underline">{label ?? shortHex(a)}</Link>
      <a href={addressUrl(a)} target="_blank" rel="noopener noreferrer" aria-label="Open on BaseScan" className="text-ink/35 hover:text-ink"><IconExternalLink className="size-3.5" /></a>
    </span>
  );
}
export const Tx = ({ hash }: { hash: string }) => (
  <a href={txUrl(hash)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-mono text-[13px] text-[#1F5B3A] hover:underline">
    {shortHex(hash)} <IconExternalLink className="size-3.5" />
  </a>
);
export const LotLink = ({ id, mineral }: { id: string; mineral?: string | null }) => (
  <Link href={`/explorer/lot/${id}`} className="font-medium text-[#1F5B3A] hover:underline">Lot #{id}{mineral ? ` · ${mineral}` : ""}</Link>
);

/** Indexing status, or why on-chain data is unavailable. */
export function SyncStatus({ meta, error }: { meta?: Meta; error?: unknown }) {
  if (!SUBGRAPH_URL) return <Notice>On-chain data is off: set <code>NEXT_PUBLIC_SUBGRAPH_URL</code> to the subgraph query URL.</Notice>;
  if (error) return <Notice>Could not reach the MineNet subgraph: {error instanceof Error ? error.message : String(error)}</Notice>;
  if (!meta) return null;
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm text-ink/60">
      <span className={`size-2 rounded-full ${meta.hasIndexingErrors ? "bg-danger" : "bg-success"}`} />
      Base Sepolia · indexed to block {meta.block.number.toLocaleString("en-US")}
      {meta.block.timestamp ? ` (${fmtTime(meta.block.timestamp)})` : ""}
      {meta.hasIndexingErrors && <b className="text-danger">· indexing errors</b>}
    </p>
  );
}
export const Notice = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center gap-3 rounded-2xl bg-accent-soft px-5 py-4 text-sm text-accent"><IconAlertTriangle className="size-5 shrink-0" /><span>{children}</span></div>
);
export const Loading = () => <div className="grid place-items-center py-16 text-ink/50"><IconLoader2 className="size-7 animate-spin" /></div>;
export const EmptyRow = ({ cols, children }: { cols: number; children: React.ReactNode }) => (
  <tr><td colSpan={cols} className="px-5 py-8 text-center text-sm text-ink/55">{children}</td></tr>
);

/** Search by lot token id or wallet address. */
export function ExplorerSearch({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const v = q.trim().replace(/^#/, "");
        if (isAddress(v)) return router.push(`/explorer/address/${v.toLowerCase()}`);
        if (/^\d+$/.test(v)) return router.push(`/explorer/lot/${v}`);
        setErr("Enter a lot number (e.g. 12) or a wallet address (0x…).");
      }}
    >
      <label className="flex items-center gap-2 rounded-full bg-white px-5 py-3 text-ink shadow-[0_4px_24px_rgba(17,24,39,0.08)]">
        <IconSearch className="size-5 text-ink/45" />
        <input value={q} onChange={(e) => (setQ(e.target.value), setErr(""))} placeholder="Lot number or wallet address" aria-label="Search the chain" className="min-w-0 flex-1 bg-transparent outline-none" />
        <button type="submit" className="rounded-full bg-[#1F5B3A] px-4 py-1.5 text-sm font-medium text-white hover:bg-primary">Search</button>
      </label>
      {err && <p className="mt-2 pl-5 text-sm text-danger">{err}</p>}
    </form>
  );
}

export const TH = ({ cols }: { cols: string[] }) => (
  <thead><tr className="bg-page text-left text-sm text-ink/65">{cols.map((c) => <th key={c} className="px-5 py-3 font-normal">{c}</th>)}</tr></thead>
);

/** A table of lots (overview, address page). */
export function LotTable({ lots, empty }: { lots: LotSummary[]; empty: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[15px]">
        <TH cols={["Lot", "Quantity", "Grade", "Site", "Status", "Owner", "Registered"]} />
        <tbody>
          {lots.length === 0 && <EmptyRow cols={7}>{empty}</EmptyRow>}
          {lots.map((l) => (
            <tr key={l.id} className="border-b border-gray-100 last:border-0">
              <td className="px-5 py-3"><LotLink id={l.id} mineral={l.mineralName} /></td>
              <td className="px-5">{fmtGrams(l.quantity)}</td>
              <td className="px-5">{fmtBps(l.attestedGradeBps ?? l.declaredGradeBps)}{l.attestedGradeBps == null && l.declaredGradeBps != null && <span className="text-xs text-ink/50"> declared</span>}</td>
              <td className="px-5">{l.site ? `${l.site.district}, ${l.site.province}` : "—"}</td>
              <td className="px-5"><span className="flex flex-wrap gap-1.5"><ChainStatus status={l.status} />{l.frozen && <ChainStatus status="SUSPENDED" />}</span></td>
              <td className="px-5"><Addr a={l.owner.id} /></td>
              <td className="px-5 text-ink/70">{fmtTime(l.registeredAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A labelled value in a fact grid. */
export const Fact = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="min-w-0"><p className="text-xs tracking-wide text-ink/50 uppercase">{label}</p><div className="mt-1 break-words">{children}</div></div>
);

/** Roles the connected (or any) wallet holds on-chain; used in portal settings. */
export function OnChainRoles({ address }: { address: string }) {
  const { data, isLoading, error } = useSubgraph<{ account: { roleNames: string[]; onboarded: boolean; suspended: boolean; organization: { id: string; roleName: string | null } | null } | null }>(
    ["roles", address],
    `query($id: ID!) { account(id: $id) { roleNames onboarded suspended organization { id roleName } } }`,
    { id: address.toLowerCase() },
    { enabled: Boolean(address) },
  );
  if (!SUBGRAPH_URL || !address) return null;
  if (isLoading) return <p className="text-sm text-ink/50">Checking on-chain roles…</p>;
  if (error) return <p className="text-sm text-ink/50">On-chain roles unavailable right now.</p>;
  const a = data?.account;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-ink/60">On-chain:</span>
      {!a || !a.roleNames.length ? <span className="text-ink/60">no roles granted yet</span> : a.roleNames.map((r) => <StatusBadge key={r} tone="success">{humanize(r)}</StatusBadge>)}
      {a?.suspended && <StatusBadge tone="danger">Suspended</StatusBadge>}
      <Link href={`/explorer/address/${address.toLowerCase()}`} className="text-[#1F5B3A] hover:underline">View on explorer</Link>
    </div>
  );
}
