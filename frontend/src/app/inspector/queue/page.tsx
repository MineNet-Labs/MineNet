"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { IconClipboardCheck, IconSearch } from "@tabler/icons-react";
import { Card, Empty, FilterSelect, PageHeader, Pagination, StatusBadge, usePaged } from "@/components/ui";
import { Tabs } from "@/components/ui/Tabs";
import { TH } from "@/components/widgets";
import { CRUMB, SlaBadge, Variance, siteNameOf, subLabel, subTone, useInspector } from "@/components/inspector/common";
import { fmtKg } from "@/lib/data";
import { fmtAgo, productionChecks, slaLeft, variance, type ProductionSub, type SubStatus } from "@/lib/inspector";
import { useQueryParam } from "@/lib/useQueryParam";

const TABS: { key: SubStatus | "all"; label: string }[] = [
  { key: "Pending", label: "To inspect" },
  { key: "Flagged", label: "With auditor" },
  { key: "Approved", label: "Approved" },
  { key: "Rejected", label: "Returned" },
  { key: "all", label: "All" },
];

/** Shift extraction logs from supervisors, waiting for weight and quality verification. */
export default function ProductionReportsPage() {
  const { state, sites, reports } = useInspector();
  const list = reports as ProductionSub[];
  const [tab, setTab] = useState<string>("Pending");
  const [site, setSite] = useState("");
  const [q, setQ] = useState("");
  const router = useRouter();
  const openReview = (id: string) => router.push(`/inspector/queue/${id}`);

  useQueryParam("id", useCallback((v: string) => router.replace(`/inspector/queue/${v.toUpperCase()}`), [router]));
  useQueryParam("q", useCallback((v: string) => (setTab("all"), setQ(v)), []));

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return list
      .filter((x) => (tab === "all" || x.status === tab) && (!site || siteNameOf(sites, x.siteId) === site))
      .filter((x) => !needle || [x.id, x.reportId, x.by, x.mineral].some((v) => v.toLowerCase().includes(needle)))
      .sort((a, b) => (a.status === "Pending" && b.status === "Pending" ? slaLeft(a.at, "production") - slaLeft(b.at, "production") : b.at - a.at));
  }, [list, tab, site, sites, q]);
  const { rows: page, pager } = usePaged(rows, 8);
  const count = (k: string) => list.filter((x) => x.status === k).length;

  return (
    <>
      <PageHeader
        crumb={CRUMB}
        title="Pending Production Reports"
        subtitle="Approve to make the verified weight official extraction (it counts toward the site's cap and inventory), return it to the site, or flag it to the internal auditor."
      />

      <Card className="pt-5">
        <div className="flex flex-col gap-3 border-b border-gray-200 px-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="overflow-x-auto">
            <Tabs items={TABS.map((t) => ({ key: t.key, label: t.key === "all" ? t.label : `${t.label} (${count(t.key)})` }))} value={tab} onChange={setTab} />
          </div>
          <div className="flex flex-wrap gap-3 pb-3">
            <label className="flex h-10 items-center gap-2 rounded-full border border-gray-200 px-4">
              <IconSearch className="size-4 text-ink/50" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Report, supervisor…" aria-label="Search reports" className="w-36 bg-transparent text-sm outline-none" />
            </label>
            <FilterSelect label="All sites" options={sites.map((s) => s.name)} value={site} onChange={setSite} />
          </div>
        </div>

        <div className="overflow-x-auto">
          {rows.length === 0 ? (
            <Empty>{tab === "Pending" ? "No reports waiting. You are up to date." : "No reports match these filters."}</Empty>
          ) : (
            <table className="w-full min-w-[900px] text-left text-[15px]">
              <TH cols={["Report", "Site · shaft", "Output", "Weighbridge", "Checks", "Filed", "Status", ""]} />
              <tbody>
                {page.map((x) => {
                  const checks = productionChecks(state, x);
                  const fails = checks.filter((c) => c.state === "fail").length;
                  const warns = checks.filter((c) => c.state === "warn").length;
                  return (
                    <tr key={x.id} onClick={() => openReview(x.id)} className="cursor-pointer border-t border-gray-100 hover:bg-page/60">
                      <td className="px-3 py-3.5 font-medium">{x.id}<span className="block text-xs font-normal text-ink/60">{x.reportId}</span></td>
                      <td className="px-3 py-3.5">{siteNameOf(state.sites, x.siteId)}<span className="block text-xs text-ink/60">{x.shaftId ?? "—"} · {x.shift} shift · {x.crew} crew</span></td>
                      <td className="px-3 py-3.5">{fmtKg(x.declaredKg)}<span className="block text-xs text-ink/60">{x.mineral}</span></td>
                      <td className="px-3 py-3.5"><Variance v={variance(x.declaredKg, x.scaleKg)} /><span className="block text-xs text-ink/60">{x.moisturePct}% moisture</span></td>
                      <td className="px-3 py-3.5">{x.status !== "Pending" ? <span className="text-sm text-ink/50">—</span> : fails ? <StatusBadge tone="danger">{fails} failed</StatusBadge> : warns ? <StatusBadge tone="pending">{warns} to review</StatusBadge> : <StatusBadge tone="success">All passed</StatusBadge>}</td>
                      <td className="px-3 py-3.5 text-sm">{fmtAgo(x.at)}<span className="block text-xs text-ink/60">by {x.by}</span></td>
                      <td className="px-3 py-3.5">{x.status === "Pending" ? <SlaBadge at={x.at} kind="production" /> : <StatusBadge tone={subTone[x.status]}>{subLabel(x.status, "production")}</StatusBadge>}</td>
                      <td className="px-3 py-3.5 text-right">
                        <button onClick={(e) => (e.stopPropagation(), openReview(x.id))} className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-white">
                          <IconClipboardCheck className="size-4" /> {x.status === "Pending" ? "Inspect" : "View"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <Pagination {...pager} noun="reports" />
      </Card>

    </>
  );
}
