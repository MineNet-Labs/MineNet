"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field, StatusBadge, inputClass, toast } from "@/components/ui";
import { Facts } from "@/components/DetailShell";
import { PHOTOS } from "@/lib/images";
import { fmtKg, fmtNum } from "@/lib/data";
import {
  REGULATED,
  capUse,
  decideLot,
  decideProduction,
  decideWorker,
  fmtStamp,
  hasFail,
  lotChecksFor,
  productionChecks,
  variance,
  workerChecks,
  type LotCheck,
  type ProductionSub,
  type WorkerSub,
} from "@/lib/inspector";
import { useStore } from "@/lib/store";
import { CheckList, SlaBadge, lotTone, siteNameOf, subLabel, subTone } from "./common";
import { DocPage, FileChip, Photo, ScaleSlip } from "./ReviewDrawer";
import { ReviewFlow } from "./ReviewFlow";

const REASONS = {
  production: ["Ticket unreadable", "Weight differs from ticket", "Exceeds extraction cap", "Moisture too high, re-dry and re-weigh"],
  productionFlag: ["Output implausible for crew size", "Ticket time doesn't match the shift", "Suspected double reporting"],
  worker: ["Licence expired", "Contract not signed", "Medical certificate expired", "ID does not match"],
  lotHold: ["Seal or tag not in the register", "Weight variance above tolerance", "Assay grade differs from declared", "Moisture too high", "Seal tampered"],
};

type Result = { ok: boolean; error?: string };
/** After a signed decision: toast, then back to the list it came from. */
function useDone(back: string) {
  const router = useRouter();
  return (r: Result, msg: string) => {
    if (!r.ok) return toast(r.error ?? "Could not save", "error");
    toast(msg);
    router.push(back);
  };
}

const BACK = {
  production: { href: "/inspector/queue", label: "Production reports" },
  worker: { href: "/inspector/workers", label: "Worker onboarding" },
  lot: { href: "/inspector/lots", label: "Lots, weighing & QC" },
};

/** Shift production report: weighbridge ticket left, data and checks right. */
export function ProductionReview({ sub }: { sub: ProductionSub }) {
  const state = useStore((s) => s);
  const site = siteNameOf(state.sites, sub.siteId);
  const [kg, setKg] = useState(sub.scaleKg);
  const checks = productionChecks(state, sub, kg);
  const pending = sub.status === "Pending";
  const cap = capUse(state, sub.siteId, sub.mineral);
  const done = useDone(BACK.production.href);
  const esc = state.escalations.find((e) => e.ref === sub.id);

  return (
    <ReviewFlow
      title={`Production report ${sub.id}`}
      subtitle={`${site} · filed by ${sub.by} (${sub.byRole}) · ${fmtStamp(sub.at)}`}
      badge={pending ? <SlaBadge at={sub.at} kind="production" /> : <StatusBadge tone={subTone[sub.status]}>{subLabel(sub.status, "production")}</StatusBadge>}
      back={BACK.production}
      pending={pending}
      reasons={REASONS.production}
      flagReasons={REASONS.productionFlag}
      rejectLabel="Return to Site"
      approveHint="Ticket and declaration match. The verified weight becomes official extraction."
      rejectHint="Send it back to the site to correct and resubmit."
      canApprove={!hasFail(checks) && kg > 0}
      blockedNote={cap && kg > cap.remaining ? `Only ${fmtKg(cap.remaining)} of the ${sub.mineral} cap is left; the contract would refuse more. Verify a lower weight, or return it.` : undefined}
      decision={sub.decision && { ...sub.decision, label: subLabel(sub.status, "production") }}
      onApprove={() => done(decideProduction(sub.id, "approve", { verifiedKg: kg }), `${sub.id} approved: ${fmtNum(kg, 1)} kg is now official extraction`)}
      onReject={(reason) => done(decideProduction(sub.id, "reject", { reason }), `${sub.id} returned to ${site}`)}
      onFlag={(reason) => done(decideProduction(sub.id, "flag", { reason }), `${sub.id} on internal hold with the auditor`)}
      evidence={<ScaleSlip slipNo={sub.slipNo} site={site} shaft={sub.shaftId} mineral={sub.mineral} kg={sub.scaleKg} moisture={sub.moisturePct} shift={`${sub.shift} · ${sub.crew} crew · ${sub.hours} h`} at={fmtStamp(sub.at)} by={sub.by} wide />}
    >
      <Facts
        cols={2}
        items={[
          ["Shift report", sub.reportId],
          ["Mineral", sub.mineral],
          ["Declared output", `${fmtNum(sub.declaredKg, 1)} kg`],
          ["Weighbridge", `${fmtNum(sub.scaleKg, 1)} kg (${(variance(sub.declaredKg, sub.scaleKg) * 100).toFixed(2)}%)`],
          ["Crew · hours", `${sub.crew} · ${sub.hours} h`],
          ["kg per labour hour", (sub.declaredKg / (sub.crew * sub.hours)).toFixed(2)],
        ]}
      />
      <p className="rounded-2xl bg-page px-4 py-3 text-sm text-ink/80">“{sub.notes}”</p>
      {esc && <p className="rounded-2xl bg-page px-4 py-3 text-sm text-ink/80">Escalated as <Link href={`/inspector/escalations?q=${esc.id}`} className="font-medium underline">{esc.id}</Link> · {esc.status}</p>}
      {pending && (
        <Field label="Verified weight (kg)" hint={cap ? `Counts toward the ${sub.mineral} cap: ${fmtKg(cap.official)} official of ${fmtKg(cap.ceiling)}, ${fmtKg(cap.remaining)} left.` : undefined}>
          <input type="number" min={0} step="0.1" value={kg} onChange={(e) => setKg(Number(e.target.value))} className={inputClass} />
        </Field>
      )}
      <CheckList checks={checks} />
    </ReviewFlow>
  );
}

