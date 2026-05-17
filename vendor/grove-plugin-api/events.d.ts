/**
 * Public event bus interface — what plugins receive in `ctx.bus`.
 *
 * Plugin authors do not construct an `EventBus`; the host injects one
 * via `PluginContext`. Only the interface is exported here. The
 * implementation (`createEventBus`) is internal to `@grove/core` and is
 * not part of the plugin API.
 */
export type EventHandler<P> = (payload: P) => void | Promise<void>;

export interface EventBus<M> {
  /** Fires `event` with `payload` to every currently-subscribed handler. */
  emit<K extends keyof M>(event: K, payload: M[K]): void;
  /**
   * Subscribes `handler` to `event`. Returns an unsubscribe function. The
   * same handler subscribed twice will be invoked twice; `off()` only
   * removes the first matching reference per call.
   */
  on<K extends keyof M>(event: K, handler: EventHandler<M[K]>): () => void;
  /** Removes a previously-registered handler. No-op if not registered. */
  off<K extends keyof M>(event: K, handler: EventHandler<M[K]>): void;
}
