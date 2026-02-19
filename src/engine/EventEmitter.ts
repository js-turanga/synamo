/**
 * Event Emitter
 * Handles lifecycle events with error isolation
 */

import type { Snapshot } from '../types/snapshot.ts';

export type SimulationEvent =
  | 'start'
  | 'pause'
  | 'resume'
  | 'stop'
  | 'complete'
  | 'interval'
  | 'entity:created'
  | 'entity:completed'
  | 'error';

export type EventListener = (data?: unknown) => void | Promise<void>;

/**
 * Event emitter for simulation lifecycle events
 * Provides error isolation to prevent listener failures from breaking simulation
 */
export class EventEmitter {
  /** Event listeners by event type */
  private listeners: Map<SimulationEvent, Set<EventListener>> = new Map();

  /** Error handler for listener failures */
  private errorHandler?: (error: Error, event: SimulationEvent) => void;

  /**
   * Register an event listener
   * @param event - Event name
   * @param listener - Listener function
   */
  on(event: SimulationEvent, listener: EventListener): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(listener);
  }

  /**
   * Remove an event listener
   * @param event - Event name
   * @param listener - Listener function
   */
  off(event: SimulationEvent, listener: EventListener): void {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.delete(listener);
    }
  }

  /**
   * Remove all listeners for an event
   * @param event - Event name (optional, clears all if not specified)
   */
  removeAllListeners(event?: SimulationEvent): void {
    if (event) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }

  /**
   * Emit an event to all listeners
   * Errors in listeners are caught and handled to prevent simulation failure
   * @param event - Event name
   * @param data - Event data
   */
  async emit(event: SimulationEvent, data?: unknown): Promise<void> {
    const eventListeners = this.listeners.get(event);
    if (!eventListeners || eventListeners.size === 0) {
      return;
    }

    // Execute all listeners with error isolation
    const promises: Promise<void>[] = [];

    for (const listener of eventListeners) {
      const promise = Promise.resolve()
        .then(() => listener(data))
        .catch((error: Error) => {
          // Isolate listener errors
          if (this.errorHandler) {
            this.errorHandler(error, event);
          } else {
            console.error(`Error in ${event} listener:`, error);
          }
        });

      promises.push(promise);
    }

    // Wait for all listeners to complete
    await Promise.all(promises);
  }

  /**
   * Set error handler for listener failures
   * @param handler - Error handler function
   */
  onError(handler: (error: Error, event: SimulationEvent) => void): void {
    this.errorHandler = handler;
  }

  /**
   * Get listener count for an event
   * @param event - Event name
   * @returns Number of listeners
   */
  listenerCount(event: SimulationEvent): number {
    return this.listeners.get(event)?.size ?? 0;
  }

  /**
   * Get all event names that have listeners
   * @returns Array of event names
   */
  eventNames(): SimulationEvent[] {
    return Array.from(this.listeners.keys());
  }

  /**
   * Check if event has listeners
   * @param event - Event name
   * @returns true if has listeners
   */
  hasListeners(event: SimulationEvent): boolean {
    const listeners = this.listeners.get(event);
    return listeners !== undefined && listeners.size > 0;
  }
}
