"use client";

import Link from "next/link";
import { useState } from "react";
import { IconClock, IconExternalLink, IconPencil, IconPlus, IconSpeakerphone, IconTrash, IconUsers, IconUsersPlus, IconWorld } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, Modal, PageHeader, PrimaryButton, StatusBadge, SubmitButton, inputClass, toast, type BadgeTone } from "@/components/ui";
import { confirmAction } from "@/components/ui/Confirm";
import { KpiRow, KpiTile } from "@/components/ui/RoleCards";
import { Tabs } from "@/components/ui/Tabs";
import { JobModal, PositionModal } from "@/components/ProposalForms";
import { fmtNum } from "@/lib/data";
import type { JobAdvert, JobStatus, Position } from "@/lib/hqData";
import { closeJob, decidePosition, deleteJobDraft } from "@/lib/proposals";
import { siteName, useMe, useStore } from "@/lib/store";

const tone: Record<JobStatus, BadgeTone> = { Draft: "neutral", Published: "success", Closed: "neutral" };

/**
 * Vacancies at the mine sites. HQ / HR drafts an advert, then publishes it to
 * MineNet's public jobs page so workers near the site learn about it.
 */
export default function JobAdvertsPage() {
  const state = useStore((s) => s);
  const jobs = state.jobAdverts;
  const [tab, setTab] = useState<"all" | JobStatus>("all");
  const [editing, setEditing] = useState<JobAdvert | true | null>(null);
  const [filing, setFiling] = useState(false);
  const [deciding, setDeciding] = useState<Position | null>(null);
  const me = useMe();
  // SiteOperations: site HR requests positions and opens adverts; the company (HQ) decides the requests.
  const isHr = me.role === "HR";
  const isHq = me.role === "Owner";
  const positions = state.positions;
  const pendingPositions = positions.filter((p) => p.status === "Pending");
  const [now] = useState(() => Date.now());
  const live = jobs.filter((j) => j.status === "Published");
  const rows = tab === "all" ? jobs : jobs.filter((j) => j.status === tab);
  const closingSoon = live.filter((j) => Date.parse(j.closes) - now < 3 * 86_400_000).length;

  return (
    <>
      <PageHeader
        title="Job Adverts"
        subtitle="Site HR asks HQ for people; once HQ approves a staffing request, HR advertises it on MineNet's public jobs page so workers nearby can apply."
        actions={
          <>
            <Link href="/jobs" target="_blank" className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium hover:border-gray-300">
              <IconWorld className="size-4" /> View public jobs page
            </Link>
            {isHr && (
              <button onClick={() => setFiling(true)} className="inline-flex items-center gap-2 rounded-full border border-[#1F5B3A]/40 bg-white px-4 py-2.5 text-sm font-semibold text-[#1F5B3A] hover:bg-primary-soft">
                <IconUsersPlus className="size-4" /> File staffing request
              </button>
            )}
            {isHr && <PrimaryButton icon={IconPlus} onClick={() => setEditing(true)}>New job advert</PrimaryButton>}
          </>
        }
      />

      <KpiRow>
        <KpiTile icon={IconSpeakerphone} label="Published" value={live.length} hint="On the public jobs page" />
        <KpiTile icon={IconUsers} label="Openings advertised" value={live.reduce((n, j) => n + j.openings, 0)} hint={`across ${new Set(live.map((j) => j.siteId)).size} sites`} />
        <KpiTile icon={IconPencil} label="Drafts" value={jobs.filter((j) => j.status === "Draft").length} hint="Not visible to workers yet" />
        <KpiTile icon={IconClock} label="Closing within 3 days" value={closingSoon} hint="Extend or close them" alert={closingSoon > 0} />
      </KpiRow>

      <Card>
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <p className="flex items-center gap-2 font-semibold">
            <IconUsersPlus className="size-5 text-[#1F5B3A]" /> Staffing requests
            {pendingPositions.length > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-[#1F5B3A] px-1.5 text-xs text-white">{pendingPositions.length}</span>}
          </p>
          <span className="text-xs text-ink/50">{isHq ? "Approve before HR can advertise" : "HQ approves; then you can advertise"}</span>
        </div>
        {positions.length === 0 ? (
          <Empty>No staffing requests yet.</Empty>
        ) : (
          <ul className="divide-y divide-gray-100">
            {positions.map((p) => {
              const advertised = jobs.filter((j) => j.positionId === p.id && j.status !== "Closed").reduce((n, j) => n + j.openings, 0);
              return (
                <li key={p.id} className="flex flex-col gap-2 px-5 py-3.5 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0 text-sm">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {p.needed} × {p.category} · {siteName(state, p.siteId)}
                      <StatusBadge tone={p.status === "Approved" ? "success" : p.status === "Rejected" ? "danger" : "pending"}>{p.status === "Approved" ? `Approved for ${p.approvedHeadcount}` : p.status}</StatusBadge>
                    </p>
                    <p className="text-ink/60">{p.reason}</p>
                    <p className="text-xs text-ink/45">
                      {p.id} · {p.available} already on site · RWF {fmtNum(p.dailyRateRwf)} / day · filed by {p.requestedBy}, {p.requested}
                      {p.decided ? ` · decided by ${p.decidedBy}, ${p.decided}` : ""}
                      {p.status === "Approved" ? ` · ${advertised}/${p.approvedHeadcount} advertised` : ""}
                    </p>
                  </div>
                  {p.status === "Pending" && isHq && (
                    <span className="flex shrink-0 gap-2">
                      <button onClick={() => setDeciding(p)} className="rounded-full bg-[#1F5B3A] px-4 py-2 text-sm font-medium text-white hover:bg-primary">Approve</button>
                      <button
                        onClick={async () => {
                          if (await confirmAction({ title: `Reject ${p.id}?`, message: `${p.needed} × ${p.category} at ${siteName(state, p.siteId)} won't be advertised.`, confirmLabel: "Reject", tone: "danger" })) {
                            const res = decidePosition(p.id, false, 0, me.name);
                            toast(res.ok ? `${p.id} rejected` : (res.error ?? "Could not decide"), res.ok ? "info" : "error");
                          }
                        }}
                        className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-page"
                      >
                        Reject
                      </button>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card className="pt-5">
        <div className="border-b border-gray-200 px-5">
          <Tabs
            items={[
              { key: "all", label: "All", count: jobs.length },
              { key: "Published", label: "Published", count: live.length },
              { key: "Draft", label: "Drafts", count: jobs.filter((j) => j.status === "Draft").length },
              { key: "Closed", label: "Closed", count: jobs.filter((j) => j.status === "Closed").length },
            ]}
            value={tab}
            onChange={(k) => setTab(k as typeof tab)}
          />
        </div>
        {rows.length === 0 ? (
          <Empty>No adverts here yet.</Empty>
        ) : (
          <ul className="divide-y divide-gray-100">
            {rows.map((j) => (
              <li key={j.id} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-start md:justify-between">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {j.title} <StatusBadge tone={tone[j.status]}>{j.status}</StatusBadge>
                  </p>
                  <p className="mt-0.5 text-sm text-ink/60">
                    {siteName(state, j.siteId)} · {j.category} · {j.openings} opening{j.openings === 1 ? "" : "s"} · RWF {fmtNum(j.dailyRateRwf)} / day{j.shift ? ` · ${j.shift}` : ""}
                  </p>
                  <p className="mt-1 text-xs text-ink/50">
                    {j.id}{j.positionId ? ` · for ${j.positionId}` : ""} · {j.status === "Published" ? `published ${j.publishedOn} · closes ${j.closes}` : j.status === "Draft" ? "draft, only your team sees it" : `closed (was open until ${j.closes})`}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {j.status === "Draft" && isHr && (
                    <>
                      <button onClick={() => setEditing(j)} className="inline-flex items-center gap-1.5 rounded-full bg-[#1F5B3A] px-4 py-2 text-sm font-medium text-white hover:bg-primary">
                        <IconPencil className="size-4" /> Edit & publish
                      </button>
                      <button
                        onClick={async () => {
                          if (await confirmAction({ title: `Delete draft ${j.id}?`, message: `"${j.title}" was never published. It will be removed.`, confirmLabel: "Delete draft", tone: "danger" })) {
                            deleteJobDraft(j.id);
                            toast(`Draft ${j.id} deleted`);
                          }
                        }}
                        aria-label={`Delete draft ${j.id}`}
                        className="grid size-9 place-items-center rounded-full border border-gray-200 text-ink/60 hover:text-danger"
                      >
                        <IconTrash className="size-4" />
                      </button>
                    </>
                  )}
                  {j.status === "Published" && (
                    <>
                      <Link href={`/jobs#${j.id}`} target="_blank" className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-page">
                        <IconExternalLink className="size-4" /> View
                      </Link>
                      <button
                        onClick={async () => {
                          if (await confirmAction({ title: `Close "${j.title}"?`, message: "It disappears from the public jobs page. Workers can no longer apply.", confirmLabel: "Close advert" })) {
                            closeJob(j.id);
                            toast(`${j.title} closed`);
                          }
                        }}
                        className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-page"
                      >
                        Close advert
                      </button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {editing && <JobModal draft={editing === true ? undefined : editing} onClose={() => setEditing(null)} />}
      {filing && <PositionModal onClose={() => setFiling(false)} />}
      {deciding && (
        <Modal
          title={`Approve ${deciding.id}`}
          subtitle={`${deciding.needed} × ${deciding.category} at ${siteName(state, deciding.siteId)} at RWF ${fmtNum(deciding.dailyRateRwf)} / day. You can approve fewer people; approved places enter the site's planned payroll.`}
          width={520}
          onClose={() => setDeciding(null)}
          footer={<><CancelButton onClick={() => setDeciding(null)} /><SubmitButton form="decide-form">Approve</SubmitButton></>}
        >
          <form
            id="decide-form"
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const v = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
              const res = decidePosition(deciding.id, true, Number(v.headcount), me.name, v.note);
              if (!res.ok) return toast(res.error ?? "Could not approve", "error");
              toast(`${deciding.id} approved for ${v.headcount}: HR can advertise it`);
              setDeciding(null);
            }}
          >
            <Field label={`People to approve (1–${deciding.needed})`}><input name="headcount" type="number" min={1} max={deciding.needed} required defaultValue={deciding.needed} className={inputClass} /></Field>
            <Field label="Note (optional)"><textarea name="note" rows={2} className={`${inputClass} h-auto py-3`} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
