"use client";

import Image from "next/image";
import Link from "next/link";
import {
  IconArrowRight,
  IconArrowsExchange,
  IconBuildingFactory,
  IconBuildingWarehouse,
  IconFlask,
  IconMail,
  IconPlus,
  IconShoppingCart,
  IconTruck,
  IconBox,
  IconBuildingStore,
  IconCertificate,
  IconChartBar,
  IconCheck,
  IconCircleCheck,
  IconClipboardList,
  IconFileText,
  IconMapPin,
  IconPick,
  IconShieldCheck,
  IconUserCheck,
  IconUsers,
  IconWallet,
  type Icon as TablerIcon,
} from "@tabler/icons-react";
import { useState } from "react";
import { EMAIL, PublicShell } from "@/components/landing/PublicShell";
import { useStore } from "@/lib/store";
import { PHOTOS, mineralPhoto } from "@/lib/images";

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


const ROLES: [TablerIcon, string, string, string][] = [
  [IconPick, "ORIGIN", "Miners", "Run sites, record extraction and register every lot at the source."],
  [IconBuildingFactory, "ORIGIN", "Processors", "Turn raw ore into concentrate with weighed, graded quality checks."],
  [IconBuildingWarehouse, "LOGISTICS", "Warehouses", "Log what comes in and goes out, with seals checked at each handover."],
  [IconTruck, "LOGISTICS", "Transporters", "Carry sealed lots between sites, stores and buyers on a tracked route."],
  [IconShieldCheck, "ASSURANCE", "Inspectors & compliance", "Inspect facilities, verify records and follow up on cases."],
  [IconFlask, "ASSURANCE", "Refineries & exporters", "Certify purity, declare exports and pay royalties in one flow."],
  [IconArrowsExchange, "MARKETPLACE", "Traders", "List eligible minerals, negotiate offers and sign B2B contracts."],
  [IconShoppingCart, "MARKETPLACE", "Buyers", "Buy lots with a full chain of custody behind every kilogram."],
];

const FAQS: [string, string][] = [
  ["Do I need an account or password?", "No. Your wallet address is your identity. Connect MetaMask, Coinbase Wallet or WalletConnect and MineNet recognises you; there are no passwords to manage."],
  ["Which roles need approval?", "Buyers and consumers start instantly. Licensed roles (miners, traders, transporters, warehouses, processors, refineries, exporters, insurers and inspectors) are reviewed by the Rwandan authority for that role, usually within 3 to 15 working days."],
  ["How are workers paid?", "The mine owner funds a payroll wallet. On pay day, salaries are worked out from attendance and paid to each worker's wallet automatically. Mobile banking top-ups are coming soon."],
  ["How does traceability work?", "Each lot gets a passport. Every handover (mine, warehouse, transport, processing, refining, export) is signed by both sides, so a buyer can see the full history of what they buy."],
  ["Can anyone see the marketplace?", "Yes. Prices, demand and eligible listings are open to everyone. To buy or make an offer, connect a wallet and register as a buyer or trader."],
  ["What does it cost?", "MineNet is in its pilot phase. Contact us for pricing for your organisation."],
];

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <div className="divide-y divide-gray-200 rounded-[22px] border border-gray-200/80 bg-white px-7">
      {FAQS.map(([q, a], i) => (
        <div key={q}>
          <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-6 py-6 text-left text-lg font-semibold">
            {q}
            <span className={`grid size-9 shrink-0 place-items-center rounded-full transition ${open === i ? "rotate-45 bg-[#1F5B3A] text-white" : "bg-page text-ink"}`}><IconPlus className="size-5" /></span>
          </button>
          {open === i && <p className="-mt-2 pr-14 pb-6 text-[16px] text-ink/70">{a}</p>}
        </div>
      ))}
    </div>
  );
}

/** Soft vignette: the photo fades to the page on every side. */
const VIGNETTE = "radial-gradient(ellipse 50% 50% at 50% 50%, #000 55%, transparent 100%)";

/** A fixed photo beside the hero headline, fading into the page. */
function SideTile({ src, alt, className }: { src: string; alt: string; className: string }) {
  return (
    <div className={`absolute hidden overflow-hidden min-[1440px]:block ${className}`} style={{ maskImage: VIGNETTE, WebkitMaskImage: VIGNETTE }}>
      <Image src={src} alt={alt} fill priority sizes="230px" className="object-cover" />
    </div>
  );
}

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

