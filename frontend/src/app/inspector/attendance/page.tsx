"use client";

import { useCallback, useMemo, useState } from "react";
import { IconCalendarExclamation, IconCash, IconDoorExit, IconInfoCircle, IconQrcode, type Icon as TablerIcon } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, FilterSelect, Modal, PageHeader, StatusBadge, inputClass, toast } from "@/components/ui";
import { KpiTile } from "@/components/ui/RoleCards";
import { Tabs } from "@/components/ui/Tabs";
import { CRUMB, attTone, siteNameOf, useInspector } from "@/components/inspector/common";
import { decideAttendance, fmtAgo, fmtStamp, hoursUntil, type AttAnomaly, type AttKind } from "@/lib/inspector";
import { useQueryParam } from "@/lib/useQueryParam";

const ICON: Record<AttKind, TablerIcon> = { "Day-off QR scan": IconQrcode, "Unclosed underground shift": IconDoorExit, "Duplicate gate scan": IconQrcode, "Scan at another site": IconQrcode };
type Action = "confirm" | "exclude" | "flag";
const ACTION: Record<Action, { title: string; label: string; hint: string; cls: string }> = {
  confirm: { title: "Confirm as worked", label: "Confirm", hint: "e.g. Exit logged by hand at 15:40, lamp returned; overtime authorised by the site manager", cls: "bg-[#1F5B3A] hover:bg-primary" },
  exclude: { title: "Exclude from pay", label: "Exclude", hint: "e.g. No authorisation for the rest day; day not paid", cls: "bg-danger hover:bg-red-700" },
  flag: { title: "Flag to auditor", label: "Flag", hint: "e.g. Same badge at two gates 1.8 km apart in 3 minutes; possible badge sharing", cls: "bg-ink hover:bg-ink/85" },
};

function dueLabel(a: AttAnomaly) {
  const h = hoursUntil(a.settlesAt);
  return h <= 0 ? "Pay already settled" : h < 24 ? `Payroll settles in ${Math.ceil(h)} h` : `Payroll settles in ${Math.round(h / 24)} days`;
}

