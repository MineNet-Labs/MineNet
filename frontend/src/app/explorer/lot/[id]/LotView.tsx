"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { IconArrowLeft } from "@tabler/icons-react";
import { PublicShell } from "@/components/landing/PublicShell";
import { ExplorerSearch, Loading, Notice, SyncStatus, W } from "@/components/explorer/common";
import { LotPassportBody as LotBody } from "@/components/explorer/LotPassportBody";
import { LOT_QUERY, useSubgraph, type LotDetail } from "@/lib/subgraph";

/** Public lot passport: state, full on-chain history and everything attached to the lot. */
export function LotView() {
  const id = decodeURIComponent(useParams<{ id: string }>().id).replace(/^#/, "");
  const valid = /^\d+$/.test(id);
  const { data, isLoading, error } = useSubgraph<{ lot: LotDetail | null }>(["lot", id], LOT_QUERY, { id }, { enabled: valid });
  const lot = data?.lot;

  return (
    <PublicShell>
      <section className={`${W} pt-10 pb-14`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/explorer" className="inline-flex items-center gap-2 text-sm text-ink/70 hover:text-ink"><IconArrowLeft className="size-4" /> Explorer</Link>
          <ExplorerSearch className="w-full max-w-md" />
        </div>
        <div className="mt-3"><SyncStatus error={error} /></div>

        {!valid ? (
          <div className="mt-6"><Notice>“{id}” is not a lot number.</Notice></div>
        ) : isLoading ? (
          <Loading />
        ) : !lot ? (
          !error && <div className="mt-6"><Notice>Lot #{id} is not on-chain (yet). New lots appear here a few seconds after their transaction is mined.</Notice></div>
        ) : (
          <LotBody lot={lot} />
        )}
      </section>
    </PublicShell>
  );
}

