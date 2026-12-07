import Image from "next/image";
import Link from "next/link";
import { PHOTOS, mineralPhoto } from "@/lib/images";
import {
  IconArrowDown as ArrowDown,
  IconArrowRight as ArrowRight,
  IconArrowUp as ArrowUp,
  type Icon as TablerIcon,
} from "@tabler/icons-react";
import { Sparkline } from "./charts";

// Interactive pieces live in client files; re-exported here for one import path.
export { DateRange, FilterSelect, MiniSelect, RowMenu, Popover, MenuItem } from "./Dropdown";
export { Pagination, usePaged } from "./Pagination";
export { Modal, Field, inputClass, SubmitButton, CancelButton, formValues } from "./Modal";
export { toast } from "./Toast";

/* ------------------------------------------------------------------ tones */

export type Tone = "orange" | "green" | "violet" | "gray";

export const toneStyles: Record<Tone, { chip: string; icon: string; line: string }> = {
  orange: { chip: "bg-accent-soft", icon: "text-accent", line: "#F0913F" },
  green: { chip: "bg-primary-soft", icon: "text-[#1F5B3A]", line: "#1F5B3A" },
  violet: { chip: "bg-violet-soft", icon: "text-violet", line: "#8B7CF6" },
  gray: { chip: "bg-gray-100", icon: "text-gray-500", line: "#8B8FB8" },
};

/* ------------------------------------------------------------------- card */

export function Card({
  children,
  className = "",
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`min-w-0 scroll-mt-20 rounded-2xl border border-gray-100 bg-white ${className}`}>
      {children}
    </section>
  );
}

export function CardTitle({
  icon: Icon,
  iconClass = "text-[#1F5B3A]",
  children,
  action,
}: {
  icon?: TablerIcon;
  iconClass?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h3 className="flex items-center gap-2.5 font-sans text-base font-semibold">
        {Icon && <Icon className={`size-5 ${iconClass}`} strokeWidth={2.2} />}
        {children}
      </h3>
      {action}
    </div>
  );
}

export function ViewAll({ href, label = "View All" }: { href: string; label?: string }) {
  return (
    <Link href={href} className="flex items-center gap-1 text-sm font-medium text-[#1F5B3A] hover:underline">
      {label} <ArrowRight className="size-4" />
    </Link>
  );
}

/* ------------------------------------------------------------- stat card */

