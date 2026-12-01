"use client";

import { useState, useSyncExternalStore } from "react";
import { IconBriefcase, IconCalendarEvent, IconCash, IconClock, IconMapPin, IconUsers } from "@tabler/icons-react";
import { Select } from "@/components/ui/Select";
import { PageSpinner } from "@/components/ui/Spinner";
import { fmtNum } from "@/lib/data";
import { useStore } from "@/lib/store";

const noop = () => () => {};

/** Open vacancies at MineNet mine sites, as published by each company's HQ / HR. */
export function JobsBoard() {
  // Adverts live in the browser until the backend exists, and closing dates depend on today: render after mount.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  return mounted ? <Board /> : <PageSpinner />;
}

function Board() {
  const state = useStore((s) => s);
  const [district, setDistrict] = useState("");
  const [category, setCategory] = useState("");
  const [now] = useState(() => Date.now());

  const open = state.jobAdverts.filter((j) => j.status === "Published" && Date.parse(j.closes) + 86_400_000 > now);
  const site = (id: string) => state.sites.find((s) => s.id === id);
  const districts = [...new Set(open.map((j) => site(j.siteId)?.district).filter(Boolean) as string[])].sort();
  const categories = [...new Set(open.map((j) => j.category))].sort();
  const rows = open.filter((j) => (!district || site(j.siteId)?.district === district) && (!category || j.category === category));

  return (
    <div className="mx-auto max-w-[1100px] px-6 pt-12 pb-24">
      <p className="inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-3.5 py-1 text-[11px] font-bold tracking-[0.12em] text-white uppercase">
        <IconBriefcase className="size-3.5" /> Jobs at mine sites
      </p>
      <h1 className="mt-4 font-heading text-[38px] leading-tight font-bold lg:text-[48px]">Work at a licensed mine near you</h1>
      <p className="mt-3 max-w-[640px] text-[17px] text-ink/65">Every job here is posted by a mining company licensed by RMB, at a registered site, with the daily pay shown upfront. Apply directly with the company.</p>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <div className="w-52">
          <Select size="sm" value={district} onChange={(e) => setDistrict(e.target.value)} aria-label="District">
            <option value="">All districts</option>
            {districts.map((d) => <option key={d}>{d}</option>)}
          </Select>
        </div>
        <div className="w-52">
          <Select size="sm" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Type of work">
            <option value="">All types of work</option>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </Select>
        </div>
        <span className="text-sm text-ink/55">{rows.length} open job{rows.length === 1 ? "" : "s"} · {rows.reduce((n, j) => n + j.openings, 0)} places</span>
      </div>

      {rows.length === 0 ? (
        <p className="mt-10 rounded-3xl border border-gray-200 bg-white px-6 py-14 text-center text-ink/55">No open jobs match right now. New adverts appear here as soon as a company publishes them.</p>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {rows.map((j) => {
            const s = site(j.siteId);
            const closesIn = Math.ceil((Date.parse(j.closes) - now) / 86_400_000);
            return (
              <article key={j.id} id={j.id} className="flex scroll-mt-28 flex-col rounded-3xl border border-gray-200 bg-white p-6 transition hover:border-[#1F5B3A]/40 hover:shadow-[0_12px_32px_rgba(31,91,58,0.08)]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-xl font-bold">{j.title}</h2>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-ink/60"><IconMapPin className="size-4" /> {s?.name ?? j.siteId}{s ? ` · ${s.district}` : ""}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${closesIn <= 2 ? "bg-accent-soft text-accent-deep" : "bg-primary-soft text-[#1F5B3A]"}`}>
                    {closesIn <= 0 ? "Closes today" : `Closes in ${closesIn} day${closesIn === 1 ? "" : "s"}`}
                  </span>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="flex items-center gap-2"><IconCash className="size-4 text-[#1F5B3A]" /><span><b className="font-semibold">RWF {fmtNum(j.dailyRateRwf)}</b> / day</span></div>
                  <div className="flex items-center gap-2"><IconUsers className="size-4 text-[#1F5B3A]" />{j.openings} place{j.openings === 1 ? "" : "s"} · {j.category}</div>
                  {j.shift && <div className="flex items-center gap-2"><IconClock className="size-4 text-[#1F5B3A]" />{j.shift}</div>}
                  {j.starts && <div className="flex items-center gap-2"><IconCalendarEvent className="size-4 text-[#1F5B3A]" />Starts {j.starts}</div>}
                </dl>
                {j.description && <p className="mt-4 text-[15px] text-ink/75">{j.description}</p>}
                <p className="mt-3 text-sm"><b className="font-semibold">Requirements:</b> <span className="text-ink/70">{j.requirements}</span></p>
                <div className="mt-auto pt-5">
                  <p className="rounded-2xl bg-[#f4f7f6] p-4 text-sm"><b className="font-semibold text-[#1F5B3A]">How to apply</b><span className="mt-1 block text-ink/75">{j.howToApply}</span></p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