/** New worker: ID, signed contract and licence for regulated roles. */
export function WorkerReview({ sub }: { sub: WorkerSub }) {
  const state = useStore((s) => s);
  const site = siteNameOf(state.sites, sub.siteId);
  const checks = workerChecks(state, sub);
  const pending = sub.status === "Pending";
  const done = useDone(BACK.worker.href);
  const approval = state.approvals.find((a) => a.id === sub.approvalId);

  return (
    <ReviewFlow
      title={`${sub.name} · ${sub.role}`}
      subtitle={`${sub.id} · ${site} · filed by ${sub.by} (${sub.byRole}) · ${fmtStamp(sub.at)}`}
      badge={pending ? <SlaBadge at={sub.at} kind="worker" /> : <StatusBadge tone={subTone[sub.status]}>{subLabel(sub.status, "worker")}</StatusBadge>}
      back={BACK.worker}
      pending={pending}
      approveLabel="Verify & Auto-Anchor"
      approveHint="ID, contract, licence and medical all check out. The company then signs the hire."
      rejectHint="Send the file back to HR with what is missing."
      rejectLabel="Return to HR"
      reasons={REASONS.worker}
      canApprove={!hasFail(checks)}
      decision={sub.decision && { ...sub.decision, label: subLabel(sub.status, "worker") }}
      onApprove={() => done(decideWorker(sub.id, true), `${sub.name} verified; sent to the company to sign the hire`)}
      onReject={(reason) => done(decideWorker(sub.id, false, reason), `${sub.name}'s file returned to HR`)}
      evidence={
        <div className="grid items-start gap-6 lg:grid-cols-2">
          {sub.cert ? (
            <DocPage title={`${sub.role} licence`} issuer={sub.cert.issuer} number={sub.cert.number} expires={sub.cert.expires} lines={[["Holder", sub.name], ["National ID", sub.nationalId], ["Class", sub.role]]} />
          ) : null}
          <DocPage title="Employment contract" issuer={site} number={sub.id} lines={[["Employee", sub.name], ["Role", sub.role], ["Start", sub.contractStart], ["Daily rate", `RWF ${fmtNum(sub.dailyRate)}`], ["Signatures", sub.contractSigned ? "Employer · Employee" : "Employer only"]]} stamp={sub.contractSigned} />
          <DocPage title="Medical fitness" issuer="Licensed occupational doctor" number={`MED-${sub.id.slice(-3)}`} expires={sub.medicalExpires} lines={[["Fit for", "Underground work"]]} stamp={false} />
          <Photo src={PHOTOS.workers} caption={`National ID and badge photo · ${sub.name}`} />
        </div>
      }
    >
      <Facts
        cols={2}
        items={[
          ["Name", sub.name],
          ["Role", <>{sub.role} {REGULATED.includes(sub.role) && <StatusBadge tone="neutral" dot={false}>Licence required</StatusBadge>}</>],
          ["National ID", sub.nationalId],
          ["Phone", sub.phone],
          ["Contract start", sub.contractStart],
          ["Daily rate", `RWF ${fmtNum(sub.dailyRate)}`],
        ]}
      />
      <p className="rounded-2xl bg-page px-4 py-3 text-sm text-ink/75">
        You verify the file. The company then signs the hire, which commits the salary budget, and the worker becomes Official / Active.
        {approval && <> Company approval <b className="font-medium">{approval.id}</b>: {approval.status}.</>}
      </p>
      <div className="flex flex-wrap gap-2"><FileChip name={sub.file} /></div>
      <CheckList checks={checks} />
    </ReviewFlow>
  );
}

