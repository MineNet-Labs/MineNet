"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { IconCertificate, IconFileCheck, IconUserCheck, IconUserPlus } from "@tabler/icons-react";
import { Card, Empty, FilterSelect, PageHeader, Pagination, StatusBadge, usePaged } from "@/components/ui";
import { KpiTile } from "@/components/ui/RoleCards";
import { Tabs } from "@/components/ui/Tabs";
import { TH } from "@/components/widgets";
import { CRUMB, SlaBadge, siteNameOf, subLabel, subTone, useInspector } from "@/components/inspector/common";
import { REGULATED, fmtAgo, workerChecks, type WorkerSub } from "@/lib/inspector";
import { useQueryParam } from "@/lib/useQueryParam";

/** New workers filed by site HR: National ID, signed contract and the licence their role requires. */
export default function WorkerOnboardingPage() {
  const { state, sites, hires } = useInspector();
  const workers = hires as WorkerSub[];
  const [tab, setTab] = useState("Pending");
  const [site, setSite] = useState("");
  const router = useRouter();
  const openReview = (id: string) => router.push(`/inspector/workers/${id}`);
  useQueryParam("id", useCallback((v: string) => router.replace(`/inspector/workers/${v.toUpperCase()}`), [router]));

  const rows = useMemo(() => workers.filter((x) => (tab === "all" || x.status === tab) && (!site || siteNameOf(sites, x.siteId) === site)).sort((a, b) => a.at - b.at), [workers, tab, site, sites]);
  const { rows: page, pager } = usePaged(rows, 8);
  const pending = workers.filter((x) => x.status === "Pending");
  const awaitingCompany = workers.filter((x) => x.status === "Approved" && state.approvals.find((a) => a.id === x.approvalId)?.status === "Pending").length;

  return (
    <>
      <PageHeader crumb={CRUMB} title="Worker Onboarding & Certifications" subtitle="Verify new workers' National IDs, signed contracts and mandatory licences (blasters, engineers, HSE officers, electricians) before the company makes them Official / Active." />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile icon={IconUserPlus} label="To verify" value={pending.length} hint="New workers" />
        <KpiTile icon={IconCertificate} label="Regulated roles" value={pending.filter((x) => REGULATED.includes(x.role)).length} hint="Need a licence" />
        <KpiTile icon={IconFileCheck} label="Failing checks" value={pending.filter((x) => workerChecks(state, x).some((c) => c.state === "fail")).length} hint="Return to HR" />
        <KpiTile icon={IconUserCheck} label="Awaiting company" value={awaitingCompany} hint="Verified, hire to sign" />
      </div>

      <Card className="pt-5">
        <div className="flex flex-col gap-3 border-b border-gray-200 px-5 sm:flex-row sm:items-end sm:justify-between">
          <Tabs items={[{ key: "Pending", label: `To verify (${pending.length})` }, { key: "Approved", label: "Verified" }, { key: "Rejected", label: "Returned" }, { key: "all", label: "All" }]} value={tab} onChange={setTab} />
          <div className="pb-3"><FilterSelect label="All sites" options={sites.map((s) => s.name)} value={site} onChange={setSite} /></div>
        </div>
        <div className="overflow-x-auto">
          {rows.length === 0 ? (
            <Empty>{tab === "Pending" ? "No new workers to verify." : "Nothing here yet."}</Empty>
          ) : (
            <table className="w-full min-w-[880px] text-left text-[15px]">
              <TH cols={["Worker", "Role", "Site", "Licence", "Checks", "Filed", "Status", ""]} />
              <tbody>
                {page.map((x) => {
                  const fails = workerChecks(state, x).filter((c) => c.state === "fail").length;
                  const approval = state.approvals.find((a) => a.id === x.approvalId);
                  return (
                    <tr key={x.id} onClick={() => openReview(x.id)} className="cursor-pointer border-t border-gray-100 hover:bg-page/60">
                      <td className="px-3 py-3.5"><b className="font-medium">{x.name}</b><span className="block text-xs text-ink/60">{x.id} · {x.nationalId}</span></td>
                      <td className="px-3 py-3.5">{x.role}{REGULATED.includes(x.role) && <span className="block text-xs text-ink/55">Licence required</span>}</td>
                      <td className="px-3 py-3.5">{siteNameOf(state.sites, x.siteId)}</td>
                      <td className="px-3 py-3.5 text-sm">{x.cert ? <>{x.cert.number}<span className="block text-xs text-ink/60">until {x.cert.expires}</span></> : <span className="text-ink/50">—</span>}</td>
                      <td className="px-3 py-3.5">{x.status !== "Pending" ? <span className="text-sm text-ink/50">—</span> : fails ? <StatusBadge tone="danger">{fails} failed</StatusBadge> : <StatusBadge tone="success">All passed</StatusBadge>}</td>
                      <td className="px-3 py-3.5 text-sm">{fmtAgo(x.at)}<span className="block text-xs text-ink/60">by {x.by}</span></td>
                      <td className="px-3 py-3.5">
                        {x.status === "Pending" ? <SlaBadge at={x.at} kind="worker" /> : <StatusBadge tone={subTone[x.status]}>{subLabel(x.status, "worker")}</StatusBadge>}
                        {approval && <span className="mt-1 block text-xs text-ink/60">Company: {approval.status === "Approved" ? "Active" : approval.status}</span>}
                      </td>
                      <td className="px-3 py-3.5 text-right"><button onClick={(e) => (e.stopPropagation(), openReview(x.id))} className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-white">{x.status === "Pending" ? "Verify" : "View"}</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <Pagination {...pager} noun="workers" />
      </Card>

    </>
  );
}
