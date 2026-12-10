import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  type Document,
  DocumentAccessAction,
  type Evidence,
  Prisma,
  StorageVisibility,
} from '@prisma/client';
import { type Hex, isHex } from 'viem';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ChainSyncService } from '../web3/chain/chain-sync.service.js';
import { ChainService } from '../web3/chain/chain.service.js';
import {
  cidToBytes32,
  digestToRawCid,
  parseCid,
  sha256Hex,
} from '../web3/ipfs/cid.js';
import { IpfsService } from '../web3/ipfs/ipfs.service.js';
import {
  type AccessContext,
  DocumentAccessService,
  documentTarget,
  evidenceTarget,
  fileInEvidenceTarget,
} from './document-access.service.js';
import { DocumentStorageService } from './document-storage.service.js';

export const MANIFEST_SCHEMA = 'minenet.evidence/v1';

export type CreateEvidenceInput = {
  kind: string;
  documentIds?: string[];
  data?: Record<string, unknown>;
  visibility?: StorageVisibility;
  lotId?: string;
  organizationId?: string;
  createdBy?: string;
  /** User.id of the signed-in creator (access control). */
  createdById?: string | null;
};

/** JSON with keys sorted at every level, so the same manifest always hashes the same. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value as object)
      .sort()
      .filter((k) => (value as Record<string, unknown>)[k] !== undefined)
      .map(
        (k) =>
          `${JSON.stringify(k)}:${canonicalJson((value as Record<string, unknown>)[k])}`,
      )
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

/**
 * Evidence bundles: the bridge between Web2 records, IPFS and the contracts.
 *
 * Every contract call that takes a `bytes32 …Hash` (docsHash, reportHash,
 * evidenceHash, termsHash, reasonHash, podHash, …) gets an evidence manifest:
 * a canonical JSON listing the files (by IPFS CID + plaintext hashes) and/or
 * structured data. The manifest is pinned as one raw IPFS block, so
 *
 *     anchorHash (bytes32 on-chain) = sha256(manifest) = digest of its CIDv1
 *
 * and anyone reading the chain can rebuild the CID, fetch the manifest from
 * any gateway, check its hash, and then check every file listed in it.
 */
