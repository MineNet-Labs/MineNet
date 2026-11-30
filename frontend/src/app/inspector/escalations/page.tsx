"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { IconArrowRight, IconFlask, IconMessageCircle, IconPaperclip, IconShieldHalf, IconUserSearch } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, FilterSelect, Modal, PageHeader, StatusBadge, inputClass, toast } from "@/components/ui";
import { CaseCard, KpiTile } from "@/components/ui/RoleCards";
import { Tabs } from "@/components/ui/Tabs";
import { CRUMB, escTone, siteNameOf, useInspector } from "@/components/inspector/common";
import { INTERNAL_AUDITOR, addEvidence, auditorDecides, fmtAgo, fmtStamp, type Escalation } from "@/lib/inspector";
import { useQueryParam } from "@/lib/useQueryParam";

const OPEN = new Set(["With auditor", "Evidence requested"]);

/** Everything the inspector flagged that now sits with the internal auditor. */
export default function EscalationsPage() {
  const { state, escalations } = useInspector();
  const [tab, setTab] = useState("open");
  const [kind, setKind] = useState("");
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState<Escalation | null>(null);
  const [demo, setDemo] = useState<Escalation | null>(null);
  useQueryParam("q", useCallback((v: string) => (setQ(v.toUpperCase()), setTab("all")), []));

  const rows = useMemo(
    () =>
      escalations
        .filter((e) => (tab === "all" || (tab === "open" ? OPEN.has(e.status) : !OPEN.has(e.status))) && (!kind || e.kind === kind) && (!q || e.id.includes(q) || e.ref.includes(q)))
        .sort((a, b) => (a.status === "Evidence requested" ? -1 : b.status === "Evidence requested" ? 1 : b.at - a.at)),
    [escalations, tab, kind, q],
  );
  const open = escalations.filter((e) => OPEN.has(e.status));
  const asked = open.filter((e) => e.status === "Evidence requested").length;
  const closed = escalations.filter((e) => !OPEN.has(e.status));
  const refHref = (e: Escalation) => (e.kind === "Production report" ? `/inspector/queue/${e.ref}` : e.kind === "Attendance" ? `/inspector/attendance?q=${e.ref}` : e.ref.startsWith("QC-") ? `/inspector/lots/${e.ref}` : undefined);

  return (
    <>
      <PageHeader crumb={CRUMB} title="Flagged Items & Auditor Escalations" subtitle={`Reports, lots and attendance you put on internal hold. The internal auditor (${INTERNAL_AUDITOR}) investigates independently; answer their questions here and see when they resolve it.`} />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile icon={IconShieldHalf} label="With the auditor" value={open.length} hint="Open holds" />
        <KpiTile icon={IconMessageCircle} label="Evidence requested" value={asked} hint={asked ? "Your reply needed" : "Nothing asked"} alert={asked > 0} />
        <KpiTile icon={IconUserSearch} label="Released" value={closed.filter((e) => e.status === "Released").length} hint="Back to the queue" />
        <KpiTile icon={IconFlask} label="Upheld" value={closed.filter((e) => e.status === "Upheld").length} hint="Rejected for good" />
      </div>

      <Card className="pt-5">
        <div className="flex flex-col gap-3 border-b border-gray-200 px-5 sm:flex-row sm:items-end sm:justify-between">
          <Tabs items={[{ key: "open", label: `Open (${open.length})` }, { key: "closed", label: "Resolved" }, { key: "all", label: "All" }]} value={tab} onChange={setTab} />
          <div className="pb-3"><FilterSelect label="All types" options={["Production report", "Mineral lot", "Attendance"]} value={kind} onChange={setKind} /></div>
        </div>
        {rows.length === 0 ? (
          <Empty>{tab === "open" ? "Nothing is with the auditor." : "Nothing here yet."}</Empty>
        ) : (
          <div className="space-y-3 p-5">
            {rows.map((e) => {
              const href = refHref(e);
              const isOpen = OPEN.has(e.status);
              return (
                <CaseCard
                  key={e.id}
                  attention={e.status === "Evidence requested" ? "waiting" : undefined}
                  title={e.kind}
                  id={e.id}
                  badge={<StatusBadge tone={escTone[e.status]}>{e.status}</StatusBadge>}
                  meta={`${e.subject} · ${siteNameOf(state.sites, e.siteId)} · raised ${fmtAgo(e.at)} · auditor ${e.auditor}`}
                  footer={
                    (isOpen || href) && (
                      <>
                        {isOpen && (
                          <button onClick={() => setAdding(e)} className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium ${e.status === "Evidence requested" ? "bg-[#1F5B3A] text-white hover:bg-primary" : "border border-gray-200 hover:bg-page"}`}>
                            <IconPaperclip className="size-4" /> Add evidence
                          </button>
                        )}
                        {isOpen && <button onClick={() => setDemo(e)} className="rounded-full border border-dashed border-gray-300 px-4 py-2 text-sm text-ink/70 hover:bg-page">Demo: auditor decides</button>}
                        {href && <Link href={href} className="inline-flex items-center gap-1 rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-page">{e.ref} <IconArrowRight className="size-4" /></Link>}
                      </>
                    )
                  }
                >
                  <ol className="mt-2 space-y-3 border-l-2 border-gray-100 pl-4">
                    {e.thread.map((n, i) => (
                      <li key={i} className="text-sm">
                        <p className="flex flex-wrap items-center gap-2">
                          <b className="font-medium">{n.by}</b>
                          <StatusBadge tone="neutral" dot={false}>{n.role}</StatusBadge>
                          <span className="text-xs text-ink/55">{fmtStamp(n.at)}</span>
                        </p>
                        <p className="mt-1 text-ink/80">{n.text}</p>
                        {n.file && <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-accent"><IconPaperclip className="size-3.5" />{n.file}</p>}
                      </li>
                    ))}
                  </ol>
                </CaseCard>
              );
            })}
          </div>
        )}
      </Card>

      {adding && (
        <Modal
          title={`Evidence for ${adding.id}`}
          subtitle="Sent to the auditor with your signature. The item stays on hold until they decide."
          onClose={() => setAdding(null)}
          footer={<><CancelButton onClick={() => setAdding(null)} /><button type="submit" form="ev-form" className="rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white hover:bg-primary">Send to auditor</button></>}
        >
          <form
            id="ev-form"
            className="space-y-4"
            onSubmit={(ev) => {
              ev.preventDefault();
              const v = Object.fromEntries(new FormData(ev.currentTarget).entries()) as Record<string, string>;
              const r = addEvidence(adding.id, v.text, v.file || undefined);
              if (!r.ok) return toast(r.error ?? "Could not send", "error");
              toast(`Evidence sent for ${adding.id}`);
              setAdding(null);
            }}
          >
            {adding.thread.at(-1)?.role === "Auditor" && <p className="rounded-2xl bg-page px-4 py-3 text-sm text-ink/80">Auditor asked: “{adding.thread.at(-1)!.text}”</p>}
            <Field label="What you are sending"><textarea name="text" required rows={3} autoFocus className={`${inputClass} h-auto py-3`} placeholder="e.g. Gate log for the night crew attached; CCTV still shows the scale empty at 04:10" /></Field>
            <Field label="File name (optional)" hint="Files are hashed; only the hash is anchored."><input name="file" className={inputClass} placeholder="Gate_log_SR-0104.pdf" /></Field>
          </form>
        </Modal>
      )}

      {demo && (
        <Modal title={`Auditor decision on ${demo.id}`} subtitle="Demo only: stands in for the internal auditor's portal." onClose={() => setDemo(null)}>
          <form
            className="space-y-4"
            onSubmit={(ev) => {
              ev.preventDefault();
              const submitter = (ev.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
              const outcome = (submitter?.value ?? "request") as "request" | "uphold" | "release";
              const text = String(new FormData(ev.currentTarget).get("text") ?? "").trim();
              if (!text) return;
              auditorDecides(demo.id, outcome, text);
              toast(outcome === "request" ? "Auditor asked for evidence" : outcome === "uphold" ? "Auditor upheld the hold" : "Auditor released the item back to you", "info");
              setDemo(null);
            }}
          >
            <Field label="Auditor's note"><textarea name="text" required rows={3} className={`${inputClass} h-auto py-3`} placeholder="Findings or question" /></Field>
            <p className="text-xs text-ink/60">Release returns the item to your queue to decide again. Uphold rejects it (a lot is rejected and cannot move).</p>
            <div className="flex flex-wrap justify-end gap-3">
              <button type="submit" value="request" className="rounded-full border border-gray-200 px-5 py-2.5 text-sm font-medium hover:bg-page">Request evidence</button>
              <button type="submit" value="uphold" className="rounded-full bg-danger px-5 py-2.5 text-sm font-medium text-white">Uphold</button>
              <button type="submit" value="release" className="rounded-full bg-[#1F5B3A] px-5 py-2.5 text-sm font-medium text-white">Release</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
