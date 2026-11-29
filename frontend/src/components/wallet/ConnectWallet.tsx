"use client";

import { useState } from "react";
import { IconChevronDown, IconLogout, IconWallet } from "@tabler/icons-react";
import { MenuItem, Modal, Popover, toast } from "@/components/ui";
import { useStore } from "@/lib/store";
import { connectWallet, disconnectWallet, short } from "@/lib/wallet";

const PROVIDERS = [
  { name: "MetaMask", note: "Browser extension or mobile app" },
  { name: "Coinbase Wallet", note: "Coinbase app or extension" },
  { name: "WalletConnect", note: "Scan with any mobile wallet" },
  { name: "Demo wallet", note: "Try MineNet with a test address" },
];

/** Pick a wallet and connect it. The address becomes your identity in MineNet. */
export function ConnectWalletModal({ onClose, onConnected }: { onClose: () => void; onConnected?: (address: string) => void }) {
  const [busy, setBusy] = useState("");
  return (
    <Modal title="Connect your wallet" subtitle="No password or account: your wallet address identifies you, and every action you take is signed by it." onClose={onClose} width={480}>
      <ul className="space-y-2">
        {PROVIDERS.map((p) => (
          <li key={p.name}>
            <button
              disabled={!!busy}
              onClick={async () => {
                setBusy(p.name);
                try {
                  const a = await connectWallet(p.name);
                  toast(`Connected ${short(a)}`);
                  onClose();
                  onConnected?.(a);
                } catch (e) {
                  toast((e as Error).message, "error");
                } finally {
                  setBusy("");
                }
              }}
              className="flex w-full items-center gap-4 rounded-2xl border border-gray-200 px-4 py-3 text-left hover:border-[#1F5B3A] hover:bg-primary-soft/40 disabled:opacity-60"
            >
              <span className="grid size-10 place-items-center rounded-full bg-primary-soft"><IconWallet className="size-5 text-[#1F5B3A]" /></span>
              <span className="flex-1"><b className="block font-medium">{p.name}</b><span className="text-xs text-ink/60">{p.note}</span></span>
              {busy === p.name && <span className="text-xs text-ink/60">Waiting…</span>}
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-ink/60">MineNet never holds your keys. Mobile banking is coming soon.</p>
    </Modal>
  );
}

/** "Connect wallet" button, or the connected address with a disconnect menu. */
export function WalletButton({ onConnected, className = "" }: { onConnected?: (address: string) => void; className?: string }) {
  const address = useStore((s) => s.walletAddress);
  const [open, setOpen] = useState(false);
  if (!address)
    return (
      <>
        <button onClick={() => setOpen(true)} className={`inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-5 py-2.5 text-sm font-medium text-white hover:bg-primary ${className}`}>
          <IconWallet className="size-4" /> Connect wallet
        </button>
        {open && <ConnectWalletModal onClose={() => setOpen(false)} onConnected={onConnected} />}
      </>
    );
  return (
    <Popover
      align="right"
      trigger={(_, toggle) => (
        <button onClick={toggle} className={`inline-flex items-center gap-2 rounded-full border border-[#1F5B3A]/30 bg-white px-4 py-2.5 text-sm font-medium text-[#1F5B3A] ${className}`}>
          <i className="size-2 rounded-full bg-[#1F5B3A]" /> {short(address)} <IconChevronDown className="size-4" />
        </button>
      )}
    >
      {(close) => (
        <MenuItem icon={IconLogout} danger onClick={() => (close(), disconnectWallet(), toast("Wallet disconnected", "info"))}>
          Disconnect
        </MenuItem>
      )}
    </Popover>
  );
}
