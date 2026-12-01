"use client";

import Image from "next/image";
import { useCallback, useState } from "react";
import { IconAlertTriangle, IconCamera, IconCarCrash, IconMapPin, IconPackageOff, IconRoadOff, IconSend } from "@tabler/icons-react";
import { CancelButton, Field, Modal, PageHeader, StatusBadge, inputClass, toast, type BadgeTone } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { CaseCard, Panel, PanelEmpty } from "@/components/ui/RoleCards";
import { CRUMB, fmtCoord, getPosition, isOnline, useTransport } from "@/components/transporter/common";
import { INCIDENT_KINDS, acknowledgeIncident, fmtTime, reportIncident, stageOf, type IncidentKind, type IncidentStatus, type Trip } from "@/lib/transport";
import { useQueryParam } from "@/lib/useQueryParam";

const ICON: Record<IncidentKind, typeof IconRoadOff> = {
  "Breakdown or road blockage": IconRoadOff,
  "Security threat or accident": IconCarCrash,
  "Damaged bag or broken seal": IconPackageOff,
};
const statusTone: Record<IncidentStatus, BadgeTone> = { Open: "danger", Acknowledged: "pending", Resolved: "success" };

/** Shrinks a phone photo so it can be kept on the device until it is sent. */
function shrink(file: File, max = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL("image/jpeg", 0.72));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

export default function IncidentsPage() {
  const { state, active, incidents } = useTransport();
  const reportable = active.filter((t) => stageOf(t) !== "Awaiting release");
  const [open, setOpen] = useState<{ kind: IncidentKind; tripId?: string } | null>(null);
  const [tripParam, setTripParam] = useState<string>();
  useQueryParam("trip", useCallback((v: string) => setTripParam(v.toUpperCase()), []));
  useQueryParam("kind", useCallback((v: string) => v === "seal" && setOpen({ kind: "Damaged bag or broken seal" }), []));
  const sorted = [...incidents].sort((a, b) => (a.status === "Open" ? -1 : 0) - (b.status === "Open" ? -1 : 0) || b.at - a.at);
  const tripOf = (id: string) => state.trips.find((t) => t.id === id);

  return (
    <>
      <PageHeader crumb={CRUMB} title="Incident, Delay & Seal Tamper Reporting" subtitle="One tap alerts Company HQ, the site manager and the internal auditor at the same time, with your position and the time, so a delay is never mistaken for theft." />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {INCIDENT_KINDS.map((k) => {
          const Icon = ICON[k.kind];
          const danger = k.kind !== "Breakdown or road blockage";
          return (
            <button
              key={k.kind}
              disabled={reportable.length === 0}
              onClick={() => setOpen({ kind: k.kind })}
              className="flex h-full flex-col items-start rounded-[22px] bg-white p-5 text-left shadow-[0_4px_24px_rgba(17,24,39,0.04)] transition-colors hover:bg-page/60 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className={`grid size-12 place-items-center rounded-2xl ${danger ? "bg-danger-soft text-danger" : "bg-accent-soft text-accent"}`}>
                <Icon className="size-6" />
              </span>
              <span className="mt-4 text-[17px] font-semibold">{k.kind}</span>
              <span className="mt-1 text-sm text-ink/60">{k.hint}</span>
              <span className={`mt-auto inline-flex items-center gap-2 pt-4 text-sm font-medium ${danger ? "text-danger" : "text-accent-deep"}`}>
                {k.photo && <IconCamera className="size-4" />} Report now
              </span>
            </button>
          );
        })}
      </div>
      {reportable.length === 0 && <p className="text-sm text-ink/55">You can report once a trip is ready for pickup or on the road.</p>}

      <Panel icon={IconAlertTriangle} title="Your reports" count={incidents.filter((i) => i.status === "Open").length} urgent={incidents.some((i) => i.status === "Open")}>
        {sorted.length === 0 ? (
          <PanelEmpty>No incidents reported.</PanelEmpty>
        ) : (
          <div className="grid gap-4 p-5 lg:grid-cols-2">
            {sorted.map((i) => {
              const t = tripOf(i.tripId);
              return (
                <CaseCard
                  key={i.id}
                  attention={i.status === "Open" ? "blocked" : i.status === "Acknowledged" ? "waiting" : undefined}
                  title={i.kind}
                  id={i.id}
                  badge={
                    <span className="flex gap-1.5">
                      {!i.synced && <StatusBadge tone="neutral" dot={false}>cached</StatusBadge>}
                      <StatusBadge tone={statusTone[i.status]}>{i.status}</StatusBadge>
                    </span>
                  }
                  meta={`${t?.waybill ?? i.tripId} · ${t?.plate ?? ""} · ${fmtTime(i.at)}`}
                  hash={i.txHash}
                  hashLabel="Anchored"
                  footer={
                    i.status !== "Resolved" && (
                      <>
                        <button onClick={() => (acknowledgeIncident(i.id, "Seen. Stay with the vehicle; HQ is calling you.", false), toast("Demo: HQ acknowledged", "info"))} disabled={i.status === "Acknowledged"} className="rounded-full border border-dashed border-gray-300 px-4 py-2 text-sm text-ink/70 hover:bg-page disabled:opacity-40">
                          Demo: HQ acknowledges
                        </button>
                        <button onClick={() => (acknowledgeIncident(i.id, "Cleared; continue the trip.", true), toast("Demo: HQ closed the incident", "info"))} className="rounded-full border border-dashed border-gray-300 px-4 py-2 text-sm text-ink/70 hover:bg-page">
                          Demo: HQ resolves
                        </button>
                      </>
                    )
                  }
                >
                  <p className="text-ink/80">“{i.note}”</p>
                  <div className="mt-3 flex gap-3">
                    {i.photo && <Image src={i.photo} alt={`Photo for ${i.id}`} width={96} height={72} unoptimized className="h-[72px] w-24 shrink-0 rounded-lg object-cover ring-1 ring-gray-200" />}
                    <div className="min-w-0 space-y-1 text-sm text-ink/60">
                      <p className="flex items-center gap-1.5"><IconMapPin className="size-4 shrink-0" /> {fmtCoord(i.lat, i.lng)}{i.source === "demo" && " (demo)"}</p>
                      <p>Alerted: {i.alerted.join(" · ")}</p>
                      {i.ack && <p className="text-ink/80">{i.ack.by}: “{i.ack.note}”</p>}
                    </div>
                  </div>
                </CaseCard>
              );
            })}
          </div>
        )}
      </Panel>

      {open && <ReportModal kind={open.kind} trips={reportable} defaultTrip={open.tripId ?? tripParam} onClose={() => setOpen(null)} />}
    </>
  );
}

