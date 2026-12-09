import { Injectable, Logger, Optional } from '@nestjs/common';
import { ChainService } from '../web3/chain/chain.service.js';

/**
 * Who may read an evidence bundle tied to a lot, by what the bundle proves.
 *
 *   disclosure  what a buyer needs to judge a lot: registration documents, site
 *               QC, inspection reports, assays and certificates, listing terms,
 *               splits, processing records, audits of the lot. Readable by any
 *               licensed buyer (BUYER, REFINERY, PROCESSOR) and by the lot's
 *               parties.
 *   custody     the chain of custody: handovers, checkpoints, shipments,
 *               customs, holds, disputes and regulatory decisions on the lot.
 *               Readable by the lot's parties (owner, custodian, the buyer in
 *               escrow, the party a handover is pending to).
 *   private     everything else, i.e. the company's own records: licences,
 *               site surveys and reports, extraction, staff, payroll, contracts,
 *               loans and insurance. Only the uploader, their company and
 *               oversight. Unknown kinds are private.
 */
export type DisclosureClass = 'disclosure' | 'custody' | 'private';

const DISCLOSURE = new Set([
  'LOT_REGISTRATION',
  'LOT_DOCUMENT',
  'SITE_QC',
  'INSPECTION_REPORT',
  'ASSAY_CERTIFICATE',
  'CERTIFICATE',
  'LISTING_TERMS',
  'LOT_SPLIT',
  'PROCESSING_BATCH',
  'LOT_AUDIT',
  'ORACLE_REPORT',
  'LOT_REBASELINE',
  'EVENT_CORRECTION',
]);

const CUSTODY = new Set([
  'CUSTODY_HANDOVER',
  'CUSTODY_RECEIPT',
  'CUSTODY_CANCELLATION',
  'PICKUP',
  'ARRIVAL',
  'TRANSIT_CHECKPOINT',
  'DELIVERY_RECEIPT',
  'ETA_CHANGE',
  'ROUTE_DEVIATION',
  'TAG_REPLACEMENT',
  'ORDER_DISPUTE',
  'OFFER_TERMS',
  'HOLD_RESOLUTION',
]);
const CUSTODY_PREFIXES = ['CHECKPOINT_', 'CUSTOMS_', 'SHIPMENT_', 'LOT_'];

export function disclosureClass(kind: string): DisclosureClass {
  const k = kind.toUpperCase();
  if (DISCLOSURE.has(k)) return 'disclosure';
  if (CUSTODY.has(k) || CUSTODY_PREFIXES.some((p) => k.startsWith(p)))
    return 'custody';
  return 'private';
}

const DEFAULT_SUBGRAPH =
  'https://api.studio.thegraph.com/query/1765178/mine-net/v0.0.2';

const LOTS_OF_HASH = `query($h: Bytes!) {
  passportEntries(first: 20, where: { dataHash: $h }) { lot { id } }
  flagsE: lotFlags(first: 20, where: { evidenceHash: $h }) { lot { id } }
  flagsR: lotFlags(first: 20, where: { resolutionHash: $h }) { lot { id } }
  listings(first: 20, where: { termsHash: $h }) { lot { id } }
  certificates(first: 20, where: { docHash: $h }) { lot { id } }
  checkpointRecordeds(first: 20, where: { evidenceHash: $h }) { tokenId }
  lotQcRecordeds(first: 20, where: { reportHash: $h }) { tokenId }
  lotSplits(first: 20, where: { splitHash: $h }) { parentId }
  podS: shipments(first: 20, where: { podHash: $h }) { lots { id } }
  routeS: shipments(first: 20, where: { routeHash: $h }) { lots { id } }
  cancelS: shipments(first: 20, where: { cancelReasonHash: $h }) { lots { id } }
  pickups: shipmentPickedUps(first: 20, where: { evidenceHash: $h }) { shipmentId }
  arrivals: shipmentArriveds(first: 20, where: { evidenceHash: $h }) { shipmentId }
  transit: deliveryManagerCheckpointRecordeds(first: 20, where: { dataHash: $h }) { shipmentId }
}`;

