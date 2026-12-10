"use client";

import { UploadReceipts } from "@/components/chain/UploadReceipts";
import "@rainbow-me/rainbowkit/styles.css";
import { RainbowKitProvider, connectorsForWallets, lightTheme, type DisclaimerComponent, type Theme } from "@rainbow-me/rainbowkit";
import { coinbaseWallet, injectedWallet, metaMaskWallet, rainbowWallet, walletConnectWallet } from "@rainbow-me/rainbowkit/wallets";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { WagmiProvider, createConfig, http, useAccount } from "wagmi";
import { baseSepolia } from "wagmi/chains";
import { clearSession } from "@/lib/api";
import { getState } from "@/lib/store";
import { setWallet } from "@/lib/wallet";
import { markRestored } from "@/lib/walletSession";

// MineNet's contracts are deployed on Base Sepolia (deployments/base-sepolia.json).
// Mobile wallets connect through
// WalletConnect, which needs a project id from cloud.reown.com in
// NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID. Without one, only wallets that need
// no relay are offered (browser extensions and Coinbase Wallet), so nothing
// tries to open a WalletConnect socket with an invalid id.
const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ?? "";
const appName = "MineNet";

const connectors = connectorsForWallets(
  projectId
    ? [
        { groupName: "Popular", wallets: [metaMaskWallet, coinbaseWallet, rainbowWallet] },
        { groupName: "More", wallets: [walletConnectWallet, injectedWallet] },
      ]
    : [{ groupName: "Available", wallets: [injectedWallet, coinbaseWallet] }],
  { appName, projectId: projectId || "unset" },
);

const config = createConfig({
  connectors,
  chains: [baseSepolia],
  transports: { [baseSepolia.id]: http() },
  ssr: true,
});

/** RainbowKit dressed in MineNet's colours, fonts and radii. */
const base0 = lightTheme({ accentColor: "#1F5B3A", accentColorForeground: "#ffffff", borderRadius: "large", overlayBlur: "small" });
const theme: Theme = {
  ...base0,
  colors: {
    ...base0.colors,
    modalBackground: "#ffffff",
    modalBorder: "rgba(17,24,39,0.06)",
    modalText: "#111827",
    modalTextSecondary: "rgba(17,24,39,0.6)",
    modalBackdrop: "rgba(17,24,39,0.35)",
    actionButtonSecondaryBackground: "#E3F4E8",
    closeButton: "#111827",
    closeButtonBackground: "#f4f7f6",
    generalBorder: "rgba(17,24,39,0.08)",
    menuItemBackground: "#f4f7f6",
    selectedOptionBorder: "#1F5B3A",
    profileForeground: "#f4f7f6",
  },
  fonts: { body: "'Public Sans Variable', system-ui, sans-serif" },
  radii: { ...base0.radii, modal: "24px", modalMobile: "24px", menuButton: "999px", actionButton: "999px", connectButton: "999px" },
  shadows: { ...base0.shadows, dialog: "0 24px 70px rgba(17,24,39,0.18)" },
};

const Disclaimer: DisclaimerComponent = ({ Text }) => (
  <Text>Your wallet address is your MineNet account: no password, and MineNet never holds your keys. Mobile banking is coming soon.</Text>
);

/**
 * Keeps MineNet's identity in step with the wallet. The session lasts until
 * the user disconnects: on page load the wallet starts "disconnected" and then
 * reconnects, so only a connected → disconnected change (the user
 * disconnecting here or in the wallet) ends it. The API sign-in ends with it.
 */
function WalletSync() {
  const { address, status, connector } = useAccount();
  const was = useRef<{ status: string; address?: string }>({ status });
  useEffect(() => {
    const prev = was.current;
    if (status === "connected" && address) {
      setWallet(address, connector?.name);
      markRestored();
    }
    if (status === "disconnected") {
      if (prev.status === "connected") {
        if (prev.address) clearSession(prev.address);
        setWallet("");
      }
      // A reconnect attempt that ended without a wallet (locked, or never connected here).
      if (prev.status === "reconnecting" || prev.status === "connected" || !getState().walletAddress) markRestored();
    }
    was.current = { status, address: address ?? prev.address };
  }, [address, status, connector]);
  // Don't wait forever on a wallet extension that never answers.
  useEffect(() => {
    const t = setTimeout(markRestored, 6000);
    return () => clearTimeout(t);
  }, []);
  return null;
}

export function Web3Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient());
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={client}>
        <RainbowKitProvider theme={theme} modalSize="wide" initialChain={baseSepolia} appInfo={{ appName, disclaimer: Disclaimer, learnMoreUrl: "https://ethereum.org/en/wallets/" }}>
          <WalletSync />
          {children}
          <UploadReceipts />
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
