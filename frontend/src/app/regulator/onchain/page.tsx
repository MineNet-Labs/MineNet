"use client";

import { useEffect, useState } from "react";
import { IconBuildingFactory2, IconCertificate, IconChecklist, IconMapPin, IconShieldCheck, IconUserCheck } from "@tabler/icons-react";
import { PageHeader, toast } from "@/components/ui";
import { CRUMB } from "@/components/regulator/common";
import { ChainGate, EvidenceFiles, FilePicker, Go, In, Panel, Sel, StorageNotice, useMe, type PickedFile } from "@/components/chain/ChainUI";
import { useAnchor, useApiSession, useChain } from "@/components/chain/useChain";
import { ApiError, listRoleApplications, decideRoleApplication, type RoleApplication } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { Addr, ChainStatus } from "@/components/explorer/common";
import { C, INSTITUTIONS, InspectorateKind, MINING_LICENCE, NATIONAL, Validation, dateToUnix, districtKey, id, orgIdOf, roleId, type RoleName } from "@/lib/chain/contracts";
import { fmtTime, humanize, shortHex, useSubgraph } from "@/lib/subgraph";
import { isAddress, type Hex } from "viem";

type Data = {
  licences: { id: string; organization: { id: string }; licenceTypeName: string; status: string; validUntil: string }[];
  concessions: { id: string; organization: { id: string }; licence: { id: string }; revoked: boolean }[];
  sites: { id: string; district: string; province: string; status: string; validation: string; validUntil: string | null; organization: { id: string }; surveyHash: string }[];
  roleRequests: { id: string; account: { id: string }; roleName: string; evidenceHash: string; requestedAt: string }[];
  inspectors: { id: string; enrolled: boolean; available: boolean; activeAssignments: number; completed: number }[];
};
const QUERY = `{
  licences(first: 100, orderBy: issuedAt, orderDirection: desc) { id organization { id } licenceTypeName status validUntil }
  concessions(first: 100, orderBy: grantedAt, orderDirection: desc) { id organization { id } licence { id } revoked }
  sites(first: 100, orderBy: registeredAt, orderDirection: desc) { id district province status validation validUntil organization { id } surveyHash }
  roleRequests(first: 50, where: { status: "PENDING" }, orderBy: requestedAt, orderDirection: desc) { id account { id } roleName evidenceHash requestedAt }
  inspectors(first: 100) { id enrolled available activeAssignments completed }
}`;

const COMPANY_ROLES: RoleName[] = ["MINER", "BUYER", "TRANSPORTER", "WAREHOUSE", "REFINERY", "PROCESSOR", "INSPECTOR", "CUSTOMS"];

/** RMB (or another licensing institution) acting on-chain: everything a company needs before it can trade. */
export default function RegulatorOnchainPage() {
  return (
    <>
      <PageHeader crumb={CRUMB} title="Licensing on-chain" subtitle="Register companies, issue mining licences and concessions, validate sites and deploy inspectors on Base Sepolia." />
      <ChainGate what="act as a regulator">
        <RegulatorConsole />
      </ChainGate>
    </>
  );
}

