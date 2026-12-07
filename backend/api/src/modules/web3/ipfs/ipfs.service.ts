import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { parseCid, rawCidOf, sha256Hex } from './cid.js';

export type IpfsProviderName = 'local' | 'kubo' | 'pinata';

type PinResult = { cid: string };

interface IpfsProvider {
  readonly name: IpfsProviderName;
  /** Pins a file; returns its CID (UnixFS for kubo/pinata, raw for local). */
  addFile(data: Buffer, name: string): Promise<PinResult>;
  /** Pins bytes as ONE raw block so the CID is derivable from sha256(data). */
  putRawBlock(data: Buffer, name: string): Promise<PinResult>;
  /** Fetches the bytes behind a CID, or null when the provider can't serve it. */
  get(cid: string): Promise<Buffer | null>;
}

const timeout = () =>
  AbortSignal.timeout(Number(process.env.IPFS_TIMEOUT_MS ?? 30_000));

/** Content-addressed folder on disk. For local development and tests: nothing leaves the machine. */
class LocalProvider implements IpfsProvider {
  readonly name = 'local' as const;
  constructor(private readonly dir: string) {}

  private async put(data: Buffer): Promise<PinResult> {
    const cid = rawCidOf(data);
    await mkdir(this.dir, { recursive: true });
    await writeFile(join(this.dir, cid), data);
    return { cid };
  }
  addFile(data: Buffer) {
    return this.put(data);
  }
  putRawBlock(data: Buffer) {
    return this.put(data);
  }
  async get(cid: string) {
    if (!/^[a-z2-7]+$/.test(cid)) return null;
    return readFile(join(this.dir, cid)).catch(() => null);
  }
}

/**
 * Kubo HTTP RPC (`ipfs daemon`), or any service exposing it: Infura, Filebase,
 * a self-hosted IPFS Cluster proxy. `IPFS_API_AUTH` is sent as the
 * Authorization header (e.g. `Basic <base64 projectId:secret>`).
 */
class KuboProvider implements IpfsProvider {
  readonly name = 'kubo' as const;
  constructor(
    private readonly api: string,
    private readonly auth?: string,
  ) {}

  private async rpc(path: string, data?: Buffer, name = 'blob') {
    const body = new FormData();
    if (data) body.append('file', new Blob([new Uint8Array(data)]), name);
    const res = await fetch(`${this.api}/api/v0/${path}`, {
      method: 'POST',
      body: data ? body : undefined,
      headers: this.auth ? { Authorization: this.auth } : undefined,
      signal: timeout(),
    });
    if (!res.ok) {
      throw new ServiceUnavailableException(
        `IPFS node ${path.split('?')[0]} failed: ${res.status} ${await res.text()}`,
      );
    }
    return res;
  }

  async addFile(data: Buffer, name: string) {
    const res = await this.rpc(
      'add?cid-version=1&raw-leaves=true&pin=true&quieter=true',
      data,
      name,
    );
    const json = (await res.json()) as { Hash: string };
    return { cid: json.Hash };
  }
  async putRawBlock(data: Buffer, name: string) {
    const res = await this.rpc(
      'block/put?cid-codec=raw&mhtype=sha2-256&pin=true',
      data,
      name,
    );
    const json = (await res.json()) as { Key: string };
    return { cid: json.Key };
  }
  async get(cid: string) {
    try {
      const res = await this.rpc(`cat?arg=${encodeURIComponent(cid)}`);
      return Buffer.from(await res.arrayBuffer());
    } catch {
      return null;
    }
  }
}

/** Pinata (https://pinata.cloud) v3 Files API on the public IPFS network. */
class PinataProvider implements IpfsProvider {
  readonly name = 'pinata' as const;
  constructor(private readonly jwt: string) {}

