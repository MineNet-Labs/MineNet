"use client";

import { ActionList } from "@/components/chain/ContractActions";
import { INSPECTOR_ACTIONS } from "@/components/chain/actionCatalog";

import { useState } from "react";
import { IconShieldCheck } from "@tabler/icons-react";
import { PageHeader, StatusBadge } from "@/components/ui";
import { ChainGate, EvidenceFiles, FilePicker, Go, In, Panel, Sel, StorageNotice, useMe, type PickedFile } from "@/components/chain/ChainUI";
import { useAnchor, useChain } from "@/components/chain/useChain";
import { ChainStatus, LotLink } from "@/components/explorer/common";
import { C } from "@/lib/chain/contracts";
import { fmtBps, fmtDateTime, fmtGrams, humanize, useSubgraph } from "@/lib/subgraph";

type Assignment = {
  id: string;
  status: string;
  dueBy: string;
  assignedAt: string;
  lot: { id: string; mineralName: string | null; quantity: string; status: string; siteQcGradeBps: number | null; site: { id: string; district: string } | null; history: { dataHash: string }[] };
};
type Data = { inspector: { enrolled: boolean; available: boolean; completed: number; assignments: Assignment[] } | null };
const QUERY = `query($id: ID!) {
  inspector(id: $id) {
    enrolled available completed
    assignments(first: 100, orderBy: assignedAt, orderDirection: desc) {
      id status dueBy assignedAt
      lot { id mineralName quantity status siteQcGradeBps site { id district } history(first: 1, orderBy: index) { dataHash } }
    }
  }
}`;

/** Independent inspector (INSPECTOR role, deployed by RMB): lots drawn to you, and your results. */
export default function InspectorOnchainPage() {
  return (
    <>
      <PageHeader title="Independent inspections" subtitle="Lots the platform drew to you at random. Your result and report become part of the lot's passport." crumb={{ icon: IconShieldCheck, label: "On-chain" }} />
      <ChainGate what="inspect lots">
        <Console />
        <div className="mt-5"><ActionList title="Other actions" actions={INSPECTOR_ACTIONS} /></div>
      </ChainGate>
    </>
  );
}

function Console() {
  const me = useMe();
  const { send, busy, address } = useChain();
  const anchor = useAnchor();
  const { data } = useSubgraph<Data>(["inspector-console", address], QUERY, { id: address ?? "" }, { enabled: Boolean(address), refetchMs: 15_000 });
  const [v, setV] = useState({ lot: "", passed: "yes", grade: "", notes: "" });
  const [files, setFiles] = useState<PickedFile[]>([]);
  const ins = data?.inspector;
  const open = (ins?.assignments ?? []).filter((a) => a.status === "ASSIGNED");

  // Outside inspectors are company inspectors (INSPECTOR role) or a regulator's own officers, on an institution's roster.
  if (!ins?.enrolled)
    return (
      <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">
        {me.has("INSPECTOR") || me.has("REGULATOR")
          ? "You are not on any institution's inspector roster yet. A regulator (RMB, RRA, RURA or BNR) deploys you to districts."
          : "This wallet is not an inspector. Inspectors are deployed by a licensing institution: its own officers or an inspection company it approved."}
      </p>
    );

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <StorageNotice />
      <Panel title="Submit a result" hint="Passed lots become Inspected and can be listed. A failed lot is rejected (or flagged, if it had passed before).">
        {!open.length ? (
          <p className="text-sm text-ink/60">No lots assigned to you right now.</p>
        ) : (
          <form
            className="grid gap-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const reportHash = await anchor("INSPECTION_REPORT", { files, data: { lot: v.lot, passed: v.passed === "yes", gradePct: v.grade, notes: v.notes } });
              await send("Submit inspection", { ...C.passport, functionName: "submitInspection", args: [BigInt(v.lot), v.passed === "yes", reportHash] });
              setFiles([]);
              setV({ lot: "", passed: "yes", grade: "", notes: "" });
            }}
          >
            <Sel label="Lot" value={v.lot} onChange={(e) => setV({ ...v, lot: e.target.value })} required options={[["", "Select"], ...open.map((a) => [a.lot.id, `#${a.lot.id} · ${humanize(a.lot.mineralName)} · ${fmtGrams(a.lot.quantity)}`] as [string, string])]} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Sel label="Result" value={v.passed} onChange={(e) => setV({ ...v, passed: e.target.value })} options={[["yes", "Passed"], ["no", "Failed"]]} />
              <In label="Assayed grade (%)" value={v.grade} onChange={(e) => setV({ ...v, grade: e.target.value })} inputMode="decimal" />
            </div>
            <In label="Findings" value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} required />
            <FilePicker value={files} onChange={setFiles} docType="InspectionReport" label="Inspection / assay report" required />
            <div><Go busy={busy === "Submit inspection"} disabled={!v.lot || !files.length}>Submit result</Go></div>
          </form>
        )}
        <p className="mt-4 flex items-center gap-2 text-sm">
          Status: {ins.available ? <StatusBadge tone="success">Available for draws</StatusBadge> : <StatusBadge tone="neutral">Unavailable</StatusBadge>} · {ins.completed} completed
          <button disabled={!!busy} onClick={() => send(ins.available ? "Go unavailable" : "Go available", { ...C.inspections, functionName: "setAvailability", args: [!ins.available] })} className="text-[#1F5B3A] underline">{ins.available ? "Pause draws" : "Resume draws"}</button>
        </p>
      </Panel>

      <Panel title="Your assignments">
        {!ins.assignments.length ? (
          <p className="text-sm text-ink/60">Nothing yet.</p>
        ) : (
          <ul className="grid gap-3 text-sm">
            {ins.assignments.map((a) => (
              <li key={a.id} className="grid gap-1.5 rounded-xl border border-gray-100 p-3">
                <span className="flex flex-wrap items-center justify-between gap-2"><LotLink id={a.lot.id} mineral={a.lot.mineralName} /><ChainStatus status={a.status} /></span>
                <span className="text-ink/60">{fmtGrams(a.lot.quantity)} · site {a.lot.site ? `#${a.lot.site.id} ${a.lot.site.district}` : "—"} · site QC grade {fmtBps(a.lot.siteQcGradeBps)} · due {fmtDateTime(a.dueBy)}</span>
                <span className="text-xs text-ink/55">Registration documents:</span>
                <EvidenceFiles anchor={a.lot.history[0]?.dataHash} compact />
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
