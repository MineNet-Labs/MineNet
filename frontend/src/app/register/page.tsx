"use client";

import Link from "next/link";
import { useState } from "react";
import { IconArrowLeft, IconArrowRight, IconClock, IconFileText, IconHourglass, IconShieldCheck, IconUpload, IconWallet } from "@tabler/icons-react";
import { toast } from "@/components/ui";
import { PublicShell } from "@/components/landing/PublicShell";
import { ConnectWalletModal } from "@/components/wallet/ConnectWallet";
import { useStore } from "@/lib/store";
import { PORTAL, approveMyRole, approvedRole, pendingRole, short } from "@/lib/wallet";
import { APPROVAL, INSTANT, type RoleDef } from "./roles";

function RoleCard({ r, current }: { r: RoleDef; current?: boolean }) {
  const instant = !r.authority;
  return (
    <div className={`flex flex-col rounded-[22px] border bg-white p-5 ${current ? "border-[#1F5B3A]" : "border-gray-200"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-sans text-lg font-semibold">{r.role}</h3>
          <p className="mt-1 text-sm text-ink/70">{r.text}</p>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${instant ? "border border-[#1F5B3A]/30 bg-primary-soft text-[#1F5B3A]" : "border border-accent/30 bg-accent-soft text-[#9a4a12]"}`}>{instant ? "Instant" : "Needs approval"}</span>
      </div>
      <div className="mt-4 grid gap-2 text-sm text-ink/70 sm:grid-cols-2">
        <span className="flex items-start gap-2"><IconShieldCheck className="mt-0.5 size-4 shrink-0" /> {r.authority ?? "No review"}</span>
        <span className="flex items-start gap-2"><IconClock className="mt-0.5 size-4 shrink-0" /> {r.time}</span>
        {r.docs.length > 0 && <span className="flex items-start gap-2 sm:col-span-2"><IconFileText className="mt-0.5 size-4 shrink-0" /> {r.docs.join(" · ")}</span>}
      </div>
      <Link href={`/register/${r.slug}`} className="mt-5 block w-full rounded-full border border-gray-200 py-3 text-center font-medium hover:border-[#1F5B3A] hover:bg-primary-soft/40">{instant ? "Register" : "Apply for this role"}</Link>
    </div>
  );
}

export default function RegisterPage() {
  const s = useStore((x) => x);
  const [connect, setConnect] = useState(false);
  const approved = approvedRole(s);
  const pending = pendingRole(s);

  return (
    <PublicShell footer={false} nav={false}>
      <div className="mx-auto max-w-[1120px] px-5 py-10">
        <Link href="/" className="mb-6 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-2.5 text-[15px] font-medium shadow-sm hover:bg-page">
          <IconArrowLeft className="size-5" /> Back to home
        </Link>
        <h1 className="text-[36px] font-bold">Choose your role</h1>
        <p className="mt-2 text-ink/70">Your wallet is your account. Pick the role you work in and fill in the application; roles that need a licence are reviewed by the authority for that role.</p>

        {!s.walletAddress && (
          <div className="mt-6 flex flex-wrap items-center gap-4 rounded-[22px] bg-white p-5 shadow-[0_4px_24px_rgba(17,24,39,0.04)]">
            <IconWallet className="size-6 text-[#1F5B3A]" />
            <p className="flex-1 text-sm">Connect a wallet first: the role is tied to its address.</p>
            <button onClick={() => setConnect(true)} className="rounded-full bg-[#1F5B3A] px-5 py-2.5 text-sm font-medium text-white">Connect wallet</button>
          </div>
        )}
        {pending && (
          <div className="mt-6 flex flex-wrap items-center gap-4 rounded-[22px] border border-accent/30 bg-accent-soft/60 p-5">
            <IconHourglass className="size-6 text-accent" />
            <div className="flex-1 text-sm">
              <p className="font-semibold">{pending.role} request under review</p>
              <p className="text-ink/70">Sent {pending.requested} from {short(pending.address)} for {pending.org}{pending.files?.length ? ` with ${pending.files.length} documents` : ""}. We&apos;ll email {pending.email} once it&apos;s approved; then just come back and connect this wallet to go straight in.</p>
            </div>
            <button onClick={() => (approveMyRole(), toast("Approved (demo)", "info"))} className="rounded-full border border-accent px-4 py-2 text-sm text-accent">Demo: approve now</button>
          </div>
        )}
        {approved && (
          <div className="mt-6 flex flex-wrap items-center gap-4 rounded-[22px] border border-[#1F5B3A]/30 bg-primary-soft/60 p-5">
            <IconShieldCheck className="size-6 text-[#1F5B3A]" />
            <p className="flex-1 text-sm"><b>{approved.role}</b> approved for {short(approved.address)}.</p>
            <Link href={PORTAL[approved.role]} className="inline-flex items-center gap-1 rounded-full bg-[#1F5B3A] px-5 py-2.5 text-sm font-medium text-white">Open your workspace <IconArrowRight className="size-4" /></Link>
          </div>
        )}

        <h2 className="mt-10 font-sans text-xl font-semibold">Start right away</h2>
        <p className="text-sm text-ink/60">Pick it and begin.</p>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          {INSTANT.map((r) => <RoleCard key={r.role} r={r} current={approved?.role === r.role} />)}
          {/* Beside the buyer card: how a licensed role gets approved. */}
          <div className="rounded-[22px] bg-primary-soft/50 p-5">
            <h3 className="font-sans text-lg font-semibold">How approval works</h3>
            <ol className="mt-3 space-y-3 text-sm text-ink/75">
              {[
                [IconWallet, "Connect your wallet; its address becomes your account."],
                [IconUpload, "Fill in your organisation, contact and licence details, and upload the documents."],
                [IconShieldCheck, "The authority for that role reviews and approves them."],
                [IconArrowRight, "Come back and connect the same wallet: you go straight in."],
              ].map(([Icon, t], i) => {
                const I = Icon as typeof IconWallet;
                return (
                  <li key={i} className="flex items-start gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white"><I className="size-4 text-[#1F5B3A]" /></span>
                    <span className="pt-1.5">{t as string}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        <h2 className="mt-10 font-sans text-xl font-semibold">Needs approval</h2>
        <p className="text-sm text-ink/60">Request it with your documents; the authority for that role reviews it.</p>
        <div className="mt-4 grid gap-5 md:grid-cols-2">{APPROVAL.map((r) => <RoleCard key={r.role} r={r} current={(approved ?? pending)?.role === r.role} />)}</div>
      </div>

      {connect && <ConnectWalletModal onClose={() => setConnect(false)} />}
    </PublicShell>
  );
}
