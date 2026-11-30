"use client";

import { useState } from "react";
import { IconArchive, IconCalendarDue, IconCircleCheck, IconDownload, IconEye, IconFileText, IconFolder, IconHistory, IconLayoutGrid, IconList, IconPlus, IconShare, IconStack2, IconUpload } from "@tabler/icons-react";
import { Card, CardTitle, DateRange, Empty, Initials, PageHeader, Pagination, PrimaryButton, RowMenu, StatCard, StatusBadge, toast, usePaged } from "@/components/ui";
import { withConfirm } from "@/components/ui/Confirm";
import { Select } from "@/components/ui/Select";
import { TH } from "@/components/widgets";
import { CRUMB, docTone } from "@/components/compliance/common";
import { UploadDocModal } from "@/components/compliance/forms";
import { downloadFile } from "@/lib/csv";
import { useStore } from "@/lib/store";
import { DOC_CATEGORIES, daysLeft, setDoc, type CoDoc, type CoDocStatus } from "@/lib/compliance";
import { Split } from "@/components/Split";

const FILTERS: ("All" | CoDocStatus)[] = ["All", "Verified", "Pending Review", "Expired", "Archived"];
const typeTone = { Certificate: "success", Report: "blue", Declaration: "pending", Licence: "info", Record: "neutral" } as const;
const pdf = (d: CoDoc) => downloadFile(`${d.id}-${d.file.replace(/\.\w+$/, "")}.txt`, [d.name.toUpperCase(), "", `Reference: ${d.id}`, `Category: ${d.category}`, `Related record: ${d.related}`, `Uploaded by ${d.uploadedBy} on ${d.date}`, `Status: ${d.status}`, d.expires ? `Expires: ${d.expires}` : "", `Original file: ${d.file}`].join("\n"));

