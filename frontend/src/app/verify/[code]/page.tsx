"use client";

import { BrandLogo } from "@/components/brand/BrandLogo";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { IconAlertOctagon, IconLoader2, IconShieldCheck } from "@tabler/icons-react";
import { SignatureBlock } from "@/components/signature/Signature";
import { useStore } from "@/lib/store";
import { sha256Hex } from "@/lib/signature";

const noop = () => () => {};

/**
 * Public verification of a signed MineNet document (the QR on every stamped PDF):
 * anyone (a buyer, a bank, an RRA customs officer) can check that the signature,
 * the stamp and the document hash are authentic and unaltered.
 */
export default function VerifySignaturePage() {
  const code = decodeURIComponent(useParams<{ code: string }>().code).toUpperCase();
  // The record store lives in the browser until the backend exists: render after mount.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const rec = useStore((s) => s.signatureRecords.find((r) => r.code === code));
  const [recomputed, setRecomputed] = useState<string | null>(null);

  useEffect(() => {
    if (!rec) return;
    let live = true;
    void sha256Hex(rec.docText).then((h) => live && setRecomputed(h));
    return () => {
      live = false;
    };
  }, [rec]);

  const intact = rec && recomputed ? recomputed === rec.docHash : null;

  return (
    <main className="min-h-screen bg-page px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-5">
        <Link href="/" aria-label="MineNet home" className="inline-block">
          <BrandLogo height={38} />
        </Link>
        <h1 className="font-sans text-2xl font-semibold">Signature verification</h1>

        {!mounted ? (
          <div className="h-40 animate-pulse rounded-[22px] bg-white" />
        ) : !rec ? (
          <div className="flex items-start gap-3 rounded-[22px] bg-danger-soft p-5 text-danger">
            <IconAlertOctagon className="mt-0.5 size-6 shrink-0" />
            <div>
              <p className="font-semibold">No signed document matches {code}</p>
              <p className="text-sm">The code may be mistyped, or the document was not signed on MineNet. Treat it as unverified.</p>
            </div>
          </div>
        ) : (
          <>
            <div className={`flex items-start gap-3 rounded-[22px] p-5 ${intact === false ? "bg-danger-soft text-danger" : "bg-success-soft text-[#1F6B3A]"}`}>
              {intact === null ? <IconLoader2 className="mt-0.5 size-6 shrink-0 animate-spin" /> : intact ? <IconShieldCheck className="mt-0.5 size-6 shrink-0" /> : <IconAlertOctagon className="mt-0.5 size-6 shrink-0" />}
              <div>
                <p className="font-semibold">{intact === null ? "Checking the document hash…" : intact ? "Authentic and unaltered" : "The document was altered after signing"}</p>
                <p className="text-sm">
                  {rec.docType} {rec.docId} · signed by {rec.signer} ({rec.title}, {rec.org}) on {new Date(rec.at).toLocaleString("en-GB")}
                  {rec.stamped ? " with the company stamp" : ""}.
                </p>
              </div>
            </div>

            <SignatureBlock rec={rec} />

            <dl className="divide-y divide-gray-100 rounded-[22px] bg-white text-sm">
              {[
                ["Document", `${rec.docTitle} (${rec.docType})`],
                ["SHA-256 at signing", rec.docHash],
                ["SHA-256 now", recomputed ?? "…"],
                ["Signer ID reference", rec.idRef],
                ["Device", rec.device],
                ["Method", rec.method === "PIN" ? "PIN sign-off (operational approval)" : `${rec.method}${rec.stamped ? " + company stamp" : ""}, OTP verified`],
                ["Anchor transaction", rec.queued ? "Signed offline; anchors when the signer's device reconnects" : rec.txHash],
              ].map(([k, v]) => (
                <div key={k} className="grid gap-1 px-5 py-3 sm:grid-cols-[180px_1fr] sm:gap-4">
                  <dt className="text-ink/55">{k}</dt>
                  <dd className="font-mono text-xs break-all">{v}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
        <p className="text-xs text-ink/50">MineNet electronic signatures: visual signature, OTP identity check and a SHA-256 document hash anchored on Base. Confirm the legal basis for your use with counsel.</p>
      </div>
    </main>
  );
}
