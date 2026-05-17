# event-logger

Reference plugin that subscribes to every catalog event and logs each payload to the renderer console. Useful as a smoke test that the event bus and plugin host are wired up correctly, and as a template for new plugins.

The repo exists to validate the plugin architecture end-to-end from outside the host monorepo: TypeScript source compiles to `dist/main.js`, the on-disk shipping manifest (`plugin.json`) is validated against the marketplace schema, and the runtime manifest (`package.json`) is what the host loader reads at activation time.

## Install

```
npm install
npm run build
```

Then copy this directory (or a release tarball) into the host's per-workspace plugin directory and re-open the workspace. The renderer DevTools console should show:

```
[plugin:event-logger] activated for workspace <id> @ <path>
[plugin:event-logger] subscribed to 5 events
```

Editing and saving a document fires `document.contentChanged` and `document.saved`.

## Layout

| Path | Purpose |
|---|---|
| `src/main.ts` | Plugin source. Extends the host-injected `Plugin` class; types come from `@grove/plugin-api`. |
| `vendor/grove-plugin-api/` | Verbatim copy of the upstream plugin-api source as `.d.ts`. Stand-in until that package is published to npm. The `tsconfig.json` `paths` mapping makes `import 'from @grove/plugin-api'` resolve here. |
| `plugin.json` | Marketplace shipping manifest. Validated against `@grove-notes/manifest-schema`. |
| `package.json` | npm metadata **and** runtime manifest. The `grove.apiVersion` field is what the host reads on load. |
| `scripts/validate-manifest.mjs` | Validates `plugin.json` against the JSON Schema shipped by `@grove-notes/manifest-schema` (via `ajv`). |

## Scripts

| Command | What it does |
|---|---|
| `npm run build` | `tsc` → `dist/main.js` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run validate` | Validates `plugin.json` against the published JSON Schema |
| `npm run clean` | `rm -rf dist` |

## Replacing the vendored plugin-api once it's on npm

1. `npm install --save-dev @grove/plugin-api`
2. Delete `vendor/grove-plugin-api/` and the `paths` block in `tsconfig.json`
3. The `import type { Plugin } from '@grove/plugin-api'` in `src/main.ts` already matches the eventual published shape — no source edits needed.

## Findings — what still needs solving

Things this repo surfaced while standing up the first standalone plugin against the architecture:

- **`@grove/plugin-api` is not yet on npm.** Hence the `vendor/` workaround above. The vendored files are `.d.ts` because the runtime class is host-injected, not imported — only types need to resolve at compile time.
- **`@grove-notes/manifest-schema@0.1.0` ships a broken ESM build.** Its compiled `dist/*.js` files use extensionless relative imports (`from './common'` instead of `from './common.js'`), which Node's strict ESM resolver rejects in current Node versions. The first version of `scripts/validate-manifest.mjs` used `safeParsePluginManifest` directly and failed with `ERR_MODULE_NOT_FOUND`. Switched to validating against the shipped `schemas/plugin.schema.json` with `ajv`, which is the path the package's own README recommends for IDE / CI. Needs an upstream fix in the package's build pipeline (likely `"moduleResolution": "NodeNext"` or an explicit `.js`-extension rewrite step).
- **Two npm audit findings (high)** for transitive `valibot` ReDoS via `@grove-notes/manifest-schema`. No fix available upstream; devDependency-only, but worth tracking.
- **Runtime manifest vs marketplace manifest is duplicated.** `package.json` carries the runtime-loader fields (`name`, `version`, `main`, `grove.apiVersion`), while `plugin.json` carries the marketplace-shipping fields (localized `name`/`description`, `frontends`, `minGroveVersion`, …). `id` and `version` end up in both. Worth deciding whether the marketplace pipeline should derive one from the other, or whether the two remain parallel by design.
