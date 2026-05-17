/**
 * event-logger — first standalone Grove plugin.
 *
 * Subscribes to every event in the catalog and logs it to the renderer
 * console. Functionally identical to the in-repo reference plugin at
 * grove/plugins/examples/event-logger; the point of this repo is to
 * validate that a plugin can live, build, and ship outside the Grove
 * monorepo.
 *
 * The `Plugin` base class is injected by the host at runtime via
 * `globalThis.grove.Plugin`, so the import below is type-only.
 */
import type { Plugin as PluginType } from '@grove/plugin-api';
import type { EventMap } from '@grove/plugin-api';

const EVENTS: ReadonlyArray<keyof EventMap> = [
  'document.opened',
  'document.saved',
  'document.contentChanged',
  'workspace.changed',
  'asset.uploaded',
];

const { Plugin } = (globalThis as unknown as { grove: { Plugin: typeof PluginType } }).grove;

export default class EventLoggerPlugin extends Plugin {
  override async onload(): Promise<void> {
    this.logger.info('activated for workspace', this.workspace.id, '@', this.workspace.path);
    for (const event of EVENTS) {
      this.registerEvent(event, (payload) => this.logger.info(event, payload));
    }
    this.logger.info(`subscribed to ${EVENTS.length} events`);
  }
}
