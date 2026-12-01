"use client";

// The sidebar's search box is the only search in a portal. Each portal's topbar
// registers how its records are searched; the sidebar (and the phone menu) read
// it here, so the search logic stays with the portal that owns the data.
import { useSyncExternalStore } from "react";
import type { Icon as TablerIcon } from "@tabler/icons-react";

export type SearchHit = { icon?: TablerIcon; label: string; sub?: string; href: string };
export type PortalSearch = {
  /** Placeholder for the search box. */
  hint: string;
  /** Matching records, best first; or a single page to open for the query. */
  find: (q: string) => SearchHit[] | string;
};

const registry = new Map<string, PortalSearch>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function registerSearch(home: string, search: PortalSearch) {
  registry.set(home, search);
  emit();
  return () => {
    if (registry.get(home) === search) {
      registry.delete(home);
      emit();
    }
  };
}

const subscribe = (fn: () => void) => (listeners.add(fn), () => listeners.delete(fn));
export const usePortalSearch = (home: string) => useSyncExternalStore(subscribe, () => registry.get(home), () => undefined);

/** Normalises either kind of answer into a list of hits. */
export function hitsFor(search: PortalSearch | undefined, q: string): SearchHit[] {
  const t = q.trim();
  if (!search || t.length < 2) return [];
  const r = search.find(t);
  return typeof r === "string" ? [{ label: `Search records for “${t}”`, href: r }] : r.slice(0, 6);
}
