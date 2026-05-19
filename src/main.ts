/**
 * event-logger — reference plugin.
 *
 * Subscribes to every event in the catalog and logs each payload via the
 * host-provided logger. The list of event names lives in
 * `src/generated/events.ts`, regenerated from the installed SDK by
 * `scripts/gen-events.mjs` before each build.
 */
import { Plugin } from '@grove-notes/plugin-sdk';
import { EVENT_NAMES } from './generated/events.js';

export default class EventLoggerPlugin extends Plugin {
  override async onload(): Promise<void> {
    this.logger.info('activated for workspace', this.workspace.id, '@', this.workspace.path);
    for (const event of EVENT_NAMES) {
      this.registerEvent(event, (payload) => this.logger.info(event, payload));
    }
    this.logger.info(`subscribed to ${EVENT_NAMES.length} events`);
  }
}
