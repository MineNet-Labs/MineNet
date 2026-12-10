"use client";

import { useEffect, useState } from "react";
import { IconBuildingBank, IconCoin, IconKey, IconNetwork } from "@tabler/icons-react";
import { PageHeader, StatusBadge } from "@/components/ui";
import { CRUMB } from "@/components/admin/common";
import { ChainGate, FilePicker, Go, In, Panel, Sel, StorageNotice, type PickedFile } from "@/components/chain/ChainUI";
import { useAnchor, useChain } from "@/components/chain/useChain";
import { SchemeSetup } from "@/components/chain/AuditDesk";
import { C, INSTITUTIONS, INSTITUTION_OPTIONS, LICENSING, ROLES, USDC, dateToUnix, orgIdOf, roleId, short32, type RoleName } from "@/lib/chain/contracts";
import { shortHex } from "@/lib/subgraph";
import { isAddress, zeroHash, type Hex } from "viem";

const LICENSED = Object.keys(LICENSING) as RoleName[];
/** The institution name behind an on-chain org id, when it is one of the four. */
const institutionOf = (org: Hex) => INSTITUTIONS.find((n) => orgIdOf(n).toLowerCase() === org.toLowerCase());

/**
 * Network setup on Base Sepolia (MineNetRegistry admin): onboard regulators,
 * say which institution licenses each role, and allow USDC for sales. These
 * steps must happen before any company can be registered or any lot sold.
 */
export default function AdminNetworkPage() {
  return (
    <>
      <PageHeader crumb={CRUMB} title="Network setup (on-chain)" subtitle="Admin transactions on Base Sepolia: regulators, licensing authorities and the settlement token." />
      <ChainGate what="set up the network">
        <AdminConsole />
      </ChainGate>
    </>
  );
}

