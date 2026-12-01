"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { IconSearch } from "@tabler/icons-react";
import { Card, Empty, FilterSelect, PageHeader, Pagination, StatusBadge, toast, usePaged } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { TH } from "@/components/widgets";
import { CRUMB, StageBadge, useCustoms } from "@/components/customs/common";
import { fmtKg, fmtNum } from "@/lib/data";
import { EXIT_POINTS, customsChecks, resolveHold } from "@/lib/customs";
import { useQueryParam } from "@/lib/useQueryParam";

const TABS = [
  { key: "queue", label: "To review" },
  { key: "held", label: "Held / inspection" },
  { key: "docs", label: "Documents requested" },
  { key: "done", label: "Cleared & exported" },
  { key: "all", label: "All" },
];
const inTab = (tab: string, stage: string) =>
  tab === "all" || (tab === "queue" ? stage === "New" || stage === "Under review" : tab === "held" ? ["Physical inspection", "On hold", "Seized"].includes(stage) : tab === "docs" ? stage === "Documents requested" : stage === "Cleared" || stage === "Exported");

export default function ConsignmentsPage() {
  const { state, rows } = useCustoms();
  const [tab, setTab] = useState("queue");
  const [exit, setExit] = useState("");
  const [q, setQ] = useState("");
  const router = useRouter();
  const open = (id: string) => router.push(`/customs/consignments/${id}`);
  useQueryParam("id", useCallback((v: string) => router.replace(`/customs/consignments/${v.toUpperCase()}`), [router]));
  useQueryParam("q", useCallback((v: string) => (setTab("all"), setQ(v)), []));

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows
      .filter((r) => inTab(tab, r.stage) && (!exit || r.c?.exitPoint === exit))
      .filter((r) => !needle || [r.d.id, r.d.lotId, r.d.buyer, r.d.destination, r.c?.rra.declNo ?? "", r.c?.exit?.transportDoc ?? "", ...(r.c?.tags ?? [])].some((v) => v.toLowerCase().includes(needle)));
  }, [rows, tab, exit, q]);
  const { rows: page, pager } = usePaged(list, 8);
  const count = (t: string) => rows.filter((r) => inTab(t, r.stage)).length;

  return (
    <>
      <PageHeader crumb={CRUMB} title="Export Consignments" subtitle="Review shipments submitted by licensed exporters: commercial invoice, packing list, buyer, destination, certificates and chain of custody. Approve the clearance, hold it for physical inspection, or request documents." />

      <Card className="pt-5">
        <div className="flex flex-col gap-3 border-b border-gray-200 px-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="overflow-x-auto"><Tabs items={TABS.map((t) => ({ key: t.key, label: t.key === "all" ? t.label : `${t.label} (${count(t.key)})` }))} value={tab} onChange={setTab} /></div>
          <div className="flex flex-wrap gap-3 pb-3">
            <label className="flex h-10 items-center gap-2 rounded-full border border-gray-200 px-4">
              <IconSearch className="size-4 text-ink/50" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Declaration, lot, tag, AWB" aria-label="Search consignments" className="w-44 bg-transparent text-sm outline-none" />
            </label>
            <FilterSelect label="All exit points" options={EXIT_POINTS} value={exit} onChange={setExit} />
          </div>
        </div>
        <div className="overflow-x-auto">
          {list.length === 0 ? (
            <Empty>{tab === "queue" ? "No consignments waiting for review." : "Nothing matches."}</Empty>
          ) : (
            <table className="w-full min-w-[980px] text-left text-[15px]">
              <TH cols={["Declaration", "Mineral · weight", "Buyer · destination", "Exit point", "Value", "Auto-check", "Stage", ""]} />
              <tbody>
                {page.map(({ d, c, stage }) => {
                  const checks = customsChecks(state, d, c);
                  const fails = checks.filter((x) => x.state === "fail").length;
                  return (
                    <tr key={d.id} onClick={() => open(d.id)} className="cursor-pointer border-t border-gray-100 hover:bg-page/60">
                      <td className="px-3 py-3.5 font-medium">{d.id}<span className="block text-xs font-normal text-ink/60">{d.lotId} · {c?.rra.declNo ?? "no RRA no."}</span></td>
                      <td className="px-3 py-3.5">{d.mineral}<span className="block text-xs text-ink/60">{fmtKg(d.qtyKg)} net · {c?.bags ?? "?"} bags</span></td>
                      <td className="px-3 py-3.5">{d.buyer}<span className="block text-xs text-ink/60">{d.destination}</span></td>
                      <td className="px-3 py-3.5 text-sm">{c?.exitPoint ?? "—"}</td>
                      <td className="px-3 py-3.5 text-sm">USD {fmtNum(d.valueUsd)}</td>
                      <td className="px-3 py-3.5">{stage === "Cleared" || stage === "Exported" ? <StatusBadge tone="success">Passed</StatusBadge> : fails ? <StatusBadge tone="danger">{fails} blocking</StatusBadge> : <StatusBadge tone="success">Ready</StatusBadge>}</td>
                      <td className="px-3 py-3.5"><StageBadge stage={stage} /></td>
                      <td className="px-3 py-3.5 text-right">
                        {stage === "Physical inspection" ? (
                          <span className="flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                            <button onClick={() => (resolveHold(d.id, false, "Contents did not match the declaration"), toast(`${d.id}: inspection failed`, "info"))} className="rounded-full border border-danger px-3 py-1.5 text-sm font-medium text-danger">Failed</button>
                            <button onClick={() => (resolveHold(d.id, true, "Drums opened; contents, tags and seals match"), toast(`${d.id}: inspection passed`))} className="rounded-full bg-[#1F5B3A] px-3 py-1.5 text-sm font-medium text-white">Passed</button>
                          </span>
                        ) : (
                          <button className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-white">{stage === "New" || stage === "Under review" ? "Review" : "View"}</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <Pagination {...pager} noun="consignments" />
      </Card>

    </>
  );
}
