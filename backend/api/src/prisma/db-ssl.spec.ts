import { readFileSync } from 'node:fs';
import { SUPABASE_ROOT_CA, poolConfig } from './db-ssl.js';

describe('poolConfig', () => {
  const base =
    'postgresql://user:pw@aws-0-eu-west-1.pooler.supabase.com:6543/postgres';

  it('passes a URL without a root CA through unchanged', () => {
    expect(poolConfig(base)).toEqual({ connectionString: base });
    expect(poolConfig('not a url')).toEqual({ connectionString: 'not a url' });
  });

  it('verifies against the embedded Supabase CA without reading the file', () => {
    const cfg = poolConfig(
      `${base}?sslmode=verify-full&sslrootcert=./certs/supabase-prod-ca-2021.crt`,
    );
    // pg lets URL parameters override `ssl`, so they must be gone
    expect(new URL(cfg.connectionString!).search).toBe('');
    expect(cfg.ssl).toEqual({ ca: SUPABASE_ROOT_CA, rejectUnauthorized: true });
  });

  it('keeps the embedded CA identical to certs/supabase-prod-ca-2021.crt', () => {
    expect(SUPABASE_ROOT_CA).toBe(
      readFileSync('certs/supabase-prod-ca-2021.crt', 'utf8').trim(),
    );
  });
});
