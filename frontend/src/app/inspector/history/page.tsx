"use client";

import { Fragment, useCallback, useMemo, useState } from "react";
import { IconChevronDown, IconDownload, IconLock, IconSearch } from "@tabler/icons-react";
import { Card, Empty, FilterSelect, PageHeader, Pagination, StatusBadge, toast, usePaged, type BadgeTone } from "@/components/ui";
import { TH } from "@/components/widgets";
import { CRUMB, ChainBadge, siteNameOf, useInspector } from "@/components/inspector/common";
import { downloadCSV } from "@/lib/csv";
import { PASSPORT_CONTRACT } from "@/lib/domain";
import { fmtStamp, type LogAction } from "@/lib/inspector";
import { useQueryParam } from "@/lib/useQueryParam";

const tone: Record<LogAction, BadgeTone> = { Approved: "success", Verified: "success", Cleared: "success", Confirmed: "success", Rejected: "danger", Excluded: "danger", Flagged: "neutral", "Quality hold": "neutral", "Evidence added": "neutral", "Signed off": "success" };

export default function InspectionHistoryPage() {
  const { state, sites, log } = useInspector();
  const [action, setAction] = useState("");
  const [subject, setSubject] = useState("");
  const [site, setSite] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  useQueryParam("q", useCallback((v: string) => setQ(v), []));

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return log.filter(
      (l) =>
        (!action || l.action === action) &&
        (!subject || l.subject === subject) &&
        (!site || siteNameOf(sites, l.siteId) === site) &&
        (!needle || [l.id, l.ref, l.txHash, l.by, l.reason ?? ""].some((v) => v.toLowerCase().includes(needle))),
    );
  }, [log, action, subject, site, sites, q]);
  const { rows: page, pager } = usePaged(rows, 10);

  return (
    <>
      <PageHeader
        crumb={CRUMB}
        title="Inspection History"
        subtitle="Read-only record of every report approved, returned or flagged, every lot cleared or held, and every attendance decision: signed, timestamped and anchored on Base for internal and RMB audits."
        actions={
          <button
            onClick={() => {
              downloadCSV("inspection-history", rows, [
                ["Entry", (l) => l.id],
                ["Time", (l) => fmtStamp(l.at)],
                ["Decision", (l) => l.action],
                ["Subject", (l) => l.subject],
                ["Reference", (l) => l.ref],
                ["Site", (l) => siteNameOf(state.sites, l.siteId)],
                ["Inspector", (l) => l.by],
                ["Reason", (l) => l.reason ?? ""],
                ["Signature", (l) => l.signature],
                ["Transaction", (l) => l.txHash],
                ["Chain status", (l) => l.chain],
              ]);
              toast("Audit log exported");
            }}
            className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-3 text-[15px] font-medium hover:bg-page"
          >
            <IconDownload className="size-5" /> Export for audit
          </button>
        }
      />

      <Card className="pt-5">
        <div className="flex flex-col gap-3 px-5 lg:flex-row lg:items-center lg:justify-between">
          <p className="flex items-center gap-2 text-sm text-ink/70"><IconLock className="size-4 text-[#1F5B3A]" /> Read-only. A correction is a new decision that refers to the old one. Contract: {PASSPORT_CONTRACT}</p>
          <div className="flex flex-wrap gap-3">
            <label className="flex h-10 items-center gap-2 rounded-full border border-gray-200 px-4">
              <IconSearch className="size-4 text-ink/50" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Reference or tx hash" aria-label="Search the audit log" className="w-40 bg-transparent text-sm outline-none" />
            </label>
            <FilterSelect label="All decisions" options={Object.keys(tone)} value={action} onChange={setAction} />
            <FilterSelect label="All types" options={[...new Set(log.map((l) => l.subject))]} value={subject} onChange={setSubject} />
            <FilterSelect label="All sites" options={sites.map((s) => s.name)} value={site} onChange={setSite} />
          </div>
        </div>
        <div className="mt-4 overflow-x-auto">
          {rows.length === 0 ? (
            <Empty>No decisions match these filters.</Empty>
          ) : (
            <table className="w-full min-w-[900px] text-left text-[15px]">
              <TH cols={["Time", "Decision", "Reference", "Site", "Inspector", "Transaction", ""]} />
              <tbody>
                {page.map((l) => (
                  <Fragment key={l.id}>
                    <tr onClick={() => setOpen(open === l.id ? null : l.id)} className="cursor-pointer border-t border-gray-100 hover:bg-page/60">
                      <td className="px-3 py-3.5 text-sm">{fmtStamp(l.at)}<span className="block text-xs text-ink/55">{l.id}</span></td>
                      <td className="px-3 py-3.5"><StatusBadge tone={tone[l.action]}>{l.action}</StatusBadge></td>
                      <td className="px-3 py-3.5">{l.ref}<span className="block text-xs text-ink/60">{l.subject}</span></td>
                      <td className="px-3 py-3.5">{siteNameOf(state.sites, l.siteId)}</td>
                      <td className="px-3 py-3.5">{l.by}</td>
                      <td className="px-3 py-3.5"><ChainBadge state={l.chain} hash={l.txHash} /></td>
                      <td className="px-3 py-3.5 text-right"><IconChevronDown className={`inline size-5 transition-transform ${open === l.id ? "rotate-180" : ""}`} /></td>
                    </tr>
                    {open === l.id && (
                      <tr className="bg-page/60">
                        <td colSpan={7} className="px-5 py-4">
                          <dl className="grid gap-3 text-sm md:grid-cols-[160px_1fr]">
                            <dt className="text-ink/60">Reason / summary</dt><dd>{l.reason ?? "—"}</dd>
                            <dt className="text-ink/60">Inspector signature</dt><dd className="font-mono text-xs break-all">{l.signature}</dd>
                            <dt className="text-ink/60">Transaction hash</dt><dd className="font-mono text-xs break-all">{l.txHash} {l.chain === "pending" && <span className="font-sans text-accent">(waiting for confirmation)</span>}</dd>
                          </dl>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <Pagination {...pager} noun="decisions" />
      </Card>
    </>
  );
}
