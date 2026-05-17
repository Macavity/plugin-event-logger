// AUTO-GENERATED — do not edit. Source: contract/asyncapi.yaml
// Regenerate with: pnpm gen:contracts

/**
 * Maps Grove event names to their payload shapes.
 *
 * Generated from `components.messages` in contract/asyncapi.yaml. The bus
 * in `@grove/core` and any future wire transport both consume this map.
 *
 * Plugin authors can extend the catalog locally via TS module
 * augmentation:
 *
 *   declare module '@grove/core' {
 *     interface EventMap {
 *       'my-plugin.thing-happened': { id: string };
 *     }
 *   }
 */
export interface EventMap {
  /** Asset uploaded — A binary asset was uploaded into the active workspace. — scope: wire */
  'asset.uploaded': {
    /** Stable identifier of the workspace receiving the asset. */
    workspaceId: string;
    /** Workspace-relative path of the stored asset. */
    assetPath: string;
  };
  /** Databases flag toggled — The "databases" feature flag changed value. Listeners rebuild cached schema state and re-evaluate UI gates. — scope: local */
  'databases.refresh': {
    /** Resolved value of the databases flag after the change. */
    enabled: boolean;
  };
  /** Document content changed — Editor content for a document changed. Emitted from the debounced autosave path, so it fires at most once per autosave window — not on every keystroke. — scope: wire */
  'document.contentChanged': {
    /** Workspace-relative path of the document. */
    path: string;
  };
  /** Document opened — A document's contents were read into the editor. — scope: wire */
  'document.opened': {
    /** Workspace-relative path of the document. */
    path: string;
    /** Raw markdown content as read from disk. */
    content: string;
  };
  /** Document saved — A document was successfully persisted to disk. — scope: wire */
  'document.saved': {
    /** Workspace-relative path of the saved document. */
    path: string;
  };
  /** Feature flag override changed — A workspace-scoped feature flag override changed. Carries the resolved value after the change. Generic catch-all that fires for every flag toggle. — scope: local */
  'feature-flag.changed': {
    /** Identifier of the flag whose value changed. */
    flagId: string;
    /** Resolved value of the flag after the change. */
    enabled: boolean;
  };
  /** Workspace changed — The active workspace switched. — scope: wire */
  'workspace.changed': {
    /** Stable identifier of the now-active workspace. */
    workspaceId: string;
    /** Filesystem path of the now-active workspace. */
    path: string;
  };
}
