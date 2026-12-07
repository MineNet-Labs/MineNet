"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { IconArrowLeft } from "@tabler/icons-react";
import { PublicShell } from "@/components/landing/PublicShell";
import { Addr, ChainStatus, EmptyRow, ExplorerSearch, Fact, LotLink, Loading, Notice, SyncStatus, TH, Tx, W, card } from "@/components/explorer/common";
import { LOT_QUERY, fmtAmount, fmtBps, fmtDateTime, fmtGrams, fmtTime, fmtUsd6, humanize, shortHex, useSubgraph, type LotDetail } from "@/lib/subgraph";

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

function LotBody({ lot }: { lot: LotDetail }) {
  return (
    <>
      <div className={`${card} mt-6 p-6 lg:p-8`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-ink/55">Lot passport · token #{lot.tokenId}</p>
            <h1 className="mt-1 text-3xl font-bold">{lot.mineralName ?? "Mineral"} · {fmtGrams(lot.quantity)}</h1>
          </div>
          <span className="flex flex-wrap gap-2">
            <ChainStatus status={lot.status} />
            {lot.frozen && <ChainStatus status="SUSPENDED" />}
            {lot.escrowLocked && <ChainStatus status="PENDING" />}
          </span>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-4">
          <Fact label="Owner"><Addr a={lot.owner.id} /></Fact>
          <Fact label="Custodian"><Addr a={lot.custodian?.id} /></Fact>
          <Fact label="Miner"><Addr a={lot.miner?.id} /></Fact>
          <Fact label="Site">{lot.site ? `#${lot.site.id} · ${lot.site.district}, ${lot.site.province}` : "—"}</Fact>
          <Fact label="Registered quantity">{fmtGrams(lot.registeredQuantity)}</Fact>
          <Fact label="Grade">{lot.attestedGradeBps != null ? `${fmtBps(lot.attestedGradeBps)} attested` : lot.declaredGradeBps != null ? `${fmtBps(lot.declaredGradeBps)} declared` : "—"}</Fact>
          <Fact label="Site QC">{humanize(lot.siteQc)}</Fact>
          <Fact label="Customs">{humanize(lot.customsStatus)}{lot.customsHold && " · on hold"}</Fact>
          <Fact label="Regulator hold">{lot.regulatorHold ? "Yes" : "No"}</Fact>
          <Fact label="Open flags">{lot.openFlags}</Fact>
          <Fact label="Registered">{fmtTime(lot.registeredAt)}</Fact>
          <Fact label="Lot id (bytes32)"><span className="font-mono text-[13px]">{shortHex(lot.lotId)}</span></Fact>
          {lot.parent && <Fact label="Split from"><LotLink id={lot.parent.id} /></Fact>}
          {lot.children.length > 0 && <Fact label="Split into"><span className="flex flex-wrap gap-2">{lot.children.map((c) => <LotLink key={c.id} id={c.id} />)}</span></Fact>}
        </div>
      </div>

      <h2 className="mt-8 mb-3 pl-2 text-2xl font-bold">History</h2>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full text-[15px]">
          <TH cols={["#", "Event", "By", "Counterparty", "Evidence", "When", "Tx"]} />
          <tbody>
            {!lot.history.length && <EmptyRow cols={7}>No passport entries yet.</EmptyRow>}
            {lot.history.map((e) => (
              <tr key={e.id} className="border-b border-gray-100 last:border-0">
                <td className="px-5 py-3 text-ink/50">{e.index}</td>
                <td className="px-5 font-medium">{humanize(e.eventName)}</td>
                <td className="px-5"><Addr a={e.actor} /></td>
                <td className="px-5"><Addr a={e.counterparty} /></td>
                <td className="px-5 font-mono text-[13px] text-ink/60">{/^0x0+$/.test(e.dataHash) ? "—" : shortHex(e.dataHash)}</td>
                <td className="px-5 text-ink/70">{fmtDateTime(e.timestamp)}</td>
                <td className="px-5"><Tx hash={e.transactionHash} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <Section title="Certificates" cols={["Type", "Issuer", "Issued", "Expires", "Status"]} empty="No certificates." rows={lot.certificates.map((c) => [humanize(c.certTypeName), <Addr key="i" a={c.issuer.id} />, fmtTime(c.issuedAt), fmtTime(c.expiresAt), <ChainStatus key="s" status={c.revoked ? "REVOKED" : "ACTIVE"} />])} />
        <Section title="Flags" cols={["Flag", "Raised by", "Raised", "Resolved", "Status"]} empty="No flags raised." rows={lot.flags.map((f) => [`#${f.id}`, <Addr key="r" a={f.raisedBy} />, fmtTime(f.raisedAt), fmtTime(f.resolvedAt), <ChainStatus key="s" status={f.status} />])} />
        <Section title="Listings" cols={["Listing", "Price", "Listed", "Status"]} empty="Never listed." rows={lot.listings.map((l) => [`#${l.id}`, `${fmtAmount(l.price, l.priceCurrency)}${l.priceModel === "PER_KILOGRAM" ? " / kg" : ""}`, fmtTime(l.createdAt), <ChainStatus key="s" status={l.status} />])} />
        <Section title="Orders" cols={["Order", "Buyer", "Seller", "Value", "Status"]} empty="No orders." rows={lot.orders.map((o) => [`#${o.id}`, <Addr key="b" a={o.buyer.id} />, <Addr key="s" a={o.seller.id} />, fmtUsd6(o.usdValue), <ChainStatus key="st" status={o.status} />])} />
        <Section title="Shipments" cols={["Shipment", "Carrier", "Consignee", "ETA", "Status"]} empty="No shipments." rows={lot.shipments.map((s) => [`#${s.id}`, <Addr key="c" a={s.carrier.id} />, <Addr key="r" a={s.consignee.id} />, fmtTime(s.eta), <ChainStatus key="st" status={s.status} />])} />
        <Section
          title="Finance & insurance"
          cols={["Item", "Counterparty", "Amount", "Status"]}
          empty="No loans or cover."
          rows={[
            ...lot.loans.map((l) => [`Loan #${l.id}`, <Addr key="l" a={l.lender.id} />, `${fmtUsd6(l.outstanding)} outstanding`, <ChainStatus key="s" status={l.status} />]),
            ...lot.covers.map((c) => [`Cover #${c.id}`, <Addr key="i" a={c.insurer.id} />, c.coverUntil ? `until ${fmtTime(c.coverUntil)}` : "—", <ChainStatus key="s" status={c.status} />]),
          ]}
        />
      </div>
    </>
  );
}

function Section({ title, cols, rows, empty }: { title: string; cols: string[]; rows: React.ReactNode[][]; empty: string }) {
  return (
    <div>
      <h3 className="mb-3 pl-2 text-xl font-bold">{title}</h3>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full text-[15px]">
          <TH cols={cols} />
          <tbody>
            {!rows.length && <EmptyRow cols={cols.length}>{empty}</EmptyRow>}
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-gray-100 last:border-0">{r.map((c, j) => <td key={j} className="px-5 py-3">{c}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
