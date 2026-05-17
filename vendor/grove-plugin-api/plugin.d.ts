import type { EventBus } from './events';
import type { EventMap } from './generated/events';
import type { RegistriesFacade } from './registries';

/**
 * Identifies a workspace to a plugin. Plugins use `id` to scope their own
 * data; `path` is informational and may not be writable from the renderer
 * depending on the platform.
 */
export interface PluginWorkspace {
  id: string;
  path: string;
}

/**
 * Per-plugin logger. The host injects a logger that prefixes the plugin id
 * so output is greppable. Plugins should not use `console.*` directly.
 */
export interface PluginLogger {
  info: (...args: unknown[]) => void;
  warn: (...args: unknown[]) => void;
  error: (...args: unknown[]) => void;
}

/**
 * Manifest fields the Plugin class exposes to plugin code via `this.manifest`.
 * Mirrors the wire shape from `GET /api/workspaces/:id/plugins`.
 *
 * This is the in-memory representation Grove holds after loading a plugin
 * off disk. Distinct from the on-disk marketplace shipping manifest defined
 * by `@grove-notes/manifest-schema` (its `PluginManifest` type), which is the
 * static file an author commits to their repo.
 */
export interface LoadedPluginManifest {
  /** Unique plugin id (also the directory name). */
  name: string;
  /** Plugin's semver. */
  version: string;
  /** URL of the plugin's main entry. */
  entryUrl: string;
  /** Grove plugin API version targeted. */
  apiVersion: number;
}

/**
 * JSON storage API exposed to plugins via `this.loadData()` /
 * `this.saveData(value)`. The host wraps the HTTP routes
 * `GET/PUT /api/workspaces/:id/plugins/:pluginId/data`.
 */
export interface PluginDataApi {
  load(): Promise<unknown>;
  save(value: unknown): Promise<void>;
}

/**
 * Activation context passed to plugins. Phase 1 surface (`bus`, `logger`,
 * `workspace`) is preserved; Phase 3 adds `manifest`, `registries`, and
 * `data` so the Plugin class methods have everything they need without
 * separate parameters.
 *
 * Plugin authors who extend the `Plugin` class don't usually access `ctx`
 * directly — the class exposes the relevant pieces as `this.bus`,
 * `this.workspace`, `this.logger`, `this.manifest`, plus the convenience
 * methods (`addCommand`, `loadData`, etc.). `ctx` is what the host hands
 * to legacy `LegacyPluginObject` plugins and to the Plugin class
 * constructor.
 */
export interface PluginContext {
  bus: EventBus<EventMap>;
  logger: PluginLogger;
  workspace: PluginWorkspace;
  manifest: LoadedPluginManifest;
  registries: RegistriesFacade;
  data: PluginDataApi;
}

/**
 * Legacy Phase 1 plugin shape. A module exporting `{ onActivate, onDeactivate }`
 * is still loadable by the host. The `Plugin` class is the recommended API
 * going forward; this shape stays as an escape hatch for tiny plugins that
 * don't need the class's auto-cleanup or convenience methods.
 */
export interface LegacyPluginObject {
  onActivate?(ctx: PluginContext): void | Promise<void>;
  onDeactivate?(): void | Promise<void>;
}

/**
 * Shape of a plugin's on-disk `package.json`. Plugin authors populate this
 * file; the server reads it, validates it, and returns the wire-shaped
 * manifest from `GET /api/workspaces/:id/plugins`.
 */
export interface PluginPackageJson {
  /** Unique plugin id. Must equal the directory name. */
  name: string;
  /** Semver. Surfaced for logs; not interpreted by the host. */
  version: string;
  /** Relative path of the JS entry within the plugin directory. */
  main: string;
  grove: {
    /**
     * Grove plugin API version the plugin targets. The host accepts plugins
     * targeting an apiVersion it knows; higher values are skipped with a
     * logged warning until the host supports them.
     */
    apiVersion: 1;
    /**
     * Lower-case file extensions (without leading dot) the plugin's file
     * handlers will register for. Declared in the manifest so the server
     * can union them into its document allowlist without executing plugin
     * code. The renderer-side `addFileHandler({ extensions })` call is
     * still authoritative for runtime mounting; this is the gate the
     * server uses for `GET /documents/read` and friends.
     */
    fileExtensions?: string[];
  };
}
