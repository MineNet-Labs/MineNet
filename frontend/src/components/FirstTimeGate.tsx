"use client";

import { FIRST_RUN, NO_DATA, isNewAccount, type PortalKey } from "@/lib/firstTime";
import { approvedRole } from "@/lib/wallet";
import { short } from "@/lib/walletData";
import { update, useStore } from "@/lib/store";
import { IconArrowRight, IconCheck, IconLifebuoy, IconPlayerPlay, IconPlugConnected } from "@tabler/icons-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";

const useMounted = () => useSyncExternalStore(() => () => {}, () => true, () => false);

/**
 * Wraps a portal dashboard. Shows the first-run empty state for a brand-new
 * wallet (or a portal with no records) and the real dashboard otherwise.
 * Before hydration the dashboard is rendered but hidden, so the demo data never flashes before the empty state.
 */
export function FirstTimeGate({ portal, children }: { portal: PortalKey; children: React.ReactNode }) {
  const ready = useMounted();
  const empty = useStore((s) => isNewAccount(s) || (NO_DATA[portal]?.(s) ?? false));
  if (!ready) return <div className="invisible" aria-hidden>{children}</div>;
  return empty ? <FirstRun portal={portal} /> : <>{children}</>;
}

function FirstRun({ portal }: { portal: PortalKey }) {
  const c = FIRST_RUN[portal];
  const address = useStore((s) => s.walletAddress);
  const org = useStore((s) => approvedRole(s)?.org);
  const newWallet = useStore((s) => isNewAccount(s));
  const exploreDemo = () => update((s) => ({ demoOptIn: [...s.demoOptIn, s.walletAddress] }));

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-10 pt-2">
      <section className="relative overflow-hidden rounded-[22px] border border-line bg-white p-6 sm:p-10">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-primary-soft" />
        <div aria-hidden className="pointer-events-none absolute -bottom-20 right-24 size-40 rounded-full bg-accent-soft" />
        <div className="relative max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
            <IconPlugConnected className="size-4" />
            {c.portal}{address ? ` · ${short(address)}` : ""}
          </p>
          <h1 className="mt-4 text-3xl sm:text-4xl">{org ? `Welcome, ${org}` : "Welcome to MineNet"}</h1>
          <p className="mt-1 font-heading text-xl text-primary sm:text-2xl">{c.headline}</p>
          <p className="mt-3 text-base text-ink/70">{c.intro}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href={c.cta.href} className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-7 py-3 font-medium text-white transition hover:bg-primary-hover">
              {c.cta.label} <IconArrowRight className="size-4" />
            </Link>
            {newWallet && (
              <button type="button" onClick={exploreDemo} className="inline-flex items-center justify-center gap-2 rounded-full border border-primary bg-white px-6 py-3 font-medium text-primary transition hover:bg-primary-soft">
                <IconPlayerPlay className="size-4" /> Explore with sample data
              </button>
            )}
          </div>
        </div>
      </section>

      <section aria-label="Your numbers" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {c.stats.map((label) => (
          <div key={label} className="rounded-card border border-line bg-white p-5">
            <p className="font-heading text-3xl font-bold text-ink/25">0</p>
            <p className="mt-1 text-sm text-muted">{label}</p>
          </div>
        ))}
      </section>

      <section className="rounded-[22px] border border-line bg-white p-6 sm:p-8">
        <h2 className="text-xl">Get started</h2>
        <p className="mt-1 text-sm text-ink/60">A few steps and your dashboard fills itself in.</p>
        <ol className="mt-5 divide-y divide-line">
          <li className="flex items-center gap-4 py-4">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-success-soft text-success"><IconCheck className="size-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink/50 line-through">Connect your wallet</p>
              <p className="text-sm text-muted">{address ? `Signed in as ${short(address)}` : "Done"}</p>
            </div>
          </li>
          {c.steps.map((st, i) => (
            <li key={st.href}>
              <Link href={st.href} className="group flex items-center gap-4 py-4 transition hover:bg-cream/60 sm:-mx-3 sm:rounded-card sm:px-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line text-sm font-semibold text-ink/60">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{st.title}</p>
                  <p className="text-sm text-muted">{st.text}</p>
                </div>
                <IconArrowRight className="size-5 shrink-0 text-ink/30 transition group-hover:translate-x-0.5 group-hover:text-primary" />
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <p className="flex items-center justify-center gap-2 text-sm text-ink/60">
        <IconLifebuoy className="size-5" /> Stuck? <Link href={`/${portal}/support`} className="font-semibold text-primary underline underline-offset-4">Contact support</Link>
      </p>
    </div>
  );
}
