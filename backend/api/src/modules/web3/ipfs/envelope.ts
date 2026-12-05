import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'node:crypto';

/*
 * Envelope encryption for files pinned to IPFS.
 *
 * IPFS is public: anyone with a CID can fetch the bytes. Private documents
 * (licences, contracts, worker IDs, assay reports) are therefore encrypted
 * BEFORE they leave the API:
 *
 *   - every document gets its own random 256-bit data key (DEK);
 *   - the file is sealed with AES-256-GCM under the DEK  -> pinned to IPFS;
 *   - the DEK is sealed with the key-encryption key (KEK) -> stored in Postgres.
 *
 * Rotating the KEK re-wraps the small DEKs only; the pinned ciphertext (and so
 * every CID and every on-chain hash) stays the same.
 *
 * Sealed format (both layers): [12-byte IV][16-byte GCM tag][ciphertext]
 */

const FILE_AAD = Buffer.from('minenet:document:v1');
const KEY_AAD = Buffer.from('minenet:dek:v1');

export const CURRENT_KEY_VERSION = 1;

function seal(key: Buffer, plain: Buffer, aad: Buffer): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(aad);
  const ct = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ct]);
}

function open(key: Buffer, sealed: Buffer, aad: Buffer | null): Buffer {
  const iv = sealed.subarray(0, 12);
  const tag = sealed.subarray(12, 28);
  const ct = sealed.subarray(28);
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  if (aad) decipher.setAAD(aad);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]);
}

/**
 * The KEK. `DOCUMENT_ENCRYPTION_KEY` should be 64 hex chars (32 random bytes,
 * ideally fetched from a KMS / secret manager). Any other string is stretched
 * with sha256, which is acceptable for local development only.
 */
export function loadKek(): Buffer {
  const secret = process.env.DOCUMENT_ENCRYPTION_KEY;
  if (secret && /^[0-9a-fA-F]{64}$/.test(secret))
    return Buffer.from(secret, 'hex');
  if (process.env.NODE_ENV === 'production' && !secret) {
    throw new Error('DOCUMENT_ENCRYPTION_KEY must be set in production');
  }
  return createHash('sha256')
    .update(secret ?? process.env.JWT_SECRET ?? 'minenet-dev-document-key')
    .digest();
}

/**
 * Key used by documents uploaded before IPFS storage existed (single shared
 * key derived the old way, no AAD). Kept only so those files still open.
 */
export function legacyKey(): Buffer {
  const secret =
    process.env.DOCUMENT_ENCRYPTION_KEY ??
    process.env.JWT_SECRET ??
    'minenet-dev-document-key';
  return createHash('sha256').update(secret).digest();
}

export type SealedFile = {
  ciphertext: Buffer;
  /** base64 of the DEK sealed under the KEK */
  wrappedKey: string;
  keyVersion: number;
};

export function encryptFile(plain: Buffer, kek: Buffer): SealedFile {
  const dek = randomBytes(32);
  const ciphertext = seal(dek, plain, FILE_AAD);
  const wrappedKey = seal(kek, dek, KEY_AAD).toString('base64');
  dek.fill(0);
  return { ciphertext, wrappedKey, keyVersion: CURRENT_KEY_VERSION };
}

export function decryptFile(
  ciphertext: Buffer,
  wrappedKey: string,
  kek: Buffer,
): Buffer {
  const dek = open(kek, Buffer.from(wrappedKey, 'base64'), KEY_AAD);
  try {
    return open(dek, ciphertext, FILE_AAD);
  } finally {
    dek.fill(0);
  }
}

export function decryptLegacy(blob: Buffer): Buffer {
  return open(legacyKey(), blob, null);
}
