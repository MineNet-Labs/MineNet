"use client";

import { BrandLogo } from "@/components/brand/BrandLogo";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import {
  IconArrowRight,
  IconBell,
  IconBolt,
  IconBox,
  IconBuildingBank,
  IconBuildingFactory2,
  IconBuildingWarehouse,
  IconChevronDown,
  IconDots,
  IconDownload,
  IconFileSearch,
  IconGavel,
  IconInfoCircle,
  IconLayoutDashboard,
  IconPick,
  IconSearch,
  IconShieldCheck,
  IconShoppingCart,
  IconStar,
  IconTemperature,
  IconTruck,
  IconUsers,
  IconCertificate,
  IconBuildingStore,
  IconCircleCheck,
  IconClipboardList,
  IconFileText,
  IconMapPin,
  IconUserCheck,
  IconWallet,
  IconChartBar,
  IconCalendar,
  IconPlus,
  IconActivity,
  IconKey,
  IconUsersGroup,
  type Icon as TablerIcon,
} from "@tabler/icons-react";
import { PublicShell } from "@/components/landing/PublicShell";
import { WalletButton } from "@/components/wallet/ConnectWallet";
import { useStore } from "@/lib/store";
import { activityByDay, networkActivity } from "@/lib/admin";
import { resolveHome } from "@/lib/onchainHome";
import { fmtKg } from "@/lib/data";
import { firstName } from "@/components/ui";
import { ownerNav } from "@/components/layout/Sidebar";

/* ------------------------------------------------------------------ theme */

const GREEN = "#1F5B3A";
const FOREST = "#0f2419";
const ORANGE = "#d0751a";
const EARTH = "#904e22";

/** Real photographs (Unsplash licence), loaded straight from Unsplash's CDN. */
const unsplash = (id: string, w = 800) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;
const PHOTO = {
  vault: unsplash("1582139329536-e7284fece509"), // steel vault door
  miner: unsplash("1759405185723-02e6c84c9772"), // miner with a headlamp
  nuggets: unsplash("1705073703601-eed67020c5ee"), // gold nugget close-up
  lab: unsplash("1614935151651-0bea6508db6b"), // assay lab, pipette and test tubes
  padlock: unsplash("1555529902-5261145633bf"), // padlock
  haul: unsplash("1709489662983-3674d790b224"), // truck on a mine road
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Extracted kilograms per month, from the extraction records. */
function useMonthly() {
  const records = useStore((s) => s.records);
  const by = new Map<string, number>();
  for (const r of records) {
    const [mon, , year] = r.date.replace(",", "").split(" ");
    const key = `${year}-${String(MONTHS.indexOf(mon)).padStart(2, "0")}`;
    by.set(key, (by.get(key) ?? 0) + r.quantityKg);
  }
  return [...by.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, kg]) => ({ label: MONTHS[Number(k.slice(5))], kg }));
}

/* ------------------------------------------------------------- content */

const OVERVIEW: [TablerIcon, string, string][] = [
  [IconBolt, "Real-time mineral traceability", "Every lot is followed from the pit to the buyer. Each handover is signed by both sides and anchored the moment it happens, so its history has no gaps."],
  [IconShieldCheck, "Refinery & regulator oversight", "Refineries certify purity, and RMB inspectors and customs officers act on the same record. They can approve, freeze or clear a lot, with every decision anchored."],
  [IconGavel, "Dispute management system", "When a weight, grade or payment is contested, the signed handovers, assays and photos are already attached to the case for a fast, fair resolution."],
];

const CAPABILITIES: [string, string, string][] = [
  ["Blockchain-based traceability", "End-to-end mineral tracking with tamper-proof records, so every supply chain can be verified.", PHOTO.vault],
  ["Multi-role architecture", "Separate portals for each supply chain actor, with access checked against the role approved for their wallet.", PHOTO.miner],
  ["Mineral tokenization", "ERC-721 lot passports that carry proof of origin, grade, status and current custodian for each lot.", PHOTO.nuggets],
  ["Validation workflow", "Inspectors and regulators validate lots before trade, keeping the data trustworthy across the supply chain.", PHOTO.lab],
  ["Real-time role control", "Regulators approve and revoke roles, and the change shows in every portal straight away.", PHOTO.padlock],
  ["Base Layer 2 optimized", "Low gas fees and fast confirmation, so even small artisanal lots can be recorded and traded.", PHOTO.haul],
];

const ROLES: [TablerIcon, string, string][] = [
  [IconPick, "Mining enterprises", "Register mineral origins and prove ownership with ERC-721 lot passports on-chain."],
  [IconBuildingFactory2, "Refining enterprises", "Process and certify minerals, with every refinement stage documented and tamper-proof."],
  [IconBuildingWarehouse, "Warehouse enterprises", "Track inventory and storage conditions, with every seal checked at handover."],
  [IconTruck, "Transport companies", "Move sealed lots across the supply chain with GPS check-ins and a digital pass."],
  [IconTemperature, "Inspectors", "Validate mineral quality and site compliance through transparent inspection workflows."],
  [IconBuildingBank, "Regulators", "RMB and RRA customs approve licences and roles, freeze suspect lots and publish the official reports."],
  [IconFileSearch, "Auditors", "Check supply chain integrity with a complete on-chain audit trail for every lot."],
  [IconShoppingCart, "Buyers", "Buy with the full chain of custody behind every kilogram."],
];