/** Bagged, sealed lot before dispatch to HQ or a listing. */
export function LotReview({ check }: { check: LotCheck }) {
  const state = useStore((s) => s);
  const site = siteNameOf(state.sites, check.siteId);
  const checks = lotChecksFor(state, check);
  const pending = check.status === "Pending";
  const done = useDone(BACK.lot.href);
  const esc = state.escalations.find((e) => e.ref === check.id);

  return (
    <ReviewFlow
      title={`${check.lotId} · ${check.mineral}`}
      subtitle={`${check.id} · ${site} · ${check.bags} bags for ${check.destination.toLowerCase()} · ${fmtStamp(check.at)}`}
      badge={pending ? <SlaBadge at={check.at} kind="lot" /> : <StatusBadge tone={lotTone[check.status]}>{check.status}</StatusBadge>}
      back={BACK.lot}
      pending={pending}
      approveLabel="Clear & Auto-Anchor"
      approveHint="Weight, grade, moisture and seals match. The lot may move."
      flagHint="Freeze the lot. The auditor investigates before it can move."
      flagLabel="Place Internal_Quality_Hold"
      flagReasons={REASONS.lotHold}
      reasons={[]}
      canApprove={!hasFail(checks)}
      blockedNote="A check failed. Place an Internal_Quality_Hold so the auditor investigates before the lot moves."
      decision={check.decision && { ...check.decision, label: check.status }}
      onApprove={() => done(decideLot(check.id, true), `${check.lotId} cleared; Inspected event anchoring`)}
      onFlag={(reason) => done(decideLot(check.id, false, reason), `${check.lotId} on Internal_Quality_Hold; sent to the auditor`)}
      evidence={
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <ScaleSlip slipNo={`WB-${check.id}`} site={site} mineral={check.mineral} kg={check.scaleKg} moisture={check.moisturePct} shift={`${check.bags} bags`} at={fmtStamp(check.at)} by={check.by} />
          <DocPage title="Assay certificate" issuer="RMB laboratory, Kigali" number={`ASY-${check.id.slice(-4)}`} lines={[["Lot", check.lotId], ["Method", "XRF + wet assay"], ["Grade", `${check.assayGrade}%`], ["Moisture", `${check.moisturePct}%`]]} />
        </div>
      }
    >
      <Facts
        cols={2}
        items={[
          ["Declared weight", `${fmtNum(check.declaredKg, 1)} kg`],
          ["Weighbridge", `${fmtNum(check.scaleKg, 1)} kg (${(variance(check.declaredKg, check.scaleKg) * 100).toFixed(2)}%)`],
          ["Declared grade", `${check.declaredGrade}%`],
          ["Assay grade", `${check.assayGrade}%`],
          ["Bags · seals", `${check.bags} · ${check.tags.length}`],
          ["Destination", check.destination],
        ]}
      />
      {esc && <p className="rounded-2xl bg-page px-4 py-3 text-sm text-ink/80">Escalated as <Link href={`/inspector/escalations?q=${esc.id}`} className="font-medium underline">{esc.id}</Link> · {esc.status}</p>}
      <div>
        <p className="text-sm font-semibold">ITSCI / RMTS seal serials</p>
        <div className="mt-2 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
          {check.tags.map((t) => (
            <span key={t} className={`rounded-md px-2 py-1 font-mono text-[11px] ${check.tagMismatch.includes(t) ? "bg-danger-soft text-danger" : "bg-page text-ink/75"}`}>{t}</span>
          ))}
        </div>
      </div>
      <CheckList checks={checks} />
    </ReviewFlow>
  );
}
