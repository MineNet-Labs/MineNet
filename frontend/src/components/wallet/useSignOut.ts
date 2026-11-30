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
    const ok = await confirmAction({ title: "Sign out of MineNet?", message: "Your wallet will be disconnected. Connect it again to come back to your workspace.", confirmLabel: "Sign out", tone: "danger" });
    if (!ok) return;
    disconnect();
    disconnectWallet();
    toast("Signed out", "info");
    router.push("/register");
  };
}
