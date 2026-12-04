"use client";

import { homeFor } from "@/lib/wallet";
import { useStore } from "@/lib/store";
import { IconArrowLeft, IconArrowRight, IconHome, IconLayoutDashboard, IconAlertCircle } from "@tabler/icons-react";
import Image from "next/image";
import Link from "next/link";

const BTN = "inline-flex items-center justify-center gap-2 rounded-full px-7 py-3 font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/**
 * 404 screen. The artwork (404 mark, hills, excavator, corner swoosh) are images;
 * the heading, copy and buttons are live text. The main button depends on
 * whether a wallet is connected.
 */
export function NotFoundView() {
  const loggedIn = useStore((s) => Boolean(s.walletAddress));
  const dashboard = useStore((s) => homeFor(s));

  return (
      <main className="fixed inset-0 z-50 flex flex-col overflow-y-auto items-center justify-center bg-white px-5 py-16">
        {/* decorative scenery */}
        <Image src="/images/404/hills-left.webp" alt="" width={480} height={400} aria-hidden draggable={false} className="pointer-events-none absolute bottom-[12%] left-0 hidden w-[32vw] max-w-[480px] select-none md:block" />
        <Image src="/images/404/hills-right.webp" alt="" width={464} height={350} aria-hidden draggable={false} className="pointer-events-none absolute bottom-[10%] right-0 hidden w-[30vw] max-w-[464px] select-none md:block" />
        <Image src="/images/404/swoosh.webp" alt="" width={360} height={162} aria-hidden draggable={false} className="pointer-events-none absolute bottom-0 left-0 w-[34vw] min-w-[130px] max-w-[300px] select-none" />

        <div className="relative z-10 flex w-full max-w-3xl flex-col items-center text-center">
          <div className="nf-rise w-full max-w-[640px]" style={{ animationDelay: "0ms" }}>
            <Image src="/images/404/hero.webp" alt="404" width={880} height={290} priority draggable={false} className="h-auto w-full select-none" />
          </div>

          <h1 className="nf-rise mt-2 font-heading text-4xl font-bold text-primary sm:text-5xl" style={{ animationDelay: "120ms" }}>
            Page Not <span className="text-accent">Found</span>
          </h1>
          <p className="nf-rise mt-4 max-w-md text-base text-ink/70 sm:text-lg" style={{ animationDelay: "240ms" }}>
            The link may be broken, or the page may have moved.
          </p>

          <div className="nf-rise mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row" style={{ animationDelay: "360ms" }}>
            {loggedIn ? (
              <Link href={dashboard} className={`${BTN} w-full bg-primary text-white hover:bg-primary-hover sm:w-auto`}>
                <IconLayoutDashboard className="size-5" /> Return to your dashboard <IconArrowRight className="size-4" />
              </Link>
            ) : (
              <Link href="/" className={`${BTN} w-full bg-primary text-white hover:bg-primary-hover sm:w-auto`}>
                <IconHome className="size-5" /> Return to home <IconArrowRight className="size-4" />
              </Link>
            )}
            <button type="button" onClick={() => history.back()} className={`${BTN} w-full border border-primary bg-white text-primary hover:bg-primary-soft sm:w-auto`}>
              <IconArrowLeft className="size-5" /> Go Back
            </button>
          </div>

          <p className="nf-rise mt-8 flex items-center gap-2 text-sm text-ink/60" style={{ animationDelay: "480ms" }}>
            <IconAlertCircle className="size-5 shrink-0" />
            <span>
              Think this is a mistake?{" "}
              <Link href="/#contact" className="font-semibold text-primary underline underline-offset-4 hover:text-primary-hover">Report the issue</Link>
            </span>
          </p>
        </div>
      </main>
  );
}