type Row = {
  lot?: { id: string };
  lots?: { id: string }[];
  tokenId?: string;
  parentId?: string;
  shipmentId?: string;
};

const ZERO = '0x0000000000000000000000000000000000000000';

/**
 * Links evidence to lots through the chain (the subgraph: where the anchor
 * was used) and decides who is a party to a lot (contract reads), so access
 * follows on-chain ownership and custody rather than the API's own records.
 */
@Injectable()
export class LotLinks {
  private readonly logger = new Logger(LotLinks.name);
  private readonly cache = new Map<string, { at: number; lots: string[] }>();

  constructor(@Optional() private readonly chain?: ChainService) {}

  private get url() {
    return process.env.SUBGRAPH_URL || DEFAULT_SUBGRAPH;
  }

  private async query<T>(query: string, variables: Record<string, unknown>) {
    const res = await fetch(this.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(8_000),
    });
    const body = (await res.json()) as { data?: T; errors?: unknown[] };
    if (!res.ok || body.errors?.length || !body.data)
      throw new Error(`subgraph ${res.status}`);
    return body.data;
  }

  /** Token ids of the lots an anchor was recorded against on-chain. */
  async lotsOfAnchor(anchor: string): Promise<string[]> {
    const key = anchor.toLowerCase();
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < 60_000) return hit.lots;
    try {
      const data = await this.query<Record<string, Row[]>>(LOTS_OF_HASH, {
        h: key,
      });
      const lots = new Set<string>();
      const shipments = new Set<string>();
      for (const rows of Object.values(data)) {
        for (const r of rows) {
          if (r.lot) lots.add(r.lot.id);
          r.lots?.forEach((l) => lots.add(l.id));
          if (r.tokenId) lots.add(r.tokenId);
          if (r.parentId) lots.add(r.parentId);
          if (r.shipmentId) shipments.add(r.shipmentId);
        }
      }
      if (shipments.size) {
        const s = await this.query<{ shipments: { lots: { id: string }[] }[] }>(
          `query($ids: [ID!]!) { shipments(where: { id_in: $ids }) { lots { id } } }`,
          { ids: [...shipments] },
        );
        s.shipments.forEach((x) => x.lots.forEach((l) => lots.add(l.id)));
      }
      const out = [...lots];
      this.cache.set(key, { at: Date.now(), lots: out });
      return out;
    } catch (e) {
      this.logger.warn(
        `Could not link ${key} to a lot: ${(e as Error).message}`,
      );
      return [];
    }
  }

  /** Whether `wallet` owns, holds, is buying, or is being handed one of the lots. */
  async isParty(wallet: string, tokenIds: string[]): Promise<boolean> {
    if (!this.chain) return false;
    const me = wallet.toLowerCase();
    for (const id of tokenIds) {
      try {
        const [owner, lot, pending, orderId] = await Promise.all([
          this.chain.read('LotPassport', 'ownerOf', [id]) as Promise<string>,
          this.chain.read('LotPassport', 'getLot', [id]) as Promise<{
            custodian: string;
          }>,
          this.chain.read('LotPassport', 'pendingCustody', [id]) as Promise<{
            to: string;
          }>,
          this.chain.read('EscrowManager', 'activeOrderOf', [id]) as Promise<
            string | number
          >,
        ]);
        if (
          [owner, lot.custodian, pending.to].some(
            (a) => a?.toLowerCase() === me,
          )
        )
          return true;
        if (orderId && String(orderId) !== '0') {
          const order = (await this.chain.read('EscrowManager', 'getOrder', [
            String(orderId),
          ])) as { buyer: string };
          if (order.buyer?.toLowerCase() === me && order.buyer !== ZERO)
            return true;
        }
      } catch (e) {
        this.logger.warn(
          `Could not read parties of lot ${id}: ${(e as Error).message}`,
        );
      }
    }
    return false;
  }

  /** Whether two wallets belong to the same registered company on-chain. */
  async sameCompany(a: string, b: string): Promise<boolean> {
    if (!this.chain || a.toLowerCase() === b.toLowerCase()) return false;
    try {
      return (
        (await this.chain.read('MineNetRegistry', 'sameOrg', [a, b])) === true
      );
    } catch {
      return false;
    }
  }
}
