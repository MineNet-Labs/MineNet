"use client";

import { useMemo, useState } from "react";
import { IconBarcode, IconCircleCheck, IconCircleX, IconLock, IconScale, IconScan } from "@tabler/icons-react";
import { Card, CardTitle, Empty, Field, PageHeader, StatusBadge, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { CRUMB, StageBadge, siteNameOf, useCustoms } from "@/components/customs/common";
import { fmtKg, fmtNum } from "@/lib/data";
import { WEIGHT_MAX, WEIGHT_OK, recordScan } from "@/lib/customs";
import { regStatus } from "@/lib/regulator";

/** Scan export tags at the dry port or border and weigh the cargo against the declaration. */
export default function TagScanPage() {
  const { state, rows } = useCustoms();
  const open = rows.filter((r) => r.c && !["Cleared", "Exported"].includes(r.stage));
  const [declId, setDeclId] = useState(open[0]?.d.id ?? "");
  const row = rows.find((r) => r.d.id === declId);
  const c = row?.c;
  const first = open[0]?.c?.tagScan;
  const [scanned, setScanned] = useState<string[]>(first?.scanned ?? []);
  const [input, setInput] = useState("");
  const [gross, setGross] = useState(first ? String(first.grossKg) : "");
  const [net, setNet] = useState(first ? String(first.netKg) : "");

  const pick = (id: string) => {
    setDeclId(id);
    const r = rows.find((x) => x.d.id === id);
    setScanned(r?.c?.tagScan?.scanned ?? []);
    setGross(r?.c?.tagScan ? String(r.c.tagScan.grossKg) : "");
    setNet(r?.c?.tagScan ? String(r.c.tagScan.netKg) : "");
  };
  const add = (raw: string) => {
    const t = raw.trim().toUpperCase();
    if (!t) return;
    if (scanned.includes(t)) return toast(`${t} already scanned`, "info");
    setScanned((x) => [...x, t]);
    if (c && !c.tags.includes(t)) toast(`${t} is not on this declaration`, "error");
  };

  // Every tag must trace to a licensed, active site with no flags on the lot.
  const trace = useMemo(() => {
    if (!row || !c) return null;
    const site = state.sites.find((s) => s.id === c.siteId);
    return {
      site,
      active: !!site && regStatus(state, c.siteId) === "Active",
      frozen: state.quarantines.some((q) => q.lotId === row.d.lotId && q.status === "Frozen"),
      qhold: state.lotChecks.some((q) => q.lotId === row.d.lotId && q.status === "On hold"),
    };
  }, [row, c, state]);

  const netKg = Number(net);
  const v = row && netKg ? (netKg - row.d.qtyKg) / row.d.qtyKg : 0;
  const unknown = c ? scanned.filter((t) => !c.tags.includes(t)) : [];
  const missing = c ? c.tags.filter((t) => !scanned.includes(t)) : [];

  return (
    <>
      <PageHeader crumb={CRUMB} title="Mineral Tag & Seal Verification" subtitle="Scan the ITSCI / RMTS tags on every export bag or drum and cross-check them against the on-chain chain of custody, then weigh the cargo." />

      {open.length === 0 ? (
        <Card><Empty>No open consignments to scan.</Empty></Card>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-5">
            <Card className="p-5">
              <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                <Field label="Consignment">
                  <Select value={declId} onChange={(e) => pick(e.target.value)}>
                    {open.map((r) => <option key={r.d.id} value={r.d.id}>{r.d.id} · {r.d.mineral} · {fmtKg(r.d.qtyKg)} · {r.c!.bags} bags</option>)}
                  </Select>
                </Field>
                {row && <StageBadge stage={row.stage} />}
              </div>
              <form className="mt-4 flex gap-2" onSubmit={(e) => (e.preventDefault(), add(input), setInput(""))}>
                <label className="flex h-11 flex-1 items-center gap-2 rounded-xl border border-gray-200 px-4 focus-within:border-[#1F5B3A]">
                  <IconBarcode className="size-5 text-ink/50" />
                  <input autoFocus value={input} onChange={(e) => setInput(e.target.value)} placeholder="Scan or type a tag (handheld scanners type and press Enter)" aria-label="Tag serial" className="min-w-0 flex-1 bg-transparent font-mono text-sm outline-none" />
                </label>
                <button type="submit" className="rounded-full bg-[#1F5B3A] px-5 text-sm font-medium text-white hover:bg-primary">Add</button>
                {c && <button type="button" onClick={() => (setScanned(c.tags), toast(`Demo: ${c.tags.length} tags read by the handheld`, "info"))} className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-4 text-sm font-medium hover:bg-page"><IconScan className="size-4" /> Scan all (demo)</button>}
              </form>
            </Card>

            {c && (
              <Card className="p-5">
                <CardTitle icon={IconBarcode} iconClass="text-[#1F5B3A]">Bags and tags <span className="text-sm font-normal text-ink/60">· {scanned.length - unknown.length} of {c.tags.length} matched</span></CardTitle>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {c.tags.map((t) => {
                    const ok = scanned.includes(t);
                    return (
                      <span key={t} className={`flex items-center gap-2 rounded-xl border px-3 py-2 font-mono text-xs ${ok ? "border-[#1F5B3A]/30 bg-primary-soft/50" : "border-gray-200 text-ink/55"}`}>
                        {ok ? <IconCircleCheck className="size-4 shrink-0 text-[#1F6B3A]" /> : <span className="size-4 shrink-0 rounded-full border border-gray-300" />}
                        {t}
                      </span>
                    );
                  })}
                  {unknown.map((t) => (
                    <span key={t} className="flex items-center gap-2 rounded-xl border border-danger/40 bg-danger-soft px-3 py-2 font-mono text-xs text-danger"><IconCircleX className="size-4 shrink-0" />{t}</span>
                  ))}
                </div>
                {c.tags.length === 0 && <Empty>No tags registered for this lot.</Empty>}
              </Card>
            )}
          </div>

          {row && c && trace && (
            <div className="min-w-0 space-y-5">
              <Card className="space-y-3 p-5 text-sm">
                <CardTitle icon={IconLock}>Chain of custody</CardTitle>
                <Line ok={trace.active} label="Licensed, active origin" note={trace.site ? `${siteNameOf(state.sites, c.siteId)} · ${trace.site.district}` : "Origin not in the registry"} />
                <Line ok={!trace.qhold} label="No Internal_Quality_Hold" note={trace.qhold ? "The company's inspector holds this lot" : "Clear"} />
                <Line ok={!trace.frozen} label="No Regulatory_Quarantine_Flag" note={trace.frozen ? "Frozen by RMB: the contract refuses release" : "Clear"} />
                <Line ok={!missing.length && !unknown.length && scanned.length > 0} label="All tags present" note={scanned.length ? `${missing.length} missing, ${unknown.length} unknown` : "Not scanned yet"} />
              </Card>

              <Card className="space-y-4 p-5">
                <CardTitle icon={IconScale} iconClass="text-accent">Border weighbridge</CardTitle>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Gross (kg)" hint={`Declared ${fmtNum(c.grossKg, 1)}`}><input type="number" step="0.1" value={gross} onChange={(e) => setGross(e.target.value)} className={inputClass} /></Field>
                  <Field label="Net (kg)" hint={`Declared ${fmtNum(row.d.qtyKg, 1)}`}><input type="number" step="0.1" value={net} onChange={(e) => setNet(e.target.value)} className={inputClass} /></Field>
                </div>
                {netKg > 0 && (
                  <StatusBadge tone={Math.abs(v) > WEIGHT_MAX ? "danger" : Math.abs(v) > WEIGHT_OK ? "pending" : "success"}>
                    {v >= 0 ? "+" : ""}{(v * 100).toFixed(2)}% vs declaration{Math.abs(v) > WEIGHT_MAX ? " · above 2%: hold" : ""}
                  </StatusBadge>
                )}
                <button
                  disabled={!scanned.length || !netKg || !Number(gross)}
                  onClick={() => (recordScan(row.d.id, scanned, Number(gross), netKg), toast(`Scan saved for ${row.d.id}`))}
                  className="w-full rounded-full bg-[#1F5B3A] px-5 py-3 text-[15px] font-medium text-white hover:bg-primary disabled:opacity-40"
                >
                  Save scan & weights
                </button>
                {c.tagScan && <p className="text-xs text-ink/55">Last saved: {c.tagScan.scanned.length} tags, net {fmtNum(c.tagScan.netKg, 1)} kg, by {c.tagScan.by}.</p>}
              </Card>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function Line({ ok, label, note }: { ok: boolean; label: string; note: string }) {
  return (
    <p className="flex gap-3">
      {ok ? <IconCircleCheck className="mt-0.5 size-5 shrink-0 text-[#1F6B3A]" /> : <IconCircleX className="mt-0.5 size-5 shrink-0 text-danger" />}
      <span><b className="block font-medium">{label}</b><span className="text-ink/65">{note}</span></span>
    </p>
  );
}
