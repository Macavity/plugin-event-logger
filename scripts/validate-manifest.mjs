#!/usr/bin/env node
/**
 * Validates `plugin.json` against the published Valibot validator in
 * `@grove-notes/manifest-schema`. Uses `safeParsePluginManifest` so
 * issues are pretty-printed instead of thrown.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { safeParsePluginManifest } from '@grove-notes/manifest-schema';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = resolve(root, 'plugin.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));

const result = safeParsePluginManifest(manifest);

if (!result.success) {
  const count = result.issues.length;
  console.error(`plugin.json is invalid (${count} issue${count === 1 ? '' : 's'}):`);
  for (const issue of result.issues) {
    const path = issue.path?.map((p) => p.key).join('.') ?? '<root>';
    console.error(`  - ${path}: ${issue.message}`);
  }
  process.exit(1);
}

const { id, version } = result.output;
console.log(`plugin.json valid — id="${id}" v${version}`);
