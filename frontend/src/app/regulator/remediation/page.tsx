"use client";

import { useCallback, useState } from "react";
import { IconPaperclip, IconTool } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, Modal, PageHeader, StatusBadge, inputClass, toast } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { CRUMB, dirTone, siteNameOf, useRegulator } from "@/components/regulator/common";
import { fmtNum } from "@/lib/data";
import { decideRemediation, fmtDate, fmtWhen, nowMs, recordDirectiveSafety, submitRemediation, type Directive } from "@/lib/regulator";
import { useQueryParam } from "@/lib/useQueryParam";
import { ChainGate } from "@/components/chain/ChainUI";
import { SiteDesk } from "@/components/chain/RegulatorDesk";

/** Corrective and preventive actions: review the company's proof of remediation. */
export default function RemediationPage() {
  const { state, directives } = useRegulator();
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [deciding, setDeciding] = useState<{ d: Directive; verify: boolean } | null>(null);
  const [demo, setDemo] = useState<Directive | null>(null);
  const [inspecting, setInspecting] = useState<Directive | null>(null);
  useQueryParam("q", useCallback((v: string) => (setQ(v.toUpperCase()), setTab("all")), []));

  const rows = directives
    .filter((d) => (tab === "all" || (tab === "review" ? d.status === "Remediation submitted" : tab === "open" ? d.status === "Open" || d.status === "Fix rejected" : d.status === "Verified")) && (!q || d.id.includes(q)))
    .sort((a, b) => a.dueAt - b.dueAt);
  const count = (f: (d: Directive) => boolean) => directives.filter(f).length;

  return (
    <>
      <PageHeader crumb={CRUMB} title="Remediation & Corrective Actions" subtitle="Directives, fines and suspensions issued to operators, with the evidence they upload to fix them. Verifying a suspension's remediation lifts it and unlocks the site." />
      <ChainGate what="lift suspensions">
        <SiteDesk
          title="Suspended sites"
          empty="No site is suspended."
          filter={(s) => s.status === "SUSPENDED"}
          actions={["safety", "lift"]}
          note="Lifting a suspension needs a passing safety re-inspection recorded after the suspension, and a valid concession. Both are checked by the contract."
        />
      </ChainGate>

      <Card className="pt-5">
        <div className="overflow-x-auto border-b border-gray-200 px-5">
          <Tabs
            items={[
              { key: "all", label: "All" },
              { key: "review", label: `To review (${count((d) => d.status === "Remediation submitted")})` },
              { key: "open", label: `Awaiting company (${count((d) => d.status === "Open" || d.status === "Fix rejected")})` },
              { key: "closed", label: "Verified" },
            ]}
            value={tab}
            onChange={setTab}
          />
        </div>
        {rows.length === 0 ? <Empty>{tab === "review" ? "No remediation evidence waiting for you." : "Nothing here."}</Empty> : (
          <ul className="divide-y divide-gray-100">
            {rows.map((d) => {
              const late = d.status !== "Verified" && d.dueAt < nowMs();
              return (
                <li key={d.id} className="px-5 py-5">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-medium">
                        <IconTool className="size-5 text-accent" /> {d.id} · {d.kind} <StatusBadge tone={dirTone[d.status]}>{d.status}</StatusBadge>
                        {d.kind === "Provisional suspension" && d.status !== "Verified" && <StatusBadge tone="danger">Site locked</StatusBadge>}
                      </p>
                      <p className="mt-1 text-sm text-ink/65">{siteNameOf(state.sites, d.siteId)} · issued {fmtDate(d.issuedAt)} by {d.by}{d.inspectionId ? ` · from ${d.inspectionId}` : ""} · <span className={late ? "font-medium text-danger" : ""}>due {fmtDate(d.dueAt)}{late ? " (overdue)" : ""}</span>{d.amountRwf ? ` · RWF ${fmtNum(d.amountRwf)}` : ""}</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      {d.status === "Remediation submitted" && d.kind === "Provisional suspension" && (
                        <button onClick={() => setInspecting(d)} className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-page">{d.safety ? "Re-inspect again" : "Record re-inspection"}</button>
                      )}
                      {d.status === "Remediation submitted" && (
                        <>
                          <button onClick={() => setDeciding({ d, verify: false })} className="rounded-full border border-danger px-4 py-2 text-sm font-medium text-danger hover:bg-danger-soft">Reject fix</button>
                          <button onClick={() => setDeciding({ d, verify: true })} className="rounded-full bg-success px-4 py-2 text-sm font-medium text-white hover:bg-[#12883e]">{d.kind === "Provisional suspension" ? "Verify & lift suspension" : d.kind === "Fine" ? "Confirm payment" : "Verify fix"}</button>
                        </>
                      )}
                      {(d.status === "Open" || d.status === "Fix rejected") && <button onClick={() => setDemo(d)} className="rounded-full border border-dashed border-gray-300 px-4 py-2 text-sm text-ink/70 hover:bg-page">Demo: company submits fix</button>}
                    </div>
                  </div>
                  <dl className="mt-3 grid gap-2 text-sm md:grid-cols-2">
                    <div><dt className="text-ink/60">Finding</dt><dd>{d.finding}</dd></div>
                    <div><dt className="text-ink/60">Required</dt><dd>{d.required}</dd></div>
                  </dl>
                  {d.evidence.length > 0 && (
                    <ol className="mt-3 space-y-2 border-l-2 border-gray-100 pl-4 text-sm">
                      {d.evidence.map((e, i) => (
                        <li key={i}><b className="font-medium">{e.by}</b> <span className="text-xs text-ink/55">{fmtWhen(e.at)}</span><p className="text-ink/80">{e.text}</p>{e.file && <p className="inline-flex items-center gap-1 text-xs text-accent"><IconPaperclip className="size-3.5" />{e.file}</p>}</li>
                      ))}
                    </ol>
                  )}
                  {d.safety && (
                    <p className={`mt-3 text-sm ${d.safety.passed ? "text-[#1F6B3A]" : "text-danger"}`}>
                      Re-inspection {d.safety.passed ? "passed" : "failed"} · {d.safety.by} · {fmtWhen(d.safety.at)}: {d.safety.note}
                    </p>
                  )}
                  {d.kind === "Provisional suspension" && d.status === "Remediation submitted" && !d.safety?.passed && (
                    <p className="mt-2 text-xs text-ink/60">The suspension can only be lifted after a passing physical re-inspection made since the order (MineSiteRegistry.liftSuspension).</p>
                  )}
                  {d.decision && <p className="mt-3 text-sm text-ink/70">Decision by {d.decision.by} · {fmtWhen(d.decision.at)}: “{d.decision.note}”</p>}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {deciding && (
        <Modal
          title={deciding.verify ? `Verify remediation · ${deciding.d.id}` : `Reject fix · ${deciding.d.id}`}
          subtitle={deciding.verify && deciding.d.kind === "Provisional suspension" ? "Lifts the suspension: the site may resume mining. Signed and anchored." : "The company is told what is still missing."}
          onClose={() => setDeciding(null)}
          footer={<><CancelButton onClick={() => setDeciding(null)} /><button type="submit" form="rem" className={`rounded-full px-6 py-3 text-[15px] font-medium text-white ${deciding.verify ? "bg-success" : "bg-danger"}`}>{deciding.verify ? "Verify" : "Reject fix"}</button></>}
        >
          <form id="rem" onSubmit={(e) => { e.preventDefault(); const note = String(new FormData(e.currentTarget).get("note") ?? "").trim(); if (!note) return; const r = decideRemediation(deciding.d.id, deciding.verify, note); if (!r.ok) return toast(r.error ?? "Could not save", "error"); toast(r.recommended ? "Lift recommended; awaiting the senior regulator's sign-off" : deciding.verify ? "Remediation verified" : "Fix rejected", r.recommended ? "info" : "success"); setDeciding(null); }}>
            <Field label={deciding.verify ? "What you verified (on site or from evidence)" : "What is still missing"}><textarea name="note" required rows={3} autoFocus className={`${inputClass} h-auto py-3`} /></Field>
          </form>
        </Modal>
      )}

      {inspecting && (
        <Modal
          title={`Re-inspection · ${inspecting.id}`}
          subtitle={`${siteNameOf(state.sites, inspecting.siteId)}: physical visit after the suspension order. Recorded on-chain (inspectSafety).`}
          onClose={() => setInspecting(null)}
          footer={
            <>
              <CancelButton onClick={() => setInspecting(null)} />
              <button type="submit" form="reinsp" value="fail" className="rounded-full border border-danger px-5 py-3 text-[15px] font-medium text-danger">Failed</button>
              <button type="submit" form="reinsp" value="pass" className="rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white">Passed</button>
            </>
          }
        >
          <form
            id="reinsp"
            onSubmit={(e) => {
              e.preventDefault();
              const passed = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value === "pass";
              const note = String(new FormData(e.currentTarget).get("note") ?? "").trim();
              if (!note) return;
              recordDirectiveSafety(inspecting.id, passed, note);
              toast(passed ? "Re-inspection passed" : "Re-inspection failed", passed ? "success" : "info");
              setInspecting(null);
            }}
          >
            <p className="mb-4 rounded-2xl bg-page px-4 py-3 text-sm">Required: {inspecting.required}</p>
            <Field label="Findings on site"><textarea name="note" required rows={3} autoFocus className={`${inputClass} h-auto py-3`} /></Field>
          </form>
        </Modal>
      )}

      {demo && (
        <Modal title={`Company remediation · ${demo.id}`} subtitle="Demo only: stands in for the operator uploading proof in the miner portal." onClose={() => setDemo(null)} footer={<><CancelButton onClick={() => setDemo(null)} /><button type="submit" form="demo" className="rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white">Submit evidence</button></>}>
          <form id="demo" className="space-y-4" onSubmit={(e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>; submitRemediation(demo.id, v.text, v.file || undefined); toast("Remediation evidence submitted"); setDemo(null); }}>
            <Field label="What was done"><textarea name="text" required rows={3} className={`${inputClass} h-auto py-3`} placeholder={demo.required} /></Field>
            <Field label="File"><input name="file" className={inputClass} placeholder="Remediation_photos.zip" /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
