"use client";

import { useParams, useSearchParams } from "next/navigation";
import { PublicShell } from "@/components/landing/PublicShell";
import { Notice, W, card } from "@/components/explorer/common";
import { EvidenceFiles } from "@/components/chain/ChainUI";
import { WalletButton } from "@/components/wallet/ConnectWallet";

const isAnchor = (v: string) => /^0x[0-9a-f]{64}$/.test(v);

export function FilesView() {
  const anchor = decodeURIComponent(useParams<{ anchor: string }>().anchor).toLowerCase();
  const file = useSearchParams().get("file");
  const open = file !== null && /^\d+$/.test(file) ? Number(file) : undefined;
  return (
    <PublicShell>
      <section className={`${W} pt-10 pb-14`}>
        <div className={`${card} p-6 lg:p-10`}>
          <p className="text-sm text-ink/55">Documents on IPFS</p>
          <h1 className="mt-1 text-3xl font-bold">Files behind this record</h1>
          <p className="mt-2 font-mono text-xs break-all text-ink/55">{anchor}</p>
          {!isAnchor(anchor) ? (
            <div className="mt-6"><Notice>This is not a document reference (expected a 32-byte hash).</Notice></div>
          ) : (
            <>
              <p className="mt-4 max-w-2xl text-sm text-ink/70">Each file is fetched from IPFS and checked against the hash stored on-chain. Private files are decrypted only for wallets allowed to read them: connect your wallet and sign in when asked (a free signature).</p>
              <div className="mt-4"><WalletButton /></div>
              <div className="mt-6"><EvidenceFiles anchor={anchor} initialOpen={open} /></div>
            </>
          )}
        </div>
      </section>
    </PublicShell>
  );
}
