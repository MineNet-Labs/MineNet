import {
  BadRequestException,
  ConflictException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  type Document,
  DocumentAccessAction,
  StorageVisibility,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { IpfsService } from '../web3/ipfs/ipfs.service.js';
import {
  type AccessContext,
  DocumentAccessService,
  documentTarget,
} from './document-access.service.js';
import { DocumentStorageService } from './document-storage.service.js';
import {
  describeContent,
  detect,
  INLINE_MAX_BYTES,
} from './document-preview.js';
import {
  UploadDocumentDto,
  VerifyDocumentHashDto,
} from './dto/document.dto.js';
import { EvidenceService } from './evidence.service.js';

export type UploadedFileLike = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
};

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: DocumentStorageService,
    private readonly evidence: EvidenceService,
    private readonly ipfs: IpfsService,
    private readonly access: DocumentAccessService,
  ) {}

  /** Loads a document and checks (and logs) the actor's right to act on it. */
  private async authorized(
    id: string,
    ctx: AccessContext,
    action: DocumentAccessAction,
  ) {
    const doc = await this.get(id);
    await this.access.authorize(ctx, doc.id, documentTarget(doc), action);
    return doc;
  }

  /** Public view of a document: never exposes the wrapped key. */
  private view(doc: Document) {
    const { wrappedKey: _key, ...rest } = doc;
    return {
      ...rest,
      gatewayUrl: doc.cid ? this.ipfs.gatewayUrl(doc.cid) : null,
    };
  }

  async upload(
    file: UploadedFileLike | undefined,
    dto: UploadDocumentDto,
    ctx: AccessContext,
  ) {
    if (!file || !file.buffer) {
      throw new BadRequestException(
        'A file must be uploaded in the "file" field',
      );
    }

    const actor = await this.access.actor(ctx);
    // A signed-in user's files belong to their organisation unless they say otherwise.
    const organizationId =
      dto.organizationId ??
      (actor.userId ? (actor.organizationId ?? undefined) : undefined);
    await this.access.assertCanAttach(actor, {
      organizationId: dto.organizationId,
      lotId: dto.lotId,
    });

    if (organizationId) {
      const org = await this.prisma.organization.findUnique({
        where: { id: organizationId },
      });
      if (!org) {
        throw new NotFoundException(`Organization ${organizationId} not found`);
      }
    }

    let lot: { ownerWallet: string; tokenId: bigint | null } | null = null;
    if (dto.lotId) {
      lot = await this.prisma.mineralLot.findUnique({
        where: { id: dto.lotId },
        select: { ownerWallet: true, tokenId: true },
      });
      if (!lot) {
        throw new NotFoundException(`Mineral lot ${dto.lotId} not found`);
      }
    }

    const doc = await this.storage.store({
      buffer: file.buffer,
      fileName: file.originalname,
      mimeType: file.mimetype,
      docType: dto.docType,
      uploadedBy: dto.uploadedBy,
      uploadedById: actor.userId,
      visibility: dto.visibility,
      organizationId,
      lotId: dto.lotId,
    });

    if (!dto.lotId || !lot)
      return { ...this.view(doc), evidence: null, chain: null };

    // A lot document gets its own evidence bundle; its anchor is what goes on-chain
    // through LotPassport.anchorDocument, which then confirms this passport event.
    const evidence = await this.evidence.create({
      kind: 'LOT_DOCUMENT',
      documentIds: [doc.id],
      visibility: doc.visibility,
      lotId: dto.lotId,
      organizationId,
      createdBy: dto.uploadedBy,
      createdById: actor.userId,
    });

    await this.prisma.lotEvent.create({
      data: {
        lotId: dto.lotId,
        eventType: 'DOCUMENT_ADDED',
        actorWallet:
          lot.ownerWallet ?? '0x0000000000000000000000000000000000000000',
        actorName: dto.uploadedBy,
        actorRole: 'Miner',
        dataHash: evidence.anchorHash,
        detail: `${dto.docType} uploaded: ${file.originalname}`,
      },
    });

    return {
      ...this.view(doc),
      evidence: this.evidence.serialize(evidence),
      chain: {
        contract: 'LotPassport',
        functionName: 'anchorDocument',
        args: [lot.tokenId?.toString() ?? null, evidence.anchorHash],
        ready: lot.tokenId !== null,
        note:
          lot.tokenId === null
            ? 'The lot is not minted yet: include this anchor in the registerLot docsHash bundle instead.'
            : 'POST /chain/tx/prepare with these args, sign with the lot owner wallet, then POST /evidence/{anchor}/confirm.',
      },
    };
  }

  /** Lists only what the actor could open. */
  async findAll(
    filters: {
      organizationId?: string;
      lotId?: string;
      docType?: string;
    },
    ctx: AccessContext,
  ) {
    const readable = await this.access.readableDocumentsWhere(
      await this.access.actor(ctx),
    );
    const rows = await this.prisma.document.findMany({
      where: {
        AND: readable ? [readable] : [],
        organizationId: filters.organizationId,
        lotId: filters.lotId,
        docType: filters.docType
          ? { contains: filters.docType, mode: 'insensitive' }
          : undefined,
      },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((d) => this.view(d));
  }

  private async get(id: string) {
    const doc = await this.prisma.document.findUnique({ where: { id } });
    if (!doc) {
      throw new NotFoundException(`Document ${id} not found`);
    }
    return doc;
  }

  async findOne(id: string, ctx: AccessContext) {
    return this.view(await this.authorized(id, ctx, DocumentAccessAction.VIEW));
  }

  async download(id: string, ctx: AccessContext) {
    const doc = await this.authorized(id, ctx, DocumentAccessAction.DOWNLOAD);
    return {
      fileName: doc.fileName,
      mimeType: doc.mimeType,
      buffer: await this.storage.read(doc),
    };
  }

  /**
   * What the file holds, for anyone who may read it: a text excerpt, the first
   * rows of a table, JSON keys, image size or PDF pages, plus where it belongs
   * and whether its hashes still match. Access-checked and logged as PREVIEW.
   */
  async preview(id: string, ctx: AccessContext) {
    const doc = await this.authorized(id, ctx, DocumentAccessAction.PREVIEW);
    // storage.read checks the ciphertext and plaintext hashes, so reaching the
    // next line means the content is exactly what was uploaded.
    const buffer = await this.storage.read(doc);
    const [lot, org, evidence] = await Promise.all([
      doc.lotId
        ? this.prisma.mineralLot.findUnique({
            where: { id: doc.lotId },
            select: {
              id: true,
              lotCode: true,
              mineralType: true,
              status: true,
            },
          })
        : null,
      doc.organizationId
        ? this.prisma.organization.findUnique({
            where: { id: doc.organizationId },
            select: { id: true, name: true, kind: true },
          })
        : null,
      this.prisma.evidence.findMany({
        where: { documentIds: { has: doc.id } },
        select: {
          kind: true,
          anchorHash: true,
          anchoredTxHash: true,
          anchoredAt: true,
        },
        orderBy: { createdAt: 'asc' },
      }),
    ]);
    return {
      document: {
        id: doc.id,
        docType: doc.docType,
        fileName: doc.fileName,
        declaredMimeType: doc.mimeType,
        sizeBytes: doc.sizeBytes,
        visibility: doc.visibility,
        encrypted: doc.encrypted,
        uploadedBy: doc.uploadedBy,
        uploadedAt: doc.createdAt,
      },
      belongsTo: { organization: org, lot },
      integrity: {
        verified: true,
        sha256: doc.sha256Hash,
        cid: doc.cid,
        anchoredOnChain: evidence.some((e) => e.anchoredTxHash),
        evidence,
      },
      content: describeContent(buffer, doc.fileName),
      contentUrl: `/api/v1/documents/${doc.id}/preview/content`,
    };
  }

  /**
   * The file itself for in-browser display, only for types a browser shows
   * passively (PDF, images, plain text). Type comes from the bytes.
   */
  async previewContent(id: string, ctx: AccessContext) {
    const doc = await this.authorized(id, ctx, DocumentAccessAction.PREVIEW);
    if (doc.sizeBytes > INLINE_MAX_BYTES) {
      throw new PayloadTooLargeException(
        'This file is too large to preview; download it instead',
      );
    }
    const buffer = await this.storage.read(doc);
    const { inlineType, format } = detect(buffer, doc.fileName);
    if (!inlineType) {
      throw new UnsupportedMediaTypeException(
        `${format} files can't be previewed in the browser; download it instead`,
      );
    }
    return { fileName: doc.fileName, contentType: inlineType, buffer };
  }

  /** Moves a pre-IPFS document onto IPFS. */
  async pin(id: string, ctx: AccessContext) {
    return this.view(
      await this.storage.ensurePinned(
        await this.authorized(id, ctx, DocumentAccessAction.PIN),
      ),
    );
  }

  /** Who opened, downloaded or tried to open this document. */
  async accessLog(id: string, ctx: AccessContext) {
    await this.authorized(id, ctx, DocumentAccessAction.AUDIT_READ);
    return this.access.history(id);
  }

  async verify(id: string, dto: VerifyDocumentHashDto, ctx: AccessContext) {
    const doc = await this.authorized(id, ctx, DocumentAccessAction.VIEW);
    const normalize = (h?: string) =>
      h
        ? h.startsWith('0x')
          ? h.toLowerCase()
          : `0x${h.toLowerCase()}`
        : undefined;

    const shaMatches =
      dto.sha256Hash !== undefined
        ? normalize(dto.sha256Hash) === doc.sha256Hash.toLowerCase()
        : null;
    const keccakMatches =
      dto.keccak256Hash !== undefined
        ? normalize(dto.keccak256Hash) === doc.keccak256Hash?.toLowerCase()
        : null;
    const cidMatches = dto.cid !== undefined ? dto.cid === doc.cid : null;

    if (shaMatches === null && keccakMatches === null && cidMatches === null) {
      throw new BadRequestException(
        'Provide sha256Hash, keccak256Hash or cid to verify',
      );
    }

    return {
      documentId: doc.id,
      fileName: doc.fileName,
      valid:
        (shaMatches ?? true) && (keccakMatches ?? true) && (cidMatches ?? true),
      sha256Matches: shaMatches,
      keccak256Matches: keccakMatches,
      cidMatches,
      storedSha256: doc.sha256Hash,
      storedKeccak256: doc.keccak256Hash,
      storedCid: doc.cid,
    };
  }

  async remove(id: string, ctx: AccessContext) {
    const doc = await this.authorized(id, ctx, DocumentAccessAction.DELETE);
    const anchoredIn = await this.prisma.evidence.findFirst({
      where: { documentIds: { has: id }, anchoredTxHash: { not: null } },
      select: { anchorHash: true, anchoredTxHash: true },
    });
    if (anchoredIn) {
      throw new ConflictException(
        `Document is part of evidence ${anchoredIn.anchorHash} anchored on-chain in ${anchoredIn.anchoredTxHash}; it can't be deleted`,
      );
    }
    const { shredded } = await this.storage.destroy(doc);
    await this.prisma.document.delete({ where: { id } });
    return {
      ...this.view(doc),
      deleted: true,
      shredded,
      note:
        doc.cid && doc.visibility === StorageVisibility.PUBLIC
          ? 'Public IPFS content stays retrievable wherever others pinned it.'
          : undefined,
    };
  }
}
