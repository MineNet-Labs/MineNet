"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { IconAlertTriangle, IconArrowRight, IconCheck, IconClock, IconCloudOff, IconFileText, IconHistory, IconHome, IconLock, IconQrcode, IconReceipt2, IconRoute, IconSteeringWheel, IconTruck } from "@tabler/icons-react";
import { MenuItem, StatusBadge, toast, type BadgeTone } from "@/components/ui";
import { Sidebar, type NavItem } from "@/components/layout/Sidebar";
import { PortalTopbar } from "@/components/layout/PortalTopbar";
import { update, useStore } from "@/lib/store";
import { fmtKg } from "@/lib/data";
import {
  TRANSPORT_AUDIENCE,
  driverMe,
  driverCompliance,
  driverName,
  fmtRel,
  haulInvoices,
  isDispatcher,
  vehicleCompliance,
  fmtTime,
  haulier,
  isActive,
  isSilent,
  silentMinutes,
  stageOf,
  syncCache,
  tripsOf,
  type Place,
  type Position,
  type Trip,
  type TripStage,
} from "@/lib/transport";

/** The five work areas, in the order a trip moves through them. */
export const transportNav: NavItem[] = [
  { label: "Active Trips", href: "/transporter", icon: IconHome },
  { label: "Pickup & Custody", href: "/transporter/pickup", icon: IconQrcode },
  { label: "Live Transit", href: "/transporter/transit", icon: IconRoute },
  { label: "Incidents", href: "/transporter/incidents", icon: IconAlertTriangle },
  { label: "Deliveries & History", href: "/transporter/deliveries", icon: IconHistory },
];

/** Fleet, contracts and billing: the dispatcher / fleet owner's areas. */
export const fleetNav: NavItem[] = [
  { label: "Contracts & Rates", href: "/transporter/contracts", icon: IconFileText },
  { label: "Fleet & Drivers", href: "/transporter/fleet", icon: IconSteeringWheel },
  { label: "Invoices & Settlements", href: "/transporter/invoices", icon: IconReceipt2 },
];
/** Drivers (mobile) see the 5 road areas; the dispatcher / fleet owner sees all 8. */
export const navFor = (role: string) => (role === "Dispatcher" ? [...transportNav, ...fleetNav] : transportNav);
export const DISPATCHER = { name: "Patrick Nshuti", title: "Dispatcher · fleet owner" };

export const CRUMB = { icon: IconTruck, label: "LICENSED TRANSPORTER" };

/**
 * The driver signed in and the trips dispatched to them. A driver sees only
 * trips locked to their driver ID, plus their company's trips that HQ has
 * not yet assigned to anyone (shown, but locked).
 */
export function useTransport() {
  const state = useStore((s) => s);
  return useMemo(() => {
    const me = driverMe(state);
    const all = tripsOf(state);
    const dispatcher = isDispatcher(state);
    // A driver sees trips locked to them; the dispatcher sees the whole company's trips.
    const trips = all.filter((t) => (dispatcher ? t.partyId === me.partyId : t.driverId === me.id || (!t.driverId && t.partyId === me.partyId)));
    const ids = new Set(trips.map((t) => t.id));
    return {
      state,
      me,
      dispatcher,
      company: haulier(state),
      vehicle: state.vehicles.find((v) => v.plate === me.plate),
      trips,
      active: trips.filter(isActive),
      incidents: state.transportIncidents.filter((i) => ids.has(i.tripId)),
      cached: trips.reduce((n, t) => n + t.pings.filter((p) => !p.synced).length, 0) + state.transportIncidents.filter((i) => ids.has(i.tripId) && !i.synced).length,
    };
  }, [state]);
}

/* ---------------------------------------------------------------- signal */

