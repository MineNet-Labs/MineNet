"use client";

import { useCallback, useState } from "react";
import { IconCertificate, IconGavel, IconRefresh, IconShieldCheck } from "@tabler/icons-react";
import { CancelButton, Card, CardTitle, Empty, Field, Modal, PageHeader, StatusBadge, SubmitButton, inputClass, toast } from "@/components/ui";
import { TH } from "@/components/widgets";
import { CRUMB, RegBadge, siteNameOf, useRegulator } from "@/components/regulator/common";
import { EnforcementModal } from "@/components/regulator/EnforcementModal";
import { CheckList } from "@/components/inspector/common";
import { DocPage, Photo, ReviewDrawer } from "@/components/inspector/ReviewDrawer";
import { fmtKg, isValidated, type ValidationStatus } from "@/lib/data";
import { fmtInputDate } from "@/lib/domain";
import { licenceState } from "@/lib/domain";
import { PHOTOS } from "@/lib/images";
import { capUse, type Check } from "@/lib/inspector";
import { decideReactivation, fmtWhen, reactivationBlockers, recordSafety, validateSite, type Reactivation } from "@/lib/regulator";
import { useQueryParam } from "@/lib/useQueryParam";

const expState = (d: string) => (d === "—" ? "neutral" : Date.parse(d) < Date.now() ? "danger" : Date.parse(d) - Date.now() < 90 * 86_400_000 ? "pending" : "success") as "neutral" | "danger" | "pending" | "success";

