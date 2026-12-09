"use client";

import { Select } from "@/components/ui/Select";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  IconArrowRight,
  IconCalendar,
  IconChartLine,
  IconFlame,
  IconMapPin,
  IconPackage,
  IconSearch,
  IconShieldCheck,
  IconShoppingCart,
  IconTargetArrow,
  IconUserCheck,
  IconWallet,
  type Icon as TablerIcon,
} from "@tabler/icons-react";
import { toast } from "@/components/ui";
import { PublicShell } from "@/components/landing/PublicShell";
import { OnChainListings } from "@/components/explorer/OnChainListings";
import { MineralArt } from "@/components/trade/common";
import { getState } from "@/lib/store";
import { shortHex, useSubgraph } from "@/lib/subgraph";
import { PHOTOS, mineralPhoto } from "@/lib/images";
import { USD_PER_KG } from "@/lib/supplyData";
import { approvedRole, type PortalRole } from "@/lib/wallet";

const money = (n: number) => (n >= 1000 ? `$${Math.round(n).toLocaleString("en-US")}` : `$${n.toFixed(2)}`);
const kg = (n: number) => `${n.toLocaleString("en-US")} kg`;
const CAN_BUY: PortalRole[] = ["Buyer", "Trader"];
const CAN_SELL: PortalRole[] = ["Miner", "Trader"];
const W = "mx-auto max-w-[1600px] px-6 lg:px-12";
const card = "rounded-[22px] bg-white shadow-[0_4px_24px_rgba(17,24,39,0.05)]";


type MarketData = {
  listings: { id: string; expiresAt: string; price: string; priceModel: string; seller: { id: string }; lot: { id: string; mineralName: string | null; quantity: string; site: { district: string; province: string } | null } }[];
  buyRequests: { id: string; buyer: { id: string }; mineralName: string; maxQuantity: string; maxPricePerKg: string; expiresAt: string }[];
  orders: { usdValue: string; lot: { mineralName: string | null } }[];
};
const MARKET_QUERY = `query {
  listings(first: 300, where: { status: "ACTIVE" }, orderBy: createdAt, orderDirection: desc) { id expiresAt price priceModel seller { id } lot { id mineralName quantity site { district province } } }
  buyRequests(first: 100, where: { status: "OPEN" }, orderBy: createdAt, orderDirection: desc) { id buyer { id } mineralName maxQuantity maxPricePerKg expiresAt }
  orders(first: 1000, where: { status_in: ["SETTLED", "RESOLVED"] }) { usdValue lot { mineralName } }
}`;
/** Still open: called only once data has arrived, never while the page is prerendered. */
const live = (x: { expiresAt: string }) => Number(x.expiresAt) * 1000 > Date.now();
const title = (m: string | null | undefined) => (m ? m.charAt(0) + m.slice(1).toLowerCase() : "Mineral");
/** A live on-chain listing, in the shape the market cards show. */
const toCard = (l: MarketData["listings"][number]) => {
  const availableKg = Number(l.lot.quantity) / 1000;
  const price = Number(l.price) / 1e6;
  return { id: l.id, mineral: title(l.lot.mineralName), product: `Lot #${l.lot.id}`, seller: shortHex(l.seller.id), origin: l.lot.site ? `${l.lot.site.district}, ${l.lot.site.province}` : "Rwanda", availableKg, priceKg: l.priceModel === "PER_KILOGRAM" ? price : availableKg ? price / availableKg : price };
};
/** An open on-chain buy request, in the shape the request cards show. */
const toRequest = (r: MarketData["buyRequests"][number]) => ({ id: r.id, mineral: title(r.mineralName), product: `Up to ${money(Number(r.maxPricePerKg) / 1e6)}/kg`, buyer: shortHex(r.buyer.id), city: "Per terms", deadline: new Date(Number(r.expiresAt) * 1000).toLocaleDateString(), offers: "Escrow-backed", remainingKg: Number(r.maxQuantity) / 1000 });
type Sort = "price-asc" | "price-desc" | "qty";
const SORTS: [Sort, string][] = [["qty", "Most available"], ["price-asc", "Lowest price"], ["price-desc", "Highest price"]];

