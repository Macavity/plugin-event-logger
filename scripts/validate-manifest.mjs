#!/usr/bin/env node
/**
 * Validates plugin.json against the JSON Schema shipped by
 * @grove-notes/manifest-schema. This mirrors the official IDE / CI path
 * described in that package's README (`$schema` reference + ajv).
 *
 * The package also exports `parsePluginManifest` from its compiled ESM
 * dist, but as of 0.1.0 that build emits extensionless relative imports
 * (`from './common'` instead of `from './common.js'`) which Node's strict
 * ESM resolver rejects. Filed upstream — using the JSON Schema in the
 * meantime keeps this script honest about what plugin authors will
 * actually be able to do.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const manifestPath = resolve(root, 'plugin.json');
const schemaPath = resolve(
  root,
  'node_modules/@grove-notes/manifest-schema/schemas/plugin.schema.json',
);

const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
const schema = JSON.parse(readFileSync(schemaPath, 'utf-8'));

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
const validate = ajv.compile(schema);

if (!validate(manifest)) {
  const errors = validate.errors ?? [];
  console.error(`plugin.json is invalid (${errors.length} issue${errors.length === 1 ? '' : 's'}):`);
  for (const err of errors) {
    console.error(`  - ${err.instancePath || '<root>'} ${err.message}`);
  }
  process.exit(1);
}

console.log(`plugin.json valid — id="${manifest.id}" v${manifest.version}`);
