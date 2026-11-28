"use client";

import Link from "next/link";
import { useState } from "react";
import { IconHeart, IconHeartFilled, IconLayoutGrid, IconList, IconPlus, IconX } from "@tabler/icons-react";
import { Card, DateRange, FilterSelect, MenuItem, Modal, Pagination, Popover, PrimaryButton, usePaged } from "@/components/ui";
import { FOOTNOTE, MineralArt, THead, TradeHeader } from "@/components/trade/common";
import { useStore } from "@/lib/store";
import { kgs, toggleSaved, usd, type Listing } from "@/lib/trade";
import { parseDate } from "@/lib/data";
import { IconChevronDown } from "@tabler/icons-react";

const QTY: Record<string, (kg: number) => boolean> = { "Under 100 kg": (k) => k < 100, "100–500 kg": (k) => k >= 100 && k <= 500, "Over 500 kg": (k) => k > 500 };
const PRICE: Record<string, (p: number) => boolean> = { "Under $50 / kg": (p) => p < 50, "$50–100 / kg": (p) => p >= 50 && p <= 100, "Over $100 / kg": (p) => p > 100 };
const SORTS: Record<string, (a: Listing, b: Listing) => number> = {
  "Newest first": (a, b) => b.id.localeCompare(a.id),
  "Price: low to high": (a, b) => a.priceKg - b.priceKg,
  "Price: high to low": (a, b) => b.priceKg - a.priceKg,
  "Quantity: most first": (a, b) => b.availableKg - a.availableKg,
  "Valid longest": (a, b) => parseDate(b.validity) - parseDate(a.validity),
};

