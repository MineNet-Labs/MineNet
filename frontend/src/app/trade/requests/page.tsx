"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { IconArrowRight, IconChevronDown, IconPlus } from "@tabler/icons-react";
import { Card, DateRange, MenuItem, Pagination, Popover, PrimaryButton, usePaged } from "@/components/ui";
import { FOOTNOTE, StatusBadge, TradeHeader, requestTone } from "@/components/trade/common";
import { RequestModal } from "@/components/trade/forms";
import { useStore } from "@/lib/store";
import { parseDate } from "@/lib/data";
import { ME_ORG, kgs, type BuyerRequest } from "@/lib/trade";

const TABS = ["All requests", "My requests", "Saved"];
const SORT: Record<string, (a: BuyerRequest, b: BuyerRequest) => number> = {
  "Deadline: soonest": (a, b) => parseDate(a.deadline) - parseDate(b.deadline),
  "Deadline: latest": (a, b) => parseDate(b.deadline) - parseDate(a.deadline),
  "Largest quantity": (a, b) => b.remainingKg - a.remainingKg,
};

function Menu({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <Popover trigger={(_, t) => <button onClick={t} className={`flex items-center gap-1 text-[15px] ${value ? "font-semibold text-[#1F5B3A]" : "text-ink/80"}`}>{value || label} <IconChevronDown className="size-4" /></button>}>
      {(close) => (
        <>
          <MenuItem active={!value} onClick={() => (onChange(""), close())}>{`Any ${label.toLowerCase()}`}</MenuItem>
          {options.map((o) => <MenuItem key={o} active={value === o} onClick={() => (onChange(o), close())}>{o}</MenuItem>)}
        </>
      )}
    </Popover>
  );
}

export default function RequestsPage() {
  const q = useSearchParams();
  const s = useStore((x) => x);
  const [tab, setTab] = useState(TABS.includes(q.get("tab") ?? "") ? q.get("tab")! : "All requests");
  const [mineral, setMineral] = useState("");
  const [city, setCity] = useState("");
  const [sort, setSort] = useState("");
  const [matches, setMatches] = useState(false);
  const [open, setOpen] = useState(false);

  const myMinerals = new Set(s.tradeListings.filter((l) => l.seller === ME_ORG && ["Published", "Reserved", "Paused", "Draft"].includes(l.status) && l.availableKg > 0).map((l) => l.mineral));
  const openReq = s.buyerRequests.filter((r) => r.status !== "Closed");
  const matching = openReq.filter((r) => !r.mine && myMinerals.has(r.mineral));
  const rows = s.buyerRequests
    .filter((r) => (tab === "My requests" ? r.mine : tab === "Saved" ? s.savedRequests.includes(r.id) : r.status !== "Closed"))
    .filter((r) => (!matches || matching.includes(r)) && (!mineral || r.mineral === mineral) && (!city || r.city === city))
    .sort(SORT[sort] ?? (() => 0));
  const { rows: page, pager } = usePaged(rows, 4);

  return (
    <>
      <TradeHeader title="Buyer Requests" subtitle="Connect verified supply with buyer demand." actions={<><DateRange /><PrimaryButton icon={IconPlus} onClick={() => setOpen(true)}>Create Requests</PrimaryButton></>} />

      <Card className="flex flex-wrap items-center justify-between gap-4 !bg-[#E3F1E7] px-5 py-5">
        <div>
          <p className="text-lg font-semibold text-[#1F5B3A]">Supply meets demand</p>
          <p className="mt-1 text-sm text-[#1F5B3A]">{matching.length} request{matching.length === 1 ? "" : "s"} match your available minerals. Review requirements before submitting an offer.</p>
        </div>
        <button onClick={() => (setMatches((m) => !m), setTab("All requests"))} className="inline-flex items-center gap-1 rounded-full bg-white px-5 py-2.5 text-sm font-medium">{matches ? "Show all" : "View matches"} <IconArrowRight className="size-4" /></button>
      </Card>

      <Card className="flex flex-wrap items-center gap-x-7 gap-y-2 px-5 py-4">
        {TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={`text-[15px] ${t === tab ? "font-semibold text-[#1F5B3A]" : "text-ink/80 hover:text-ink"}`}>{t}</button>)}
        <Menu label="Mineral" value={mineral} onChange={setMineral} options={[...new Set(s.buyerRequests.map((r) => r.mineral))]} />
        <Menu label="Destination" value={city} onChange={setCity} options={[...new Set(s.buyerRequests.map((r) => r.city))]} />
        <Menu label="Deadline" value={sort} onChange={setSort} options={Object.keys(SORT)} />
      </Card>

      {page.map((r) => (
        <Card key={r.id} className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-sans text-xl font-semibold">{r.product}</h3>
              <p className="mt-1 text-xs text-ink/60">{r.id} • {r.buyer}{r.mine ? " (you)" : ""}</p>
            </div>
            <StatusBadge tone={requestTone[r.status]}>{r.status}</StatusBadge>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
            <p className="text-[17px] font-semibold">{kgs(r.remainingKg)} remaining</p>
            <p className="text-[15px] text-[#1F5B3A]">USD {r.minKg}–{r.maxKg} / kg</p>
            <p className="text-sm text-ink/60">{r.city} · {r.deadline}</p>
            <Link href={`/trade/requests/${r.id}`} className="inline-flex items-center justify-center gap-1 rounded-full bg-[#1F5B3A] px-6 py-3 text-sm font-medium text-white hover:bg-primary">View request <IconArrowRight className="size-4" /></Link>
          </div>
          <p className="mt-2 text-xs text-ink/60">Requirements: {r.requirements.join(" • ")}</p>
        </Card>
      ))}
      {page.length === 0 && <Card className="p-10 text-center text-ink/60">{tab === "Saved" ? "No saved requests yet. Save one from its page." : "No requests match these filters."}</Card>}
      {rows.length > 4 && <Card><Pagination {...pager} noun="requests" /></Card>}
      {FOOTNOTE}
      {open && <RequestModal onClose={() => setOpen(false)} />}
    </>
  );
}
