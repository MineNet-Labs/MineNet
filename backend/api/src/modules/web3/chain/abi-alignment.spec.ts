import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ABI_ALIGNMENT, checkAlignment } from './abi-alignment.js';
import { loadDeployment } from './deployment.js';

const synced = resolve(__dirname, '../../../../chain');
const root = resolve(__dirname, '../../../../../../deployments');

describe('backend <-> contract ABI alignment', () => {
  const d = loadDeployment('base-sepolia', synced);

  it('every mapped call exists in the deployed ABI with bytes32 hash args', () => {
    const report = checkAlignment(d);
    const broken = report.entries.flatMap((e) =>
      e.calls
        .filter((c) => c.problem)
        .map(
          (c) => `${e.backend}: ${c.contract}.${c.signature} -> ${c.problem}`,
        ),
    );
    expect(broken).toEqual([]);
    expect(report.totals.brokenCalls).toBe(0);
  });

  it('maps every deployed contract that has write functions at least once (or explains why)', () => {
    const mapped = new Set(
      ABI_ALIGNMENT.flatMap((e) => e.calls.map((c) => c.contract)),
    );
    const unmappedOk = new Set([
      'CurrencyManager',
      'InspectionRegistry',
      'LotTagRegistry',
      'CargoTracker',
      'SupplyChainExplorer',
    ]);
    const missing = [...d.byName.keys()].filter(
      (n) => !mapped.has(n) && !unmappedOk.has(n),
    );
    expect(missing).toEqual([]);
  });

  it.skipIf(!existsSync(root))(
    'the synced copy in backend/api/chain matches deployments/ (run npm run chain:sync)',
    () => {
      const files = [
        'base-sepolia.json',
        ...readdirSync(join(root, 'abi')).map((f) => `abi/${f}`),
      ];
      const stale = files.filter(
        (f) =>
          !existsSync(join(synced, f)) ||
          readFileSync(join(root, f), 'utf8') !==
            readFileSync(join(synced, f), 'utf8'),
      );
      expect(stale).toEqual([]);
    },
  );
});
