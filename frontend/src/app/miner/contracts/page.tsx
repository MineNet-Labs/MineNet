"use client";

import Link from "next/link";
import { useState } from "react";
import { IconFileCertificate, IconLock, IconPackageExport, IconPencil, IconPlus, IconShieldCheck, IconSignature, IconTrash, IconTruckDelivery, IconUsers } from "@tabler/icons-react";
import { PageHeader, StatusBadge, toast, type BadgeTone } from "@/components/ui";
import { confirmAction } from "@/components/ui/Confirm";
import { agreementText, termsSummary } from "@/lib/agreements";
import { deleteOfftakeDraft } from "@/lib/proposals";
import { SigningModal, useMinerSigning } from "@/components/signature/Signature";
import { Tabs } from "@/components/ui/Tabs";
import { KpiRow, KpiTile, Panel, PanelEmpty } from "@/components/ui/RoleCards";
import { fmtKg, fmtNum } from "@/lib/data";
import { update, useStore } from "@/lib/store";
import type { KycStatus, Offtake, OfftakeStatus } from "@/lib/hqData";

/** Record one party's signature; the agreement goes Active only when HQ and the buyer have both signed. */
function signOfftake(id: string, party: "hq" | "buyer") {
  update((x) => ({
    offtakes: x.offtakes.map((o) => {
      if (o.id !== id) return o;
      const signed = { ...o.signed, [party]: true };
      return { ...o, signed, status: signed.hq && signed.buyer ? "Active" : "Awaiting counterparty signature" };
    }),
  }));
}

const offtakeTone: Record<OfftakeStatus, BadgeTone> = { Active: "success", "Awaiting counterparty signature": "pending", Draft: "neutral", Expired: "neutral" };
const kycTone: Record<KycStatus, BadgeTone> = { Verified: "success", "Documents pending": "pending", Expired: "danger" };

/**
 * HQ's commercial desk: off-take agreements (only HQ negotiates and signs
 * them), buyer KYC and licences, export declarations, and the release orders
 * HQ has issued for direct-from-site dispatch.
 */