function RegulatorConsole() {
  const me = useMe();
  const { send, read, busy } = useChain();
  const anchor = useAnchor();
  const { data } = useSubgraph<Data>(["regulator-console"], QUERY, {}, { refetchMs: 15_000 });
  const myOrg = me.data?.account?.organization?.id ?? null;
  const institution = INSTITUTIONS.find((n) => orgIdOf(n).toLowerCase() === myOrg);

  // The roles this regulator's institution licenses, as set on-chain by the admin.
  const [licensed, setLicensed] = useState<RoleName[] | null>(null);
  useEffect(() => {
    if (!myOrg) return;
    let live = true;
    Promise.all(COMPANY_ROLES.map((r) => read<Hex>({ ...C.registry, functionName: "roleAuthority", args: [roleId(r)] })))
      .then((auths) => live && setLicensed(COMPANY_ROLES.filter((_, i) => auths[i].toLowerCase() === myOrg)))
      .catch(() => live && setLicensed([]));
    return () => {
      live = false;
    };
  }, [myOrg, read]);

  const [co, setCo] = useState({ wallet: "", name: "", role: "MINER", licenceNo: "", expiry: "" });
  const [coFiles, setCoFiles] = useState<PickedFile[]>([]);
  const [con, setCon] = useState({ org: "", licenceId: "", area: "" });
  const [conFiles, setConFiles] = useState<PickedFile[]>([]);
  const [val, setVal] = useState({ siteId: "", status: "Green", until: "" });
  const [valFiles, setValFiles] = useState<PickedFile[]>([]);

  if (!me.has("REGULATOR"))
    return <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">This wallet does not hold the REGULATOR role. The protocol admin onboards regulators under Admin → Network setup.</p>;

  const roleOptions = licensed ?? [];
  const licencesOf = (orgName: string) => (data?.licences ?? []).filter((l) => l.organization.id === orgIdOf(orgName).toLowerCase() && l.licenceTypeName === "MINING_LICENCE");

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <StorageNotice />
      <p className="text-sm text-ink/70 xl:col-span-2">
        You act for <b>{institution ?? (myOrg ? shortHex(myOrg) : "an unknown institution")}</b>
        {licensed === null ? " · reading which roles it licenses…" : licensed.length ? ` · it licenses: ${licensed.join(", ")}` : " · it licenses no role yet (the admin sets this under Network setup)."}
      </p>
      <Applications licensed={roleOptions} onUse={(a) => {
        const d = (a.details ?? {}) as Record<string, string | undefined>;
        setCo({ wallet: a.walletAddress, name: a.orgName, role: PORTAL_TO_ROLE[a.role] ?? "", licenceNo: d.licenceNo ?? "", expiry: d.licenceExpiry ?? "" });
        document.getElementById("register-company")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }} />
      <div id="register-company" className="contents" />
      <Panel title="Register a company" icon={IconBuildingFactory2} hint="Creates the organisation and grants its first wallet the role. For miners it also issues the mining licence. Your institution must be the role's licensing authority.">
        <form
          className="grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!isAddress(co.wallet)) return;
            const orgId = orgIdOf(co.name);
            const expiry = dateToUnix(co.expiry);
            const licenceHash = await anchor("COMPANY_LICENCE", { files: coFiles, data: { company: co.name, role: co.role, licenceNo: co.licenceNo } });
            await send("Register company", { ...C.registry, functionName: "registerCompany", args: [co.wallet, roleId(co.role as RoleName), orgId, licenceHash, expiry] });
            if (co.role === "MINER") await send("Issue mining licence", { ...C.licences, functionName: "issueLicence", args: [orgId, MINING_LICENCE, id(co.licenceNo || co.name), BigInt(0), expiry, licenceHash] });
            setCoFiles([]);
          }}
        >
          <In label="Company wallet" placeholder="0x…" value={co.wallet} onChange={(e) => setCo({ ...co, wallet: e.target.value.trim() })} required pattern="^0x[0-9a-fA-F]{40}$" />
          <div className="grid gap-3 sm:grid-cols-2">
            <In label="Company short name" value={co.name} onChange={(e) => setCo({ ...co, name: e.target.value })} required hint={co.name ? `Org id ${shortHex(orgIdOf(co.name))}` : "Used to derive the org id"} />
            <Sel label="Role" value={roleOptions.includes(co.role as RoleName) ? co.role : ""} onChange={(e) => setCo({ ...co, role: e.target.value })} required options={[["", roleOptions.length ? "Select" : "Your institution licenses no role"], ...roleOptions.map((r) => [r, r] as [string, string])]} />
            <In label="Licence number" value={co.licenceNo} onChange={(e) => setCo({ ...co, licenceNo: e.target.value })} required />
            <In label="Licence valid until" type="date" value={co.expiry} onChange={(e) => setCo({ ...co, expiry: e.target.value })} required />
          </div>
          <FilePicker value={coFiles} onChange={setCoFiles} docType="Licence" label="Licence and RDB registration" required />
          <div><Go busy={busy === "Register company" || busy === "Issue mining licence"} disabled={!coFiles.length || !roleOptions.includes(co.role as RoleName)}>Register company</Go></div>
        </form>
      </Panel>

      <Panel title="Grant a concession" icon={IconCertificate} hint="A miner can only register sites inside a concession tied to its valid mining licence.">
        <form
          className="grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const areaHash = await anchor("CONCESSION_AREA", { data: { area: con.area }, visibility: "PUBLIC" });
            const docHash = conFiles.length ? await anchor("CONCESSION_DOCUMENT", { files: conFiles }) : areaHash;
            await send("Grant concession", { ...C.sites, functionName: "grantConcession", args: [orgIdOf(con.org), BigInt(con.licenceId), areaHash, docHash] });
            setConFiles([]);
          }}
        >
          <In label="Company short name" value={con.org} onChange={(e) => setCon({ ...con, org: e.target.value, licenceId: "" })} required />
          <Sel label="Mining licence" value={con.licenceId} onChange={(e) => setCon({ ...con, licenceId: e.target.value })} required options={[["", con.org ? (licencesOf(con.org).length ? "Select" : "No mining licence for this company") : "Enter the company first"], ...licencesOf(con.org).map((l) => [l.id, `#${l.id} · ${humanize(l.status)} · until ${fmtTime(l.validUntil)}`] as [string, string])]} />
          <In label="Concession area" placeholder="Cadastre reference or boundary description" value={con.area} onChange={(e) => setCon({ ...con, area: e.target.value })} required />
          <FilePicker value={conFiles} onChange={setConFiles} docType="Concession" label="Concession document" />
          <div><Go busy={busy === "Grant concession"} disabled={!con.licenceId}>Grant concession</Go></div>
        </form>
      </Panel>

      <Panel title="Validate a site (ICGLR)" icon={IconMapPin} hint="Only Green or Yellow sites within their term can produce lots.">
        <form
          className="grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const reportHash = await anchor("SITE_VALIDATION", { files: valFiles, data: { siteId: val.siteId, status: val.status } });
            await send("Validate site", { ...C.sites, functionName: "validateSite", args: [BigInt(val.siteId), Validation[val.status as keyof typeof Validation], dateToUnix(val.until), reportHash] });
            setValFiles([]);
          }}
        >
          <Sel label="Site" value={val.siteId} onChange={(e) => setVal({ ...val, siteId: e.target.value })} required options={[["", data?.sites.length ? "Select a site" : "No sites registered yet"], ...(data?.sites ?? []).map((s) => [s.id, `#${s.id} · ${s.district}, ${s.province} · ${humanize(s.validation)}`] as [string, string])]} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Sel label="Result" value={val.status} onChange={(e) => setVal({ ...val, status: e.target.value })} options={["Green", "Yellow", "Red"]} />
            <In label="Valid until" type="date" value={val.until} onChange={(e) => setVal({ ...val, until: e.target.value })} required />
          </div>
          <FilePicker value={valFiles} onChange={setValFiles} docType="ValidationReport" label="Joint mission report" required />
          <div><Go busy={busy === "Validate site"} disabled={!val.siteId || !valFiles.length}>Record validation</Go></div>
        </form>
      </Panel>

      <InspectorRoster institution={institution} myOrg={myOrg} inspectors={data?.inspectors ?? []} />

      <Panel title="Role requests" icon={IconUserCheck} hint="Existing participants asking for an extra role your institution licenses.">
        {!data?.roleRequests.length ? (
          <p className="text-sm text-ink/60">No pending requests.</p>
        ) : (
          <ul className="grid gap-3">
            {data.roleRequests.map((r) => (
              <li key={r.id} className="grid gap-2 rounded-xl border border-gray-100 p-3 text-sm">
                <span className="flex flex-wrap items-center justify-between gap-2"><span><Addr a={r.account.id} /> asks for <b>{humanize(r.roleName)}</b></span><span className="text-ink/55">{fmtTime(r.requestedAt)}</span></span>
                <EvidenceFiles anchor={r.evidenceHash} compact />
                <span className="flex gap-2">
                  {(["approve", "reject"] as const).map((d) => (
                    <button
                      key={d}
                      disabled={!!busy}
                      onClick={async () => {
                        const h = await anchor("ROLE_DECISION", { data: { account: r.account.id, role: r.roleName, decision: d } });
                        await send(d === "approve" ? "Approve role" : "Reject role", { ...C.registry, functionName: d === "approve" ? "approveRoleRequest" : "rejectRoleRequest", args: [r.account.id, roleId(r.roleName as RoleName), h] });
                      }}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold ${d === "approve" ? "bg-[#1F5B3A] text-white" : "border border-gray-200"}`}
                    >
                      {d === "approve" ? "Approve" : "Reject"}
                    </button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Sites on record" icon={IconChecklist}>
        {!data?.sites.length ? (
          <p className="text-sm text-ink/60">No sites yet.</p>
        ) : (
          <ul className="grid gap-2 text-sm">
            {data.sites.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2">
                <span>#{s.id} · {s.district}, {s.province} · <span className="font-mono text-xs">{shortHex(s.organization.id)}</span></span>
                <span className="flex gap-1.5"><ChainStatus status={s.status} /><ChainStatus status={s.validation} /></span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

/**
 * The institution's own inspector roster (outside inspectors). Inspections requested by its licensees, and its own
 * unannounced inspections, are drawn from this roster. Inside inspectors are the companies' site inspector seats.
 */
function InspectorRoster({ institution, myOrg, inspectors }: { institution?: string; myOrg: string | null; inspectors: Data["inspectors"] }) {
  const { send, read, busy } = useChain();
  const anchor = useAnchor();
  const [v, setV] = useState({ who: "officers", org: "", kind: "TraceabilityOperator", wallet: "", districts: "" });
  const [mine, setMine] = useState<string[]>([]);
  const ids = inspectors.filter((i) => i.enrolled).map((i) => i.id).join(",");

  // Which listed inspectors are on this institution's roster (read from the contract).
  useEffect(() => {
    if (!myOrg || !ids) return;
    let live = true;
    const list = ids.split(",");
    Promise.all(list.map((a) => read<{ authority: Hex }>({ ...C.inspections, functionName: "getInspector", args: [a] })))
      .then((recs) => live && setMine(list.filter((_, i) => recs[i].authority.toLowerCase() === myOrg)))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [ids, myOrg, read]);

  const name = institution ?? "your institution";
  return (
    <Panel title="Your inspectors" icon={IconShieldCheck} hint={`Outside inspectors on ${name}'s roster. Lots requested for inspection by companies ${name} licensed are inspected by them.`}>
      <form
        className="grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!myOrg) return;
          const body = v.who === "officers" ? myOrg : orgIdOf(v.org);
          await send("Approve inspection body", { ...C.inspections, functionName: "setInspectorate", args: [body, v.who === "officers" ? InspectorateKind.StateInspectorate : InspectorateKind[v.kind as keyof typeof InspectorateKind]] });
          if (isAddress(v.wallet)) {
            const coverage = v.districts.trim() ? v.districts.split(",").map((d) => d.trim()).filter(Boolean).map(districtKey) : [NATIONAL];
            await send("Deploy inspector", { ...C.inspections, functionName: "deployInspector", args: [v.wallet, coverage] });
          }
        }}
      >
        <Sel label="Who inspects" value={v.who} onChange={(e) => setV({ ...v, who: e.target.value })} options={[["officers", `${name}'s own officers`], ["company", "An approved inspection company"]]} />
        {v.who === "company" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <In label="Inspection company (short name)" value={v.org} onChange={(e) => setV({ ...v, org: e.target.value })} required hint="Registered with the INSPECTOR role" />
            <Sel label="Kind" value={v.kind} onChange={(e) => setV({ ...v, kind: e.target.value })} options={[["TraceabilityOperator", "Traceability operator (e.g. ITSCI)"], ["StateInspectorate", "State inspectorate"]]} />
          </div>
        )}
        <In label="Inspector wallet" placeholder="0x…" value={v.wallet} onChange={(e) => setV({ ...v, wallet: e.target.value.trim() })} hint={v.who === "officers" ? `An officer wallet the admin onboarded under ${name}` : "A wallet of that company holding the INSPECTOR role"} />
        <In label="Districts covered" placeholder="Rutsiro, Ngororero (empty = national)" value={v.districts} onChange={(e) => setV({ ...v, districts: e.target.value })} hint="Exactly as written on the sites" />
        <div><Go busy={busy === "Approve inspection body" || busy === "Deploy inspector"} disabled={!myOrg || (v.who === "company" && !v.org)}>Save</Go></div>
      </form>
      {mine.length > 0 && (
        <ul className="mt-4 grid gap-2 text-sm">
          {inspectors.filter((i) => mine.includes(i.id)).map((i) => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-2">
              <Addr a={i.id} />
              <span className="flex items-center gap-3 text-ink/60">
                {i.available ? "available" : "unavailable"} · {i.activeAssignments} open · {i.completed} done
                <button
                  disabled={!!busy}
                  onClick={async () => {
                    const h = await anchor("INSPECTOR_REMOVAL", { data: { inspector: i.id } });
                    await send("Remove inspector", { ...C.inspections, functionName: "removeInspector", args: [i.id, h] });
                  }}
                  className="text-danger underline"
                >
                  Remove
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/** /register role names → on-chain roles. */
const PORTAL_TO_ROLE: Record<string, RoleName> = { Miner: "MINER", Trader: "BUYER", Buyer: "BUYER", Transporter: "TRANSPORTER", Warehouse: "WAREHOUSE", Processor: "PROCESSOR", Refinery: "REFINERY", Exporter: "BUYER", Insurer: "INSURER" };

/**
 * Applications from /register waiting for this institution: those for a role it licenses, from wallets not yet
 * registered on-chain. "Register" fills the company form; registering on-chain is the approval.
 */
function Applications({ licensed, onUse }: { licensed: RoleName[]; onUse: (a: RoleApplication) => void }) {
  const { token, ensure, reset, signing } = useApiSession();
  const { address } = useMe();
  const [hidden, setHidden] = useState<string[]>([]);
  const q = useQuery({ queryKey: ["role-applications", token], queryFn: () => listRoleApplications(token!), enabled: Boolean(token), refetchInterval: 20_000 });
  const wallets = (q.data ?? []).map((a) => a.walletAddress.toLowerCase());
  const onChain = useSubgraph<{ accounts: { id: string }[] }>(["applicants-onchain", wallets.join()], `query($ids: [Bytes!]!) { accounts(where: { id_in: $ids, organization_not: null }) { id } }`, { ids: wallets }, { enabled: wallets.length > 0, refetchMs: 15_000 });
  const registered = new Set((onChain.data?.accounts ?? []).map((a) => a.id.toLowerCase()));
  const rows = (q.data ?? []).filter((a) => !hidden.includes(a.id) && !registered.has(a.walletAddress.toLowerCase()) && licensed.includes(PORTAL_TO_ROLE[a.role]));
  return (
    <Panel title="Applications waiting for verification" icon={IconUserCheck} hint="Companies that applied on /register for a role your institution licenses. Check their documents, then Register fills the company form below; signing it is the approval.">
      {!token ? (
        <div className="grid gap-2 text-sm text-ink/70">
          <p>Sign in once with your wallet to read the applications (a free signature, no transaction).</p>
          <div><button onClick={() => void ensure().catch(() => {})} disabled={signing} className="rounded-full bg-[#1F5B3A] px-4 py-2 text-xs font-medium text-white disabled:opacity-40">{signing ? "Check your wallet…" : "Sign in to read applications"}</button></div>
        </div>
      ) : q.isLoading ? <p className="text-sm text-ink/60">Reading applications…</p> : q.error ? <p className="text-sm text-danger">Could not read applications: {(q.error as Error).message}</p> : rows.length === 0 ? <p className="text-sm text-ink/60">No applications waiting.</p> : (
        <ul className="grid gap-2 text-sm">
          {rows.map((a) => {
            const d = (a.details ?? {}) as Record<string, string | undefined>;
            return (
              <li key={a.id} className="rounded-xl border border-gray-100 px-4 py-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <span>
                    <b>{a.orgName}</b> · {a.role}
                    <span className="block text-xs text-ink/60">{shortHex(a.walletAddress)} · {a.email} · applied {new Date(a.createdAt).toLocaleDateString()}</span>
                    <span className="block text-xs text-ink/60">{[d.regNo && `RDB ${d.regNo}`, d.licenceNo && `licence ${d.licenceNo}`, d.licenceExpiry && `until ${d.licenceExpiry}`, d.city, d.contactName].filter(Boolean).join(" · ")}</span>
                    {a.docs.length > 0 && <span className="block text-xs text-ink/60">Documents: {a.docs.join(", ")}</span>}
                  </span>
                  <span className="flex gap-2">
                    <button onClick={() => onUse(a)} className="rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-medium text-white">Register</button>
                    <button
                      onClick={() => {
                        setHidden((h) => [...h, a.id]);
                        decideRoleApplication(token, a.id, "REJECTED", address ?? "regulator")
                          .then(() => toast(`${a.orgName}'s application rejected`, "success"))
                          .catch((e) => {
                            setHidden((h) => h.filter((x) => x !== a.id));
                            // A session signed before this wallet became a regulator carries its old roles.
                            if (e instanceof ApiError && (e.status === 403 || e.status === 401)) {
                              reset();
                              toast("Sign in again so the API sees your regulator role, then reject", "info");
                            } else toast(`Could not reject: ${(e as Error).message}`, "error");
                          });
                      }}
                      className="rounded-full border border-gray-200 px-3 py-1.5 text-xs"
                    >
                      Reject
                    </button>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
