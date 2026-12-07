"use client";

// Rwanda map card content: light MapLibre base map (OpenFreeMap Positron),
// district shading by lot count, live site pins, and a floating info card for
// the selected site (click a pin to select it and fly to it).

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";

// MapLibre needs `window`, so it only loads in the browser.
const RwandaMapLibre = dynamic(() => import("./RwandaMapLibre"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse rounded-xl bg-gray-100" />,
});

export type MapSite = {
  name: string;
  district: string;
  lat: number;
  lng: number;
  status: "active" | "inactive";
  /** e.g. lot count — shown in the info card and drives district shading */
  value?: number;
};

/**
 * Site values as given. `live` is kept so a real feed can be plugged in later;
 * the map never invents activity.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- reserved for a real feed
function useLiveSites(sites: MapSite[], _live: boolean) {
  return sites;
}

export function RwandaMap({
  sites = [],
  valueLabel = "Lots",
  height = 320,
  shade = true,
  live = true,
  className = "",
}: {
  sites?: MapSite[];
  valueLabel?: string;
  height?: number;
  /** Shade districts by the total value of their sites. */
  shade?: boolean;
  live?: boolean;
  className?: string;
}) {
  const current = useLiveSites(sites, live);
  const [selected, setSelected] = useState<string | null>(sites[0]?.name ?? null);
  const site = current.find((s) => s.name === selected);

  const totals = useMemo(() => {
    const t = new Map<string, number>();
    for (const s of current) t.set(s.district, (t.get(s.district) ?? 0) + (s.value ?? 0));
    return t;
  }, [current]);

  return (
    <div className={`relative ${className}`} style={{ height }}>
      <RwandaMapLibre
        sites={current}
        totals={totals}
        height={height}
        shadeDistricts={shade}
        selected={selected}
        onSelect={setSelected}
      />

      {/* Floating info card (the design's "Kigali Site · 72 Lots") */}
      {site && (
        <div className="pointer-events-none absolute top-1/2 right-4 z-10 -translate-y-1/2 rounded-xl border border-gray-200 bg-white px-2.5 py-2.5 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
          <p className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
            <i className={`size-[7px] rounded-full ${site.status === "active" ? "bg-[#1F5B3A]" : "bg-accent"}`} />
            {site.name}
          </p>
          <p className="mt-0.5 pl-3.5 text-xs text-ink/60">
            {site.value ?? 0} {valueLabel}
          </p>
        </div>
      )}
    </div>
  );
}