@Injectable()
export class EvidenceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: DocumentStorageService,
    private readonly ipfs: IpfsService,
    private readonly chain: ChainService,
    private readonly chainSync: ChainSyncService,
    private readonly access: DocumentAccessService,
  ) {}

  /**
   * POST /evidence: like create(), for a signed-in user. They may only bundle
   * for their own organisation / lots, and only documents they can read
   * (otherwise a bundle would leak other files' CIDs and hashes).
   */
  async createAs(input: CreateEvidenceInput, ctx: AccessContext) {
    const actor = await this.access.actor(ctx);
    await this.access.assertCanAttach(actor, input);
    const ids = [...new Set(input.documentIds ?? [])];
    if (ids.length) {
      const docs = await this.prisma.document.findMany({
        where: { id: { in: ids } },
      });
      if (docs.length !== ids.length) {
        const found = new Set(docs.map((d) => d.id));
        throw new NotFoundException(
          `Unknown document(s): ${ids.filter((i) => !found.has(i)).join(', ')}`,
        );
      }
      for (const doc of docs) {
        if (!(await this.access.readReason(actor, documentTarget(doc)))) {
          throw new ForbiddenException(
            `You do not have access to document ${doc.id}`,
          );
        }
      }
    }
    return this.create({
      ...input,
      organizationId:
        input.organizationId ??
        (actor.userId ? (actor.organizationId ?? undefined) : undefined),
      // The signed-in wallet is who stored it; a client-sent name never overrides it.
      createdBy: actor.wallet ?? input.createdBy,
      createdById: actor.userId,
    });
  }

  private chainIdOrNull(): number | null {
    try {
      return this.chain.chainId;
    } catch {
      return null;
    }
  }

  private fileEntry(doc: Document, visibility: StorageVisibility) {
    return {
      docType: doc.docType,
      // Names can carry personal data; they're only published for PUBLIC bundles.
      name: visibility === StorageVisibility.PUBLIC ? doc.fileName : undefined,
      mimeType: doc.mimeType,
      size: doc.sizeBytes,
      sha256: doc.sha256Hash,
      keccak256: doc.keccak256Hash ?? undefined,
      cid: doc.cid,
      encryption: doc.encrypted ? 'AES-256-GCM/envelope-v1' : null,
    };
  }

  async create(input: CreateEvidenceInput): Promise<Evidence> {
    const visibility = input.visibility ?? StorageVisibility.PRIVATE;
    const ids = [...new Set(input.documentIds ?? [])];
    if (!ids.length && !input.data) {
      throw new BadRequestException('Evidence needs documentIds and/or data');
    }

    let lotRef: {
      lotIdBytes32: string | null;
      tokenId: bigint | null;
      organizationId: string;
    } | null = null;
    if (input.lotId) {
      lotRef = await this.prisma.mineralLot.findUnique({
        where: { id: input.lotId },
        select: { lotIdBytes32: true, tokenId: true, organizationId: true },
      });
      if (!lotRef)
        throw new NotFoundException(`Mineral lot ${input.lotId} not found`);
    }
    const orgId = input.organizationId ?? lotRef?.organizationId;
    const org = orgId
      ? await this.prisma.organization.findUnique({
          where: { id: orgId },
          select: { orgIdBytes32: true },
        })
      : null;

    const docs = await this.prisma.document.findMany({
      where: { id: { in: ids } },
    });
    const missing = ids.filter((id) => !docs.some((d) => d.id === id));
    if (missing.length)
      throw new NotFoundException(`Documents not found: ${missing.join(', ')}`);
    if (
      visibility === StorageVisibility.PUBLIC &&
      docs.some((d) => d.encrypted)
    ) {
      throw new BadRequestException(
        'A PUBLIC bundle can only list PUBLIC (unencrypted) documents',
      );
    }
    const pinnedDocs = await Promise.all(
      ids.map((id) =>
        this.storage.ensurePinned(docs.find((d) => d.id === id)!),
      ),
    );

    // Private structured data is encrypted and pinned like a file.
    let dataEntry: unknown;
    const documentIds = [...ids];
    if (input.data && visibility === StorageVisibility.PRIVATE) {
      const dataDoc = await this.storage.store({
        buffer: Buffer.from(canonicalJson(input.data)),
        fileName: `${input.kind.toLowerCase()}-data.json`,
        mimeType: 'application/json',
        docType: 'EvidenceData',
        uploadedBy: input.createdBy ?? 'system',
        uploadedById: input.createdById,
        visibility,
        organizationId: orgId,
        lotId: input.lotId,
      });
      documentIds.push(dataDoc.id);
      dataEntry = this.fileEntry(dataDoc, visibility);
    }

    const manifest = {
      schema: MANIFEST_SCHEMA,
      kind: input.kind,
      chainId: this.chainIdOrNull(),
      visibility,
      subject: {
        lotId: lotRef?.lotIdBytes32 ?? undefined,
        tokenId: lotRef?.tokenId?.toString(),
        orgId: org?.orgIdBytes32 ?? undefined,
      },
      files: pinnedDocs.map((d) => this.fileEntry(d, visibility)),
      data: visibility === StorageVisibility.PUBLIC ? input.data : undefined,
      dataFile: dataEntry,
      createdAt: new Date().toISOString(),
      nonce: `0x${randomBytes(16).toString('hex')}`,
    };
    const bytes = Buffer.from(canonicalJson(manifest));
    const { cid, providerCid } = await this.ipfs.pinRawBlock(
      bytes,
      `${input.kind}.manifest.json`,
    );

    return this.prisma.evidence.create({
      data: {
        anchorHash: sha256Hex(bytes),
        manifestCid: cid,
        providerCid: providerCid !== cid ? providerCid : null,
        kind: input.kind,
        visibility,
        manifest: JSON.parse(canonicalJson(manifest)) as Prisma.InputJsonValue,
        documentIds,
        organizationId: orgId,
        lotId: input.lotId,
        createdBy: input.createdBy,
        createdById: input.createdById,
      },
    });
  }

  /** Accepts a bytes32 anchor (as read from a contract) or a CID. */
  private normalise(ref: string): { anchor: Hex | null; cid: string | null } {
    if (isHex(ref) && ref.length === 66) {
      return {
        anchor: ref.toLowerCase() as Hex,
        cid: digestToRawCid(ref as Hex),
      };
    }
    const parsed = parseCid(ref);
    if (parsed) {
      return {
        anchor: parsed.codec === 'raw' ? cidToBytes32(ref) : null,
        cid: ref,
      };
    }
    throw new BadRequestException(
      'Expected a bytes32 hash (0x + 64 hex) or a base32 CIDv1',
    );
  }

  /**
   * Public verification: resolves an on-chain hash to its manifest on IPFS,
   * re-checks the hash, and reports whether it was seen on-chain. Hashes made
   * under the old convention (keccak256 of a single file) resolve to that file.
   */
  async resolve(ref: string) {
    const { anchor, cid } = this.normalise(ref);
    const evidence = anchor
      ? await this.prisma.evidence.findUnique({ where: { anchorHash: anchor } })
      : await this.prisma.evidence.findFirst({
          where: { OR: [{ manifestCid: cid! }, { providerCid: cid! }] },
        });

    let manifest: unknown = null;
    let source: 'ipfs' | 'database' | null = null;
    let ipfsError: string | null = null;
    const fetchCid = evidence?.providerCid ?? cid;
    if (fetchCid) {
      try {
        const bytes = await this.ipfs.fetch(fetchCid);
        if (!anchor || sha256Hex(bytes) === anchor) {
          manifest = JSON.parse(bytes.toString('utf8'));
          source = 'ipfs';
        }
      } catch (e) {
        ipfsError = (e as Error).message;
      }
    }
    if (!manifest && evidence) {
      manifest = evidence.manifest;
      source = 'database';
    }
    const verified = Boolean(
      manifest &&
      anchor &&
      sha256Hex(Buffer.from(canonicalJson(manifest))) === anchor,
    );

    const legacyDocs = anchor
      ? await this.prisma.document.findMany({
          where: { OR: [{ keccak256Hash: anchor }, { sha256Hash: anchor }] },
          select: {
            id: true,
            docType: true,
            fileName: true,
            sha256Hash: true,
            keccak256Hash: true,
            cid: true,
            createdAt: true,
          },
        })
      : [];

    if (!manifest && !legacyDocs.length) {
      throw new NotFoundException(
        `Nothing is stored under ${ref}${ipfsError ? ` (${ipfsError})` : ''}`,
      );
    }

    return {
      anchorHash: anchor,
      cid: evidence?.manifestCid ?? cid,
      gatewayUrl: fetchCid ? this.ipfs.gatewayUrl(fetchCid) : null,
      verified,
      source,
      manifest,
      evidenceId: evidence?.id ?? null,
      onChain: evidence?.anchoredTxHash
        ? {
            txHash: evidence.anchoredTxHash,
            contract: evidence.anchoredContract,
            function: evidence.anchoredFunction,
            event: evidence.anchoredEvent,
            blockNumber: evidence.anchoredBlock?.toString() ?? null,
            seenAt: evidence.anchoredAt,
          }
        : null,
      fileHashMatches: legacyDocs,
    };
  }

  async findOne(id: string, ctx: AccessContext) {
    const e = await this.prisma.evidence.findUnique({ where: { id } });
    if (!e) throw new NotFoundException(`Evidence ${id} not found`);
    const actor = await this.access.actor(ctx);
    if (!(await this.access.readReason(actor, evidenceTarget(e)))) {
      throw new ForbiddenException('You do not have access to this evidence');
    }
    return e;
  }

  /** Lists only bundles the actor could open. */
  async findAll(
    filters: {
      lotId?: string;
      organizationId?: string;
      kind?: string;
      anchored?: boolean;
    },
    ctx: AccessContext,
  ) {
    const readable = await this.access.readableEvidenceWhere(
      await this.access.actor(ctx),
    );
    return this.prisma.evidence.findMany({
      where: {
        AND: readable ? [readable] : [],
        lotId: filters.lotId,
        organizationId: filters.organizationId,
        kind: filters.kind,
        anchoredTxHash:
          filters.anchored === undefined
            ? undefined
            : filters.anchored
              ? { not: null }
              : null,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * After the user's wallet sends the transaction: decode the receipt and
   * confirm the anchor is in it.
   */
  async confirm(ref: string, txHash: Hex) {
    const { anchor } = this.normalise(ref);
    if (!anchor)
      throw new BadRequestException('Only raw-CID anchors can be confirmed');
    const evidence = await this.prisma.evidence.findUnique({
      where: { anchorHash: anchor },
    });
    if (!evidence)
      throw new NotFoundException(`No evidence with anchor ${anchor}`);
    const sync = await this.chainSync.recordTransaction(txHash);
    const after = await this.prisma.evidence.findUniqueOrThrow({
      where: { id: evidence.id },
    });
    if (!after.anchoredTxHash) {
      throw new UnprocessableEntityException(
        `Transaction ${txHash} did not emit ${anchor} from any MineNet contract`,
      );
    }
    return { evidence: this.serialize(after), transaction: sync };
  }

  /** File #index of a bundle; access is checked (and logged) on the file itself. */
  async fileOf(ref: string, index: number, ctx: AccessContext) {
    const { anchor } = this.normalise(ref);
    const evidence = anchor
      ? await this.prisma.evidence.findUnique({ where: { anchorHash: anchor } })
      : null;
    if (!evidence) throw new NotFoundException(`No evidence for ${ref}`);
    const id = evidence.documentIds[index];
    if (!id) throw new NotFoundException(`Evidence has no file #${index}`);
    const doc = await this.prisma.document.findUnique({ where: { id } });
    if (!doc) throw new NotFoundException(`File #${index} no longer exists`);
    await this.access.authorize(
      ctx,
      doc.id,
      fileInEvidenceTarget(doc, evidence),
      DocumentAccessAction.DOWNLOAD,
      evidence.id,
    );
    return { doc, buffer: await this.storage.read(doc) };
  }

  /**
   * The files inside each bundle, by name, in bundle order. Only for rows the
   * reader may already list: the public manifest leaves private names out.
   */
  async withFiles(rows: Evidence[]) {
    const ids = [...new Set(rows.flatMap((r) => r.documentIds))];
    const docs = ids.length
      ? await this.prisma.document.findMany({
          where: { id: { in: ids } },
          select: {
            id: true,
            fileName: true,
            mimeType: true,
            sizeBytes: true,
            docType: true,
          },
        })
      : [];
    const byId = new Map(docs.map((d) => [d.id, d]));
    // Older bundles kept no wallet: take the uploader's from their account.
    const userIds = [
      ...new Set(
        rows
          .filter((r) => !r.createdBy && r.createdById)
          .map((r) => r.createdById!),
      ),
    ];
    const users = userIds.length
      ? await this.prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, walletAddress: true },
        })
      : [];
    const walletOf = new Map(users.map((u) => [u.id, u.walletAddress]));
    return rows.map((r) => ({
      ...this.serialize(r),
      createdBy:
        r.createdBy ??
        (r.createdById ? (walletOf.get(r.createdById) ?? null) : null),
      files: r.documentIds.map((id, index) => {
        const d = byId.get(id);
        return {
          index,
          fileName: d?.fileName ?? null,
          mimeType: d?.mimeType ?? null,
          sizeBytes: d?.sizeBytes ?? null,
          docType: d?.docType ?? null,
        };
      }),
    }));
  }

  serialize(e: Evidence) {
    return {
      ...e,
      anchoredBlock: e.anchoredBlock?.toString() ?? null,
      gatewayUrl: this.ipfs.gatewayUrl(e.providerCid ?? e.manifestCid),
    };
  }
}
