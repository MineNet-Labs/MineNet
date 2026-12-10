"use client";

import { useState } from "react";
import { IconBox, IconMapPin, IconPick, IconScale, IconTruck, IconUsers } from "@tabler/icons-react";
import { PageHeader, StatusBadge } from "@/components/ui";
import { ChainGate, EvidenceFiles, FilePicker, Go, In, Panel, Sel, StorageNotice, useMe, type PickedFile } from "@/components/chain/ChainUI";
import { useAnchor, useChain } from "@/components/chain/useChain";
import { PhotoPicker } from "@/components/chain/LotPhotos";
import { Addr, ChainStatus, LotLink } from "@/components/explorer/common";
import { C, MINERALS, PriceModel, SiteSeat, USDC, daysFromNow, dateToUnix, id, kgToGrams, microDegrees, randomId, short32, usd6, type MineralName } from "@/lib/chain/contracts";
import { fmtGrams, humanize, shortHex, useSubgraph } from "@/lib/subgraph";
import { isAddress, type Address } from "viem";

type Lot = {
  id: string;
  mineralName: string | null;
  quantity: string;
  status: string;
  siteQc: string | null;
  frozen: boolean;
  escrowLocked: boolean;
  site: { id: string; district: string } | null;
  owner: { id: string };
  custodian: { id: string } | null;
  currentInspection: { status: string; inspector: { id: string }; dueBy: string } | null;
  listings: { id: string }[];
  orders: { id: string; status: string; buyer: { id: string } }[];
  shipments: { id: string; status: string }[];
  history: { dataHash: string }[];
};
const LOT = `id mineralName quantity status siteQc frozen escrowLocked site { id district } owner { id } custodian { id }
  currentInspection { status inspector { id } dueBy }
  listings(where: { status: "ACTIVE" }) { id }
  orders(where: { status_in: ["ACTIVE", "DISPUTED"] }) { id status buyer { id } }
  shipments(where: { status_in: ["CREATED", "IN_TRANSIT", "ARRIVED"] }) { id status }
  history(first: 1, orderBy: index) { dataHash }`;
type Data = {
  organization: { admin: { id: string } | null } | null;
  concessions: { id: string; licence: { id: string; status: string; validUntil: string } }[];
  sites: { id: string; district: string; province: string; status: string; validation: string; validUntil: string | null; minerals: { mineralName: string; extracted: string; lotted: string }[] }[];
  workers: { id: string; wallet: string; active: boolean; site: { id: string } | null }[];
  lots: Lot[];
};
const QUERY = `query($org: String!) {
  organization(id: $org) { admin { id } }
  concessions(where: { organization: $org, revoked: false }) { id licence { id status validUntil } }
  sites(where: { organization: $org }, orderBy: registeredAt, orderDirection: desc) { id district province status validation validUntil minerals { mineralName extracted lotted } }
  workers(where: { organization: $org }) { id wallet active site { id } }
  lots(first: 200, where: { site_: { organization: $org } }, orderBy: registeredAt, orderDirection: desc) { ${LOT} }
}`;

/** The mining company on-chain: sites, extraction, staff, lots, sales and shipments. */
export default function MinerOnchainPage() {
  return (
    <>
      <PageHeader title="On-chain operations" subtitle="Sites, extraction, staff seats and lots on Base Sepolia, with documents on IPFS." crumb={{ icon: IconPick, label: "On-chain" }} />
      <ChainGate what="run your mine on-chain">
        <MinerConsole />
      </ChainGate>
    </>
  );
}

function MinerConsole() {
  const me = useMe();
  const org = me.orgId;
  const { data } = useSubgraph<Data>(["miner-console", org], QUERY, { org: org ?? "" }, { enabled: Boolean(org), refetchMs: 15_000 });
  const isCompany = me.has("MINER");
  const managerSites = (me.data?.managerOf ?? []).map((s) => s.id);
  const inspectorSites = (me.data?.inspectorOf ?? []).map((s) => s.id);

  if (me.isLoading) return <p className="text-sm text-ink/60">Reading your on-chain account…</p>;
  if (!org)
    return <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">This wallet is not part of a mining company on-chain yet. RMB registers the company (Regulator → Licensing on-chain); staff wallets are added by the company account.</p>;

  return (
    <div className="space-y-5">
      <StorageNotice />
      <p className="flex flex-wrap items-center gap-2 text-sm text-ink/70">
        Organisation <span className="font-mono text-xs">{shortHex(org)}</span> ·
        {isCompany && <StatusBadge tone="success">Company account</StatusBadge>}
        {managerSites.length > 0 && <StatusBadge tone="info">Site manager · sites {managerSites.join(", ")}</StatusBadge>}
        {inspectorSites.length > 0 && <StatusBadge tone="blue">Site inspector · sites {inspectorSites.join(", ")}</StatusBadge>}
      </p>
      {isCompany && <CompanyPanels data={data} />}
      {managerSites.length > 0 && <ManagerPanel data={data} sites={managerSites} />}
      {inspectorSites.length > 0 && <InspectorPanel lots={(data?.lots ?? []).filter((l) => l.site && inspectorSites.includes(l.site.id))} />}
      <LotsPanel lots={data?.lots ?? []} isCompany={isCompany} />
    </div>
  );
}

