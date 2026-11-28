"use client";

import { useState, useSyncExternalStore } from "react";
import { IconBell, IconDeviceFloppy, IconUser } from "@tabler/icons-react";
import { Card, CardTitle, Field, PageHeader, PrimaryButton, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";

type Prefs = Record<string, string | boolean>;
const cache = new Map<string, Prefs>();
const noop = () => () => {};

/**
 * Profile and alert settings shared by the partner portals. Saved in this
 * browser until the backend has user profiles.
 */
export function SettingsView({
  storageKey,
  defaults,
  subtitle,
  select,
  toggles,
}: {
  storageKey: string;
  defaults: Prefs;
  subtitle: string;
  select?: { key: string; label: string; options: string[] };
  toggles: [string, string][];
}) {
  const read = () => {
    if (!cache.has(storageKey)) {
      try {
        cache.set(storageKey, { ...defaults, ...JSON.parse(localStorage.getItem(storageKey) ?? "{}") });
      } catch {
        cache.set(storageKey, defaults);
      }
    }
    return cache.get(storageKey)!;
  };
  const saved = useSyncExternalStore(noop, read, () => defaults);
  const [draft, setDraft] = useState<Prefs | null>(null);
  const p = draft ?? saved;
  const set = (k: string, v: string | boolean) => setDraft({ ...p, [k]: v });

  return (
    <>
      <PageHeader title="Settings" subtitle={subtitle} />
      <form
        className="grid items-start gap-5 xl:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          localStorage.setItem(storageKey, JSON.stringify(p));
          cache.set(storageKey, p);
          toast("Settings saved");
        }}
      >
        <Card className="space-y-4 p-5">
          <CardTitle icon={IconUser}>Profile</CardTitle>
          <Field label="Full name"><input value={String(p.name)} onChange={(e) => set("name", e.target.value)} required className={inputClass} /></Field>
          <Field label="Email"><input type="email" value={String(p.email)} onChange={(e) => set("email", e.target.value)} required className={inputClass} /></Field>
          <Field label="Phone"><input value={String(p.phone)} onChange={(e) => set("phone", e.target.value)} className={inputClass} /></Field>
          {select && (
            <Field label={select.label}>
              <Select value={String(p[select.key])} onChange={(e) => set(select.key, e.target.value)}>
                {select.options.map((o) => <option key={o}>{o}</option>)}
              </Select>
            </Field>
          )}
        </Card>
        <Card className="space-y-4 p-5">
          <CardTitle icon={IconBell}>Alerts</CardTitle>
          {toggles.map(([k, label]) => (
            <label key={k} className="flex items-center justify-between rounded-xl bg-page px-4 py-3 text-[15px]">
              {label}
              <input type="checkbox" checked={Boolean(p[k])} onChange={(e) => set(k, e.target.checked)} className="size-5 accent-[#1F5B3A]" />
            </label>
          ))}
          <PrimaryButton icon={IconDeviceFloppy} type="submit">Save settings</PrimaryButton>
        </Card>
      </form>
    </>
  );
}
