"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { IconAlertTriangle, IconArrowRight, IconCheck, IconLock, IconMapPin, IconShieldCheck, IconTruck } from "@tabler/icons-react";
import { Card, StatusBadge, inputClass, toast } from "@/components/ui";
import { DetailHeader, NotFound } from "@/components/DetailShell";
import { NEXT_BTN, StepBar, StepTitle, Stepper, SummaryRow } from "@/components/ui/Steps";
import { Confirmations, RouteLine, StageBadge, fmtCoord, getPosition, useTransport, waybillQr } from "@/components/transporter/common";
import { Scanner } from "@/components/transporter/Scanner";
import { fmtKg } from "@/lib/data";
import { acceptPickup, driverName, km, pickupLock, stageOf, tripsOf, type Position } from "@/lib/transport";

const STEPS = [
  { label: "Gate release", hint: "Confirmations and lock" },
  { label: "Scan waybill", hint: "QR and bag tags" },
  { label: "Check cargo", hint: "Count, seals, plate" },
  { label: "Accept & start", hint: "Take custody" },
];

const norm = (v: string) => v.replace(/\s+/g, "").toUpperCase();

/** Custody transfer at the gate, in four steps. */
export default function PickupFlowPage() {
  const id = decodeURIComponent(useParams<{ id: string }>().id).toUpperCase();
  const router = useRouter();
  const { state, me } = useTransport();
  const t = tripsOf(state).find((x) => x.id === id);

  const [step, setStep] = useState(0);
  const [waybill, setWaybill] = useState<"camera" | "manual" | "demo" | null>(null);
  const [scanned, setScanned] = useState<string[]>([]);
  const [count, setCount] = useState("");
  const [seals, setSeals] = useState<"intact" | "broken" | null>(null);
  const [plate, setPlate] = useState("");
  const [pos, setPos] = useState<Position | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  // Read the position when the driver reaches the last step.
  useEffect(() => {
    if (step === 3 && t && !pos) void getPosition(t.pickup).then(setPos);
  }, [step, t, pos]);

  const onWaybill = useCallback(
    (text: string, via: "camera" | "manual" | "demo") => {
      if (!t) return;
      const ok = norm(text) === norm(t.waybill) || norm(text) === norm(waybillQr(t));
      if (!ok) return toast(`That code is not waybill ${t.waybill}. Check you are at the right truck and lot.`, "error");
      setWaybill(via);
      toast(`Waybill ${t.waybill} matched`);
    },
    [t],
  );

  const onTag = useCallback(
    (text: string) => {
      if (!t) return;
      const tag = text.trim().toUpperCase();
      if (!t.tags.includes(tag)) return toast(`${tag} is not on this waybill. Do not load that bag; tell the site.`, "error");
      setScanned((s) => (s.includes(tag) ? s : [...s, tag]));
    },
    [t],
  );

  if (!t) return <NotFound what="Trip" id={id} back="/transporter/pickup" backLabel="pickups" />;

  const stage = stageOf(t);
  const lock = pickupLock(state, t);
  const countN = Number(count);
  const countOk = count !== "" && countN === t.units;
  const plateOk = norm(plate) === norm(t.plate);
  const cargoOk = countOk && seals === "intact" && plateOk;
  const canGo = (i: number) => (i === 0 ? true : i === 1 ? !lock : i === 2 ? !lock && !!waybill : !lock && !!waybill && cargoOk);
  const nextTag = t.tags.find((x) => !scanned.includes(x));
  const gateKm = pos ? km(pos, t.pickup) : null;

  const accept = () => {
    if (!pos || !waybill) return;
    setBusy(true);
    const r = acceptPickup(t.id, { plate, bagsCounted: countN, sealsIntact: true, tagsScanned: scanned, waybillScanned: waybill, pos });
    setBusy(false);
    if (!r.ok) return toast(r.error ?? "Could not accept", "error");
    toast(`Custody accepted. ${t.waybill} is in transit.`);
    router.push(`/transporter/transit?trip=${t.id}`);
  };

  if (stage !== "Ready for pickup" && stage !== "Awaiting release") {
    return (
      <>
        <DetailHeader back="/transporter/pickup" backLabel="Pickups" title={t.waybill} badge={<StageBadge stage={stage} />} subtitle={`${t.pickup.name} → ${t.dropoff.name}`} />
        <Card className="p-8 text-center">
          <p className="text-ink/70">This cargo was picked up {t.pickedUp ? `by ${driverName(state, t.pickedUp.driverId)}` : ""}.</p>
          <Link href={`/transporter/transit?trip=${t.id}`} className={`${NEXT_BTN} mt-4`}>Open transit <IconArrowRight className="size-4" /></Link>
        </Card>
      </>
    );
  }

  return (
    <>
      <DetailHeader back="/transporter/pickup" backLabel="Pickups" title={`Pickup · ${t.waybill}`} badge={<StageBadge stage={stage} />} subtitle={`${t.units} sealed ${t.packaging} · ${t.mineral} · ${fmtKg(t.grossKg)} declared · ${t.pickup.name} → ${t.dropoff.name}`} />

      <Stepper steps={STEPS} step={step} canGo={canGo} onStep={setStep} />

      <Card className="p-5 sm:p-7">
        {step === 0 && (
          <section className="grid gap-8 lg:grid-cols-2">
            <div>
              <StepTitle n={1} title="Gate release" text="You can only load after HQ has released the movement and the site has released the cargo." />
              <Confirmations t={t} />
              <div className="mt-6 rounded-2xl bg-page p-4">
                <RouteLine t={t} />
              </div>
            </div>
            <div>
              <p className="mb-3 text-[13px] font-medium tracking-wide text-ink/50 uppercase">Driver &amp; plate lock</p>
              <div className="rounded-2xl border border-gray-200">
                <SummaryRow k="Locked driver" v={<>{driverName(state, t.driverId)} <span className="font-mono text-xs text-ink/50">{t.driverId || "none"}</span></>} />
                <SummaryRow k="Locked vehicle" v={<span className="font-mono">{t.plate || "none"}</span>} />
                <SummaryRow k="Signed in as" v={<>{me.name} <span className="font-mono text-xs text-ink/50">{me.id}</span></>} />
                <SummaryRow k="Assigned by" v={t.assignedBy} last />
              </div>
              {lock ? (
                <p className="mt-4 flex items-start gap-2 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
                  <IconLock className="mt-0.5 size-4 shrink-0" /> {lock}
                </p>
              ) : (
                <p className="mt-4 flex items-start gap-2 rounded-2xl bg-primary-soft px-4 py-3 text-sm text-[#1F5B3A]">
                  <IconShieldCheck className="mt-0.5 size-4 shrink-0" /> You are the registered driver for this trip. Continue at the gate.
                </p>
              )}
            </div>
          </section>
        )}

        {step === 1 && (
          <section className="grid gap-8 lg:grid-cols-2">
            <div>
              <StepTitle n={2} title="Scan the waybill" text="Scan the QR on the printed waybill the site hands you, or type the waybill number." />
              {waybill ? (
                <p className="flex items-center gap-2 rounded-2xl bg-primary-soft px-4 py-3 text-sm font-medium text-[#1F5B3A]">
                  <IconCheck className="size-5" stroke={3} /> {t.waybill} matched ({waybill === "camera" ? "camera scan" : waybill === "manual" ? "typed" : "demo scan"})
                </p>
              ) : (
                <Scanner onResult={onWaybill} placeholder="Waybill number, e.g. WAY-2026-412" demoValue={waybillQr(t)} />
              )}
            </div>
            <div>
              <p className="mb-1 text-[13px] font-medium tracking-wide text-ink/50 uppercase">Bag tags (optional)</p>
              <p className="mb-3 text-sm text-ink/60">Scan the ITSCI / RMTS tag on each {t.packaging.slice(0, -1)} to check it belongs to this lot.</p>
              {t.tags.length === 0 ? (
                <p className="rounded-2xl bg-page px-4 py-3 text-sm text-ink/60">No tag list on this waybill. Count the {t.packaging} in the next step.</p>
              ) : (
                <>
                  <Scanner onResult={onTag} placeholder="Tag number, e.g. ITSCI-NB-19300" demoValue={nextTag} demoLabel={nextTag ? "Demo: scan next tag" : "All tags scanned"} />
                  <p className="mt-4 text-sm font-medium">{scanned.length} of {t.tags.length} tags scanned</p>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {t.tags.map((x) => (
                      <li key={x} className={`rounded-md px-2 py-1 font-mono text-xs ${scanned.includes(x) ? "bg-primary-soft text-[#1F5B3A]" : "bg-gray-100 text-ink/50"}`}>
                        {scanned.includes(x) && "✓ "}
                        {x}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="max-w-3xl">
            <StepTitle n={3} title="Check the cargo" text="Check with your own eyes before you sign. If anything is wrong, do not accept the cargo." />
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">{t.packaging === "drums" ? "Drums" : "Bags"} counted</span>
                <input type="number" min={0} inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value)} className={`${inputClass} tabular-nums`} placeholder={`Waybill says ${t.units}`} />
                {count !== "" && !countOk && <span className="block text-sm text-danger">Waybill says {t.units}. Do not accept: tell the site and HQ.</span>}
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Your plate</span>
                <input value={plate} onChange={(e) => setPlate(e.target.value)} className={`${inputClass} font-mono uppercase`} placeholder="Type the plate on your truck" />
                {plate !== "" && !plateOk && <span className="block text-sm text-danger">This trip is locked to {t.plate}. Only that vehicle can carry it.</span>}
              </label>
            </div>
            <fieldset className="mt-6">
              <legend className="text-sm font-medium">Security seals (seal {t.seal} and the bag seals)</legend>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {(["intact", "broken"] as const).map((v) => (
                  <button key={v} type="button" role="radio" aria-checked={seals === v} onClick={() => setSeals(v)} className={`rounded-2xl border-2 p-4 text-left ${seals === v ? (v === "intact" ? "border-[#1F5B3A] bg-primary-soft/60" : "border-danger bg-danger-soft/50") : "border-gray-200 hover:border-gray-300"}`}>
                    <span className="block text-[15px] font-semibold">{v === "intact" ? "All seals intact" : "A seal is broken or missing"}</span>
                    <span className="text-sm text-ink/60">{v === "intact" ? "Numbers match and nothing is cut or re-taped." : "Do not load. Report it with a photo."}</span>
                  </button>
                ))}
              </div>
            </fieldset>
            {seals === "broken" && (
              <p className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
                <IconAlertTriangle className="size-5" /> Do not accept this cargo.
                <Link href={`/transporter/incidents?trip=${t.id}&kind=seal`} className="ml-auto rounded-full bg-danger px-4 py-2 font-medium text-white">Report broken seal</Link>
              </p>
            )}
          </section>
        )}

        {step === 3 && (
          <section className="max-w-2xl">
            <StepTitle n={4} title="Accept cargo & start transit" text="Signing moves custody to you and anchors a timestamped pickup proof. You are then liable for the cargo until the receiver confirms." />
            <div className="rounded-2xl border border-gray-200">
              <SummaryRow k="Waybill" v={<span className="font-mono">{t.waybill}</span>} />
              <SummaryRow k="Cargo" v={`${countN} ${t.packaging} · ${t.mineral} · ${fmtKg(t.grossKg)} declared`} />
              <SummaryRow k="Seals" v={<StatusBadge tone="success">All intact · {t.seal}</StatusBadge>} />
              <SummaryRow k="Tags scanned" v={t.tags.length ? `${scanned.length} of ${t.tags.length}` : "No tag list"} />
              <SummaryRow k="Driver · vehicle" v={`${me.name} · ${t.plate}`} />
              <SummaryRow
                k="Location"
                v={
                  pos ? (
                    <span className="inline-flex flex-wrap items-center gap-2">
                      <IconMapPin className="size-4" /> {fmtCoord(pos.lat, pos.lng)}
                      {pos.source === "demo" ? <StatusBadge tone="neutral" dot={false}>demo position</StatusBadge> : gateKm !== null && gateKm > 2 && <StatusBadge tone="pending" dot={false}>{gateKm.toFixed(1)} km from the gate</StatusBadge>}
                    </span>
                  ) : (
                    "Reading GPS…"
                  )
                }
              />
              <SummaryRow k="Custody after signing" v="In transit · you (transporter)" last />
            </div>
          </section>
        )}
      </Card>

      <StepBar step={step} total={STEPS.length} onBack={() => setStep((s) => Math.max(0, s - 1))}>
        {step < 3 ? (
          <button type="button" onClick={() => setStep((s) => s + 1)} disabled={!canGo(step + 1)} className={NEXT_BTN}>
            Next <IconArrowRight className="size-4" />
          </button>
        ) : (
          <button type="button" onClick={accept} disabled={!pos || busy || !canGo(3)} className={NEXT_BTN}>
            <IconTruck className="size-4" /> Accept Cargo &amp; Start Transit
          </button>
        )}
      </StepBar>
    </>
  );
}
