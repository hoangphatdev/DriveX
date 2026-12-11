/**
 * Local-development PostgreSQL 16 fallback for environments without Docker.
 * The canonical path remains `docker compose up -d` (see docker-compose.yml).
 *
 * Usage: node scripts/dev-db.mjs
 * Data directory: .data/postgres (gitignored)
 */
import EmbeddedPostgres from 'embedded-postgres';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const databaseDir = resolve(process.cwd(), '.data/postgres');
mkdirSync(databaseDir, { recursive: true });

const pg = new EmbeddedPostgres({
  databaseDir,
  user: 'drivex',
  password: 'drivex',
  port: Number(process.env.DATABASE_PORT ?? 5432),
  persistent: true,
  autoRehydrateSymlinks: true,
  onLog: (message) => {
    if (process.env.DEV_DB_VERBOSE === 'true') console.log(`[postgres] ${message}`);
  },
  onError: (message) => console.error(`[postgres] ${message}`),
});

async function main() {
  if (!existsSync(resolve(databaseDir, 'PG_VERSION'))) {
    await pg.initialise();
  }

  await pg.start();

  try {
    await pg.createDatabase('drivex');
    console.log('Created database drivex');
  } catch {
    console.log('Database drivex already exists');
  }

  console.log('DriveX local PostgreSQL is listening on port 5432');
  console.log('Connection: postgresql://drivex:drivex@localhost:5432/drivex?schema=public');
  process.stdin.resume();

  const shutdown = async () => {
    console.log('Stopping local PostgreSQL...');
    await pg.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
