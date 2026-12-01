"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { openForm } from "@/components/FormHost";
import { useMemo, useState } from "react";
import { can } from "@/lib/roles";
import {
  IconArrowLeft,
  IconBox,
  IconCalendar,
  IconCertificate,
  IconClipboardList,
  IconDownload,
  IconMapPin,
  IconPick,
  IconPlus,
  IconRuler,
  IconUser,
  IconUsers,
} from "@tabler/icons-react";
import {
  Card,
  CardTitle,
  Empty,
  Initials,
  MineralThumb,
  PrimaryButton,
  SiteThumb,
  StatusBadge,
  statusTone,
  toast,
} from "@/components/ui";
import { RwandaMap } from "@/components/ui/RwandaMap";
import { AddShaftModal, AddWorkerModal, CreateLotModal, NewRecordModal } from "@/components/forms";
import { fmtKg, fmtNum, isValidated } from "@/lib/data";
import { useStore, useMe } from "@/lib/store";
import { rateFor } from "@/lib/people";
import { workerPremium } from "@/lib/cover";

/** Employer contributions on gross pay: RSSB pension 6%, occupational hazards 2%, maternity 0.3% (2025 rates; confirm with RSSB). */
const EMPLOYER_RSSB = 0.06 + 0.02 + 0.003;
const WORKDAYS = 26;
import { downloadCSV } from "@/lib/csv";
import { Split } from "@/components/Split";

type Tab = "workers" | "shafts" | "lots" | "records" | "documents" | "budget";

