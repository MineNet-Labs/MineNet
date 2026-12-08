"use client";

// The wallet session: it starts when a wallet connects and ends only when the
// user disconnects (here or in the wallet). Reloading, opening a new tab or
// moving between portals keeps it: while the wallet reconnects in the
// background the app shows "reconnecting", never "connect your wallet".

import { useSyncExternalStore } from "react";

let restoring = true;
const listeners = new Set<() => void>();

/** Called by WalletSync once the wallet's reconnect attempt on page load has finished. */
export function markRestored() {
  if (!restoring) return;
  restoring = false;
  listeners.forEach((l) => l());
}

const subscribe = (fn: () => void) => (listeners.add(fn), () => listeners.delete(fn));

/** True while the wallet saved in this browser is still reconnecting after a page load. */
export const useWalletRestoring = () => useSyncExternalStore(subscribe, () => restoring, () => true);