export function StatCard({
  icon: Icon,
  tone,
  label,
  value,
  delta,
  deltaDir = "up",
  deltaClass,
  note = "this month",
  spark,
  sparkTone,
}: {
  icon: TablerIcon;
  tone: Tone;
  label: string;
  value: React.ReactNode;
  delta?: React.ReactNode;
  deltaDir?: "up" | "down" | "none";
  deltaClass?: string;
  note?: string;
  /** Recorded trend; the sparkline only shows when there are at least two points. */
  spark?: number[];
  sparkTone?: Tone;
}) {
  const t = toneStyles[tone];
  const Arrow = deltaDir === "down" ? ArrowDown : ArrowUp;
  const dClass = deltaClass ?? (deltaDir === "down" ? "text-accent" : "text-[#1F5B3A]");
  // KPI tile from the landing-page previews: tone-coloured outline, tinted icon square.
  return (
    <section className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border-[1.5px] bg-white p-4 lg:p-5" style={{ borderColor: t.line }}>
      <div className="flex items-start justify-between gap-3">
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${t.chip}`}>
          <Icon className={`size-5 ${t.icon}`} strokeWidth={1.9} />
        </span>
        {spark && spark.length > 1 && (
          <div className="-mt-1 -mr-1 shrink-0">
            <Sparkline values={spark} color={toneStyles[sparkTone ?? tone].line} width={72} height={36} />
          </div>
        )}
      </div>
      <p className="mt-3 font-heading text-[26px] leading-none font-bold whitespace-nowrap text-ink">{value}</p>
      <p className="mt-1.5 text-sm leading-snug text-ink/55">{label}</p>
      {delta !== undefined && (
        <p className={`mt-auto flex flex-wrap items-center gap-x-1 pt-2 text-xs ${dClass}`}>
          {deltaDir !== "none" && <Arrow className="size-3.5 shrink-0" strokeWidth={2.5} />}
          {delta && <span>{delta}</span>}
          <span className="text-ink/50">{note}</span>
        </p>
      )}
    </section>
  );
}

/* --------------------------------------------------------------- badges */

const badgeStyles = {
  success: "bg-success-soft text-[#1F6B3A]",
  pending: "bg-accent-soft text-accent",
  danger: "bg-danger-soft text-danger",
  neutral: "bg-gray-100 text-gray-500",
  info: "bg-violet-soft text-violet",
  blue: "bg-[#e8f1fd] text-[#2563eb]",
} as const;

export type BadgeTone = keyof typeof badgeStyles;

export function StatusBadge({
  tone,
  children,
  dot = true,
  icon: Icon,
}: {
  tone: BadgeTone;
  children: React.ReactNode;
  dot?: boolean;
  icon?: TablerIcon;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-medium whitespace-nowrap ${badgeStyles[tone]}`}
    >
      {Icon ? <Icon className="size-4" strokeWidth={2.2} /> : dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

/** Maps common status words to badge tones. */
export function statusTone(status: string): BadgeTone {
  const s = status.toLowerCase();
  if (["verified", "approved", "active", "completed", "operational", "received", "paid", "accepted", "sold"].includes(s)) return "success";
  if (["rejected", "failed", "closed", "declined", "expired"].includes(s)) return "danger";
  if (["processing", "scheduled", "sent"].includes(s)) return "blue";
  if (["withdrawn"].includes(s)) return "neutral";
  return "pending";
}

/* -------------------------------------------------------------- buttons */

export function PrimaryButton({
  children,
  icon: Icon,
  tone = "green",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: TablerIcon;
  tone?: "green" | "orange";
}) {
  // One approved green for every primary action (tone kept for old call sites).
  void tone;
  const bg = "bg-[#1F5B3A] hover:bg-primary";
  return (
    <button
      className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-white transition-colors ${bg} ${className}`}
      {...props}
    >
      {Icon && <Icon className="size-[18px]" strokeWidth={2.2} />}
      {children}
    </button>
  );
}

/* ---------------------------------------------------------- page header */

/** First name for greetings, skipping titles such as "Eng." or "Dr.". */
export const firstName = (name: string) => name.split(" ").find((w) => w && !w.endsWith(".")) ?? name;


export function PageHeader({
  title,
  subtitle,
  crumb,
  actions,
}: {
  title: string;
  subtitle: string;
  crumb?: { icon: TablerIcon; label: string };
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
      <div className="min-w-0">
        {crumb && (
          <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-[#1F5B3A]">
            <crumb.icon className="size-3.5" strokeWidth={2.2} />
            {crumb.label}
          </p>
        )}
        <h1 className="text-[26px] leading-tight lg:text-[30px]">{title}</h1>
        <p className="mt-1 text-[15px] text-ink/55">{subtitle}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

/* ---------------------------------------------------------- thumbnails */

/** Small round photo of a mineral. */
export function MineralThumb({ size = 32, mineral = "Gold" }: { size?: number; mineral?: string }) {
  return <Image src={mineralPhoto(mineral, 120)} alt={mineral} width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
}

/** Small photo of a mine site. */
export function SiteThumb({ className = "h-8 w-12" }: { className?: string }) {
  return <Image src={PHOTOS.site} alt="" width={96} height={64} className={`shrink-0 rounded-md object-cover ${className}`} />;
}

export function Initials({ name, className = "" }: { name: string; className?: string }) {
  const init = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span className={`grid size-7 shrink-0 place-items-center rounded-full bg-violet-soft text-[11px] font-medium text-violet ${className}`}>
      {init}
    </span>
  );
}

/** Progress bar used in "Top Mineral Types". */
export function Bar({ value, color }: { value: number; color: string }) {
  return (
    <div className="h-1.5 w-full rounded-full bg-gray-100">
      <div className="h-full rounded-full" style={{ width: `${Math.min(100, value)}%`, background: color }} />
    </div>
  );
}

/** Empty-state row/card text. */
export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-6 py-10 text-center text-sm text-ink/60">{children}</p>;
}
