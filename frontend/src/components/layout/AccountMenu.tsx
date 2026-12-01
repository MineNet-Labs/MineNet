"use client";

import Link from "next/link";
import { useState } from "react";
import { useAccount } from "wagmi";
import { IconCheck, IconChevronDown, IconCopy, IconExternalLink, IconHeadphones, IconPlugConnectedX, IconSettings } from "@tabler/icons-react";
import { Popover } from "@/components/ui";
import { useSignOut } from "@/components/wallet/useSignOut";
import { useStore } from "@/lib/store";
import { short } from "@/lib/wallet";

const EXPLORER: Record<number, { name: string; url: string }> = {
  8453: { name: "Base", url: "https://basescan.org" },
  84532: { name: "Base Sepolia", url: "https://sepolia.basescan.org" },
};

const row = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-page";

/**
 * The account menu of every portal: who is signed in, the connected wallet (copy, explorer, network),
 * the portal's settings and help, and disconnecting the wallet (the wallet is the session).
 */
export function AccountMenu({ name, subtitle, home, extra }: { name: string; subtitle: string; home: string; extra?: (close: () => void) => React.ReactNode }) {
  const signOut = useSignOut();
  const address = useStore((s) => s.walletAddress);
  const { chainId } = useAccount();
  const net = chainId ? EXPLORER[chainId] : undefined;
  const [copied, setCopied] = useState(false);
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("");

  return (
    <Popover
      align="right"
      panelClass="w-80"
      trigger={(_, toggle) => (
        <button onClick={toggle} aria-label="Account menu" className="flex items-center gap-1.5 rounded-full border border-gray-200 bg-white py-1 pr-2.5 pl-1">
          <span className="grid size-8 place-items-center rounded-full bg-[#1F5B3A] text-xs font-semibold text-white">{initials}</span>
          <IconChevronDown className="size-4 text-ink/60" />
        </button>
      )}
    >
      {(close) => (
        <>
          <div className="flex items-center gap-3 px-2 pt-2 pb-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#1F5B3A] text-sm font-semibold text-white">{initials}</span>
            <span className="min-w-0">
              <b className="block truncate text-sm font-semibold">{name}</b>
              <span className="block truncate text-xs text-ink/60">{subtitle}</span>
            </span>
          </div>

          <div className="mx-1 mb-2 rounded-2xl bg-page px-3 py-2.5">
            <p className="flex items-center justify-between text-[11px] font-medium tracking-wide text-ink/50 uppercase">
              Connected wallet
              <span className="flex items-center gap-1.5 normal-case tracking-normal">
                <span className={`size-2 rounded-full ${address ? "bg-[#2f8f63]" : "bg-gray-300"}`} />
                {net?.name ?? (address ? "Base" : "Not connected")}
              </span>
            </p>
            {address ? (
              <div className="mt-1.5 flex items-center gap-2">
                <span className="flex-1 font-mono text-sm">{short(address)}</span>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(address).then(() => {
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    });
                  }}
                  aria-label="Copy wallet address"
                  className="grid size-8 place-items-center rounded-full hover:bg-white"
                >
                  {copied ? <IconCheck className="size-4 text-[#1F5B3A]" /> : <IconCopy className="size-4 text-ink/60" />}
                </button>
                <a href={`${(net ?? EXPLORER[8453]).url}/address/${address}`} target="_blank" rel="noreferrer" aria-label="View on BaseScan" className="grid size-8 place-items-center rounded-full hover:bg-white">
                  <IconExternalLink className="size-4 text-ink/60" />
                </a>
              </div>
            ) : (
              <p className="mt-1 text-sm text-ink/60">No wallet connected.</p>
            )}
          </div>

          {extra && <div className="border-t border-gray-100 py-1">{extra(close)}</div>}

          <div className="border-t border-gray-100 py-1">
            <Link href={`${home}/settings`} onClick={close} className={row}><IconSettings className="size-[18px] text-ink/60" /> Profile & settings</Link>
            <Link href={`${home}/support`} onClick={close} className={row}><IconHeadphones className="size-[18px] text-ink/60" /> Help & support</Link>
          </div>
          <div className="border-t border-gray-100 pt-1">
            <button onClick={() => (close(), signOut())} className={`${row} text-danger hover:bg-danger-soft`}>
              <IconPlugConnectedX className="size-[18px]" /> Disconnect wallet
            </button>
          </div>
        </>
      )}
    </Popover>
  );
}