function AdminConsole() {
  const { send, read, busy, address } = useChain();
  const anchor = useAnchor();
  const [status, setStatus] = useState<{ admin: boolean; usdc: boolean; authorities: Record<string, Hex> } | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let live = true;
    (async () => {
      const [admin, usdc, ...auths] = await Promise.all([
        read<boolean>({ ...C.registry, functionName: "hasRole", args: [zeroHash, address] }),
        read<boolean>({ ...C.currencies, functionName: "isSettlementToken", args: [USDC.address] }),
        ...LICENSED.map((r) => read<Hex>({ ...C.registry, functionName: "roleAuthority", args: [roleId(r)] })),
      ]);
      if (live) setStatus({ admin, usdc, authorities: Object.fromEntries(LICENSED.map((r, i) => [r, auths[i]])) });
    })().catch(() => live && setStatus(null));
    return () => {
      live = false;
    };
  }, [address, read, tick]);
  const refresh = () => setTick((t) => t + 1);

  const [reg, setReg] = useState({ wallet: "", org: "RMB", expiry: "" });
  const [regFiles, setRegFiles] = useState<PickedFile[]>([]);
  const [auth, setAuth] = useState({ role: "MINER", org: "RMB" });

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Panel title="Status" icon={IconNetwork} hint="Read live from the contracts.">
        {!status ? (
          <p className="text-sm text-ink/60">Reading…</p>
        ) : (
          <div className="grid gap-2 text-sm">
            <p>This wallet is {status.admin ? <StatusBadge tone="success">registry admin</StatusBadge> : <StatusBadge tone="danger">not the admin</StatusBadge>}</p>
            <p>USDC as settlement token: {status.usdc ? <StatusBadge tone="success">enabled</StatusBadge> : <StatusBadge tone="pending">not enabled</StatusBadge>}</p>
            <div className="mt-2 grid gap-y-1">
              {LICENSED.map((r) => {
                const actual = status.authorities[r];
                const name = institutionOf(actual);
                const ok = name === LICENSING[r];
                return (
                  <span key={r} className="flex items-center justify-between gap-2">
                    <span className="text-ink/70">{r}</span>
                    <span className="flex items-center gap-2 text-xs">
                      {/^0x0+$/.test(actual) ? "none" : name ?? shortHex(actual)}
                      {ok ? <StatusBadge tone="success">{LICENSING[r]}</StatusBadge> : <StatusBadge tone="pending">should be {LICENSING[r]}</StatusBadge>}
                    </span>
                  </span>
                );
              })}
            </div>
            {LICENSED.some((r) => institutionOf(status.authorities[r]) !== LICENSING[r]) && (
              <button
                disabled={!!busy}
                onClick={async () => {
                  for (const r of LICENSED) {
                    if (institutionOf(status.authorities[r]) === LICENSING[r]) continue;
                    await send(`${r} → ${LICENSING[r]}`, { ...C.registry, functionName: "setRoleAuthority", args: [roleId(r), orgIdOf(LICENSING[r]!)] });
                  }
                  refresh();
                }}
                className="mt-2 justify-self-start rounded-full bg-[#1F5B3A] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                Apply the licensing policy ({LICENSED.filter((r) => institutionOf(status.authorities[r]) !== LICENSING[r]).length} transactions)
              </button>
            )}
            <p className="mt-2 text-xs text-ink/50">Org ids are keccak256(&quot;ORG:&quot; + name), e.g. RMB → {shortHex(orgIdOf("RMB"))}.</p>
          </div>
        )}
      </Panel>

      <Panel title="1 · Onboard a regulator" icon={IconBuildingBank} hint="Gives a wallet the REGULATOR role for its institution: RMB (miners, refineries), RRA (warehouses, customs), RURA (transporters) or BNR (insurers).">
        <StorageNotice />
        <form
          className="grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!isAddress(reg.wallet)) return;
            const licenceHash = regFiles.length ? await anchor("REGULATOR_APPOINTMENT", { files: regFiles, data: { institution: reg.org } }) : zeroHash;
            await send("Onboard regulator", { ...C.registry, functionName: "onboard", args: [reg.wallet, roleId("REGULATOR"), orgIdOf(reg.org), licenceHash, reg.expiry ? dateToUnix(reg.expiry) : BigInt(0)] });
            setRegFiles([]);
            refresh();
          }}
        >
          <In label="Regulator wallet" placeholder="0x…" value={reg.wallet} onChange={(e) => setReg({ ...reg, wallet: e.target.value.trim() })} required pattern="^0x[0-9a-fA-F]{40}$" />
          <Sel label="Institution" value={reg.org} onChange={(e) => setReg({ ...reg, org: e.target.value })} options={INSTITUTION_OPTIONS} />
          <In label="Appointment valid until" type="date" value={reg.expiry} onChange={(e) => setReg({ ...reg, expiry: e.target.value })} />
          <FilePicker value={regFiles} onChange={setRegFiles} docType="Appointment" label="Appointment letter" />
          <div><Go busy={busy === "Onboard regulator"}>Onboard regulator</Go></div>
        </form>
      </Panel>

      <Panel title="2 · Set who licenses a role" icon={IconKey} hint="Override one role. Regulators of this institution register companies in the role and approve role requests.">
        <form
          className="grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            await send("Set role authority", { ...C.registry, functionName: "setRoleAuthority", args: [roleId(auth.role as RoleName), orgIdOf(auth.org)] });
            refresh();
          }}
        >
          <Sel label="Role" value={auth.role} onChange={(e) => setAuth({ ...auth, role: e.target.value, org: LICENSING[e.target.value as RoleName] ?? auth.org })} options={ROLES.filter((r) => r !== "REGULATOR")} />
          <Sel label="Licensing institution" value={auth.org} onChange={(e) => setAuth({ ...auth, org: e.target.value })} options={INSTITUTION_OPTIONS} />
          <div><Go busy={busy === "Set role authority"}>Set authority</Go></div>
        </form>
      </Panel>

      <Panel title="3 · Allow USDC for sales" icon={IconCoin} hint={`Circle test USDC on Base Sepolia (${shortHex(USDC.address)}), priced in USD.`}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await send("Enable USDC", { ...C.currencies, functionName: "setSettlementToken", args: [USDC.address, short32("USD"), true] });
            refresh();
          }}
        >
          <Go busy={busy === "Enable USDC"} disabled={status?.usdc}>{status?.usdc ? "USDC enabled" : "Enable USDC"}</Go>
        </form>
      </Panel>

      <SchemeSetup />
    </div>
  );
}