/* ---------------------------------------------------- company account */

function CompanyPanels({ data }: { data?: Data }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [site, setSite] = useState({ concession: "", name: "", lat: "", lng: "", elev: "", province: "", district: "", sector: "", cell: "", village: "" });
  const [survey, setSurvey] = useState<PickedFile[]>([]);
  const [ext, setExt] = useState({ siteId: "", mineral: "CASSITERITE", kg: "" });
  const [extFiles, setExtFiles] = useState<PickedFile[]>([]);
  const [wk, setWk] = useState({ wallet: "", siteId: "" });
  const [seat, setSeat] = useState({ siteId: "", seat: "Manager", worker: "" });
  const sites = data?.sites ?? [];
  const siteOpts = (empty: string) => [["", sites.length ? "Select a site" : empty] as [string, string], ...sites.map((s) => [s.id, `#${s.id} · ${s.district} · ${humanize(s.validation)}`] as [string, string])];

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Panel title="Register a mine site" icon={IconMapPin} hint="Inside one of your concessions. RMB then validates it (ICGLR) before it can produce lots.">
        <form
          className="grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const surveyHash = await anchor("SITE_SURVEY", { files: survey, data: { name: site.name } });
            const location = { latitude: microDegrees(site.lat), longitude: microDegrees(site.lng), elevation: Number(site.elev || 0), province: site.province, district: site.district, sector: site.sector, cell: site.cell, village: site.village };
            await send("Register site", { ...C.sites, functionName: "registerSite", args: [BigInt(site.concession), id(`SITE:${site.name}:${Date.now()}`), location, surveyHash] });
            setSurvey([]);
          }}
        >
          <Sel label="Concession" value={site.concession} onChange={(e) => setSite({ ...site, concession: e.target.value })} required options={[["", data?.concessions.length ? "Select" : "No concession granted yet"], ...(data?.concessions ?? []).map((c) => [c.id, `#${c.id} · licence #${c.licence.id} (${humanize(c.licence.status)})`] as [string, string])]} />
          <In label="Site name" value={site.name} onChange={(e) => setSite({ ...site, name: e.target.value })} required />
          <div className="grid gap-3 sm:grid-cols-3">
            <In label="Latitude" placeholder="-1.9391" value={site.lat} onChange={(e) => setSite({ ...site, lat: e.target.value })} required inputMode="decimal" />
            <In label="Longitude" placeholder="29.3662" value={site.lng} onChange={(e) => setSite({ ...site, lng: e.target.value })} required inputMode="decimal" />
            <In label="Elevation (m)" value={site.elev} onChange={(e) => setSite({ ...site, elev: e.target.value })} inputMode="numeric" />
            <In label="Province" value={site.province} onChange={(e) => setSite({ ...site, province: e.target.value })} required />
            <In label="District" value={site.district} onChange={(e) => setSite({ ...site, district: e.target.value })} required hint="Inspectors are drawn by district" />
            <In label="Sector" value={site.sector} onChange={(e) => setSite({ ...site, sector: e.target.value })} required />
            <In label="Cell" value={site.cell} onChange={(e) => setSite({ ...site, cell: e.target.value })} />
            <In label="Village" value={site.village} onChange={(e) => setSite({ ...site, village: e.target.value })} />
          </div>
          <FilePicker value={survey} onChange={setSurvey} docType="SiteSurvey" label="Survey (boundary, maps, photos)" required />
          <div><Go busy={busy === "Register site"} disabled={!site.concession || !survey.length}>Register site</Go></div>
        </form>
      </Panel>

      <Panel title="Record extraction" icon={IconScale} hint="Lots are drawn from the recorded, not yet lotted extraction of each mineral at a site.">
        <form
          className="grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const h = await anchor("EXTRACTION_RECORD", { files: extFiles, data: { siteId: ext.siteId, mineral: ext.mineral, kg: ext.kg } });
            await send("Record extraction", { ...C.sites, functionName: "recordExtraction", args: [BigInt(ext.siteId), id(ext.mineral), kgToGrams(ext.kg), h] });
            setExtFiles([]);
          }}
        >
          <Sel label="Site" value={ext.siteId} onChange={(e) => setExt({ ...ext, siteId: e.target.value })} required options={siteOpts("Register a site first")} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Sel label="Mineral" value={ext.mineral} onChange={(e) => setExt({ ...ext, mineral: e.target.value })} options={[...MINERALS]} />
            <In label="Quantity (kg)" value={ext.kg} onChange={(e) => setExt({ ...ext, kg: e.target.value })} required inputMode="decimal" />
          </div>
          <FilePicker value={extFiles} onChange={setExtFiles} docType="ExtractionRecord" label="Production record" />
          <div><Go busy={busy === "Record extraction"} disabled={!ext.siteId}>Record extraction</Go></div>
        </form>
        {sites.some((s) => s.minerals.length) && (
          <ul className="mt-4 grid gap-1 text-sm">
            {sites.flatMap((s) => s.minerals.map((m) => (
              <li key={`${s.id}-${m.mineralName}`} className="flex justify-between"><span>Site #{s.id} · {humanize(m.mineralName)}</span><span>{fmtGrams(m.extracted)} extracted · {fmtGrams(m.lotted)} lotted</span></li>
            )))}
          </ul>
        )}
      </Panel>

      <Panel title="Staff wallets and site seats" icon={IconUsers} hint="Lots are registered at the site by its manager and cleared by a different person, the site inspector. Both need a worker wallet.">
        <form
          className="grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!isAddress(wk.wallet)) return;
            await send("Register worker", { ...C.workforce, functionName: "registerWorker", args: [randomId(), wk.wallet, BigInt(wk.siteId || 0)] });
            setWk({ wallet: "", siteId: "" });
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <In label="Worker wallet" placeholder="0x…" value={wk.wallet} onChange={(e) => setWk({ ...wk, wallet: e.target.value.trim() })} required pattern="^0x[0-9a-fA-F]{40}$" />
            <Sel label="Site" value={wk.siteId} onChange={(e) => setWk({ ...wk, siteId: e.target.value })} options={siteOpts("No site yet")} />
          </div>
          <div><Go busy={busy === "Register worker"}>Add worker</Go></div>
        </form>
        <form
          className="mt-5 grid gap-3 border-t border-gray-100 pt-4"
          onSubmit={async (e) => {
            e.preventDefault();
            await send("Appoint seat", { ...C.workforce, functionName: "appointSiteSeat", args: [BigInt(seat.siteId), SiteSeat[seat.seat as keyof typeof SiteSeat], seat.worker] });
          }}
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <Sel label="Site" value={seat.siteId} onChange={(e) => setSeat({ ...seat, siteId: e.target.value })} required options={siteOpts("No site yet")} />
            <Sel label="Seat" value={seat.seat} onChange={(e) => setSeat({ ...seat, seat: e.target.value })} options={[["Manager", "Site manager"], ["Inspector", "Site inspector (QC)"], ["Hr", "Site HR"]]} />
            <Sel label="Worker" value={seat.worker} onChange={(e) => setSeat({ ...seat, worker: e.target.value })} required options={[["", data?.workers.length ? "Select" : "Add a worker first"], ...(data?.workers ?? []).filter((w) => w.active).map((w) => [w.id, shortHex(w.wallet)] as [string, string])]} />
          </div>
          <div><Go busy={busy === "Appoint seat"} disabled={!seat.siteId || !seat.worker}>Appoint</Go></div>
        </form>
      </Panel>
    </div>
  );
}