/** Tiles of the ecosystem cluster: [icon, label, background, column]. */
const TILES: [TablerIcon, string, string, 0 | 1 | 2][] = [
  [IconTruck, "Transporters", ORANGE, 0],
  [IconBuildingWarehouse, "Warehouse", "#16301f", 0],
  [IconFileSearch, "Auditors", "#16301f", 0],
  [IconTemperature, "Inspectors", "#2f8f63", 1],
  [IconShoppingCart, "Buyers", GREEN, 1],
  [IconBuildingBank, "Regulators", EARTH, 1],
  [IconBuildingFactory2, "Refineries", "#b8892f", 2],
  [IconPick, "Miners", "#16301f", 2],
];

const FAQS: [string, string][] = [
  ["How does MineNet enhance mineral traceability?", "Each lot gets an on-chain passport when it is registered at the mine. Every handover after that (warehouse, transport, processing, refining, export) is signed by both sides and anchored on Base, so a buyer sees the full, unaltered history."],
  ["How do different roles work in the platform?", "Each actor has its own portal: miners, transporters, warehouses, refineries, traders, insurers, inspectors and regulators. Your wallet's approved role decides which portal you see and what you can sign."],
  ["What blockchain technology powers MineNet?", "MineNet anchors its records on Base, an Ethereum Layer 2. Fees are low and confirmation is fast, so every handover and inspection can be recorded, not only the large shipments."],
  ["How does tokenization of minerals work?", "Each lot is minted as an ERC-721 lot passport. It carries the origin site, grade, status and current custodian, and it moves with the lot through the chain."],
  ["How does the validation process ensure mineral integrity?", "A lot can only be listed or exported once its site licence, inspection and assay checks have passed. Inspectors recommend, and a senior regulator gives final approval for severe findings."],
  ["How does MineNet resolve disputes in the supply chain?", "A contested weight, grade or payment opens a case. The signed handovers, assays and photos are attached to it, and the parties, the insurer or the regulator resolve it on the record."],
];

/* ------------------------------------------- sections from PR #15 (landing polish) */

const MODULES: [TablerIcon, string, string][] = [
  [IconMapPin, "Mining Sites", "Manage sites and operations"],
  [IconPick, "Mine Shafts", "Monitor shaft activities"],
  [IconClipboardList, "Extraction Records", "Record extraction activities"],
  [IconBox, "Mineral Lots", "Track and manage lots"],
  [IconShieldCheck, "Inspections", "Conduct and review inspections"],
  [IconUsers, "Workers", "Manage your workforce and payroll"],
  [IconFileText, "Documents & Licences", "Handle permits and licences"],
  [IconChartBar, "Reports", "Generate comprehensive reports"],
];

const STEPS: [TablerIcon, string, string][] = [
  [IconWallet, "Connect your wallet", "Your wallet address is your identity. No passwords to remember."],
  [IconUserCheck, "Choose your role", "Miner, trader, transporter, buyer… Pick one and send your documents."],
  [IconCertificate, "Get approved", "The authority for that role reviews it. Some roles start instantly."],
  [IconBuildingStore, "Trade and trace", "Every lot, offer and payment is recorded and traceable end to end."],
];

/** The four points orbiting the logo; hovering one stops the orbit and explains it. */
const ORBIT: { icon: TablerIcon; title: string; text: string; pos: string }[] = [
  { icon: IconChartBar, title: "Live insight", text: "Production, sales and prices update as records come in, so decisions use today's numbers.", pos: "left-1/2 top-0 -translate-x-1/2 -translate-y-1/2" },
  { icon: IconShieldCheck, title: "Verified compliance", text: "Licences, inspections and certificates are checked before a lot can be listed or exported.", pos: "right-0 top-1/2 translate-x-1/2 -translate-y-1/2" },
  { icon: IconUsers, title: "People first", text: "Workers are paid on time from the owner's wallet, and every site has a responsible manager.", pos: "bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2" },
  { icon: IconFileText, title: "One record", text: "From the mine to the buyer, each handover is signed by both sides and kept in one history.", pos: "left-0 top-1/2 -translate-x-1/2 -translate-y-1/2" },
];

function Kicker({ children }: { children: React.ReactNode }) {
  return <p className="flex items-center gap-3 text-xs font-semibold tracking-wider text-accent uppercase"><span className="h-0.5 w-6 rounded-full bg-accent" />{children}</p>;
}

