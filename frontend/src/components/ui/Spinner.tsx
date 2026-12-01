"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";

/**
 * MineNet spinner: the pin mark held still in the middle, a green arc and a
 * shorter orange arc turning around it at different speeds.
 */
export function BrandSpinner({ size = 64, label = "Loading…" }: { size?: number; label?: string }) {
  return (
    <span role="status" aria-live="polite" className="inline-flex flex-col items-center gap-3">
      <span className="relative grid place-items-center" style={{ width: size, height: size }}>
        <svg viewBox="0 0 64 64" className="absolute inset-0 size-full" aria-hidden>
          <circle cx="32" cy="32" r="28" fill="none" stroke="#1F5B3A" strokeOpacity="0.1" strokeWidth="4" />
        </svg>
        <svg viewBox="0 0 64 64" className="absolute inset-0 size-full animate-[spin_0.9s_linear_infinite]" aria-hidden>
          <circle cx="32" cy="32" r="28" fill="none" stroke="#1F5B3A" strokeWidth="4" strokeLinecap="round" strokeDasharray="56 120" />
        </svg>
        <svg viewBox="0 0 64 64" className="absolute inset-0 size-full animate-[spin_1.6s_linear_infinite_reverse]" aria-hidden>
          <circle cx="32" cy="32" r="21" fill="none" stroke="#d0751a" strokeWidth="3" strokeLinecap="round" strokeDasharray="22 110" />
        </svg>
        <span className="animate-[minenet-breathe_1.8s_ease-in-out_infinite]">
          <BrandLogo variant="mark" height={Math.round(size * 0.34)} />
        </span>
      </span>
      {label && <span className="text-sm font-medium text-ink/55">{label}</span>}
    </span>
  );
}

/** Centred spinner for a page's loading state (loading.tsx). Hidden while the route indicator below is already showing one. */
export function PageSpinner() {
  return (
    <div className="page-spinner grid min-h-[60vh] place-items-center" aria-busy="true">
      <BrandSpinner />
    </div>
  );
}

/** Signed-in workspaces. The public pages (landing, register, jobs, market, verify) navigate without the spinner. */
const PORTALS = ["/miner", "/admin", "/compliance", "/customs", "/inspector", "/insurer", "/regulator", "/supply", "/trade", "/transporter", "/warehouse"];
const inPortal = (path: string) => PORTALS.some((p) => path === p || path.startsWith(`${p}/`));

function RouteProgressInner() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [pending, setPending] = useState(false);
  const [show, setShow] = useState(false);

  // Start on an internal link click that leads to another page.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // same page or a #hash
      if (!inPortal(location.pathname) || !inPortal(url.pathname)) return; // public pages: no spinner
      setPending(true);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // Done when the new page's address lands.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address change is the external signal
    setPending(false);
  }, [pathname, search]);

  // Fast switches show nothing; slower ones get the bar, then the spinner. Never stuck for more than 12 s.
  useEffect(() => {
    if (!pending) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- mirrors `pending`
      setShow(false);
      return;
    }
    const t = setTimeout(() => setShow(true), 150);
    const giveUp = setTimeout(() => setPending(false), 12000);
    return () => (clearTimeout(t), clearTimeout(giveUp));
  }, [pending]);

  useEffect(() => {
    document.documentElement.toggleAttribute("data-route-loading", show);
  }, [show]);

  if (!show) return null;
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] overflow-hidden bg-[#1F5B3A]/10">
        <div className="h-full w-1/3 animate-[minenet-progress_1.1s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-[#1F5B3A] via-[#2f8f63] to-[#d0751a]" />
      </div>
      <div className="pointer-events-none fixed inset-0 z-[55] grid place-items-center">
        <div className="animate-[minenet-pop_0.2s_ease-out] rounded-3xl border border-gray-100 bg-white/90 px-8 py-6 shadow-[0_20px_60px_rgba(17,24,39,0.12)] backdrop-blur">
          <BrandSpinner />
        </div>
      </div>
    </>
  );
}

/** Top bar + spinner while the app moves to another page. Mounted once in the root layout. */
export function RouteProgress() {
  return (
    <Suspense>
      <RouteProgressInner />
    </Suspense>
  );
}
