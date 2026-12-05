import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Abi, AbiEvent, AbiFunction, Address } from 'viem';

/**
 * Shape of `deployments/<network>.json` written after `forge script Deploy`.
 */
export type DeploymentFile = {
  network: string;
  chainId: number;
  rpcUrl: string;
  explorer: string;
  deployedAt: string;
  startBlock: number;
  commit: string;
  admin: Address;
  treasury: Address;
  contracts: Record<string, Address>;
  libraries?: Record<string, Address>;
};

export type LoadedContract = {
  name: string;
  address: Address;
  abi: Abi;
};

export type LoadedDeployment = DeploymentFile & {
  dir: string;
  byName: Map<string, LoadedContract>;
  byAddress: Map<string, LoadedContract>;
};

/**
 * Where the deployment lives. In order:
 *  1. `CHAIN_DEPLOYMENT_DIR` (absolute or relative to the working directory)
 *  2. `backend/api/chain` (synced copy, shipped in the Docker image)
 *  3. the repo root `deployments/` (when running from a checkout)
 */
export function resolveDeploymentDir(): string {
  const candidates = [
    process.env.CHAIN_DEPLOYMENT_DIR,
    join(process.cwd(), 'chain'),
    resolve(process.cwd(), '../../deployments'),
  ].filter((p): p is string => Boolean(p));
  for (const dir of candidates) {
    const abs = resolve(dir);
    if (existsSync(join(abs, 'abi'))) return abs;
  }
  throw new Error(
    `No contract deployment found (looked in: ${candidates.join(', ')}). Run "npm run chain:sync".`,
  );
}

export function loadDeployment(
  network = process.env.CHAIN_NETWORK ?? 'base-sepolia',
  dir = resolveDeploymentDir(),
): LoadedDeployment {
  const file = join(dir, `${network}.json`);
  if (!existsSync(file)) {
    throw new Error(`Deployment file ${file} not found`);
  }
  const deployment = JSON.parse(readFileSync(file, 'utf8')) as DeploymentFile;

  const abis = new Map<string, Abi>();
  for (const f of readdirSync(join(dir, 'abi'))) {
    if (!f.endsWith('.json')) continue;
    const raw = JSON.parse(readFileSync(join(dir, 'abi', f), 'utf8')) as
      Abi | { abi: Abi };
    abis.set(
      f.replace(/\.json$/, ''),
      Array.isArray(raw) ? (raw as Abi) : (raw as { abi: Abi }).abi,
    );
  }

  const byName = new Map<string, LoadedContract>();
  const byAddress = new Map<string, LoadedContract>();
  for (const [name, address] of Object.entries(deployment.contracts)) {
    const abi = abis.get(name);
    if (!abi) continue;
    const c = { name, address, abi };
    byName.set(name, c);
    byAddress.set(address.toLowerCase(), c);
  }

  return { ...deployment, dir, byName, byAddress };
}

/** Canonical type string of an ABI parameter, tuples expanded: `(uint256,address)[]`. */
export function paramType(p: {
  type: string;
  components?: readonly { type: string; components?: readonly unknown[] }[];
}): string {
  if (p.type.startsWith('tuple')) {
    const inner = (p.components ?? [])
      .map((c) => paramType(c as Parameters<typeof paramType>[0]))
      .join(',');
    return `(${inner})${p.type.slice('tuple'.length)}`;
  }
  return p.type;
}

/** `name(type,type,...)` for an ABI function or event. */
export function signatureOf(item: AbiFunction | AbiEvent): string {
  return `${item.name}(${item.inputs.map(paramType).join(',')})`;
}

export function functionsOf(abi: Abi): AbiFunction[] {
  return abi.filter((x): x is AbiFunction => x.type === 'function');
}