/** Gate (QR) and shift exceptions to settle before payroll runs. */
export default function AttendanceAnomaliesPage() {
  const { state, sites, attendance } = useInspector();
  const [tab, setTab] = useState("Open");
  const [kind, setKind] = useState("");
  const [q, setQ] = useState("");
  const [acting, setActing] = useState<{ a: AttAnomaly; action: Action } | null>(null);
  useQueryParam("q", useCallback((v: string) => (setQ(v.toUpperCase()), setTab("all")), []));

  const rows = useMemo(
    () => attendance.filter((a) => (tab === "all" || (tab === "Open" ? a.status === "Open" : a.status !== "Open")) && (!kind || a.kind === kind) && (!q || a.id.includes(q) || a.worker.toUpperCase().includes(q))).sort((a, b) => a.settlesAt - b.settlesAt),
    [attendance, tab, kind, q],
  );
  const open = attendance.filter((a) => a.status === "Open");
  const soon = open.filter((a) => hoursUntil(a.settlesAt) < 24).length;

  return (
    <>
      <PageHeader crumb={CRUMB} title="Shift & Attendance Anomalies" subtitle="Exceptions caught by the QR gate rules (rest days, the 1-in-7 fatigue lock, holidays, unclosed underground shifts). Settle them before payroll pays automatically." />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile icon={IconCalendarExclamation} label="Open" value={open.length} hint="To settle" />
        <KpiTile icon={IconCash} label="Before next pay run" value={soon} hint="Settle within 24 h" alert={soon > 0} />
        <KpiTile icon={IconDoorExit} label="Unclosed shifts" value={open.filter((a) => a.kind === "Unclosed underground shift").length} hint="Safety first" />
        <KpiTile icon={IconQrcode} label="Refused gate scans" value={open.filter((a) => a.gate === "Refused").length} hint="Never recorded on-chain" />
      </div>

      <Card className="flex gap-3 px-5 py-4 text-sm text-ink/75">
        <IconInfoCircle className="mt-0.5 size-5 shrink-0 text-[#1F5B3A]" />
        <p>
          A <b className="font-medium text-ink">refused</b> scan was blocked by the gate (PayrollEngine.checkAttendance), so no attendance exists for it. Confirming it means the site manager authorised overtime for that day.
          A <b className="font-medium text-ink">recorded</b> scan is already in the attendance register. Once the grace period passes, anyone can settle pay, so decide before then.
        </p>
      </Card>

      <Card className="pt-5">
        <div className="flex flex-col gap-3 border-b border-gray-200 px-5 sm:flex-row sm:items-end sm:justify-between">
          <Tabs items={[{ key: "Open", label: `Open (${open.length})` }, { key: "done", label: "Settled" }, { key: "all", label: "All" }]} value={tab} onChange={setTab} />
          <div className="pb-3"><FilterSelect label="All types" options={Object.keys(ICON)} value={kind} onChange={setKind} /></div>
        </div>
        {rows.length === 0 ? (
          <Empty>{tab === "Open" ? "No open attendance exceptions. Payroll can run." : "Nothing here yet."}</Empty>
        ) : (
          <ul className="divide-y divide-gray-100 px-2">
            {rows.map((a) => {
              const Icon = ICON[a.kind];
              const urgent = a.status === "Open" && hoursUntil(a.settlesAt) < 24;
              return (
                <li key={a.id} className="flex flex-col gap-3 px-3 py-4 lg:flex-row lg:items-center">
                  <span className={`grid size-11 shrink-0 place-items-center rounded-full ${a.kind === "Unclosed underground shift" ? "bg-danger-soft text-danger" : "bg-accent-soft text-accent"}`}><Icon className="size-5" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-[15px] font-medium">
                      {a.kind} · {a.worker}
                      <span className="text-sm font-normal text-ink/60">{a.workerId} · {siteNameOf(sites.length ? sites : state.sites, a.siteId)} · {a.id}</span>
                    </p>
                    <p className="mt-0.5 text-sm text-ink/75">{a.detail}</p>
                    <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-ink/55">
                      <span>{fmtStamp(a.at)} ({fmtAgo(a.at)})</span>
                      <span>Gate: {a.gate}</span>
                      <span className={urgent ? "font-medium text-danger" : ""}>{dueLabel(a)}</span>
                    </p>
                    {a.note && <p className="mt-1 text-sm text-ink/65">Note: {a.note}</p>}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {a.status !== "Open" ? (
                      <StatusBadge tone={attTone[a.status]}>{a.status === "Flagged" ? "With auditor" : a.status}</StatusBadge>
                    ) : (
                      (["flag", "exclude", "confirm"] as Action[]).map((k) => (
                        <button key={k} onClick={() => setActing({ a, action: k })} className={k === "confirm" ? "rounded-full bg-[#1F5B3A] px-4 py-2 text-sm font-medium text-white hover:bg-primary" : "rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-page"}>
                          {ACTION[k].label}
                        </button>
                      ))
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {acting && (
        <Modal
          title={`${ACTION[acting.action].title}: ${acting.a.worker}`}
          subtitle={`${acting.a.kind} · ${acting.a.id}. Your note is signed and kept in the audit log.`}
          onClose={() => setActing(null)}
          footer={<><CancelButton onClick={() => setActing(null)} /><button type="submit" form="att-form" className={`rounded-full px-6 py-3 text-[15px] font-medium text-white ${ACTION[acting.action].cls}`}>{ACTION[acting.action].label}</button></>}
        >
          <form
            id="att-form"
            onSubmit={(e) => {
              e.preventDefault();
              const note = String(new FormData(e.currentTarget).get("note") ?? "");
              const r = decideAttendance(acting.a.id, acting.action, note);
              if (!r.ok) return toast(r.error ?? "Could not save", "error");
              toast(acting.action === "confirm" ? "Confirmed as worked" : acting.action === "exclude" ? "Excluded from the next pay run" : "Flagged to the auditor");
              setActing(null);
            }}
          >
            <p className="mb-4 rounded-2xl bg-page px-4 py-3 text-sm">{acting.a.detail}</p>
            <Field label="Note"><textarea name="note" required rows={3} autoFocus className={`${inputClass} h-auto py-3`} placeholder={ACTION[acting.action].hint} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
