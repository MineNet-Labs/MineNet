"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { RequestInspectionModal } from "@/app/miner/inspections/RequestInspectionModal";
import { AnchorDocModal } from "@/components/chain/AnchorDocModal";
import { ListLotModal } from "@/components/chain/ListLotModal";

/**
 * Quick actions that open over whatever page you are on. Each one is a
 * contract call signed by the wallet: inspection, lot document and sale open
 * a form here; site registration, financing and insurance open their page.
 */
export type FormKind = "site" | "inspection" | "document" | "sell" | "financing" | "insurance";
type Open = { kind: FormKind; lot?: string; site?: string } | null;

let open: Open = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
export const openForm = (kind: FormKind, lot?: string, site?: string) => ((open = { kind, lot, site }), emit());
const close = () => ((open = null), emit());

/** Pages that hold the full on-chain flow for a quick action. */
const PAGE: Partial<Record<FormKind, string>> = { site: "/miner/onchain", financing: "/miner/financing", insurance: "/miner/insurance" };

export function FormHost() {
  const router = useRouter();
  const f = useSyncExternalStore(
    (cb) => (subs.add(cb), () => void subs.delete(cb)),
    () => open,
    () => null,
  );
  const page = f ? PAGE[f.kind] : undefined;
  useEffect(() => {
    if (!page) return;
    close();
    router.push(page);
  }, [page, router]);
  if (!f || page) return null;
  switch (f.kind) {
    case "inspection": return <RequestInspectionModal initialLot={f.lot ?? ""} onClose={close} />;
    case "document": return <AnchorDocModal lotId={f.lot} onClose={close} />;
    case "sell": return <ListLotModal lotId={f.lot} onClose={close} />;
    default: return null;
  }
}
