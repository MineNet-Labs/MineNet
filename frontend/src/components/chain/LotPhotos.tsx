"use client";

import { useEffect, useMemo, useState } from "react";
import { IconCamera, IconLoader2, IconLock, IconPhoto, IconX } from "@tabler/icons-react";
import { useQueries } from "@tanstack/react-query";
import { useAccount } from "wagmi";
import { Modal, toast } from "@/components/ui";
import { API_URL, ApiError, evidenceFile, resolveEvidence } from "@/lib/api";
import { shrinkPhoto } from "@/lib/image";
import { MAX_UPLOAD_BYTES, type PickedFile } from "./ChainUI";
import { explain, useApiSession } from "./useChain";

/** The document type lot photos carry in their bundle; the gallery finds them by it. */
export const LOT_PHOTO = "LotPhoto";
const MAX_PHOTOS = 8;

/* ------------------------------------------------------------- picking */

/** Lot photos: camera or gallery, shrunk and stripped of metadata before upload, shown as thumbnails. */
export function PhotoPicker({ value, onChange, label = "Lot photos", required, hint }: { value: PickedFile[]; onChange: (f: PickedFile[]) => void; label?: string; required?: boolean; hint?: string }) {
  const [busy, setBusy] = useState(false);
  const thumbs = useMemo(() => value.map((p) => URL.createObjectURL(p.file)), [value]);
  useEffect(() => () => thumbs.forEach((u) => URL.revokeObjectURL(u)), [thumbs]);

  const add = async (list: FileList | null) => {
    const picked = Array.from(list ?? []).filter((f) => f.type.startsWith("image/"));
    if (!picked.length) return;
    setBusy(true);
    try {
      const room = MAX_PHOTOS - value.length;
      if (picked.length > room) toast(`Up to ${MAX_PHOTOS} photos per lot; the extra ones were left out.`, "info");
      const shrunk = await Promise.all(picked.slice(0, Math.max(0, room)).map(shrinkPhoto));
      const tooBig = shrunk.filter((f) => f.size > MAX_UPLOAD_BYTES);
      if (tooBig.length) toast(`${tooBig.map((f) => f.name).join(", ")}: still over ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.`, "error");
      onChange([...value, ...shrunk.filter((f) => f.size <= MAX_UPLOAD_BYTES).map((file) => ({ file, docType: LOT_PHOTO }))]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-1.5 text-sm">
      <span className="font-medium text-ink/80">{label}{required && " *"}</span>
      <div className="flex flex-wrap gap-2">
        {value.map((p, i) => (
          <div key={i} className="relative size-24 overflow-hidden rounded-xl border border-gray-200 bg-page">
            {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
            {thumbs[i] && <img src={thumbs[i]} alt={p.file.name} className="size-full object-cover" />}
            <button type="button" aria-label={`Remove ${p.file.name}`} onClick={() => onChange(value.filter((_, j) => j !== i))} className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80">
              <IconX className="size-3.5" />
            </button>
          </div>
        ))}
        {value.length < MAX_PHOTOS && (
          <>
            <label className="grid size-24 cursor-pointer place-items-center rounded-xl border border-dashed border-gray-300 text-center text-xs text-ink/70 hover:bg-page">
              <span className="grid justify-items-center gap-1">{busy ? <IconLoader2 className="size-5 animate-spin" /> : <IconCamera className="size-5" />}Take photo</span>
              <input type="file" accept="image/*" capture="environment" className="hidden" disabled={busy} onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />
            </label>
            <label className="grid size-24 cursor-pointer place-items-center rounded-xl border border-dashed border-gray-300 text-center text-xs text-ink/70 hover:bg-page">
              <span className="grid justify-items-center gap-1"><IconPhoto className="size-5" />From gallery</span>
              <input type="file" accept="image/*" multiple className="hidden" disabled={busy} onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />
            </label>
          </>
        )}
      </div>
      <span className="text-xs text-ink/50">{hint ?? `Up to ${MAX_PHOTOS} photos. Large photos are resized and their location data removed before upload; they're encrypted on IPFS with the lot's documents.`}</span>
    </div>
  );
}

/* ------------------------------------------------------------- showing */

type Ref = { anchor: string; index: number };

/**
 * Photos attached to a lot, found in the bundles its passport entries point to. Visible to
 * whoever may read the lot's registration documents: the lot's parties, licensed buyers once
 * it is on-chain, and regulators. Others see that photos exist and why they can't open them.
 */
export function LotPhotos({ hashes }: { hashes: string[] }) {
  const anchors = [...new Set(hashes.filter((h) => h && !/^0x0+$/.test(h)))];
  const manifests = useQueries({
    queries: anchors.map((a) => ({ queryKey: ["evidence", a], queryFn: () => resolveEvidence(a), enabled: Boolean(API_URL), staleTime: 60_000, retry: 0 })),
  });
  const refs: Ref[] = manifests.flatMap((m, i) => {
    const files = m.data?.manifest?.files ?? [];
    return files.flatMap((f, index) => (f.docType === LOT_PHOTO ? [{ anchor: anchors[i], index }] : []));
  });
  if (!refs.length) return null;
  return (
    <section className="mt-8">
      <h2 className="mb-3 pl-2 text-2xl font-bold">Photos</h2>
      <PhotoGrid refs={refs} />
    </section>
  );
}

function PhotoGrid({ refs }: { refs: Ref[] }) {
  const { address } = useAccount();
  const { token, ensure } = useApiSession();
  const [open, setOpen] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);
  const shots = useQueries({
    queries: refs.map((r) => ({
      queryKey: ["lot-photo", r.anchor, r.index, token],
      queryFn: async () => URL.createObjectURL(await evidenceFile(token, r.anchor, r.index)),
      enabled: Boolean(token),
      staleTime: Infinity,
      retry: 0,
    })),
  });
  const denied = shots.some((s) => s.error instanceof ApiError && s.error.status === 403);

  if (!token)
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 bg-white p-5 text-sm text-ink/70">
        <IconLock className="size-5" />
        <span>{refs.length} photo{refs.length > 1 ? "s" : ""} of this lot, encrypted. The lot&apos;s parties, licensed buyers and regulators can view them.</span>
        {address ? (
          <button type="button" disabled={signing} onClick={async () => { setSigning(true); try { await ensure(); } catch (e) { toast(explain(e), "error"); } finally { setSigning(false); } }} className="rounded-full bg-[#1F5B3A] px-4 py-2 text-sm font-semibold text-white hover:bg-primary disabled:opacity-60">
            {signing ? "Waiting for your wallet…" : "Sign in to view"}
          </button>
        ) : (
          <span className="text-ink/50">Connect your wallet to view them.</span>
        )}
      </div>
    );

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {shots.map((s, i) => (
          <button key={`${refs[i].anchor}-${refs[i].index}`} type="button" disabled={!s.data} onClick={() => s.data && setOpen(s.data)} className="aspect-square overflow-hidden rounded-2xl border border-gray-200 bg-page">
            {s.data ? (
              // eslint-disable-next-line @next/next/no-img-element -- decrypted blob
              <img src={s.data} alt={`Lot photo ${i + 1}`} className="size-full object-cover transition-transform hover:scale-105" />
            ) : s.isLoading ? (
              <span className="grid size-full place-items-center"><IconLoader2 className="size-5 animate-spin text-ink/40" /></span>
            ) : (
              <span className="grid size-full place-items-center p-3 text-xs text-ink/50"><IconLock className="size-5" /></span>
            )}
          </button>
        ))}
      </div>
      {denied && <p className="mt-2 text-xs text-ink/55">Some photos are only open to the lot&apos;s parties, licensed buyers and regulators.</p>}
      {open && (
        <Modal title="Lot photo" subtitle="Fetched from IPFS, checked against its hash and decrypted for you." onClose={() => setOpen(null)} width={1000}>
          {/* eslint-disable-next-line @next/next/no-img-element -- decrypted blob */}
          <img src={open} alt="Lot photo" className="max-h-[75vh] w-full object-contain" />
        </Modal>
      )}
    </>
  );
}
