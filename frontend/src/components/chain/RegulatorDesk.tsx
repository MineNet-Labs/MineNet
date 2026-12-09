"use client";

// Regulator oversight on-chain. Sites (MineSiteRegistry): validate, safety
// re-inspection, suspend / lift, extraction ceilings, concession revocation.
// Lots (LotPassport): regulatory freeze / unfreeze and rulings on open flags.

import Link from "next/link";
import { useState } from "react";
import { CancelButton, Card, Empty, Field, Modal, StatusBadge, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { TH } from "@/components/widgets";
import { EvidenceFiles, FilePicker, type PickedFile } from "./ChainUI";
import { useAnchor, useChain } from "./useChain";
import { C, MINERALS, Validation, dateToUnix, kgToGrams, mineralId, type MineralName } from "@/lib/chain/contracts";
import { fmtDateTime, fmtGrams, humanize, shortHex, useSubgraph } from "@/lib/subgraph";

/* ---------------------------------------------------------------- sites */

export type ChainSite = {
  id: string;
  district: string;
  province: string;
  sector: string;
  status: string;
  validation: string;
  validUntil: string | null;
  lastSafetyInspectionPassed: boolean | null;
  lastSafetyInspectionAt: string | null;
  organization: { id: string };
  concession: { id: string; revoked: boolean };
  minerals: { mineralName: string; extracted: string; lotted: string; ceiling: string | null }[];
  updatedAt: string;
};
const SITE_FIELDS = "id district province sector status validation validUntil lastSafetyInspectionPassed lastSafetyInspectionAt organization { id } concession { id revoked } minerals { mineralName extracted lotted ceiling } updatedAt";

export type SiteActKind = "validate" | "safety" | "suspend" | "lift" | "ceiling" | "revoke";
const ACT_LABEL: Record<SiteActKind, string> = { validate: "Validate", safety: "Safety check", suspend: "Suspend", lift: "Lift suspension", ceiling: "Ceiling", revoke: "Revoke concession" };

/** Which actions the contract accepts for a site in its current state. */
function actionsFor(s: ChainSite, allowed: SiteActKind[]): SiteActKind[] {
  const ok: Record<SiteActKind, boolean> = {
    validate: s.status !== "CLOSED",
    safety: s.status === "DORMANT" || s.status === "SUSPENDED",
    suspend: s.status === "ACTIVE" || s.status === "DORMANT",
    lift: s.status === "SUSPENDED",
    ceiling: s.status !== "CLOSED",
    revoke: !s.concession.revoked,
  };
  return allowed.filter((a) => ok[a]);
}

const statusTone = (s: string) => (s === "ACTIVE" ? "success" : s === "SUSPENDED" || s === "CLOSED" ? "danger" : "pending");
const validationTone = (v: string, until: string | null) => (v === "RED" || v === "UNVALIDATED" || (until && Number(until) * 1000 < Date.now()) ? "danger" : v === "YELLOW" ? "pending" : "success");

/** Every registered site, read from the subgraph, with the regulator's actions. */
export function SiteDesk({ title, empty, filter, actions, note }: { title: string; empty: string; filter?: (s: ChainSite) => boolean; actions: SiteActKind[]; note?: React.ReactNode }) {
  const [q, setQ] = useState("");
  const [act, setAct] = useState<{ site: ChainSite; kind: SiteActKind } | null>(null);
  const { data, isLoading, refetch } = useSubgraph<{ sites: ChainSite[] }>(["regulator-sites"], `{ sites(first: 500, orderBy: registeredAt, orderDirection: desc) { ${SITE_FIELDS} } }`, {}, { refetchMs: 15_000 });
  const rows = (data?.sites ?? []).filter((s) => (!filter || filter(s)) && (!q || [s.id, s.district, s.province, s.sector, s.organization.id].some((v) => v.toLowerCase().includes(q))));
  return (
    <Card className="pt-5">
      <div className="flex flex-col gap-3 px-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          {note && <p className="mt-1 max-w-3xl text-sm text-ink/65">{note}</p>}
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value.toLowerCase())} placeholder="Filter by site #, district, company" aria-label="Filter sites" className="h-10 w-64 rounded-full border border-gray-200 px-4 text-sm outline-none" />
      </div>
      {isLoading ? (
        <p className="px-5 py-6 text-sm text-ink/60">Reading sites from the chain…</p>
      ) : rows.length === 0 ? (
        <div className="px-5 pb-5"><Empty>{empty}</Empty></div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-[15px]">
            <TH cols={["Site", "Company", "Status", "Conflict-risk validation", "Last safety check", "Extraction vs ceiling", ""]} />
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className="border-t border-gray-100 align-top">
                  <td className="px-3 py-3.5"><b className="font-medium">Site #{s.id}</b><span className="block text-xs text-ink/60">{s.district}, {s.province}{s.sector ? ` · ${s.sector}` : ""}</span></td>
                  <td className="px-3 py-3.5 font-mono text-xs">{shortHex(s.organization.id)}<span className="block font-sans text-ink/55">concession #{s.concession.id}{s.concession.revoked ? " · revoked" : ""}</span></td>
                  <td className="px-3 py-3.5"><StatusBadge tone={statusTone(s.status)}>{humanize(s.status)}</StatusBadge></td>
                  <td className="px-3 py-3.5"><StatusBadge tone={validationTone(s.validation, s.validUntil)}>{humanize(s.validation)}</StatusBadge>{s.validUntil && <span className="mt-1 block text-xs text-ink/60">until {fmtDateTime(s.validUntil)}</span>}</td>
                  <td className="px-3 py-3.5 text-sm">{s.lastSafetyInspectionAt ? <><StatusBadge tone={s.lastSafetyInspectionPassed ? "success" : "danger"}>{s.lastSafetyInspectionPassed ? "Passed" : "Failed"}</StatusBadge><span className="mt-1 block text-xs text-ink/60">{fmtDateTime(s.lastSafetyInspectionAt)}</span></> : <span className="text-ink/50">None</span>}</td>
                  <td className="px-3 py-3.5 text-sm">
                    {s.minerals.length === 0 ? <span className="text-ink/50">No extraction yet</span> : s.minerals.map((m) => {
                      const pct = m.ceiling && Number(m.ceiling) > 0 ? (Number(m.extracted) / Number(m.ceiling)) * 100 : null;
                      return <span key={m.mineralName} className={`block ${pct !== null && pct >= 100 ? "text-danger" : pct !== null && pct >= 80 ? "text-accent" : ""}`}>{humanize(m.mineralName)}: {fmtGrams(m.extracted)}{m.ceiling ? ` / ${fmtGrams(m.ceiling)} (${Math.round(pct ?? 0)}%)` : " · no ceiling"}</span>;
                    })}
                  </td>
                  <td className="px-3 py-3.5 text-right">
                    <span className="inline-flex flex-wrap justify-end gap-2">
                      {actionsFor(s, actions).map((k) => (
                        <button key={k} onClick={() => setAct({ site: s, kind: k })} className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${k === "suspend" || k === "revoke" ? "border border-danger text-danger hover:bg-danger/5" : "border border-gray-200 hover:bg-page"}`}>{ACT_LABEL[k]}</button>
                      ))}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="h-5" />
      {act && <SiteActModal site={act.site} kind={act.kind} onClose={() => setAct(null)} onDone={() => void refetch()} />}
    </Card>
  );
}

const SITE_NOTE: Record<SiteActKind, string> = {
  validate: "Outcome of the joint validation mission (ICGLR RCM / OECD Annex II). Only Green or Yellow sites within their term can produce lots; Red stops production at once.",
  safety: "Physical re-inspection of a dormant or suspended site. A pass within the recheck window lets the site resume (the miner reactivates a dormant site; you lift a suspension). You cannot inspect your own company's site.",
  suspend: "Stops all production and new lots at the site. Lifting it later needs a passing safety re-inspection.",
  lift: "Allowed only after a passing safety re-inspection and while the concession is valid.",
  ceiling: "The licensed maximum extraction for one mineral. Extraction above it is refused on-chain.",
  revoke: "Revokes the concession the site sits in: no new site and no production under it.",
};

function SiteActModal({ site, kind, onClose, onDone }: { site: ChainSite; kind: SiteActKind; onClose: () => void; onDone: () => void }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [status, setStatus] = useState<"Green" | "Yellow" | "Red">("Green");
  const [now] = useState(() => Date.now());
  const sid = BigInt(site.id);
  const title = kind === "revoke" ? `Revoke concession #${site.concession.id}` : `${ACT_LABEL[kind]} · site #${site.id}`;
  return (
    <Modal title={title} subtitle={SITE_NOTE[kind]} width={600} onClose={onClose} footer={<><CancelButton onClick={onClose} /><SubmitButton form="site-act">{busy ? "Waiting for wallet…" : "Sign"}</SubmitButton></>}>
      <form
        id="site-act"
        className="grid gap-4"
        onSubmit={(e) => {
          const v = formValues(e);
          if (kind === "validate" && v.status !== "Green" && !v.findings?.trim()) return toast("Write the findings", "error");
          void (async () => {
            const data = { site: site.id, ...v };
            if (kind === "validate") {
              const h = await anchor("SITE_VALIDATION", { files, data });
              await send(`Validate site #${site.id} ${status}`, { ...C.sites, functionName: "validateSite", args: [sid, Validation[status], dateToUnix(v.until), h] });
            } else if (kind === "safety") {
              const h = await anchor("SAFETY_INSPECTION", { files, data });
              await send(`Safety check site #${site.id}`, { ...C.sites, functionName: "inspectSafety", args: [sid, v.result === "passed", h] });
            } else if (kind === "suspend") {
              const h = await anchor("SUSPENSION_ORDER", { files, data });
              await send(`Suspend site #${site.id}`, { ...C.sites, functionName: "suspendSite", args: [sid, h] });
            } else if (kind === "lift") {
              const h = await anchor("SUSPENSION_CLEARANCE", { files, data });
              await send(`Lift suspension of site #${site.id}`, { ...C.sites, functionName: "liftSuspension", args: [sid, h] });
            } else if (kind === "ceiling") {
              const h = await anchor("EXTRACTION_CEILING", { files, data });
              await send(`Set ceiling on site #${site.id}`, { ...C.sites, functionName: "setExtractionCeiling", args: [sid, mineralId(v.mineral as MineralName), kgToGrams(v.kg), h] });
            } else {
              const h = await anchor("CONCESSION_REVOCATION", { files, data });
              await send(`Revoke concession #${site.concession.id}`, { ...C.sites, functionName: "revokeConcession", args: [BigInt(site.concession.id), h] });
            }
          })().then(() => (onClose(), onDone())).catch(() => {});
        }}
      >
        {kind === "validate" && (
          <>
            <input type="hidden" name="status" value={status} />
            <div className="grid grid-cols-3 gap-2">
              {(["Green", "Yellow", "Red"] as const).map((k) => (
                <button type="button" key={k} onClick={() => setStatus(k)} className={`rounded-2xl border px-3 py-3 text-left text-sm ${status === k ? "border-[#1F5B3A] bg-primary-soft" : "border-gray-200 hover:bg-page"}`}>
                  <b className="font-semibold">{k}</b>
                  <span className="mt-0.5 block text-xs text-ink/60">{k === "Green" ? "Conflict-free; may export" : k === "Yellow" ? "May export; fix findings by the deadline" : "No production or export"}</span>
                </button>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Mission report number"><input name="report" required className={inputClass} placeholder="JVM-2026-051" /></Field>
              <Field label={status === "Yellow" ? "Fix findings by" : "Valid until"}><input name="until" type="date" required key={status} defaultValue={new Date(now + (status === "Yellow" ? 182 : 730) * 86_400_000).toISOString().slice(0, 10)} className={inputClass} /></Field>
            </div>
            <Field label={status === "Green" ? "Findings (optional)" : "Findings"}><textarea name="findings" rows={3} className={`${inputClass} h-auto py-3`} placeholder="Security, child labour, working conditions, traceability, grievance mechanism…" /></Field>
          </>
        )}
        {kind === "safety" && (
          <>
            <Field label="Result"><Select name="result" defaultValue="passed"><option value="passed">Passed: safe to resume</option><option value="failed">Failed: not safe</option></Select></Field>
            <Field label="Findings"><textarea name="findings" rows={3} required className={`${inputClass} h-auto py-3`} placeholder="Supports, ventilation, explosives magazine, tailings, PPE…" /></Field>
          </>
        )}
        {kind === "ceiling" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Mineral"><Select name="mineral" defaultValue={site.minerals[0]?.mineralName && (MINERALS as readonly string[]).includes(site.minerals[0].mineralName) ? site.minerals[0].mineralName : "CASSITERITE"}>{MINERALS.map((m) => <option key={m} value={m}>{humanize(m)}</option>)}</Select></Field>
            <Field label="Ceiling (kg)"><input name="kg" type="number" min="0.001" step="0.001" required className={inputClass} /></Field>
            <Field label="Licence condition reference" className="sm:col-span-2"><input name="reference" required className={inputClass} placeholder="Mine development plan MDP-2026-014, clause 4" /></Field>
          </div>
        )}
        {(kind === "suspend" || kind === "lift" || kind === "revoke") && (
          <>
            <Field label={kind === "suspend" ? "Order number" : kind === "lift" ? "Clearance number" : "Decision number"}><input name="reference" required className={inputClass} /></Field>
            <Field label="Reason"><textarea name="reason" rows={3} required className={`${inputClass} h-auto py-3`} /></Field>
          </>
        )}
        <FilePicker value={files} onChange={setFiles} docType={kind === "validate" ? "ValidationReport" : "RegulatoryOrder"} label={kind === "validate" ? "Joint mission report" : kind === "safety" ? "Inspection report and photos" : "Supporting documents (optional)"} required={kind === "validate" || kind === "safety"} />
      </form>
    </Modal>
  );
}

/* ----------------------------------------------------------------- lots */

type OversightLot = { id: string; mineralName: string | null; quantity: string; status: string; frozen: boolean; owner: { id: string }; custodian: { id: string } | null; site: { id: string } | null; updatedAt: string };
type OpenFlag = { id: string; raisedBy: string; evidenceHash: string; raisedAt: string; lot: OversightLot };
const LOT_FIELDS = "id mineralName quantity status frozen owner { id } custodian { id } site { id } updatedAt";

type LotAct = { kind: "freeze" | "unfreeze"; lot: OversightLot } | { kind: "uphold" | "dismiss"; lot: OversightLot; flag: OpenFlag };

/** Open flags to rule on, frozen lots, and a freeze action for any lot by number. */
export function LotOversight() {
  const [act, setAct] = useState<LotAct | null>(null);
  const [find, setFind] = useState("");
  const { data, isLoading, refetch } = useSubgraph<{ lotFlags: OpenFlag[]; frozen: OversightLot[]; recent: OversightLot[] }>(
    ["regulator-lots"],
    `{ lotFlags(first: 200, where: { status: "OPEN" }, orderBy: raisedAt, orderDirection: desc) { id raisedBy evidenceHash raisedAt lot { ${LOT_FIELDS} } }
       frozen: lots(first: 200, where: { frozen: true }, orderBy: updatedAt, orderDirection: desc) { ${LOT_FIELDS} }
       recent: lots(first: 200, where: { frozen: false }, orderBy: updatedAt, orderDirection: desc) { ${LOT_FIELDS} } }`,
    {},
    { refetchMs: 15_000 },
  );
  const recent = (data?.recent ?? []).filter((l) => !find || l.id === find.replace(/^#/, "") || (l.mineralName ?? "").toLowerCase().includes(find.toLowerCase()));
  const lotCell = (l: OversightLot) => <><Link href={`/explorer/lot/${l.id}`} className="font-medium hover:underline">Lot #{l.id}</Link><span className="block text-xs text-ink/60">{humanize(l.mineralName ?? "—")} · {fmtGrams(l.quantity)}{l.site ? ` · site #${l.site.id}` : ""}</span></>;
  const btn = (label: string, onClick: () => void, danger = false) => <button onClick={onClick} className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${danger ? "border border-danger text-danger hover:bg-danger/5" : "border border-gray-200 hover:bg-page"}`}>{label}</button>;

  return (
    <div className="grid gap-5">
      <Card className="p-5">
        <h2 className="text-lg font-semibold">Open flags</h2>
        <p className="mt-1 text-sm text-ink/65">Raised by customs, warehouses, inspectors or the weighbridge. A flagged lot is frozen until you rule. Upholding keeps a regulatory hold on it; dismissing releases it.</p>
        {isLoading ? <p className="mt-4 text-sm text-ink/60">Reading flags…</p> : !data?.lotFlags.length ? <Empty>No open flags.</Empty> : (
          <ul className="mt-4 grid gap-3">
            {data.lotFlags.map((f) => (
              <li key={f.id} className="grid gap-2 rounded-2xl border border-gray-100 p-4 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <span>{lotCell(f.lot)}<span className="block text-xs text-ink/55">Flag #{f.id} · raised by {shortHex(f.raisedBy)} · {fmtDateTime(f.raisedAt)}</span></span>
                  <span className="flex gap-2">{btn("Dismiss", () => setAct({ kind: "dismiss", lot: f.lot, flag: f }))}{btn("Uphold", () => setAct({ kind: "uphold", lot: f.lot, flag: f }), true)}</span>
                </div>
                <EvidenceFiles anchor={f.evidenceHash} compact />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="pt-5">
        <h2 className="px-5 text-lg font-semibold">Frozen lots</h2>
        {!data?.frozen.length ? <div className="px-5 pb-5"><Empty>No lot is frozen.</Empty></div> : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-[15px]">
              <TH cols={["Lot", "Owner", "Custodian", "Status", ""]} />
              <tbody>
                {data.frozen.map((l) => (
                  <tr key={l.id} className="border-t border-gray-100 align-top">
                    <td className="px-3 py-3.5">{lotCell(l)}</td>
                    <td className="px-3 py-3.5 font-mono text-xs">{shortHex(l.owner.id)}</td>
                    <td className="px-3 py-3.5 font-mono text-xs">{l.custodian ? shortHex(l.custodian.id) : "—"}</td>
                    <td className="px-3 py-3.5"><StatusBadge tone="danger">Frozen</StatusBadge></td>
                    <td className="px-3 py-3.5 text-right">{btn("Unfreeze", () => setAct({ kind: "unfreeze", lot: l }))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="h-5" />
      </Card>

      <Card className="pt-5">
        <div className="flex flex-col gap-3 px-5 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold">All lots</h2>
          <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Lot # or mineral" aria-label="Find a lot" className="h-10 w-56 rounded-full border border-gray-200 px-4 text-sm outline-none" />
        </div>
        {!recent.length ? <div className="px-5 pb-5"><Empty>No lots match.</Empty></div> : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-[15px]">
              <TH cols={["Lot", "Owner", "Custodian", "Status", "Updated", ""]} />
              <tbody>
                {recent.map((l) => (
                  <tr key={l.id} className="border-t border-gray-100 align-top">
                    <td className="px-3 py-3.5">{lotCell(l)}</td>
                    <td className="px-3 py-3.5 font-mono text-xs">{shortHex(l.owner.id)}</td>
                    <td className="px-3 py-3.5 font-mono text-xs">{l.custodian ? shortHex(l.custodian.id) : "—"}</td>
                    <td className="px-3 py-3.5"><StatusBadge tone={l.status === "REJECTED" ? "danger" : l.status === "INSPECTED" ? "success" : "pending"}>{humanize(l.status)}</StatusBadge></td>
                    <td className="px-3 py-3.5 text-sm text-ink/60">{fmtDateTime(l.updatedAt)}</td>
                    <td className="px-3 py-3.5 text-right">{btn("Freeze", () => setAct({ kind: "freeze", lot: l }), true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="h-5" />
      </Card>

      {act && <LotActModal act={act} onClose={() => setAct(null)} onDone={() => void refetch()} />}
    </div>
  );
}

const LOT_TITLE = { freeze: "Freeze", unfreeze: "Unfreeze", uphold: "Uphold flag on", dismiss: "Dismiss flag on" } as const;
const LOT_NOTE = {
  freeze: "A regulatory hold: the lot cannot be sold, moved or exported until you unfreeze it.",
  unfreeze: "Lifts your regulatory hold. Open flags keep the lot frozen until they are ruled on.",
  uphold: "The flag was justified: the lot stays under a regulatory hold.",
  dismiss: "The flag was not justified: it no longer keeps the lot frozen.",
} as const;

function LotActModal({ act, onClose, onDone }: { act: LotAct; onClose: () => void; onDone: () => void }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [files, setFiles] = useState<PickedFile[]>([]);
  const tokenId = BigInt(act.lot.id);
  return (
    <Modal title={`${LOT_TITLE[act.kind]} lot #${act.lot.id}`} subtitle={LOT_NOTE[act.kind]} onClose={onClose} footer={<><CancelButton onClick={onClose} /><SubmitButton form="reg-lot-act">{busy ? "Waiting for wallet…" : "Sign"}</SubmitButton></>}>
      <form
        id="reg-lot-act"
        className="grid gap-4"
        onSubmit={(e) => {
          const v = formValues(e);
          void (async () => {
            const h = await anchor(`LOT_${act.kind.toUpperCase()}`, { files, data: { lot: act.lot.id, ...v } });
            if (act.kind === "freeze") await send(`Freeze lot #${act.lot.id}`, { ...C.passport, functionName: "freezeLot", args: [tokenId, h] });
            else if (act.kind === "unfreeze") await send(`Unfreeze lot #${act.lot.id}`, { ...C.passport, functionName: "unfreezeLot", args: [tokenId, h] });
            else if (act.kind === "uphold" || act.kind === "dismiss") await send(`${act.kind === "uphold" ? "Uphold" : "Dismiss"} flag #${act.flag.id}`, { ...C.passport, functionName: "resolveFlag", args: [BigInt(act.flag.id), act.kind === "uphold", h] });
          })().then(() => (onClose(), onDone())).catch(() => {});
        }}
      >
        <Field label="Reason"><textarea name="reason" rows={3} required className={`${inputClass} h-auto py-3`} /></Field>
        <FilePicker value={files} onChange={setFiles} docType="RegulatoryOrder" label="Evidence (optional)" />
      </form>
    </Modal>
  );
}
