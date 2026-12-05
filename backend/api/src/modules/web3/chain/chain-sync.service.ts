import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { Hex, Log } from 'viem';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { type DecodedEvent, ChainService } from './chain.service.js';
import { jsonSafe } from './encoding.js';

/** PassportLib.EventType (uint8) -> the backend's LotEvent.eventType names. */
export const PASSPORT_EVENT_TYPES = [
  'REGISTERED',
  'DOCUMENT_ADDED',
  'INSPECTED',
  'OWNERSHIP_TRANSFERRED',
  'CUSTODY_INITIATED',
  'CUSTODY_CONFIRMED',
  'CUSTODY_CANCELLED',
  'PROCESSING_INPUT',
  'PROCESSING_OUTPUT',
  'FLAG_RAISED',
  'FLAG_RESOLVED',
  'FROZEN',
  'UNFROZEN',
  'CORRECTION',
  'FINANCED',
  'LIEN_RELEASED',
  'INSURED',
] as const;

const BYTES32 = /^0x[0-9a-fA-F]{64}$/;
const CURSOR = 'nest:all-contracts';

function collectBytes32(value: unknown, out: Set<string>) {
  if (typeof value === 'string' && BYTES32.test(value))
    out.add(value.toLowerCase());
  else if (Array.isArray(value)) value.forEach((v) => collectBytes32(v, out));
  else if (value && typeof value === 'object')
    Object.values(value).forEach((v) => collectBytes32(v, out));
}

export type SyncSummary = {
  events: number;
  evidenceAnchored: string[];
  lotsLinked: string[];
  sitesLinked: string[];
  passportEventsConfirmed: number;
  passportEventsImported: number;
};