/* --------------------------------------------------------- site manager */

function ManagerPanel({ data, sites }: { data?: Data; sites: string[] }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const [v, setV] = useState({ siteId: sites[0] ?? "", mineral: "CASSITERITE", kg: "", seals: "" });
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [photos, setPhotos] = useState<PickedFile[]>([]);
  const company = data?.organization?.admin?.id;
  const site = data?.sites.find((s) => s.id === v.siteId);
  const available = site?.minerals.find((m) => m.mineralName === v.mineral);
  return (
    <Panel title="Register a lot at the site" icon={IconBox} hint="Weighed, bagged and sealed here. The passport is minted to the company; the site inspector then clears it.">
      <form
        className="grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!company) return;
          const seals = v.seals.split(",").map((s) => s.trim()).filter(Boolean);
          // Photos first, then the weigh ticket: one bundle, one docsHash on the passport.
          const docsHash = await anchor("LOT_REGISTRATION", { files: [...photos, ...files], data: { siteId: v.siteId, mineral: v.mineral, kg: v.kg, seals, photos: photos.length } });
          await send("Register lot", { ...C.siteOps, functionName: "registerLotAtSite", args: [company, randomId(), id(v.mineral as MineralName), kgToGrams(v.kg), BigInt(v.siteId), docsHash, seals.map((s) => id(`SEAL:${s}`))] });
          setFiles([]);
          setPhotos([]);
          setV({ ...v, kg: "", seals: "" });
        }}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <Sel label="Site" value={v.siteId} onChange={(e) => setV({ ...v, siteId: e.target.value })} options={sites.map((s) => [s, `Site #${s}`] as [string, string])} />
          <Sel label="Mineral" value={v.mineral} onChange={(e) => setV({ ...v, mineral: e.target.value })} options={[...MINERALS]} />
          <In label="Net weight (kg)" value={v.kg} onChange={(e) => setV({ ...v, kg: e.target.value })} required inputMode="decimal" hint={available ? `${fmtGrams(String(BigInt(available.extracted) - BigInt(available.lotted)))} available` : "Nothing extracted yet"} />
        </div>
        <In label="Bag seal numbers" placeholder="ITSCI-NB-19300, ITSCI-NB-19301" value={v.seals} onChange={(e) => setV({ ...v, seals: e.target.value })} required hint="One per sealed bag, comma separated" />
        <PhotoPicker value={photos} onChange={setPhotos} required hint="The sealed bags on the scale and the seals up close. Buyers and regulators see these on the lot passport. Large photos are resized and their location data removed before upload." />
        <FilePicker value={files} onChange={setFiles} docType="WeighTicket" label="Weigh ticket" required />
        <div><Go busy={busy === "Register lot"} disabled={!company || !files.length || !photos.length}>Register lot</Go></div>
        {company && (!photos.length || !files.length) && <p className="text-xs text-ink/55">Add at least one lot photo and the weigh ticket to register.</p>}
        {!company && <p className="text-xs text-danger">The company account for this site is not indexed yet.</p>}
      </form>
    </Panel>
  );
}