const STEPS: [TablerIcon, string, string][] = [
  [IconWallet, "Connect a wallet", "Your address is your account."],
  [IconUserCheck, "Register as a buyer", "Instant; verification comes before a contract."],
  [IconShoppingCart, "Buy or make an offer", "Negotiate price and quantity with the seller."],
  [IconShieldCheck, "Receive a traced lot", "Every handover is signed, from mine to you."],
];

export default function MarketPage() {
  const router = useRouter();
  const { data } = useSubgraph<MarketData>(["public-market"], MARKET_QUERY, {}, { refetchMs: 30_000 });
  const [q, setQ] = useState("");
  const [mineral, setMineral] = useState("All");
  const [sort, setSort] = useState<Sort>("qty");

  const open = useMemo(() => (data ? data.listings.filter(live).map(toCard) : []), [data]);
  const openRequests = useMemo(() => (data ? data.buyRequests.filter(live).map(toRequest) : []), [data]);
  const board = useMemo(
    () =>
      Object.keys(USD_PER_KG)
        .map((m) => {
          const traded = (data?.orders ?? []).filter((o) => title(o.lot.mineralName) === m).reduce((n, o) => n + Number(o.usdValue) / 1e6, 0);
          const demandKg = openRequests.filter((r) => r.mineral === m).reduce((n, r) => n + r.remainingKg, 0);
          const listed = open.filter((l) => l.mineral === m).reduce((n, l) => n + l.availableKg, 0);
          return { m, price: USD_PER_KG[m], traded, demandKg, listed };
        })
        .sort((a, b) => b.traded - a.traded || b.listed - a.listed || a.m.localeCompare(b.m)),
    [data, open, openRequests],
  );
  const mostListed = [...board].filter((r) => r.listed > 0).sort((a, b) => b.listed - a.listed)[0];
  const totals = {
    listed: board.reduce((n, r) => n + r.listed, 0),
    demand: board.reduce((n, r) => n + r.demandKg, 0),
    traded: board.reduce((n, r) => n + r.traded, 0),
  };

  const minerals = ["All", ...new Set(open.map((l) => l.mineral))];
  const listings = open
    .filter((l) => (mineral === "All" || l.mineral === mineral) && (!q || `${l.product} ${l.seller} ${l.origin} ${l.mineral}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => (sort === "qty" ? b.availableKg - a.availableKg : sort === "price-asc" ? a.priceKg - b.priceKg : b.priceKg - a.priceKg));
  const requests = openRequests.slice(0, 6);

  /** Buying needs an approved buyer or trader wallet; everyone else registers first. */
  const gate = (allowed: PortalRole[], to: string, what: string) => {
    const role = approvedRole(getState());
    if (role && allowed.includes(role.role)) return router.push(to);
    toast(role ? `Your ${role.role} role can't ${what}. Choose another role.` : `Choose a role and register to ${what}`, "info");
    router.push("/register");
  };
  const pickMineral = (m: string) => {
    setMineral(m);
    document.getElementById("listings")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <PublicShell>
      {/* Header band */}
      <section className={`${W} pt-10`}>
        <div className="relative overflow-hidden rounded-[32px] px-8 py-12 text-white lg:px-14">
          <Image src={PHOTOS.pit} alt="" fill priority sizes="1600px" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#173f2a] via-[#1F5B3A]/90 to-[#1F5B3A]/40" />
          <div className="relative flex flex-wrap items-end justify-between gap-8">
            <div className="max-w-[620px]">
              <p className="text-sm font-semibold tracking-wider text-white/70 uppercase">MineNet marketplace</p>
              <h1 className="mt-3 text-[44px] leading-tight font-bold text-white lg:text-[52px]">Traceable minerals,<br />priced in the open.</h1>
              <p className="mt-4 text-[17px] text-white/80">See what is selling, at what price, and what buyers are asking for. Every lot here passed its checks. Open to everyone; register to buy.</p>
            </div>
            {mostListed && (
              <button onClick={() => pickMineral(mostListed.m)} className="flex items-center gap-3 rounded-full bg-white/15 px-5 py-4 text-left backdrop-blur hover:bg-white/25">
                <IconFlame className="size-7 text-accent" />
                <span><b className="block">Most {mostListed.m.toLowerCase()} on offer</b><span className="text-sm text-white/75">{kg(mostListed.listed)} listed now · see listings</span></span>
              </button>
            )}
          </div>
          <div className="relative mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
            {([
              [IconChartLine, String(board.length), "Minerals tracked"],
              [IconPackage, kg(totals.listed), "Listed now"],
              [IconTargetArrow, kg(totals.demand), "Open buyer demand"],
              [IconShoppingCart, money(totals.traded), "Traded on MineNet"],
            ] as [TablerIcon, string, string][]).map(([Icon, v, l]) => (
              <div key={l} className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-4 backdrop-blur">
                <Icon className="size-6 shrink-0 text-white/80" />
                <span><b className="block text-xl">{v}</b><span className="text-sm text-white/70">{l}</span></span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Price board */}
      <section className={`${W} pt-12`}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[30px] font-bold">Today&apos;s prices</h2>
            <p className="text-ink/65">Reference price per kg (indicative, not a live market quote). Click a mineral to see its listings.</p>
          </div>
        </div>
        <div className={`mt-5 overflow-hidden ${card}`}>
          <table className="w-full text-left text-[15px]">
            <thead><tr className="bg-page text-sm text-ink/70">{["Mineral", "Reference price / kg", "Traded value", "Open demand", "Listed now"].map((h) => <th key={h} className="px-5 py-3.5 font-normal">{h}</th>)}</tr></thead>
            <tbody>
              {board.map((r, i) => (
                <tr key={r.m} onClick={() => pickMineral(r.listed ? r.m : "All")} className="cursor-pointer border-b border-gray-100 last:border-0 hover:bg-primary-soft/30">
                  <td className="px-5 py-3.5">
                    <span className="flex items-center gap-3 font-medium">
                      <span className="w-4 text-xs text-ink/40">{i + 1}</span>
                      <Image src={mineralPhoto(r.m, 120)} alt="" width={40} height={40} className="size-10 rounded-full object-cover" />
                      {r.m}
                    </span>
                  </td>
                  <td className="px-5 font-semibold">{money(r.price)}</td>
                  <td className="px-5">{r.traded ? money(r.traded) : "—"}</td>
                  <td className="px-5">{r.demandKg ? kg(r.demandKg) : "—"}</td>
                  <td className="px-5">{r.listed ? kg(r.listed) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-5 py-3 text-xs text-ink/50">Indicative reference prices; traded value, demand and listings come from MineNet records. Not an external market feed.</p>
        </div>
      </section>

      {/* Listings */}
      <section id="listings" className={`${W} scroll-mt-24 pt-14`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-[30px] font-bold">Eligible lots for sale</h2>
            <p className="text-ink/65">{listings.length} {listings.length === 1 ? "listing" : "listings"} with a verified chain of custody.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex h-11 items-center gap-2 rounded-full bg-white px-4 shadow-sm">
              <IconSearch className="size-4 text-ink/50" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search minerals, sellers or origin" className="w-64 bg-transparent text-sm outline-none" />
            </label>
            <div className="w-52">
              <Select size="sm" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort listings">
                {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </Select>
            </div>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {minerals.map((m) => (
            <button key={m} onClick={() => setMineral(m)} className={`rounded-full px-4 py-2 text-sm font-medium transition ${mineral === m ? "bg-[#1F5B3A] text-white" : "bg-white text-ink/75 shadow-sm hover:text-[#1F5B3A]"}`}>{m}</button>
          ))}
        </div>
        {listings.length ? (
          <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {listings.map((l) => {
              const ref = USD_PER_KG[l.mineral];
              const vsRef = ref ? ((l.priceKg - ref) / ref) * 100 : 0;
              return (
                <div key={l.id} className={`flex flex-col p-3 ${card}`}>
                  <div className="relative">
                    <MineralArt mineral={l.mineral} className="h-40" />
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-[#1F5B3A]"><IconShieldCheck className="size-3.5" /> Eligible lot</span>
                  </div>
                  <div className="flex flex-1 flex-col px-2 pt-4 pb-1">
                    <p className="text-lg font-semibold">{l.product}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-sm text-ink/60"><IconMapPin className="size-4" /> {l.seller} · {l.origin}</p>
                    <div className="mt-4 mb-5 flex items-end justify-between">
                      <span><span className="block text-xs text-ink/55">Available</span><span className="font-medium">{kg(l.availableKg)}</span></span>
                      <span className="text-right"><span className="block text-xl font-semibold text-[#1F5B3A]">${l.priceKg} / kg</span>{ref ? <span className="text-xs text-ink/55">{vsRef === 0 ? "at" : `${Math.abs(vsRef).toFixed(0)}% ${vsRef > 0 ? "above" : "below"}`} reference</span> : null}</span>
                    </div>
                    <button onClick={() => gate(CAN_BUY, `/trade/listings/${l.id}`, "buy")} className="mt-auto w-full rounded-full bg-[#1F5B3A] py-3 text-sm font-medium text-white hover:bg-primary">Buy or make an offer</button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className={`mt-6 px-6 py-12 text-center ${card}`}>
            <p className="font-medium">No listings match.</p>
            <button onClick={() => (setMineral("All"), setQ(""))} className="mt-3 text-sm font-medium text-[#1F5B3A]">Clear filters</button>
          </div>
        )}
      </section>

      {/* Live listings read from the Marketplace contract (subgraph) */}
      <OnChainListings />

      {/* Buyer demand */}
      {requests.length > 0 && (
        <section className={`${W} pt-14`}>
          <h2 className="text-[30px] font-bold">What buyers are asking for</h2>
          <p className="text-ink/65">Open requests. Licensed miners and traders can answer them with an offer.</p>
          <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {requests.map((r) => (
              <div key={r.id} className={`flex flex-col p-6 ${card}`}>
                <div className="flex items-center gap-3">
                  <Image src={mineralPhoto(r.mineral, 120)} alt="" width={44} height={44} className="size-11 rounded-full object-cover" />
                  <span className="min-w-0 flex-1"><b className="block truncate">{r.product}</b><span className="text-sm text-ink/60">{r.buyer}</span></span>
                  <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-[#9a4a12]">{r.offers}</span>
                </div>
                <div className="mt-5 grid grid-cols-3 gap-3 text-sm">
                  <span><span className="block text-xs text-ink/55">Still needed</span><b>{kg(r.remainingKg)}</b></span>
                  <span><span className="block text-xs text-ink/55">Deliver to</span><b className="inline-flex items-center gap-1"><IconMapPin className="size-3.5" />{r.city}</b></span>
                  <span><span className="block text-xs text-ink/55">Deadline</span><b className="inline-flex items-center gap-1"><IconCalendar className="size-3.5" />{r.deadline}</b></span>
                </div>
                <button onClick={() => gate(CAN_SELL, `/trade/requests/${r.id}`, "make an offer")} className="mt-5 w-full rounded-full border border-gray-200 py-3 text-sm font-medium hover:border-[#1F5B3A] hover:text-[#1F5B3A]">Make an offer</button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* How buying works */}
      <section className={`${W} py-16`}>
        <div className="rounded-[32px] bg-gradient-to-br from-[#e3efe8] to-[#f2f7f4] px-8 py-12 lg:px-14">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="text-[30px] font-bold">How buying works</h2>
            <Link href="/register" className="inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-6 py-3.5 font-medium text-white hover:bg-primary">Choose role &amp; register <IconArrowRight className="size-5" /></Link>
          </div>
          <ol className="mt-8 grid gap-5 md:grid-cols-4">
            {STEPS.map(([Icon, t, d], i) => (
              <li key={t} className="relative rounded-[22px] bg-white p-6">
                <span className="absolute top-5 right-6 font-heading text-3xl font-bold text-ink/10">0{i + 1}</span>
                <span className="grid size-12 place-items-center rounded-full bg-primary-soft"><Icon className="size-6 text-[#1F5B3A]" /></span>
                <p className="mt-4 text-lg font-semibold">{t}</p>
                <p className="mt-1 text-[15px] text-ink/65">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </PublicShell>
  );
}
