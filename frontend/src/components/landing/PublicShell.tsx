"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  IconBrandWhatsapp,
  IconMail,
  IconMenu2,
  IconX,
} from "@tabler/icons-react";
import { Toaster } from "@/components/ui/Toast";
import { ConfirmHost } from "@/components/ui/Confirm";
import { WalletButton } from "@/components/wallet/ConnectWallet";
import { getState, useStore } from "@/lib/store";
import { toast } from "@/components/ui";
import { PORTAL, freshlyApproved, homeFor, markWelcomed } from "@/lib/wallet";

/** Landing links are sections of the home page, except the marketplace. */
const NAV = [
  { label: "Home", href: "/#home" },
  { label: "About", href: "/#about" },
  { label: "Marketplace", href: "/market" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Contact", href: "/#contact" },
];

export const EMAIL = "minenetlabs@gmail.com";
export const WHATSAPP = "+250789744198";

const FOOTER: [string, [string, string][]][] = [
  [
    "PLATFORM",
    [
      ["Marketplace", "/market"],
      ["How it works", "/#how-it-works"],
      ["Ecosystem", "/#ecosystem"],
      ["FAQ", "/#faq"],
    ],
  ],
  [
    "ROLES",
    [
      ["Miners", "/register"],
      ["Buyers", "/register"],
      ["Supply chain", "/register"],
      ["Compliance", "/register"],
    ],
  ],
  [
    "RESOURCES",
    [
      ["About MineNet", "/#about"],
      ["Choose role & register", "/register"],
      ["Mineral prices", "/market"],
    ],
  ],
];

function Logo() {
  return (
    <Link href="/" aria-label="MineNet home" className="shrink-0">
      <Image
        src="/brand/minenet-logo.webp"
        alt="MineNet"
        width={128}
        height={72}
        className="h-12 w-auto mix-blend-multiply"
        priority
      />
    </Link>
  );
}

export function PublicShell({
  children,
  footer = true,
}: {
  children: React.ReactNode;
  footer?: boolean;
}) {
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) =>
    href === "/market"
      ? path.startsWith("/market")
      : path === "/" && href === "/#home";
  // After connecting: straight to the wallet's portal, or to the role page.
  const onConnected = () => router.push(homeFor(getState()));
  // Coming back after the authority approved the role: straight into the portal.
  const approvedNow = useStore((s) => freshlyApproved(s));
  useEffect(() => {
    if (!approvedNow) return;
    markWelcomed();
    toast(`Your ${approvedNow.role} role is approved. Welcome to MineNet.`);
    router.replace(PORTAL[approvedNow.role]);
  }, [approvedNow, router]);
  /** On the home page, section links glide to the section instead of navigating. */
  const jump = (e: React.MouseEvent, href: string) => {
    if (path !== "/" || !href.startsWith("/#")) return;
    const el = document.getElementById(href.slice(2));
    if (!el) return;
    e.preventDefault();
    setOpen(false);
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", href === "/#home" ? "/" : href);
  };

  return (
    <div className="min-h-screen bg-[#f4f7f6] text-ink">
      <header className="sticky top-0 z-40 border-b border-white/60 bg-[#f4f7f6]/85 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-6 px-6 py-3 lg:px-12">
          <Logo />
          <nav className="hidden items-center gap-8 md:flex">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={(e) => jump(e, n.href)}
                className={`relative py-1 text-[15px] ${active(n.href) ? "font-medium text-[#1F5B3A] after:absolute after:inset-x-0 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-[#1F5B3A]" : "text-ink/80 hover:text-ink"}`}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <WalletButton onConnected={onConnected} />
            <button
              onClick={() => setOpen((o) => !o)}
              aria-label="Menu"
              className="grid size-10 place-items-center rounded-full md:hidden"
            >
              {open ? <IconX /> : <IconMenu2 />}
            </button>
          </div>
        </div>
        {open && (
          <nav className="border-t border-gray-100 px-5 py-3 md:hidden">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={(e) => (jump(e, n.href), setOpen(false))}
                className="block py-2 text-[15px]"
              >
                {n.label}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <main>{children}</main>

      {footer && (
        <footer
          id="contact"
          className="scroll-mt-24 border-t border-gray-200/70 bg-white/70"
        >
          <div className="mx-auto max-w-[1360px] px-6 pt-16 pb-10 lg:px-10">
            <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
              {FOOTER.map(([title, links]) => (
                <div key={title}>
                  <p className="text-xs font-semibold tracking-[0.14em] text-ink/50">
                    {title}
                  </p>
                  <ul className="mt-5 space-y-3">
                    {links.map(([label, href]) => (
                      <li key={label}>
                        <Link
                          href={href}
                          onClick={(e) => jump(e, href)}
                          className="text-[15px] text-ink/80 hover:text-[#1F5B3A]"
                        >
                          {label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div>
                <p className="text-xs font-semibold tracking-[0.14em] text-ink/50">
                  CONTACT
                </p>
                <ul className="mt-5 space-y-3 text-[15px]">
                  <li>
                    <a
                      href={`mailto:${EMAIL}`}
                      className="inline-flex items-center gap-2 text-ink/80 hover:text-[#1F5B3A]"
                    >
                      <IconMail className="size-5 text-[#1F5B3A]" /> {EMAIL}
                    </a>
                  </li>
                  <li>
                    <a
                      href={`https://wa.me/${WHATSAPP.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-ink/80 hover:text-[#1F5B3A]"
                    >
                      <IconBrandWhatsapp className="size-5 text-[#25D366]" />{" "}
                      {WHATSAPP}
                    </a>
                  </li>
                </ul>
              </div>
            </div>
            <div className="mt-14 flex flex-wrap items-center gap-4 border-t border-gray-200 pt-8">
              <Logo />
              <p className="text-sm text-ink/60">
                Mining records, traceability and trade for Rwanda&apos;s mineral
                sector.
              </p>
            </div>
          </div>
        </footer>
      )}
      <ConfirmHost />
      <Toaster />
    </div>
  );
}
