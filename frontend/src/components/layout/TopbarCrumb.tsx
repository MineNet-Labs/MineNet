"use client";

import { usePathname } from "next/navigation";
import { IconChevronRight, IconLayoutSidebar } from "@tabler/icons-react";
import { MobileNav } from "./MobileNav";
import { SIDEBAR_TOGGLE, crumbFor, navFor, type NavItem } from "./Sidebar";
import { useMe } from "@/lib/store";

/** Left side of every portal topbar: sidebar toggle (menu on small screens) and "Portal / Page". */
export function TopbarCrumb({
  nav,
  home = "/miner",
}: {
  nav?: NavItem[];
  home?: string;
}) {
  const pathname = usePathname();
  const me = useMe();
  const [portal, page] = crumbFor(nav ?? navFor(me.role), home, pathname);
  return (
    <div className="flex min-w-0 items-center gap-2 text-sm">
      <MobileNav items={nav} home={home} />
      <button
        onClick={() => window.dispatchEvent(new Event(SIDEBAR_TOGGLE))}
        aria-label="Toggle sidebar"
        title="Toggle sidebar"
        className="hidden size-9 shrink-0 place-items-center rounded-lg text-ink/50 hover:bg-white hover:text-ink lg:grid"
      >
        <IconLayoutSidebar className="size-[18px]" stroke={1.8} />
      </button>
      <span className="hidden h-5 w-px bg-gray-200 lg:block" />
      <p className="flex min-w-0 items-center gap-1.5 pl-1">
        <span className="hidden truncate text-ink/45 sm:inline">{portal}</span>
        <IconChevronRight className="hidden size-3.5 shrink-0 text-ink/30 sm:inline" />
        <span className="truncate font-semibold text-ink">{page}</span>
      </p>
    </div>
  );
}

/** Shared topbar shell classes: a full-width strip pinned to the top of the content column. */
export const topbarClass =
  "sticky top-0 z-30 -mx-4 flex h-16 items-center justify-between gap-3 border-b border-gray-100 bg-[#fbfcfb]/90 px-4 backdrop-blur lg:-mx-8 lg:gap-6 lg:px-8";
export const iconBtnClass =
  "relative grid size-10 place-items-center rounded-full border border-gray-200 bg-white text-ink/70 hover:text-ink";
export const searchClass =
  "flex h-10 w-full items-center gap-2.5 rounded-full border border-gray-200 bg-white px-4";
