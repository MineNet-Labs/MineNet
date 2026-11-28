"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { IconChevronDown, IconPlus } from "@tabler/icons-react";
import { Card, CardTitle, DateRange, MenuItem, Pagination, Popover, PrimaryButton, RowMenu, usePaged } from "@/components/ui";
import { FOOTNOTE, RowLink, StatGrid, StatusBadge, THead, Td, TradeHeader, TradeStat, listingTone, useTableControls } from "@/components/trade/common";
import { ListingModal } from "@/components/trade/forms";
import { LISTING_ACTIONS, PickListingModal, useListingActions, type ListingAction } from "@/components/trade/actions";
import { useStore } from "@/lib/store";
import { daysUntil } from "@/lib/domain";
import { parseDate } from "@/lib/data";
import { ME_ORG, kgs, pad2, usd, type Listing } from "@/lib/trade";
import { Split } from "@/components/Split";

const TABS: Record<string, (l: Listing) => boolean> = {
  "All listings": (l) => l.status !== "Withdrawn",
  Published: (l) => l.status === "Published",
  Reserved: (l) => l.status === "Reserved",
  Drafts: (l) => l.status === "Draft",
  Paused: (l) => l.status === "Paused",
  Expired: (l) => l.status === "Expired",
  Withdrawn: (l) => l.status === "Withdrawn",
};
const MAIN = ["All listings", "Published", "Reserved", "Drafts", "Paused"];

export default function ListingsPage() {
  const q = useSearchParams();
  const all = useStore((s) => s.tradeListings);
  const mine = all.filter((l) => l.seller === ME_ORG);
  const [tab, setTab] = useState(q.get("tab") && TABS[q.get("tab")!] ? q.get("tab")! : "All listings");
  const [creating, setCreating] = useState(false);
  const [pick, setPick] = useState<ListingAction | null>(null);
  const acts = useListingActions();
  const expiring = mine.filter((l) => l.status === "Published" && l.validity && daysUntil(l.validity) <= 7 && daysUntil(l.validity) >= 0);
  const reservedKg = mine.filter((l) => ["Published", "Reserved", "Paused"].includes(l.status)).reduce((n, l) => n + (l.listedKg - l.availableKg), 0);

  const { rows, controls } = useTableControls(
    mine.filter(TABS[tab]),
    (l) => `${l.id} ${l.mineral} ${l.lotId}`,
    { label: "Filters", options: [...new Set(mine.map((l) => l.mineral))], get: (l) => l.mineral },
    [
      { label: "Newest first", by: (a, b) => b.id.localeCompare(a.id) },
      { label: "Validity: soonest", by: (a, b) => (parseDate(a.validity) || Infinity) - (parseDate(b.validity) || Infinity) },
      { label: "Price: high to low", by: (a, b) => b.priceKg - a.priceKg },
    ],
  );
  const { rows: page, pager } = usePaged(rows, 6);
  const count = (t: string) => mine.filter(TABS[t]).length;

  return (
    <>
      <TradeHeader title="My Listings" subtitle="Manage your products without changing official mineral records." actions={<><DateRange /><PrimaryButton icon={IconPlus} onClick={() => setCreating(true)}>Create listings</PrimaryButton></>} />

      <StatGrid>
        <TradeStat label="Published" value={pad2(count("Published"))} note="Visible to authorized buyers" tone="violet" spark={[2, 4, 3, 5, 4, 6, 5]} />
        <TradeStat label="Reserved" value={kgs(reservedKg)} note="Reconciled to accepted commitments" spark={[3, 3, 4, 3, 5, 4, 6]} />
        <TradeStat label="Drafts" value={pad2(count("Drafts"))} note="Continue where you left off" tone="orange" spark={[2, 3, 2, 4, 5, 4, 6]} />
        <TradeStat label="Expiring soon" value={pad2(expiring.length)} note="Renew within 7 days" tone="red" spark={[1, 2, 1, 3, 2, 4, 5]} />
      </StatGrid>

      <Card className="flex flex-wrap items-center gap-x-7 gap-y-2 px-5 py-4">
        {MAIN.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`text-[15px] ${t === tab ? "font-semibold text-[#1F5B3A]" : "text-ink/80 hover:text-ink"}`}>{t} <span className="ml-1">{count(t)}</span></button>
        ))}
        <Popover trigger={(_, toggle) => <button onClick={toggle} className={`flex items-center gap-1 text-[15px] ${!MAIN.includes(tab) ? "font-semibold text-[#1F5B3A]" : "text-ink/80"}`}>{MAIN.includes(tab) ? "More" : tab} <IconChevronDown className="size-4" /></button>}>
          {(close) => ["Expired", "Withdrawn"].map((t) => <MenuItem key={t} active={tab === t} onClick={() => (setTab(t), close())}>{`${t} ${count(t)}`}</MenuItem>)}
        </Popover>
      </Card>

      <Card className="pt-5">
        <div className="px-5"><CardTitle action={controls}>Your mineral listings</CardTitle></div>
        <div className="mt-4 px-3">
          <table className="w-full text-left">
            <THead cols={["Listing / mineral", "Source lot", "Available / listed", "Asking price", "Validity", "Status", ""]} />
            <tbody>
              {page.map((l) => (
                <RowLink key={l.id} href={`/trade/listings/${l.id}`}>
                  <Td strong>{l.id} · {l.mineral}</Td>
                  <Td>{l.lotId}</Td>
                  <Td>{l.availableKg} / {kgs(l.listedKg)}</Td>
                  <Td>{usd(l.priceKg)} / kg</Td>
                  <Td>{l.validity || "Not set"}</Td>
                  <Td><StatusBadge tone={listingTone[l.status]}>{l.status}</StatusBadge></Td>
                  <td className="px-2 text-right" onClick={(e) => e.stopPropagation()}><RowMenu items={acts.menu(l)} /></td>
                </RowLink>
              ))}
              {page.length === 0 && <tr><td colSpan={7} className="px-3 py-6 text-center text-sm text-ink/60">No listings here.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination {...pager} noun="records" />
      </Card>

      <Split cols="xl:grid-cols-[1fr_400px]">
        <Card className="p-5">
          <h3 className="font-sans text-lg font-semibold">Inventory guardrail</h3>
          <p className="mt-3 text-[15px]">Offered + reserved + sold must remain within eligible inventory.</p>
          <p className="mt-2 text-sm text-ink/60">Source identity, origin and inspection attributes are linked read-only.</p>
        </Card>
        <Card className="p-5">
          <h3 className="font-sans text-lg font-semibold">Listing actions</h3>
          <p className="mt-3 flex flex-wrap gap-x-2 gap-y-2 text-[15px]">
            {LISTING_ACTIONS.map((a, i) => (
              <span key={a} className="flex items-center gap-2">
                <button onClick={() => setPick(a)} className="text-[#1F5B3A] hover:underline">{a}</button>
                {i < LISTING_ACTIONS.length - 1 && <span className="text-ink/40">·</span>}
              </span>
            ))}
          </p>
        </Card>
      </Split>
      {FOOTNOTE}

      {creating && <ListingModal onClose={() => setCreating(false)} />}
      {pick && <PickListingModal action={pick} onPick={(l) => acts.run(pick, l)} onClose={() => setPick(null)} />}
      {acts.modal}
    </>
  );
}