export default function ContractsBuyersPage() {
  const s = useStore((x) => x);
  const [tab, setTab] = useState("offtakes");
  const [signing, setSigning] = useState<Offtake | null>(null);
  const authority = useMinerSigning();
  const active = s.offtakes.filter((o) => o.status === "Active");
  const awaiting = s.offtakes.filter((o) => o.status === "Awaiting counterparty signature" || o.status === "Draft");
  const kycIssues = s.buyerKyc.filter((b) => b.kyc !== "Verified");
  const lotIds = new Set(s.lots.map((l) => l.id));
  const exports = s.declarations.filter((d) => lotIds.has(d.lotId));
  // Release orders: HQ released the movement (the handover exists); the site has not dispatched it yet.
  const releases = s.transfers.filter((t) => t.status === "Awaiting handover");

  return (
    <>
      <PageHeader
        title="Contracts & Buyers"
        subtitle="Agreements with buyers, refineries, transporters, warehouses, insurers and financiers; buyer KYC, export declarations and release orders. Only HQ negotiates, signs and releases."
        actions={
          <Link href="/miner/contracts/new" className="inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-white hover:bg-primary">
            <IconPlus className="size-[18px]" /> Propose contract
          </Link>
        }
      />

      <KpiRow>
        <KpiTile icon={IconFileCertificate} label="Active agreements" value={active.length} hint={`${fmtKg(active.filter((o) => (o.counterpartyRole ?? "Buyer") === "Buyer").reduce((n, o) => n + o.volumeKg, 0))} sold forward a month`} />
        <KpiTile icon={IconLock} label="Awaiting signature" value={awaiting.length} hint="Release orders stay locked" alert={awaiting.length > 0} />
        <KpiTile icon={IconUsers} label="Buyer KYC issues" value={kycIssues.length} hint={kycIssues.length ? "Expired or documents pending" : "All buyers verified"} alert={kycIssues.length > 0} />
        <KpiTile icon={IconTruckDelivery} label="Release orders open" value={releases.length} hint="Waiting for site dispatch" />
      </KpiRow>

      <div className="overflow-x-auto">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { key: "offtakes", label: "Agreements", count: s.offtakes.length },
            { key: "buyers", label: "Buyers & KYC", count: s.buyerKyc.length },
            { key: "exports", label: "Export declarations", count: exports.length },
            { key: "releases", label: "Release orders", count: releases.length },
          ]}
        />
      </div>

      {tab === "offtakes" && (
        <Panel icon={IconFileCertificate} title="Agreements" count={awaiting.length}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] text-left text-sm">
              <thead className="bg-head">
                <tr>{["Agreement", "Counterparty", "Key terms", "Term", "Documents", "Signatures", "Status", ""].map((h) => <th key={h} className="px-4 py-3 text-[13px] font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>
                {s.offtakes.map((o) => {
                  const both = o.signed.hq && o.signed.buyer;
                  return (
                    <tr key={o.id} className="border-t border-gray-100 align-top">
                      <td className="px-4 py-3.5 font-medium">{o.id}<span className="block text-xs font-normal text-ink/55">{o.kind ?? "Off-take agreement"}</span></td>
                      <td className="px-4 py-3.5">{o.buyer}<span className="block text-xs text-ink/55">{o.counterpartyRole ?? "Buyer"}{o.sentOn ? ` · sent ${o.sentOn}` : ""}</span></td>
                      <td className="max-w-[260px] px-4 py-3.5">
                        {termsSummary(o) || <span className="text-ink/40">Not set</span>}
                        {(!o.counterpartyRole || o.counterpartyRole === "Buyer") && o.incoterm && <span className="block text-xs text-ink/55">{o.incoterm} · {o.payment}</span>}
                        {o.notes && <span className="mt-1 block text-xs text-ink/55">{o.notes}</span>}
                      </td>
                      <td className="px-4 py-3.5">{o.from || "—"} – {o.to || "—"}</td>
                      <td className="px-4 py-3.5 text-xs">
                        {o.docs?.length ? o.docs.map((d) => <span key={d.sha256} className="block max-w-[160px] truncate" title={`sha256 ${d.sha256}`}>{d.name}</span>) : <span className="text-ink/40">None</span>}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <span className={`block ${o.signed.hq ? "text-[#1F6B3A]" : "text-ink/50"}`}>{o.signed.hq ? "✓" : "○"} HQ (Managing Director)</span>
                        <span className={`block ${o.signed.buyer ? "text-[#1F6B3A]" : "text-ink/50"}`}>{o.signed.buyer ? "✓" : "○"} {o.buyer}</span>
                        {!both && o.status !== "Expired" && <span className="mt-1 block text-accent-deep">{(o.counterpartyRole ?? "Buyer") === "Buyer" ? "Release orders and escrow unlock once both sign" : "In force once both sign"}</span>}
                        {s.signatureRecords
                          .filter((r) => r.docId === o.id)
                          .map((r) => (
                            <Link key={r.code} href={`/verify/${r.code}`} className="mt-1 block font-mono text-[11px] text-[#1F5B3A] hover:underline">
                              Verify {r.code}
                            </Link>
                          ))}
                      </td>
                      <td className="px-4 py-3.5"><StatusBadge tone={offtakeTone[o.status]}>{o.status}</StatusBadge></td>
                      <td className="px-4 py-3.5 text-right">
                        {o.status === "Draft" && (
                          <span className="inline-flex gap-2">
                            <Link href={`/miner/contracts/new?draft=${o.id}`} className="inline-flex items-center gap-1.5 rounded-full border border-[#1F5B3A]/40 px-4 py-2 text-sm font-medium whitespace-nowrap text-[#1F5B3A] hover:bg-primary-soft">
                              <IconPencil className="size-4" /> Edit & sign
                            </Link>
                            <button
                              onClick={async () => {
                                if (await confirmAction({ title: `Delete draft ${o.id}?`, message: `The draft off-take with ${o.buyer} is removed. Nothing was sent to the buyer.`, confirmLabel: "Delete draft", tone: "danger" })) {
                                  deleteOfftakeDraft(o.id);
                                  toast(`Draft ${o.id} deleted`);
                                }
                              }}
                              aria-label={`Delete draft ${o.id}`}
                              className="grid size-9 place-items-center rounded-full border border-gray-200 text-ink/60 hover:border-danger/40 hover:text-danger"
                            >
                              <IconTrash className="size-4" />
                            </button>
                          </span>
                        )}
                        {o.status === "Awaiting counterparty signature" && !o.signed.hq && (
                          authority.canSign ? (
                            <button onClick={() => setSigning(o)} className="inline-flex items-center gap-1.5 rounded-full bg-[#1F5B3A] px-4 py-2 text-sm font-medium whitespace-nowrap text-white hover:bg-primary">
                              <IconSignature className="size-4" /> Sign
                            </button>
                          ) : (
                            <span className="text-xs text-ink/55">Managing Director signs</span>
                          )
                        )}
                        {o.status !== "Expired" && o.signed.hq && !o.signed.buyer && (
                          <button onClick={() => (signOfftake(o.id, "buyer"), toast(`${o.buyer}'s signature recorded; ${o.id} is in force`))} className="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium whitespace-nowrap hover:bg-page">
                            Record counterparty signature
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}


      {signing && (
        <SigningModal
          docType={signing.kind ?? "Off-take agreement"}
          docId={signing.id}
          docTitle={`${signing.id} · ${signing.buyer}`}
          docText={agreementText(signing, authority.org.name)}
          signer={authority.signer}
          org={authority.org}
          canStamp={authority.canStamp}
          onClose={() => setSigning(null)}
          onSigned={() => {
            signOfftake(signing.id, "hq");
            toast(signing.signed.buyer ? `${signing.id} is active` : `Signed and sealed. Waiting for ${signing.buyer}`);
          }}
        />
      )}

      {tab === "buyers" && (
        <Panel icon={IconUsers} title="Buyers & KYC" count={kycIssues.length} urgent={kycIssues.some((b) => b.kyc === "Expired")}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-head">
                <tr>{["Buyer", "Type", "Country", "Licence / registration", "RMAP status", "KYC", "Last checked"].map((h) => <th key={h} className="px-4 py-3 text-[13px] font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>
                {s.buyerKyc.map((b) => (
                  <tr key={b.name} className="border-t border-gray-100">
                    <td className="px-4 py-3.5 font-medium">{b.name}</td>
                    <td className="px-4 py-3.5">{b.kind}</td>
                    <td className="px-4 py-3.5">{b.country}</td>
                    <td className="px-4 py-3.5">{b.licence}</td>
                    <td className="px-4 py-3.5">{b.rmap === "Conformant" ? <StatusBadge tone="success" icon={IconShieldCheck}>Conformant</StatusBadge> : <StatusBadge tone="neutral">{b.rmap}</StatusBadge>}</td>
                    <td className="px-4 py-3.5"><StatusBadge tone={kycTone[b.kyc]}>{b.kyc}</StatusBadge></td>
                    <td className="px-4 py-3.5">{b.checked}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-gray-100 px-5 py-3 text-xs text-ink/55">Sell only to buyers with verified KYC. Smelters and refiners should be RMAP conformant (Responsible Minerals Initiative) for 3TG due diligence.</p>
        </Panel>
      )}

      {tab === "exports" && (
        <Panel icon={IconPackageExport} title="Export declarations" count={exports.filter((d) => d.status !== "Exported").length}>
          {exports.length === 0 ? (
            <PanelEmpty>No export declarations for your lots.</PanelEmpty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="bg-head">
                  <tr>{["Declaration", "Lot", "Buyer · destination", "Quantity", "Value", "Royalty", "Status"].map((h) => <th key={h} className="px-4 py-3 text-[13px] font-medium">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {exports.map((d) => (
                    <tr key={d.id} className="border-t border-gray-100">
                      <td className="px-4 py-3.5 font-medium">{d.id}<span className="block text-xs font-normal text-ink/55">Submitted {d.submitted}</span></td>
                      <td className="px-4 py-3.5"><Link href={`/miner/mineral-lots/${d.lotId}`} className="hover:underline">{d.lotId}</Link><span className="block text-xs text-ink/55">{d.mineral}</span></td>
                      <td className="px-4 py-3.5">{d.buyer}<span className="block text-xs text-ink/55">{d.destination}</span></td>
                      <td className="px-4 py-3.5 tabular-nums">{fmtKg(d.qtyKg)}</td>
                      <td className="px-4 py-3.5 tabular-nums">USD {fmtNum(d.valueUsd)}</td>
                      <td className="px-4 py-3.5">{d.royaltyPaid ? <StatusBadge tone="success">Paid</StatusBadge> : <StatusBadge tone="danger">Unpaid</StatusBadge>}</td>
                      <td className="px-4 py-3.5"><StatusBadge tone={d.status === "Exported" || d.status === "Cleared" ? "success" : d.status === "Requires Action" ? "danger" : "pending"}>{d.status}</StatusBadge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}

      {tab === "releases" && (
        <Panel icon={IconTruckDelivery} title="Release orders" count={releases.length}>
          {releases.length === 0 ? (
            <PanelEmpty>No open release orders. A release order is created when HQ approves a mineral handover for dispatch.</PanelEmpty>
          ) : (
            <ul className="divide-y divide-gray-100">
              {releases.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                  <span className="min-w-0">
                    <b className="font-medium">{t.id}</b> · <Link href={`/miner/mineral-lots/${t.lotId}`} className="hover:underline">{t.lotId}</Link>
                    <span className="block text-ink/60">{t.from} → {t.to} · seal {t.seal}{t.vehicle ? ` · ${t.vehicle}` : ""}</span>
                  </span>
                  <StatusBadge tone={t.senderConfirmed ? "success" : "pending"}>{t.senderConfirmed ? "Site released · awaiting pickup" : "Waiting for site dispatch"}</StatusBadge>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
    </>
  );
}
