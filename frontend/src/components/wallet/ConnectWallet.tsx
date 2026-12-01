"use client";

import { ConnectButton, useConnectModal } from "@rainbow-me/rainbowkit";
import { useEffect, useRef } from "react";
import { IconWallet } from "@tabler/icons-react";
import { useStore } from "@/lib/store";

/**
 * Opens RainbowKit's wallet picker. Calls onConnected once a wallet is
 * connected, and onClose when the picker closes either way.
 */
export function ConnectWalletModal({ onClose, onConnected }: { onClose: () => void; onConnected?: (address: string) => void }) {
  const { openConnectModal, connectModalOpen } = useConnectModal();
  const address = useStore((s) => s.walletAddress);
  const opened = useRef(false);
  const start = useRef(address);

  useEffect(() => {
    if (!opened.current && openConnectModal) {
      opened.current = true;
      openConnectModal();
    }
  }, [openConnectModal]);
  useEffect(() => {
    if (address && address !== start.current) {
      onConnected?.(address);
      onClose();
    }
  }, [address, onConnected, onClose]);
  useEffect(() => {
    if (opened.current && !connectModalOpen && !address) onClose();
  }, [connectModalOpen, address, onClose]);
  return null;
}

/** "Connect wallet" button, or the connected address and balance (opens RainbowKit's account menu). */
export function WalletButton({ onConnected, className = "" }: { onConnected?: (address: string) => void; className?: string }) {
  const address = useStore((s) => s.walletAddress);
  const before = useRef(address);
  useEffect(() => {
    if (address && !before.current) onConnected?.(address);
    before.current = address;
  }, [address, onConnected]);

  return (
    <ConnectButton.Custom>
      {({ account, chain, openConnectModal, openAccountModal, openChainModal, mounted }) => {
        if (!mounted) return <span className="h-10 w-36" aria-hidden />;
        if (!account)
          return (
            <button onClick={openConnectModal} className={`inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-5 py-2.5 text-sm font-medium text-white hover:bg-primary ${className}`}>
              <IconWallet className="size-4" /> Connect wallet
            </button>
          );
        if (chain?.unsupported)
          return (
            <button onClick={openChainModal} className={`inline-flex items-center gap-2 rounded-full bg-danger px-5 py-2.5 text-sm font-medium text-white ${className}`}>
              Switch network
            </button>
          );
        // Address and balance only, e.g. "0x0d…5d38 (0.122 ETH)": no network chip.
        return (
          <button onClick={openAccountModal} aria-label="Wallet account" className={`inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink shadow-sm hover:bg-page ${className}`}>
            <span className="font-mono tracking-tight">{account.displayName}</span>
            {account.displayBalance && <span className="font-medium text-ink/60">({account.displayBalance})</span>}
          </button>
        );
      }}
    </ConnectButton.Custom>
  );
}
