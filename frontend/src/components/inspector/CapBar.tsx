import { fmtKg } from "@/lib/data";
import type { CapUse } from "@/lib/inspector";

/**
 * Licensed ceiling as a bar: official (inspected) output solid, pending
 * output hatched on top, with ticks at the 80% warning and 100% limit.
 */
export function CapBar({ cap, label, compact = false }: { cap: CapUse; label?: React.ReactNode; compact?: boolean }) {
  const official = Math.min(100, cap.pct);
  const pending = Math.min(100 - official, cap.pendingPct);
  const color = cap.pct >= 100 ? "#dc2626" : cap.pct >= 80 ? "#F08A2C" : "#1F5B3A";
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate font-medium">{label ?? cap.mineral}</span>
        <span className="shrink-0 text-ink/70">
          <b className="font-semibold text-ink">{Math.round(cap.pct)}%</b> · {fmtKg(cap.official)} of {fmtKg(cap.ceiling)}
        </span>
      </div>
      <div className={`relative mt-2 w-full overflow-hidden rounded-full bg-gray-100 ${compact ? "h-2" : "h-3"}`} role="meter" aria-valuemin={0} aria-valuemax={cap.ceiling} aria-valuenow={cap.official} aria-label={`${cap.mineral} extraction cap`}>
        <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${official}%`, background: color }} />
        {pending > 0 && (
          <span
            className="absolute inset-y-0"
            style={{ left: `${official}%`, width: `${pending}%`, background: "repeating-linear-gradient(135deg, rgba(240,138,44,.55) 0 4px, rgba(240,138,44,.2) 4px 8px)" }}
          />
        )}
        <span className="absolute inset-y-0 left-[80%] w-px bg-ink/30" aria-hidden />
      </div>
      {!compact && (
        <p className="mt-1.5 flex justify-between text-xs text-ink/60">
          <span>{cap.pending > 0 ? `+${fmtKg(cap.pending)} pending inspection` : "Nothing pending"}</span>
          <span>{fmtKg(cap.remaining)} left</span>
        </p>
      )}
    </div>
  );
}
