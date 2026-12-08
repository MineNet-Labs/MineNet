"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { IconMenu2, IconX } from "@tabler/icons-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { WalletButton } from "@/components/wallet/ConnectWallet";

export type NavLink = { label: string; href: string };

/**
 * Which nav link a home-page section belongs to. Sections between two links
 * (ecosystem, FAQ) keep the previous one lit; the footer is Contact.
 */
const SECTION_LINK: [string, string][] = [
  ["home", "/#home"],
  ["about", "/#about"],
  ["how-it-works", "/#how-it-works"],
  ["contact", "/#contact"],
];

/**
 * The landing header. At the top of the page it is a plain full-width bar; once
 * the reader scrolls it morphs into a floating frosted pill. A progress line
 * runs along the top edge, and a pill slides under the link of the section
 * being read (scroll-spy).
 */
export function LandingNav({
  nav,
  onJump,
  onConnected,
}: {
  nav: NavLink[];
  onJump: (e: React.MouseEvent, href: string) => void;
  onConnected: (address?: string) => void;
}) {
  const path = usePathname();
  const onHome = path === "/";
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [section, setSection] = useState("/#home");
  const [open, setOpen] = useState(false);

  // One rAF-throttled scroll handler drives the morph, the progress line and the scroll-spy.
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrolled(y > 24);
      setProgress(max > 0 ? Math.min(1, y / max) : 0);
      if (!onHome) return;
      // The section whose top has passed a line a third of the way down the screen.
      const line = window.innerHeight * 0.35;
      let current = "/#home";
      for (const [id, href] of SECTION_LINK) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = href;
      }
      if (max - y < 4) current = "/#contact"; // the footer is short: the very bottom counts as Contact
      setSection(current);
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [onHome]);

  // Off the home page, the link whose page this is (Marketplace, Jobs…); on it, the section being read.
  const activeHref = onHome
    ? section
    : (nav.find((n) => !n.href.startsWith("/#") && path.startsWith(n.href))
        ?.href ?? "");

  // The sliding pill: measured from the active link (layout offsets, so the page zoom doesn't matter).
  const navRef = useRef<HTMLElement>(null);
  const links = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [pill, setPill] = useState<{ left: number; width: number } | null>(
    null,
  );
  useLayoutEffect(() => {
    const el = links.current[activeHref];
    setPill(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
  }, [activeHref, scrolled]);

  const jump = (e: React.MouseEvent, href: string) => {
    setOpen(false);
    onJump(e, href);
  };

  return (
    <>
      {/* Reading progress */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px]"
      >
        <div
          className="h-full origin-left bg-gradient-to-r from-[#1F5B3A] via-[#2f8f63] to-[#d0751a] transition-transform duration-150 ease-out motion-reduce:transition-none"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      <header
        className={`sticky top-0 z-40 transition-[padding] duration-500 ease-out motion-reduce:transition-none ${scrolled ? "px-3 pt-3" : "px-0 pt-0"}`}
      >
        <div
          className={`mx-auto flex items-center justify-between gap-4 transition-all duration-500 ease-out motion-reduce:transition-none ${
            scrolled
              ? "max-w-[1060px] rounded-full border border-white/80 bg-white/80 py-2 pr-2 pl-3 shadow-[0_10px_34px_rgba(17,24,39,0.10)] backdrop-blur-xl"
              : "max-w-[1600px] border border-transparent bg-transparent px-6 py-3 lg:px-12"
          }`}
        >
          <Link
            href="/"
            onClick={(e) => jump(e, "/#home")}
            aria-label="MineNet home"
            className="flex shrink-0 items-center"
          >
            {scrolled ? (
              <span className="grid size-10 animate-[minenet-pop_0.25s_ease-out] place-items-center rounded-full bg-primary-soft/70">
                <BrandLogo variant="mark" height={24} />
              </span>
            ) : (
              <BrandLogo height={42} priority />
            )}
          </Link>

          <nav
            ref={navRef}
            aria-label="Main"
            className="relative hidden items-center md:flex"
          >
            {pill && (
              <span
                aria-hidden
                className="absolute inset-y-0 rounded-full bg-primary-soft transition-all duration-300 ease-out motion-reduce:transition-none"
                style={{ left: pill.left, width: pill.width }}
              >
                <span className="absolute -bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-[#1F5B3A]" />
              </span>
            )}
            {nav.map((n) => {
              const on = n.href === activeHref;
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  ref={(el) => {
                    links.current[n.href] = el;
                  }}
                  onClick={(e) => jump(e, n.href)}
                  aria-current={on ? "true" : undefined}
                  className={`relative rounded-full px-4 py-2 text-[15px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#1F5B3A]/35 ${on ? "font-medium text-[#1F5B3A]" : "text-ink/70 hover:text-ink"}`}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <WalletButton onConnected={onConnected} />
            {nav.length > 0 && (
              <button
                onClick={() => setOpen((o) => !o)}
                aria-label={open ? "Close menu" : "Open menu"}
                aria-expanded={open}
                className="grid size-10 place-items-center rounded-full hover:bg-white/80 md:hidden"
              >
                {open ? <IconX /> : <IconMenu2 />}
              </button>
            )}
          </div>
        </div>

        {open && nav.length > 0 && (
          <nav
            aria-label="Main"
            className="mx-3 mt-2 animate-[minenet-pop_0.18s_ease-out] rounded-3xl border border-gray-100 bg-white/95 p-2 shadow-[0_16px_40px_rgba(17,24,39,0.12)] backdrop-blur md:hidden"
          >
            {nav.map((n) => {
              const on = n.href === activeHref;
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={(e) => jump(e, n.href)}
                  className={`flex items-center justify-between rounded-2xl px-4 py-3 text-[15px] ${on ? "bg-primary-soft font-medium text-[#1F5B3A]" : "text-ink/80 hover:bg-page"}`}
                >
                  {n.label}
                  {on && (
                    <span className="size-1.5 rounded-full bg-[#1F5B3A]" />
                  )}
                </Link>
              );
            })}
          </nav>
        )}
      </header>
    </>
  );
}