/* ------------------------------------------------------- site inspector */

function InspectorPanel({ lots }: { lots: Lot[] }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const waiting = lots.filter((l) => l.status === "REGISTERED" && l.siteQc !== "CLEARED");
  const [v, setV] = useState({ lot: "", kg: "", grade: "", cleared: "yes", where: "" });
  const [files, setFiles] = useState<PickedFile[]>([]);
  return (
    <Panel title="Site QC" icon={IconScale} hint="Re-weigh, check the grade and the seals. Cleared lots can go to an independent inspector.">
      {!waiting.length ? (
        <p className="text-sm text-ink/60">No lots waiting for QC.</p>
      ) : (
        <form
          className="grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const reportHash = await anchor("SITE_QC", { files, data: { lot: v.lot, kg: v.kg, gradePct: v.grade, cleared: v.cleared === "yes" } });
            await send("Record QC", { ...C.siteOps, functionName: "clearLotAtSite", args: [BigInt(v.lot), v.cleared === "yes", kgToGrams(v.kg), Math.round(Number(v.grade) * 100), reportHash, id(v.where || "site")] });
            setFiles([]);
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Sel label="Lot" value={v.lot} onChange={(e) => setV({ ...v, lot: e.target.value })} required options={[["", "Select"], ...waiting.map((l) => [l.id, `#${l.id} · ${humanize(l.mineralName)} · ${fmtGrams(l.quantity)}${l.siteQc ? " · held" : ""}`] as [string, string])]} />
            <Sel label="Result" value={v.cleared} onChange={(e) => setV({ ...v, cleared: e.target.value })} options={[["yes", "Cleared: weight, grade and seals match"], ["no", "Held: send to the auditor"]]} />
            <In label="Scale weight (kg)" value={v.kg} onChange={(e) => setV({ ...v, kg: e.target.value })} required inputMode="decimal" />
            <In label="Measured grade (%)" value={v.grade} onChange={(e) => setV({ ...v, grade: e.target.value })} required inputMode="decimal" />
          </div>
          <In label="Where it was checked" value={v.where} onChange={(e) => setV({ ...v, where: e.target.value })} placeholder="Site store, scale #2" />
          <FilePicker value={files} onChange={setFiles} docType="QcReport" label="QC report" required />
          <div><Go busy={busy === "Record QC"} disabled={!v.lot || !files.length}>Record QC</Go></div>
        </form>
      )}
    </Panel>
  );
}

