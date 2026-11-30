"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { IconAlertTriangle, IconBroadcast, IconCheck, IconCloudOff, IconCurrentLocation, IconFlag, IconMapPin, IconRoute, IconWifi } from "@tabler/icons-react";
import { PageHeader, StatusBadge, toast } from "@/components/ui";
import { Panel, PanelEmpty } from "@/components/ui/RoleCards";
import { QrCode } from "@/components/ui/QrCode";
import { CRUMB, TripPicker, fmtCoord, getPosition, isOnline, setDemoOffline, transitQr, useDemoOffline, useOnline, useTransport } from "@/components/transporter/common";
import { confirmAction } from "@/components/ui/Confirm";
import { fmtKg } from "@/lib/data";
import { OFF_ROUTE_KM, SILENT_MIN, checkIn, fmtClock, fmtRel, markArrived, pathOf, reached, silentMinutes, stageOf, type Trip } from "@/lib/transport";
import { useQueryParam } from "@/lib/useQueryParam";

/** Position shared automatically while "Share live position" is on. */
const AUTO_EVERY_MS = 60_000;

export default function TransitPage() {
  const { me, active } = useTransport();
  const moving = active.filter((t) => stageOf(t) === "In transit");
  const [picked, setPicked] = useState<string>();
  useQueryParam("trip", useCallback((v: string) => setPicked(v.toUpperCase()), [setPicked]));
  const t = moving.find((x) => x.id === picked) ?? moving[0];

  return (
    <>
      <PageHeader crumb={CRUMB} title="Live Transit & Route Monitoring" subtitle="Check in at each checkpoint. Without signal, positions are kept on this phone and sent when you are back in coverage. Show your transit pass at any roadblock." />
      <TripPicker trips={moving} value={t?.id} onChange={setPicked} />
      {t ? (
        <TransitView key={t.id} t={t} driver={me.name} />
      ) : (
        <Panel icon={IconRoute} title="No trip in transit">
          <PanelEmpty>
            Nothing on the road. Start a trip from <Link href="/transporter/pickup" className="font-medium text-[#1F5B3A] underline">Pickup &amp; Custody</Link>.
          </PanelEmpty>
        </Panel>
      )}
    </>
  );
}

