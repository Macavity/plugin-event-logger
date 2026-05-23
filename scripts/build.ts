// Produces dist/ from sources: the bundled main.js + a validated copy
// of plugin.json. Re-validates the manifest first so schema regressions
// fail here instead of at install or release time.
//
// Sequence:
//   1. gen-events  — write src/generated/events.ts from the SDK's events.d.ts
//   2. tsc         — typecheck (no emit)
//   3. bun build   — bundle src/main.ts → dist/main.js (ESM, sdk externalized)
//   4. manifest    — validate plugin.json, copy into dist/ alongside main.js
//
// The dist/ layout matches exactly what gets symlinked at install time
// and what gets zipped for a marketplace release.

import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePluginManifest } from '@grove-notes/manifest-schema';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const distDir = resolve(root, 'dist');

function run(cmd: string[], label: string): void {
  const proc = Bun.spawnSync({
    cmd,
    cwd: root,
    stdout: 'inherit',
    stderr: 'inherit',
  });
  if (proc.exitCode !== 0) {
    console.error(`\n${label} failed.`);
    process.exit(proc.exitCode ?? 1);
  }
}

async function buildManifest(): Promise<void> {
  const src = resolve(root, 'plugin.json');
  const dst = resolve(distDir, 'plugin.json');
  const raw = JSON.parse(await readFile(src, 'utf-8')) as unknown;
  const validated = parsePluginManifest(raw);
  await writeFile(dst, JSON.stringify(validated, null, 2) + '\n', 'utf-8');
  console.log('  plugin.json');
}

async function copyAuxiliary(): Promise<void> {
  for (const name of ['LICENSE', 'README.md']) {
    const src = resolve(root, name);
    if (!existsSync(src)) continue;
    await copyFile(src, resolve(distDir, name));
    console.log(`  ${name}`);
  }
}

run(['bun', 'run', resolve(here, 'gen-events.ts')], 'gen-events');
run(['bunx', 'tsc', '-p', 'tsconfig.json', '--noEmit'], 'typecheck');

// Clear dist/ for a clean rebuild — guards against stale artifacts when
// source files are renamed or deleted.
await rm(distDir, { recursive: true, force: true });
await mkdir(distDir, { recursive: true });

run(
  [
    'bun',
    'build',
    'src/main.ts',
    '--outdir',
    'dist',
    '--target=browser',
    '--format=esm',
    '--external=@grove-notes/plugin-sdk',
    '--sourcemap=external',
  ],
  'bun build',
);

await buildManifest();
await copyAuxiliary();

console.log('\nBuild complete. dist/ is ready to symlink or zip.');