function Orbit() {
  return (
    <div className="group/orbit relative mx-auto aspect-square w-full max-w-[400px]">
      <div className="absolute inset-0 rounded-full border border-[#1F5B3A]/10" />
      <div className="absolute inset-[18%] rounded-full border border-[#1F5B3A]/10" />
      <div className="absolute inset-[34%] grid place-items-center rounded-full bg-white shadow-[0_10px_40px_rgba(31,91,58,0.12)]">
        <Image src="/brand/minenet-mark.png" alt="MineNet" width={72} height={72} />
      </div>
      {/* The ring turns; each badge turns back so it stays upright. Hover pauses everything. */}
      <div className="absolute inset-0 animate-[spin_28s_linear_infinite] group-hover/orbit:[animation-play-state:paused]">
        {ORBIT.map(({ icon: Icon, title, text, pos }) => (
          <div key={title} className={`absolute ${pos}`}>
            <div className="animate-[spin_28s_linear_infinite_reverse] group-hover/orbit:[animation-play-state:paused]">
              <div className="group/dot relative">
                <button aria-label={title} className="grid size-16 place-items-center rounded-full bg-white shadow-[0_8px_24px_rgba(31,91,58,0.15)] transition hover:scale-110 hover:bg-[#1F5B3A] focus:bg-[#1F5B3A]">
                  <Icon className="size-7 text-[#1F5B3A] transition group-hover/dot:text-white" />
                </button>
                <div className="pointer-events-none invisible absolute top-full left-1/2 z-20 mt-3 w-60 -translate-x-1/2 rounded-2xl bg-[#173f2a] p-4 text-left text-white opacity-0 shadow-xl transition group-hover/dot:visible group-hover/dot:opacity-100 group-focus-within/dot:visible group-focus-within/dot:opacity-100">
                  <span className="absolute -top-1.5 left-1/2 size-3 -translate-x-1/2 rotate-45 bg-[#173f2a]" />
                  <p className="font-semibold">{title}</p>
                  <p className="mt-1 text-sm text-white/80">{text}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------- decorative pieces */

/** Mineral photo cut into a ring (StoneProof-style hero accent). */
function StoneRing({ className }: { className?: string }) {
  return (
    <div className={`overflow-hidden rounded-full shadow-[0_30px_60px_rgba(144,78,34,0.25)] ${className}`} style={{ WebkitMaskImage: "radial-gradient(circle, transparent 29%, #000 30%)", maskImage: "radial-gradient(circle, transparent 29%, #000 30%)" }}>
      <Image src="/images/landing/gold-nugget.jpg" alt="Raw gold nugget" fill sizes="176px" className="object-cover object-[45%_50%]" />
    </div>
  );
}

/** Faint hand-drawn curves behind the dark sections. */
function Swirls() {
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden>
      <g fill="none" stroke="#deb892" strokeOpacity="0.07" strokeWidth="18" strokeLinecap="round">
        <path d="M-40 760 C 180 560, 120 300, 380 320 S 560 760, 820 600 S 1100 160, 1480 260" />
        <path d="M120 -40 C 220 180, 60 360, 260 480" />
        <path d="M1220 940 C 1180 700, 1400 640, 1360 420" />
      </g>
    </svg>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return <span className="inline-block rounded-full bg-[#1F5B3A] px-3.5 py-1 text-[11px] font-bold tracking-[0.12em] text-white uppercase">{children}</span>;
}

/* --------------------------------------------------- dashboard mock-ups */

function MockSidebar({ workspace, items }: { workspace: string; items: [TablerIcon, string, number?][] }) {
  return (
    <aside className="hidden w-[22%] min-w-[170px] shrink-0 border-r border-gray-100 bg-white p-4 sm:block">
      <div className="flex items-center gap-2">
        <BrandLogo variant="mark" height={22} />
        <div className="leading-tight">
          <p className="text-[12px] font-bold">MineNet</p>
          <p className="text-[9px] text-ink/50">{workspace}</p>
        </div>
      </div>
      <p className="mt-4 flex items-center gap-1.5 rounded-lg bg-page px-2.5 py-1.5 text-[10px] text-ink/40"><IconSearch className="size-3" /> Search here…</p>
      <ul className="mt-3 space-y-0.5">
        {items.map(([Icon, label, badge], i) => (
          <li key={label} className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[10.5px] ${i === 0 ? "bg-primary-soft font-semibold text-[#1F5B3A]" : "text-ink/65"}`}>
            <Icon className="size-3.5" /> <span className="flex-1">{label}</span>
            {badge ? <span className="grid size-4 place-items-center rounded-full bg-[#1F5B3A] text-[8px] text-white">{badge}</span> : null}
          </li>
        ))}
      </ul>
    </aside>
  );
}

function MockTopbar({ crumb }: { crumb: string }) {
  return (
    <div className="flex items-center justify-between border-b border-gray-100 px-5 py-2.5 text-[10px] text-ink/50">
      <span className="flex items-center gap-2"><IconLayoutDashboard className="size-3.5" /><IconStar className="size-3.5" /> {crumb}</span>
      <span className="flex items-center gap-2.5"><IconBell className="size-3.5" /><IconUsers className="size-3.5" /></span>
    </div>
  );
}

/** Tiny sparkline for the KPI cards. */
function Spark({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return null;
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * 60},${22 - (v / max) * 20}`).join(" ");
  return <svg viewBox="0 0 60 24" className="h-6 w-14" aria-hidden><polyline points={pts} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" /></svg>;
}

/** The protocol admin workspace preview under the hero, from this browser's records (same data as /admin). */
function AdminMockup() {
  // Built from the browser's saved records and today's date: render after mount (the page itself is prerendered).
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  return mounted ? <AdminMockupBody /> : <div className="h-[300px] rounded-t-[18px] border border-b-0 border-gray-200 bg-white sm:h-[360px]" />;
}

const noopSubscribe = () => () => {};

function AdminMockupBody() {
  const s = useStore((x) => x);
  const admin = s.adminSigners.find((x) => x.id === s.adminSessionId) ?? s.adminSigners[0];
  const activity = networkActivity(s);
  const days = activityByDay(activity, 14);
  const peak = Math.max(1, ...days.map((d) => d.count));
  const active = s.regulators.filter((r) => r.status === "Active");
  const kpis: [string, string | number, string, string][] = [
    ["Regulators", active.length, GREEN, "#e6efe8"],
    ["Participants", s.participants.length, "#2f8f63", "#e7f5ec"],
    ["Roles enabled", `${s.roleConfig.filter((c) => c.enabled).length}/${s.roleConfig.length}`, ORANGE, "#fdeee2"],
    ["Actions (7 d)", days.slice(-7).reduce((n, d) => n + d.count, 0), "#8b7cf6", "#eeecfd"],
  ];
  const unread = s.adminNotices.filter((n) => !n.read).length;
  return (
    <div className="flex overflow-hidden rounded-t-[18px] border border-b-0 border-gray-200 bg-white text-ink shadow-[0_-10px_60px_rgba(31,91,58,0.15)]">
      <MockSidebar workspace="Admin workspace" items={[[IconLayoutDashboard, "Overview"], [IconBuildingBank, "Regulators", active.length], [IconKey, "Roles & Authorities"], [IconUsersGroup, "Participants"], [IconActivity, "Network Activity"], [IconBell, "Notifications", unread]]} />
      <div className="min-w-0 flex-1 bg-[#fbfcfb]">
        <MockTopbar crumb="Admin / Overview" />
        <div className="p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[15px] font-bold">Hey there, {admin?.name.split(" ")[0] ?? "Admin"}!</p>
              <p className="text-[10px] text-ink/50">Welcome back, here is today&apos;s MineNet network.</p>
            </div>
            <div className="flex gap-1.5 text-[9.5px] font-medium">
              <span className="flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2.5 py-1"><IconDownload className="size-3" /> Download report</span>
              <span className="rounded-full bg-[#1F5B3A] px-2.5 py-1 text-white">Onboard regulator</span>
              <span className="grid size-6 place-items-center rounded-full border border-gray-200 bg-white"><IconDots className="size-3" /></span>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {kpis.map(([label, n, c, soft]) => (
              <div key={label} className="rounded-xl border-[1.5px] bg-white p-3 text-center" style={{ borderColor: c }}>
                <span className="mx-auto grid size-7 place-items-center rounded-lg" style={{ background: soft, color: c }}><IconBox className="size-4" /></span>
                <p className="mt-2 text-lg leading-none font-bold">{typeof n === "number" ? n.toLocaleString() : n}</p>
                <p className="mt-1 text-[9.5px] text-ink/55">{label}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-xl border border-gray-100 bg-white p-3">
            <p className="flex justify-between text-[10.5px] font-semibold">Network activity overall <IconDots className="size-3.5 text-ink/40" /></p>
            <div className="mt-3 flex h-10 items-end gap-1">
              {days.map((d, i) => <span key={d.label} className="flex-1 rounded-sm" style={{ height: `${Math.max(10, (d.count / peak) * 100)}%`, background: i === days.length - 1 ? ORANGE : GREEN, opacity: d.count ? 0.85 : 0.15 }} />)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The miner workspace preview inside the laptop frame: the company owner's Overview, from this browser's records. */
function MinerMockup() {
  // Built from the browser's saved records: render after mount (the page itself is prerendered).
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  return mounted ? <MinerMockupBody /> : <div className="h-full bg-white" />;
}

function MinerMockupBody() {
  const s = useStore((x) => x);
  const owner = s.members.find((m) => m.role === "Owner") ?? s.members[0];
  const monthly = useMonthly().slice(-6);
  const active = s.sites.filter((x) => x.status === "Active").length;
  const extracted = s.records.filter((r) => r.status === "Approved").reduce((t, r) => t + r.quantityKg, 0);
  const pending = s.inspections.filter((i) => i.status === "Pending" || i.status === "Scheduled").length;
  const unread = s.notices.filter((n) => !n.read).length;
  // The same four tiles as the real Overview (StatCard: tone outline, tinted icon, sparkline).
  const kpis: [TablerIcon, string, string, string, string, number[]][] = [
    [IconPick, "Registered Sites", String(s.sites.length), "#F0913F", "#fdeee2", []],
    [IconBox, "Mineral Lots", String(s.lots.length), "#F0913F", "#fdeee2", []],
    [IconTruck, "Extraction Recorded", fmtKg(extracted), GREEN, "#e6efe8", monthly.map((m) => m.kg)],
    [IconShieldCheck, "Pending Inspections", String(pending), "#F0913F", "#fdeee2", []],
  ];
  const peak = Math.max(1, ...monthly.map((m) => m.kg));
  const share = active / Math.max(1, s.sites.length);
  return (
    <div className="flex h-full overflow-hidden bg-white text-left text-ink">
      <MockSidebar workspace="Miner workspace" items={ownerNav.slice(0, 9).map((n): [TablerIcon, string, number?] => [n.icon, n.label, n.href === "/miner/approvals" ? s.approvals.filter((a) => a.status === "Pending").length || undefined : undefined])} />
      <div className="min-w-0 flex-1 bg-[#fbfcfb]">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-2.5 text-[10px] text-ink/50">
          <span className="font-medium text-ink/70">Overview</span>
          <span className="flex items-center gap-2.5">
            <span className="relative grid size-6 place-items-center rounded-full border border-gray-200 bg-white">
              <IconBell className="size-3" />
              {unread > 0 && <span className="absolute -top-1 -right-1 grid size-3 place-items-center rounded-full bg-[#e5484d] text-[7px] text-white">{unread}</span>}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="grid size-6 place-items-center rounded-full bg-primary-soft text-[9px] font-bold text-[#1F5B3A]">{owner?.name.charAt(0) ?? "M"}</span>
              <span className="hidden leading-tight sm:block">
                <span className="block text-[9.5px] font-semibold text-ink">{owner?.name ?? "Owner"}</span>
                <span className="block text-[8px]">Owner</span>
              </span>
              <IconChevronDown className="size-3" />
            </span>
          </span>
        </div>
        <div className="p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[15px] font-bold">Hey there, {firstName(owner?.name ?? "Miner")}!</p>
              <p className="text-[10px] text-ink/50">Welcome back, here is what&apos;s happening in your mining operations.</p>
            </div>
            <div className="flex gap-1.5 text-[9.5px] font-medium">
              <span className="flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2.5 py-1"><IconCalendar className="size-3" /> Last 30 days</span>
              <span className="flex items-center gap-1 rounded-full bg-[#1F5B3A] px-2.5 py-1 text-white"><IconPlus className="size-3" /> Register Lot at Site</span>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {kpis.map(([Icon, label, value, line, soft, spark]) => (
              <div key={label} className="rounded-xl border-[1.5px] bg-white p-2.5" style={{ borderColor: line }}>
                <div className="flex items-start justify-between">
                  <span className="grid size-6 place-items-center rounded-lg" style={{ background: soft, color: line === GREEN ? GREEN : ORANGE }}><Icon className="size-3.5" /></span>
                  <Spark values={spark} color={line} />
                </div>
                <p className="mt-1.5 text-[15px] leading-none font-bold whitespace-nowrap">{value}</p>
                <p className="mt-1 text-[8.5px] text-ink/55">{label}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-[1fr_150px] gap-3">
            <div className="rounded-xl border border-gray-100 bg-white p-3">
              <p className="flex items-center gap-1.5 text-[10.5px] font-semibold"><IconChartBar className="size-3.5" /> Production Overview</p>
              <div className="mt-3 flex h-16 items-end gap-1.5">
                {monthly.map((m) => (
                  <span key={m.label} className="flex flex-1 flex-col items-center gap-1">
                    <span className="w-full rounded-sm bg-[#1F5B3A]" style={{ height: `${Math.max(6, (m.kg / peak) * 52)}px`, opacity: m.kg ? 0.85 : 0.15 }} />
                    <span className="text-[7px] text-ink/45">{m.label}</span>
                  </span>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-gray-100 bg-white p-3">
              <p className="flex items-center gap-1.5 text-[10.5px] font-semibold"><IconMapPin className="size-3.5" /> Site Status</p>
              <div className="mt-2 flex items-center gap-2">
                <svg viewBox="0 0 36 36" className="size-14 -rotate-90" aria-hidden>
                  <circle cx="18" cy="18" r="15" fill="none" stroke="#F7D7BD" strokeWidth="4" />
                  <circle cx="18" cy="18" r="15" fill="none" stroke={GREEN} strokeWidth="4" strokeDasharray={`${share * 94.2} 94.2`} />
                </svg>
                <div className="text-[8.5px] leading-relaxed">
                  <p><b className="text-[13px]">{s.sites.length}</b> sites</p>
                  <p className="text-ink/60">{active} active</p>
                  <p className="text-ink/60">{s.sites.length - active} inactive</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- charts */

function LineChart({ data }: { data: { label: string; kg: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.kg));
  const W = 400;
  const H = 110;
  const pts = data.map((d, i) => [(i / Math.max(1, data.length - 1)) * W, H - 12 - (d.kg / max) * (H - 30)] as const);
  // Smooth curve through the points (Catmull-Rom → cubic Bézier).
  const path = pts.reduce((acc, [x, y], i) => {
    if (i === 0) return `M ${x} ${y}`;
    const [x0, y0] = pts[Math.max(0, i - 2)];
    const [x1, y1] = pts[i - 1];
    const [x3, y3] = pts[Math.min(pts.length - 1, i + 1)];
    return `${acc} C ${x1 + (x - x0) / 6} ${y1 + (y - y0) / 6}, ${x - (x3 - x1) / 6} ${y - (y3 - y1) / 6}, ${x} ${y}`;
  }, "");
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-28 w-full overflow-visible" aria-label="Extraction per month">
        <defs>
          <linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={GREEN} stopOpacity="0.28" />
            <stop offset="1" stopColor={GREEN} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${path} L ${W} ${H} L 0 ${H} Z`} fill="url(#area)" />
        <path d={path} fill="none" stroke={GREEN} strokeWidth="2.5" />
        {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.5" fill={GREEN} stroke="#fff" strokeWidth="2" />)}
      </svg>
      <div className="mt-2 flex justify-between text-xs text-ink/50">{data.map((d) => <span key={d.label}>{d.label}</span>)}</div>
    </div>
  );
}

function BarChart({ data }: { data: { label: string; kg: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.kg));
  return (
    <div className="flex h-24 items-end justify-between gap-3">
      {data.map((d, i) => (
        <div key={d.label} className="flex flex-1 flex-col items-center gap-1.5">
          <div className="w-full max-w-5 rounded-md" style={{ height: `${Math.max(8, (d.kg / max) * 64)}px`, background: i === data.length - 1 ? ORANGE : GREEN }} title={`${d.kg} kg`} />
          <span className="text-xs text-ink/50">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/* --------------------------------------------------------- accordions */

function FeatureAccordion() {
  const [open, setOpen] = useState(-1);
  return (
    <div className="space-y-4">
      {OVERVIEW.map(([Icon, title, text], i) => (
        <div key={title} className="rounded-2xl border border-gray-200 bg-white transition hover:border-[#1F5B3A]/40">
          <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} className="flex w-full items-center gap-4 px-5 py-5 text-left">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#1F5B3A] text-white"><Icon className="size-5" /></span>
            <span className="flex-1 text-[17px] font-semibold">{title}</span>
            <IconChevronDown className={`size-5 text-ink/50 transition ${open === i ? "rotate-180" : ""}`} />
          </button>
          {open === i && <p className="-mt-1 px-5 pb-5 pl-[76px] text-[15px] text-ink/65">{text}</p>}
        </div>
      ))}
    </div>
  );
}

function FaqCard({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`rounded-2xl border bg-white transition ${open ? "border-[#1F5B3A]/40 shadow-[0_8px_24px_rgba(31,91,58,0.08)]" : "border-gray-200"}`}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left text-[17px] font-semibold">
        {q}
        <IconChevronDown className={`size-5 shrink-0 text-ink/50 transition ${open ? "rotate-180 text-[#1F5B3A]" : ""}`} />
      </button>
      {open && <p className="-mt-1 px-5 pb-5 text-[15px] text-ink/65">{a}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ page */

export default function Landing() {
  const router = useRouter();
  const monthly = useMonthly();
  const last = monthly.at(-1);
  const prev = monthly.at(-2);
  const change = last && prev && prev.kg ? ((last.kg - prev.kg) / prev.kg) * 100 : 0;

  return (
    <PublicShell>
      {/* Hero */}
      <section id="home" className="relative z-10 scroll-mt-24 overflow-x-clip">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(31,91,58,0.14),transparent_70%),radial-gradient(30%_35%_at_0%_75%,rgba(208,117,26,0.18),transparent_70%)]" />
        {/* Floating mineral, top right: the nugget cut out, no frame (StoneProof-style) */}
        <div className="pointer-events-none absolute top-[220px] right-[4%] z-20 hidden w-[230px] motion-safe:animate-[float_7s_ease-in-out_infinite] md:block lg:right-[8%] lg:w-[300px]">
          <Image src="/images/landing/gold-nugget-cutout.png" alt="Raw gold nugget" width={362} height={334} priority sizes="300px" className="h-auto w-full drop-shadow-[0_30px_40px_rgba(144,78,34,0.4)]" />
        </div>
        <div className="relative mx-auto max-w-[900px] px-6 pt-16 text-center lg:pt-20">
          <Pill>Rwanda&apos;s mineral record</Pill>
          <h1 className="mt-5 font-heading text-[42px] leading-[1.08] font-bold tracking-tight lg:text-[60px]">
            Trust, Transparency &amp;
            <br />
            <span className="text-[#1F5B3A]">Traceability</span> in Mining
          </h1>
          <p className="mx-auto mt-6 max-w-[620px] text-[18px] leading-relaxed text-ink/70">The future of mineral traceability isn&apos;t about changing the industry. It&apos;s about securing it, empowering the people in it, and moving it forward with trust.</p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-5">
            <Link href="/register" className="inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-8 py-3.5 font-semibold text-white shadow-[0_10px_24px_rgba(31,91,58,0.3)] hover:bg-primary">Get started</Link>
            <WalletButton onConnected={(address) => void resolveHome(address).then(({ href }) => router.push(href))} className="!bg-white !px-6 !py-3 !text-[15px] !font-semibold !text-ink shadow-sm hover:!bg-page" />
          </div>
        </div>
        {/* Workspace preview, cut off by the next section */}
        <div className="relative mx-auto mt-14 max-w-[1080px] px-6">
          <div className="relative h-[300px] overflow-hidden sm:h-[360px]">
            <AdminMockup />
          </div>
        </div>
        {/* Ore ring on the seam between the hero and the next section */}
        <StoneRing className="absolute -bottom-28 left-[1.5%] z-20 hidden size-56 lg:block" />
      </section>

      {/* Overview of core features */}
      <section id="about" className="relative scroll-mt-24 border-t border-gray-200/70 bg-white">
        <div className="mx-auto max-w-[1280px] px-6 py-24 lg:px-10">
          <div className="mx-auto max-w-[680px] text-center">
            <h2 className="font-heading text-[36px] leading-tight font-bold lg:text-[46px]">Overview of our core features</h2>
            <p className="mt-4 text-[17px] text-ink/65">Everything a mine, a buyer and a regulator need to agree on where a mineral came from and who has held it since.</p>
          </div>
          <div className="mt-14 grid items-center gap-12 lg:grid-cols-[minmax(0,500px)_1fr] lg:gap-20">
            {/* Stats card */}
            <div className="rounded-[26px] border border-gray-200 bg-[#fbfcfb] p-6 shadow-[0_24px_60px_rgba(17,24,39,0.06)]">
              <p className="flex items-center justify-between text-lg font-bold">Total minerals mined <span className="grid size-8 place-items-center rounded-full bg-page"><IconInfoCircle className="size-4 text-ink/50" /></span></p>
              <div className="mt-5 rounded-2xl border border-gray-200 bg-white p-5">
                <p className="flex justify-between text-sm text-ink/55">Graph <IconDots className="size-4" /></p>
                <p className="mt-2 text-xs text-ink/50">Last month</p>
                <p className="font-heading text-3xl font-bold">{(last?.kg ?? 0).toLocaleString()} KG</p>
                <p className={`text-xs font-semibold ${change >= 0 ? "text-[#2f8f63]" : "text-danger"}`}>{change >= 0 ? "+" : ""}{change.toFixed(1)}%</p>
                <div className="mt-3"><LineChart data={monthly} /></div>
              </div>
              <div className="mt-4 rounded-2xl border border-gray-200 bg-white p-5">
                <p className="mb-4 flex justify-between text-sm text-ink/55">Analytics <IconDots className="size-4" /></p>
                <BarChart data={monthly} />
              </div>
            </div>
            {/* Features */}
            <div>
              <p className="text-[13px] font-bold tracking-[0.12em] text-accent uppercase">Rwanda&apos;s mineral record</p>
              <h3 className="mt-3 font-heading text-[30px] leading-tight font-bold lg:text-[38px]">Track minerals transparently and build trust across the supply chain.</h3>
              <p className="mt-4 max-w-[520px] text-[17px] text-ink/65">Real-time updates, actionable insights and the tools each role needs to run a clean mineral supply chain.</p>
              <div className="mt-8"><FeatureAccordion /></div>
            </div>
          </div>
        </div>
      </section>

      {/* Mineral traceability reimagined */}
      <section id="how-it-works" className="relative scroll-mt-24 overflow-hidden text-white" style={{ background: FOREST }}>
        <Swirls />
        <div className="relative mx-auto max-w-[1280px] px-6 py-24 lg:px-10">
          <h2 className="font-heading text-[36px] leading-tight font-bold text-white lg:text-[46px]">Mineral traceability reimagined</h2>
          <p className="mt-4 max-w-[640px] text-[18px] text-white/70">MineNet uses blockchain technology to bring transparency, trust and accountability to the entire mineral supply chain.</p>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map(([title, text, img]) => (
              <article key={title} className="group relative flex min-h-[400px] flex-col items-center overflow-hidden rounded-[22px] border border-white/10 bg-[#132c1f] px-7 pt-9 text-center transition hover:border-[#deb892]/40 hover:bg-white/[0.07]">
                <h3 className="text-[20px] font-semibold text-white">{title}</h3>
                <p className="mt-3 text-[15px] text-white/65">{text}</p>
                <div className="relative -mx-7 mt-auto h-52 self-stretch overflow-hidden rounded-b-[22px]">
                  <Image src={img} alt={title} fill unoptimized className="object-cover transition duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-b from-[#132c1f] via-[#132c1f]/10 to-transparent" />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How it works: four steps and the portal modules (from PR #15) */}
      <section className="mx-auto max-w-[1360px] px-6 py-24 lg:px-10">
        <div className="text-center">
          <div className="flex justify-center"><Kicker>How it works</Kicker></div>
          <h2 className="mt-3 text-[40px] leading-tight font-bold lg:text-[46px]">From Mine to Market, in Four Steps</h2>
          <p className="mt-3 text-ink/70">Connect, choose your role, get approved, and every step of the value chain is in one place.</p>
        </div>
        <ol className="mt-10 grid gap-4 md:grid-cols-4">
          {STEPS.map(([Icon, title, text], i) => (
            <li key={title} className="relative rounded-[22px] bg-white p-7 shadow-[0_4px_24px_rgba(17,24,39,0.04)]">
              <span className="absolute top-5 right-5 font-heading text-3xl font-bold text-ink/10">0{i + 1}</span>
              <span className="grid size-12 place-items-center rounded-full bg-primary-soft"><Icon className="size-6 text-[#1F5B3A]" /></span>
              <p className="mt-4 text-lg font-semibold">{title}</p>
              <p className="mt-1 text-[15px] text-ink/65">{text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
          {MODULES.map(([Icon, title, text]) => (
            <div key={title} className="rounded-[22px] bg-white p-6 text-center shadow-[0_4px_24px_rgba(17,24,39,0.04)]">
              <Icon className="mx-auto size-6 text-accent" />
              <p className="mt-3 font-semibold">{title}</p>
              <p className="text-sm text-ink/60">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Ecosystem */}
      <section id="ecosystem" className="scroll-mt-24 bg-white">
        <div className="mx-auto max-w-[1200px] px-6 py-24 lg:px-10">
          <div className="mx-auto max-w-[680px] text-center">
            <h2 className="font-heading text-[36px] leading-tight font-bold lg:text-[46px]">Our ecosystem</h2>
            <p className="mt-4 text-[19px] font-medium">Securing the mineral supply chain with blockchain technology</p>
            <p className="mt-2 text-[16px] text-ink/60">Each participant plays a vital role in a shared verification framework, keeping minerals honest from the mine to the market.</p>
          </div>
          <div className="mt-14 grid gap-6 lg:grid-cols-[1.05fr_1fr]">
            <div className="grid gap-x-8 gap-y-9 rounded-[24px] border border-gray-200 bg-[#fbfcfb] p-8 sm:grid-cols-2">
              {ROLES.map(([Icon, title, text]) => (
                <div key={title} className="flex gap-3.5">
                  <Icon className={`mt-0.5 size-6 shrink-0 ${title === "Regulators" ? "text-[#904e22]" : "text-[#1F5B3A]"}`} />
                  <div>
                    <p className="text-[17px] font-semibold">{title}</p>
                    <p className="mt-1.5 text-[14.5px] text-ink/65">{text}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="relative overflow-hidden rounded-[24px] p-8" style={{ background: FOREST }}>
              <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 500 560" preserveAspectRatio="none" aria-hidden>
                <path d="M470 40 C 260 -10, 40 160, 60 340 S 300 560, 480 420" fill="none" stroke="#ffffff" strokeOpacity="0.06" strokeWidth="46" strokeLinecap="round" />
              </svg>
              <div className="relative grid h-full grid-cols-3 gap-4">
                {[0, 1, 2].map((col) => (
                  <div key={col} className={`flex flex-col gap-4 ${col === 1 ? "" : "pt-16"}`}>
                    {TILES.filter((t) => t[3] === col).map(([Icon, label, bg]) => (
                      <div key={label} className="grid aspect-square place-items-center rounded-2xl p-2 text-center text-white shadow-[0_12px_30px_rgba(0,0,0,0.3)] transition hover:-translate-y-1" style={{ background: bg }}>
                        <div>
                          <Icon className="mx-auto size-8" />
                          <p className="mt-2 text-[14px] font-semibold sm:text-[16px]">{label}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why MineNet: orbit of benefits (from PR #15) */}
      <section className="mx-auto max-w-[1360px] px-6 py-24 lg:px-10">
        <div className="grid items-center gap-10 overflow-visible rounded-[32px] bg-gradient-to-br from-[#e3efe8] to-[#f2f7f4] px-8 py-14 lg:grid-cols-2 lg:px-14">
          <div>
            <Kicker>Why MineNet</Kicker>
            <h2 className="mt-3 text-[40px] leading-tight font-bold lg:text-[46px]">Greater Transparency.<br />Stronger Impact.</h2>
            <ul className="mt-6 space-y-3">
              {["Build trust with stakeholders", "Improve operational efficiency", "Support responsible mining"].map((f) => (
                <li key={f} className="flex items-center gap-3"><IconCircleCheck className="size-6 text-[#1F5B3A]" /> {f}</li>
              ))}
            </ul>
            <Link href="/register" className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-5 py-3 text-sm font-medium text-white hover:bg-primary">Discover the benefits <IconArrowRight className="size-4" /></Link>
          </div>
          <div className="px-10 py-6"><Orbit /></div>
        </div>
      </section>

      {/* Closing call to action */}
      <section className="overflow-hidden border-t border-gray-200/70 bg-[#f8f3ec]">
        <div className="mx-auto max-w-[1100px] px-6 pt-24 text-center">
          <h2 className="mx-auto max-w-[860px] font-heading text-[34px] leading-tight font-bold lg:text-[46px]">Welcome to your new digital mineral supply chain, built to change your world.</h2>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-6">
            <Link href="/register" className="rounded-full bg-[#1F5B3A] px-8 py-3.5 font-semibold text-white shadow-[0_10px_24px_rgba(31,91,58,0.3)] hover:bg-primary">Start now</Link>
            <Link href="/#how-it-works" className="inline-flex items-center gap-2 font-semibold text-[#1F5B3A] hover:gap-3">Learn more <IconArrowRight className="size-5" /></Link>
          </div>
          <div className="mx-auto mt-8 h-px max-w-[780px] bg-gray-300/70" />
          {/* Laptop frame, cut off by the section edge */}
          <div className="mx-auto mt-8 h-[260px] max-w-[760px] overflow-hidden sm:h-[300px]">
            <div className="rounded-t-[26px] border-[10px] border-b-0 border-[#1c1f24] bg-[#1c1f24] shadow-[0_-12px_50px_rgba(17,24,39,0.18)]">
              <div className="mx-auto mb-1.5 size-1.5 rounded-full bg-white/20" />
              <div className="h-[420px] overflow-hidden rounded-t-md"><MinerMockup /></div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-24 bg-white">
        <div className="mx-auto max-w-[1100px] px-6 py-24">
          <div className="mx-auto max-w-[700px] text-center">
            <h2 className="font-heading text-[36px] leading-tight font-bold lg:text-[46px]">Frequently asked questions</h2>
            <p className="mt-4 text-[17px] text-ink/65">Learn how MineNet brings transparency, verification and trust to the mineral supply chain. These answers cover the core of the platform.</p>
          </div>
          <div className="mt-12 grid items-start gap-5 md:grid-cols-2">
            {FAQS.map(([q, a]) => <FaqCard key={q} q={q} a={a} />)}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
