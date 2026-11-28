"use client";

import { Children, isValidElement, useLayoutEffect, useRef, useState } from "react";

type El = React.ReactElement<{ className?: string; children?: React.ReactNode }>;
const asCards = (el: React.ReactNode) => (isValidElement(el) && el.type === "div" ? Children.toArray((el as El).props.children) : null);

/** from/to: column indexes; k: how many trailing cards of `from` move to the end of `to`. */
type Plan = { phase: "measure" | "check" | "done"; from: number; to: number; k: number; gap: number; below: boolean };
const FRESH: Plan = { phase: "measure", from: -1, to: -1, k: 0, gap: 0, below: false };

/**
 * Columns side by side, packed so neither leaves empty space beside the
 * other: when the narrow column runs longer, its last cards move to the
 * end of the wide column (they simply become wider). The move is kept only
 * if it really evens the columns out. Below the breakpoint they stack.
 * A column written as a plain <div> of cards can give up cards.
 */
export function Split({ cols, children, className = "" }: { cols: string; children: React.ReactNode; className?: string }) {
  const columns = Children.toArray(children);
  const grid = useRef<HTMLDivElement>(null);
  const [plan, setPlan] = useState<Plan>(FRESH);
  const seen = useRef(new WeakMap<Element, number>());
  const width = useRef(0);
  const seeded = useRef<Plan | null>(null);
  const measured = useRef(new WeakMap<Element, number>());

  const cells = (el: HTMLElement) => [...el.children].flatMap((k) => (k.children.length ? [...k.children] : [k]));
  const spread = (el: HTMLElement) => {
    const kids = [...el.children] as HTMLElement[];
    const b = kids.map((k) => k.offsetTop + k.offsetHeight);
    return Math.max(...b) - Math.min(...b);
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps -- steps through measure → check → done
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    if (plan.phase === "done") {
      if (seeded.current !== plan) {
        // Something grew while we were deciding (a chart loading): decide again.
        const toCol = plan.k && !plan.below ? el.children[plan.to] : null;
        const stale = cells(el).some((c) => {
          if (toCol && c.parentElement === toCol && [...toCol.children].indexOf(c) >= toCol.children.length - plan.k) return false;
          const h = measured.current.get(c);
          return h !== undefined && Math.abs(h - (c as HTMLElement).offsetHeight) > 2;
        });
        if (stale) return setPlan(FRESH);
        seeded.current = plan;
        cells(el).forEach((c) => seen.current.set(c, (c as HTMLElement).offsetHeight));
        width.current = el.offsetWidth;
      }
      return;
    }
    if (plan.phase === "check") {
      // Keep the move only if it at least halves the difference.
      return setPlan(spread(el) < plan.gap / 2 ? { ...plan, phase: "done" } : { ...FRESH, phase: "done" });
    }
    const kids = [...el.children] as HTMLElement[];
    width.current = el.offsetWidth;
    measured.current = new WeakMap();
    cells(el).forEach((c) => measured.current.set(c, (c as HTMLElement).offsetHeight));
    const sideBySide = kids.length >= 2 && kids.every((k) => Math.abs(k.offsetTop - kids[0].offsetTop) <= 4);
    if (!sideBySide) return setPlan({ ...FRESH, phase: "done" });
    const bottoms = kids.map((k) => k.offsetTop + k.offsetHeight);
    const from = bottoms.indexOf(Math.max(...bottoms));
    const to = bottoms.indexOf(Math.min(...bottoms));
    const gap = bottoms[from] - bottoms[to];
    const col = kids[from];
    if (gap < 24 || !asCards(columns[from]) || col.children.length < 2) return setPlan({ ...FRESH, phase: "done" });
    // A narrow column gives its last cards to the wide one; a wide column's
    // last cards move to full width under the columns (never into a narrow one).
    const below = col.offsetWidth > kids[to].offsetWidth;
    // Move the trailing cards that best even out the two columns (20px between cards).
    let k = 0;
    let best = gap;
    let moved = 0;
    for (let n = 1; n < col.children.length; n++) {
      moved += (col.children[col.children.length - n] as HTMLElement).offsetHeight + 20;
      const diff = Math.abs(gap - (below ? moved : 2 * moved));
      if (diff < best) {
        best = diff;
        k = n;
      }
    }
    setPlan(k ? { phase: "check", from, to, k, gap, below } : { ...FRESH, phase: "done" });
  });

  // A real change (new width, a card growing or shrinking) packs again.
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      let changed = false;
      for (const e of entries) {
        const t = e.target as HTMLElement;
        if (t === el) {
          if (width.current && Math.abs(width.current - el.offsetWidth) > 2) changed = true;
          continue;
        }
        const prev = seen.current.get(t);
        seen.current.set(t, t.offsetHeight);
        if (prev !== undefined && Math.abs(prev - t.offsetHeight) > 2) changed = true;
      }
      if (changed) setPlan(FRESH);
    });
    cells(el).forEach((c) => ro.observe(c));
    ro.observe(el);
    return () => ro.disconnect();
  });

  const movedCards = plan.k ? asCards(columns[plan.from])!.slice(-plan.k) : [];
  const shown = columns.map((c, i) => {
    if (!plan.k || (i !== plan.from && (plan.below || i !== plan.to))) return c;
    const cards = asCards(c);
    if (i === plan.from) return <div key={(c as El).key ?? i} className={(c as El).props.className}>{cards!.slice(0, -plan.k)}</div>;
    return cards ? (
      <div key={(c as El).key ?? i} className={(c as El).props.className}>{[...cards, ...movedCards]}</div>
    ) : (
      <div key={i} className="min-w-0 space-y-5">{c}{movedCards}</div>
    );
  });

  return (
    <>
      <div ref={grid} className={`grid items-start gap-5 ${cols} ${className}`}>{shown}</div>
      {plan.below && movedCards.length > 0 && <div className="space-y-5">{movedCards}</div>}
    </>
  );
}
