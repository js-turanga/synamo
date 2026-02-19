/**
 * Queue Class
 * Manages waiting entities with configurable strategies and aging
 */

import type { QueueConfig, QueueSnapshot } from '../types/queue.ts';
import type { Entity } from './Entity.ts';
import type { QueueingStrategy } from './QueueStrategy.ts';
import { createQueueStrategy } from './QueueStrategy.ts';
import { validateCapacity, validateNonNegative } from '../utils/validation.ts';

/**
 * Queue for managing waiting entities
 * Supports various queuing strategies, capacity limits, and priority aging
 */
export class Queue {
  /** Entities waiting in queue */
  private items: Entity[] = [];

  /** Queue capacity (-1 = unlimited, 0 = no queue, n = limit) */
  private readonly capacity: number;

  /** Queuing strategy */
  private readonly strategy: QueueingStrategy;

  /** Aging configuration (optional) */
  private readonly aging?: {
    enabled: boolean;
    priorityIncrement: number;
    interval: number;
  };

  /** Time cost to enter queue (seconds) */
  private readonly preemptTime: number;

  /** Time cost to leave queue (seconds) */
  private readonly resumeTime: number;

  /** Last time aging was applied */
  private lastAgingTime: number = 0;

  /**
   * Create a new queue
   * @param config - Queue configuration
   */
  constructor(config: QueueConfig = {}) {
    this.capacity = config.capacity ?? -1;
    validateCapacity(this.capacity);

    this.strategy = createQueueStrategy(config.strategy ?? 'FIFO');

    if (config.aging) {
      validateNonNegative(config.aging.priorityIncrement, 'Aging priority increment');
      validateNonNegative(config.aging.interval, 'Aging interval');
      this.aging = config.aging;
    }

    this.preemptTime = config.preemptTime ?? 0;
    validateNonNegative(this.preemptTime, 'Preempt time');

    this.resumeTime = config.resumeTime ?? 0;
    validateNonNegative(this.resumeTime, 'Resume time');
  }

  /**
   * Add entity to queue
   * @param entity - Entity to enqueue
   * @param currentTime - Current simulation time
   * @returns true if enqueued successfully, false if queue full
   */
  enqueue(entity: Entity, currentTime: number): boolean {
    // Check capacity
    if (this.isFull()) {
      return false;
    }

    // Track when entity entered this queue (for wait time calculation)
    entity.stats.queueEntryTime = currentTime;

    // Add preempt time to wait time (setup overhead)
    entity.stats.waitTime += this.preemptTime;

    // Add to queue
    this.items.push(entity);

    // Apply aging if enabled
    if (this.aging?.enabled) {
      this.applyAging(currentTime);
    }

    // Sort according to strategy
    this.strategy.sort(this.items);

    return true;
  }

  /**
   * Remove and return first entity from queue
   * @param currentTime - Current simulation time (for wait time calculation)
   * @returns Entity or null if queue empty
   */
  dequeue(currentTime: number): Entity | null {
    if (this.items.length === 0) {
      return null;
    }

    const entity = this.items.shift()!;

    // Calculate time spent in this queue
    if (entity.stats.queueEntryTime !== undefined) {
      const timeInQueue = currentTime - entity.stats.queueEntryTime;
      entity.stats.waitTime += timeInQueue;
      delete entity.stats.queueEntryTime; // Clear for next queue
    }

    // Add resume time to wait time (teardown overhead)
    entity.stats.waitTime += this.resumeTime;

    return entity;
  }

  /**
   * Remove and return all entities from queue
   * @param currentTime - Current simulation time (for wait time calculation)
   * @returns Array of entities
   */
  dequeueAll(currentTime: number): Entity[] {
    const entities = [...this.items];
    this.items = [];

    // Calculate wait time and add resume time for all
    for (const entity of entities) {
      if (entity.stats.queueEntryTime !== undefined) {
        const timeInQueue = currentTime - entity.stats.queueEntryTime;
        entity.stats.waitTime += timeInQueue;
        delete entity.stats.queueEntryTime;
      }
      entity.stats.waitTime += this.resumeTime;
    }

    return entities;
  }

  /**
   * Peek at first entity without removing
   * @returns Entity or null if queue empty
   */
  peek(): Entity | null {
    return this.items[0] ?? null;
  }

  /**
   * Check if queue is empty
   * @returns true if empty
   */
  isEmpty(): boolean {
    return this.items.length === 0;
  }

  /**
   * Check if queue is full
   * @returns true if at capacity
   */
  isFull(): boolean {
    if (this.capacity === -1) {
      return false; // Unlimited
    }
    return this.items.length >= this.capacity;
  }

  /**
   * Get current queue length
   * @returns Number of entities in queue
   */
  length(): number {
    return this.items.length;
  }

  /**
   * Get queue capacity
   * @returns Capacity (-1 for unlimited)
   */
  getCapacity(): number {
    return this.capacity;
  }

  /**
   * Get all entities in queue (for inspection)
   * @returns Array of entities
   */
  getEntities(): Entity[] {
    return [...this.items];
  }

  /**
   * Find entity by ID
   * @param id - Entity ID
   * @returns Entity or null if not found
   */
  findEntity(id: string): Entity | null {
    return this.items.find((e) => e.id === id) ?? null;
  }

  /**
   * Reprioritize entity (for preemption)
   * @param entityId - Entity ID to reprioritize
   * @param newPriority - New priority value
   */
  reprioritize(entityId: string, newPriority: number): void {
    const entity = this.findEntity(entityId);
    if (entity) {
      entity.priority = newPriority;
      this.strategy.sort(this.items);
    }
  }

  /**
   * Apply aging to increase priority of waiting entities
   * @param currentTime - Current simulation time
   */
  private applyAging(currentTime: number): void {
    if (!this.aging?.enabled) {
      return;
    }

    // Calculate time since last aging
    const timeSinceAging = currentTime - this.lastAgingTime;

    if (timeSinceAging < this.aging.interval) {
      return; // Not enough time passed
    }

    // Apply aging to all entities
    for (const entity of this.items) {
      const waitingTime = currentTime - entity.stats.createdAt;
      const intervalsWaiting = Math.floor(waitingTime / this.aging.interval);

      // Increase priority (capped at 100)
      const priorityIncrease = intervalsWaiting * this.aging.priorityIncrement;
      entity.priority = Math.min(100, entity.priority + priorityIncrease);
    }

    this.lastAgingTime = currentTime;

    // Re-sort after aging
    this.strategy.sort(this.items);
  }

  /**
   * Force aging update (for manual triggers)
   * @param currentTime - Current simulation time
   */
  forceAging(currentTime: number): void {
    this.applyAging(currentTime);
  }

  /**
   * Create snapshot of queue state
   * @returns Queue snapshot
   */
  snapshot(): QueueSnapshot {
    return {
      length: this.items.length,
      capacity: this.capacity,
      strategy: this.strategy.getType(),
      entityIds: this.items.map((e) => e.id),
    };
  }

  /**
   * Clear all entities from queue
   */
  clear(): void {
    this.items = [];
  }

  /**
   * Get strategy type
   * @returns Strategy type
   */
  getStrategyType() {
    return this.strategy.getType();
  }
}