  async addFile(data: Buffer, name: string) {
    const body = new FormData();
    body.append('file', new Blob([new Uint8Array(data)]), name);
    body.append('network', 'public');
    body.append('name', name);
    const res = await fetch('https://uploads.pinata.cloud/v3/files', {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.jwt}` },
      body,
      signal: timeout(),
    });
    if (!res.ok) {
      throw new ServiceUnavailableException(
        `Pinata upload failed: ${res.status} ${await res.text()}`,
      );
    }
    const json = (await res.json()) as { data: { cid: string } };
    return { cid: json.data.cid };
  }
  /** Pinata chunks with raw leaves, so a manifest (< 256 KiB) comes back as the raw CID. */
  putRawBlock(data: Buffer, name: string) {
    return this.addFile(data, name);
  }
  async get() {
    return null; // served through the gateway
  }
}

@Injectable()
export class IpfsService {
  private readonly logger = new Logger(IpfsService.name);
  private readonly provider: IpfsProvider;
  readonly gateway = (
    process.env.IPFS_GATEWAY_URL ?? 'https://ipfs.io'
  ).replace(/\/$/, '');

  constructor() {
    const name = (process.env.IPFS_PROVIDER ?? 'local') as IpfsProviderName;
    if (name === 'kubo') {
      this.provider = new KuboProvider(
        (process.env.IPFS_API_URL ?? 'http://127.0.0.1:5001').replace(
          /\/$/,
          '',
        ),
        process.env.IPFS_API_AUTH,
      );
    } else if (name === 'pinata') {
      if (!process.env.PINATA_JWT)
        throw new Error('IPFS_PROVIDER=pinata needs PINATA_JWT');
      this.provider = new PinataProvider(process.env.PINATA_JWT);
    } else {
      this.provider = new LocalProvider(
        process.env.IPFS_LOCAL_DIR ?? join(process.cwd(), 'uploads', 'ipfs'),
      );
    }
  }

  get providerName(): IpfsProviderName {
    return this.provider.name;
  }

  gatewayUrl(cid: string): string {
    return `${this.gateway}/ipfs/${cid}`;
  }

  /** Pins a (usually encrypted) file. */
  async pinFile(
    data: Buffer,
    name: string,
  ): Promise<{ cid: string; sha256: `0x${string}` }> {
    const { cid } = await this.provider.addFile(data, name);
    return { cid, sha256: sha256Hex(data) };
  }

  /**
   * Pins a small document as a raw block. Returns the CID derived locally from
   * sha256(data) and, if the provider answered with another CID shape, that
   * one too (it is then the CID to fetch with).
   */
  async pinRawBlock(
    data: Buffer,
    name: string,
  ): Promise<{ cid: string; providerCid: string }> {
    const cid = rawCidOf(data);
    const { cid: providerCid } = await this.provider.putRawBlock(data, name);
    if (providerCid !== cid) {
      this.logger.warn(
        `${this.provider.name} pinned ${name} as ${providerCid}, expected raw CID ${cid}; the anchor still resolves through the database`,
      );
    }
    return { cid, providerCid };
  }

  /**
   * Fetches bytes by CID from the provider, then the gateway, and verifies them:
   * against the CID itself for raw CIDs, and against `expectedSha256` when given.
   */
  async fetch(cid: string, expectedSha256?: string): Promise<Buffer> {
    const parsed = parseCid(cid);
    let data = await this.provider.get(cid);
    if (!data) {
      const raw = parsed?.codec === 'raw';
      const res = await fetch(
        `${this.gatewayUrl(cid)}${raw ? '?format=raw' : ''}`,
        {
          headers: raw ? { Accept: 'application/vnd.ipld.raw' } : undefined,
          signal: timeout(),
        },
      ).catch(() => null);
      if (!res?.ok)
        throw new NotFoundException(
          `CID ${cid} could not be retrieved from IPFS`,
        );
      data = Buffer.from(await res.arrayBuffer());
    }
    const digest = sha256Hex(data);
    if (parsed?.codec === 'raw' && digest !== parsed.digest) {
      throw new ServiceUnavailableException(
        `Content for ${cid} failed its hash check`,
      );
    }
    if (expectedSha256 && digest !== expectedSha256.toLowerCase()) {
      throw new ServiceUnavailableException(
        `Content for ${cid} does not match the recorded sha256`,
      );
    }
    return data;
  }
}
