"use client";

import { useState } from "react";
import { CancelButton, Field, Modal, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { WORK_CATEGORIES } from "@/lib/data";
import { fmtInputDate } from "@/lib/domain";
import type { JobAdvert } from "@/lib/hqData";
import type { HaulContract } from "@/lib/transportData";
import { openSlots, requestPosition, saveHaul, saveJob } from "@/lib/proposals";
import { useMe, useStore } from "@/lib/store";

/** "Dec 08, 2026" → "2026-12-08" for date inputs. */
const toInput = (d?: string) => {
  const t = d ? Date.parse(d) : NaN;
  if (Number.isNaN(t)) return "";
  const x = new Date(t);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
const inDays = (n: number) => toInput(new Date(Date.now() + n * 86_400_000).toDateString());
const area = `${inputClass} h-auto py-3`;

/** Footer with "Save draft" and the main action; the form reads which one was pressed. */
function DraftFooter({ form, primary, onClose }: { form: string; primary: string; onClose: () => void }) {
  return (
    <>
      <CancelButton onClick={onClose} />
      <button type="submit" form={form} value="draft" className="rounded-full border border-[#1F5B3A]/40 bg-white px-5 py-3 text-[15px] font-medium text-[#1F5B3A] hover:bg-primary-soft">
        Save draft
      </button>
      <button type="submit" form={form} value="send" className="rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white hover:bg-primary">
        {primary}
      </button>
    </>
  );
}

const read = (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const send = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value === "send";
  // Drafts may be incomplete: skip the browser's required-field check unless sending.
  if (send && !e.currentTarget.reportValidity()) return null;
  return { send, v: Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string> };
};

/* ------------------------------------------------------- hauling (transporter) */

export function HaulModal({ draft, onClose }: { draft?: HaulContract; onClose: () => void }) {
  return (
    <Modal
      title={draft ? `Edit draft ${draft.id}` : "Propose a hauling agreement"}
      subtitle="Freight terms only: the value of the minerals is never shared with you. Save a draft, or send it to the mining company to accept."
      width={720}
      onClose={onClose}
      footer={<DraftFooter form="haul-form" primary="Send to client" onClose={onClose} />}
    >
      <form
        id="haul-form"
        noValidate
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          const r = read(e);
          if (!r) return;
          const { v, send } = r;
          const res = saveHaul(
            {
              client: v.client ?? "",
              from: v.from ?? "",
              to: v.to ?? "",
              ratePerTonRwf: Number(v.rate),
              minChargeRwf: Number(v.min) || 0,
              slaHours: Number(v.sla),
              cargoCoverUsd: Number(v.cover) || 0,
              insurer: v.insurer ?? "",
              validFrom: fmtInputDate(v.validFrom),
              validTo: fmtInputDate(v.validTo),
              routes: (v.routes ?? "").split("\n").map((x) => x.trim()).filter(Boolean),
              notes: v.notes?.trim() || undefined,
            },
            send,
            draft?.id,
          );
          if (!res.ok) return toast(res.error ?? "Could not save", "error");
          toast(send ? `${res.id} sent to ${v.client}` : `Draft ${res.id} saved`);
          onClose();
        }}
      >
        <Field label="Mining company" className="col-span-2"><input name="client" required defaultValue={draft?.client} className={inputClass} placeholder="e.g. Uwimana Mining Cooperative" /></Field>
        <Field label="Pick-up"><input name="from" required defaultValue={draft?.from} className={inputClass} placeholder="e.g. Rusizi Mine site gate" /></Field>
        <Field label="Delivery"><input name="to" required defaultValue={draft?.to} className={inputClass} placeholder="e.g. Kigali Central Warehouse" /></Field>
        <Field label="Rate per ton (RWF)"><input name="rate" type="number" min={1} required defaultValue={draft?.ratePerTonRwf || ""} className={inputClass} /></Field>
        <Field label="Minimum charge (RWF)"><input name="min" type="number" min={0} defaultValue={draft?.minChargeRwf || ""} className={inputClass} /></Field>
        <Field label="Delivery window (hours)"><input name="sla" type="number" min={1} required defaultValue={draft?.slaHours || ""} className={inputClass} /></Field>
        <Field label="Cargo cover (USD per shipment)"><input name="cover" type="number" min={0} defaultValue={draft?.cargoCoverUsd || ""} className={inputClass} /></Field>
        <Field label="Insurer"><input name="insurer" defaultValue={draft?.insurer} className={inputClass} placeholder="e.g. Isange Assurance" /></Field>
        <div />
        <Field label="Valid from"><input name="validFrom" type="date" required defaultValue={toInput(draft?.validFrom) || inDays(14)} className={inputClass} /></Field>
        <Field label="Valid to"><input name="validTo" type="date" required defaultValue={toInput(draft?.validTo) || inDays(380)} className={inputClass} /></Field>
        <Field label="Authorised routes (one per line)" className="col-span-2"><textarea name="routes" rows={2} required defaultValue={draft?.routes.join("\n")} className={area} placeholder="e.g. Rusizi – Nyamasheke – Huye – Kigali" /></Field>
        <Field label="Notes (optional)" className="col-span-2"><textarea name="notes" rows={2} defaultValue={draft?.notes} className={area} /></Field>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------ job advert */

export function JobModal({ draft, onClose }: { draft?: JobAdvert; onClose: () => void }) {
  const state = useStore((s) => s);
  // Only approved staffing requests with openings left can be advertised (SiteOperations.openVacancy).
  const approved = state.positions.filter((p) => p.status === "Approved" && (openSlots(p.id, draft?.id) > 0 || p.id === draft?.positionId));
  const [positionId, setPositionId] = useState(draft?.positionId ?? approved[0]?.id ?? "");
  const position = state.positions.find((p) => p.id === positionId);
  const left = position ? openSlots(position.id, draft?.id) : 0;
  const siteName = (id: string) => state.sites.find((x) => x.id === id)?.name ?? id;
  return (
    <Modal
      title={draft ? `Edit draft ${draft.id}` : "New job advert"}
      subtitle="Advertise an approved staffing request. Save a draft, or publish it to MineNet's public jobs page so workers near the site can apply."
      width={720}
      onClose={onClose}
      footer={<DraftFooter form="job-form" primary="Publish advert" onClose={onClose} />}
    >
      {approved.length === 0 ? (
        <p className="rounded-xl bg-page px-4 py-3 text-sm text-ink/70">No approved staffing request has openings left. File a staffing request first; HQ must approve it before it can be advertised.</p>
      ) : (
        <form
          id="job-form"
          noValidate
          className="grid grid-cols-2 gap-4"
          onSubmit={(e) => {
            const r = read(e);
            if (!r || !position) return;
            const { v, send } = r;
            const res = saveJob(
              {
                positionId: position.id,
                title: v.title ?? "",
                siteId: position.siteId,
                category: position.category,
                openings: Number(v.openings),
                dailyRateRwf: position.dailyRateRwf,
                shift: v.shift ?? "",
                starts: fmtInputDate(v.starts),
                closes: fmtInputDate(v.closes),
                requirements: v.requirements ?? "",
                description: v.description ?? "",
                howToApply: v.apply ?? "",
              },
              send,
              draft?.id,
            );
            if (!res.ok) return toast(res.error ?? "Could not save", "error");
            toast(send ? `${v.title} published on the jobs board` : `Draft ${res.id} saved`);
            onClose();
          }}
        >
          <Field label="Approved staffing request" className="col-span-2">
            <Select value={positionId} onChange={(e) => setPositionId(e.target.value)} aria-label="Approved staffing request">
              {approved.map((p) => (
                <option key={p.id} value={p.id}>{`${p.id} · ${p.approvedHeadcount} × ${p.category} · ${siteName(p.siteId)} · approved ${p.decided}`}</option>
              ))}
            </Select>
          </Field>
          {position && (
            <p className="col-span-2 -mt-2 rounded-xl bg-primary-soft/60 px-4 py-2.5 text-xs text-[#1F5B3A]">
              {siteName(position.siteId)} · {position.category} · RWF {position.dailyRateRwf.toLocaleString()} / day · {left} opening{left === 1 ? "" : "s"} left to advertise
            </p>
          )}
          <Field label="Job title" className="col-span-2"><input name="title" required defaultValue={draft?.title} className={inputClass} placeholder="e.g. Underground miners (day shift)" /></Field>
          <Field label={`Openings (up to ${left})`}><input key={positionId} name="openings" type="number" min={1} max={left} required defaultValue={draft?.openings || left || ""} className={inputClass} /></Field>
          <Field label="Shift"><input name="shift" defaultValue={draft?.shift} className={inputClass} placeholder="e.g. Day shift, 8 h" /></Field>
          <Field label="Starts"><input name="starts" type="date" defaultValue={toInput(draft?.starts) || inDays(10)} className={inputClass} /></Field>
          <Field label="Applications close"><input name="closes" type="date" required defaultValue={toInput(draft?.closes) || inDays(7)} className={inputClass} /></Field>
          <Field label="Requirements" className="col-span-2"><textarea name="requirements" rows={2} required defaultValue={draft?.requirements} className={area} placeholder="e.g. 18+ with national ID · RSSB medical check" /></Field>
          <Field label="The work" className="col-span-2"><textarea name="description" rows={2} defaultValue={draft?.description} className={area} placeholder="What the job involves; equipment provided" /></Field>
          <Field label="How to apply" className="col-span-2"><textarea name="apply" rows={2} required defaultValue={draft?.howToApply} className={area} placeholder="e.g. Bring your ID to the site office (Mon–Sat, 7:00–15:00) or call +250 …" /></Field>
        </form>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------- staffing request */

export function PositionModal({ onClose }: { onClose: () => void }) {
  const sites = useStore((s) => s.sites.filter((x) => x.status === "Active"));
  const me = useMe();
  return (
    <Modal
      title="File a staffing request"
      subtitle="Ask HQ for people at a site. Once HQ approves it (possibly for fewer), you can advertise it and submit hires."
      width={640}
      onClose={onClose}
      footer={
        <>
          <CancelButton onClick={onClose} />
          <button type="submit" form="pos-form" className="rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white hover:bg-primary">Send to HQ</button>
        </>
      }
    >
      <form
        id="pos-form"
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const v = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
          const res = requestPosition({ siteId: v.site, category: v.category, available: Number(v.available) || 0, needed: Number(v.needed), dailyRateRwf: Number(v.rate), reason: v.reason ?? "" }, me.name);
          if (!res.ok) return toast(res.error ?? "Could not file", "error");
          toast(`Staffing request ${res.id} sent to HQ`);
          onClose();
        }}
      >
        <Field label="Mine site">
          <Select name="site" required defaultValue="">
            <option value="" disabled>Select site</option>
            {sites.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.district}</option>)}
          </Select>
        </Field>
        <Field label="Type of work">
          <Select name="category" required defaultValue={WORK_CATEGORIES[0]}>
            {WORK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </Select>
        </Field>
        <Field label="Already available on site"><input name="available" type="number" min={0} defaultValue={0} className={inputClass} /></Field>
        <Field label="Needed"><input name="needed" type="number" min={1} required className={inputClass} /></Field>
        <Field label="Daily pay (RWF)"><input name="rate" type="number" min={1} required className={inputClass} /></Field>
        <div />
        <Field label="Why the site needs them" className="col-span-2"><textarea name="reason" rows={2} required className={area} placeholder="e.g. Second shift at N-03 after the new ventilation fan" /></Field>
      </form>
    </Modal>
  );
}
