"use client";

// RRA customs on-chain (SupplyChain): lots assigned to this customs agent and
// lots already in customs. Agents declare (CustomsDeclared) and record border
// exit; the customs authority (or a regulator) releases, holds and lifts holds;
// an assigned agent can flag a lot. The contract enforces who may do what.

import Link from "next/link";
import { useState } from "react";
import { Card, Empty, StatusBadge } from "@/components/ui";
import { HELD_FIELDS, LotActModal, type CheckpointName, type HeldLot, type LotAct } from "./Custody";
import { useChain } from "./useChain";
import { fmtGrams, humanize, shortHex, useSubgraph } from "@/lib/subgraph";
import type { Address } from "viem";

export type CustomsStage = "TO_DECLARE" | "DECLARED" | "RELEASED" | "EXITED";
const stageOf = (l: HeldLot): CustomsStage => (l.customsStatus === "NONE" ? "TO_DECLARE" : (l.customsStatus as CustomsStage));

/** Customs lots for the connected wallet, limited to some stages. */
export function CustomsDesk({ me, stages, empty, title }: { me: Address; stages: CustomsStage[]; empty: string; title: string }) {
  const { busy } = useChain();
  const [act, setAct] = useState<LotAct | null>(null);
  const { data, refetch } = useSubgraph<{ participantAssigneds: { tokenId: string }[]; lots: HeldLot[] }>(
    ["customs-desk", me],
    `query($me: Bytes!) {
      participantAssigneds(first: 500, where: { account: $me }) { tokenId }
      lots(first: 500, where: { customsStatus_not: "NONE" }, orderBy: updatedAt, orderDirection: desc) { ${HELD_FIELDS} }
    }`,
    { me: me.toLowerCase() },
    { refetchMs: 15_000 },
  );
  const assignedIds = [...new Set((data?.participantAssigneds ?? []).map((a) => a.tokenId))];
  const assigned = useSubgraph<{ lots: HeldLot[] }>(["customs-assigned", assignedIds.join(",")], `query($ids: [String!]!) { lots(where: { id_in: $ids }) { ${HELD_FIELDS} } }`, { ids: assignedIds }, { enabled: assignedIds.length > 0, refetchMs: 15_000 });
  const byId = new Map<string, HeldLot & { mine: boolean }>();
  for (const l of data?.lots ?? []) byId.set(l.id, { ...l, mine: assignedIds.includes(l.id) });
  for (const l of assigned.data?.lots ?? []) byId.set(l.id, { ...l, mine: true });
  const rows = [...byId.values()].filter((l) => stages.includes(stageOf(l)) && l.status !== "CONSUMED");
  const done = () => (void refetch(), void assigned.refetch());

  const cp = (l: HeldLot, c: CheckpointName) => setAct({ lot: l, kind: "checkpoint", cp: c });
  const btn = (key: string, label: string, run: () => void, muted = false) => <button key={key} disabled={!!busy} onClick={run} className={muted ? "rounded-full border border-gray-200 px-3 py-1.5 text-xs disabled:opacity-40" : "rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"}>{label}</button>;

  return (
    <Card className="overflow-x-auto px-2 py-4">
      <p className="px-3 pb-3 font-semibold">{title}</p>
      {!data ? <p className="px-3 text-sm text-ink/60">Reading customs lots…</p> : rows.length === 0 ? <Empty>{empty}</Empty> : (
        <table className="w-full text-left text-sm">
          <thead className="bg-head"><tr>{["Lot", "Quantity", "Owner", "Custodian", "Customs", ""].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((l) => {
              const st = stageOf(l);
              return (
                <tr key={l.id} className="border-b border-gray-100 align-top last:border-0">
                  <td className="px-3 py-3 font-medium"><Link href={`/explorer/lot/${l.id}`} className="hover:underline">Lot #{l.id}</Link><span className="block text-xs font-normal text-ink/60">{humanize(l.mineralName)}{l.mine ? " · assigned to you" : ""}</span></td>
                  <td className="px-3">{fmtGrams(l.quantity)}</td>
                  <td className="px-3 font-mono text-xs">{shortHex(l.owner.id)}</td>
                  <td className="px-3 font-mono text-xs">{l.custodian ? shortHex(l.custodian.id) : "—"}</td>
                  <td className="px-3"><span className="flex flex-wrap gap-1"><StatusBadge tone={st === "EXITED" ? "success" : st === "RELEASED" ? "info" : "pending"}>{st === "TO_DECLARE" ? "To declare" : humanize(st)}</StatusBadge>{l.customsHold && <StatusBadge tone="danger">Hold</StatusBadge>}{l.frozen && <StatusBadge tone="danger">Frozen</StatusBadge>}</span></td>
                  <td className="px-3">
                    <span className="flex flex-wrap justify-end gap-2">
                      {st === "TO_DECLARE" && btn("declare", "Declare", () => cp(l, "CustomsDeclared"))}
                      {st === "DECLARED" && !l.customsHold && btn("release", "Release", () => cp(l, "CustomsReleased"))}
                      {st === "RELEASED" && !l.customsHold && btn("exit", "Border exit", () => cp(l, "BorderExit"))}
                      {(st === "DECLARED" || st === "RELEASED") && (l.customsHold ? btn("lift", "Lift hold", () => setAct({ lot: l, kind: "lift" })) : btn("hold", "Hold", () => setAct({ lot: l, kind: "hold" }), true))}
                      {l.mine && !l.frozen && btn("flag", "Flag", () => setAct({ lot: l, kind: "flag" }), true)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {act && <LotActModal act={act} onClose={() => setAct(null)} onDone={done} />}
    </Card>
  );
}
