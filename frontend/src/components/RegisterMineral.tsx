"use client";

import { useState } from "react";
import { IconAlertCircle, IconCircleCheckFilled, IconDroplet, IconMapPin, IconMinus, IconPlus, IconPointFilled, IconSelector, IconTemperature } from "@tabler/icons-react";
import { Modal, inputClass, toast } from "@/components/ui";
import { MINERALS, today, type LotStorage } from "@/lib/data";
import { getState, nextId, update, useStore } from "@/lib/store";
import { makeNotice, siteCanRegister } from "@/lib/domain";

export const STORAGE_TYPES = ["Dry Storage", "Climate Controlled", "Refrigerated", "Airtight Container"] as const;
export const TEMPERATURES = ["Below 0°C", "0°C to 10°C", "10°C to 25°C", "Above 25°C"] as const;
export const HUMIDITY = ["Low (<30%)", "Moderate (30–60%)", "High (>60%)"] as const;

/**
 * Lowest declared purity accepted at registration, per mineral. Gold follows
 * the 80% rule; the other ores are concentrates, graded much lower.
 */
export const MIN_PURITY: Record<string, number> = { Gold: 80, Coltan: 20, Tantalum: 20, Cassiterite: 50, Tin: 50, Wolframite: 50 };
const minPurity = (mineral: string) => MIN_PURITY[mineral] ?? 80;

const label = "mb-2 block text-sm font-medium text-ink/80";
const select = `${inputClass} appearance-none pr-10`;

/** Native select styled as a field, with the chevrons icon on the right. */
function Choice({ value, onChange, placeholder, options, ariaLabel }: { value: string; onChange: (v: string) => void; placeholder: string; options: readonly string[]; ariaLabel: string }) {
  return (
    <div className="relative">
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={ariaLabel} className={`${select} ${value ? "" : "text-ink/45"}`}>
        <option value="">{placeholder}</option>
        {options.map((o) => <option key={o} value={o} className="text-ink">{o}</option>)}
      </select>
      <IconSelector className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-ink/40" />
    </div>
  );
}

function Stepper({ onClick, label: aria, icon: Icon, disabled }: { onClick: () => void; label: string; icon: typeof IconPlus; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={aria} className="grid size-9 shrink-0 place-items-center rounded-full border border-gray-200 bg-white text-ink/70 hover:border-[#1F5B3A] hover:text-[#1F5B3A] disabled:opacity-40">
      <Icon className="size-4" stroke={2.2} />
    </button>
  );
}

/** Second step: storage type, temperature range and humidity for the lot. */
function StorageModal({ initial, onClose, onConfirm }: { initial?: LotStorage; onClose: () => void; onConfirm: (s: LotStorage) => void }) {
  const [type, setType] = useState(initial?.type ?? "");
  const [temperature, setTemperature] = useState(initial?.temperature ?? "");
  const [humidity, setHumidity] = useState(initial?.humidity ?? "");
  const ok = type && temperature && humidity;
  return (
    <Modal
      title="Specify Storage Conditions"
      subtitle="Set the required storage parameters for this mineral."
      width={480}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded-full border border-gray-200 bg-white px-6 py-2.5 text-sm font-semibold hover:bg-page">Cancel</button>
          <button
            type="button"
            disabled={!ok}
            onClick={() => ok && onConfirm({ type, temperature, humidity })}
            className="rounded-full bg-[#1F5B3A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            Confirm
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <span className={label}>Storage Type</span>
          <Choice ariaLabel="Storage type" value={type} onChange={setType} placeholder="Select type" options={STORAGE_TYPES} />
        </div>
        <div>
          <span className={`${label} flex items-center gap-1.5`}>Temperature <IconTemperature className="size-4 text-ink/45" /></span>
          <Choice ariaLabel="Temperature" value={temperature} onChange={setTemperature} placeholder="Select range" options={TEMPERATURES} />
        </div>
        <div>
          <span className={`${label} flex items-center gap-1.5`}>Humidity <IconDroplet className="size-4 text-ink/45" /></span>
          <Choice ariaLabel="Humidity" value={humidity} onChange={setHumidity} placeholder="Select level" options={HUMIDITY} />
        </div>
      </div>
    </Modal>
  );
}

