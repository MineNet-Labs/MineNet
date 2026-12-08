"use client";

import { useSyncExternalStore } from "react";
import { IconCircleCheck, IconExternalLink, IconInfoCircle, IconAlertTriangle, IconX } from "@tabler/icons-react";

/** An optional link shown in the toast, e.g. the transaction on Basescan. */
export type ToastLink = { href: string; label: string };
type Toast = { id: number; text: string; tone: "success" | "info" | "error"; link?: ToastLink };
let toasts: Toast[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/**
 * Show a short confirmation, e.g. toast("Lot LOT-00125 created"). With a link
 * (e.g. the transaction on Basescan) it stays longer, so there is time to open it.
 * @returns The toast id, for dismissToast.
 */
export function toast(text: string, tone: Toast["tone"] = "success", link?: ToastLink) {
  const id = Date.now() + Math.random();
  toasts = [...toasts, { id, text, tone, link }];
  emit();
  setTimeout(() => dismiss(id), link ? 10000 : tone === "error" ? 6000 : 3500);
  return id;
}

/** Remove a toast early (e.g. "waiting for confirmation" once it is confirmed). */
export const dismissToast = (id: number) => dismiss(id);

function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

const icons = { success: IconCircleCheck, info: IconInfoCircle, error: IconAlertTriangle };
const colors = { success: "text-[#1F5B3A]", info: "text-[#2563eb]", error: "text-danger" };
const empty: Toast[] = [];

export function Toaster() {
  const list = useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => toasts,
    () => empty,
  );
  return (
    <div aria-live="polite" className="pointer-events-none fixed top-6 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2">
      {list.map((t) => {
        const Icon = icons[t.tone];
        return (
          <div
            key={t.id}
            className="pointer-events-auto flex max-w-[min(92vw,560px)] items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm font-medium shadow-[0_10px_30px_rgba(17,24,39,0.15)]"
          >
            <Icon className={`size-5 shrink-0 ${colors[t.tone]}`} />
            <span className="min-w-0">{t.text}</span>
            {t.link && (
              <a href={t.link.href} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-[#1F5B3A] hover:underline">
                {t.link.label} <IconExternalLink className="size-3.5" />
              </a>
            )}
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="ml-2 text-ink/40 hover:text-ink">
              <IconX className="size-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