export default function Landing() {
  const s = useStore((x) => x);
  const stats: [TablerIcon, number, string, string][] = [
    [IconPick, s.sites.length, "Mining Sites", "bg-accent-soft text-accent"],
    [IconBox, s.lots.length, "Mineral Lots", "bg-primary-soft text-[#1F5B3A]"],
    [IconShieldCheck, s.inspections.length, "Inspections", "bg-accent-soft text-accent"],
    [IconCertificate, new Set(s.docs.map((d) => d.kind)).size, "Licence Types", "bg-primary-soft text-[#1F5B3A]"],
  ];

  return (
    <PublicShell>
      {/* Hero: centred headline between two vignetted photo tiles; fills the first screen. */}
      <section id="home" className="relative flex min-h-[calc(100svh-73px)] scroll-mt-24 flex-col overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-[#e8efeb] to-transparent" />
        <div className="relative mx-auto flex w-full max-w-[1600px] flex-1 flex-col items-center justify-center px-6 py-16 text-center lg:px-12">
          <SideTile src={mineralPhoto("Gold", 700)} alt="Gold ore" className="top-[44%] left-[1.5%] h-[280px] w-[230px] 2xl:left-[4%]" />
          <SideTile src={PHOTOS.workers} alt="Miner at a mine site" className="top-[18%] right-[1.5%] h-[280px] w-[230px] 2xl:right-[4%]" />
          <h1 className="text-[44px] leading-[1.08] font-bold tracking-tight md:text-[56px] lg:text-[68px]">
            Smarter Mining.
            <span className="block text-[#1F5B3A]">A More Transparent Future.</span>
          </h1>
          <p className="mt-6 max-w-[640px] text-[18px] leading-relaxed text-ink/65">Centralized mining management, tracking and transparency for a responsible and sustainable mining sector in Rwanda. MineNet connects miners, supply chain operators, regulators and buyers in one traceable record.</p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link href="/register" className="inline-flex items-center gap-2 rounded-full bg-[#173f2a] px-8 py-4 font-semibold text-white shadow-[0_8px_20px_rgba(23,63,42,0.25)] hover:bg-[#1F5B3A]">Choose Role &amp; Register <IconArrowRight className="size-5" /></Link>
            <Link href="/market" className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-8 py-4 font-semibold hover:border-[#1F5B3A]">Explore Marketplace <IconBuildingStore className="size-5 text-[#1F5B3A]" /></Link>
          </div>
        </div>
        {/* Live figures sit at the bottom of the first screen. */}
        <div className="relative mx-auto w-full max-w-[1100px] px-6 pb-10">
          <div className="grid grid-cols-2 gap-6 rounded-[24px] border border-gray-100 bg-white/80 p-6 backdrop-blur md:grid-cols-4 md:divide-x md:divide-gray-100">
            {stats.map(([Icon, n, label, tone]) => (
              <div key={label} className="flex items-center justify-center gap-4 md:pl-6 md:first:pl-0">
                <span className={`grid size-12 place-items-center rounded-full ${tone}`}><Icon className="size-6" /></span>
                <span className="text-left"><b className="block font-heading text-2xl">{n}</b><span className="text-sm text-ink/65">{label}</span></span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="min-h-svh content-center mx-auto grid max-w-[1360px] scroll-mt-24 items-center gap-14 px-6 lg:px-10 py-24 lg:grid-cols-[1fr_1fr_300px]">
        <div className="relative h-[360px] overflow-hidden rounded-[28px]">
          <Image src={PHOTOS.engineer} alt="Engineer checking records on a tablet at a mine site" fill sizes="(min-width: 1024px) 400px, 100vw" className="object-cover" />
          <span className="absolute top-4 left-4 grid size-12 place-items-center rounded-full bg-white shadow"><IconChartBar className="size-6 text-[#1F5B3A]" /></span>
        </div>
        <div>
          <Kicker>About MineNet</Kicker>
          <h2 className="mt-3 text-[40px] leading-tight font-bold lg:text-[46px]">A More Connected Mineral Ecosystem</h2>
          <p className="mt-4 text-ink/75">MineNet brings mining operations into one connected digital environment, helping stakeholders manage operational information, improve coordination and strengthen transparency throughout the mineral value chain.</p>
          <Link href="/#how-it-works" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-5 py-2.5 text-sm font-medium text-white hover:bg-primary">Learn more <IconArrowRight className="size-4" /></Link>
        </div>
        <ul className="space-y-3">
          {["Track Mineral Lots", "Ensure Compliance", "Boost Efficiency", "Build Trust"].map((f) => (
            <li key={f} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-[0_2px_12px_rgba(17,24,39,0.04)]">
              <span className="grid size-8 place-items-center rounded-full bg-primary-soft"><IconCheck className="size-4 text-[#1F5B3A]" /></span>
              <span className="text-sm font-medium">{f}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="flex min-h-svh flex-col justify-center mx-auto max-w-[1360px] scroll-mt-24 px-6 lg:px-10 pb-24">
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

      {/* Why MineNet */}
      <section className="flex min-h-svh flex-col justify-center mx-auto max-w-[1360px] px-6 lg:px-10 pb-24">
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

      {/* Ecosystem */}
      <section id="ecosystem" className="flex min-h-svh flex-col justify-center mx-auto max-w-[1360px] scroll-mt-24 px-6 pb-24 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <Kicker>Ecosystem</Kicker>
            <h2 className="mt-3 text-[40px] leading-tight font-bold lg:text-[46px]">Built for every link<br />in the mineral chain.</h2>
          </div>
          <p className="max-w-[460px] text-[17px] text-ink/70">Each role gets its own workspace, and every handover between them is signed by both sides.</p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {ROLES.map(([Icon, tag, title, text]) => (
            <Link key={title} href="/register" className="group rounded-[22px] border border-gray-200/80 bg-white p-7 transition hover:-translate-y-1 hover:border-[#1F5B3A]/40 hover:shadow-[0_12px_32px_rgba(31,91,58,0.10)]">
              <span className="grid size-12 place-items-center rounded-2xl bg-primary-soft transition group-hover:bg-[#1F5B3A]"><Icon className="size-6 text-[#1F5B3A] transition group-hover:text-white" /></span>
              <p className="mt-6 text-[11px] font-semibold tracking-[0.14em] text-accent">{tag}</p>
              <p className="mt-1 text-lg font-semibold">{title}</p>
              <p className="mt-2 text-[15px] text-ink/65">{text}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="min-h-svh content-center mx-auto grid max-w-[1360px] scroll-mt-24 gap-12 px-6 pb-24 lg:grid-cols-[380px_1fr] lg:px-10">
        <div>
          <Kicker>FAQ</Kicker>
          <h2 className="mt-3 text-[40px] leading-tight font-bold lg:text-[46px]">Questions,<br />answered.</h2>
          <p className="mt-4 text-[17px] text-ink/70">Can&apos;t find what you need? Our team replies within a working day.</p>
          <a href={`mailto:${EMAIL}`} className="mt-6 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-3 font-medium hover:border-[#1F5B3A]"><IconMail className="size-5 text-[#1F5B3A]" /> Contact our support desk</a>
        </div>
        <Faq />
      </section>

      {/* Call to action: plain and quiet, same buttons as the hero. */}
      <section className="mx-auto max-w-[900px] px-6 py-40 text-center">
        <p className="text-sm font-medium tracking-wider text-ink/55 uppercase">Get started</p>
        <h2 className="mt-5 text-[36px] leading-tight font-bold tracking-tight lg:text-[48px]">Your next mineral lot could be traceable by tonight.</h2>
        <p className="mt-5 text-[18px] text-ink/60">Focus on mining while MineNet handles traceability, payroll and compliance.</p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link href="/register" className="inline-flex items-center gap-2 rounded-full bg-[#173f2a] px-8 py-4 font-semibold text-white shadow-[0_8px_20px_rgba(23,63,42,0.25)] hover:bg-[#1F5B3A]">Choose Role &amp; Register <IconArrowRight className="size-5" /></Link>
          <Link href="/market" className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-8 py-4 font-semibold hover:border-[#1F5B3A]">Explore Marketplace <IconBuildingStore className="size-5 text-[#1F5B3A]" /></Link>
        </div>
      </section>
    </PublicShell>
  );
}
