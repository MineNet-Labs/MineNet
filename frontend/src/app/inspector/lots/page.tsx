"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { IconBox, IconCube, IconDroplet, IconScale, IconTag } from "@tabler/icons-react";
import { Card, Empty, FilterSelect, MineralThumb, PageHeader, Pagination, StatusBadge, usePaged } from "@/components/ui";
import { KpiTile } from "@/components/ui/RoleCards";
import { TH } from "@/components/widgets";
import { CRUMB, SlaBadge, Variance, lotTone, siteNameOf, useInspector } from "@/components/inspector/common";
import { fmtKg } from "@/lib/data";
import { GRADE_TOLERANCE, MOISTURE_MAX, WEIGHT_WARN, fmtAgo, lotChecksFor, variance } from "@/lib/inspector";
import { useQueryParam } from "@/lib/useQueryParam";

const STATUSES = ["Pending", "Cleared", "On hold", "Rejected"];

export default function LotsQcPage() {
  const { state, sites, lotChecks } = useInspector();
  const [status, setStatus] = useState("Pending");
  const [mineral, setMineral] = useState("");
  const [q, setQ] = useState("");
  const router = useRouter();
  const openReview = (id: string) => router.push(`/inspector/lots/${id}`);

  useQueryParam("id", useCallback((v: string) => router.replace(`/inspector/lots/${v.toUpperCase()}`), [router]));
  useQueryParam("q", useCallback((v: string) => (setStatus(""), setQ(v.toUpperCase())), []));

  const rows = useMemo(
    () => lotChecks.filter((x) => (!status || x.status === status) && (!mineral || x.mineral === mineral) && (!q || x.id.includes(q) || x.lotId.includes(q))).sort((a, b) => b.at - a.at),
    [lotChecks, status, mineral, q],
  );
  const { rows: page, pager } = usePaged(rows, 8);
  const pending = lotChecks.filter((x) => x.status === "Pending");
  const varianceFlags = pending.filter((x) => Math.abs(variance(x.declaredKg, x.scaleKg)) > WEIGHT_WARN).length;
  const tagIssues = pending.filter((x) => x.tagMismatch.length > 0).length;
  const wet = pending.filter((x) => x.moisturePct > MOISTURE_MAX).length;

  return (
    <>
      <PageHeader crumb={CRUMB} title="Mineral Lots, Weighing & Quality Check" subtitle="Verify washed concentrate weights, moisture, grade and bag seals before dispatch to HQ or a marketplace listing. Anything suspicious goes on an Internal_Quality_Hold for the auditor." />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile icon={IconBox} label="Awaiting QC" value={pending.length} hint={`${fmtKg(pending.reduce((n, x) => n + x.scaleKg, 0))} on the scale`} />
        <KpiTile icon={IconScale} label="Weight variance" value={varianceFlags} hint={`Over ±${WEIGHT_WARN * 100}%`} />
        <KpiTile icon={IconTag} label="Seal / tag mismatches" value={tagIssues} hint="ITSCI / RMTS" alert={tagIssues > 0} />
        <KpiTile icon={IconDroplet} label="Moisture above limit" value={wet} hint={`Over ${MOISTURE_MAX}%`} />
      </div>

      <Card className="pt-5">
        <div className="flex flex-col gap-3 px-5 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="flex items-center gap-2.5 font-sans text-lg font-semibold"><IconCube className="size-5 text-accent" /> Lots at your sites</h3>
          <div className="flex flex-wrap gap-3">
            <FilterSelect label="All statuses" options={STATUSES} value={status} onChange={setStatus} />
            <FilterSelect label="All minerals" options={[...new Set(lotChecks.map((x) => x.mineral))]} value={mineral} onChange={setMineral} />
          </div>
        </div>
        <div className="mt-4 overflow-x-auto">
          {rows.length === 0 ? (
            <Empty>{status === "Pending" ? "No lots waiting for QC." : "No lots match these filters."}</Empty>
          ) : (
            <table className="w-full min-w-[960px] text-left text-[15px]">
              <TH cols={["Lot", "Site", "Bags · tags", "Scale weight", "Variance", "Moisture", "Assay vs declared", "Destination", "Status", ""]} />
              <tbody>
                {page.map((x) => {
                  const fails = lotChecksFor(state, x).filter((c) => c.state === "fail").length;
                  const gradeOff = Math.abs(x.assayGrade - x.declaredGrade) > GRADE_TOLERANCE;
                  return (
                    <tr key={x.id} onClick={() => openReview(x.id)} className="cursor-pointer border-t border-gray-100 hover:bg-page/60">
                      <td className="px-3 py-3.5"><span className="flex items-center gap-3"><MineralThumb mineral={x.mineral} /><span><b className="font-medium">{x.lotId}</b><span className="block text-xs text-ink/60">{x.id} · {x.mineral}</span></span></span></td>
                      <td className="px-3 py-3.5">{siteNameOf(sites, x.siteId)}<span className="block text-xs text-ink/60">{fmtAgo(x.at)}</span></td>
                      <td className="px-3 py-3.5">{x.bags} · {x.tags.length}{x.tagMismatch.length > 0 && <span className="block text-xs text-danger">{x.tagMismatch.length} unmatched</span>}</td>
                      <td className="px-3 py-3.5">{fmtKg(x.scaleKg)}<span className="block text-xs text-ink/60">declared {fmtKg(x.declaredKg)}</span></td>
                      <td className="px-3 py-3.5"><Variance v={variance(x.declaredKg, x.scaleKg)} /></td>
                      <td className={`px-3 py-3.5 ${x.moisturePct > MOISTURE_MAX ? "font-medium text-accent" : ""}`}>{x.moisturePct}%</td>
                      <td className={`px-3 py-3.5 ${gradeOff ? "font-medium text-danger" : ""}`}>{x.assayGrade}% / {x.declaredGrade}%</td>
                      <td className="px-3 py-3.5 text-sm">{x.destination}</td>
                      <td className="px-3 py-3.5">{x.status === "Pending" ? (fails ? <StatusBadge tone="danger">{fails} failed</StatusBadge> : <SlaBadge at={x.at} kind="lot" />) : <StatusBadge tone={lotTone[x.status]}>{x.status}</StatusBadge>}</td>
                      <td className="px-3 py-3.5 text-right"><button onClick={(e) => (e.stopPropagation(), openReview(x.id))} className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-white">{x.status === "Pending" ? "Inspect" : "View"}</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <Pagination {...pager} noun="lots" />
      </Card>

    </>
  );
}
