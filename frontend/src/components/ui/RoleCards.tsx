"use client";

/**
 * Work-queue cards for the verifier portals (inspector, customs), after the
 * AgriHash inspector and customs workspaces.
 *
 * One visual system:
 * - every card is a `Panel`: same header (icon, title, count, link), same
 *   padding; grid rows stretch their cards, so a row ends level;
 * - green is the only brand colour (icons, actions); colour otherwise means
 *   something: orange = waiting on you, red = blocked or late. Everything
 *   else is ink and grey.
 */
import Link from "next/link";
import { IconAlertTriangle, IconArrowRight, IconChevronRight, IconCircleCheck, IconLoader2, IconPlayerPause } from "@tabler/icons-react";
import { Card } from "@/components/ui";
import { shortHash } from "@/lib/inspector";

type TablerIcon = typeof IconAlertTriangle;

/** Horizontal padding shared by every panel header, row and footer. */
const PX = "px-5";

/* ----------------------------------------------------------------- panel */

export function Panel({
  icon: Icon,
  title,
  count,
  urgent = false,
  href,
  hrefLabel = "View all",
  footer,
  className = "",
  children,
}: {
  icon: TablerIcon;
  title: string;
  /** Number of open items, shown beside the title. */
  count?: number;
  /** Draws the count in red: something here is late or blocking. */
  urgent?: boolean;
  href?: string;
  hrefLabel?: string;
  footer?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className={`flex flex-col ${className}`}>
      <header className={`flex h-14 shrink-0 items-center gap-2.5 border-b border-gray-100 ${PX}`}>
        <Icon className="size-5 shrink-0 text-[#1F5B3A]" strokeWidth={2} />
        <h3 className="truncate font-sans text-base font-semibold">{title}</h3>
        {count !== undefined && count > 0 && (
          <span className={`grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs font-semibold ${urgent ? "bg-danger text-white" : "bg-gray-100 text-ink/70"}`}>{count}</span>
        )}
        {href && (
          <Link href={href} className="ml-auto flex shrink-0 items-center gap-1 text-sm font-medium text-[#1F5B3A] hover:underline">
            {hrefLabel} <IconArrowRight className="size-4" />
          </Link>
        )}
      </header>
      <div className="min-h-0 flex-1">{children}</div>
      {footer && <div className={`border-t border-gray-100 py-3 text-sm text-ink/60 ${PX}`}>{footer}</div>}
    </Card>
  );
}

/** "+3 more" footer linking to the full list. */
export function MoreLink({ n, href }: { n: number; href: string }) {
  if (n <= 0) return null;
  return (
    <Link href={href} className="font-medium text-ink/60 hover:text-[#1F5B3A]">
      +{n} more
    </Link>
  );
}

export function PanelEmpty({ children }: { children: React.ReactNode }) {
  return <p className={`py-10 text-center text-sm text-ink/55 ${PX}`}>{children}</p>;
}

/* -------------------------------------------------------------- KPI tile */

/**
 * A count with its label above and one line of context below. Icons are
 * all green; only `alert` adds colour (red context line).
 */