@Injectable()
export class ChainSyncService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ChainSyncService.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly chain: ChainService,
  ) {}

  onModuleInit() {
    if (process.env.CHAIN_INDEXER_ENABLED !== 'true') return;
    const every = Number(process.env.CHAIN_INDEXER_INTERVAL_MS ?? 15_000);
    this.logger.log(`Chain indexer on (every ${every} ms)`);
    this.timer = setInterval(() => void this.tick(), every);
    void this.tick();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  /** Records a user-submitted transaction right away instead of waiting for the indexer. */
  async recordTransaction(txHash: Hex) {
    const { receipt, call, events } =
      await this.chain.inspectTransaction(txHash);
    const summary = await this.apply(events, call?.function ?? null);
    return {
      txHash,
      status: receipt.status,
      blockNumber: receipt.blockNumber.toString(),
      from: receipt.from,
      to: receipt.to,
      call,
      ...summary,
      decoded: events.map((e) => jsonSafe({ ...e, txHash: undefined })),
    };
  }

  /** Persists decoded events and links them back to Web2 records. Idempotent. */
  async apply(
    events: DecodedEvent[],
    calledFunction: string | null = null,
  ): Promise<SyncSummary> {
    const summary: SyncSummary = {
      events: events.length,
      evidenceAnchored: [],
      lotsLinked: [],
      sitesLinked: [],
      passportEventsConfirmed: 0,
      passportEventsImported: 0,
    };
    if (events.length === 0) return summary;

    await this.prisma.chainEvent.createMany({
      data: events.map((e) => ({
        chainId: this.chain.chainId,
        contractName: e.contractName,
        contractAddress: e.contractAddress,
        eventName: e.eventName,
        blockNumber: e.blockNumber,
        txHash: e.txHash,
        logIndex: e.logIndex,
        args: jsonSafe(e.args) as Prisma.InputJsonValue,
      })),
      skipDuplicates: true,
    });

    // Pass 1: identities (token ids, site ids) so later events can find their records.
    for (const e of events) {
      if (e.contractName === 'LotPassport' && e.eventName === 'LotRegistered') {
        const lotId = String(e.args.lotId).toLowerCase();
        const res = await this.prisma.mineralLot.updateMany({
          where: {
            lotIdBytes32: { equals: lotId, mode: 'insensitive' },
            tokenId: null,
          },
          data: { tokenId: e.args.tokenId as bigint },
        });
        if (res.count) summary.lotsLinked.push(lotId);
      }
      if (
        e.contractName === 'MineSiteRegistry' &&
        e.eventName === 'SiteRegistered'
      ) {
        const siteRef = String(e.args.siteRef).toLowerCase();
        const res = await this.prisma.mineSite.updateMany({
          where: {
            siteRefBytes32: { equals: siteRef, mode: 'insensitive' },
            chainSiteId: null,
          },
          data: { chainSiteId: e.args.siteId as bigint },
        });
        if (res.count) summary.sitesLinked.push(siteRef);
      }
    }

    // Pass 2: evidence anchors and passport timeline.
    for (const e of events) {
      const hashes = new Set<string>();
      collectBytes32(e.args, hashes);
      if (hashes.size) {
        const pending = await this.prisma.evidence.findMany({
          where: { anchorHash: { in: [...hashes] }, anchoredTxHash: null },
          select: { id: true, anchorHash: true },
        });
        for (const ev of pending) {
          await this.prisma.evidence.update({
            where: { id: ev.id },
            data: {
              anchoredTxHash: e.txHash,
              anchoredContract: e.contractName,
              anchoredFunction: calledFunction,
              anchoredEvent: e.eventName,
              anchoredBlock: e.blockNumber,
              anchoredAt: new Date(),
            },
          });
          summary.evidenceAnchored.push(ev.anchorHash);
        }
      }

      if (
        e.contractName === 'LotPassport' &&
        e.eventName === 'PassportEventRecorded'
      ) {
        const result = await this.syncPassportEvent(e);
        if (result === 'confirmed') summary.passportEventsConfirmed++;
        if (result === 'imported') summary.passportEventsImported++;
      }
    }
    return summary;
  }

  /**
   * A passport event on-chain either confirms the matching Web2 LotEvent (same
   * lot, same dataHash, no tx yet) or is imported as a new timeline entry.
   */
  private async syncPassportEvent(
    e: DecodedEvent,
  ): Promise<'confirmed' | 'imported' | 'skipped'> {
    const lot = await this.prisma.mineralLot.findUnique({
      where: { tokenId: e.args.tokenId as bigint },
      select: { id: true },
    });
    if (!lot) return 'skipped';
    const dataHash = String(e.args.dataHash).toLowerCase();

    const already = await this.prisma.lotEvent.findFirst({
      where: {
        lotId: lot.id,
        txHash: e.txHash,
        dataHash: { equals: dataHash, mode: 'insensitive' },
      },
      select: { id: true },
    });
    if (already) return 'skipped';

    const match = await this.prisma.lotEvent.findFirst({
      where: {
        lotId: lot.id,
        txHash: null,
        dataHash: { equals: dataHash, mode: 'insensitive' },
      },
      orderBy: { occurredAt: 'desc' },
      select: { id: true },
    });
    if (match) {
      await this.prisma.lotEvent.update({
        where: { id: match.id },
        data: { txHash: e.txHash, blockNumber: e.blockNumber },
      });
      return 'confirmed';
    }

    const typeIndex = Number(e.args.eventType);
    await this.prisma.lotEvent.create({
      data: {
        lotId: lot.id,
        eventType:
          PASSPORT_EVENT_TYPES[typeIndex] ?? `CHAIN_EVENT_${typeIndex}`,
        actorWallet: String(e.args.actor),
        counterparty:
          e.args.counterparty &&
          e.args.counterparty !== '0x0000000000000000000000000000000000000000'
            ? String(e.args.counterparty)
            : null,
        dataHash,
        txHash: e.txHash,
        blockNumber: e.blockNumber,
        detail: `Recorded on-chain (LotPassport event #${String(e.args.index)})`,
      },
    });
    return 'imported';
  }

  /** Block range per eth_getLogs; shrinks to the provider's limit on the first refusal. */
  private batch = BigInt(process.env.CHAIN_INDEXER_BATCH ?? 2000);

  private async getLogsAdaptive(
    address: `0x${string}`[],
    from: bigint,
    to: bigint,
  ) {
    for (;;) {
      try {
        return await this.chain.client.getLogs({
          address,
          fromBlock: from,
          toBlock: to,
        });
      } catch (e) {
        const text = `${(e as { details?: string }).details ?? ''} ${(e as Error).message}`;
        const limit =
          /limited to a (\d+)/i.exec(text) ?? /block range.*?(\d+)/i.exec(text);
        const next = limit ? BigInt(limit[1]) : (to - from + 1n) / 2n;
        if (next < 1n || next >= to - from + 1n) throw e;
        this.batch = next;
        this.logger.log(`RPC limits eth_getLogs; using ${next}-block ranges`);
        to = from + next - 1n;
      }
    }
  }

  /**
   * One indexer step: pull confirmed logs for every MineNet contract since the
   * cursor. At most CHAIN_INDEXER_MAX_RANGES ranges per step, so catching up
   * on a range-limited public RPC happens over several steps.
   */
  async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const d = this.chain.deployment;
      const confirmations = BigInt(
        process.env.CHAIN_INDEXER_CONFIRMATIONS ?? 3,
      );
      const maxRanges = Number(process.env.CHAIN_INDEXER_MAX_RANGES ?? 25);
      const head = (await this.chain.blockNumber()) - confirmations;
      const addresses = [...d.byName.values()].map((c) => c.address);

      const cursor = await this.prisma.indexerCursor.findUnique({
        where: { contractName: CURSOR },
      });
      let from =
        cursor && cursor.chainId === d.chainId
          ? cursor.lastBlock + 1n
          : BigInt(d.startBlock);

      for (let i = 0; i < maxRanges && from <= head; i++) {
        let to = from + this.batch - 1n > head ? head : from + this.batch - 1n;
        const logs = await this.getLogsAdaptive(addresses, from, to);
        to = from + this.batch - 1n < to ? from + this.batch - 1n : to;
        const summary = await this.apply(this.chain.decodeLogs(logs as Log[]));
        await this.prisma.indexerCursor.upsert({
          where: { contractName: CURSOR },
          create: {
            contractName: CURSOR,
            contractAddress: 'all',
            chainId: d.chainId,
            lastBlock: to,
          },
          update: { chainId: d.chainId, lastBlock: to },
        });
        if (summary.events) {
          this.logger.log(
            `Indexed blocks ${from}-${to}: ${summary.events} events`,
          );
        }
        from = to + 1n;
      }
    } catch (e) {
      this.logger.warn(`Indexer step failed: ${(e as Error).message}`);
    } finally {
      this.running = false;
    }
  }
}
