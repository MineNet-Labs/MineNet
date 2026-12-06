"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { IconArrowLeft, IconExternalLink } from "@tabler/icons-react";
import { PublicShell } from "@/components/landing/PublicShell";
import { StatusBadge } from "@/components/ui";
import { ChainStatus, EmptyRow, ExplorerSearch, Fact, LotTable, Loading, Notice, SyncStatus, TH, W, card } from "@/components/explorer/common";
import { ACCOUNT_QUERY, addressUrl, fmtTime, humanize, isAddress, shortHex, useSubgraph, type AccountDetail } from "@/lib/subgraph";

/** Public view of a wallet: its MineNet roles, organisation and lots. */
export function AddressView() {
  const address = decodeURIComponent(useParams<{ address: string }>().address).toLowerCase();
  const valid = isAddress(address);
  const { data, isLoading, error } = useSubgraph<{ account: AccountDetail | null }>(["account", address], ACCOUNT_QUERY, { id: address }, { enabled: valid });
  const a = data?.account;

  return (
    <PublicShell>
      <section className={`${W} pt-10 pb-14`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/explorer" className="inline-flex items-center gap-2 text-sm text-ink/70 hover:text-ink"><IconArrowLeft className="size-4" /> Explorer</Link>
          <ExplorerSearch className="w-full max-w-md" />
        </div>
        <div className="mt-3"><SyncStatus error={error} /></div>

        {!valid ? (
          <div className="mt-6"><Notice>“{address}” is not a wallet address.</Notice></div>
        ) : (
          <>
            <div className={`${card} mt-6 p-6 lg:p-8`}>
              <p className="text-sm text-ink/55">Wallet</p>
              <h1 className="mt-1 flex flex-wrap items-center gap-3 font-mono text-xl font-semibold break-all lg:text-2xl">
                {address}
                <a href={addressUrl(address)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-sans text-sm font-medium text-[#1F5B3A] hover:underline">BaseScan <IconExternalLink className="size-3.5" /></a>
              </h1>
              {isLoading ? (
                <Loading />
              ) : !a ? (
                !error && <p className="mt-4 text-ink/65">This wallet has no MineNet activity on-chain yet.</p>
              ) : (
                <div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-4">
                  <Fact label="Roles">
                    <span className="flex flex-wrap gap-1.5">{a.roleNames.length ? a.roleNames.map((r) => <StatusBadge key={r} tone="success">{humanize(r)}</StatusBadge>) : <span className="text-ink/50">None</span>}</span>
                  </Fact>
                  <Fact label="Status">{a.suspended ? <ChainStatus status="SUSPENDED" /> : a.onboarded ? <ChainStatus status="ACTIVE" /> : <span className="text-ink/60">Not onboarded</span>}</Fact>
                  <Fact label="Organisation">{a.organization ? <span className="font-mono text-[13px]">{shortHex(a.organization.id)}{a.organization.roleName ? ` · ${humanize(a.organization.roleName)}` : ""}</span> : "—"}</Fact>
                  <Fact label="Onboarded">{fmtTime(a.onboardedAt)}</Fact>
                  <Fact label="Licence expires">{fmtTime(a.licenceExpiry)}</Fact>
                  <Fact label="First seen">{fmtTime(a.createdAt)}</Fact>
                </div>
              )}
            </div>

            {a && (
              <>
                <h2 className="mt-8 mb-3 pl-2 text-2xl font-bold">Lots owned</h2>
                <div className={`${card} overflow-hidden`}><LotTable lots={a.lotsOwned} empty="Owns no lots." /></div>
                <h2 className="mt-8 mb-3 pl-2 text-2xl font-bold">Lots in custody</h2>
                <div className={`${card} overflow-hidden`}><LotTable lots={a.lotsInCustody} empty="Holds no lots in custody." /></div>
                <h2 className="mt-8 mb-3 pl-2 text-2xl font-bold">Role requests</h2>
                <div className={`${card} overflow-x-auto`}>
                  <table className="w-full text-[15px]">
                    <TH cols={["Role", "Requested", "Decided", "Status"]} />
                    <tbody>
                      {!a.roleRequests.length && <EmptyRow cols={4}>No role requests.</EmptyRow>}
                      {a.roleRequests.map((r) => (
                        <tr key={r.id} className="border-b border-gray-100 last:border-0">
                          <td className="px-5 py-3 font-medium">{humanize(r.roleName)}</td>
                          <td className="px-5 text-ink/70">{fmtTime(r.requestedAt)}</td>
                          <td className="px-5 text-ink/70">{fmtTime(r.decidedAt)}</td>
                          <td className="px-5"><ChainStatus status={r.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </>
        )}
      </section>
    </PublicShell>
  );
}
