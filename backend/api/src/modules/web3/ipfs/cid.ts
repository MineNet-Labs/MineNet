import { createHash } from 'node:crypto';
import type { Hex } from 'viem';

/*
 * Minimal, dependency-free CIDv1 helpers for the one CID shape MineNet anchors
 * on-chain: a single `raw` block hashed with sha2-256.
 *
 *   CIDv1 = <0x01 version><0x55 raw codec><0x12 sha2-256><0x20 length><32-byte digest>
 *   text  = "b" + base32(lowercase, no padding)        e.g. "bafkrei..."
 *
 * Because the digest is exactly 32 bytes, a `bytes32` stored on-chain IS the
 * CID: anyone can rebuild "bafkrei..." from the chain value and fetch the
 * evidence manifest from any IPFS gateway, then check sha256(manifest) == bytes32.
 */

const CID_V1 = 0x01;
const RAW = 0x55;
const DAG_PB = 0x70;
const SHA2_256 = 0x12;
const B32 = 'abcdefghijklmnopqrstuvwxyz234567';

export function sha256(data: Uint8Array): Buffer {
  return createHash('sha256').update(data).digest();
}

export function sha256Hex(data: Uint8Array): Hex {
  return `0x${sha256(data).toString('hex')}`;
}

function base32Encode(bytes: Uint8Array): string {
  let out = '';
  let bits = 0;
  let value = 0;
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}

function base32Decode(text: string): Uint8Array {
  const out: number[] = [];
  let bits = 0;
  let value = 0;
  for (const ch of text) {
    const idx = B32.indexOf(ch);
    if (idx === -1) throw new Error(`Invalid base32 character "${ch}"`);
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Uint8Array.from(out);
}

/** CIDv1 (raw, sha2-256) of a byte string. Identical to `ipfs block put --cid-codec raw`. */
export function rawCidOf(data: Uint8Array): string {
  return digestToRawCid(sha256(data));
}

/** Rebuilds the raw CIDv1 from a 32-byte sha2-256 digest (e.g. a bytes32 read from a contract). */
export function digestToRawCid(digest: Uint8Array | Hex): string {
  const d =
    typeof digest === 'string'
      ? Buffer.from(digest.replace(/^0x/, ''), 'hex')
      : Buffer.from(digest);
  if (d.length !== 32) throw new Error('sha2-256 digest must be 32 bytes');
  return `b${base32Encode(Buffer.concat([Buffer.from([CID_V1, RAW, SHA2_256, 32]), d]))}`;
}

export type ParsedCid = {
  version: 1;
  codec: 'raw' | 'dag-pb' | number;
  digest: Hex;
};

/** Parses a base32 CIDv1 with a sha2-256 multihash. Returns null for anything else. */
export function parseCid(cid: string): ParsedCid | null {
  if (!cid.startsWith('b')) return null;
  let bytes: Uint8Array;
  try {
    bytes = base32Decode(cid.slice(1));
  } catch {
    return null;
  }
  if (
    bytes.length !== 36 ||
    bytes[0] !== CID_V1 ||
    bytes[2] !== SHA2_256 ||
    bytes[3] !== 32
  ) {
    return null;
  }
  const codec =
    bytes[1] === RAW ? 'raw' : bytes[1] === DAG_PB ? 'dag-pb' : bytes[1];
  return {
    version: 1,
    codec,
    digest: `0x${Buffer.from(bytes.subarray(4)).toString('hex')}`,
  };
}

/** bytes32 anchor for a raw CID (its sha2-256 digest). */
export function cidToBytes32(cid: string): Hex {
  const parsed = parseCid(cid);
  if (!parsed || parsed.codec !== 'raw') {
    throw new Error(`${cid} is not a raw sha2-256 CIDv1`);
  }
  return parsed.digest;
}
