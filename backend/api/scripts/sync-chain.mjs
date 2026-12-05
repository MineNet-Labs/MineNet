#!/usr/bin/env node
/**
 * Copies the contract deployment (addresses + ABIs) from the repo's root
 * `deployments/` folder into `backend/api/chain/`, so the API (and its Docker
 * image, whose build context is `backend/api`) ships with the exact ABIs the
 * contracts were deployed with.
 *
 * Run after every redeploy:  npm run chain:sync
 * `src/modules/web3/chain/abi-alignment.spec.ts` fails if the copy drifts.
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const source = resolve(here, '../../../deployments');
const target = resolve(here, '../chain');

if (!existsSync(source)) {
  console.error(`No deployments folder at ${source}`);
  process.exit(1);
}

rmSync(target, { recursive: true, force: true });
mkdirSync(join(target, 'abi'), { recursive: true });

let count = 0;
for (const file of readdirSync(source)) {
  if (file.endsWith('.json')) {
    copyFileSync(join(source, file), join(target, file));
    count++;
  }
}
for (const file of readdirSync(join(source, 'abi'))) {
  if (file.endsWith('.json')) {
    copyFileSync(join(source, 'abi', file), join(target, 'abi', file));
    count++;
  }
}
console.log(`Synced ${count} deployment files into ${target}`);
