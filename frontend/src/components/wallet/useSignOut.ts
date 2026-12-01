"use client";

import { useRouter } from "next/navigation";
import { useDisconnect } from "wagmi";
import { confirmAction } from "@/components/ui/Confirm";
import { toast } from "@/components/ui/Toast";
import { disconnectWallet } from "@/lib/wallet";

/**
 * Sign out of any portal: asks first, then disconnects the wallet (the
 * wallet is the session) and returns to the choose-role page.
 */
export function useSignOut() {
  const router = useRouter();
  const { disconnect } = useDisconnect();
  return async () => {
    const ok = await confirmAction({ title: "Disconnect wallet?", message: "You'll leave your workspace. Connect the same wallet again to come back.", confirmLabel: "Disconnect", tone: "danger" });
    if (!ok) return;
    disconnect();
    disconnectWallet();
    toast("Wallet disconnected", "info");
    router.push("/register");
  };
}
