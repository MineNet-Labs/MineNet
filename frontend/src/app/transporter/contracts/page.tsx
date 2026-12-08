"use client";

import { Card, Empty, PageHeader, StatusBadge } from "@/components/ui";
import { OrgGate } from "@/components/chain/HrShell";
import { ServiceAgreements } from "@/components/chain/ServiceAgreements";
import { useChain } from "@/components/chain/useChain";
import { CRUMB } from "@/components/transporter/common";
import { C } from "@/lib/chain/contracts";
import { fmtGrams, fmtUsd6, humanize, shortHex, useSubgraph } from "@/lib/subgraph";
import { zeroHash, type Address } from "viem";

type Named = { id: string; version: number; status: string; mineralName: string; quantityPerDelivery: string; totalDeliveries: number; transporterAccepted: boolean; proposerOrg: { id: string }; counterpartyOrg: { id: string }; deliveries: { index: string; status: string; feePaid: boolean | null; transportFee: string | null }[] };

/** Haulage contracts on-chain: service agreements, and supply agreements that name this company's wallet as carrier. */
export default function TransporterContractsPage() {
  return (
    <>
      <PageHeader crumb={CRUMB} title="Haulage contracts" subtitle="Haulage service agreements you bill per kilogram carried, and supply agreements between mines and buyers that name you as their carrier. Every signature comes from your wallet." />
      <OrgGate what="manage haulage contracts">{(me) => <><Named me={me.address} /><ServiceAgreements org={me.orgId} me={me.address} kinds={["HAULAGE"]} defaultKind="HAULAGE" /></>}</OrgGate>
    </>
  );
}

function Named({ me }: { me: Address }) {
  const { send, busy } = useChain();
  const { data, refetch } = useSubgraph<{ supplyAgreements: Named[] }>(
    ["named-carrier", me],
    `query($me: Bytes!) { supplyAgreements(first: 100, where: { transporter: $me }, orderBy: createdAt, orderDirection: desc) {
      id version status mineralName quantityPerDelivery totalDeliveries transporterAccepted proposerOrg { id } counterpartyOrg { id }
      deliveries(first: 400, orderBy: index) { index status feePaid transportFee }
    } }`,
    { me: me.toLowerCase() },
    { refetchMs: 30_000 },
  );
  const rows = data?.supplyAgreements ?? [];
  return (
    <Card className="p-5">
      <p className="mb-3 font-semibold">Supply agreements naming you as carrier</p>
      {!data ? <p className="text-sm text-ink/60">Reading…</p> : rows.length === 0 ? <Empty>No supply agreement names your wallet as carrier.</Empty> : (
        <ul className="grid gap-3 text-sm">
          {rows.map((a) => {
            const fees = a.deliveries.reduce((n, d) => n + BigInt(d.feePaid ? d.transportFee ?? 0 : 0), BigInt(0));
            return (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 p-4">
                <span>
                  <b className="font-semibold">Agreement #{a.id}</b> <StatusBadge tone={a.status === "ACTIVE" ? "success" : a.status === "PROPOSED" ? "pending" : "neutral"}>{humanize(a.status)}</StatusBadge>
                  <span className="block text-ink/70">{a.totalDeliveries} × {fmtGrams(a.quantityPerDelivery)} {humanize(a.mineralName)} between {shortHex(a.proposerOrg.id)} and {shortHex(a.counterpartyOrg.id)} · fees paid {fmtUsd6(fees.toString())}</span>
                </span>
                {a.status === "PROPOSED" && !a.transporterAccepted && (
                  <span className="flex gap-2">
                    <button disabled={!!busy} onClick={() => void send("Accept as carrier", { ...C.b2b, functionName: "acceptAsTransporter", args: [BigInt(a.id), a.version] }).then(() => refetch()).catch(() => {})} className="rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40">Accept v{a.version}</button>
                    <button disabled={!!busy} onClick={() => void send("Decline as carrier", { ...C.b2b, functionName: "declineAsTransporter", args: [BigInt(a.id), zeroHash] }).then(() => refetch()).catch(() => {})} className="rounded-full border border-gray-200 px-3 py-1.5 text-xs disabled:opacity-40">Decline</button>
                  </span>
                )}
                {a.transporterAccepted && <StatusBadge tone="success">You accepted</StatusBadge>}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
