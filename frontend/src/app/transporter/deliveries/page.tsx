"use client";

import { useCallback, useState } from "react";
import { IconCircleCheck, IconDownload, IconFileCertificate, IconInbox, IconPrinter, IconQrcode, IconTruck } from "@tabler/icons-react";
import { CancelButton, Field, Modal, PageHeader, StatusBadge, inputClass, toast } from "@/components/ui";
import { Panel, PanelEmpty } from "@/components/ui/RoleCards";
import { QrCode } from "@/components/ui/QrCode";
import { SummaryRow } from "@/components/ui/Steps";
import { TH } from "@/components/widgets";
import { CRUMB, RouteLine, TripPicker, handoverQr, useTransport } from "@/components/transporter/common";
import { fmtKg } from "@/lib/data";
import { downloadCSV } from "@/lib/csv";
import { shortHash } from "@/lib/inspector";
import { confirmReceipt, driverName, fmtRel, fmtTime, stageOf, type Trip } from "@/lib/transport";
import { useQueryParam } from "@/lib/useQueryParam";

export default function DeliveriesPage() {
  const { state, company, trips } = useTransport();
  const arrived = trips.filter((t) => stageOf(t) === "Arrived");
  const done = trips.filter((t) => t.delivered).sort((a, b) => b.delivered!.at - a.delivered!.at);
  const [picked, setPicked] = useState<string>();
  const [pod, setPod] = useState<string | null>(null);
  const [receiving, setReceiving] = useState<Trip | null>(null);
  const [justDone, setJustDone] = useState<string | null>(null);
  useQueryParam("trip", useCallback((v: string) => setPicked(v.toUpperCase()), []));
  useQueryParam("pod", useCallback((v: string) => setPod(v.toUpperCase()), []));
  const current = arrived.find((t) => t.id === picked) ?? arrived[0];
  const released = justDone ? done.find((t) => t.id === justDone) : undefined;
  const podTrip = done.find((t) => t.id === pod);

  return (
    <>
      <PageHeader
        crumb={CRUMB}
        title="Delivery Handover & Trip History"
        subtitle="At the destination the receiving officer scans your handover QR, checks the count and weight, and confirms receipt. That releases you from custody liability."
        actions={
          <button
            onClick={() => {
              downloadCSV("delivered-trips", done, [
                ["Waybill", (t) => t.waybill],
                ["Trip", (t) => t.id],
                ["Lot", (t) => t.lotId],
                ["Mineral", (t) => t.mineral],
                ["From", (t) => t.pickup.name],
                ["To", (t) => t.dropoff.name],
                ["Vehicle", (t) => t.plate],
                ["Driver", (t) => driverName(state, t.driverId)],
                ["Picked up", (t) => fmtTime(t.pickedUp!.at)],
                ["Delivered", (t) => fmtTime(t.delivered!.at)],
                ["Units", (t) => `${t.delivered!.bagsReceived}/${t.units} ${t.packaging}`],
                ["Received kg", (t) => t.delivered!.kgReceived],
                ["Receiver", (t) => `${t.delivered!.receiver}, ${t.delivered!.receiverOrg}`],
                ["POD", (t) => t.delivered!.podId],
                ["Pickup tx", (t) => t.pickedUp!.txHash],
                ["POD tx", (t) => t.delivered!.txHash],
              ]);
              toast("Trip log exported for invoicing");
            }}
            className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-3 text-[15px] font-medium hover:bg-page"
          >
            <IconDownload className="size-5" /> Export for invoicing
          </button>
        }
      />

      {released && (
        <div role="status" className="flex flex-wrap items-center gap-4 rounded-[22px] bg-[#1F5B3A] px-6 py-5 text-white">
          <IconCircleCheck className="size-8 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold">Delivered · Custody released</p>
            <p className="text-sm text-white/80">{released.waybill} received by {released.delivered!.receiver} ({released.delivered!.receiverOrg}). You are no longer liable for this cargo.</p>
          </div>
          <button onClick={() => setPod(released.id)} className="rounded-full bg-white px-5 py-2.5 text-sm font-medium text-ink">View proof of delivery</button>
        </div>
      )}

      <TripPicker trips={arrived} value={current?.id} onChange={setPicked} />

      <Panel icon={IconQrcode} title="Handover at the destination" count={arrived.length}>
        {!current ? (
          <PanelEmpty>No truck is waiting at a destination. When you arrive, tap “Arrived at destination” in Live Transit to open your handover QR.</PanelEmpty>
        ) : (
          <div className="grid gap-8 p-5 lg:grid-cols-[auto_1fr] lg:p-7">
            <div className="mx-auto text-center">
              <QrCode value={handoverQr(current)} label={`Handover code for ${current.waybill}`} className="size-60 rounded-xl ring-1 ring-gray-200" />
              <p className="mt-2 font-mono text-sm text-ink/60">{current.waybill}</p>
              <p className="text-sm text-ink/55">Show this to the receiving officer</p>
            </div>
            <div className="min-w-0 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-ink/60">Arrived {fmtRel(current.arrived!.at)} · waiting for the receiving officer</p>
                <StatusBadge tone="pending">Awaiting receiver</StatusBadge>
              </div>
              <RouteLine t={current} />
              <div className="rounded-2xl border border-gray-200">
                <SummaryRow k="To verify" v={`${current.units} sealed ${current.packaging} · ${fmtKg(current.grossKg)} declared gross`} />
                <SummaryRow k="Seal" v={<span className="font-mono">{current.seal}</span>} />
                <SummaryRow k="Vehicle · driver" v={`${current.plate} · ${driverName(state, current.driverId)}`} />
                <SummaryRow k="Picked up" v={`${fmtTime(current.pickedUp!.at)} · ${current.pickedUp!.bagsCounted} ${current.packaging}, seals intact`} last />
              </div>
              <ol className="space-y-2 text-sm text-ink/70">
                <li>1. The officer scans this code with the MineNet receiving screen.</li>
                <li>2. They count the {current.packaging}, check the seal and weigh the cargo.</li>
                <li>3. They tap “Confirm Receipt”. This screen then shows Delivered · Custody released.</li>
              </ol>
              <button onClick={() => setReceiving(current)} className="inline-flex items-center gap-2 rounded-full border border-dashed border-gray-300 px-5 py-2.5 text-[15px] text-ink/70 hover:bg-page">
                <IconInbox className="size-4" /> Demo: receiving officer confirms
              </button>
            </div>
          </div>
        )}
      </Panel>

      <Panel icon={IconTruck} title="Completed trips" count={done.length}>
        {done.length === 0 ? (
          <PanelEmpty>No deliveries yet.</PanelEmpty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-[15px]">
              <TH cols={["Waybill", "Route", "Cargo received", "Receiver", "Delivered", "Pickup proof", "POD", ""]} />
              <tbody>
                {done.map((t) => (
                  <tr key={t.id} className="border-t border-gray-100">
                    <td className="px-3 py-3.5"><span className="font-mono font-medium">{t.waybill}</span><span className="block text-xs text-ink/55">{t.lotId} · {t.mineral}</span></td>
                    <td className="px-3 py-3.5 text-sm">{t.pickup.name}<span className="block text-ink/55">→ {t.dropoff.name}</span></td>
                    <td className="px-3 py-3.5 text-sm">
                      {t.delivered!.bagsReceived}/{t.units} {t.packaging}
                      <span className="block text-ink/55">{fmtKg(t.delivered!.kgReceived)} of {fmtKg(t.grossKg)}</span>
                    </td>
                    <td className="px-3 py-3.5 text-sm">{t.delivered!.receiver}<span className="block text-ink/55">{t.delivered!.receiverOrg}</span></td>
                    <td className="px-3 py-3.5 text-sm">{fmtTime(t.delivered!.at)}</td>
                    <td className="px-3 py-3.5 font-mono text-xs text-ink/55" title={t.pickedUp!.txHash}>{shortHash(t.pickedUp!.txHash)}</td>
                    <td className="px-3 py-3.5 font-mono text-xs" title={t.delivered!.txHash}>{t.delivered!.podId}</td>
                    <td className="px-3 py-3.5 text-right">
                      <button onClick={() => setPod(t.id)} className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-page">
                        <IconFileCertificate className="size-4" /> POD
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {receiving && (
        <ReceiveModal
          t={receiving}
          onClose={() => setReceiving(null)}
          onDone={(id) => {
            setReceiving(null);
            setJustDone(id);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      )}

      {podTrip && (
        <Modal
          title={`Proof of delivery · ${podTrip.delivered!.podId}`}
          subtitle="Signed by the receiving officer; its hash is anchored with the trip."
          onClose={() => setPod(null)}
          width={720}
          footer={
            <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white hover:bg-primary">
              <IconPrinter className="size-4" /> Print
            </button>
          }
        >
          <div className="grid gap-6 sm:grid-cols-[1fr_auto]">
            <div className="rounded-2xl border border-gray-200">
              <SummaryRow k="Waybill" v={<span className="font-mono">{podTrip.waybill}</span>} />
              <SummaryRow k="Carrier" v={`${company?.name ?? ""} · ${podTrip.plate} · ${driverName(state, podTrip.driverId)}`} />
              <SummaryRow k="From → to" v={`${podTrip.pickup.name} → ${podTrip.dropoff.name}`} />
              <SummaryRow k="Picked up" v={fmtTime(podTrip.pickedUp!.at)} />
              <SummaryRow k="Delivered" v={fmtTime(podTrip.delivered!.at)} />
              <SummaryRow k="Received" v={`${podTrip.delivered!.bagsReceived}/${podTrip.units} ${podTrip.packaging} · ${fmtKg(podTrip.delivered!.kgReceived)} (declared ${fmtKg(podTrip.grossKg)})`} />
              <SummaryRow k="Received by" v={`${podTrip.delivered!.receiver}, ${podTrip.delivered!.receiverOrg}`} />
              {podTrip.delivered!.note && <SummaryRow k="Note" v={podTrip.delivered!.note} />}
              <SummaryRow k="Pickup proof" v={<span className="font-mono text-xs break-all">{podTrip.pickedUp!.txHash}</span>} />
              <SummaryRow k="POD hash" v={<span className="font-mono text-xs break-all">{podTrip.delivered!.txHash}</span>} last />
            </div>
            <div className="text-center">
              <QrCode value={`MINENET-POD|${podTrip.delivered!.podId}|${podTrip.delivered!.txHash}`} label={`Verify ${podTrip.delivered!.podId}`} className="mx-auto size-36 rounded-xl ring-1 ring-gray-200" />
              <p className="mt-2 text-xs text-ink/55">Scan to verify</p>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}

/** Demo stand-in for the receiving officer's screen. */
function ReceiveModal({ t, onClose, onDone }: { t: Trip; onClose: () => void; onDone: (id: string) => void }) {
  const kind = t.dropoff.kind;
  const [v, setV] = useState({
    receiver: kind === "Customs dry port" || kind === "Airport cargo" ? "Aimable Kayitare" : "Clarisse Ingabire",
    receiverOrg: kind === "Customs dry port" ? "RRA Customs, Kigali dry port" : kind === "Airport cargo" ? "RRA Customs, airport cargo" : kind === "HQ warehouse" ? "Kigali Central Warehouse" : t.dropoff.name,
    bags: String(t.units),
    kg: String(Math.round(t.grossKg * 0.998 * 10) / 10),
    note: "",
  });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV((x) => ({ ...x, [k]: e.target.value }));
  return (
    <Modal
      title={`Receive ${t.waybill}`}
      subtitle="Demo only: stands in for the receiving officer's screen after scanning the driver's handover QR."
      onClose={onClose}
      footer={
        <>
          <CancelButton onClick={onClose} />
          <button
            onClick={() => {
              const r = confirmReceipt(t.id, { receiver: v.receiver, receiverOrg: v.receiverOrg, bagsReceived: Number(v.bags), kgReceived: Number(v.kg), note: v.note });
              if (!r.ok) return toast(r.error ?? "Could not confirm", "error");
              toast(`${t.waybill} delivered · custody released`);
              onDone(t.id);
            }}
            className="rounded-full bg-[#1F5B3A] px-6 py-3 text-[15px] font-medium text-white hover:bg-primary"
          >
            Confirm Receipt
          </button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Receiving officer"><input value={v.receiver} onChange={set("receiver")} className={inputClass} /></Field>
        <Field label="Facility"><input value={v.receiverOrg} onChange={set("receiverOrg")} className={inputClass} /></Field>
        <Field label={`${t.packaging === "drums" ? "Drums" : "Bags"} counted`} hint={`Waybill: ${t.units}`}><input type="number" value={v.bags} onChange={set("bags")} className={inputClass} /></Field>
        <Field label="Weighed gross (kg)" hint={`Declared: ${t.grossKg} kg`}><input type="number" step="0.1" value={v.kg} onChange={set("kg")} className={inputClass} /></Field>
        <div className="sm:col-span-2"><Field label="Note (optional)"><input value={v.note} onChange={set("note")} className={inputClass} placeholder="e.g. One bag re-taped; seal intact" /></Field></div>
      </div>
    </Modal>
  );
}