// Network state: the browser's own online flag, plus a demo switch that
// simulates losing signal on mountain roads.
let demoOffline = false;
const signalListeners = new Set<() => void>();
const emit = () => signalListeners.forEach((l) => l());
function subscribeSignal(fn: () => void) {
  signalListeners.add(fn);
  window.addEventListener("online", fn);
  window.addEventListener("offline", fn);
  return () => {
    signalListeners.delete(fn);
    window.removeEventListener("online", fn);
    window.removeEventListener("offline", fn);
  };
}
export const isOnline = () => typeof navigator === "undefined" || (navigator.onLine && !demoOffline);
export function setDemoOffline(v: boolean) {
  demoOffline = v;
  emit();
}
export const useOnline = () => useSyncExternalStore(subscribeSignal, isOnline, () => true);
export const useDemoOffline = () => useSyncExternalStore(subscribeSignal, () => demoOffline, () => false);

/** Uploads the offline cache as soon as signal returns (mounted once, in the top bar). */
function useAutoSync() {
  const online = useOnline();
  const was = useRef(online);
  useEffect(() => {
    if (online && !was.current) {
      const n = syncCache();
      if (n) toast(`Back in coverage: ${n} cached record${n === 1 ? "" : "s"} sent`, "success");
    }
    was.current = online;
  }, [online]);
}

/* ------------------------------------------------------------------- GPS */

/**
 * The phone's position, or the given fallback when GPS is off, denied or
 * slow (marked as a demo position so it is never passed off as a real fix).
 */
export function getPosition(fallback: Place, useGps = true): Promise<Position> {
  const demo: Position = { lat: fallback.lat, lng: fallback.lng, accuracyM: 0, source: "demo" };
  if (!useGps || typeof navigator === "undefined" || !navigator.geolocation) return Promise.resolve(demo);
  return new Promise((resolve) => {
    let done = false;
    const finish = (p: Position) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(p);
    };
    // The GPS timeout only starts once permission is granted; an unanswered prompt must not block the driver.
    const timer = setTimeout(() => finish(demo), 10_000);
    navigator.geolocation.getCurrentPosition(
      (p) => finish({ lat: p.coords.latitude, lng: p.coords.longitude, accuracyM: Math.round(p.coords.accuracy ?? 0), source: "gps" }),
      () => finish(demo),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30_000 },
    );
  });
}

export const fmtCoord = (lat: number, lng: number) => `${Math.abs(lat).toFixed(4)}°${lat < 0 ? "S" : "N"}, ${Math.abs(lng).toFixed(4)}°${lng < 0 ? "W" : "E"}`;

/* ----------------------------------------------------------- QR payloads */

export const waybillQr = (t: Trip) => `MINENET-WAYBILL|${t.waybill}|${t.lotId}|${t.seal}`;
export const transitQr = (t: Trip) => `MINENET-TRANSIT|${t.waybill}|${t.plate.replace(/\s+/g, "")}|${t.driverId}|${t.seal}|${t.pickedUp?.txHash.slice(0, 18) ?? "pending"}`;
export const handoverQr = (t: Trip) => `MINENET-HANDOVER|${t.id}|${t.waybill}|${t.driverId}|${t.arrived?.at ?? 0}`;

/* --------------------------------------------------------------- layout */

function useBadges(): Record<string, number> {
  const { state, trips, incidents } = useTransport();
  const nowMs = useNow();
  return {
    "/transporter/fleet": state.vehicles.filter((v) => vehicleCompliance(v, nowMs).state !== "Verified").length + state.drivers.filter((d) => driverCompliance(d, nowMs).state !== "Verified").length,
    "/transporter/invoices": haulInvoices(state, nowMs).filter((i) => i.status === "Overdue").length,
    "/transporter/pickup": trips.filter((t) => stageOf(t) === "Ready for pickup").length,
    "/transporter/transit": trips.filter((t) => stageOf(t) === "In transit").length,
    "/transporter/incidents": incidents.filter((i) => i.status === "Open").length,
    "/transporter/deliveries": trips.filter((t) => stageOf(t) === "Arrived").length,
  };
}

/** The time when the page mounted: render stays pure, and the counts are stable while it is open. */
function useNow() {
  const [t] = useState(() => Date.now());
  return t;
}

