import { keccak256, toHex } from 'viem';
import { canonicalJson } from '../../documents/evidence.service.js';
import {
  coerceArgs,
  degToMicro,
  kgToGrams,
  mineralId,
  pctToBps,
  roleId,
  shortString,
} from './encoding.js';

describe('bytes32 conventions (mirror the Solidity constants)', () => {
  it('roles are keccak256("<ROLE>_ROLE")', () => {
    expect(roleId('miner')).toBe(keccak256(toHex('MINER_ROLE')));
    expect(roleId('REGULATOR_ROLE')).toBe(keccak256(toHex('REGULATOR_ROLE')));
  });

  it('minerals are keccak256 of the upper-case name', () => {
    expect(mineralId('Cassiterite')).toBe(keccak256(toHex('CASSITERITE')));
    expect(mineralId('tin ingot')).toBe(keccak256(toHex('TIN_INGOT')));
  });

  it('currencies are left-aligned bytes32 strings like bytes32("RWF")', () => {
    expect(shortString('RWF')).toBe(`0x525746${'00'.repeat(29)}`);
  });

  it('converts units', () => {
    expect(kgToGrams(12.345)).toBe(12345n);
    expect(pctToBps(65.5)).toBe(6550);
    expect(degToMicro(-1.944)).toBe(-1944000);
    expect(() => pctToBps(101)).toThrow();
  });
});

describe('coerceArgs', () => {
  const params = [
    { name: 'tokenId', type: 'uint256' },
    { name: 'weights', type: 'uint128[]' },
    { name: 'currency', type: 'bytes32' },
    {
      name: 'p',
      type: 'tuple',
      components: [
        { name: 'to', type: 'address' },
        { name: 'ok', type: 'bool' },
      ],
    },
  ] as const;

  it('turns JSON values into ABI values', () => {
    const out = coerceArgs(params, [
      '7',
      ['1000', 2000],
      'str:USD',
      { to: '0xa4eaa3a90e6aaa6ab8daba4a4dd150fddf663569', ok: 'true' },
    ]);
    expect(out[0]).toBe(7n);
    expect(out[1]).toEqual([1000n, 2000n]);
    expect(out[2]).toBe(shortString('USD'));
    expect(out[3]).toEqual({
      to: '0xa4EAa3a90E6aaa6AB8dabA4a4dd150fddf663569',
      ok: true,
    });
  });

  it('names the bad argument', () => {
    expect(() => coerceArgs(params, ['x', [], '0x00', {}])).toThrow(/tokenId/);
    expect(() => coerceArgs(params, ['1', [], '0x00', {}])).toThrow(/currency/);
  });
});

describe('canonicalJson', () => {
  it('is independent of key order and drops undefined', () => {
    expect(
      canonicalJson({ b: 1, a: { d: [1, { y: 2, x: 1 }], c: undefined } }),
    ).toBe(canonicalJson({ a: { d: [1, { x: 1, y: 2 }] }, b: 1 }));
  });
});