function ReportModal({ kind, trips, defaultTrip, onClose }: { kind: IncidentKind; trips: Trip[]; defaultTrip?: string; onClose: () => void }) {
  const [tripId, setTripId] = useState(trips.find((t) => t.id === defaultTrip)?.id ?? trips[0]?.id ?? "");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<{ url: string; name: string } | null>(null);
  const [sending, setSending] = useState(false);
  const needsPhoto = INCIDENT_KINDS.find((k) => k.kind === kind)!.photo;
  const t = trips.find((x) => x.id === tripId);

  const send = async () => {
    if (!t) return;
    setSending(true);
    const last = t.pings[0];
    const pos = await getPosition(last ? { name: last.place, lat: last.lat, lng: last.lng } : t.pickup);
    const online = isOnline();
    const r = reportIncident(t.id, { kind, note, photo: photo?.url, photoName: photo?.name, pos }, online);
    setSending(false);
    if (!r.ok) return toast(r.error ?? "Could not send", "error");
    toast(online ? `${r.id} sent to HQ, the site manager and the internal auditor` : `${r.id} saved on this phone; it is sent when signal returns`, online ? "success" : "info");
    onClose();
  };

  return (
    <Modal
      title={kind}
      subtitle="Your position and the time are attached automatically."
      onClose={onClose}
      footer={
        <>
          <CancelButton onClick={onClose} />
          <button onClick={send} disabled={sending || !note.trim() || (needsPhoto && !photo) || !t} className="inline-flex items-center gap-2 rounded-full bg-danger px-6 py-3 text-[15px] font-medium text-white hover:bg-red-700 disabled:opacity-40">
            <IconSend className="size-4" /> Send alert
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {trips.length > 1 && (
          <Field label="Trip">
            <Select value={tripId} onChange={(e) => setTripId(e.target.value)}>
              {trips.map((x) => (
                <option key={x.id} value={x.id}>{x.waybill} · {x.plate} · {x.dropoff.name}</option>
              ))}
            </Select>
          </Field>
        )}
        <Field label="What happened">
          <textarea autoFocus rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={`${inputClass} h-auto py-3`} placeholder={kind === "Damaged bag or broken seal" ? "e.g. Seal on drum 3 cut; tag ITSCI-NB-19302 still attached" : kind === "Breakdown or road blockage" ? "e.g. Landslide past Mukamira, road closed, waiting for the crew" : "e.g. Vehicle blocked by two men near Base; I drove on to the police post"} />
        </Field>
        <Field label={needsPhoto ? "Photo (required)" : "Photo (optional)"} hint="Taken with your phone camera; stamped with the time and your position.">
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-gray-200 p-3 hover:bg-page">
            {photo ? (
              <Image src={photo.url} alt="Incident photo" width={80} height={60} unoptimized className="h-[60px] w-20 rounded-lg object-cover" />
            ) : (
              <span className="grid h-[60px] w-20 place-items-center rounded-lg bg-page"><IconCamera className="size-6 text-ink/45" /></span>
            )}
            <span className="text-sm">{photo ? photo.name : "Take or choose a photo"}</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  setPhoto({ url: await shrink(f), name: f.name });
                } catch {
                  toast("Could not read that photo", "error");
                }
              }}
            />
          </label>
        </Field>
        <p className="rounded-2xl bg-page px-4 py-3 text-sm text-ink/70">Alerts go to Company HQ, the site manager and the internal auditor at once. Without signal, the report is saved on this phone and sent automatically.</p>
      </div>
    </Modal>
  );
}
