"use client";

/**
 * Shared pieces of a stepped, full-page flow (inspection review, transporter
 * pickup): the numbered step bar, a step heading, and the sticky Back / Next bar.
 */
import { IconArrowLeft, IconCheck } from "@tabler/icons-react";
import { Card } from "@/components/ui";

export type StepDef = { label: string; hint: string };

export function Stepper({ steps, step, canGo, onStep }: { steps: StepDef[]; step: number; canGo: (i: number) => boolean; onStep: (i: number) => void }) {
  const cols = steps.length === 4 ? "md:grid-cols-4" : steps.length === 3 ? "md:grid-cols-3" : "md:grid-cols-5";
  return (
    <Card className="px-3 py-3 sm:px-5">
      <ol className={`grid grid-cols-2 gap-2 ${cols}`}>
        {steps.map((s, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <li key={s.label}>
              <button
                type="button"
                disabled={!canGo(i)}
                onClick={() => onStep(i)}
                aria-current={active ? "step" : undefined}
                className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${active ? "bg-primary-soft" : "hover:bg-page"}`}
              >
                <span className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold ${active ? "bg-[#1F5B3A] text-white" : done ? "bg-[#1F5B3A]/15 text-[#1F5B3A]" : "bg-gray-100 text-ink/55"}`}>
                  {done ? <IconCheck className="size-4" stroke={3} /> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className={`block truncate text-[15px] ${active ? "font-semibold text-ink" : "font-medium text-ink/75"}`}>{s.label}</span>
                  <span className="hidden truncate text-xs text-ink/55 sm:block">{s.hint}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

export function StepTitle({ n, title, text }: { n: number; title: string; text: string }) {
  return (
    <div className="mb-6">
      <p className="text-[13px] font-medium tracking-wide text-ink/50 uppercase">Step {n}</p>
      <h2 className="mt-1 font-sans text-xl font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-ink/65">{text}</p>
    </div>
  );
}

/** Sticky bottom bar: Back on the left, "Step x of y" in the middle, the forward action on the right. */
export function StepBar({ step, total, onBack, children }: { step: number; total: number; onBack: () => void; children: React.ReactNode }) {
  return (
    <div className="sticky bottom-3 z-10">
      <Card className="flex items-center justify-between gap-3 px-4 py-3 shadow-[0_8px_30px_rgba(17,24,39,0.10)] sm:px-5">
        <button type="button" onClick={onBack} disabled={step === 0} className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-5 py-2.5 text-[15px] font-medium hover:bg-page disabled:invisible">
          <IconArrowLeft className="size-4" /> Back
        </button>
        <span className="hidden text-sm text-ink/55 sm:block">
          Step {step + 1} of {total}
        </span>
        {children}
      </Card>
    </div>
  );
}

/** Label / value row inside a bordered summary box. */
export function SummaryRow({ k, v, last = false }: { k: string; v: React.ReactNode; last?: boolean }) {
  return (
    <div className={`grid gap-1 px-4 py-3 text-sm sm:grid-cols-[180px_1fr] sm:gap-4 ${last ? "" : "border-b border-gray-100"}`}>
      <span className="text-ink/55">{k}</span>
      <span className="font-medium">{v}</span>
    </div>
  );
}

export const NEXT_BTN = "inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-6 py-2.5 text-[15px] font-medium text-white hover:bg-primary disabled:opacity-40";
