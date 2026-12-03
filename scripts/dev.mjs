import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const devVarsPath = resolve(rootDir, 'apps/api/.dev.vars');

function logStep(message) {
  console.log(`\x1b[35m[favory]\x1b[0m ${message}`);
}

function runNpmSync(args, extraEnv = {}) {
  const result = spawnSync('npm', args, {
    cwd: rootDir,
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, ...extraEnv },
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

// 1. Install workspace dependencies automatically if missing
const requiredBins = [
  resolve(rootDir, 'node_modules/concurrently'),
  resolve(rootDir, 'node_modules/wrangler'),
  resolve(rootDir, 'node_modules/expo'),
];

if (requiredBins.some((pkgPath) => !existsSync(pkgPath))) {
  logStep('Installing workspace dependencies...');
  runNpmSync(['install']);
}

// 2. Generate apps/api/.dev.vars with a strong random JWT_SECRET if missing
if (!existsSync(devVarsPath)) {
  const secret = randomBytes(32).toString('hex');
  const contents = [
    '# Auto-generated local development secrets for Wrangler',
    'CORS_ORIGIN=http://localhost:8081,http://127.0.0.1:8081',
    `JWT_SECRET=${secret}`,
    '',
  ].join('\n');

  writeFileSync(devVarsPath, contents, { encoding: 'utf8', mode: 0o600 });
  logStep('Created apps/api/.dev.vars with a generated local JWT_SECRET.');
}

// 3. Apply any pending local Cloudflare D1 SQLite migrations non-interactively
logStep('Applying local D1 SQLite migrations...');
runNpmSync(['run', 'db:migrate:local'], { CI: 'true' });

// 4. Boot Hono Worker (:8787) and Universal Expo app (:8081 / Expo Go) together
logStep('Starting Worker API (:8787) and Universal Expo app (:8081 + Expo Go)...');
const devProcess = spawn('npm', ['run', 'dev:servers'], {
  cwd: rootDir,
  stdio: 'inherit',
  shell: true,
});

devProcess.on('exit', (code) => {
  process.exit(code ?? 0);
});
