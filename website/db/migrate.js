#!/usr/bin/env node
'use strict';

// Ordered, checksum-verified PostgreSQL migrations. The caller supplies a local
// socket/service-file connection via standard libpq PG* variables or PGSERVICE.
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const root = __dirname;
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'migrations.json'), 'utf8'));
const names = manifest.migrations;
if (!Array.isArray(names) || names.length === 0 || new Set(names).size !== names.length ||
    names.some(name => !/^\d{8,14}_[a-z0-9_]+\.sql$/.test(name))) {
  throw new Error('Invalid migration manifest');
}

const migrations = names.map(version => {
  const file = path.join(root, 'migrations', version);
  const body = fs.readFileSync(file, 'utf8');
  if (/^\s*(begin|commit)\s*;/im.test(body)) {
    throw new Error(`Migration must not control its own transaction: ${version}`);
  }
  return {version, file, checksum: crypto.createHash('sha256').update(body).digest('hex')};
});

const quotePsql = value => "'" + value.replaceAll('\\', '\\\\').replaceAll("'", "\\'") + "'";
const sql = [
  '\\set ON_ERROR_STOP on',
  `CREATE TABLE IF NOT EXISTS public.petrans_schema_migrations (
    version text PRIMARY KEY CHECK (version ~ '^[0-9]{8,14}_[a-z0-9_]+[.]sql$'),
    checksum text NOT NULL CHECK (checksum ~ '^[a-f0-9]{64}$'),
    applied_at timestamptz NOT NULL DEFAULT now()
  );`,
  'ALTER TABLE public.petrans_schema_migrations ENABLE ROW LEVEL SECURITY;',
  'REVOKE ALL ON public.petrans_schema_migrations FROM PUBLIC, anon, authenticated, service_role;',
  'SELECT pg_advisory_lock(74192612019);'
];

for (const migration of migrations) {
  const version = migration.version.replaceAll("'", "''");
  const checksum = migration.checksum;
  sql.push(`SELECT EXISTS (SELECT 1 FROM public.petrans_schema_migrations WHERE version='${version}') AS applied,
    coalesce((SELECT checksum='${checksum}' FROM public.petrans_schema_migrations WHERE version='${version}'), false) AS checksum_ok \\gset`);
  sql.push('\\if :applied');
  sql.push('  \\if :checksum_ok');
  sql.push(`    \\echo "Already applied: ${version}"`);
  sql.push('  \\else');
  sql.push(`    \\echo "Migration checksum mismatch: ${version}"`);
  sql.push('    \\quit 3');
  sql.push('  \\endif');
  sql.push('\\else');
  sql.push('  BEGIN;');
  sql.push(`  \\i ${quotePsql(migration.file)}`);
  sql.push(`  INSERT INTO public.petrans_schema_migrations(version,checksum) VALUES ('${version}','${checksum}');`);
  sql.push('  COMMIT;');
  sql.push(`  \\echo "Applied: ${version}"`);
  sql.push('\\endif');
}
sql.push('SELECT pg_advisory_unlock(74192612019);');

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'petrans-migrations-'));
const wrapper = path.join(tempDir, 'apply.psql');
try {
  fs.writeFileSync(wrapper, sql.join('\n') + '\n', {mode: 0o600});
  const result = spawnSync(process.env.PSQL_BIN || 'psql', ['-X', '-v', 'ON_ERROR_STOP=1', '-f', wrapper], {
    stdio: 'inherit', env: process.env
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exitCode = result.status || 1;
} finally {
  fs.rmSync(tempDir, {recursive: true, force: true});
}
