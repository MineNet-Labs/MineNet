"use client";

import { useState } from "react";
import { IconAlertCircle, IconCircleCheckFilled, IconDroplet, IconMinus, IconPlus, IconPointFilled, IconScan, IconSelector, IconTemperature, IconX } from "@tabler/icons-react";
import { Modal, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { MINERALS, today, type LotStorage, isValidated } from "@/lib/data";
import { getState, nextId, update, useMe, useStore } from "@/lib/store";
import { requestLotInspection } from "@/lib/inspector";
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

/** MineNet-styled dropdown field with a placeholder. */
function Choice({ value, onChange, placeholder, options, ariaLabel }: { value: string; onChange: (v: string) => void; placeholder: string; options: readonly string[]; ariaLabel: string }) {
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)} aria-label={ariaLabel}>
      <option value="" disabled>{placeholder}</option>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </Select>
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
  // MineSiteRegistry.canProduce: an Active site with a current Green or Yellow conflict-risk validation.
  const sites = state.sites.filter((s) => s.status === "Active" && isValidated(s));
  const [name, setName] = useState("");
  const [mineral, setMineral] = useState("");
  const [site, setSite] = useState(siteId ?? "");
  const [qty, setQty] = useState(0);
  const [purity, setPurity] = useState(0);
  const [storage, setStorage] = useState<LotStorage | undefined>();
  const [storageOpen, setStorageOpen] = useState(false);
  const [shaft, setShaft] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const me = useMe();

  const min = minPurity(mineral);
  const siteRow = state.sites.find((s) => s.id === site);
  const shafts = state.shafts.filter((x) => x.siteId === site);
  // A bag tag is used once: on this lot, and never on another lot or QC check.
  const usedTags = new Set([...state.lots.flatMap((l) => l.tags ?? []), ...state.lotChecks.flatMap((c) => c.tags)]);
  const addTags = (raw: string) => {
    const fresh = raw.split(/[\s,;]+/).map((x) => x.trim().toUpperCase()).filter(Boolean);
    const bad = fresh.filter((x) => usedTags.has(x));
    if (bad.length) toast(`Already used on another lot: ${bad.join(", ")}`, "error");
    setTags((t) => [...new Set([...t, ...fresh.filter((x) => !usedTags.has(x))])]);
    setTagInput("");
  };
  // Demo stand-in for the handheld tag scanner: the next serial in the site's ITSCI range.
  const scanTag = () => {
    const prefix = `ITSCI-${(site || "XX").slice(0, 2).toUpperCase()}`;
    let n = 60000 + tags.length;
    while (usedTags.has(`${prefix}-${n}`) || tags.includes(`${prefix}-${n}`)) n++;
    setTags((t) => [...t, `${prefix}-${n}`]);
  };
  const checks: [string, boolean][] = [
    ["Valid mineral name", /^[A-Za-z0-9][A-Za-z0-9 _-]{2,}$/.test(name.trim())],
    ["Mineral type specified", !!mineral],
    ["Origin provided", !!siteRow && siteCanRegister(state, siteRow)],
    ["Shaft / tunnel of origin", !!shaft && shafts.some((x) => x.id === shaft)],
    ["Bag tags scanned (ITSCI / RMTS)", tags.length > 0],
    ["Valid quantity", qty > 0],
    [`Purity ≥ ${min}%`, !!mineral && purity >= min],
    ["Storage conditions set", !!storage],
  ];
  const ready = checks.every(([, ok]) => ok);

  const register = () => {
    if (!ready || !storage) return;
    const id = nextId(getState().lots.map((l) => l.id), "LOT-");
    update((s) => ({
      lots: [{ id, name: name.trim().toUpperCase(), mineral, quantityKg: qty, grade: purity, siteId: site, shaftId: shaft, tags, status: "Pending", created: today(), storage }, ...s.lots],
      notices: [makeNotice(s, "inspection", `Lot ${id} registered at ${siteRow?.name}: with the company inspector for weighing and QC`, `/miner/mineral-lots/${id}`), ...s.notices],
    }));
    // Straight to the company's own inspector: only their clearance makes the lot official for HQ.
    requestLotInspection(id, me.name, "HQ warehouse", tags);
    toast(`${name.trim().toUpperCase()} registered at site as ${id} and sent to the company inspector`);
    onClose();
  };

  return (
    <>
      <Modal title="Register Mineral Lot at Site" subtitle="Weighed, bagged, sealed and tagged at the mine site of origin (ITSCI / RMTS). It goes to the company inspector, then to HQ once cleared. All fields are required." width={920} onClose={onClose}>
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
                <Select value={site} onChange={(e) => (setSite(e.target.value), setShaft(""))} disabled={!!siteId} aria-label="Origin site">
                  <option value="" disabled>Select mining site</option>
                  {sites.map((s) => (
                    <option key={s.id} value={s.id} disabled={!siteCanRegister(state, s)}>
                      {s.name} · {s.district}{siteCanRegister(state, s) ? "" : " (licence expired)"}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <span className={label}>Net weight (kg)</span>
                <div className="flex items-center gap-2">
                  <input type="number" min={0} step="any" value={qty || ""} onChange={(e) => setQty(Math.max(0, Number(e.target.value)))} placeholder="0" aria-label="Quantity in kg" className={inputClass} />
                  <Stepper icon={IconMinus} label="Decrease quantity" disabled={qty <= 0} onClick={() => setQty((q) => Math.max(0, +(q - 1).toFixed(3)))} />
                  <Stepper icon={IconPlus} label="Increase quantity" onClick={() => setQty((q) => +(q + 1).toFixed(3))} />
                </div>
              </div>
              <div>
                <span className={label}>Shaft / tunnel of origin</span>
                <Select value={shaft} onChange={(e) => setShaft(e.target.value)} disabled={!site} aria-label="Shaft or tunnel of origin">
                  <option value="" disabled>{site ? (shafts.length ? "Select shaft" : "No shafts at this site") : "Choose the site first"}</option>
                  {shafts.map((x) => <option key={x.id} value={x.id} disabled={x.status === "Closed"}>{x.name} · {x.mineral}{x.status === "Operational" ? "" : ` (${x.status.toLowerCase()})`}</option>)}
                </Select>
              </div>
              <div>
                <span className={label}>Bag tags <span className="font-normal text-ink/45">· {tags.length} bag{tags.length === 1 ? "" : "s"}</span></span>
                <div className="flex items-center gap-2">
                  <input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        if (tagInput.trim()) addTags(tagInput);
                      }
                    }}
                    onBlur={() => tagInput.trim() && addTags(tagInput)}
                    placeholder="Type a tag ID, Enter"
                    aria-label="Bag tag ID"
                    className={`${inputClass} uppercase placeholder:normal-case`}
                  />
                  <button type="button" onClick={scanTag} disabled={!site} title="Scan the next bag tag" className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-[#1F5B3A]/30 bg-primary-soft px-3 text-sm font-medium text-[#1F5B3A] hover:bg-primary-soft/70 disabled:opacity-40">
                    <IconScan className="size-4" /> Scan
                  </button>
                </div>
              </div>
            </div>
            {tags.length > 0 && (
              <div className="-mt-2 flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <span key={t} className="inline-flex items-center gap-1 rounded-full bg-page py-1 pr-1 pl-2.5 font-mono text-[11px] text-ink/75">
                    {t}
                    <button type="button" onClick={() => setTags((x) => x.filter((y) => y !== t))} aria-label={`Remove ${t}`} className="grid size-4 place-items-center rounded-full hover:bg-gray-200"><IconX className="size-3" /></button>
                  </span>
                ))}
              </div>
            )}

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
