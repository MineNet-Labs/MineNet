"use client";

import { useRouter } from "next/navigation";
import { ME_ORG } from "@/lib/tradeData";
import { useState } from "react";
import { IconCopy, IconEdit, IconPlayerPause, IconPlayerPlay, IconRefresh, IconTrash } from "@tabler/icons-react";
import { Modal, toast } from "@/components/ui";
import { ListingModal } from "./forms";
import { ask } from "./common";
import { useStore } from "@/lib/store";
import { duplicateListing, kgs, renewListing, setListingStatus, type Listing } from "@/lib/trade";

export type ListingAction = "Edit" | "Pause / resume" | "Renew" | "Duplicate as draft" | "Withdraw";
export const LISTING_ACTIONS: ListingAction[] = ["Edit", "Pause / resume", "Renew", "Duplicate as draft", "Withdraw"];

/** Which of my listings an action applies to. */
export const canDo: Record<ListingAction, (l: Listing) => boolean> = {
  Edit: (l) => ["Published", "Paused", "Draft"].includes(l.status),
  "Pause / resume": (l) => l.status === "Published" || l.status === "Paused",
  Renew: (l) => ["Published", "Paused", "Expired", "Reserved"].includes(l.status),
  "Duplicate as draft": () => true,
  Withdraw: (l) => ["Published", "Paused", "Draft", "Expired"].includes(l.status),
};

/** Runs listing actions (with confirmations and the edit pop-up). */
export function useListingActions() {
  const router = useRouter();
  const [edit, setEdit] = useState<Listing | null>(null);
  const run = (a: ListingAction, l: Listing) => {
    if (a === "Edit") return setEdit(l);
    if (a === "Pause / resume") {
      const pause = l.status === "Published";
      setListingStatus(l, pause ? "Paused" : "Published", pause ? "paused" : "resumed");
      return toast(`${l.id} ${pause ? "paused: hidden from buyers" : "resumed: visible to buyers"}`);
    }
    if (a === "Renew") return (renewListing(l), toast(`${l.id} renewed for 30 days`));
    if (a === "Duplicate as draft") {
      const id = duplicateListing(l);
      toast(`Draft ${id} created`);
      return router.push(`/trade/listings/${id}`);
    }
    ask({ title: `Withdraw ${l.id}?`, message: "Buyers can no longer see or offer on it. Its quantity returns to the eligible lot.", confirmLabel: "Withdraw", tone: "danger" }, () => {
      setListingStatus(l, "Withdrawn", "withdrawn");
      toast(`${l.id} withdrawn`);
    });
  };
  const menu = (l: Listing) =>
    LISTING_ACTIONS.filter((a) => canDo[a](l)).map((a) => ({
      label: a === "Pause / resume" ? (l.status === "Paused" ? "Resume" : "Pause") : a,
      icon: { Edit: IconEdit, "Pause / resume": l.status === "Paused" ? IconPlayerPlay : IconPlayerPause, Renew: IconRefresh, "Duplicate as draft": IconCopy, Withdraw: IconTrash }[a],
      danger: a === "Withdraw",
      onClick: () => run(a, l),
    }));
  const modal = edit && <ListingModal listing={edit} onClose={() => setEdit(null)} />;
  return { run, menu, modal };
}

/** Choose which listing an action from the "Listing actions" card applies to. */
export function PickListingModal({ action, onPick, onClose }: { action: ListingAction; onPick: (l: Listing) => void; onClose: () => void }) {
  const mine = useStore((s) => s.tradeListings).filter((l) => l.seller === ME_ORG && canDo[action](l));
  return (
    <Modal title={action} subtitle="Choose the listing." onClose={onClose}>
      <ul className="divide-y divide-gray-100">
        {mine.map((l) => (
          <li key={l.id}>
            <button onClick={() => (onClose(), onPick(l))} className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-left text-sm hover:bg-page">
              <span><b className="font-medium">{l.id}</b> · {l.product}</span>
              <span className="text-ink/60">{kgs(l.listedKg)} · {l.status}</span>
            </button>
          </li>
        ))}
        {mine.length === 0 && <li className="py-3 text-sm text-ink/60">No listing can take this action right now.</li>}
      </ul>
    </Modal>
  );
}