export function KpiTile({
  icon: Icon,
  label,
  value,
  hint,
  alert = false,
  href,
}: {
  icon: TablerIcon;
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  alert?: boolean;
  href?: string;
}) {
  // KPI tile from the landing-page previews: outlined, tinted icon square, number, label.
  const body = (
    <>
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${alert ? "bg-danger-soft" : "bg-primary-soft"}`}>
        <Icon className={`size-5 ${alert ? "text-danger" : "text-[#1F5B3A]"}`} strokeWidth={2} />
      </span>
      <span className="mt-3 block font-heading text-[28px] leading-none font-bold tabular-nums">{value}</span>
      <span className="mt-1.5 text-sm text-ink/55">{label}</span>
      <p className={`mt-auto flex items-center gap-1.5 pt-2 text-xs ${alert ? "font-medium text-danger" : "text-ink/50"}`}>
        {alert && <span className="size-1.5 shrink-0 rounded-full bg-danger" />}
        <span className="truncate">{hint || " "}</span>
      </p>
    </>
  );
  const cls = "flex flex-1 flex-col p-4 lg:p-5";
  return (
    <section className={`flex min-w-0 flex-col rounded-2xl border-[1.5px] bg-white ${alert ? "border-danger/70" : "border-[#1F5B3A]/70"}`}>
      {href ? (
        <Link href={href} className={`${cls} rounded-2xl transition-colors hover:bg-[#f4f7f5]`}>
          {body}
        </Link>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </section>
  );
}

/** The KPI row: always four equal tiles (two on tablets, one on phones). */
export function KpiRow({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</div>;
}

/* ------------------------------------------------------- attention rows */

export interface AttentionItem {
  key: string;
  text: React.ReactNode;
  meta?: React.ReactNode;
  /** Deadline or status, right-aligned in a fixed-width column. */
  aside?: React.ReactNode;
  href: string;
}

/** Linked rows: text and meta on the left, a fixed-width status column, then a chevron. */
export function LinkRows({ items, max, empty }: { items: AttentionItem[]; max: number; empty: string }) {
  if (items.length === 0) return <PanelEmpty>{empty}</PanelEmpty>;
  return (
    <ul className="divide-y divide-gray-100">
      {items.slice(0, max).map((t) => (
        <li key={t.key}>
          <Link href={t.href} className={`flex min-h-[64px] items-center gap-4 py-3 transition-colors hover:bg-page/60 ${PX}`}>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-medium">{t.text}</span>
              {t.meta && <span className="mt-0.5 block truncate text-sm text-ink/60">{t.meta}</span>}
            </span>
            {t.aside && <span className="hidden w-28 shrink-0 justify-end sm:flex">{t.aside}</span>}
            <IconChevronRight className="size-4 shrink-0 text-ink/35" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------ queue rows */

export interface QueueItem {
  key: string;
  title: React.ReactNode;
  /** Reference shown in mono under the title. */
  id?: string;
  meta?: React.ReactNode;
  /** Small tags under the meta line, e.g. "Royalty unpaid". */
  tags?: React.ReactNode;
  /** Status, right-aligned in a fixed-width column before the button. */
  status?: React.ReactNode;
  href: string;
  action?: string;
}

/** Rows waiting on a decision, each with the one button that opens it. Columns line up row to row. */
export function QueueRows({ items, max, empty }: { items: QueueItem[]; max: number; empty: string }) {
  if (items.length === 0) return <PanelEmpty>{empty}</PanelEmpty>;
  return (
    <ul className="divide-y divide-gray-100">
      {items.slice(0, max).map((q) => (
        <li key={q.key} className={`flex min-h-[72px] items-center gap-4 py-3 ${PX}`}>
          <div className="min-w-0 flex-1">
            <p className="flex min-w-0 items-baseline gap-2">
              <span className="truncate text-[15px] font-medium">{q.title}</span>
              {q.id && <span className="shrink-0 font-mono text-xs text-ink/50">{q.id}</span>}
            </p>
            {q.meta && <p className="mt-0.5 truncate text-sm text-ink/60">{q.meta}</p>}
            {q.tags && <div className="mt-1.5 flex flex-wrap gap-1.5">{q.tags}</div>}
          </div>
          {q.status && <div className="hidden w-36 shrink-0 justify-end md:flex">{q.status}</div>}
          <Link href={q.href} className="w-[84px] shrink-0 rounded-full bg-[#1F5B3A] py-2 text-center text-sm font-medium text-white transition-colors hover:bg-primary">
            {q.action ?? "Review"}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** A small row tag. Grey by default; red only for something that blocks. */
export function Tag({ blocking = false, children }: { blocking?: boolean; children: React.ReactNode }) {
  return (
    <span className={`rounded-md px-1.5 py-0.5 text-[12px] font-medium ${blocking ? "bg-danger-soft text-danger" : "bg-gray-100 text-ink/65"}`}>
      {children}
    </span>
  );
}

/* ------------------------------------------------------------- case card */

/**
 * One hold, flag or escalation. All cases share a grey border; `attention`
 * adds an orange (waiting on you) or red (blocked) bar on the left edge.
 */
export function CaseCard({
  title,
  id,
  badge,
  meta,
  hash,
  hashLabel = "Tx",
  attention,
  footer,
  children,
}: {
  title: React.ReactNode;
  id?: string;
  badge?: React.ReactNode;
  meta?: React.ReactNode;
  hash?: string;
  hashLabel?: string;
  attention?: "waiting" | "blocked";
  footer?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const bar = attention === "blocked" ? "before:bg-danger" : attention === "waiting" ? "before:bg-accent" : "before:bg-transparent";
  return (
    <article className={`relative min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white p-4 pl-5 before:absolute before:inset-y-0 before:left-0 before:w-1 ${bar}`}>
      <header className="flex items-start justify-between gap-3">
        <p className="flex min-w-0 flex-wrap items-baseline gap-x-2">
          <span className="text-[15px] font-medium">{title}</span>
          {id && <span className="font-mono text-xs text-ink/50">{id}</span>}
        </p>
        {badge && <span className="shrink-0">{badge}</span>}
      </header>
      {meta && <p className="mt-1 text-sm text-ink/60">{meta}</p>}
      {children && <div className="mt-2 text-sm">{children}</div>}
      {hash && (
        <p className="mt-2 font-mono text-xs text-ink/45">
          {hashLabel} {shortHash(hash)}
        </p>
      )}
      {footer && <div className="mt-3 flex flex-wrap items-center gap-2">{footer}</div>}
    </article>
  );
}

/* -------------------------------------------------------------- timeline */

export interface TimelineRow {
  key: string;
  text: React.ReactNode;
  when: React.ReactNode;
  /** ok: approved/cleared · warn: rejected/seized · hold: held or sent to an auditor. */
  tone: "ok" | "warn" | "hold";
  /** Transaction hash; "pending" shows the anchoring state. */
  tx?: string | "pending";
}

const MARK = {
  ok: { icon: IconCircleCheck, cls: "text-[#1F5B3A]" },
  warn: { icon: IconAlertTriangle, cls: "text-danger" },
  hold: { icon: IconPlayerPause, cls: "text-ink/45" },
} as const;

/** Recent decisions, newest first, each with its outcome mark and transaction. */
export function Timeline({ rows, empty }: { rows: TimelineRow[]; empty: string }) {
  if (rows.length === 0) return <PanelEmpty>{empty}</PanelEmpty>;
  return (
    <ol className="divide-y divide-gray-100">
      {rows.map((r) => {
        const { icon: Icon, cls } = MARK[r.tone];
        return (
          <li key={r.key} className={`flex min-h-[64px] items-center gap-3 py-3 ${PX}`}>
            <Icon className={`size-5 shrink-0 ${cls}`} strokeWidth={2} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-medium">{r.text}</p>
              <p className="mt-0.5 truncate text-sm text-ink/60">{r.when}</p>
            </div>
            {r.tx &&
              (r.tx === "pending" ? (
                <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-accent">
                  <IconLoader2 className="size-3.5 animate-spin" /> Anchoring
                </span>
              ) : (
                <span title={r.tx} className="shrink-0 font-mono text-xs text-ink/45">
                  {shortHash(r.tx)}
                </span>
              ))}
          </li>
        );
      })}
    </ol>
  );
}
