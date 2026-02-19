/**
 * Queue Types
 * Queues manage waiting entities with various strategies
 */

export type QueueStrategy = 'FIFO' | 'LIFO' | 'HPF' | 'LPF' | 'SJF' | 'EDD';

export interface AgingConfig {
  /** Enable aging mechanism */
  enabled: boolean;
  /** Priority increment per interval */
  priorityIncrement: number;
  /** Interval length for aging (seconds) */
  interval: number;
}

export interface QueueConfig {
  /** Queue capacity (-1 = unlimited, 0 = no queue, n = limit) */
  capacity?: number;
  /** Queuing strategy (default: FIFO) */
  strategy?: QueueStrategy;
  /** Aging configuration */
  aging?: AgingConfig;
  /** Time cost to enter queue (seconds) */
  preemptTime?: number;
  /** Time cost to leave queue (seconds) */
  resumeTime?: number;
}

export interface QueueSnapshot {
  length: number;
  capacity: number;
  strategy: QueueStrategy;
  entityIds: string[];
}
