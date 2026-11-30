"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { IconAlertTriangle, IconArrowUpRight, IconPlus, IconSearch } from "@tabler/icons-react";
import { Card, Empty, PageHeader, PrimaryButton, StatCard, toast } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { confirmAction } from "@/components/ui/Confirm";
import { CRUMB, StatusBadge, caseTone, permHint, useCan } from "@/components/warehouse/common";
import { CaseActionModal, RaiseCaseModal } from "@/components/warehouse/forms";
import { useStore } from "@/lib/store";
import { ESCALATE_AFTER_DAYS, attempt, daysSince, escalateCase, type WhCase } from "@/lib/warehouse";

const TABS = ["Open", "Escalated", "Resolved"] as const;

export default function CasesPage() {
  const q = useSearchParams().get("q") ?? "";
  const s = useStore((x) => x);
  const canResolve = useCan("resolve");
  const [tab, setTab] = useState<(typeof TABS)[number]>("Open");
  const [modal, setModal] = useState<null | "new" | { c: WhCase; mode: "investigate" | "resolve" }>(null);
  const rows = s.whCases.filter((c) => (tab === "Open" ? c.status === "Open" || c.status === "Investigating" : c.status === tab) && (!q || c.id === q || c.lotId === q));
  const open = s.whCases.filter((c) => c.status === "Open" || c.status === "Investigating");
  const btn = "rounded-full border border-gray-200 bg-white px-4 py-2 text-sm hover:border-[#1F5B3A] disabled:opacity-50";

  return (
    <>
      <PageHeader crumb={CRUMB} title="Holds & Cases" subtitle={`Weight gaps, broken seals, count variances and damage. Opened automatically, lot frozen until resolved; escalated to the auditor after ${ESCALATE_AFTER_DAYS} days.`}
        actions={<PrimaryButton icon={IconPlus} onClick={() => setModal("new")}>Open a case</PrimaryButton>} />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard icon={IconAlertTriangle} tone="orange" label="Open" value={open.length} deltaDir="none" delta="" note={`${open.filter((c) => c.auto).length} opened by the system`} spark={[2, 1, 2, 2, 1, 1, 1]} />
        <StatCard icon={IconArrowUpRight} tone="gray" label="With the auditor" value={s.whCases.filter((c) => c.status === "Escalated").length} deltaDir="none" delta="" note="escalated" spark={[0, 0, 1, 0, 1, 0, 0]} />
        <StatCard icon={IconSearch} tone="green" label="Resolved" value={s.whCases.filter((c) => c.status === "Resolved").length} deltaDir="none" delta="" note="all time" spark={[1, 2, 2, 3, 3, 4, 4]} />
      </div>
      <Card className="pt-5">
        <div className="border-b border-gray-100 px-5"><Tabs items={TABS.map((t) => ({ key: t, label: t }))} value={tab} onChange={(k) => setTab(k as typeof tab)} /></div>
        <ul className="divide-y divide-gray-100">
          {rows.map((c) => {
            const age = daysSince(c.opened);
            return (
              <li key={c.id} className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2"><b>{c.id}</b> · {c.kind} on <Link href={`/warehouse/stock/${c.lotId}`} className="font-medium text-[#1F5B3A]">{c.lotId}</Link> <StatusBadge tone={caseTone[c.status]}>{c.status}</StatusBadge>{c.auto && <span className="text-xs text-ink/55">opened by the system</span>}</p>
                  <p className="mt-1 text-sm text-ink/75">{c.detail}</p>
                  {c.findings && <p className="mt-1 text-sm"><span className="text-ink/55">Findings: </span>{c.findings}</p>}
                  <p className="mt-1 text-xs text-ink/55">Opened {c.opened}{c.closed ? ` · closed ${c.closed}` : ` · ${age} days`}{(c.status === "Open") && age >= ESCALATE_AFTER_DAYS - 2 ? ` · escalates automatically after ${ESCALATE_AFTER_DAYS} days` : ""}</p>
                </div>
                {(c.status === "Open" || c.status === "Investigating" || c.status === "Escalated") && (
                  <div className="flex flex-wrap gap-2">
                    {c.status !== "Escalated" && <button disabled={!canResolve} title={!canResolve ? permHint("resolve") : undefined} className={btn} onClick={() => setModal({ c, mode: "investigate" })}>Add findings</button>}
                    {c.status !== "Escalated" && <button disabled={!canResolve} className={btn} onClick={async () => { if (await confirmAction({ title: `Escalate ${c.id}?`, message: "The auditor is notified in the compliance portal and takes over.", confirmLabel: "Escalate" })) { const e = attempt(() => escalateCase(c.id)); if (e) toast(e, "error"); else toast("Sent to the auditor", "info"); } }}>Send to compliance</button>}
                    <button disabled={!canResolve} className={`${btn} !border-[#1F5B3A] text-[#1F5B3A]`} onClick={() => setModal({ c, mode: "resolve" })}>Resolve</button>
                  </div>
                )}
              </li>
            );
          })}
          {rows.length === 0 && <li><Empty>No {tab.toLowerCase()} cases.</Empty></li>}
        </ul>
      </Card>
      {modal === "new" && <RaiseCaseModal onClose={() => setModal(null)} />}
      {modal && typeof modal === "object" && <CaseActionModal c={modal.c} mode={modal.mode} onClose={() => setModal(null)} />}
    </>
  );
}
