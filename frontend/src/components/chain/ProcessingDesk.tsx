"use client";

// Processing and refining on-chain (LotPassport.processLots). Inspected lots in
// the processor's custody are consumed into new output lots that keep their
// parents on the passport. The owner consents per lot with an ERC-721 approve.

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card, Empty, StatusBadge, toast } from "@/components/ui";
import { TH } from "@/components/widgets";
import { FilePicker, Go, In, Panel, Sel, type PickedFile } from "./ChainUI";
import { useAnchor, useChain } from "./useChain";
import { C, MINERALS, kgToGrams, mineralId, randomId, type MineralName } from "@/lib/chain/contracts";
import { fmtGrams, humanize, shortHex, useSubgraph } from "@/lib/subgraph";
import { isAddress, type Address } from "viem";

type PLot = { id: string; mineralName: string | null; quantity: string; status: string; frozen: boolean; escrowLocked: boolean; owner: { id: string }; custodian: { id: string } | null };
const FIELDS = "id mineralName quantity status frozen escrowLocked owner { id } custodian { id }";

/** Runs a processing batch over the inspected lots in this wallet's custody. */
export function ProcessBatch({ me }: { me: Address }) {
  const { send, read, busy } = useChain();
  const anchor = useAnchor();
  const { data, isLoading, refetch } = useSubgraph<{ lots: PLot[] }>(["processor-lots", me], `query($me: String!) { lots(first: 300, where: { custodian: $me, status: "INSPECTED" }, orderBy: updatedAt, orderDirection: desc) { ${FIELDS} } }`, { me: me.toLowerCase() }, { refetchMs: 15_000 });
  const lots = (data?.lots ?? []).filter((l) => !l.frozen && !l.escrowLocked);
  const [picked, setPicked] = useState<string[]>([]);
  const [outs, setOuts] = useState<{ mineral: string; kg: string }[]>([{ mineral: "TIN", kg: "" }]);
  const [method, setMethod] = useState("");
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [consent, setConsent] = useState<Record<string, boolean>>({});

  const chosen = lots.filter((l) => picked.includes(l.id));
  const owner = chosen[0]?.owner.id;
  const inputG = chosen.reduce((n, l) => n + BigInt(l.quantity), BigInt(0));
  const outputG = outs.reduce((n, o) => n + (Number(o.kg) > 0 ? kgToGrams(o.kg) : BigInt(0)), BigInt(0));

  // Whether the owner of each lot lets this wallet process it (approve / approval for all, or same company).
  const key = lots.map((l) => l.id).join();
  useEffect(() => {
    if (!key) return;
    let live = true;
    Promise.all(
      lots.map(async (l) => {
        if (l.owner.id.toLowerCase() === me.toLowerCase()) return true;
        const [approved, all, same] = await Promise.all([
          read<Address>({ ...C.passport, functionName: "getApproved", args: [BigInt(l.id)] }),
          read<boolean>({ ...C.passport, functionName: "isApprovedForAll", args: [l.owner.id, me] }),
          read<boolean>({ ...C.registry, functionName: "sameOrg", args: [l.owner.id, me] }),
        ]);
        return approved.toLowerCase() === me.toLowerCase() || all || same;
      }),
    )
      .then((r) => live && setConsent(Object.fromEntries(lots.map((l, i) => [l.id, r[i]]))))
      .catch(() => {});
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the lot ids
  }, [key, me, read]);

  const toggle = (l: PLot) => {
    if (owner && l.owner.id !== owner && !picked.includes(l.id)) return toast("One batch takes lots of a single owner", "error");
    setPicked((p) => (p.includes(l.id) ? p.filter((x) => x !== l.id) : [...p, l.id]));
  };
  const blocked = chosen.find((l) => consent[l.id] === false);

  return (
    <div className="grid gap-5">
      <Card className="pt-5">
        <h2 className="px-5 text-lg font-semibold">Inspected lots in your custody</h2>
        <p className="mt-1 px-5 text-sm text-ink/65">Pick the inputs of one batch (same owner). The owner must have allowed you to process each lot.</p>
        {isLoading ? <p className="px-5 py-6 text-sm text-ink/60">Reading lots…</p> : lots.length === 0 ? <div className="px-5 pb-5"><Empty>No inspected lot in your custody. Lots arrive by custody handover (Inventory).</Empty></div> : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[15px]">
              <TH cols={["", "Lot", "Quantity", "Owner", "Owner consent"]} />
              <tbody>
                {lots.map((l) => (
                  <tr key={l.id} className="border-t border-gray-100">
                    <td className="px-3 py-3"><input type="checkbox" checked={picked.includes(l.id)} onChange={() => toggle(l)} aria-label={`Use lot ${l.id}`} /></td>
                    <td className="px-3 py-3"><Link href={`/explorer/lot/${l.id}`} className="font-medium hover:underline">Lot #{l.id}</Link><span className="block text-xs text-ink/60">{humanize(l.mineralName ?? "—")}</span></td>
                    <td className="px-3 py-3">{fmtGrams(l.quantity)}</td>
                    <td className="px-3 py-3 font-mono text-xs">{shortHex(l.owner.id)}</td>
                    <td className="px-3 py-3">{consent[l.id] === undefined ? <span className="text-sm text-ink/50">checking…</span> : <StatusBadge tone={consent[l.id] ? "success" : "danger"}>{consent[l.id] ? "Allowed" : "Not allowed yet"}</StatusBadge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="h-5" />
      </Card>

      <Panel title="Run a processing batch" hint="The inputs are consumed; each output becomes a new lot owned by the same owner, in your custody, with the inputs as its parents. Output cannot exceed input.">
        <form
          className="grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!chosen.length) return toast("Pick at least one input lot", "error");
            if (outputG === BigInt(0) || outputG > inputG) return toast("Total output must be above zero and at most the input", "error");
            const processHash = await anchor("PROCESSING_BATCH", { files, data: { inputs: picked, outputs: outs, method } });
            const outputs = outs.filter((o) => Number(o.kg) > 0).map((o) => ({ lotId: randomId(), mineralType: mineralId(o.mineral as MineralName), quantity: kgToGrams(o.kg), docsHash: processHash }));
            await send("Process lots", { ...C.passport, functionName: "processLots", args: [picked.map((x) => BigInt(x)), outputs, processHash] });
            setPicked([]);
            setOuts([{ mineral: "TIN", kg: "" }]);
            setFiles([]);
            void refetch();
          }}
        >
          <p className="text-sm text-ink/70">Inputs: {chosen.length ? chosen.map((l) => `#${l.id}`).join(", ") : "none picked"} · {fmtGrams(inputG.toString())} in · {fmtGrams(outputG.toString())} out</p>
          {outs.map((o, i) => (
            <div key={i} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <Sel label={`Output ${i + 1}`} value={o.mineral} onChange={(e) => setOuts(outs.map((x, j) => (j === i ? { ...x, mineral: e.target.value } : x)))} options={MINERALS.map((m) => [m, humanize(m)] as [string, string])} />
              <In label="Quantity (kg)" value={o.kg} onChange={(e) => setOuts(outs.map((x, j) => (j === i ? { ...x, kg: e.target.value } : x)))} inputMode="decimal" required />
              {outs.length > 1 && <button type="button" onClick={() => setOuts(outs.filter((_, j) => j !== i))} className="mb-1 text-sm text-danger underline">Remove</button>}
            </div>
          ))}
          <div><button type="button" onClick={() => setOuts([...outs, { mineral: "TIN", kg: "" }])} className="text-sm text-[#1F5B3A] underline">Add an output</button></div>
          <In label="Process" value={method} onChange={(e) => setMethod(e.target.value)} required placeholder="Smelting, 1 280 °C, batch SM-2026-114" />
          <FilePicker value={files} onChange={setFiles} docType="ProcessReport" label="Process report and assays" required />
          {blocked && <p className="text-sm text-danger">Lot #{blocked.id}: its owner has not allowed you to process it yet.</p>}
          <div><Go busy={busy === "Process lots"} disabled={!chosen.length || !files.length || !!blocked}>Process lots</Go></div>
        </form>
      </Panel>
    </div>
  );
}

/** For a lot owner: allow a processor or refinery to process one of your lots. */
export function AllowProcessor({ me }: { me: Address }) {
  const { send, busy } = useChain();
  const { data } = useSubgraph<{ lots: PLot[] }>(["owned-processable", me], `query($me: String!) { lots(first: 300, where: { owner: $me, status: "INSPECTED" }, orderBy: updatedAt, orderDirection: desc) { ${FIELDS} } }`, { me: me.toLowerCase() }, { refetchMs: 20_000 });
  const [v, setV] = useState({ lot: "", to: "" });
  const lots = data?.lots ?? [];
  return (
    <Panel title="Allow a processor" hint="Lets one processor or refinery process one of your inspected lots (ERC-721 approve). Hand the lot over to them as well; the outputs stay yours.">
      <form
        className="grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!isAddress(v.to)) return toast("Enter the processor's wallet", "error");
          await send(`Allow processing of lot #${v.lot}`, { ...C.passport, functionName: "approve", args: [v.to, BigInt(v.lot)] });
        }}
      >
        <Sel label="Your lot" value={v.lot} onChange={(e) => setV({ ...v, lot: e.target.value })} required options={[["", lots.length ? "Select" : "No inspected lot you own"], ...lots.map((l) => [l.id, `#${l.id} · ${humanize(l.mineralName ?? "—")} · ${fmtGrams(l.quantity)}`] as [string, string])]} />
        <In label="Processor wallet" placeholder="0x…" value={v.to} onChange={(e) => setV({ ...v, to: e.target.value.trim() })} required pattern="^0x[0-9a-fA-F]{40}$" />
        <div><Go busy={busy === `Allow processing of lot #${v.lot}`} disabled={!v.lot}>Allow</Go></div>
      </form>
    </Panel>
  );
}
