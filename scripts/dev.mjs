/**
 * DriveX local development orchestrator (`pnpm dev`).
 *
 * Starts the API first and only launches the web app once
 * `GET /api/v1/health` succeeds. Previously both processes started at the
 * same time via `concurrently`, so Vite accepted browser requests while
 * NestJS was still compiling in watch mode and every `/api/v1/*` call
 * failed with `ECONNREFUSED` http-proxy errors.
 *
 * Also fails fast (instead of a buried Prisma stack trace) when the
 * PostgreSQL port from DATABASE_URL is unreachable.
 *
 * Usage: node scripts/dev.mjs   (run via `pnpm dev` from the repo root)
 */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createConnection } from 'node:net';
import { resolve } from 'node:path';

const rootDir = resolve(new URL('..', import.meta.url).pathname);

function readEnvFile(path) {
  const values = {};
  if (!existsSync(path)) return values;
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (match) values[match[1]] = match[2].trim().replace(/^["']|["']$/g, '');
  }
  return values;
}

// Mirrors apps/api ConfigModule precedence: apps/api/.env, then repo-root .env.
const fileEnv = {
  ...readEnvFile(resolve(rootDir, '.env')),
  ...readEnvFile(resolve(rootDir, 'apps/api/.env')),
};
const envValue = (key) => process.env[key] ?? fileEnv[key];

const port = Number(envValue('PORT') ?? 3000);
const healthUrl = `http://127.0.0.1:${port}/api/v1/health`;
const HEALTH_TIMEOUT_MS = 180_000;
const POLL_INTERVAL_MS = 1_000;

const children = new Set();
let shuttingDown = false;
let exitCode = null;

function killChild(child) {
  if (child.exitCode !== null || child.signalCode) return;
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    child.kill('SIGTERM');
    setTimeout(() => {
      if (!child.exitCode && !child.signalCode) child.kill('SIGKILL');
    }, 5_000).unref();
  }
}

function shutdown(code, reason) {
  if (shuttingDown) return;
  shuttingDown = true;
  exitCode = code;
  if (reason) console.error(reason);
  for (const child of children) killChild(child);
  if (children.size === 0) process.exit(code);
}

process.on('SIGINT', () => shutdown(130));
process.on('SIGTERM', () => shutdown(143));

function spawnDev(args, label) {
  const child = spawn('pnpm', args, {
    cwd: rootDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: process.env,
  });
  children.add(child);
  child.on('error', (error) => {
    console.error(`[dev] Failed to start ${label}: ${error.message}`);
    shutdown(1);
  });
  child.on('exit', (code, signal) => {
    children.delete(child);
    if (shuttingDown) {
      if (children.size === 0) process.exit(exitCode ?? 1);
      return;
    }
    // One process ended: stop the other (same semantics as `concurrently -k`).
    shutdown(signal ? 1 : (code ?? 1));
  });
  return child;
}

function databaseTarget() {
  const raw = envValue('DATABASE_URL');
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return { host: url.hostname || 'localhost', port: Number(url.port || 5432) };
  } catch {
    return null;
  }
}

function canConnect(host, portNumber, timeoutMs = 3_000) {
  return new Promise((resolvePromise) => {
    const socket = createConnection({ host, port: portNumber });
    const done = (ok) => {
      socket.destroy();
      resolvePromise(ok);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

async function assertDatabaseReachable() {
  const target = databaseTarget();
  if (!target) return;
  if (await canConnect(target.host, target.port)) return;
  console.error(
    `[dev] PostgreSQL is not reachable at ${target.host}:${target.port} (DATABASE_URL).\n` +
      `[dev] Start it first, then re-run \`pnpm dev\`:\n` +
      `[dev]   pnpm db:up     # Docker (docker compose up -d)\n` +
      `[dev]   pnpm db:local  # embedded PostgreSQL fallback, no Docker`,
  );
  process.exit(1);
}

async function waitForApi(apiChild) {
  const deadline = Date.now() + HEALTH_TIMEOUT_MS;
  console.log(`[dev] API starting on port ${port}; waiting for ${healthUrl} ...`);
  while (Date.now() < deadline) {
    if (apiChild.exitCode !== null || apiChild.signalCode || shuttingDown) return false;
    try {
      const response = await fetch(healthUrl, { signal: AbortSignal.timeout(2_000) });
      if (response.ok) return true;
    } catch {
      // API not listening yet (still compiling in watch mode) — keep polling.
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, POLL_INTERVAL_MS));
  }
  console.error(`[dev] API did not become healthy within ${HEALTH_TIMEOUT_MS / 1000}s.`);
  return false;
}

async function main() {
  await assertDatabaseReachable();

  const api = spawnDev(['--filter', '@drivex/api', 'dev'], 'api');
  if (!(await waitForApi(api))) {
    if (!shuttingDown) {
      shutdown(1, '[dev] API failed to start; see the [api] output above for the cause.');
    }
    return;
  }

  console.log('[dev] API is healthy; starting web app...');
  spawnDev(['--filter', '@drivex/web', 'dev'], 'web');
}

main().catch((error) => {
  console.error(error);
  shutdown(1);
});
