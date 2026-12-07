// Fallback for `prisma migrate deploy` when Prisma's migration engine can't reach
// the database (seen with Supabase from Windows): applies
// prisma/migrations/*/migration.sql over the pg driver, each in a transaction,
// and records it in _prisma_migrations exactly as Prisma does, so later
// `prisma migrate deploy` runs see it as applied.
//
//   npm run db:migrate:pg        (uses DATABASE_URL from .env)
//
// Refuses to run against a schema that has tables but no migration history.
import "dotenv/config";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const count = async () => (await c.query("select count(*)::int n from information_schema.tables where table_schema = 'public'")).rows[0].n;

const before = await count();
await c.query(
  `CREATE TABLE IF NOT EXISTS "_prisma_migrations" ("id" VARCHAR(36) PRIMARY KEY NOT NULL, "checksum" VARCHAR(64) NOT NULL, "finished_at" TIMESTAMPTZ, "migration_name" VARCHAR(255) NOT NULL, "logs" TEXT, "rolled_back_at" TIMESTAMPTZ, "started_at" TIMESTAMPTZ NOT NULL DEFAULT now(), "applied_steps_count" INTEGER NOT NULL DEFAULT 0)`,
);
const done = new Set((await c.query(`select migration_name from "_prisma_migrations" where finished_at is not null and rolled_back_at is null`)).rows.map((r) => r.migration_name));
if (before > 0 && done.size === 0) {
  console.error(`The public schema already has ${before} tables but no migration history; not touching it.`);
  process.exit(1);
}

const dir = "prisma/migrations";
for (const name of fs.readdirSync(dir).filter((d) => fs.statSync(path.join(dir, d)).isDirectory()).sort()) {
  if (done.has(name)) {
    console.log(`skip   ${name}`);
    continue;
  }
  const sql = fs.readFileSync(path.join(dir, name, "migration.sql"));
  const checksum = crypto.createHash("sha256").update(sql).digest("hex");
  try {
    await c.query("BEGIN");
    await c.query(sql.toString("utf8"));
    await c.query(`insert into "_prisma_migrations" (id, checksum, finished_at, migration_name, applied_steps_count) values ($1, $2, now(), $3, 1)`, [crypto.randomUUID(), checksum, name]);
    await c.query("COMMIT");
    console.log(`apply  ${name}`);
  } catch (e) {
    await c.query("ROLLBACK");
    console.error(`FAILED ${name}: ${e.message}`);
    process.exit(1);
  }
}
console.log(`Done: ${await count()} tables in public.`);
await c.end();
