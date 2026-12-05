import { createHash, randomUUID } from 'node:crypto';
import { readFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { type Document, StorageVisibility } from '@prisma/client';
import { keccak256 } from 'viem';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  decryptFile,
  decryptLegacy,
  encryptFile,
  loadKek,
} from '../web3/ipfs/envelope.js';
import { IpfsService } from '../web3/ipfs/ipfs.service.js';

export type StoreFileInput = {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  docType: string;
  uploadedBy: string;
  /** User.id of the signed-in uploader (access control). */
  uploadedById?: string | null;
  visibility?: StorageVisibility;
  organizationId?: string;
  lotId?: string;
};

export const sha256Of = (b: Uint8Array) =>
  `0x${createHash('sha256').update(b).digest('hex')}` as const;

/**
 * Low-level file storage on IPFS. PRIVATE files are envelope-encrypted before
 * pinning (only ciphertext is public); PUBLIC files are pinned as-is so anyone
 * can fetch and hash-check them from a gateway.
 */
@Injectable()
export class DocumentStorageService {
  private readonly legacyDir = join(process.cwd(), 'uploads');
  private readonly kek = loadKek();

  constructor(
    private readonly prisma: PrismaService,
    private readonly ipfs: IpfsService,
  ) {}

  private async pin(
    buffer: Buffer,
    visibility: StorageVisibility,
    name: string,
  ) {
    if (visibility === StorageVisibility.PUBLIC) {
      const { cid, sha256 } = await this.ipfs.pinFile(buffer, name);
      return {
        cid,
        cipherSha256: sha256,
        wrappedKey: null,
        keyVersion: null,
        encrypted: false,
      };
    }
    const sealed = encryptFile(buffer, this.kek);
    // The pinned name is opaque so file names never leak through the IPFS provider.
    const { cid, sha256 } = await this.ipfs.pinFile(
      sealed.ciphertext,
      `${randomUUID()}.enc`,
    );
    return {
      cid,
      cipherSha256: sha256,
      wrappedKey: sealed.wrappedKey,
      keyVersion: sealed.keyVersion,
      encrypted: true,
    };
  }

  async store(input: StoreFileInput): Promise<Document> {
    const visibility = input.visibility ?? StorageVisibility.PRIVATE;
    const pinned = await this.pin(input.buffer, visibility, input.fileName);
    return this.prisma.document.create({
      data: {
        docType: input.docType,
        fileName: input.fileName,
        mimeType: input.mimeType || 'application/octet-stream',
        sizeBytes: input.buffer.length,
        storageKey: `${this.ipfs.providerName}:${randomUUID()}`,
        storageProvider: this.ipfs.providerName,
        sha256Hash: sha256Of(input.buffer),
        keccak256Hash: keccak256(new Uint8Array(input.buffer)),
        visibility,
        uploadedBy: input.uploadedBy,
        uploadedById: input.uploadedById,
        organizationId: input.organizationId,
        lotId: input.lotId,
        ...pinned,
      },
    });
  }

  /** Returns the original bytes, verifying ciphertext and plaintext hashes. */
  async read(doc: Document): Promise<Buffer> {
    let plain: Buffer;
    if (doc.cid) {
      const stored = await this.ipfs.fetch(
        doc.cid,
        doc.cipherSha256 ?? undefined,
      );
      if (doc.encrypted && !doc.wrappedKey) {
        throw new ServiceUnavailableException(
          `Document ${doc.id} key was destroyed`,
        );
      }
      try {
        plain = doc.wrappedKey
          ? decryptFile(stored, doc.wrappedKey, this.kek)
          : stored;
      } catch {
        throw new ServiceUnavailableException(
          `Document ${doc.id} could not be decrypted: DOCUMENT_ENCRYPTION_KEY is not the key it was stored under`,
        );
      }
    } else {
      const blob = await readFile(join(this.legacyDir, doc.storageKey));
      plain = doc.encrypted ? decryptLegacy(blob) : blob;
    }
    if (sha256Of(plain) !== doc.sha256Hash.toLowerCase()) {
      throw new ServiceUnavailableException(
        `Document ${doc.id} failed its integrity check`,
      );
    }
    return plain;
  }

  /** Moves a pre-IPFS document (encrypted file on local disk) onto IPFS. */
  async ensurePinned(doc: Document): Promise<Document> {
    if (doc.cid) return doc;
    const plain = await this.read(doc);
    const pinned = await this.pin(plain, doc.visibility, doc.fileName);
    const updated = await this.prisma.document.update({
      where: { id: doc.id },
      data: { ...pinned, storageProvider: this.ipfs.providerName },
    });
    await unlink(join(this.legacyDir, doc.storageKey)).catch(() => undefined);
    return updated;
  }

  /**
   * Content on IPFS can't be recalled once others pin it. For PRIVATE files,
   * destroying the wrapped key makes the pinned ciphertext permanently
   * unreadable (crypto-shredding).
   */
  async destroy(doc: Document): Promise<{ shredded: boolean }> {
    if (!doc.cid) {
      await unlink(join(this.legacyDir, doc.storageKey)).catch(() => undefined);
      return { shredded: true };
    }
    return { shredded: doc.encrypted };
  }
}