function TransitView({ t, driver }: { t: Trip; driver: string }) {
  const router = useRouter();
  const online = useOnline();
  const demoOffline = useDemoOffline();
  const path = pathOf(t);
  const done = reached(t);
  const nextIdx = path.findIndex((_, i) => !done.has(i));
  const next = nextIdx >= 0 ? path[nextIdx] : t.dropoff;
  const silent = silentMinutes(t) ?? 0;
  const cached = t.pings.filter((p) => !p.synced).length;
  const offRoute = t.pings.filter((p) => p.offRoute).length;

  const record = async (useGps: boolean) => {
    const pos = await getPosition(next, useGps);
    const r = checkIn(t.id, pos, isOnline());
    if (!r.ok) return toast(r.error ?? "Could not check in", "error");
    if (pos.source === "demo" && useGps) toast("GPS unavailable: recorded the next checkpoint as a demo position", "info");
    toast(r.offRoute ? `Off route: ${r.place}. HQ ${isOnline() ? "has been alerted" : "will be alerted when signal returns"}.` : `Checked in at ${r.place}${isOnline() ? "" : " (cached offline)"}`, r.offRoute ? "error" : "success");
  };

  const arrive = async () => {
    const ok = await confirmAction({ title: `Arrived at ${t.dropoff.name}?`, message: "Your handover QR opens for the receiving officer. You stay liable for the cargo until they confirm receipt.", confirmLabel: "I have arrived" });
    if (!ok) return;
    const pos = await getPosition(t.dropoff);
    const r = markArrived(t.id, pos);
    if (!r.ok) return toast(r.error ?? "Could not record arrival", "error");
    router.push(`/transporter/deliveries?trip=${t.id}`);
  };

  return (
    <>
      {silent > SILENT_MIN && (
        <p role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          <IconAlertTriangle className="size-5" /> No position for {silent} min. HQ treats this as an unexplained stop. Check in, or report a delay.
          <Link href={`/transporter/incidents?trip=${t.id}`} className="ml-auto rounded-full bg-danger px-4 py-1.5 font-medium text-white">Report a delay</Link>
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Panel className="xl:col-span-2" icon={IconRoute} title={`${t.waybill} · route`} count={offRoute} urgent={offRoute > 0}>
          <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 px-5 py-4">
            <button onClick={() => record(true)} className="inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-5 py-2.5 text-[15px] font-medium text-white hover:bg-primary">
              <IconCurrentLocation className="size-4" /> Check in here
            </button>
            <button onClick={() => record(false)} className="inline-flex items-center gap-2 rounded-full border border-dashed border-gray-300 px-5 py-2.5 text-[15px] text-ink/70 hover:bg-page">
              <IconMapPin className="size-4" /> Demo: at {next.name.split(",")[0]}
            </button>
            <button onClick={arrive} className="ml-auto inline-flex items-center gap-2 rounded-full border border-gray-200 px-5 py-2.5 text-[15px] font-medium hover:bg-page">
              <IconFlag className="size-4" /> Arrived at destination
            </button>
          </div>
          <ol className="px-5 py-5">
            {path.map((p, i) => {
              const isDone = done.has(i);
              const isNext = i === nextIdx;
              const hit = [...t.pings].reverse().find((x) => !x.offRoute && x.place === p.name) ?? (i === 0 && t.pickedUp ? { at: t.pickedUp.at, synced: true } : undefined);
              const last = i === path.length - 1;
              return (
                <li key={p.name} className="grid grid-cols-[28px_1fr_auto] gap-x-4">
                  <span className="flex flex-col items-center">
                    <span className={`grid size-7 shrink-0 place-items-center rounded-full ${isDone ? "bg-[#1F5B3A] text-white" : isNext ? "border-2 border-accent bg-white" : "border-2 border-gray-200 bg-white"}`}>
                      {isDone && <IconCheck className="size-4" stroke={3} />}
                    </span>
                    {!last && <span className={`w-0.5 flex-1 ${isDone ? "bg-[#1F5B3A]/40" : "bg-gray-200"}`} />}
                  </span>
                  <div className={`min-w-0 ${last ? "" : "pb-6"}`}>
                    <p className={`text-[15px] ${isDone || isNext ? "font-medium" : "text-ink/60"}`}>{p.name}</p>
                    <p className="text-sm text-ink/55">{i === 0 ? t.pickup.kind : last ? t.dropoff.kind : "Checkpoint"}{isNext && " · next"}</p>
                  </div>
                  <div className="pt-0.5 text-right text-sm">
                    {hit ? (
                      <span className="inline-flex items-center gap-2">
                        <span className="text-ink/60">{fmtClock(hit.at)}</span>
                        {!hit.synced && <StatusBadge tone="neutral" dot={false}>cached</StatusBadge>}
                      </span>
                    ) : isNext ? (
                      <StatusBadge tone="pending">Next</StatusBadge>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
          {t.pings.some((p) => p.offRoute) && (
            <div className="border-t border-gray-100 px-5 py-4">
              <p className="text-sm font-semibold text-danger">Off-route positions (more than {OFF_ROUTE_KM} km from the route)</p>
              <ul className="mt-2 space-y-1 text-sm">
                {t.pings.filter((p) => p.offRoute).map((p) => (
                  <li key={p.id} className="flex flex-wrap justify-between gap-2"><span>{p.place}</span><span className="text-ink/55">{fmtClock(p.at)} · {fmtCoord(p.lat, p.lng)}</span></li>
                ))}
              </ul>
            </div>
          )}
        </Panel>

        <div className="grid content-start gap-5">
          <Panel icon={IconFlag} title="Digital transit pass" href={`/transporter/pass/${t.id}`} hrefLabel="Full screen">
            <div className="flex flex-col items-center gap-4 px-5 py-5 sm:flex-row sm:items-start xl:flex-col xl:items-center 2xl:flex-row 2xl:items-start">
              <QrCode value={transitQr(t)} label={`Transit permit for ${t.waybill}`} className="size-40 shrink-0 rounded-xl ring-1 ring-gray-200" />
              <dl className="w-full space-y-1.5 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-ink/55">Waybill</dt><dd className="font-mono font-medium">{t.waybill}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-ink/55">Plate</dt><dd className="font-mono font-medium">{t.plate}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-ink/55">Driver</dt><dd className="font-medium">{driver}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-ink/55">Cargo</dt><dd className="font-medium">{t.units} {t.packaging} · {fmtKg(t.grossKg)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-ink/55">Seal</dt><dd className="font-mono font-medium">{t.seal}</dd></div>
              </dl>
            </div>
            <p className="border-t border-gray-100 px-5 py-3 text-xs text-ink/55">Readable without signal. Police, RMB and RRA patrols scan it to check the cargo is tagged and authorised.</p>
          </Panel>

          <SignalPanel t={t} next={next} online={online} demoOffline={demoOffline} cached={cached} />
        </div>
      </div>
    </>
  );
}

function SignalPanel({ t, next, online, demoOffline, cached }: { t: Trip; next: { lat: number; lng: number; name: string }; online: boolean; demoOffline: boolean; cached: number }) {
  const [sharing, setSharing] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const reading = useRef<{ lat: number; lng: number; accuracyM: number } | null>(null);

  // Live sharing (AgriHash LiveSharingPanel): off by default, runs only while this page is open.
  useEffect(() => {
    if (!sharing || !navigator.geolocation) return;
    const watch = navigator.geolocation.watchPosition(
      (p) => {
        reading.current = { lat: p.coords.latitude, lng: p.coords.longitude, accuracyM: Math.round(p.coords.accuracy ?? 0) };
        setGpsError(null);
      },
      (e) => {
        if (e.code === e.PERMISSION_DENIED) {
          setGpsError("Location permission was denied, so sharing is off.");
          setSharing(false);
        } else if (!reading.current) setGpsError("Waiting for GPS…");
      },
      { enableHighAccuracy: true, maximumAge: 30_000, timeout: 30_000 },
    );
    const id = setInterval(() => {
      const r = reading.current;
      if (r) checkIn(t.id, { ...r, source: "gps" }, isOnline(), "auto");
    }, AUTO_EVERY_MS);
    return () => {
      navigator.geolocation.clearWatch(watch);
      clearInterval(id);
    };
  }, [sharing, t.id]);

  return (
    <Panel icon={online ? IconWifi : IconCloudOff} title="Signal & position log" count={cached}>
      <div className="space-y-3 border-b border-gray-100 px-5 py-4 text-sm">
        <p className="flex items-center justify-between gap-3">
          <span className="text-ink/60">Network</span>
          <StatusBadge tone={online ? "success" : "neutral"}>{online ? "Online" : "No signal"}</StatusBadge>
        </p>
        <label className="flex items-center justify-between gap-3">
          <span className="text-ink/60">Demo: simulate no signal</span>
          <input type="checkbox" checked={demoOffline} onChange={(e) => setDemoOffline(e.target.checked)} className="size-5 accent-[#1F5B3A]" />
        </label>
        <label className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-ink/60"><IconBroadcast className="size-4" /> Share live position every minute</span>
          <input
            type="checkbox"
            checked={sharing}
            onChange={(e) => {
              if (e.target.checked && !navigator.geolocation) return setGpsError("This browser cannot share its location.");
              setSharing(e.target.checked);
            }}
            className="size-5 accent-[#1F5B3A]"
          />
        </label>
        {gpsError && <p className="text-danger">{gpsError}</p>}
        {sharing && !gpsError && <p className="text-ink/55">Sharing while this page is open. Next expected: {next.name}.</p>}
      </div>
      {t.pings.length === 0 ? (
        <PanelEmpty>No positions yet.</PanelEmpty>
      ) : (
        <ol className="divide-y divide-gray-100">
          {t.pings.slice(0, 6).map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-5 py-3 text-sm">
              <span className={`size-2 shrink-0 rounded-full ${p.offRoute ? "bg-danger" : p.synced ? "bg-[#1F5B3A]" : "bg-gray-300"}`} />
              <span className="min-w-0 flex-1">
                <span className={`block truncate font-medium ${p.offRoute ? "text-danger" : ""}`}>{p.place}</span>
                <span className="block text-ink/55">{fmtRel(p.at)} · {p.kind === "auto" ? "auto" : "check-in"}{p.source === "demo" ? " · demo" : ` · ±${p.accuracyM} m`}</span>
              </span>
              {!p.synced && <StatusBadge tone="neutral" dot={false}>cached</StatusBadge>}
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

