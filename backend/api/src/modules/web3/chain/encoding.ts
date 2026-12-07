import {
  type AbiParameter,
  type Hex,
  getAddress,
  isAddress,
  isHex,
  keccak256,
  size,
  stringToHex,
  toHex,
} from 'viem';

/*//////////////////////////////////////////////////////////////
                 BYTES32 IDENTIFIER CONVENTIONS
    (must match src/**\/libraries/*.sol in the contracts repo)
//////////////////////////////////////////////////////////////*/

/**
 * keccak256 of a fixed string. Used on-chain for participant roles
 * (`MINER_ROLE`), actions, mineral types (`GOLD`, `CASSITERITE`, `COLTAN`),
 * certificate types (`ICGLR_CERTIFICATE`) and licence types.
 */
export const idOf = (name: string): Hex => keccak256(toHex(name));

/** Participant role id, e.g. `MINER` -> keccak256("MINER_ROLE"). */
export const roleId = (role: string): Hex =>
  idOf(
    role.toUpperCase().endsWith('_ROLE')
      ? role.toUpperCase()
      : `${role.toUpperCase()}_ROLE`,
  );

/** Mineral type id. Names are upper-cased and spaces become `_`: `Tin ingot` -> keccak256("TIN_INGOT"). */
export const mineralId = (mineral: string): Hex =>
  idOf(mineral.trim().toUpperCase().replace(/\s+/g, '_'));

/** Certificate type id, e.g. `EXPORT_PERMIT`. */
export const certTypeId = (certType: string): Hex =>
  idOf(certType.trim().toUpperCase().replace(/\s+/g, '_'));

/**
 * Left-aligned short string as bytes32. Used on-chain for ISO 4217 currency
 * codes (`bytes32("RWF")`) and staff role ids (`bytes32("SITE_MANAGER")`).
 */
export const shortString = (value: string): Hex => {
  if (new TextEncoder().encode(value).length > 32) {
    throw new Error(`"${value}" is longer than 32 bytes`);
  }
  return stringToHex(value, { size: 32 });
};

/** Lot / site / org reference -> bytes32 id chosen by the app (keccak256 of the reference). */
export const refId = (reference: string): Hex => idOf(reference);

/*//////////////////////////////////////////////////////////////
                         UNIT CONVERSIONS
//////////////////////////////////////////////////////////////*/

/** Kilograms (API) -> grams (`uint128` on-chain). */
export const kgToGrams = (kg: number): bigint => BigInt(Math.round(kg * 1000));

/** Percent (API, e.g. 65.5) -> basis points (`uint16`, 6550). */
export const pctToBps = (pct: number): number => {
  const bps = Math.round(pct * 100);
  if (bps < 0 || bps > 10_000)
    throw new Error(`Percentage ${pct} out of range`);
  return bps;
};

/** Degrees (API float) -> micro-degrees (`int32` on-chain). */
export const degToMicro = (deg: number): number => Math.round(deg * 1_000_000);

/** Date -> Unix seconds (`uint64`). */
export const toUnix = (d: Date | string | number): bigint =>
  BigInt(Math.floor(new Date(d).getTime() / 1000));

/*//////////////////////////////////////////////////////////////
                  JSON  ->  ABI ARGUMENT COERCION
//////////////////////////////////////////////////////////////*/

/**
 * Converts JSON-friendly arguments (numbers as strings, structs as objects)
 * into the values viem expects for the given ABI parameters, validating each.
 *
 * bytes32 shorthands accepted anywhere a bytes32 is expected:
 *  - `id:GOLD`  -> keccak256("GOLD")
 *  - `role:MINER` -> keccak256("MINER_ROLE")
 *  - `str:RWF`  -> bytes32("RWF")
 *  - `ref:LOT-00101` -> keccak256("LOT-00101")
 */
