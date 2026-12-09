"use client";

// Third-party audits on-chain (AuditRegistry). One desk, by role:
//  - a company requests an audit of itself and consents to ones requested by buyers;
//  - an accredited audit firm accepts, does the fieldwork and files its report;
//  - the scheme's accreditor accredits firms and reviews reports;
//  - the admin enables schemes (SchemeSetup, on Admin → Network setup).

import { useEffect, useState } from "react";
import { CancelButton, Card, Empty, Field, Modal, StatusBadge, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { TH } from "@/components/widgets";
import { EvidenceFiles, FilePicker, Go, In, Panel, Sel, useMe, type PickedFile } from "./ChainUI";
import { useAnchor, useChain } from "./useChain";
import { C, dateToUnix, id, orgIdOf, roleId, type RoleName } from "@/lib/chain/contracts";
import { fmtDateTime, shortHex, useSubgraph } from "@/lib/subgraph";
import type { Hex } from "viem";

export const AUDIT_SCHEMES: [string, string][] = [
  ["ICGLR_RCM", "ICGLR Regional Certification Mechanism"],
  ["OECD_DUE_DILIGENCE", "OECD due diligence (Annex II)"],
  ["RMI_RMAP", "RMI Responsible Minerals Assurance"],
];
const schemeId = (name: string) => id(name);
const schemeName = (h: string) => AUDIT_SCHEMES.find(([n]) => schemeId(n).toLowerCase() === h.toLowerCase())?.[1] ?? shortHex(h);
/** A company short name, or an org id pasted as 0x + 64 hex. */
const toOrg = (v: string) => (/^0x[0-9a-fA-F]{64}$/.test(v.trim()) ? (v.trim() as Hex) : orgIdOf(v));

const STATUS = ["NONE", "REQUESTED", "FIELDWORK", "IN_REVIEW", "COMPLETED", "DECLINED", "CANCELLED", "LAPSED"] as const;
type Engagement = {
  id: string;
  scheme: Hex;
  subjectOrg: Hex;
  auditorOrg: Hex;
  requestedBy: string;
  leadAuditor: string;
  status: (typeof STATUS)[number];
  subjectConsented: boolean;
  passed: boolean;
  approved: boolean;
  requestedAt: bigint;
  completedAt: bigint;
  scopeHash: Hex;
  reportHash: Hex;
  summaryHash: Hex;
};
type Raw = Omit<Engagement, "id" | "status"> & { status: number };

/** Engagements from the AuditRequested events, with their live state read from the contract. */
function useEngagements() {
  const { read } = useChain();
  const ev = useSubgraph<{ auditRequesteds: { engagementId: string }[] }>(["audit-requests"], `{ auditRequesteds(first: 300, orderBy: blockTimestamp, orderDirection: desc) { engagementId } }`, {}, { refetchMs: 15_000 });
  const ids = (ev.data?.auditRequesteds ?? []).map((e) => e.engagementId);
  const key = ids.join();
  const [tick, setTick] = useState(0);
  const [rows, setRows] = useState<Engagement[] | null>(null);
  useEffect(() => {
    if (!key) return;
    let live = true;
    const list = key.split(",");
    Promise.all(list.map((i) => read<Raw>({ ...C.audits, functionName: "getEngagement", args: [BigInt(i)] })))
      .then((rs) => live && setRows(rs.map((r, i) => ({ ...r, id: list[i], status: STATUS[r.status] ?? "NONE" }))))
      .catch(() => live && setRows([]));
    return () => {
      live = false;
    };
  }, [key, read, tick, ev.dataUpdatedAt]);
  return { rows: key ? rows : [], loading: ev.isLoading || (Boolean(key) && rows === null), refresh: () => (void ev.refetch(), setTick((t) => t + 1)) };
}

const tone = (s: Engagement["status"], e: Engagement) => (s === "COMPLETED" ? (e.passed && e.approved ? "success" : "danger") : s === "DECLINED" || s === "CANCELLED" || s === "LAPSED" ? "neutral" : "pending");
const label = (e: Engagement) => (e.status === "COMPLETED" ? (e.passed && e.approved ? "Certified" : "Failed") : e.status === "REQUESTED" && !e.subjectConsented ? "Awaiting consent" : e.status.replace("_", " ").toLowerCase().replace(/^./, (c) => c.toUpperCase()));

type Act = { e: Engagement; kind: "consent" | "accept" | "end" | "report" | "review" };

/** Role-aware audit desk. */
export function AuditDesk() {
  const me = useMe();
  const myOrg = (me.orgId ?? "").toLowerCase();
  const isAuditor = me.has("AUDITOR");
  const isAccreditor = me.has("ACCREDITOR");
  const { rows, loading, refresh } = useEngagements();
  const [act, setAct] = useState<Act | null>(null);
  const mine = (rows ?? []).filter((e) => isAccreditor || [e.subjectOrg, e.auditorOrg].some((o) => o.toLowerCase() === myOrg) || e.requestedBy.toLowerCase() === me.address?.toLowerCase());

  const buttons = (e: Engagement) => {
    const out: [Act["kind"], string][] = [];
    const subject = e.subjectOrg.toLowerCase() === myOrg;
    const firm = isAuditor && e.auditorOrg.toLowerCase() === myOrg;
    if (e.status === "REQUESTED") {
      if (subject && !e.subjectConsented) out.push(["consent", "Consent"]);
      if (firm && e.subjectConsented) out.push(["accept", "Accept"]);
      if (subject || firm || e.requestedBy.toLowerCase() === me.address?.toLowerCase()) out.push(["end", e.requestedBy.toLowerCase() === me.address?.toLowerCase() ? "Cancel" : "Decline"]);
    }
    if (e.status === "FIELDWORK" && firm) out.push(["report", "File report"]);
    if (e.status === "IN_REVIEW" && isAccreditor) out.push(["review", "Review"]);
    return out;
  };

  if (!me.orgId) return <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">This wallet is not part of a registered company. Audit firms and accreditors are onboarded by the admin under Network setup.</p>;

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <p className="text-sm text-ink/70 xl:col-span-2">
        You act for <span className="font-mono">{shortHex(me.orgId)}</span>
        {isAuditor ? " · audit firm" : ""}{isAccreditor ? " · accreditor" : ""}{!isAuditor && !isAccreditor ? " · audited company" : ""}
      </p>
      {!isAuditor && !isAccreditor && <RequestAudit org={me.orgId as Hex} onDone={refresh} />}
      {isAccreditor && <Accredit onDone={refresh} />}

      <Card className="pt-5 xl:col-span-2">
        <h2 className="px-5 text-lg font-semibold">Audit engagements</h2>
        {loading ? <p className="px-5 py-6 text-sm text-ink/60">Reading engagements…</p> : !mine.length ? <div className="px-5 pb-5"><Empty>No audit involving you yet.</Empty></div> : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-[15px]">
              <TH cols={["#", "Scheme", "Company", "Audit firm", "Requested", "Status", "Documents", ""]} />
              <tbody>
                {mine.map((e) => (
                  <tr key={e.id} className="border-t border-gray-100 align-top">
                    <td className="px-3 py-3.5 font-medium">#{e.id}</td>
                    <td className="px-3 py-3.5 text-sm">{schemeName(e.scheme)}</td>
                    <td className="px-3 py-3.5 font-mono text-xs">{shortHex(e.subjectOrg)}{e.subjectOrg.toLowerCase() === myOrg && <span className="block font-sans text-ink/55">you</span>}</td>
                    <td className="px-3 py-3.5 font-mono text-xs">{shortHex(e.auditorOrg)}{e.auditorOrg.toLowerCase() === myOrg && <span className="block font-sans text-ink/55">you</span>}</td>
                    <td className="px-3 py-3.5 text-sm text-ink/60">{fmtDateTime(e.requestedAt.toString())}</td>
                    <td className="px-3 py-3.5"><StatusBadge tone={tone(e.status, e)}>{label(e)}</StatusBadge>{e.completedAt > BigInt(0) && <span className="mt-1 block text-xs text-ink/55">{fmtDateTime(e.completedAt.toString())}</span>}</td>
                    <td className="px-3 py-3.5 text-xs">
                      <span className="block">Scope: <EvidenceFiles anchor={e.scopeHash} compact /></span>
                      {!/^0x0+$/.test(e.reportHash) && <span className="mt-1 block">Report: <EvidenceFiles anchor={e.reportHash} compact /></span>}
                    </td>
                    <td className="px-3 py-3.5 text-right">
                      <span className="inline-flex flex-wrap justify-end gap-2">
                        {buttons(e).map(([k, l]) => <button key={k} onClick={() => setAct({ e, kind: k })} className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${k === "end" ? "border border-gray-200" : "bg-[#1F5B3A] text-white"}`}>{l}</button>)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="h-5" />
      </Card>
      {act && <ActModal act={act} onClose={() => setAct(null)} onDone={refresh} />}
    </div>
  );
}

function RequestAudit({ org, onDone }: { org: Hex; onDone: () => void }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [v, setV] = useState({ scheme: AUDIT_SCHEMES[0][0], firm: "", scope: "" });
  const [files, setFiles] = useState<PickedFile[]>([]);
  return (
    <Panel title="Request an audit" hint="Ask an accredited audit firm to audit your company under a scheme. Requesting it yourself counts as consent; the firm then accepts.">
      <form
        className="grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const scopeHash = await anchor("AUDIT_SCOPE", { files, data: { scheme: v.scheme, scope: v.scope } });
          await send("Request audit", { ...C.audits, functionName: "requestAudit", args: [schemeId(v.scheme), org, toOrg(v.firm), scopeHash] });
          setFiles([]);
          onDone();
        }}
      >
        <Sel label="Scheme" value={v.scheme} onChange={(e) => setV({ ...v, scheme: e.target.value })} options={AUDIT_SCHEMES} />
        <In label="Audit firm" value={v.firm} onChange={(e) => setV({ ...v, firm: e.target.value })} required hint="Its short name as registered, or its org id (0x…)" />
        <In label="Scope" value={v.scope} onChange={(e) => setV({ ...v, scope: e.target.value })} required placeholder="Sites, period and supply chain covered" />
        <FilePicker value={files} onChange={setFiles} docType="AuditScope" label="Scope documents (optional)" />
        <div><Go busy={busy === "Request audit"}>Request audit</Go></div>
      </form>
    </Panel>
  );
}

function Accredit({ onDone }: { onDone: () => void }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [v, setV] = useState({ scheme: AUDIT_SCHEMES[0][0], firm: "", until: "" });
  const [files, setFiles] = useState<PickedFile[]>([]);
  return (
    <Panel title="Accredit an audit firm" hint="Only firms you accredit for a scheme can be engaged under it. The firm must be onboarded with the AUDITOR role.">
      <form
        className="grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const docHash = await anchor("ACCREDITATION", { files, data: { scheme: v.scheme, firm: v.firm } });
          await send("Accredit firm", { ...C.audits, functionName: "accredit", args: [toOrg(v.firm), schemeId(v.scheme), dateToUnix(v.until), docHash] });
          setFiles([]);
          onDone();
        }}
      >
        <Sel label="Scheme" value={v.scheme} onChange={(e) => setV({ ...v, scheme: e.target.value })} options={AUDIT_SCHEMES} />
        <In label="Audit firm" value={v.firm} onChange={(e) => setV({ ...v, firm: e.target.value })} required hint="Short name or org id (0x…)" />
        <In label="Accredited until" type="date" value={v.until} onChange={(e) => setV({ ...v, until: e.target.value })} required />
        <FilePicker value={files} onChange={setFiles} docType="Accreditation" label="Accreditation certificate" required />
        <div><Go busy={busy === "Accredit firm"} disabled={!files.length}>Accredit</Go></div>
      </form>
    </Panel>
  );
}

const ACT_TITLE = { consent: "Consent to audit", accept: "Accept engagement", end: "End request", report: "File audit report", review: "Review audit report" } as const;
const ACT_NOTE = {
  consent: "Lets the audit firm accept and start fieldwork at your company.",
  accept: "You become the lead auditor and fieldwork starts. The report is due within the scheme's fieldwork limit.",
  end: "Cancels a request you made, or declines one made to or about your company.",
  report: "Pass or fail, with the full report. Schemes that need review go to the accreditor; others complete at once.",
  review: "Approving a passed report certifies the company for the scheme's validity period.",
} as const;

function ActModal({ act, onClose, onDone }: { act: Act; onClose: () => void; onDone: () => void }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [files, setFiles] = useState<PickedFile[]>([]);
  const e = act.e;
  const eid = BigInt(e.id);
  const needsForm = act.kind === "report" || act.kind === "review";
  return (
    <Modal title={`${ACT_TITLE[act.kind]} #${e.id}`} subtitle={ACT_NOTE[act.kind]} onClose={onClose} footer={<><CancelButton onClick={onClose} /><SubmitButton form="audit-act">{busy ? "Waiting for wallet…" : "Sign"}</SubmitButton></>}>
      <form
        id="audit-act"
        className="grid gap-4"
        onSubmit={(ev) => {
          const v = formValues(ev);
          if (act.kind === "report" && !files.length) return toast("Attach the audit report", "error");
          void (async () => {
            if (act.kind === "consent") await send(`Consent to audit #${e.id}`, { ...C.audits, functionName: "consentAudit", args: [eid] });
            else if (act.kind === "accept") await send(`Accept audit #${e.id}`, { ...C.audits, functionName: "acceptAudit", args: [eid] });
            else if (act.kind === "end") await send(`End audit #${e.id}`, { ...C.audits, functionName: "endAudit", args: [eid] });
            else if (act.kind === "report") {
              const reportHash = await anchor("AUDIT_REPORT", { files, data: { engagement: e.id, passed: v.result === "pass", summary: v.summary } });
              const summaryHash = await anchor("AUDIT_SUMMARY", { data: { engagement: e.id, passed: v.result === "pass", summary: v.summary }, visibility: "PUBLIC" });
              await send(`File report #${e.id}`, { ...C.audits, functionName: "submitReport", args: [eid, v.result === "pass", reportHash, summaryHash] });
            } else {
              const summaryHash = await anchor("AUDIT_REVIEW", { files, data: { engagement: e.id, approved: v.result === "approve", summary: v.summary }, visibility: "PUBLIC" });
              await send(`Review audit #${e.id}`, { ...C.audits, functionName: "reviewReport", args: [eid, v.result === "approve", summaryHash] });
            }
          })().then(() => (onClose(), onDone())).catch(() => {});
        }}
      >
        {act.kind === "report" && <Field label="Result"><Select name="result" defaultValue="pass"><option value="pass">Pass: conforms to the scheme</option><option value="fail">Fail: major non-conformities</option></Select></Field>}
        {act.kind === "review" && <Field label="Decision"><Select name="result" defaultValue="approve"><option value="approve">Approve the report</option><option value="reject">Reject the report</option></Select></Field>}
        {needsForm && <Field label="Public summary"><textarea name="summary" rows={3} required className={`${inputClass} h-auto py-3`} placeholder="Findings and non-conformities, as they may be published" /></Field>}
        {needsForm && <FilePicker value={files} onChange={setFiles} docType="AuditReport" label={act.kind === "report" ? "Full audit report" : "Review notes (optional)"} required={act.kind === "report"} />}
        {!needsForm && <p className="text-sm text-ink/70">{schemeName(e.scheme)} · company <span className="font-mono">{shortHex(e.subjectOrg)}</span> · firm <span className="font-mono">{shortHex(e.auditorOrg)}</span></p>}
      </form>
    </Modal>
  );
}

/** Admin: onboard accreditors and audit firms, and enable audit schemes. */
export function SchemeSetup() {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [who, setWho] = useState({ wallet: "", role: "ACCREDITOR", org: "" });
  const [s, setS] = useState({ scheme: AUDIT_SCHEMES[0][0], accreditor: "", validityDays: "365", review: "yes", maxConsecutive: "3", coolingDays: "365" });
  return (
    <>
      <Panel title="4 · Onboard an accreditor or audit firm" hint="Accreditors (e.g. ICGLR, RMI) accredit firms and review reports. Audit firms carry out the audits.">
        <form
          className="grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const h = await anchor("AUDIT_PARTICIPANT", { data: { org: who.org, role: who.role } });
            await send(`Onboard ${who.role.toLowerCase()}`, { ...C.registry, functionName: "onboard", args: [who.wallet, roleId(who.role as RoleName), orgIdOf(who.org), h, BigInt(0)] });
          }}
        >
          <In label="Wallet" placeholder="0x…" value={who.wallet} onChange={(e) => setWho({ ...who, wallet: e.target.value.trim() })} required pattern="^0x[0-9a-fA-F]{40}$" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Sel label="Role" value={who.role} onChange={(e) => setWho({ ...who, role: e.target.value })} options={[["ACCREDITOR", "Accreditor"], ["AUDITOR", "Audit firm"]]} />
            <In label="Organisation short name" value={who.org} onChange={(e) => setWho({ ...who, org: e.target.value })} required hint={who.org ? `Org id ${shortHex(orgIdOf(who.org))}` : "e.g. ICGLR, RCS-GLOBAL"} />
          </div>
          <div><Go busy={busy === `Onboard ${who.role.toLowerCase()}`}>Onboard</Go></div>
        </form>
      </Panel>
      <Panel title="5 · Enable an audit scheme" hint="Which accreditor runs the scheme, how long a certificate lasts and how often the same firm may audit the same company in a row.">
        <form
          className="grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            await send("Enable audit scheme", {
              ...C.audits,
              functionName: "setScheme",
              args: [schemeId(s.scheme), { enabled: true, reviewRequired: s.review === "yes", maxConsecutive: Number(s.maxConsecutive), accreditorOrg: orgIdOf(s.accreditor), validity: Number(s.validityDays) * 86_400, coolingOff: Number(s.coolingDays) * 86_400 }],
            });
          }}
        >
          <Sel label="Scheme" value={s.scheme} onChange={(e) => setS({ ...s, scheme: e.target.value })} options={AUDIT_SCHEMES} />
          <In label="Accreditor (short name)" value={s.accreditor} onChange={(e) => setS({ ...s, accreditor: e.target.value })} required />
          <div className="grid gap-3 sm:grid-cols-2">
            <In label="Certificate validity (days)" type="number" min={1} value={s.validityDays} onChange={(e) => setS({ ...s, validityDays: e.target.value })} required />
            <Sel label="Accreditor reviews reports" value={s.review} onChange={(e) => setS({ ...s, review: e.target.value })} options={[["yes", "Yes"], ["no", "No: reports complete at once"]]} />
            <In label="Max consecutive audits by one firm" type="number" min={1} max={255} value={s.maxConsecutive} onChange={(e) => setS({ ...s, maxConsecutive: e.target.value })} required />
            <In label="Cooling-off after that (days)" type="number" min={0} value={s.coolingDays} onChange={(e) => setS({ ...s, coolingDays: e.target.value })} required />
          </div>
          <div><Go busy={busy === "Enable audit scheme"}>Enable scheme</Go></div>
        </form>
      </Panel>
    </>
  );
}