/* ----------------------------------------------------------------- lots */

function LotsPanel({ lots, isCompany }: { lots: Lot[]; isCompany: boolean }) {
  const [open, setOpen] = useState<{ kind: "list" | "ship"; lot: Lot } | null>(null);
  const { send, busy } = useChain();
  return (
    <Panel title="Lots" icon={IconBox} hint="Every lot of the company, live from the chain. Open a lot for its full passport.">
      {!lots.length ? (
        <p className="text-sm text-ink/60">No lots yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="bg-page text-left text-ink/65">{["Lot", "Quantity", "Site", "Status", "Inspection", "Documents", ""].map((h) => <th key={h} className="px-3 py-2 font-normal">{h}</th>)}</tr></thead>
            <tbody>
              {lots.map((l) => {
                const order = l.orders[0];
                const canInspect = isCompany && l.status === "REGISTERED" && l.siteQc === "CLEARED" && l.currentInspection?.status !== "ASSIGNED";
                const canList = isCompany && l.status === "INSPECTED" && !l.frozen && !l.escrowLocked && !l.listings.length && !order;
                const canShip = isCompany && order && !l.shipments.length && l.custodian?.id === l.owner.id;
                return (
                  <tr key={l.id} className="border-b border-gray-100 align-top last:border-0">
                    <td className="px-3 py-3"><LotLink id={l.id} mineral={l.mineralName} /></td>
                    <td className="px-3">{fmtGrams(l.quantity)}</td>
                    <td className="px-3">{l.site ? `#${l.site.id} · ${l.site.district}` : "—"}</td>
                    <td className="px-3"><span className="flex flex-wrap gap-1"><ChainStatus status={l.status} />{l.siteQc && <ChainStatus status={l.siteQc === "CLEARED" ? "APPROVED" : "PENDING"} />}{l.listings.length > 0 && <ChainStatus status="ACTIVE" />}{order && <StatusBadge tone="info">Sold · order #{order.id}</StatusBadge>}{l.shipments[0] && <ChainStatus status={l.shipments[0].status} />}</span></td>
                    <td className="px-3">{l.currentInspection ? <span className="grid gap-0.5"><ChainStatus status={l.currentInspection.status} /><Addr a={l.currentInspection.inspector.id} /></span> : "—"}</td>
                    <td className="px-3"><EvidenceFiles anchor={l.history[0]?.dataHash} compact /></td>
                    <td className="px-3 py-3">
                      <span className="flex flex-col items-start gap-1.5">
                        {canInspect && <button disabled={!!busy} onClick={() => send("Request inspection", { ...C.inspections, functionName: "requestInspection", args: [BigInt(l.id)] })} className="rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-semibold text-white">Request inspection</button>}
                        {canList && <button onClick={() => setOpen({ kind: "list", lot: l })} className="rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-semibold text-white">List for sale</button>}
                        {canShip && <button onClick={() => setOpen({ kind: "ship", lot: l })} className="rounded-full bg-[#1F5B3A] px-3 py-1.5 text-xs font-semibold text-white">Ship to buyer</button>}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {open?.kind === "list" && <ListForm lot={open.lot} onDone={() => setOpen(null)} />}
      {open?.kind === "ship" && <ShipForm lot={open.lot} onDone={() => setOpen(null)} />}
    </Panel>
  );
}

function ListForm({ lot, onDone }: { lot: Lot; onDone: () => void }) {
  const { send, read, busy } = useChain();
  const anchor = useAnchor();
  const [v, setV] = useState({ model: "PerKilogram", price: "", deliveryDays: "21", expiryDays: "30", terms: "FCA mine site. Buyer collects within the delivery window." });
  return (
    <form
      className="mt-5 grid gap-3 rounded-2xl border border-gray-100 p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const termsHash = await anchor("LISTING_TERMS", { data: { lot: lot.id, terms: v.terms, priceModel: v.model, priceUsd: v.price }, visibility: "PUBLIC" });
        const approved = await read<Address>({ ...C.passport, functionName: "getApproved", args: [BigInt(lot.id)] });
        if (approved.toLowerCase() !== C.escrow.address.toLowerCase()) await send("Approve escrow", { ...C.passport, functionName: "approve", args: [C.escrow.address, BigInt(lot.id)] });
        await send("Create listing", {
          ...C.market,
          functionName: "createListing",
          args: [{ tokenId: BigInt(lot.id), paymentToken: USDC.address, priceCurrency: short32("USD"), priceModel: PriceModel[v.model as keyof typeof PriceModel], price: usd6(v.price), deliveryWindow: Number(v.deliveryDays) * 86_400, expiresAt: daysFromNow(Number(v.expiryDays)), termsHash }],
        });
        onDone();
      }}
    >
      <p className="font-semibold">List lot #{lot.id} · {humanize(lot.mineralName)} · {fmtGrams(lot.quantity)}</p>
      <div className="grid gap-3 sm:grid-cols-4">
        <Sel label="Pricing" value={v.model} onChange={(e) => setV({ ...v, model: e.target.value })} options={[["PerKilogram", "USD per kg"], ["FixedTotal", "USD for the lot"]]} />
        <In label="Price (USD)" value={v.price} onChange={(e) => setV({ ...v, price: e.target.value })} required inputMode="decimal" />
        <In label="Delivery window (days)" value={v.deliveryDays} onChange={(e) => setV({ ...v, deliveryDays: e.target.value })} required inputMode="numeric" />
        <In label="Listing open (days)" value={v.expiryDays} onChange={(e) => setV({ ...v, expiryDays: e.target.value })} required inputMode="numeric" />
      </div>
      <In label="Terms (public, on IPFS)" value={v.terms} onChange={(e) => setV({ ...v, terms: e.target.value })} required />
      <p className="text-xs text-ink/55">Paid in USDC into escrow. Two transactions: approve the escrow on this lot, then list it.</p>
      <div className="flex gap-2"><Go busy={busy === "Approve escrow" || busy === "Create listing"}>List lot</Go><button type="button" onClick={onDone} className="rounded-full border border-gray-200 px-4 text-sm">Cancel</button></div>
    </form>
  );
}

function ShipForm({ lot, onDone }: { lot: Lot; onDone: () => void }) {
  const { send, busy } = useChain();
  const anchor = useAnchor();
  const order = lot.orders[0];
  const [v, setV] = useState({ carrier: "", eta: "", seal: "", route: "" });
  return (
    <form
      className="mt-5 grid gap-3 rounded-2xl border border-gray-100 p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!isAddress(v.carrier)) return;
        const routeHash = await anchor("SHIPMENT_ROUTE", { data: { lot: lot.id, order: order.id, route: v.route, seal: v.seal } });
        await send("Create shipment", { ...C.delivery, functionName: "createShipment", args: [[BigInt(lot.id)], v.carrier, order.buyer.id, dateToUnix(v.eta), id(`SEAL:${v.seal}`), routeHash] });
        onDone();
      }}
    >
      <p className="flex items-center gap-2 font-semibold"><IconTruck className="size-5" /> Ship lot #{lot.id} to the buyer <Addr a={order.buyer.id} /></p>
      <div className="grid gap-3 sm:grid-cols-3">
        <In label="Carrier wallet (TRANSPORTER)" placeholder="0x…" value={v.carrier} onChange={(e) => setV({ ...v, carrier: e.target.value.trim() })} required pattern="^0x[0-9a-fA-F]{40}$" />
        <In label="Expected arrival" type="date" value={v.eta} onChange={(e) => setV({ ...v, eta: e.target.value })} required />
        <In label="Seal number applied" value={v.seal} onChange={(e) => setV({ ...v, seal: e.target.value })} required hint="The carrier and buyer check the same seal" />
      </div>
      <In label="Route / transport permit" value={v.route} onChange={(e) => setV({ ...v, route: e.target.value })} required />
      <div className="flex gap-2"><Go busy={busy === "Create shipment"}>Create shipment</Go><button type="button" onClick={onDone} className="rounded-full border border-gray-200 px-4 text-sm">Cancel</button></div>
      <p className="text-xs text-ink/55">The carrier confirms pickup with the same seal; custody then moves to the carrier, and to the buyer when they confirm delivery.</p>
    </form>
  );
}