export function TransportSidebar() {
  const badges = useBadges();
  const { state } = useTransport();
  return <Sidebar items={navFor(state.transportRole).map((n) => ({ ...n, badge: badges[n.href] }))} home="/transporter" />;
}

export function TransportTopbar() {
  const { state, me, company, dispatcher } = useTransport();
  const badges = useBadges();
  useAutoSync();
  return (
    <PortalTopbar
      nav={navFor(state.transportRole).map((n) => ({ ...n, badge: badges[n.href] }))}
      home="/transporter"
      name={dispatcher ? DISPATCHER.name : me.name}
      role={dispatcher ? `${DISPATCHER.title} · ${company?.name ?? "Transporter"}` : `Driver · ${me.plate} · ${company?.name ?? "Transporter"}`}
      audience={TRANSPORT_AUDIENCE}
      searchHint="Search waybill, trip, lot or seal…"
      onSearch={(q) => {
        const v = q.trim().toUpperCase();
        const t = tripsOf(state).find((x) => [x.id, x.waybill, x.lotId, x.seal].some((f) => f.toUpperCase() === v));
        if (!t) return `/transporter?q=${encodeURIComponent(q)}`;
        const st = stageOf(t);
        return st === "Ready for pickup" ? `/transporter/pickup/${t.id}` : st === "In transit" ? `/transporter/transit?trip=${t.id}` : `/transporter/deliveries?trip=${t.id}`;
      }}
      menu={(close) => (
        <>
          <p className="px-3 pt-1 pb-1 text-[11px] font-medium tracking-wide text-ink/50 uppercase">Demo: sign in as</p>
          <MenuItem active={dispatcher} onClick={() => (close(), update(() => ({ transportRole: "Dispatcher" as const })), toast(`Now signed in as ${DISPATCHER.name} (dispatcher)`, "info"))}>
            {DISPATCHER.name} <span className="text-xs text-ink/50">· dispatcher / fleet owner</span>
          </MenuItem>
          {state.drivers.map((d) => (
            <MenuItem key={d.id} active={!dispatcher && d.id === me.id} onClick={() => (close(), update(() => ({ driverSessionId: d.id, transportRole: "Driver" as const })), toast(`Now signed in as ${d.name} (${d.plate})`, "info"))}>
              {d.name} <span className="text-xs text-ink/50">· driver · {d.plate}</span>
            </MenuItem>
          ))}
        </>
      )}
    />
  );
}

