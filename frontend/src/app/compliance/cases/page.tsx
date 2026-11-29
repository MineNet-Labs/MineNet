"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { IconAlertTriangle, IconCircleCheck, IconFileText, IconFlame, IconPlus, IconStack2 } from "@tabler/icons-react";
import { Card, CardTitle, DateRange, Empty, PageHeader, Pagination, PrimaryButton, StatCard, StatusBadge, usePaged } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { ShareBars, TH } from "@/components/widgets";
import { CRUMB, CoActivityCard, Pri, RefLink, caseTone } from "@/components/compliance/common";
import { NewCaseModal } from "@/components/compliance/forms";
import { useStore } from "@/lib/store";
import type { CoCase } from "@/lib/compliance";
import { Split } from "@/components/Split";

const TABS: Record<string, (c: CoCase) => boolean> = {
  Open: (c) => c.status !== "Closed" && c.status !== "Resolved" && c.status !== "Escalated",
  Escalated: (c) => c.status === "Escalated",
  Closed: (c) => c.status === "Closed" || c.status === "Resolved",
  All: () => true,
};

export default function CasesPage() {
  const q = useSearchParams();
  const cases = useStore((s) => s.cases);
  const [tab, setTab] = useState(q.get("tab") && TABS[q.get("tab")!] ? q.get("tab")! : "Open");
  const [open, setOpen] = useState(false);
  const rows = cases.filter(TABS[tab]);
  const { rows: page, pager } = usePaged(rows, 8);
  const active = cases.filter((c) => c.status !== "Closed" && c.status !== "Resolved");

  return (
    <>
      <PageHeader crumb={CRUMB} title="Compliance Cases" subtitle="Track exceptions from the first flag to the corrective action, and close them with evidence." actions={<><DateRange label="Jun 29, 2025 – Jul 29, 2025" /><PrimaryButton icon={IconPlus} onClick={() => setOpen(true)}>Open Case</PrimaryButton></>} />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={IconFileText} tone="green" label="Open Cases" value={active.length} delta="+2" note="this month" spark={[3, 4, 3, 5, 4, 6, 6]} />
        <StatCard icon={IconAlertTriangle} tone="orange" label="Action Required" value={cases.filter((c) => c.status === "Action Required").length} deltaDir="none" delta="" note="waiting on others" spark={[2, 3, 3, 4, 3, 4, 4]} />
        <StatCard icon={IconFlame} tone="violet" label="Escalated" value={cases.filter((c) => c.status === "Escalated").length} deltaDir="none" delta="" note="needs management" spark={[1, 1, 2, 1, 2, 1, 1]} />
        <StatCard icon={IconCircleCheck} tone="green" label="Closed" value={cases.length - active.length} delta="+12%" note="this month" spark={[3, 4, 5, 5, 6, 6, 7]} />
      </div>

      <Split cols="xl:grid-cols-[1fr_360px]">
        <Card className="pt-5">
          <div className="border-b border-gray-100 px-5"><Tabs value={tab} onChange={setTab} items={Object.keys(TABS).map((k) => ({ key: k, label: k }))} /></div>
          <div className="px-2 pt-4">
            {page.length === 0 ? (
              <Empty>No cases here.</Empty>
            ) : (
              <table className="w-full text-left text-sm">
                <TH cols={["Case", "Record", "Issue", "Stage", "Responsible", "Severity", "Status"]} />
                <tbody>
                  {page.map((c) => (
                    <tr key={c.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-3 font-medium"><Link href={`/compliance/cases/${c.id}`} className="hover:text-[#1F5B3A] hover:underline">{c.id}</Link><span className="block text-xs font-normal text-ink/60">{c.opened}</span></td>
                      <td className="px-3"><RefLink id={c.ref} /></td>
                      <td className="px-3">{c.issue}</td>
                      <td className="px-3">{c.stage}</td>
                      <td className="px-3">{c.responsible}</td>
                      <td className="px-3"><Pri p={c.severity} /></td>
                      <td className="px-3"><StatusBadge tone={caseTone[c.status]}>{c.status}</StatusBadge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <Pagination {...pager} noun="cases" />
        </Card>

        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <CardTitle icon={IconStack2} iconClass="text-accent">Open cases by stage</CardTitle>
            {active.length ? <ShareBars rows={[...new Set(active.map((c) => c.stage))].map((st) => ({ label: st, value: active.filter((c) => c.stage === st).length })).sort((a, b) => b.value - a.value)} /> : <Empty>No open cases.</Empty>}
          </Card>
          <CoActivityCard area="case" title="Recent Decisions" showActor limit={2} />
        </div>
      </Split>

      {open && <NewCaseModal onClose={() => setOpen(false)} />}
    </>
  );
}