export default function DocumentsPage() {
  const docs = useStore((s) => s.coDocs);
  const [cat, setCat] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [sort, setSort] = useState("Newest First");
  const [grid, setGrid] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const rows = docs
    .filter((d) => (!cat || d.category === cat) && (filter === "All" || d.status === filter))
    .sort((a, b) => (sort === "Name A–Z" ? a.name.localeCompare(b.name) : (Date.parse(b.date) - Date.parse(a.date)) * (sort === "Oldest First" ? -1 : 1)));
  const { rows: page, pager } = usePaged(rows, 6);
  const shown = docs.find((d) => d.id === preview) ?? rows[0];
  const expiring = docs.filter((d) => d.status !== "Archived" && daysLeft(d.expires) >= 0 && daysLeft(d.expires) <= 30).sort((a, b) => daysLeft(a.expires) - daysLeft(b.expires));
  const verified = docs.filter((d) => d.status === "Verified").length;
  const bulk = (status: CoDocStatus) => {
    picked.forEach((id) => { const d = docs.find((x) => x.id === id); if (d) setDoc(d, { status }, `${d.name} ${status === "Verified" ? "verified" : "archived"}`); });
    toast(`${picked.length} document${picked.length > 1 ? "s" : ""} ${status === "Verified" ? "verified" : "archived"}`);
    setPicked([]);
  };

  return (
    <>
      <PageHeader crumb={CRUMB} title="Documents" subtitle="Access and manage all compliance and operational documents across the mineral supply chain." actions={<><DateRange label="Jun 29, 2025 – Jul 29, 2025" /><PrimaryButton icon={IconPlus} onClick={() => setUploading(true)}>Upload Document</PrimaryButton></>} />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={IconFileText} tone="green" label="Total Documents" value={docs.length} deltaDir="none" delta="" note="" spark={[3, 4, 3, 5, 4, 6, 7]} />
        <StatCard icon={IconCalendarDue} tone="orange" label="Expiring Soon" value={expiring.length} deltaDir="none" delta="" note="next 30 days" spark={[2, 3, 3, 4, 3, 5, 5]} />
        <StatCard icon={IconCircleCheck} tone="green" label="Verified Documents" value={verified} deltaDir="none" delta="" note="" spark={[3, 4, 5, 5, 6, 6, 7]} />
        <StatCard icon={IconStack2} tone="gray" label="Compliance Rate" value={`${Math.round((verified / Math.max(1, docs.length)) * 100)}%`} deltaDir="none" delta="" note="verified" spark={[4, 4, 5, 5, 5, 6, 6]} />
      </div>

      <Split cols="xl:grid-cols-[270px_1fr]">
        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <CardTitle icon={IconFolder} iconClass="text-accent">Document Categories</CardTitle>
            <ul className="mt-3 space-y-1 text-sm">
              {[["", "All Documents"], ...DOC_CATEGORIES.map((c) => [c, c])].map(([k, label]) => (
                <li key={label}>
                  <button onClick={() => setCat(k)} className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left ${cat === k ? "bg-primary-soft font-medium" : "hover:bg-page"}`}>
                    <span className="flex items-center gap-2"><IconFileText className="size-4 text-ink/60" />{label}</span>
                    <span>{k ? docs.filter((d) => d.category === k).length : docs.length}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-5">
            <CardTitle icon={IconEye} iconClass="text-[#2563eb]">Document Preview</CardTitle>
            {shown ? (
              <>
                <div className="mt-4 rounded-xl border border-gray-200 bg-gradient-to-b from-white to-page p-4 text-center">
                  <p className="font-heading text-lg font-bold text-[#1F5B3A]">MINENET</p>
                  <p className="mt-2 text-sm font-semibold tracking-wide uppercase">{shown.type}</p>
                  <p className="mt-1 text-sm">{shown.name}</p>
                  <div className="mx-auto mt-3 space-y-1.5">{[90, 75, 85, 60].map((w) => <span key={w} className="mx-auto block h-1.5 rounded bg-gray-200" style={{ width: `${w}%` }} />)}</div>
                  <p className="mt-3 text-xs text-ink/60">{shown.related} · {shown.date}</p>
                  <span className="mt-2 inline-block"><StatusBadge tone={docTone[shown.status]}>{shown.status}</StatusBadge></span>
                </div>
                <button onClick={() => (pdf(shown), toast("Document downloaded"))} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#1F5B3A] py-3 font-medium text-white hover:bg-primary"><IconDownload className="size-5" /> Download PDF</button>
                <button onClick={() => (navigator.clipboard?.writeText(`${location.origin}/compliance/documents?doc=${shown.id}`), toast("Share link copied", "info"))} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-gray-200 py-3 hover:bg-page"><IconShare className="size-5" /> Share Document</button>
              </>
            ) : (
              <p className="mt-4 text-sm text-ink/60">Select a document to preview it.</p>
            )}
          </Card>
        </div>
        <div className="min-w-0 space-y-5">
          <Card className="pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5">
              <div className="flex flex-wrap gap-2">
                {FILTERS.map((f) => (
                  <button key={f} onClick={() => setFilter(f)} className={`rounded-full border px-3 py-1.5 text-sm ${filter === f ? "border-[#1F5B3A] bg-[#1F5B3A] text-white" : "border-gray-200 hover:bg-page"}`}>{f}</button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <div className="w-40"><Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">{["Newest First", "Oldest First", "Name A–Z"].map((o) => <option key={o}>{o}</option>)}</Select></div>
                <button aria-label="List view" onClick={() => setGrid(false)} className={`grid size-9 place-items-center rounded-full ${!grid ? "bg-[#1F5B3A] text-white" : "border border-gray-200"}`}><IconList className="size-4" /></button>
                <button aria-label="Grid view" onClick={() => setGrid(true)} className={`grid size-9 place-items-center rounded-full ${grid ? "bg-[#1F5B3A] text-white" : "border border-gray-200"}`}><IconLayoutGrid className="size-4" /></button>
              </div>
            </div>
            {picked.length > 0 && (
              <div className="mx-5 mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-primary-soft px-4 py-2 text-sm">
                {picked.length} selected
                <button onClick={() => bulk("Verified")} className="font-medium text-[#1F5B3A] hover:underline">Verify</button>
                <button onClick={withConfirm({ title: "Archive documents?", message: `${picked.length} document(s) move to the archive. They stay searchable.`, confirmLabel: "Archive" }, () => bulk("Archived"))} className="font-medium text-ink/70 hover:underline">Archive</button>
                <button onClick={() => setPicked([])} className="ml-auto text-ink/60 hover:underline">Clear</button>
              </div>
            )}
            <div className="px-2 pt-3">
              {page.length === 0 ? (
                <Empty>No documents match.</Empty>
              ) : grid ? (
                <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2">
                  {page.map((d) => (
                    <button key={d.id} onClick={() => setPreview(d.id)} className={`rounded-2xl border p-4 text-left text-sm hover:bg-page ${shown?.id === d.id ? "border-[#1F5B3A]" : "border-gray-100"}`}>
                      <IconFileText className="size-6 text-danger" />
                      <b className="mt-2 block font-medium">{d.name}</b>
                      <span className="text-xs text-ink/60">{d.related} · {d.date}</span>
                      <span className="mt-2 block"><StatusBadge tone={docTone[d.status]}>{d.status}</StatusBadge></span>
                    </button>
                  ))}
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <TH cols={["", "Document Name", "Type", "Related Record", "Uploaded By", "Date", "Status", "Actions"]} />
                  <tbody>
                    {page.map((d) => (
                      <tr key={d.id} className={`border-b border-gray-100 last:border-0 ${shown?.id === d.id ? "bg-primary-soft/40" : ""}`}>
                        <td className="px-3 py-3"><input type="checkbox" aria-label={`Select ${d.name}`} checked={picked.includes(d.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, d.id] : picked.filter((x) => x !== d.id))} className="size-4 accent-[#1F5B3A]" /></td>
                        <td className="px-3"><button onClick={() => setPreview(d.id)} className="flex items-center gap-2 text-left font-medium hover:text-[#1F5B3A]"><IconFileText className="size-5 shrink-0 text-danger" />{d.name}</button></td>
                        <td className="px-3"><StatusBadge tone={typeTone[d.type]} dot={false}>{d.type}</StatusBadge></td>
                        <td className="px-3 text-xs">{d.related}</td>
                        <td className="px-3">{d.uploadedBy}</td>
                        <td className="px-3 text-ink/70">{d.date}</td>
                        <td className="px-3"><StatusBadge tone={docTone[d.status]}>{d.status}</StatusBadge></td>
                        <td className="px-3 text-right">
                          <RowMenu
                            items={[
                              { label: "Preview", icon: IconEye, onClick: () => setPreview(d.id) },
                              { label: "Download PDF", icon: IconDownload, onClick: () => (pdf(d), toast("Document downloaded")) },
                              ...(d.status === "Pending Review" ? [{ label: "Verify", icon: IconCircleCheck, onClick: withConfirm({ title: "Verify document?", message: `${d.name} matches its source and is marked verified.`, confirmLabel: "Verify" }, () => (setDoc(d, { status: "Verified" }, `${d.name} verified`), toast("Document verified"))) }] : []),
                              ...(d.status !== "Archived" ? [{ label: "Archive", icon: IconArchive, onClick: withConfirm({ title: "Archive document?", message: `${d.name} moves to the archive and stays searchable.`, confirmLabel: "Archive" }, () => (setDoc(d, { status: "Archived" }, `${d.name} archived`), toast("Document archived", "info"))) }] : []),
                            ]}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <Pagination {...pager} noun="documents" />
          </Card>
        </div>
      </Split>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Card className="p-5">
          <CardTitle icon={IconHistory} iconClass="text-accent">Recent Uploads</CardTitle>
          <ul className="mt-3 divide-y divide-gray-100 text-sm">
            {[...docs].sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 3).map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <button onClick={() => setPreview(d.id)} className="flex items-center gap-2 text-left hover:text-[#1F5B3A]"><IconUpload className="size-4 text-accent" />{d.name}</button>
                <span className="flex items-center gap-3"><span className="text-ink/60">{d.date}</span><Initials name={d.uploadedBy} className="size-7 text-[10px]" /><StatusBadge tone={docTone[d.status]}>{d.status}</StatusBadge></span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <CardTitle icon={IconCalendarDue} iconClass="text-accent">Expiring Soon</CardTitle>
          <ul className="mt-3 divide-y divide-gray-100 text-sm">
            {expiring.slice(0, 3).map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 py-2.5">
                <button onClick={() => setPreview(d.id)} className="flex items-center gap-2 text-left hover:text-[#1F5B3A]"><IconFileText className="size-4 text-[#2563eb]" />{d.name}</button>
                <StatusBadge tone="pending" dot={false}>Expires in {daysLeft(d.expires)} days</StatusBadge>
              </li>
            ))}
            {expiring.length === 0 && <li className="py-2.5 text-ink/60">Nothing expires in the next 30 days.</li>}
          </ul>
        </Card>
      </div>

      {uploading && <UploadDocModal onClose={() => setUploading(false)} />}
    </>
  );
}