/** Shown on every page while the phone has no signal. */
export function SignalBanner() {
  const online = useOnline();
  const { cached } = useTransport();
  if (online && !cached) return null;
  return (
    <div role="status" className={`flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 text-sm ${online ? "bg-accent-soft text-accent-deep" : "bg-ink text-white"}`}>
      <IconCloudOff className="size-5 shrink-0" />
      <span className="min-w-0 flex-1">
        {online
          ? `${cached} record${cached === 1 ? "" : "s"} still cached on this phone.`
          : `No signal. Check-ins and reports are saved on this phone${cached ? ` (${cached} waiting)` : ""} and sent automatically when you are back in coverage. Your transit pass still works offline.`}
      </span>
      {online && cached > 0 && (
        <button onClick={() => toast(`${syncCache()} cached record(s) sent`, "success")} className="rounded-full bg-white px-4 py-1.5 text-sm font-medium text-ink">
          Send now
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ trip bits */

export const stageTone: Record<TripStage, BadgeTone> = {
  "Awaiting release": "neutral",
  "Ready for pickup": "pending",
  "In transit": "neutral",
  Arrived: "pending",
  Delivered: "success",
};
const stageText: Record<TripStage, string> = {
  "Awaiting release": "Awaiting release",
  "Ready for pickup": "Ready for pickup",
  "In transit": "In transit",
  Arrived: "Awaiting receiver",
  Delivered: "Delivered",
};
export const StageBadge = ({ stage }: { stage: TripStage }) => <StatusBadge tone={stageTone[stage]}>{stageText[stage]}</StatusBadge>;

/** Order trips by what the driver must do first. */
const ORDER: Record<TripStage, number> = { "Ready for pickup": 0, Arrived: 1, "In transit": 2, "Awaiting release": 3, Delivered: 4 };
export const byUrgency = (a: Trip, b: Trip) => ORDER[stageOf(a)] - ORDER[stageOf(b)] || a.eta - b.eta;

/** Pickup → drop-off as two stacked stops joined by a line. */
export function RouteLine({ t, compact = false }: { t: Trip; compact?: boolean }) {
  return (
    <div className="grid grid-cols-[14px_1fr] gap-x-3 text-sm">
      <span className="mt-1.5 size-3 rounded-full border-2 border-[#1F5B3A] bg-white" />
      <p className="min-w-0">
        <span className="block truncate font-medium">{t.pickup.name}</span>
        {!compact && <span className="block text-ink/55">{t.pickup.kind}</span>}
      </p>
      <span className="mx-auto my-0.5 h-5 w-0.5 bg-gray-200" />
      <span />
      <span className="mt-1.5 size-3 rounded-full bg-[#1F5B3A]" />
      <p className="min-w-0">
        <span className="block truncate font-medium">{t.dropoff.name}</span>
        {!compact && <span className="block text-ink/55">{t.dropoff.kind}</span>}
      </p>
    </div>
  );
}

/** The two gate confirmations the driver must wait for before pickup. */
export function Confirmations({ t }: { t: Trip }) {
  const row = (ok: boolean, label: string, by?: string, at?: number) => (
    <li className="flex items-start gap-2.5 text-sm">
      <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${ok ? "bg-[#1F5B3A] text-white" : "border-2 border-dashed border-gray-300"}`}>{ok && <IconCheck className="size-3" stroke={3} />}</span>
      <span className="min-w-0">
        <span className={`block font-medium ${ok ? "" : "text-ink/55"}`}>{label}</span>
        <span className="block text-ink/55">{ok ? `${by} · ${fmtTime(at!)}` : "Waiting"}</span>
      </span>
    </li>
  );
  return (
    <ul className="space-y-2.5">
      {row(!!t.hqRelease, "Confirmation 1 · HQ release", t.hqRelease?.by, t.hqRelease?.at)}
      {row(!!t.siteDispatch, `Confirmation 2 · ${t.pickup.kind === "HQ warehouse" ? "Warehouse" : "Site"} dispatch`, t.siteDispatch?.by, t.siteDispatch?.at)}
    </ul>
  );
}

/** What the driver can do next with a trip, from its card. */
function nextAction(t: Trip, lockedToOther: boolean): { label: string; href: string } | null {
  const st = stageOf(t);
  if (st === "Ready for pickup") return lockedToOther ? null : { label: "Start pickup", href: `/transporter/pickup/${t.id}` };
  if (st === "In transit") return { label: "Open transit", href: `/transporter/transit?trip=${t.id}` };
  if (st === "Arrived") return { label: "Show handover QR", href: `/transporter/deliveries?trip=${t.id}` };
  if (st === "Delivered") return { label: "Proof of delivery", href: `/transporter/deliveries?pod=${t.id}` };
  return null;
}

/**
 * One trip as the driver needs it at a glance (AgriHash's shipment card):
 * waybill and stage, the route, vehicle and driver, the sealed cargo and
 * the next step. Never shows a price.
 */
export function TripCard({ t, meId }: { t: Trip; meId: string }) {
  const st = stageOf(t);
  const lockedToOther = !t.driverId || t.driverId !== meId;
  const state = useStore((s) => s);
  const action = nextAction(t, lockedToOther);
  const silent = isSilent(t);
  const lastPing = t.pings[0];
  return (
    <article className={`relative flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 before:absolute before:inset-y-0 before:left-0 before:w-1 ${st === "Ready for pickup" || st === "Arrived" ? "before:bg-accent" : silent ? "before:bg-danger" : "before:bg-transparent"}`}>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[15px] font-semibold">{t.waybill}</p>
          <p className="text-xs text-ink/50">{t.id} · {t.lotId}</p>
        </div>
        <StageBadge stage={st} />
      </header>

      <div className="mt-4">
        <RouteLine t={t} compact />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-gray-100 pt-4 text-sm">
        <div className="min-w-0">
          <dt className="text-ink/55">Vehicle · driver</dt>
          <dd className="truncate font-medium">{t.plate || "Not set"} · {driverName(state, t.driverId)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-ink/55">Cargo</dt>
          <dd className="truncate font-medium">{t.units} sealed {t.packaging} · {t.mineral}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-ink/55">Declared gross</dt>
          <dd className="font-medium tabular-nums">{fmtKg(t.grossKg)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-ink/55">{st === "In transit" ? "Last position" : st === "Delivered" ? "Delivered" : "ETA"}</dt>
          <dd className={`truncate font-medium ${silent ? "text-danger" : ""}`}>
            {st === "In transit" ? (lastPing ? `${lastPing.place.split(" · ")[0]} · ${fmtRel(lastPing.at)}` : "No ping yet") : st === "Delivered" ? fmtTime(t.delivered!.at) : fmtRel(t.eta)}
          </dd>
        </div>
      </dl>

      <footer className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
        {st === "Awaiting release" ? (
          <span className="flex items-center gap-1.5 text-sm text-ink/55"><IconClock className="size-4" /> {t.hqRelease ? "Waiting for site dispatch" : "Waiting for HQ release"}</span>
        ) : lockedToOther && st === "Ready for pickup" ? (
          <span className="flex items-center gap-1.5 text-sm text-ink/55"><IconLock className="size-4" /> {t.driverId ? `Locked to ${driverName(state, t.driverId)}` : "No driver assigned by HQ"}</span>
        ) : silent ? (
          <span className="flex items-center gap-1.5 text-sm font-medium text-danger"><IconAlertTriangle className="size-4" /> No position for {silentMinutes(t)} min</span>
        ) : (
          <span />
        )}
        {action && (
          <Link href={action.href} className="inline-flex items-center gap-1.5 rounded-full bg-[#1F5B3A] px-4 py-2 text-sm font-medium text-white hover:bg-primary">
            {action.label} <IconArrowRight className="size-4" />
          </Link>
        )}
      </footer>
    </article>
  );
}

/** Pick one of several active trips (chips); hidden when there is only one. */
export function TripPicker({ trips, value, onChange }: { trips: Trip[]; value?: string; onChange: (id: string) => void }) {
  if (trips.length < 2) return null;
  return (
    <div role="tablist" aria-label="Trip" className="flex flex-wrap gap-2">
      {trips.map((t) => (
        <button key={t.id} role="tab" aria-selected={t.id === value} onClick={() => onChange(t.id)} className={`rounded-full border px-4 py-2 text-sm font-medium ${t.id === value ? "border-[#1F5B3A] bg-primary-soft text-[#1F5B3A]" : "border-gray-200 bg-white hover:bg-page"}`}>
          <span className="font-mono">{t.waybill}</span> <span className="font-normal text-ink/55">· {t.dropoff.name.split(" (")[0]}</span>
        </button>
      ))}
    </div>
  );
}


/** Shown to a driver who opens a fleet / billing area by URL: those belong to the dispatcher login. */
export function DispatcherOnly({ area }: { area: string }) {
  return (
    <div className="mx-auto max-w-lg rounded-[22px] bg-white p-8 text-center shadow-[0_4px_24px_rgba(17,24,39,0.04)]">
      <IconLock className="mx-auto size-8 text-ink/40" />
      <h2 className="mt-3 font-sans text-xl font-semibold">{area} is for the dispatcher</h2>
      <p className="mt-2 text-sm text-ink/65">Driver logins show the road work only: trips, pickup, transit, incidents and deliveries. Ask your dispatcher or fleet owner for contracts, fleet records and invoices.</p>
      <Link href="/transporter" className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-5 py-2.5 text-sm font-medium text-white hover:bg-primary">
        Back to active trips <IconArrowRight className="size-4" />
      </Link>
    </div>
  );
}
