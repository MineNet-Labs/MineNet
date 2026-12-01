"use client";

import { useCallback, useMemo, useState } from "react";
import { IconCircleCheck, IconCircleX, IconCoin, IconLock, IconLockOpen, IconTag, IconTruck } from "@tabler/icons-react";
import { CancelButton, Card, Empty, Field, Modal, PageHeader, StatusBadge, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { Tabs } from "@/components/ui/Tabs";
import { TH } from "@/components/widgets";
import { CRUMB, siteNameOf, useRegulator } from "@/components/regulator/common";
import { fmtKg, fmtNum } from "@/lib/data";
import { REF_PRICE, ROYALTY_RATE, fmtWhen, freezeLot, isFrozen, liftQuarantine, massBalance, regStatus, type QuarantineReason } from "@/lib/regulator";
import { useQueryParam } from "@/lib/useQueryParam";

const REASONS: QuarantineReason[] = ["Untagged ore", "Origin fraud / mixing", "Licence / cap violation"];

export default function TraceabilityPage() {
  const { state, lots, quarantines, caps, ids } = useRegulator();
  const [tab, setTab] = useState("custody");
  const [q, setQ] = useState("");
  const [freezing, setFreezing] = useState<string | null>(null);
  const [lifting, setLifting] = useState<string | null>(null);
  useQueryParam("q", useCallback((v: string) => (setQ(v.toUpperCase()), setTab("custody")), []));

  // Chain-of-custody check: every lot must come from licensed, recorded production with valid tags.
  const custody = useMemo(
    () =>
      lots
        .filter((l) => !q || l.id.includes(q))
        .map((l) => {
          const check = state.lotChecks.find((c) => c.lotId === l.id);
          const bal = massBalance(state, l.siteId, l.mineral);
          const batch = check && state.tagBatches.find((b) => b.siteId === l.siteId && check.tags.every((t) => t.startsWith(b.prefix)));
          const tagsOk = !!check && check.tagMismatch.length === 0 && !!batch;
          const results = [
            { label: "Tagged", ok: tagsOk, note: !check ? "No tag scan on record" : check.tagMismatch.length ? `${check.tagMismatch.join(", ")} not issued to this site` : `${check.tags.length} ITSCI tags from ${batch?.id ?? "unknown batch"}` },
            { label: "Matches production", ok: bal.gap <= 0, note: `${fmtKg(bal.lotted)} lotted vs ${fmtKg(bal.extracted)} verified extraction` },
            { label: "Licensed origin", ok: regStatus(state, l.siteId) === "Active", note: `Site is ${regStatus(state, l.siteId).toLowerCase()}` },
          ];
          return { lot: l, results, ok: results.every((r) => r.ok), frozen: isFrozen(state, l.id) };
        })
        .sort((a, b) => Number(a.ok) - Number(b.ok)),
    [lots, state, q],
  );

  const waybills = state.transfers.filter((t) => lots.some((l) => l.id === t.lotId));
  const balances = caps.map((c) => ({ ...c, ...massBalance(state, c.siteId, c.mineral) })).filter((b) => b.extracted || b.lotted);
  const royalties = balances.map((b) => {
    const due = b.extracted * (REF_PRICE[b.mineral] ?? 0) * (ROYALTY_RATE[b.mineral] ?? 0.04);
    const paid = state.royaltiesPaid.find((r) => r.siteId === b.siteId && r.mineral === b.mineral)?.paidUsd ?? 0;
    return { ...b, due, paid, gap: due - paid };
  });

  return (
    <>
      <PageHeader crumb={CRUMB} title="Mineral Traceability & Royalties" subtitle="Chain of custody from pit to export (ITSCI / RMTS): tags issued, tagged weights vs declared extraction, dispatch waybills and on-chain custody checks." />

      <Card className="pt-5">
        <div className="overflow-x-auto border-b border-gray-200 px-5">
          <Tabs items={[{ key: "custody", label: "Chain of custody" }, { key: "balance", label: "Extraction vs tagged" }, { key: "tags", label: "Tag issuance" }, { key: "waybills", label: "Dispatch waybills" }, { key: "royalty", label: "Royalties" }]} value={tab} onChange={setTab} />
        </div>

        {tab === "custody" && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
              <p className="text-sm text-ink/70">A quarantine hard-locks the lot on-chain (LotPassport.freezeLot): nobody can move, blend, list or sell it until you lift it.</p>
              <input value={q} onChange={(e) => setQ(e.target.value.toUpperCase())} placeholder="Lot ID" aria-label="Filter lots" className="h-10 w-40 rounded-full border border-gray-200 px-4 text-sm outline-none" />
            </div>
            <ul className="mt-2 divide-y divide-gray-100 px-2">
              {custody.map(({ lot, results, ok, frozen }) => (
                <li key={lot.id} className="flex flex-col gap-3 px-3 py-4 lg:flex-row lg:items-center">
                  <div className="w-56 shrink-0">
                    <p className="flex items-center gap-2 font-medium">{lot.id} {frozen && <StatusBadge tone="danger" icon={IconLock}>Frozen</StatusBadge>}</p>
                    <p className="text-sm text-ink/60">{lot.mineral} · {fmtKg(lot.quantityKg)} · {siteNameOf(state.sites, lot.siteId)}</p>
                  </div>
                  <ul className="grid flex-1 gap-2 sm:grid-cols-3">
                    {results.map((r) => (
                      <li key={r.label} className="flex gap-2 text-sm">
                        {r.ok ? <IconCircleCheck className="mt-0.5 size-4 shrink-0 text-[#1F6B3A]" /> : <IconCircleX className="mt-0.5 size-4 shrink-0 text-danger" />}
                        <span><b className="block font-medium">{r.label}</b><span className="text-ink/60">{r.note}</span></span>
                      </li>
                    ))}
                  </ul>
                  <div className="shrink-0">
                    {frozen ? (
                      <button onClick={() => setLifting(quarantines.find((x) => x.lotId === lot.id && x.status === "Frozen")!.id)} className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-page"><IconLockOpen className="size-4" /> Lift</button>
                    ) : (
                      <button onClick={() => setFreezing(lot.id)} className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium ${ok ? "border border-gray-200 hover:bg-page" : "bg-danger text-white hover:bg-red-700"}`}><IconLock className="size-4" /> Quarantine</button>
                    )}
                  </div>
                </li>
              ))}
              {custody.length === 0 && <Empty>No lots match.</Empty>}
            </ul>
            <div className="border-t border-gray-100 px-5 py-4">
              <p className="text-sm font-semibold">Quarantine history</p>
              <ul className="mt-2 space-y-2 text-sm">
                {quarantines.map((x) => (
                  <li key={x.id} className="flex flex-wrap items-center gap-2"><StatusBadge tone={x.status === "Frozen" ? "danger" : "success"}>{x.status}</StatusBadge><b className="font-medium">{x.id} · {x.lotId}</b><span className="text-ink/65">{x.reason} · {x.by} · {fmtWhen(x.at)}{x.note ? ` · lifted: ${x.note}` : ""}</span></li>
                ))}
              </ul>
            </div>
          </>
        )}

        {tab === "balance" && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[15px]">
              <TH cols={["Site", "Mineral", "Verified extraction", "Tagged into lots", "Dispatched", "Balance"]} />
              <tbody>
                {balances.map((b) => (
                  <tr key={b.siteId + b.mineral} className="border-t border-gray-100">
                    <td className="px-3 py-3.5 font-medium">{siteNameOf(state.sites, b.siteId)}</td>
                    <td className="px-3 py-3.5">{b.mineral}</td>
                    <td className="px-3 py-3.5">{fmtKg(b.extracted)}</td>
                    <td className="px-3 py-3.5">{fmtKg(b.lotted)}</td>
                    <td className="px-3 py-3.5">{fmtKg(b.dispatched)}</td>
                    <td className="px-3 py-3.5">{b.gap > 0 ? <StatusBadge tone="danger">{fmtKg(b.gap)} more tagged than produced</StatusBadge> : <StatusBadge tone="success">Within production</StatusBadge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "tags" && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[15px]">
              <TH cols={["Batch", "Site", "Mineral", "Serial range", "Used", "Issued by", "Issued"]} />
              <tbody>
                {state.tagBatches.filter((b) => ids.has(b.siteId)).map((b) => (
                  <tr key={b.id} className="border-t border-gray-100">
                    <td className="px-3 py-3.5 font-medium"><IconTag className="mr-1 inline size-4 text-accent" />{b.id}</td>
                    <td className="px-3 py-3.5">{siteNameOf(state.sites, b.siteId)}</td>
                    <td className="px-3 py-3.5">{b.mineral}</td>
                    <td className="px-3 py-3.5 font-mono text-xs">{b.prefix}-{b.from} … {b.from + b.count - 1}</td>
                    <td className="px-3 py-3.5">{b.used} / {b.count}</td>
                    <td className="px-3 py-3.5 text-sm">{b.agent}</td>
                    <td className="px-3 py-3.5 text-sm">{fmtWhen(b.issuedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "waybills" && (
          <div className="overflow-x-auto">
            {waybills.length === 0 ? (
              <Empty>No dispatches from your districts.</Empty>
            ) : (
              <table className="w-full min-w-[760px] text-left text-[15px]">
                <TH cols={["Waybill", "Lot", "Route", "Seal · vehicle", "Custody", "Status"]} />
                <tbody>
                  {waybills.map((t) => (
                    <tr key={t.id} className="border-t border-gray-100">
                      <td className="px-3 py-3.5 font-medium"><IconTruck className="mr-1 inline size-4 text-accent" />{t.id}</td>
                      <td className="px-3 py-3.5">{t.lotId}</td>
                      <td className="px-3 py-3.5 text-sm">{t.from} → {t.to}</td>
                      <td className="px-3 py-3.5 text-sm">{t.seal}{t.vehicle && <span className="block text-ink/60">{t.vehicle}</span>}</td>
                      <td className="px-3 py-3.5 text-sm">{t.senderConfirmed ? "Sender ✓" : "Sender —"} · {t.receiverConfirmed ? "Receiver ✓" : "Receiver —"}</td>
                      <td className="px-3 py-3.5"><StatusBadge tone={t.status === "Delivered" || t.status === "Stored" ? "success" : t.status === "Cancelled" ? "neutral" : "blue"}>{t.status}</StatusBadge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === "royalty" && (
          <div className="overflow-x-auto">
            <p className="px-5 pt-4 text-sm text-ink/65">Estimate: verified extraction × reference price × royalty rate (6% precious, 4% base minerals in this demo). Rates and prices come from RMB settings.</p>
            <table className="mt-3 w-full min-w-[760px] text-left text-[15px]">
              <TH cols={["Site", "Mineral", "Verified extraction", "Royalty due (USD)", "Declared paid", "Difference"]} />
              <tbody>
                {royalties.map((r) => (
                  <tr key={r.siteId + r.mineral} className="border-t border-gray-100">
                    <td className="px-3 py-3.5 font-medium"><IconCoin className="mr-1 inline size-4 text-accent" />{siteNameOf(state.sites, r.siteId)}</td>
                    <td className="px-3 py-3.5">{r.mineral}</td>
                    <td className="px-3 py-3.5">{fmtKg(r.extracted)}</td>
                    <td className="px-3 py-3.5">{fmtNum(r.due)}</td>
                    <td className="px-3 py-3.5">{fmtNum(r.paid)}</td>
                    <td className="px-3 py-3.5">{Math.abs(r.gap) < Math.max(50, r.due * 0.02) ? <StatusBadge tone="success">Reconciled</StatusBadge> : r.gap > 0 ? <StatusBadge tone="danger">{fmtNum(r.gap)} unpaid</StatusBadge> : <StatusBadge tone="blue">{fmtNum(-r.gap)} overpaid</StatusBadge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="h-5" />
      </Card>

      {freezing && (
        <Modal
          title={`Regulatory quarantine · ${freezing}`}
          subtitle="Freezes the lot on-chain and opens an official investigation. The operator and the company's inspector are notified."
          onClose={() => setFreezing(null)}
          footer={<><CancelButton onClick={() => setFreezing(null)} /><button type="submit" form="frz" className="rounded-full bg-danger px-6 py-3 text-[15px] font-medium text-white hover:bg-red-700">Freeze lot</button></>}
        >
          <form
            id="frz"
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const v = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
              const r = freezeLot(freezing, v.reason as QuarantineReason, v.detail);
              if (!r.ok) return toast(r.error ?? "Could not freeze", "error");
              toast(r.recommended ? `Quarantine of ${freezing} recommended; the senior regulator gives the final approval` : `${freezing} frozen on-chain`, r.recommended ? "info" : "success");
              setFreezing(null);
            }}
          >
            <Field label="Ground"><Select name="reason" defaultValue={REASONS[0]}>{REASONS.map((r) => <option key={r}>{r}</option>)}</Select></Field>
            <Field label="Evidence and findings"><textarea name="detail" required rows={3} autoFocus className={`${inputClass} h-auto py-3`} placeholder="What you found and where (tags, weights, site status)" /></Field>
          </form>
        </Modal>
      )}

      {lifting && (
        <Modal title={`Lift quarantine ${lifting}`} subtitle="The lot becomes movable again. Open passport flags still keep it frozen until resolved." onClose={() => setLifting(null)} footer={<><CancelButton onClick={() => setLifting(null)} /><button type="submit" form="lift" className="rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white hover:bg-primary">Lift quarantine</button></>}>
          <form id="lift" onSubmit={(e) => { e.preventDefault(); const note = String(new FormData(e.currentTarget).get("note") ?? "").trim(); if (!note) return; liftQuarantine(lifting, note); toast("Quarantine lifted"); setLifting(null); }}>
            <Field label="Investigation outcome"><textarea name="note" required rows={3} autoFocus className={`${inputClass} h-auto py-3`} /></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
