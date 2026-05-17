/**
 * Phase 3 plugin contribution shapes and the host-provided registry facade.
 *
 * Plugin authors don't usually call into `RegistriesFacade` directly — they
 * use the `Plugin` class's `addCommand`, `addSidebarPanel`, etc. The facade
 * is the seam between the framework-agnostic `@grove/plugin-api` package
 * and the renderer-side Pinia stores that actually back the surfaces.
 *
 * Surfaces that show rich plugin UI accept a single render shape:
 *   `(el: HTMLElement) => void | (() => void)`
 * The plugin author renders into `el` with whatever framework they choose
 * (Vue, React, Svelte, vanilla DOM). The optional return is a teardown
 * callback fired when the surface unmounts.
 */
import type { PluginWorkspace } from './plugin';

/**
 * Render function for surfaces that show rich plugin UI. Receives an
 * empty container element. Returns an optional teardown that runs when
 * the surface unmounts (panel hides, settings tab closes, etc.).
 */
export type RenderFn = (el: HTMLElement) => void | (() => void);

/**
 * A plugin's contribution disposes its registration when called. The
 * Plugin base class collects these and runs them on unload.
 */
export type Disposable = () => void;

/**
 * Context passed to a slash-menu command callback. Phase 3 keeps this
 * minimal — the workspace is always available, an editor surface comes
 * later. Plugins close over `this` for richer state.
 */
export interface SlashCommandContext {
  workspace: PluginWorkspace;
}

export interface SlashMenuItem {
  /** Unique within the registry. The Plugin class auto-prefixes with the plugin id. */
  id: string;
  title: string;
  description?: string;
  /** Icon name; the host resolves it to a component. Free-form for now. */
  icon?: string;
  /** Optional grouping label; items in the same group cluster in the menu. */
  group?: string;
  /** Invoked when the user picks the item. */
  command: (ctx: SlashCommandContext) => void;
  /** Items with lower `order` appear first; default `0`. */
  order?: number;
  isVisible?: (ctx: SlashCommandContext) => boolean;
}

export interface SidebarPanel {
  id: string;
  title: string;
  icon?: string;
  /** Renders panel content into the provided element. */
  render: RenderFn;
  /** Sort order among sidebar panels; lower is earlier. */
  order?: number;
}

/**
 * A top-level view inside the Inspector (the right sidebar). The Inspector
 * shows one inspector view at a time, picked via a pill-style icon selector
 * at the top of the panel.
 *
 * Built-in views (Document, AI) live in the same registry but the frontend
 * additionally supplies a Vue component for direct mounting. Plugin authors
 * use `render(el)` and a string `icon`.
 */
export interface InspectorView {
  /** Stable id. The Plugin class auto-prefixes with the plugin name. */
  id: string;
  /** Human-readable title shown as the selector button tooltip / aria-label. */
  title: string;
  /** Icon name; the host resolves it to an icon component. Free-form for now. */
  icon?: string;
  /** Renders the view body into the provided element. */
  render: RenderFn;
  /** Sort order among inspector views; lower is earlier. */
  order?: number;
}

export interface StatusBarItem {
  id: string;
  /** Which side of the status bar to render on. */
  position: 'left' | 'right';
  render: RenderFn;
  order?: number;
  isVisible?: () => boolean;
}

export interface SettingsTab {
  id: string;
  title: string;
  icon?: string;
  render: RenderFn;
  order?: number;
}

/**
 * Mirrors the existing `useDocumentActionStore` shape (PR #36). The Plugin
 * class wraps it so plugins use the same idiom for all five surfaces.
 */
export interface DocumentActionContext {
  workspaceId: string;
  documentPath: string;
}

export interface DocumentAction {
  id: string;
  /** Display label or a function returning the localized string. */
  label: string | (() => string);
  icon?: string;
  order?: number;
  isVisible?: (ctx: DocumentActionContext) => boolean;
  isEnabled?: (ctx: DocumentActionContext) => boolean;
  run: (ctx: DocumentActionContext) => void | Promise<void>;
}

/**
 * Context passed to a property editor's `render` function. The editor
 * mounts into `el`, reads the current value via `getValue`, writes new
 * values via `commit`, and subscribes to host-side updates via the
 * `on*` channels.
 */
export interface PropertyEditorContext {
  /** Empty container element to render into. */
  el: HTMLElement;
  /** The property key being edited (read-only after mount). */
  propertyKey: string;
  /** Returns the current value (live; reflects host-side mutations). */
  getValue: () => unknown;
  /** Returns whether the editor should render in disabled mode. */
  isDisabled: () => boolean;
  /** Commits a new value. Triggers a debounced save in the host. */
  commit: (value: unknown) => void;
  /**
   * Subscribes to value/disabled changes from the host. The handler
   * fires whenever either changes. Returns an unsubscribe.
   */
  onChange: (handler: () => void) => () => void;
}

/**
 * A property editor contributes a typed editing surface for note
 * frontmatter. Built-ins (`text`, `date`, `url`, `number`, `boolean`,
 * `select`, `tags`, `icon`) register through the same registry.
 *
 * Plugins author against `render(ctx)`; the host's frontend allows
 * built-ins to additionally supply a Vue component reference for
 * direct mounting.
 */