/** One mining site: its own workers, shafts, lots and extraction records. */
export function SiteDetail() {
  const { id } = useParams<{ id: string }>();
  const sites = useStore((s) => s.sites);
  const allShafts = useStore((s) => s.shafts);
  const allWorkers = useStore((s) => s.workers);
  const allLots = useStore((s) => s.lots);
  const allRecords = useStore((s) => s.records);
  const attendance = useStore((s) => s.attendance);
  const allDocs = useStore((s) => s.docs);
  const q = useSearchParams();
  const [tab, setTab] = useState<Tab>((q.get("tab") as Tab) || "workers");
  const [modal, setModal] = useState<"worker" | "shaft" | "lot" | "record" | null>(null);

  const site = sites.find((s) => s.id === id);
  const shafts = useMemo(() => allShafts.filter((x) => x.siteId === id), [allShafts, id]);
  const workers = useMemo(() => allWorkers.filter((x) => x.siteId === id), [allWorkers, id]);
  const lots = useMemo(() => allLots.filter((x) => x.siteId === id), [allLots, id]);
  const me = useMe();
  const records = useMemo(() => allRecords.filter((x) => x.siteId === id), [allRecords, id]);
  const docs = useMemo(() => allDocs.filter((x) => x.siteId === id), [allDocs, id]);

  if (!site) {
    return (
      <Card className="p-10 text-center">
        <h2>Site not found</h2>
        <p className="mt-2 text-ink/70">This site may have been removed.</p>
        <Link href="/miner/mining-sites" className="mt-4 inline-block text-accent hover:underline">Back to Mining Sites</Link>
      </Card>
    );
  }

  const extracted = records.filter((r) => r.status === "Approved").reduce((t, r) => t + r.quantityKg, 0);
  const activeWorkers = workers.filter((w) => w.status === "Active").length;
  // Sample data is "as of" Aug 29, 2025: flag licences expiring within 60 days.
  const licenceSoon = Date.parse(site.licenceExpiry) - Date.parse("Aug 29, 2025") < 60 * 86_400_000;

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "workers", label: "Workers", count: workers.length },
    { key: "shafts", label: "Mine Shafts", count: shafts.length },
    { key: "lots", label: "Mineral Lots", count: lots.length },
    { key: "records", label: "Extraction Records", count: records.length },
    { key: "documents", label: "Documents", count: docs.length },
    { key: "budget", label: "Salary Budget", count: workers.filter((w) => w.status === "Active").length },
  ];
  // Site salary budget: monthly estimate by role, employer contributions, and wages accrued from verified attendance.
  const budget = (() => {
    const active = workers.filter((w) => w.status === "Active");
    const cats = [...new Set(active.map((w) => w.category))].map((category) => {
      const ws = active.filter((w) => w.category === category);
      const rate = rateFor(category);
      return { category, count: ws.length, rate, monthly: ws.length * rate * WORKDAYS, premium: ws.reduce((n, w) => n + workerPremium(w), 0) };
    });
    const gross = cats.reduce((n, c) => n + c.monthly, 0);
    const ids = new Map(active.map((w) => [w.id, rateFor(w.category)]));
    const accrued = attendance.filter((a) => ids.has(a.workerId)).reduce((n, a) => n + (a.status === "Present" ? 1 : a.status === "Half day" ? 0.5 : 0) * (ids.get(a.workerId) ?? 0), 0);
    const leaveDays = attendance.filter((a) => ids.has(a.workerId) && a.status === "Leave").length;
    return { cats, gross, employer: Math.round(gross * EMPLOYER_RSSB), premium: cats.reduce((n, c) => n + c.premium, 0), accrued, leaveDays };
  })();
  const exportTab = () => {
    const name = `${site?.id}-${tab}`;
    if (tab === "workers") downloadCSV(name, workers, [["Worker ID", (w) => w.id], ["Name", (w) => w.name], ["Category", (w) => w.category], ["Phone", (w) => w.phone], ["Access", (w) => w.access], ["Status", (w) => w.status], ["Joined", (w) => w.joined]]);
    if (tab === "shafts") downloadCSV(name, shafts, [["Shaft ID", (x) => x.id], ["Name", (x) => x.name], ["Mineral", (x) => x.mineral], ["Depth (m)", (x) => x.depthM], ["Status", (x) => x.status], ["Last inspection", (x) => x.lastInspection]]);
    if (tab === "lots") downloadCSV(name, lots, [["Lot ID", (x) => x.id], ["Mineral", (x) => x.mineral], ["Grade", (x) => x.grade], ["Quantity (kg)", (x) => x.quantityKg], ["Status", (x) => x.status], ["Created", (x) => x.created]]);
    if (tab === "records") downloadCSV(name, records, [["Record ID", (x) => x.id], ["Date", (x) => x.date], ["Mineral", (x) => x.mineral], ["Quantity (kg)", (x) => x.quantityKg], ["Shaft", (x) => x.shaftId ?? ""], ["Status", (x) => x.status]]);
    if (tab === "documents") downloadCSV(name, docs, [["Document ID", (x) => x.id], ["Name", (x) => x.name], ["Type", (x) => x.kind], ["Number", (x) => x.number], ["Issued", (x) => x.issued], ["Expires", (x) => x.expires ?? ""]]);
    toast(`${tabs.find((t) => t.key === tab)?.label} list downloaded`);
  };
  const addLabel = { workers: "Add Worker", shafts: "Add Shaft", lots: "Register Lot", records: "New Record", documents: "Upload Document", budget: "" }[tab];
  const addModal = ({ workers: "worker", shafts: "shaft", lots: "lot", records: "record", documents: "document", budget: null } as const)[tab];

  return (
    <>
      <div className="pl-2">
        <Link href="/miner/mining-sites" className="mb-4 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-2.5 text-[15px] font-medium text-ink shadow-sm hover:bg-page">
          <IconArrowLeft className="size-5" /> Mining Sites
        </Link>
        <div className="flex items-start justify-between gap-6">
          <div className="flex items-center gap-5">
            <SiteThumb className="h-20 w-28 rounded-2xl" />
            <div>
              <div className="flex items-center gap-3">
                <h1>{site.name}</h1>
                <StatusBadge tone={site.status === "Active" ? "success" : "pending"}>{site.status}</StatusBadge>
                <StatusBadge tone={!isValidated(site) ? "danger" : site.validation?.status === "Yellow" ? "pending" : "success"}>
                  {site.validation ? `${site.validation.status} validation${isValidated(site) ? ` · until ${site.validation.validUntil}` : site.validation.status === "Red" ? "" : " · lapsed"}` : "Not validated"}
                </StatusBadge>
              </div>
              <p className="mt-1 flex items-center gap-2 text-[17px] text-ink/80">
                <IconMapPin className="size-5" /> {site.district} District · {site.minerals.join(", ")}
              </p>
            </div>
          </div>
          {/* Exports whatever the selected tab shows. */}
          <PrimaryButton icon={IconDownload} onClick={exportTab}>
            Export {tabs.find((t) => t.key === tab)?.label}
          </PrimaryButton>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5 xl:grid-cols-5">
        {[
          { icon: IconRuler, label: "Total area", value: `${site.areaHa} ha` },
          { icon: IconUsers, label: "Workers", value: `${activeWorkers} active`, sub: `${workers.length} total` },
          { icon: IconPick, label: "Mine shafts", value: shafts.length, sub: `${shafts.filter((s) => s.status === "Operational").length} operational` },
          { icon: IconBox, label: "Mineral lots", value: lots.length, sub: `${lots.filter((l) => l.status === "Verified").length} verified` },
          { icon: IconClipboardList, label: "Extracted (approved)", value: fmtKg(extracted), sub: `${records.length} records` },
        ].map((k) => (
          <Card key={k.label} className="flex items-center gap-3 p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-soft">
              <k.icon className="size-5 text-[#1F5B3A]" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm text-ink/70">{k.label}</p>
              <p className="font-heading text-xl font-bold">{k.value}</p>
              {k.sub && <p className="text-xs text-ink/60">{k.sub}</p>}
            </div>
          </Card>
        ))}
      </div>

      <Split cols="xl:grid-cols-[1fr_380px]">
        <Card className="pt-5">
          <div className="flex items-center justify-between border-b border-gray-100 px-5">
            <div className="flex gap-7">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={`-mb-px border-b-2 pb-3 text-[15px] whitespace-nowrap ${
                    tab === t.key ? "border-accent font-medium text-accent" : "border-transparent text-ink/80 hover:text-ink"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            {/* Lots are registered by the site team only (ITSCI / RMTS), never from HQ. */}
            {addModal && (addModal !== "lot" || can.registerLot(me.role)) && (
              <button onClick={() => (addModal === "document" ? openForm("document", undefined, site.id) : setModal(addModal))} className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-4 py-2 text-sm hover:bg-page">
                <IconPlus className="size-4" /> {addLabel}
              </button>
            )}
          </div>

          <div className="overflow-x-auto px-2 pb-3">
            {tab === "workers" &&
              (workers.length === 0 ? (
                <Empty>No workers assigned to this site yet.</Empty>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-head">
                    <tr>{["Worker", "Worker ID", "Category", "Phone", "Account access", "Status", "Joined"].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {workers.map((w) => (
                      <tr key={w.id} className="border-b border-gray-100">
                        <td className="px-3 py-3"><span className="flex items-center gap-3 font-medium"><Initials name={w.name} className="size-8" />{w.name}</span></td>
                        <td className="px-3">{w.id}</td>
                        <td className="px-3">{w.category}</td>
                        <td className="px-3 text-ink/70">{w.phone}</td>
                        <td className="px-3"><StatusBadge tone={w.access === "Setup pending" ? "pending" : "success"}>{w.access}</StatusBadge></td>
                        <td className="px-3"><StatusBadge tone={w.status === "Active" ? "success" : "neutral"}>{w.status}</StatusBadge></td>
                        <td className="px-3 text-ink/70">{w.joined}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ))}

            {tab === "shafts" &&
              (shafts.length === 0 ? (
                <Empty>No shafts registered at this site.</Empty>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-head">
                    <tr>{["Shaft", "Mineral", "Depth", "Status", "Last inspection"].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {shafts.map((s) => (
                      <tr key={s.id} className="border-b border-gray-100">
                        <td className="px-3 py-3 font-medium">{s.name}</td>
                        <td className="px-3">{s.mineral}</td>
                        <td className="px-3">{s.depthM} m</td>
                        <td className="px-3"><StatusBadge tone={statusTone(s.status === "Maintenance" ? "pending" : s.status)}>{s.status}</StatusBadge></td>
                        <td className="px-3 text-ink/70">{s.lastInspection}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ))}

            {tab === "lots" &&
              (lots.length === 0 ? (
                <Empty>No mineral lots from this site yet.</Empty>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-head">
                    <tr>{["Lot ID", "Mineral", "Quantity", "Grade", "Status", "Created"].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {lots.map((l) => (
                      <tr key={l.id} className="border-b border-gray-100">
                        <td className="px-3 py-3"><span className="flex items-center gap-3 font-medium"><MineralThumb mineral={l.mineral} />{l.id}</span></td>
                        <td className="px-3">{l.mineral}</td>
                        <td className="px-3">{fmtKg(l.quantityKg)}</td>
                        <td className="px-3">{l.grade}%</td>
                        <td className="px-3"><StatusBadge tone={statusTone(l.status)}>{l.status}</StatusBadge></td>
                        <td className="px-3 text-ink/70">{l.created}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ))}

            {tab === "documents" &&
              (docs.length === 0 ? (
                <Empty>No documents for this site yet. Upload its licence, environmental assessment and permits here.</Empty>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-head">
                    <tr>{["Document", "Type", "Reference", "Issued", "Expires"].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {docs.map((d) => (
                      <tr key={d.id} className="border-b border-gray-100">
                        <td className="px-3 py-3"><b className="font-medium">{d.name}</b><span className="block text-xs text-ink/60">{d.fileName}</span></td>
                        <td className="px-3">{d.kind}</td>
                        <td className="px-3">{d.number}</td>
                        <td className="px-3 text-ink/70">{d.issued}</td>
                        <td className="px-3 text-ink/70">{d.expires ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ))}

            {tab === "budget" &&
              (budget.cats.length === 0 ? (
                <Empty>No active workers at this site.</Empty>
              ) : (
                <div className="space-y-4 px-3 py-3">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-head">
                      <tr>{["Role", "Workers", "Daily rate", `Monthly estimate (${WORKDAYS} days)`, "Insurance premium"].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr>
                    </thead>
                    <tbody>
                      {budget.cats.map((c) => (
                        <tr key={c.category} className="border-b border-gray-100">
                          <td className="px-3 py-3 font-medium">{c.category}</td>
                          <td className="px-3 tabular-nums">{c.count}</td>
                          <td className="px-3 tabular-nums">RWF {fmtNum(c.rate)}</td>
                          <td className="px-3 tabular-nums">RWF {fmtNum(c.monthly)}</td>
                          <td className="px-3 tabular-nums">RWF {fmtNum(c.premium)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      ["Gross payroll / month", `RWF ${fmtNum(budget.gross)}`],
                      ["Employer RSSB (8.3%)", `RWF ${fmtNum(budget.employer)}`],
                      ["Worker insurance / month", `RWF ${fmtNum(budget.premium)}`],
                      ["Accrued to date", `RWF ${fmtNum(budget.accrued)}`],
                    ].map(([k, v]) => (
                      <div key={k} className="rounded-2xl bg-page px-4 py-3">
                        <dt className="text-xs text-ink/60">{k}</dt>
                        <dd className="mt-0.5 font-heading text-lg font-bold tabular-nums">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="text-xs text-ink/55">
                    Total monthly cost RWF {fmtNum(budget.gross + budget.employer + budget.premium)}. Accrued wages come from verified QR attendance: half days count half, and {budget.leaveDays} excused-leave day{budget.leaveDays === 1 ? "" : "s"} are unpaid and left out. Employer RSSB: pension 6%, occupational hazards 2%, maternity 0.3% (2025 rates; confirm with RSSB).
                  </p>
                </div>
              ))}

            {tab === "records" &&
              (records.length === 0 ? (
                <Empty>No extraction records for this site yet.</Empty>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-head">
                    <tr>{["Record ID", "Shaft", "Mineral", "Quantity", "Date", "Status"].map((h) => <th key={h} className="px-3 py-3 text-[13px] font-medium">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {records.map((r) => (
                      <tr key={r.id} className="border-b border-gray-100">
                        <td className="px-3 py-3 font-medium">{r.id}</td>
                        <td className="px-3">{r.shaftId ? `Shaft ${r.shaftId}` : "—"}</td>
                        <td className="px-3">{r.mineral}</td>
                        <td className="px-3">{fmtNum(r.quantityKg)} kg</td>
                        <td className="px-3 text-ink/70">{r.date}</td>
                        <td className="px-3"><StatusBadge tone={statusTone(r.status)}>{r.status}</StatusBadge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ))}
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <CardTitle icon={IconMapPin}>Location</CardTitle>
            <RwandaMap
              className="mt-4"
              height={260}
              valueLabel="Lots"
              sites={[{ name: site.name, district: site.district, lat: site.lat, lng: site.lng, status: site.status === "Active" ? "active" : "inactive", value: lots.length }]}
            />
            <p className="mt-2 text-xs text-ink/60">{site.lat.toFixed(4)}, {site.lng.toFixed(4)}</p>
          </Card>

          <Card className="p-5">
            <CardTitle icon={IconCertificate}>Licence & Management</CardTitle>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-ink/60">Mining licence</dt><dd className="font-medium">{site.licence}</dd></div>
              <div className="flex justify-between">
                <dt className="text-ink/60">Expires</dt>
                <dd className={`flex items-center gap-1.5 font-medium ${licenceSoon ? "text-accent" : ""}`}><IconCalendar className="size-4" /> {site.licenceExpiry}</dd>
              </div>
              <div className="flex justify-between"><dt className="text-ink/60">Site manager</dt><dd className="flex items-center gap-1.5 font-medium"><IconUser className="size-4" /> {site.manager}</dd></div>
              <div className="flex justify-between"><dt className="text-ink/60">Last activity</dt><dd className="font-medium">{site.lastActivity}</dd></div>
            </dl>
            {licenceSoon && (
              <p className="mt-4 rounded-xl bg-accent-soft px-3 py-2 text-xs text-accent">Licence expires soon — upload the renewed licence in this site&apos;s Documents tab.</p>
            )}
            <button onClick={() => setTab("documents")} className="mt-4 block w-full text-center text-sm font-medium text-accent hover:underline">Site documents →</button>
          </Card>
          <Card className="p-5">
            <CardTitle icon={IconClipboardList}>Latest extraction</CardTitle>
            <ul className="mt-3 divide-y divide-gray-100 text-sm">
              {[...records].sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 4).map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span><b className="font-medium">{r.mineral}</b><span className="block text-xs text-ink/60">{r.id} · {r.date}</span></span>
                  <span className="font-medium">{fmtKg(r.quantityKg)}</span>
                </li>
              ))}
              {records.length === 0 && <li className="py-2.5 text-ink/60">No extraction recorded yet.</li>}
            </ul>
            <button onClick={() => setTab("records")} className="mt-3 block w-full text-center text-sm font-medium text-accent hover:underline">All records →</button>
          </Card>
        </div>
      </Split>

      {modal === "worker" && <AddWorkerModal siteId={site.id} onClose={() => setModal(null)} />}
      {modal === "shaft" && <AddShaftModal siteId={site.id} onClose={() => setModal(null)} />}
      {modal === "lot" && <CreateLotModal siteId={site.id} onClose={() => setModal(null)} />}
      {modal === "record" && <NewRecordModal siteId={site.id} onClose={() => setModal(null)} />}
    </>
  );
}