export function coerceArgs(
  params: readonly AbiParameter[],
  args: unknown[],
): unknown[] {
  if (args.length !== params.length) {
    throw new Error(`Expected ${params.length} arguments, got ${args.length}`);
  }
  return params.map((p, i) => coerceValue(p, args[i], p.name || `arg${i}`));
}

function coerceValue(p: AbiParameter, value: unknown, path: string): unknown {
  const arrayMatch = /^(.*)\[(\d*)\]$/.exec(p.type);
  if (arrayMatch) {
    if (!Array.isArray(value)) throw new Error(`${path}: expected an array`);
    if (arrayMatch[2] && value.length !== Number(arrayMatch[2])) {
      throw new Error(`${path}: expected ${arrayMatch[2]} items`);
    }
    const inner = { ...p, type: arrayMatch[1] } as AbiParameter;
    return value.map((v, i) => coerceValue(inner, v, `${path}[${i}]`));
  }

  if (p.type === 'tuple') {
    const components = (p as { components: readonly AbiParameter[] })
      .components;
    if (Array.isArray(value)) {
      return Object.fromEntries(
        components.map((c, i) => [
          c.name,
          coerceValue(c, value[i], `${path}.${c.name}`),
        ]),
      );
    }
    if (value === null || typeof value !== 'object') {
      throw new Error(`${path}: expected an object`);
    }
    const obj = value as Record<string, unknown>;
    return Object.fromEntries(
      components.map((c) => {
        if (!(c.name! in obj)) throw new Error(`${path}.${c.name}: missing`);
        return [c.name, coerceValue(c, obj[c.name!], `${path}.${c.name}`)];
      }),
    );
  }

  if (/^u?int\d*$/.test(p.type)) {
    if (typeof value === 'bigint') return value;
    if (typeof value === 'number' && Number.isInteger(value))
      return BigInt(value);
    if (typeof value === 'string' && /^-?\d+$/.test(value.trim()))
      return BigInt(value.trim());
    throw new Error(`${path}: expected an integer (number or decimal string)`);
  }

  if (p.type === 'address') {
    if (typeof value !== 'string' || !isAddress(value, { strict: false })) {
      throw new Error(`${path}: expected an address`);
    }
    return getAddress(value);
  }

  if (p.type === 'bool') {
    if (typeof value === 'boolean') return value;
    if (value === 'true' || value === 'false') return value === 'true';
    throw new Error(`${path}: expected a boolean`);
  }

  if (p.type === 'string') {
    if (typeof value !== 'string')
      throw new Error(`${path}: expected a string`);
    return value;
  }

  const fixedBytes = /^bytes(\d+)$/.exec(p.type);
  if (fixedBytes) {
    const n = Number(fixedBytes[1]);
    const hex = n === 32 ? expandBytes32(value, path) : value;
    if (typeof hex !== 'string' || !isHex(hex) || size(hex) !== n) {
      throw new Error(`${path}: expected ${n}-byte hex`);
    }
    return hex.toLowerCase();
  }

  if (p.type === 'bytes') {
    if (typeof value !== 'string' || !isHex(value))
      throw new Error(`${path}: expected hex bytes`);
    return value;
  }

  throw new Error(`${path}: unsupported ABI type ${p.type}`);
}

function expandBytes32(value: unknown, path: string): unknown {
  if (typeof value !== 'string') return value;
  const m = /^(id|role|str|ref):(.+)$/s.exec(value);
  if (!m) return value;
  const [, kind, rest] = m;
  try {
    if (kind === 'id') return idOf(rest);
    if (kind === 'role') return roleId(rest);
    if (kind === 'ref') return refId(rest);
    return shortString(rest);
  } catch (e) {
    throw new Error(`${path}: ${(e as Error).message}`);
  }
}

/** Recursively turns bigints into decimal strings so results are JSON-safe. */
export function jsonSafe<T>(value: T): unknown {
  if (typeof value === 'bigint') return value.toString();
  if (Array.isArray(value)) return value.map(jsonSafe);
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [
        k,
        jsonSafe(v),
      ]),
    );
  }
  return value;
}
