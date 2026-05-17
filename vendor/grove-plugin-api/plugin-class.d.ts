/**
 * Vendored declaration mirror of @grove/plugin-api's `plugin-class.ts`.
 * Method bodies stripped because the host injects the runtime class via
 * `globalThis.grove.Plugin`. Re-sync from upstream when that package
 * publishes to npm, then delete `vendor/` and remove the `paths` mapping.
 */
import type { EventBus, EventHandler } from './events';
import type { EventMap } from './generated/events';
import type { PluginContext, PluginLogger, LoadedPluginManifest, PluginWorkspace } from './plugin';
import type {
  Disposable,
  DocumentAction,
  FileHandler,
  InspectorView,
  PropertyEditor,
  SettingsTab,
  SidebarPanel,
  SlashMenuItem,
  StatusBarItem,
} from './registries';

export class Plugin {
  readonly manifest: LoadedPluginManifest;
  readonly workspace: PluginWorkspace;
  readonly logger: PluginLogger;
  readonly bus: EventBus<EventMap>;
  protected readonly ctx: PluginContext;

  constructor(ctx: PluginContext);

  onload(): void | Promise<void>;
  onunload(): void | Promise<void>;

  addCommand(item: SlashMenuItem): void;
  addSidebarPanel(panel: SidebarPanel): void;
  addStatusBarItem(item: StatusBarItem): void;
  addSettingTab(tab: SettingsTab): void;
  addDocumentAction(action: DocumentAction): void;
  addPropertyEditor(editor: PropertyEditor): void;
  addInspectorView(view: InspectorView): void;
  addFileHandler(handler: FileHandler): void;

  registerEvent<K extends keyof EventMap>(event: K, handler: EventHandler<EventMap[K]>): void;

  register(cleanup: Disposable): void;

  loadData(): Promise<unknown>;
  saveData(value: unknown): Promise<void>;

  _activate(): Promise<void>;
  _deactivate(): Promise<void>;
}
