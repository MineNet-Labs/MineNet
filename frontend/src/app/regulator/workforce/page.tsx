"use client";

import { useState } from "react";
import { IconBabyCarriage, IconCircleCheck, IconCircleX, IconHelmet, IconShieldCheck, IconUsers, IconAlertTriangle } from "@tabler/icons-react";
import { Card, CardTitle, PageHeader, StatCard, StatusBadge } from "@/components/ui";
import { CRUMB, RegBadge, siteNameOf, useRegulator } from "@/components/regulator/common";
import { EnforcementModal } from "@/components/regulator/EnforcementModal";
import { REQUIRED_TECH, type SiteWorkforce } from "@/lib/regulator";

const techState = (t: SiteWorkforce["tech"][number]) => (!t.name ? "missing" : t.certExpires && Date.parse(t.certExpires) < Date.now() ? "expired" : "ok");

/** Statutory labour and safety standards, aggregated: no access to company HR files. */
export default function WorkforceCompliancePage() {
  const { state, workforce, status } = useRegulator();
  const [enforce, setEnforce] = useState<{ siteId: string; finding: string } | null>(null);
  const operating = workforce.filter((w) => status(w.siteId) === "Active");
  const underground = workforce.reduce((n, w) => n + w.underground, 0);
  const gaps = operating.filter((w) => w.tech.some((t) => techState(t) !== "ok")).length;
  const minors = workforce.reduce((n, w) => n + w.minorsFound, 0);
  const avg = (k: "rssbPct" | "insurancePct") => (operating.length ? Math.round(operating.reduce((n, w) => n + w[k], 0) / operating.length) : 0);

  return (
    <>
      <PageHeader crumb={CRUMB} title="Workforce & Safety Compliance" subtitle="Mandatory technical staff, statutory protection and live underground headcount, without interfering in the company's day-to-day HR." />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={IconHelmet} tone="orange" label="Underground now" value={underground} delta="live headcount" deltaDir="none" note="for emergencies" spark={[60, 72, 68, 80, 74, 78, underground]} />
        <StatCard icon={IconAlertTriangle} tone="violet" label="Sites with staffing gaps" value={gaps} delta="engineer, geologist, HSE, blaster" deltaDir="none" note="" spark={[1, 2, 1, 2, 2, 1, gaps]} />
        <StatCard icon={IconShieldCheck} tone="green" label="RSSB · insurance" value={`${avg("rssbPct")}% · ${avg("insurancePct")}%`} delta="average coverage" deltaDir="none" note="operating sites" spark={[90, 92, 91, 93, 94, 94, avg("rssbPct")]} />
        <StatCard icon={IconBabyCarriage} tone="gray" label="Minors found" value={minors} delta={minors ? "zero tolerance" : "zero minors"} deltaDir="none" deltaClass={minors ? "text-danger" : "text-[#1F5B3A]"} note="" spark={[0, 0, 0, 0, 0, 0, minors]} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {workforce.map((w) => {
          const missing = w.tech.filter((t) => techState(t) !== "ok");
          const finding = [missing.length ? `Mandatory technical staff not in place: ${missing.map((t) => `${t.role} (${techState(t)})`).join(", ")}.` : "", w.minorsFound ? `${w.minorsFound} worker(s) under 18 found.` : "", w.rssbPct < 95 ? `RSSB coverage ${w.rssbPct}%.` : ""].filter(Boolean).join(" ");
          return (
            <Card key={w.siteId} className="p-5">
              <CardTitle icon={IconUsers} iconClass="text-[#1F5B3A]" action={<RegBadge status={status(w.siteId)} />}>{siteNameOf(state.sites, w.siteId)}</CardTitle>
              <ul className="mt-4 space-y-2">
                {REQUIRED_TECH.map((role) => {
                  const t = w.tech.find((x) => x.role === role) ?? { role };
                  const st = techState(t);
                  return (
                    <li key={role} className="flex items-center gap-3 text-sm">
                      {st === "ok" ? <IconCircleCheck className="size-5 shrink-0 text-[#1F6B3A]" /> : <IconCircleX className="size-5 shrink-0 text-danger" />}
                      <span className="w-36 shrink-0 font-medium">{role}</span>
                      <span className="min-w-0 flex-1 truncate text-ink/70">{t.name ? `${t.name} · ${t.cert}` : "Not assigned"}</span>
                      {st === "expired" && <StatusBadge tone="danger">Cert expired</StatusBadge>}
                    </li>
                  );
                })}
              </ul>
              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-gray-100 pt-4 text-sm sm:grid-cols-4">
                <div><dt className="text-ink/60">RSSB</dt><dd className={`font-medium ${w.rssbPct < 95 ? "text-danger" : ""}`}>{w.rssbPct}%</dd></div>
                <div><dt className="text-ink/60">Insurance</dt><dd className={`font-medium ${w.insurancePct < 90 ? "text-danger" : ""}`}>{w.insurancePct}%</dd></div>
                <div><dt className="text-ink/60">Age checked</dt><dd className={`font-medium ${w.minorsFound ? "text-danger" : ""}`}>{w.ageChecked} · {w.minorsFound} minors</dd></div>
                <div><dt className="text-ink/60">Underground / surface</dt><dd className="font-medium">{w.underground} / {w.surface}</dd></div>
              </dl>
              {finding && status(w.siteId) === "Active" && (
                <button onClick={() => setEnforce({ siteId: w.siteId, finding })} className="mt-4 rounded-full border border-danger px-4 py-2 text-sm font-medium text-danger hover:bg-danger-soft">Issue directive</button>
              )}
            </Card>
          );
        })}
      </div>

      {enforce && <EnforcementModal siteId={enforce.siteId} siteName={siteNameOf(state.sites, enforce.siteId)} finding={enforce.finding} onClose={() => setEnforce(null)} />}
    </>
  );
}