export default function ConcessionsPage() {
  const { state, sites, reactivations, caps, status } = useRegulator();
  const [q, setQ] = useState("");
  const [enforce, setEnforce] = useState<string | null>(null);
  const [validating, setValidating] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  useQueryParam("q", useCallback((v: string) => setQ(v.toLowerCase()), []));

  const rows = sites.filter((s) => !q || [s.name, s.district, s.licence].some((v) => v.toLowerCase().includes(q)));
  const open = reactivations.find((r) => r.id === openId);
  const pending = reactivations.filter((r) => r.status === "Pending");

  return (
    <>
      <PageHeader crumb={CRUMB} title="Mining Concessions & Licences" subtitle="Legal validity of every licensed site in your districts: conflict-risk validation, licence, mine development plan, REMA environmental certificate and extraction against the licensed cap." />

      <Card className="p-5">
        <CardTitle icon={IconRefresh} iconClass="text-accent">Site reactivation requests</CardTitle>
        <p className="mt-1 text-sm text-ink/65">A dormant site can resume only after a passing physical re-inspection (MineSiteRegistry.inspectSafety, enforced by reactivateSite) and a valid EIA and mine plan. Suspended sites are lifted from Remediation.</p>
        {pending.length === 0 ? (
          <Empty>No reactivation requests waiting.</Empty>
        ) : (
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {pending.map((r) => {
              const blockers = reactivationBlockers(state, r.id);
              return (
                <li key={r.id}>
                  <button onClick={() => setOpenId(r.id)} className="w-full rounded-2xl border border-gray-100 p-4 text-left hover:bg-page">
                    <p className="flex items-center justify-between gap-2 font-medium">{siteNameOf(state.sites, r.siteId)}<StatusBadge tone={blockers.length ? "pending" : "success"}>{blockers.length ? `${blockers.length} blocker${blockers.length > 1 ? "s" : ""}` : "Ready to clear"}</StatusBadge></p>
                    <p className="mt-1 text-sm text-ink/70">{r.reason}</p>
                    <p className="mt-2 text-xs text-ink/55">{r.id} · {r.by} · {fmtWhen(r.at)} · {r.docs.length} documents · {r.safety ? `re-inspected ${r.safety.passed ? "(passed)" : "(failed)"}` : "not re-inspected"}</p>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card className="pt-5">
        <div className="flex flex-col gap-3 px-5 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle icon={IconCertificate} iconClass="text-[#1F5B3A]">Licensed sites</CardTitle>
          <input value={q} onChange={(e) => setQ(e.target.value.toLowerCase())} placeholder="Filter by name, district, licence" aria-label="Filter sites" className="h-10 w-64 rounded-full border border-gray-200 px-4 text-sm outline-none" />
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[1260px] text-left text-[15px]">
            <TH cols={["Site", "Status", "Conflict-risk validation", "Mining licence", "Mine development plan", "EIA (REMA)", "Extraction vs cap", ""]} />
            <tbody>
              {rows.map((s) => {
                const permit = state.permits.find((p) => p.siteId === s.id);
                const lic = licenceState(s.licenceExpiry);
                const use = caps.filter((c) => c.siteId === s.id).map((c) => capUse(state, c.siteId, c.mineral)!).filter(Boolean);
                return (
                  <tr key={s.id} className="border-t border-gray-100 align-top">
                    <td className="px-3 py-3.5"><b className="font-medium">{s.name}</b><span className="block text-xs text-ink/60">{s.district} · {s.areaHa} ha · {s.minerals.join(", ")}</span></td>
                    <td className="px-3 py-3.5"><RegBadge status={status(s.id)} /></td>
                    <td className="px-3 py-3.5">
                      {s.validation ? (
                        <>
                          <StatusBadge tone={!isValidated(s) ? "danger" : s.validation.status === "Yellow" ? "pending" : "success"}>{isValidated(s) || s.validation.status === "Red" ? s.validation.status : `${s.validation.status} · lapsed`}</StatusBadge>
                          <span className="mt-1 block text-xs text-ink/60">{s.validation.report} · until {s.validation.validUntil}</span>
                        </>
                      ) : (
                        <StatusBadge tone="danger">Not validated</StatusBadge>
                      )}
                    </td>
                    <td className="px-3 py-3.5">{s.licence}<span className={`block text-xs ${lic === "Expired" ? "text-danger" : lic === "Expiring" ? "text-accent" : "text-ink/60"}`}>{lic === "Expired" ? "expired" : "until"} {s.licenceExpiry}</span></td>
                    <td className="px-3 py-3.5">{permit?.mdp.number ?? "—"}<span className="block text-xs text-ink/60">{permit ? `approved ${permit.mdp.approved}` : "none on file"}</span></td>
                    <td className="px-3 py-3.5">{permit?.eia.number ?? "—"}{permit && <span className="mt-1 block"><StatusBadge tone={expState(permit.eia.expires)}>{expState(permit.eia.expires) === "danger" ? "Expired" : "Until"} {permit.eia.expires}</StatusBadge></span>}</td>
                    <td className="px-3 py-3.5 text-sm">
                      {use.length === 0 ? <span className="text-ink/50">No ceiling set</span> : use.map((u) => (
                        <span key={u.mineral} className={`block ${u.pct >= 100 ? "text-danger" : u.pct >= 80 ? "text-accent" : ""}`}>{u.mineral}: {fmtKg(u.official)} / {fmtKg(u.ceiling)} ({Math.round(u.pct)}%)</span>
                      ))}
                    </td>
                    <td className="px-3 py-3.5 text-right">
                      <span className="inline-flex flex-wrap justify-end gap-2">
                      <button onClick={() => setValidating(s.id)} className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-page"><IconShieldCheck className="size-4" /> Validate</button>
                      <button onClick={() => setEnforce(s.id)} className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-page"><IconGavel className="size-4" /> Enforce</button>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="h-5" />
      </Card>

      {enforce && <EnforcementModal siteId={enforce} siteName={siteNameOf(state.sites, enforce)} onClose={() => setEnforce(null)} />}
      {open && <ReactivationReview r={open} onClose={() => setOpenId(null)} />}
      {validating && <ValidationModal siteId={validating} onClose={() => setValidating(null)} />}
    </>
  );
}

function ReactivationReview({ r, onClose }: { r: Reactivation; onClose: () => void }) {
  const { state } = useRegulator();
  const site = siteNameOf(state.sites, r.siteId);
  const blockers = reactivationBlockers(state, r.id);
  const checks: Check[] = [
    { label: "Physical re-inspection", state: !r.safety ? "fail" : r.safety.passed ? "ok" : "fail", note: r.safety ? `${r.safety.passed ? "Passed" : "Failed"} · ${r.safety.by} · ${fmtWhen(r.safety.at)}: ${r.safety.note}` : "Visit the site and record the result below." },
    ...blockers.filter((b) => !b.includes("re-inspection")).map((b) => ({ label: "Requirement", state: "fail" as const, note: b })),
  ];
  if (!blockers.length) checks.push({ label: "Documents", state: "ok", note: "Valid EIA and mine development plan on file; no suspension in force." });

  return (
    <ReviewDrawer
      title={`Reactivation ${r.id} · ${site}`}
      subtitle={`Requested by ${r.by} · ${fmtWhen(r.at)}`}
      badge={<StatusBadge tone={r.status === "Pending" ? "pending" : r.status === "Approved" ? "success" : "danger"}>{r.status}</StatusBadge>}
      onClose={onClose}
      pending={r.status === "Pending"}
      approveLabel="Grant Reactivation Clearance"
      rejectLabel="Reject Request"
      reasons={["Re-inspection failed", "EIA expired", "Mine plan missing", "Suspension not remediated"]}
      canApprove={!blockers.length}
      blockedNote={blockers[0]}
      onApprove={() => {
        const res = decideReactivation(r.id, true);
        if (!res.ok) return toast(res.error ?? "Could not save", "error");
        toast(res.recommended ? `Reactivation of ${site} recommended; awaiting senior sign-off` : `${site} cleared to resume mining`, res.recommended ? "info" : "success");
        onClose();
      }}
      onReject={(reason) => {
        decideReactivation(r.id, false, reason);
        toast(`Reactivation of ${site} rejected`);
        onClose();
      }}
      evidence={
        <div className="space-y-4">
          {r.docs.map((d) => <DocPage key={d.number} title={d.kind} issuer={d.kind === "EIA certificate" ? "Rwanda Environment Management Authority" : d.kind === "Remediation evidence" ? site : "Rwanda Mines, Petroleum & Gas Board"} number={d.number} expires={d.expires} lines={[["Site", site], ["Issued", d.issued], ["File", d.file]]} />)}
          <Photo src={PHOTOS.site} caption={`Site photo submitted with ${r.id}`} />
        </div>
      }
    >
      <p className="rounded-2xl bg-page px-4 py-3 text-sm text-ink/80">“{r.reason}”</p>
      <CheckList checks={checks} />
      {r.status === "Pending" && <SafetyForm id={r.id} />}
    </ReviewDrawer>
  );
}

function SafetyForm({ id }: { id: string }) {
  const [note, setNote] = useState("");
  return (
    <div className="rounded-2xl border border-gray-200 p-4">
      <p className="text-sm font-semibold">Record physical re-inspection</p>
      <Field label="Findings" className="mt-3"><textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className={`${inputClass} h-auto py-3`} placeholder="Supports, ventilation, magazine, tailings…" /></Field>
      <div className="mt-3 flex justify-end gap-2">
        <button disabled={!note.trim()} onClick={() => (recordSafety(id, false, note), toast("Re-inspection recorded: failed", "info"))} className="rounded-full border border-danger px-4 py-2 text-sm font-medium text-danger disabled:opacity-40">Failed</button>
        <button disabled={!note.trim()} onClick={() => (recordSafety(id, true, note), toast("Re-inspection recorded: passed"))} className="rounded-full bg-[#1F5B3A] px-4 py-2 text-sm font-medium text-white disabled:opacity-40">Passed</button>
      </div>
    </div>
  );
}

/** Joint validation mission outcome (MineSiteRegistry.validateSite). */
function ValidationModal({ siteId, onClose }: { siteId: string; onClose: () => void }) {
  const { state } = useRegulator();
  const site = state.sites.find((x) => x.id === siteId)!;
  const [status, setStatus] = useState<ValidationStatus>(site.validation?.status ?? "Green");
  const [now] = useState(() => Date.now());
  return (
    <Modal
      title={`Conflict-risk validation · ${site.name}`}
      subtitle="Record the outcome of the joint validation mission (ICGLR Regional Certification Mechanism / OECD Annex II). Only Green or Yellow sites within their term can register lots; Red stops production and export at once."
      width={600}
      onClose={onClose}
      footer={<><CancelButton onClick={onClose} /><SubmitButton form="val-form">Record validation</SubmitButton></>}
    >
      <form
        id="val-form"
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const v = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
          const res = validateSite(siteId, status, fmtInputDate(v.until), v.report ?? "", v.findings ?? "");
          if (!res.ok) return toast(res.error ?? "Could not record", "error");
          toast(`${site.name} validated ${status}`, status === "Red" ? "info" : "success");
          onClose();
        }}
      >
        <div className="col-span-2 grid grid-cols-3 gap-2">
          {(["Green", "Yellow", "Red"] as const).map((k) => (
            <button
              type="button"
              key={k}
              onClick={() => setStatus(k)}
              className={`rounded-2xl border px-3 py-3 text-left text-sm ${status === k ? "border-[#1F5B3A] bg-primary-soft" : "border-gray-200 hover:bg-page"}`}
            >
              <b className="font-semibold">{k}</b>
              <span className="mt-0.5 block text-xs text-ink/60">{k === "Green" ? "Conflict-free; may export" : k === "Yellow" ? "May export; fix findings by the deadline" : "Armed groups, abuses or child labour; no export"}</span>
            </button>
          ))}
        </div>
        <Field label="Mission report number"><input name="report" required className={inputClass} placeholder="e.g. JVM-2026-051" /></Field>
        <Field label={status === "Yellow" ? "Fix findings by" : "Valid until"}><input name="until" type="date" required defaultValue={new Date(now + (status === "Yellow" ? 182 : 730) * 86_400_000).toISOString().slice(0, 10)} key={status} className={inputClass} /></Field>
        <Field label={status === "Green" ? "Findings (optional)" : "Findings"} className="col-span-2"><textarea name="findings" rows={3} required={status !== "Green"} className={`${inputClass} h-auto py-3`} placeholder="Security, child labour, working conditions, traceability, grievance mechanism…" /></Field>
      </form>
    </Modal>
  );
}
