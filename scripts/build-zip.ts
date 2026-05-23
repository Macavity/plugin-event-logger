// Produces package.zip from dist/ in the repo root. The marketplace
// install flow expects a fixed `package.zip` filename — versioning is
// carried by the GitHub release tag, not the asset name. plugin.json
// sits at the zip root, with main.js next to it. Re-validates the
// manifest before zipping.
//
// Requires the `zip` CLI (preinstalled on macOS / most Linux distros;
// installable via `apt-get install zip` / `brew install zip`).

import { existsSync, readFileSync, rmSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePluginManifest } from '@grove-notes/manifest-schema';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const distDir = resolve(root, 'dist');

if (!existsSync(distDir)) {
  console.error('dist/ does not exist. Run `bun run build` first.');
  process.exit(1);
}

const manifestRaw = JSON.parse(readFileSync(resolve(distDir, 'plugin.json'), 'utf-8')) as unknown;
let manifest: ReturnType<typeof parsePluginManifest>;
try {
  manifest = parsePluginManifest(manifestRaw);
} catch (err) {
  console.error('dist/plugin.json failed validation:');
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}

const entry = resolve(distDir, manifest.entry);
if (!existsSync(entry)) {
  console.error(`Manifest entry "${manifest.entry}" is missing from dist/.`);
  process.exit(1);
}

// Fixed filename — the GitHub release tag carries the version.
const zipName = 'package.zip';
const zipPath = resolve(root, zipName);
if (existsSync(zipPath)) rmSync(zipPath);

const proc = Bun.spawnSync({
  cmd: ['zip', '-rq', zipPath, '.'],
  cwd: distDir,
  stdout: 'inherit',
  stderr: 'inherit',
});

if (proc.exitCode !== 0) {
  console.error('zip failed — is the `zip` CLI installed?');
  process.exit(proc.exitCode ?? 1);
}

const bytes = statSync(zipPath).size;
const kib = (bytes / 1024).toFixed(1);
console.log(`Built ${zipName}  (${kib} KiB)`);
console.log('Contents are zipped from the dist/ root — plugin.json at the top level.');
