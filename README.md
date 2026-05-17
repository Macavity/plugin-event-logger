# event-logger

First standalone [Grove](https://github.com/grove-notes/grove) plugin — lives outside the Grove monorepo, builds from TypeScript, and ships a marketplace-shaped `plugin.json` alongside the runtime `package.json`.

Functionally identical to the in-repo reference at `grove/plugins/examples/event-logger`: subscribes to every event in the catalog and logs each payload to the renderer console. The reason this exists as its own repo is to surface what's missing in the plugin architecture before it can support real third-party authors.

## Install

```
npm install
npm run build
```

Then copy this directory (or a release tarball) into a Grove workspace:

```
cp -R . <your-workspace>/.grove/plugins/event-logger/
```

Re-open the workspace. The renderer DevTools console should show:

```
[plugin:event-logger] activated for workspace <id> @ <path>
[plugin:event-logger] subscribed to 5 events
```

Edit and save a document to see `document.contentChanged` and `document.saved` fire.

## Layout

| Path | Purpose |
|---|---|
| `src/main.ts` | Plugin source. Extends `globalThis.grove.Plugin`; types come from `@grove/plugin-api`. |
| `vendor/grove-plugin-api/` | Verbatim copy of the upstream `@grove/plugin-api` source. Stand-in until that package is published to npm. The `tsconfig.json` `paths` mapping makes the `import 'from @grove/plugin-api'` resolve here. |
| `plugin.json` | Marketplace shipping manifest. Validated against `@grove-notes/manifest-schema`. |
| `package.json` | npm metadata **and** runtime manifest. The `grove.apiVersion` field is what the host reads on load. |
| `scripts/validate-manifest.mjs` | Validates `plugin.json` against the JSON Schema shipped by `@grove-notes/manifest-schema` (via `ajv`). |

## Scripts

| Command | What it does |
|---|---|
| `npm run build` | `tsc` → `dist/main.js` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run validate` | Validates `plugin.json` against `@grove-notes/manifest-schema` |
| `npm run clean` | `rm -rf dist` |

## Replacing the vendored API once `@grove/plugin-api` is on npm

1. `npm install --save-dev @grove/plugin-api`
2. Delete `vendor/grove-plugin-api/` and the `paths` block in `tsconfig.json`
3. The `import type { Plugin } from '@grove/plugin-api'` in `src/main.ts` already matches the eventual published shape — no source edits needed.

## Findings — what still needs solving

Things this repo surfaced while standing up the first standalone Grove plugin:

- **`@grove/plugin-api` is not yet on npm.** Hence the `vendor/` workaround above. The vendored files are `.d.ts` because the runtime class is host-injected, not imported.
- **`@grove-notes/manifest-schema@0.1.0` ships a broken ESM build.** Its compiled `dist/*.js` files use extensionless relative imports (`from './common'` instead of `from './common.js'`), which Node's strict ESM resolver rejects in current Node versions. The first version of `scripts/validate-manifest.mjs` used `safeParsePluginManifest` directly and failed with `ERR_MODULE_NOT_FOUND`. Switched to validating against the shipped `schemas/plugin.schema.json` with `ajv`, which is the path the package's own README recommends for IDE / CI. The aggregator package itself needs an upstream fix (its `tsconfig.build.json` likely needs `"moduleResolution": "NodeNext"` or an explicit `.js` rewrite step).
- **Two npm audit findings (high)** for transitive `valibot` ReDoS via `@grove-notes/manifest-schema`. No fix available upstream; devDependency-only, but worth tracking.
- **Plugin runtime manifest vs marketplace manifest is duplicated.** `package.json` carries the runtime-loader fields (`name`, `version`, `main`, `grove.apiVersion`), while `plugin.json` carries the marketplace-shipping fields (localized `name`/`description`, `frontends`, `minGroveVersion`, …). The version and id are duplicated across both. Worth deciding whether the marketplace pipeline should derive one from the other, or if they stay parallel by design.
