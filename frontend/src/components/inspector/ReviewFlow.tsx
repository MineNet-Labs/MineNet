"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconArrowRight, IconCheck, IconCircleCheck, IconFileText, IconListCheck, IconPlayerPause, IconSignature, IconArrowBackUp } from "@tabler/icons-react";
import { Card, inputClass } from "@/components/ui";
import { NEXT_BTN, StepBar, StepTitle, Stepper, SummaryRow } from "@/components/ui/Steps";
import { DetailHeader } from "@/components/DetailShell";
import { fmtStamp, shortHash, type Decision } from "@/lib/inspector";
import { ChainBadge } from "./common";

type Choice = "approve" | "flag" | "reject";

export interface ReviewFlowProps {
  title: string;
  subtitle: string;
  badge?: React.ReactNode;
  /** Where "Back" and a finished decision return to. */
  back: { href: string; label: string };
  evidence: React.ReactNode;
  /** Submitted data, inputs and auto-checks. */
  children: React.ReactNode;
  /** Present once the item was decided: the flow turns read-only. */
  decision?: Decision & { label: string };
  pending: boolean;
  approveLabel?: string;
  rejectLabel?: string;
  flagLabel?: string;
  approveHint?: string;
  rejectHint?: string;
  flagHint?: string;
  reasons: string[];
  flagReasons?: string[];
  canApprove: boolean;
  blockedNote?: string;
  onApprove: () => void;
  /** Rejection returns the item to its sender; omit to hide the option. */
  onReject?: (reason: string) => void;
  /** Flag = hold sent to the auditor; omit to hide the option. */
  onFlag?: (reason: string) => void;
}

const STEPS_OPEN = [
  { label: "Evidence", hint: "Documents as uploaded", icon: IconFileText },
  { label: "Details & checks", hint: "Data and auto-validation", icon: IconListCheck },
  { label: "Decision", hint: "Approve, hold or return", icon: IconSignature },
  { label: "Confirm & sign", hint: "Anchor on Base", icon: IconCircleCheck },
];
const STEPS_DONE = STEPS_OPEN.slice(0, 2).concat({ label: "Decision record", hint: "Signed and anchored", icon: IconSignature });

/**
 * Full-page review in steps: read the evidence, check the data, choose a
 * decision, then confirm and sign. Decided items show the same pages
 * read-only, ending on the signed record.
 */
