/**
 * @grove/plugin-api — public surface for Grove plugin authors.
 *
 * Two ways to author a plugin:
 *
 *   // Class form (recommended): auto-cleanup, ergonomic methods
 *   import { Plugin } from '@grove/plugin-api';
 *   export default class MyPlugin extends Plugin {
 *     async onload() {
 *       this.addCommand({
 *         id: 'open',
 *         title: 'Open my plugin',
 *         command: () => { ... },
 *       });
 *       this.registerEvent('document.saved', (p) => {
 *         this.logger.info('saved', p.path);
 *       });
 *     }
 *   }
 *
 *   // Legacy object form (Phase 1, still supported):
 *   import type { LegacyPluginObject } from '@grove/plugin-api';
 *   const plugin: LegacyPluginObject = {
 *     onActivate(ctx) { ctx.bus.on('document.saved', ...); },
 *   };
 *   export default plugin;
 *
 * The catalog (`EventMap`) is generated from `contract/asyncapi.yaml`.
 * See `docs/adr/event-bus-and-plugin-runtime.md` for the lifecycle and
 * `docs/features/plugin-runtime.md` for the wire surface.
 */
export { Plugin } from './plugin-class';
export type { EventBus, EventHandler } from './events';
export type {
  LegacyPluginObject,
  PluginContext,
  PluginDataApi,
  PluginLogger,
  LoadedPluginManifest,
  PluginPackageJson,
  PluginWorkspace,
} from './plugin';
export type {
  Disposable,
  DocumentAction,
  DocumentActionContext,
  FileHandler,
  FileHandlerContext,
  InspectorView,
  PropertyEditor,
  PropertyEditorContext,
  RegistriesFacade,
  RenderFn,
  SettingsTab,
  SidebarPanel,
  SlashCommandContext,
  SlashMenuItem,
  StatusBarItem,
  SurfaceRegistry,
} from './registries';
export type { EventMap } from './generated/events';
