/**
 * Processor Types
 * Processors handle entity processing within nodes
 */

import type { TimeDistribution } from './entity.ts';

export interface BatchProcessingConfig {
  /** Minimum batch size */
  minBatchSize: number;
  /** Maximum wait time for batch (seconds) */
  maxWaitTime: number;
}

export interface PreemptionConfig {
  /** Enable preemption */
  enabled: boolean;
  /** Priority threshold to trigger preemption */
  priorityThreshold: number;
}

export interface ReworkConfig {
  /** Enable rework mechanism */
  enabled: boolean;
  /** Rework probability distribution */
  distribution: TimeDistribution;
  /** Target node ID for rework */
  targetNodeId: string;
}

/**
 * Processor configuration
 * 
 * Processors handle entity processing within atomic nodes.
 * Processing time is calculated as: entity.complexity / available_resource_capacity
 * 
 * Design principles:
 * - Processors REQUIRE at least one resource (resourceIds must not be empty)
 * - Processing duration is NOT configured directly
 * - Duration emerges from: complexity / capacity
 * - For pass-through without processing, use Entry/Exit/Queue nodes (no processor)
 * 
 * @example
 * ```typescript
 * // Correct: Processor with resources
 * processor: {
 *   resourceIds: ['developer']
 * }
 * 
 * // With entity complexity=10, resource capacity=2:
 * // → Processing time = 10/2 = 5 intervals
 * ```
 */
export interface ProcessorConfig {
  /** 
   * Resource IDs used by this processor (REQUIRED - must have at least one)
   * Processing capacity comes from these resources
   */
  resourceIds: string[];
  /** WIP limit (-1 = no limit) */
  wipLimit?: number;
  /** Batch processing configuration */
  batchProcessing?: BatchProcessingConfig;
  /** Preemption configuration */
  preemption?: PreemptionConfig;
  /** Rework configuration */
  rework?: ReworkConfig;
}

export interface EntityProgress {
  entityId: string;
  remainingComplexity: number;
  processedComplexity: number;
  startTime: number;
}

export interface ProcessorSnapshot {
  entitiesInProcess: number;
  wipLimit: number;
  utilization: number;
  entityProgress: EntityProgress[];
}
