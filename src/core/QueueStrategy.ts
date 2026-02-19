/**
 * Queue Strategy
 * Defines sorting strategies for queue management
 */

import type { QueueStrategy as QueueStrategyType } from '../types/queue.ts';
import type { Entity } from './Entity.ts';

/**
 * Interface for queue sorting strategies
 */
export interface QueueingStrategy {
  /**
   * Sort entities in-place according to strategy
   * @param entities - Array of entities to sort
   */
  sort(entities: Entity[]): void;

  /**
   * Get strategy type
   */
  getType(): QueueStrategyType;
}

/**
 * First-In-First-Out (FIFO) strategy
 * Maintains insertion order (no sorting needed)
 */
export class FIFOStrategy implements QueueingStrategy {
  sort(_entities: Entity[]): void {
    // No-op: maintain insertion order
  }

  getType(): QueueStrategyType {
    return 'FIFO';
  }
}

/**
 * Last-In-First-Out (LIFO) strategy
 * Reverses order (stack behavior)
 */
export class LIFOStrategy implements QueueingStrategy {
  sort(entities: Entity[]): void {
    entities.reverse();
  }

  getType(): QueueStrategyType {
    return 'LIFO';
  }
}

/**
 * Highest Priority First (HPF) strategy
 * Sorts by priority descending, FIFO tiebreaker
 */
export class HPFStrategy implements QueueingStrategy {
  sort(entities: Entity[]): void {
    entities.sort((a, b) => {
      // Higher priority first
      if (b.priority !== a.priority) {
        return b.priority - a.priority;
      }
      // FIFO tiebreaker (earlier created first)
      return a.stats.createdAt - b.stats.createdAt;
    });
  }

  getType(): QueueStrategyType {
    return 'HPF';
  }
}

/**
 * Lowest Priority First (LPF) strategy
 * Sorts by priority ascending, FIFO tiebreaker
 */
export class LPFStrategy implements QueueingStrategy {
  sort(entities: Entity[]): void {
    entities.sort((a, b) => {
      // Lower priority first
      if (a.priority !== b.priority) {
        return a.priority - b.priority;
      }
      // FIFO tiebreaker
      return a.stats.createdAt - b.stats.createdAt;
    });
  }

  getType(): QueueStrategyType {
    return 'LPF';
  }
}

/**
 * Shortest Job First (SJF) strategy
 * Sorts by complexity ascending, FIFO tiebreaker
 */
export class SJFStrategy implements QueueingStrategy {
  sort(entities: Entity[]): void {
    entities.sort((a, b) => {
      // Shorter job first (less complexity)
      if (a.complexity !== b.complexity) {
        return a.complexity - b.complexity;
      }
      // FIFO tiebreaker
      return a.stats.createdAt - b.stats.createdAt;
    });
  }

  getType(): QueueStrategyType {
    return 'SJF';
  }
}

/**
 * Earliest Due Date (EDD) strategy
 * Sorts by due date ascending, FIFO tiebreaker
 * Requires 'dueDate' attribute on entities
 */
export class EDDStrategy implements QueueingStrategy {
  sort(entities: Entity[]): void {
    entities.sort((a, b) => {
      const dueDateA = (a.attributes.dueDate as number) ?? Infinity;
      const dueDateB = (b.attributes.dueDate as number) ?? Infinity;

      // Earlier due date first
      if (dueDateA !== dueDateB) {
        return dueDateA - dueDateB;
      }
      // FIFO tiebreaker
      return a.stats.createdAt - b.stats.createdAt;
    });
  }

  getType(): QueueStrategyType {
    return 'EDD';
  }
}

/**
 * Factory function to create queue strategy
 * @param type - Strategy type
 * @returns Strategy instance
 */
export function createQueueStrategy(type: QueueStrategyType): QueueingStrategy {
  switch (type) {
    case 'FIFO':
      return new FIFOStrategy();
    case 'LIFO':
      return new LIFOStrategy();
    case 'HPF':
      return new HPFStrategy();
    case 'LPF':
      return new LPFStrategy();
    case 'SJF':
      return new SJFStrategy();
    case 'EDD':
      return new EDDStrategy();
    default:
      throw new Error(`Unknown queue strategy: ${type}`);
  }
}