export default function MarketplacePage() {
  const s = useStore((x) => x);
  const [f, setF] = useState({ mineral: "", origin: "", qty: "", price: "", verification: "", delivery: "" });
  const [sort, setSort] = useState("Newest first");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [saved, setSaved] = useState(false);
  const [compare, setCompare] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  const eligible = s.tradeListings.filter((l) => l.status === "Published" && l.availableKg > 0);
  const rows = eligible
    .filter((l) => (!saved || s.savedListings.includes(l.id)) && (!f.mineral || l.mineral === f.mineral) && (!f.origin || l.origin === f.origin) && (!f.qty || QTY[f.qty](l.availableKg)) && (!f.price || PRICE[f.price](l.priceKg)) && (!f.verification || f.verification === "Inspected lot") && (!f.delivery || f.delivery === "Collection / delivery"))
    .sort(SORTS[sort]);
  const { rows: page, pager } = usePaged(rows, 6);
  const toggleCompare = (id: string) => setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 3 ? c : [...c, id]));
  const compared = s.tradeListings.filter((l) => compare.includes(l.id));

  return (
    <>
      <TradeHeader
        title={saved ? "Saved listings" : "Marketplace"}
        subtitle="Discover eligible minerals from the MineNet network."
        actions={<><DateRange /><PrimaryButton icon={saved ? IconX : IconPlus} onClick={() => setSaved((v) => !v)}>{saved ? "All listings" : "Saved listings"}</PrimaryButton></>}
      />

      <Card className="flex flex-wrap items-center gap-3 px-5 py-4">
        <FilterSelect label="Mineral type" value={f.mineral} onChange={set("mineral")} options={[...new Set(eligible.map((l) => l.mineral))]} />
        <FilterSelect label="Origin" value={f.origin} onChange={set("origin")} options={[...new Set(eligible.map((l) => l.origin))]} />
        <FilterSelect label="Quantity" value={f.qty} onChange={set("qty")} options={Object.keys(QTY)} />
        <FilterSelect label="Price / USD" value={f.price} onChange={set("price")} options={Object.keys(PRICE)} />
        <FilterSelect label="Verification" value={f.verification} onChange={set("verification")} options={["Inspected lot"]} />
        <FilterSelect label="Delivery" value={f.delivery} onChange={set("delivery")} options={["Collection / delivery"]} />
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3 pl-2">
        <p className="font-semibold">{rows.length} eligible listing{rows.length === 1 ? "" : "s"}</p>
        <div className="flex items-center gap-5 text-sm text-ink/70">
          {compare.length > 0 && <button onClick={() => setShowCompare(true)} className="rounded-full bg-[#1F5B3A] px-4 py-1.5 font-medium text-white">Compare {compare.length}</button>}
          <Popover align="right" trigger={(_, t) => <button onClick={t} className="flex items-center gap-1">{sort} <IconChevronDown className="size-4" /></button>}>
            {(close) => Object.keys(SORTS).map((k) => <MenuItem key={k} active={sort === k} onClick={() => (setSort(k), close())}>{k}</MenuItem>)}
          </Popover>
          <span className="flex items-center gap-2">
            <button onClick={() => setView("grid")} className={`flex items-center gap-1 ${view === "grid" ? "font-semibold text-[#1F5B3A]" : ""}`}><IconLayoutGrid className="size-4" /> Grid</button>/
            <button onClick={() => setView("list")} className={`flex items-center gap-1 ${view === "list" ? "font-semibold text-[#1F5B3A]" : ""}`}><IconList className="size-4" /> List</button>
          </span>
        </div>
      </div>

      {rows.length === 0 ? (
        <Card className="p-10 text-center text-ink/60">{saved ? "No saved listings yet. Tap the heart on a listing to save it." : "No listings match these filters."}</Card>
      ) : view === "grid" ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {page.map((l) => {
            const fav = s.savedListings.includes(l.id);
            const inCmp = compare.includes(l.id);
            return (
              <Card key={l.id} className="p-3">
                <div className="relative">
                  <MineralArt mineral={l.mineral} className="h-28" />
                  <span className="absolute top-3 left-3 rounded-full bg-[#E3F4E8] px-3 py-1 text-xs text-[#1F5B3A]">Eligible lot</span>
                  <button onClick={() => toggleSaved(l.id)} aria-label={fav ? "Remove from saved" : "Save listing"} className="absolute top-2.5 right-3 text-[#1F5B3A]">
                    {fav ? <IconHeartFilled className="size-6" /> : <IconHeart className="size-6" />}
                  </button>
                </div>
                <div className="px-2 pt-4 pb-1">
                  <p className="text-lg font-semibold">{l.product}</p>
                  <p className="text-xs text-ink/60">{l.seller} • Rwanda · {l.origin}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[15px]">{kgs(l.availableKg)} available</span>
                    <span className="text-lg font-semibold text-[#1F5B3A]">{usd(l.priceKg)} / kg</span>
                  </div>
                  <p className="mt-1 text-xs text-ink/60">Linked source records · {l.delivery}</p>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <Link href={`/trade/listings/${l.id}`} className="rounded-full bg-[#1F5B3A] py-2.5 text-center text-sm font-medium text-white hover:bg-primary">View listing</Link>
                    <button onClick={() => toggleCompare(l.id)} disabled={!inCmp && compare.length >= 3} className={`rounded-full py-2.5 text-sm disabled:opacity-50 ${inCmp ? "bg-[#E3F4E8] font-medium text-[#1F5B3A]" : "bg-page text-ink/70"}`}>{inCmp ? "Comparing ✓" : "Compare +"}</button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="px-3 pt-3">
          <table className="w-full text-left text-[13px]">
            <THead cols={["Listing", "Seller", "Origin", "Available", "Price", "Valid until", ""]} />
            <tbody>
              {page.map((l) => (
                <tr key={l.id} className="border-b border-gray-100 last:border-0">
                  <td className="px-3 py-3 font-medium"><Link href={`/trade/listings/${l.id}`} className="hover:text-[#1F5B3A] hover:underline">{l.id} · {l.product}</Link></td>
                  <td className="px-3 text-ink/70">{l.seller}</td>
                  <td className="px-3 text-ink/70">{l.origin}</td>
                  <td className="px-3 text-ink/70">{kgs(l.availableKg)}</td>
                  <td className="px-3 font-medium text-[#1F5B3A]">{usd(l.priceKg)} / kg</td>
                  <td className="px-3 text-ink/70">{l.validity}</td>
                  <td className="px-3 text-right"><button onClick={() => toggleSaved(l.id)} aria-label="Save listing" className="text-[#1F5B3A]">{s.savedListings.includes(l.id) ? <IconHeartFilled className="size-5" /> : <IconHeart className="size-5" />}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      {rows.length > 6 && <Card><Pagination {...pager} noun="listings" /></Card>}
      {FOOTNOTE}

      {showCompare && compared.length > 0 && (
        <Modal title="Compare listings" subtitle="Side by side, from the linked source records." onClose={() => setShowCompare(false)} width={820}>
          <table className="w-full text-left text-sm">
            <tbody>
              {([["Product", (l: Listing) => l.product], ["Seller", (l: Listing) => l.seller], ["Origin", (l: Listing) => l.origin], ["Available", (l: Listing) => kgs(l.availableKg)], ["Price", (l: Listing) => `${usd(l.priceKg)} / kg`], ["Value of available", (l: Listing) => usd(l.availableKg * l.priceKg)], ["Valid until", (l: Listing) => l.validity], ["Source lot", (l: Listing) => l.lotId]] as const).map(([k, get]) => (
                <tr key={k} className="border-b border-gray-100 last:border-0">
                  <th className="py-2.5 pr-4 font-normal text-ink/60">{k}</th>
                  {compared.map((l) => <td key={l.id} className="py-2.5 pr-4 font-medium">{get(l)}</td>)}
                </tr>
              ))}
              <tr>
                <th />
                {compared.map((l) => (
                  <td key={l.id} className="pt-4 pr-4">
                    <Link href={`/trade/listings/${l.id}`} className="mr-3 text-sm font-medium text-[#1F5B3A] hover:underline">Open</Link>
                    <button onClick={() => toggleCompare(l.id)} className="text-sm text-ink/60 hover:underline">Remove</button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </Modal>
      )}
    </>
  );
}