/**
 * Register Mineral: name, type, origin site, quantity, purity and storage
 * conditions, with a live validation checklist. Nothing can be edited after
 * registration, so the button stays off until every check passes.
 */
export function RegisterMineralModal({ onClose, siteId }: { onClose: () => void; siteId?: string }) {
  const state = useStore((s) => s);
  const sites = state.sites.filter((s) => s.status === "Active");
  const [name, setName] = useState("");
  const [mineral, setMineral] = useState("");
  const [site, setSite] = useState(siteId ?? "");
  const [qty, setQty] = useState(0);
  const [purity, setPurity] = useState(0);
  const [storage, setStorage] = useState<LotStorage | undefined>();
  const [storageOpen, setStorageOpen] = useState(false);

  const min = minPurity(mineral);
  const siteRow = state.sites.find((s) => s.id === site);
  const checks: [string, boolean][] = [
    ["Valid mineral name", /^[A-Za-z0-9][A-Za-z0-9 _-]{2,}$/.test(name.trim())],
    ["Mineral type specified", !!mineral],
    ["Origin provided", !!siteRow && siteCanRegister(state, siteRow)],
    ["Valid quantity", qty > 0],
    [`Purity ≥ ${min}%`, !!mineral && purity >= min],
    ["Storage conditions set", !!storage],
  ];
  const ready = checks.every(([, ok]) => ok);

  const register = () => {
    if (!ready || !storage) return;
    const id = nextId(getState().lots.map((l) => l.id), "LOT-");
    update((s) => ({
      lots: [{ id, name: name.trim().toUpperCase(), mineral, quantityKg: qty, grade: purity, siteId: site, status: "Pending", created: today(), storage }, ...s.lots],
      notices: [makeNotice(s, "inspection", `Lot ${id} registered: request an inspection to verify it`, `/miner/mineral-lots/${id}`), ...s.notices],
    }));
    toast(`${name.trim().toUpperCase()} registered as ${id}, pending verification`);
    onClose();
  };

  return (
    <>
      <Modal title="Register Mineral" subtitle="Register a new mineral lot in the system. All fields are required." width={920} onClose={onClose}>
        <div className="grid gap-5 md:grid-cols-[1fr_280px]">
          {/* Form */}
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className={label}>Mineral Name</span>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. GOLD-250" aria-label="Mineral name" className={`${inputClass} uppercase placeholder:normal-case`} />
              </div>
              <div>
                <span className={label}>Type</span>
                <Choice ariaLabel="Mineral type" value={mineral} onChange={setMineral} placeholder="Select mineral" options={MINERALS} />
              </div>
              <div>
                <span className={label}>Origin</span>
                <div className="relative">
                  <select value={site} onChange={(e) => setSite(e.target.value)} disabled={!!siteId} aria-label="Origin site" className={`${select} ${site ? "" : "text-ink/45"} disabled:bg-page`}>
                    <option value="">Select mining site</option>
                    {sites.map((s) => (
                      <option key={s.id} value={s.id} disabled={!siteCanRegister(state, s)} className="text-ink">
                        {s.name} · {s.district}{siteCanRegister(state, s) ? "" : " (licence expired)"}
                      </option>
                    ))}
                  </select>
                  <IconMapPin className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-ink/40" />
                </div>
              </div>
              <div>
                <span className={label}>Quantity (kg)</span>
                <div className="flex items-center gap-2">
                  <input type="number" min={0} step="any" value={qty || ""} onChange={(e) => setQty(Math.max(0, Number(e.target.value)))} placeholder="0" aria-label="Quantity in kg" className={inputClass} />
                  <Stepper icon={IconMinus} label="Decrease quantity" disabled={qty <= 0} onClick={() => setQty((q) => Math.max(0, +(q - 1).toFixed(3)))} />
                  <Stepper icon={IconPlus} label="Increase quantity" onClick={() => setQty((q) => +(q + 1).toFixed(3))} />
                </div>
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm font-medium text-ink/80">
                  Purity Percentage
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${mineral && purity >= min ? "bg-success-soft text-[#1F6B3A]" : "bg-danger-soft text-danger"}`}>Must be ≥ {min}%</span>
                </span>
                <span className={`text-sm font-semibold tabular-nums ${mineral && purity >= min ? "text-[#1F5B3A]" : "text-danger"}`}>{purity.toFixed(1)}%</span>
              </div>
              <div className="flex items-center gap-3">
                <Stepper icon={IconMinus} label="Decrease purity" disabled={purity <= 0} onClick={() => setPurity((p) => Math.max(0, +(p - 0.5).toFixed(1)))} />
                <input type="range" min={0} max={100} step={0.1} value={purity} onChange={(e) => setPurity(Number(e.target.value))} aria-label="Purity percentage" className="h-2 w-full cursor-pointer accent-[#1F5B3A]" />
                <Stepper icon={IconPlus} label="Increase purity" disabled={purity >= 100} onClick={() => setPurity((p) => Math.min(100, +(p + 0.5).toFixed(1)))} />
              </div>
            </div>

            <div>
              <span className={label}>Storage Conditions</span>
              <button type="button" onClick={() => setStorageOpen(true)} className={`${inputClass} flex items-center justify-between text-left ${storage ? "" : "text-ink/45"}`}>
                <span className="truncate">{storage ? `${storage.type} · ${storage.temperature} · ${storage.humidity} humidity` : "No conditions specified"}</span>
                <IconSelector className="size-4 shrink-0 text-ink/40" />
              </button>
            </div>

            <div className="border-t border-gray-100 pt-5">
              <button type="button" onClick={register} disabled={!ready} className="w-full rounded-full bg-[#1F5B3A] py-3 text-[15px] font-semibold text-white hover:bg-primary disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-ink/45">
                Register Mineral
              </button>
              <p className="mt-2.5 text-center text-xs text-ink/50">{ready ? "All checks passed. Ready to register." : "Please fill all required fields to register."}</p>
            </div>
          </div>

          {/* Validation status */}
          <aside className="h-fit rounded-2xl border border-gray-100 bg-[#fbfcfb] p-5">
            <p className="font-semibold">Validation Status</p>
            <ul className="mt-4 space-y-3">
              {checks.map(([text, ok]) => (
                <li key={text} className={`flex items-center gap-2.5 text-sm ${ok ? "text-ink" : "text-ink/50"}`}>
                  {ok ? <IconCircleCheckFilled className="size-5 shrink-0 text-[#1F5B3A]" /> : <span className="grid size-5 shrink-0 place-items-center rounded-full border border-gray-300"><IconPointFilled className="size-2 text-gray-300" /></span>}
                  {text}
                </li>
              ))}
            </ul>
            <div className="mt-5 border-t border-gray-100 pt-4">
              <p className="text-sm font-semibold">Important Notes</p>
              <p className="mt-3 flex gap-2.5 rounded-xl bg-accent-soft p-3.5 text-[13px] leading-relaxed text-ink/75">
                <IconAlertCircle className="size-5 shrink-0 text-accent" />
                Ensure the details entered are accurate. Modifications won&apos;t be allowed after registration.
              </p>
            </div>
          </aside>
        </div>
      </Modal>
      {storageOpen && <StorageModal initial={storage} onClose={() => setStorageOpen(false)} onConfirm={(s) => (setStorage(s), setStorageOpen(false))} />}
    </>
  );
}