export interface PropertyEditor {
  /** Stable id used as the type identifier in the workspace meta. */
  id: string;
  /** Human-readable label shown in the type-picker dropdown. */
  label: string;
  /** Icon name shown in the type-picker dropdown and as the row's prefix. */
  icon: string;
  /** Initial value when the user first picks this type for a property. */
  defaultValue: () => unknown;
  /**
   * Optional shape predicate used as a fallback when no explicit type is
   * registered for a property. The first registered editor whose
   * `matches(value)` returns true wins. Built-ins set this to preserve
   * today's shape-inference behaviour.
   */
  matches?: (value: unknown) => boolean;
  /** Renders the editor into the supplied element. */
  render: (ctx: PropertyEditorContext) => void | (() => void);
}

/**
 * Context passed to a file handler's `render` function. The handler
 * mounts into `el`, receives the document's text content, pushes
 * updates via `update`, and subscribes to external file changes via
 * `onExternalChange`.
 *
 * The handler does not own saving. Grove debounces `update()` calls and
 * writes via the same autosave pipeline used for markdown documents —
 * plugins just call `update(next)` whenever their UI changes the
 * content, and Grove handles persistence.
 */
export interface FileHandlerContext {
  /** Empty container element to render into. */
  el: HTMLElement;
  /** Workspace-relative path of the open document. */
  path: string;
  /** Initial UTF-8 content of the file. */
  content: string;
  /**
   * Push new content. Grove debounces and autosaves to disk; the
   * handler does not need to call save explicitly.
   */
  update: (next: string) => void;
  /**
   * Subscribe to externally-driven content changes (e.g. user opens
   * the same file in a second tab and edits it there, or a sync
   * process rewrites the file). The handler should update its view
   * to reflect the new content. Returns an unsubscribe.
   */
  onExternalChange: (handler: (content: string) => void) => () => void;
  /**
   * Mark the document dirty/clean. Grove's autosave loop drives this
   * automatically when `update()` is called, but handlers can also
   * mark dirty manually (e.g. for transient UI state that shouldn't
   * persist yet).
   */
  setDirty: (dirty: boolean) => void;
}

/**
 * A file handler renders a file's contents inside an Editor shell.
 * Built-ins (`grove.markdown`, `grove.raw-text`) use the same registry
 * as plugin-contributed handlers; the seam between them is whether the
 * registration came from the host bootstrap or a plugin.
 *
 * Resolution at file-open time:
 *   1. user preference `fileHandlers[extension]` if it points at a
 *      registered handler
 *   2. first registered handler whose `extensions` array contains the
 *      file's extension (default claim)
 *   3. user preference `fileHandlerDefault` if set
 *   4. the host-provided `grove.raw-text` fallback
 *
 * The `extensions` list is the handler's default claim — it's not a
 * gate on what the user can pick. The settings UI lists every
 * registered handler in every dropdown, so a user can route `.yaml`
 * through Milkdown if they want.
 *
 * v1 is text-only (UTF-8 strings). Binary content handlers will gain
 * a separate capability flag in a future API version.
 */
export interface FileHandler {
  /** Stable id. The Plugin class auto-prefixes plugin handlers with the plugin name. */
  id: string;
  /** Lower-case file extensions (without leading dot) this handler claims as a default. */
  extensions: string[];
  /** Human-readable label shown in the settings dropdown and the per-tab switcher. */
  displayName: string;
  /** Icon name; the host resolves it to a component. Free-form for now. */
  icon?: string;
  capabilities?: {
    /** True when the handler does not call `update()` — Grove hides the dirty indicator. */
    readOnly?: boolean;
    /**
     * Contribute an entry to the "New file" menu. The label is shown in
     * the dropdown; `stub()` returns the initial UTF-8 contents for a
     * newly created file. If omitted, the handler does not contribute
     * a new-file entry (it can still open existing files).
     */
    newFile?: {
      label: string;
      stub: () => string;
    };
  };
  /** Renders the handler into the supplied element. */
  render: (ctx: FileHandlerContext) => void | (() => void);
}

/**
 * Per-surface registry contract injected by the host.
 *
 * Each `register` returns a `Disposable` that removes the registration.
 * The Plugin class collects these and runs them on unload, so plugins
 * never need to call `unregister` themselves.
 */
export interface SurfaceRegistry<T extends { id: string }> {
  register(item: T): Disposable;
  unregister(id: string): void;
}

/**
 * Bundle of all surface registries the host wires up. Lives on
 * `PluginContext.registries`. Built by the renderer's plugin host
 * service from the underlying Pinia stores.
 */
export interface RegistriesFacade {
  slashMenu: SurfaceRegistry<SlashMenuItem>;
  sidebarPanels: SurfaceRegistry<SidebarPanel>;
  statusBar: SurfaceRegistry<StatusBarItem>;
  settings: SurfaceRegistry<SettingsTab>;
  documentActions: SurfaceRegistry<DocumentAction>;
  propertyEditors: SurfaceRegistry<PropertyEditor>;
  inspectorViews: SurfaceRegistry<InspectorView>;
  fileHandlers: SurfaceRegistry<FileHandler>;
}
