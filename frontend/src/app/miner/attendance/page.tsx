"use client";

import { useMemo, useState } from "react";
import { IconCalendarCheck, IconCheck } from "@tabler/icons-react";
import { Card, CardTitle, Empty, Field, PageHeader, StatusBadge, inputClass } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { Go } from "@/components/chain/ChainUI";
import { HrGate } from "@/components/chain/HrShell";
import { useChain } from "@/components/chain/useChain";
import { C } from "@/lib/chain/contracts";
import { dayNumber, todayUtc, workerLabel, type useCompanyHr } from "@/lib/chain/hr";
import { useSubgraph } from "@/lib/subgraph";

/** How far back attendance may be recorded (WorkforceManager.MAX_ATTENDANCE_BACKDATE). */
const BACKDATE_DAYS = 7;

/** Daily attendance on-chain (WorkforceManager.recordAttendance): one signature records everyone present at a site. */
export default function AttendancePage() {
  return (
    <>
      <PageHeader title="Attendance" subtitle={`Mark who worked at a site on a day; one signature records them all. Days up to ${BACKDATE_DAYS} days back can be recorded. Payroll settles from these records.`} />
      <HrGate what="record attendance">{(hr) => <Attendance hr={hr} />}</HrGate>
    </>
  );
}

function Attendance({ hr }: { hr: ReturnType<typeof useCompanyHr> }) {
  const { send, busy } = useChain();
  const [siteId, setSiteId] = useState(hr.sites[0]?.id ?? "");
  const [date, setDate] = useState(todayUtc());
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const day = date ? dayNumber(date).toString() : "0";
  const { data, refetch } = useSubgraph<{ attendanceRecordeds: { workerId: string }[] }>(
    ["attendance", siteId, day],
    `query($site: BigInt!, $day: BigInt!) { attendanceRecordeds(first: 1000, where: { siteId: $site, day: $day }) { workerId } }`,
    { site: siteId || "0", day },
    { enabled: Boolean(siteId), refetchMs: 15_000 },
  );
  const recorded = useMemo(() => new Set((data?.attendanceRecordeds ?? []).map((a) => a.workerId.toLowerCase())), [data]);
  const workers = hr.workers.filter((w) => w.active && w.site?.id === siteId);
  const open = workers.filter((w) => !recorded.has(w.id.toLowerCase()));
  const [min] = useState(() => new Date(Date.now() - BACKDATE_DAYS * 86_400_000).toISOString().slice(0, 10));

  const toggle = (id: string) => setPicked((s) => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  });

  if (!hr.sites.length) return <Empty>Register a mine site first (On-chain operations).</Empty>;
  return (
    <Card className="p-5">
      <CardTitle icon={IconCalendarCheck}>Record attendance</CardTitle>
      <form
        className="mt-4 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const ids = [...picked].filter((id) => !recorded.has(id.toLowerCase()));
          if (!ids.length) return;
          await send(`Record attendance (${ids.length})`, { ...C.workforce, functionName: "recordAttendance", args: [BigInt(siteId), dayNumber(date), ids] })
            .then(() => (setPicked(new Set()), refetch()))
            .catch(() => {});
        }}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Site">
            <Select value={siteId} onChange={(e) => (setSiteId(e.target.value), setPicked(new Set()))}>{hr.sites.map((s) => <option key={s.id} value={s.id}>#{s.id} · {s.district}</option>)}</Select>
          </Field>
          <Field label="Day (UTC)"><input type="date" value={date} min={min} max={todayUtc()} onChange={(e) => (setDate(e.target.value), setPicked(new Set()))} className={inputClass} /></Field>
        </div>
        {workers.length === 0 ? (
          <Empty>No active workers at this site.</Empty>
        ) : (
          <>
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink/60">{recorded.size} recorded · {open.length} not yet</span>
              {open.length > 0 && <button type="button" onClick={() => setPicked(new Set(open.map((w) => w.id)))} className="text-xs font-medium text-[#1F5B3A] underline">Select all not yet recorded</button>}
            </div>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {workers.map((w) => {
                const done = recorded.has(w.id.toLowerCase());
                return (
                  <li key={w.id}>
                    <label className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm ${done ? "border-transparent bg-primary-soft" : "border-gray-200"}`}>
                      <span className="flex items-center gap-2">
                        <input type="checkbox" disabled={done} checked={done || picked.has(w.id)} onChange={() => toggle(w.id)} className="size-4 accent-[#1F5B3A]" />
                        {workerLabel(w.id)}
                      </span>
                      {done && <StatusBadge tone="success"><IconCheck className="mr-1 inline size-3" />Present</StatusBadge>}
                    </label>
                  </li>
                );
              })}
            </ul>
            <Go busy={!!busy} disabled={!picked.size}>Sign & record {picked.size || ""} present</Go>
          </>
        )}
      </form>
    </Card>
  );
}
