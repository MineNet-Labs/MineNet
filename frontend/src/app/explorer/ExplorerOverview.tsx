"use client";

import Link from "next/link";
import { IconBox, IconBuildingCommunity, IconFlag, IconLock, IconScale, IconUsers } from "@tabler/icons-react";
import { PublicShell } from "@/components/landing/PublicShell";
import { Addr, ChainStatus, EmptyRow, ExplorerSearch, LotLink, LotTable, Loading, SyncStatus, TH, Tx, W, card } from "@/components/explorer/common";
import { OVERVIEW_QUERY, fmtBps, fmtDateTime, fmtGrams, fmtPrice, fmtTime, humanize, useSubgraph, type Overview } from "@/lib/subgraph";

export function ExplorerOverview() {
  const { data, isLoading, error } = useSubgraph<Overview>(["overview"], OVERVIEW_QUERY);
  const p = data?.protocol;
  const stats: [typeof IconBox, string, string | number][] = [
    [IconBox, "Lots registered", p?.lots ?? 0],
    [IconScale, "Registered weight", fmtGrams(p?.gramsRegistered)],
    [IconUsers, "Accounts", p?.accounts ?? 0],
    [IconBuildingCommunity, "Organisations", p?.organizations ?? 0],
    [IconFlag, "Open flags", p?.openFlags ?? 0],
    [IconLock, "Frozen lots", p?.frozenLots ?? 0],
  ];

  return (
    <PublicShell>
      <section className={`${W} pt-10`}>
        <div className="rounded-[32px] bg-[#1F5B3A] px-8 py-10 text-white lg:px-12">
          <p className="text-sm font-medium tracking-wide text-white/70 uppercase">On-chain explorer</p>
          <h1 className="mt-2 text-[38px] leading-tight font-bold text-white lg:text-[46px]">Every lot, every handover, on Base.</h1>
          <p className="mt-3 max-w-2xl text-white/80">Read straight from the MineNet contracts on Base Sepolia through our subgraph: lot passports, listings, mine sites and the wallets behind them. Nothing here is entered by hand.</p>
          <ExplorerSearch className="mt-6 max-w-2xl" />
        </div>
        <div className="mt-4 pl-2"><SyncStatus meta={data?._meta} error={error} /></div>
      </section>

      <section className={`${W} mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6`}>
        {stats.map(([Icon, label, value]) => (
          <div key={label} className={`${card} p-5`}>
            <Icon className="size-6 text-[#1F5B3A]" />
            <p className="mt-3 font-heading text-2xl font-bold">{isLoading ? "…" : value}</p>
            <p className="text-sm text-ink/60">{label}</p>
          </div>
        ))}
      </section>

      {isLoading ? (
        <div className={W}><Loading /></div>
      ) : (
        <>
          <section className={`${W} mt-8`}>
            <h2 className="mb-3 pl-2 text-2xl font-bold">Latest lots</h2>
            <div className={`${card} overflow-hidden`}><LotTable lots={data?.lots ?? []} empty="No lots registered on-chain yet." /></div>
          </section>

          <section className={`${W} mt-8 grid gap-6 xl:grid-cols-2`}>
            <div>
              <h2 className="mb-3 pl-2 text-2xl font-bold">Passport activity</h2>
              <div className={`${card} overflow-x-auto`}>
                <table className="w-full text-[15px]">
                  <TH cols={["Event", "Lot", "By", "When", "Tx"]} />
                  <tbody>
                    {!data?.passportEntries.length && <EmptyRow cols={5}>No passport events yet.</EmptyRow>}
                    {data?.passportEntries.map((e) => (
                      <tr key={e.id} className="border-b border-gray-100 last:border-0">
                        <td className="px-5 py-3 font-medium">{humanize(e.eventName)}</td>
                        <td className="px-5">{e.lot ? <LotLink id={e.lot.id} /> : "—"}</td>
                        <td className="px-5"><Addr a={e.actor} /></td>
                        <td className="px-5 text-ink/70">{fmtDateTime(e.timestamp)}</td>
                        <td className="px-5"><Tx hash={e.transactionHash} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div>
              <h2 className="mb-3 flex items-baseline justify-between pl-2 text-2xl font-bold">Active listings <Link href="/market" className="text-sm font-normal text-[#1F5B3A] hover:underline">Marketplace →</Link></h2>
              <div className={`${card} overflow-x-auto`}>
                <table className="w-full text-[15px]">
                  <TH cols={["Lot", "Quantity", "Grade", "Price", "Seller", "Expires"]} />
                  <tbody>
                    {!data?.listings.length && <EmptyRow cols={6}>No active listings on-chain.</EmptyRow>}
                    {data?.listings.map((l) => (
                      <tr key={l.id} className="border-b border-gray-100 last:border-0">
                        <td className="px-5 py-3"><LotLink id={l.lot.id} mineral={l.lot.mineralName} /></td>
                        <td className="px-5">{fmtGrams(l.lot.quantity)}</td>
                        <td className="px-5">{fmtBps(l.lot.attestedGradeBps ?? l.lot.declaredGradeBps)}</td>
                        <td className="px-5 font-medium">{fmtPrice(l)}</td>
                        <td className="px-5"><Addr a={l.seller.id} /></td>
                        <td className="px-5 text-ink/70">{fmtTime(l.expiresAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section className={`${W} mt-8 mb-14`}>
            <h2 className="mb-3 pl-2 text-2xl font-bold">Mine sites</h2>
            <div className={`${card} overflow-x-auto`}>
              <table className="w-full text-[15px]">
                <TH cols={["Site", "Location", "Status", "ICGLR validation", "Valid until", "Registered"]} />
                <tbody>
                  {!data?.sites.length && <EmptyRow cols={6}>No mine sites registered on-chain yet.</EmptyRow>}
                  {data?.sites.map((s) => (
                    <tr key={s.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-5 py-3 font-medium">Site #{s.id}</td>
                      <td className="px-5">{s.district}, {s.province}</td>
                      <td className="px-5"><ChainStatus status={s.status} /></td>
                      <td className="px-5"><ChainStatus status={s.validation} /></td>
                      <td className="px-5 text-ink/70">{fmtTime(s.validUntil)}</td>
                      <td className="px-5 text-ink/70">{fmtTime(s.registeredAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </PublicShell>
  );
}