export function ReviewFlow(p: ReviewFlowProps) {
  const steps = p.pending ? STEPS_OPEN : STEPS_DONE;
  const [step, setStep] = useState(0);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [reason, setReason] = useState("");
  const last = steps.length - 1;

  // Each step starts at the top of the page.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const needsReason = choice === "flag" || choice === "reject";
  const decisionReady = choice === "approve" ? p.canApprove : needsReason && reason.trim().length > 0;
  const canGo = (i: number) => i <= step || (i < 3 ? true : decisionReady);

  const options: { key: Choice; label: string; hint: string; icon: typeof IconCheck; disabled?: boolean }[] = [
    { key: "approve", label: p.approveLabel ?? "Approve & anchor", hint: p.canApprove ? p.approveHint ?? "Everything matches. Your seat wallet signs and the hash is anchored on Base." : p.blockedNote ?? "A check failed, so this cannot be approved.", icon: IconCheck, disabled: !p.canApprove },
    ...(p.onFlag ? [{ key: "flag" as const, label: p.flagLabel ?? "Flag to auditor", hint: p.flagHint ?? "Put it on hold. The auditor investigates with this evidence.", icon: IconPlayerPause }] : []),
    ...(p.onReject ? [{ key: "reject" as const, label: p.rejectLabel ?? "Reject with reason", hint: p.rejectHint ?? "Send it back with what must be corrected.", icon: IconArrowBackUp }] : []),
  ];
  const chosen = options.find((o) => o.key === choice);

  const submit = () => {
    if (!decisionReady) return;
    if (choice === "approve") p.onApprove();
    else if (choice === "flag") p.onFlag?.(reason.trim());
    else p.onReject?.(reason.trim());
  };

  return (
    <>
      <DetailHeader back={p.back.href} backLabel={p.back.label} title={p.title} badge={p.badge} subtitle={p.subtitle} />

      <Stepper steps={steps} step={step} canGo={canGo} onStep={setStep} />

      {/* Step body */}
      <Card className="p-5 sm:p-7">
        {step === 0 && (
          <section aria-label="Evidence">
            <StepTitle n={1} title="Read the evidence" text="The documents exactly as they were uploaded. Compare them with the data on the next step." />
            {p.evidence}
          </section>
        )}

        {step === 1 && (
          <section aria-label="Details and checks" className="space-y-6">
            <StepTitle n={2} title="Check the details" text="What was submitted, and what the automatic checks found." />
            <div className="max-w-3xl space-y-6">{p.children}</div>
          </section>
        )}

        {step === 2 && p.pending && (
          <section aria-label="Decision" className="max-w-3xl">
            <StepTitle n={3} title="Choose your decision" text="Pick one. You confirm and sign on the next step." />
            <div role="radiogroup" aria-label="Decision" className={`grid gap-3 ${options.length === 3 ? "md:grid-cols-3" : options.length === 2 ? "md:grid-cols-2" : ""}`}>
              {options.map((o) => {
                const on = choice === o.key;
                const ring = o.key === "reject" ? "border-danger bg-danger-soft/50" : o.key === "flag" ? "border-ink/60 bg-page" : "border-[#1F5B3A] bg-primary-soft/60";
                return (
                  <button
                    key={o.key}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={o.disabled}
                    onClick={() => (setChoice(o.key), o.key === "approve" && setReason(""))}
                    className={`flex h-full flex-col rounded-2xl border-2 p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${on ? ring : "border-gray-200 hover:border-gray-300"}`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className={`grid size-9 place-items-center rounded-full ${o.key === "reject" ? "bg-danger-soft text-danger" : o.key === "flag" ? "bg-gray-100 text-ink/70" : "bg-primary-soft text-[#1F5B3A]"}`}>
                        <o.icon className="size-5" />
                      </span>
                      <span className={`grid size-5 place-items-center rounded-full border-2 ${on ? "border-[#1F5B3A] bg-[#1F5B3A]" : "border-gray-300"}`}>{on && <span className="size-2 rounded-full bg-white" />}</span>
                    </span>
                    <span className="mt-3 block text-[15px] font-semibold">{o.label}</span>
                    <span className={`mt-1 block text-sm ${o.disabled ? "text-danger" : "text-ink/60"}`}>{o.hint}</span>
                  </button>
                );
              })}
            </div>

            {needsReason && (
              <div className="mt-6 space-y-3">
                <p className="text-sm font-semibold">{choice === "reject" ? "What must they correct?" : "What looks wrong?"}</p>
                {(choice === "reject" ? p.reasons : p.flagReasons ?? []).length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {(choice === "reject" ? p.reasons : p.flagReasons ?? []).map((r) => (
                      <button type="button" key={r} onClick={() => setReason(r)} className={`rounded-full border px-3 py-1.5 text-sm ${reason === r ? "border-ink bg-ink text-white" : "border-gray-200 hover:bg-page"}`}>
                        {r}
                      </button>
                    ))}
                  </div>
                )}
                <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={choice === "reject" ? "Sent with the item and kept in the audit log." : "The auditor sees this with the evidence. The item stays on hold until they decide."} className={`${inputClass} h-auto py-3`} />
              </div>
            )}
          </section>
        )}

        {step === 3 && p.pending && chosen && (
          <section aria-label="Confirm" className="max-w-2xl">
            <StepTitle n={4} title="Confirm and sign" text="Check your decision once more. Signing cannot be undone." />
            <div className="rounded-2xl border border-gray-200">
              <SummaryRow k="Item" v={p.title} />
              <SummaryRow k="Decision" v={<span className="inline-flex items-center gap-2"><chosen.icon className="size-4" />{chosen.label}</span>} />
              {needsReason && <SummaryRow k="Reason" v={`“${reason.trim()}”`} />}
              <SummaryRow k="Signed by" v="Your seat wallet" />
              <SummaryRow k="On-chain" v="The decision hash is anchored on Base; the transaction appears in your history." last />
            </div>
          </section>
        )}

        {step === 2 && !p.pending && (
          <section aria-label="Decision record" className="max-w-2xl">
            <StepTitle n={3} title="Decision record" text="Signed, timestamped and anchored. Read-only." />
            {p.decision ? (
              <div className="rounded-2xl border border-gray-200">
                <SummaryRow k="Decision" v={`${p.decision.label} by ${p.decision.by}`} />
                <SummaryRow k="When" v={fmtStamp(p.decision.at)} />
                {p.decision.reason && <SummaryRow k="Reason" v={`“${p.decision.reason}”`} />}
                <SummaryRow k="Signature" v={<span className="font-mono text-xs">{shortHash(p.decision.signature)}</span>} />
                <SummaryRow k="Transaction" v={<ChainBadge state={p.decision.chain} hash={p.decision.txHash} />} last />
              </div>
            ) : (
              <p className="text-sm text-ink/60">This item is no longer open, and no signed decision is attached to it.</p>
            )}
          </section>
        )}
      </Card>

      <StepBar step={step} total={steps.length} onBack={() => setStep((s) => Math.max(0, s - 1))}>
        {step < last ? (
          <button type="button" onClick={() => setStep((s) => s + 1)} disabled={!canGo(step + 1)} className={NEXT_BTN}>
            {step === 2 && p.pending ? "Review & sign" : "Next"} <IconArrowRight className="size-4" />
          </button>
        ) : p.pending ? (
          <button
            type="button"
            onClick={submit}
            disabled={!decisionReady}
            className={`inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-[15px] font-medium text-white disabled:opacity-40 ${choice === "reject" ? "bg-danger hover:bg-red-700" : choice === "flag" ? "bg-ink hover:bg-ink/85" : "bg-[#1F5B3A] hover:bg-primary"}`}
          >
            <IconSignature className="size-4" /> Sign · {chosen?.label}
          </button>
        ) : (
          <Link href={p.back.href} className={NEXT_BTN}>
            Done
          </Link>
        )}
      </StepBar>
    </>
  );
}

