/**
 * Processor Class
 * Manages entity processing with resource allocation and WIP limits
 */

import type { ProcessorConfig, EntityProgress, ProcessorSnapshot } from '../types/processor.ts';
import type { Entity } from './Entity.ts';
import { validateNonNegative, validateCapacity } from '../utils/validation.ts';

/**
 * Processor handles entity processing within a node
 * Manages WIP limits, parallel processing, and progress tracking
 */
export class Processor {
  /** Resource IDs used by this processor */
  private readonly resourceIds: string[];

  /** WIP (Work In Process) limit (-1 = no limit) */
  private readonly wipLimit: number;

  /** Batch processing configuration */
  private readonly batchConfig?: {
    minBatchSize: number;
    maxWaitTime: number;
  };

  /** Entities currently being processed */
  private inProcess: Map<string, EntityProgress> = new Map();
  
  /** Entity references (for retrieval after completion) */
  private entities: Map<string, Entity> = new Map();

  /** Time when batch waiting started */
  private batchWaitingStart?: number;

  /**
   * Create a new processor
   * @param config - Processor configuration
   * @throws Error if no resources provided
   */
  constructor(config: ProcessorConfig) {
    // STRICT VALIDATION: Processor REQUIRES resources
    // For pass-through without processing, use Entry/Exit/Queue nodes (no processor)
    if (!config.resourceIds || config.resourceIds.length === 0) {
      throw new Error(
        'Processor requires at least one resource ID. ' +
        'Processing time is calculated as: entity.complexity / resource.capacity. ' +
        'For pass-through nodes without processing, use node types: "entry", "exit", or "queue" (without processor config).'
      );
    }
    
    this.resourceIds = config.resourceIds;
    this.wipLimit = config.wipLimit ?? -1;
    validateCapacity(this.wipLimit);

    if (config.batchProcessing) {
      const { minBatchSize, maxWaitTime } = config.batchProcessing;
      validateNonNegative(minBatchSize, 'Batch size');
      validateNonNegative(maxWaitTime, 'Max wait time');
      this.batchConfig = { minBatchSize, maxWaitTime };
    }
  }

  /**
   * Check if processor has capacity to accept more entities
   * @returns true if can accept more entities
   */
  hasCapacity(): boolean {
    if (this.wipLimit === -1) {
      return true; // No limit
    }
    return this.inProcess.size < this.wipLimit;
  }

  /**
   * Get number of available slots
   * @returns Number of slots available
   */
  getAvailableSlots(): number {
    if (this.wipLimit === -1) {
      return Infinity;
    }
    return Math.max(0, this.wipLimit - this.inProcess.size);
  }

  /**
   * Check if can start batch processing
   * @param queueSize - Current queue size
   * @param currentTime - Current simulation time
   * @returns true if can start processing
   */
  canStartBatch(queueSize: number, currentTime: number): boolean {
    if (!this.batchConfig) {
      return true; // No batch requirement
    }

    const { minBatchSize, maxWaitTime } = this.batchConfig;

    // Enough entities to form batch?
    if (queueSize >= minBatchSize) {
      delete this.batchWaitingStart; // Reset wait timer
      return true;
    }

    // Check if waited long enough
    if (this.batchWaitingStart === undefined) {
      this.batchWaitingStart = currentTime;
      return false;
    }

    const waitTime = currentTime - this.batchWaitingStart;
    if (waitTime >= maxWaitTime) {
      delete this.batchWaitingStart; // Reset wait timer
      return queueSize > 0; // Process whatever we have
    }

    return false;
  }

  /**
   * Start processing an entity
   * @param entity - Entity to process
   * @param currentTime - Current simulation time
   */
  startProcessing(entity: Entity, currentTime: number): void {
    if (!this.hasCapacity()) {
      throw new Error(
        `Processor at WIP limit (${this.wipLimit}). Cannot start processing entity ${entity.id}`
      );
    }

    // Track first time entity enters processing (for cycle time)
    if (entity.stats.firstEnteredAt === undefined) {
      entity.stats.firstEnteredAt = currentTime;
    }

    this.inProcess.set(entity.id, {
      entityId: entity.id,
      remainingComplexity: entity.getRemainingComplexity(),
      processedComplexity: entity.complexity - entity.getRemainingComplexity(),
      startTime: currentTime,
    });
    
    // Store entity reference
    this.entities.set(entity.id, entity);
  }

  /**
   * Advance processing progress for all entities
   * @param availableCapacity - Available resource capacity (total units for this interval)
   * @param interval - Time interval length (for time tracking, not used in capacity calc)
   */
  advanceProgress(availableCapacity: number, interval: number): void {
    
    if (this.inProcess.size === 0 || availableCapacity <= 0) {
      return;
    }

    // availableCapacity is ALREADY the total capacity for this interval
    // Distribute it equally among all in-process entities
    const capacityPerEntity = availableCapacity / this.inProcess.size;

    for (const [entityId, progress] of this.inProcess) {
      // Calculate how much can be processed this interval
      const processed = Math.min(progress.remainingComplexity, capacityPerEntity);

      // Update progress
      progress.processedComplexity += processed;
      progress.remainingComplexity -= processed;
      
      // Track processing time for this interval if work was done
      // IMPORTANT: Only count if entity will CONTINUE processing (not completion interval)
      if (processed > 0 && progress.remainingComplexity > 0) {
        const entity = this.entities.get(entityId);
        if (entity) {
          // Add this interval's processing time
          entity.stats.processingTime += interval;
        }
      }

      // Note: interval parameter available for future time-based calculations
    }
  }

  /**
   * Extract completed entities
   * @param _currentTime - Current simulation time for tracking (reserved for future use)
   * @returns Array of completed entities
   */
  extractCompleted(_currentTime: number): Entity[] {
    const completed: Entity[] = [];

    // First collect completed entities
    for (const [entityId, progress] of this.inProcess) {
      if (progress.remainingComplexity <= 0) {
        const entity = this.entities.get(entityId);
        if (entity) {
          completed.push(entity);
        }
      }
    }

    // Then remove them from both maps
    for (const entity of completed) {
      this.inProcess.delete(entity.id);
      this.entities.delete(entity.id);
    }

    return completed;
  }

  /**
   * Suspend an entity (for preemption)
   * @param entityId - Entity ID to suspend
   * @returns Entity progress or null if not found
   */
  suspend(entityId: string): EntityProgress | null {
    const progress = this.inProcess.get(entityId);
    if (!progress) {
      return null;
    }

    this.inProcess.delete(entityId);
    this.entities.delete(entityId);  // Also remove from entities map
    return progress;
  }

  /**
   * Suspend all entities (for preemption)
   * @returns Array of entity IDs that were suspended
   */
  suspendAll(): string[] {
    const suspended = Array.from(this.inProcess.keys());
    this.inProcess.clear();
    this.entities.clear();  // Also clear entities map
    return suspended;
  }

  /**
   * Resume an entity (after suspension)
   * @param entity - Entity to resume
   * @param currentTime - Current simulation time
   */
  resume(entity: Entity, currentTime: number): void {
    if (!this.hasCapacity()) {
      throw new Error(`Processor at WIP limit. Cannot resume entity ${entity.id}`);
    }

    const remainingComplexity = entity.getRemainingComplexity();
    const processedComplexity = entity.complexity - remainingComplexity;

    this.inProcess.set(entity.id, {
      entityId: entity.id,
      remainingComplexity,
      processedComplexity,
      startTime: currentTime,
    });
    
    // Store entity reference
    this.entities.set(entity.id, entity);
  }

  /**
   * Check if entity is being processed
   * @param entityId - Entity ID to check
   * @returns true if in process
   */
  isProcessing(entityId: string): boolean {
    return this.inProcess.has(entityId);
  }

  /**
   * Get entity progress
   * @param entityId - Entity ID
   * @returns Progress or null if not found
   */
  getProgress(entityId: string): EntityProgress | null {
    return this.inProcess.get(entityId) ?? null;
  }

  /**
   * Get all entities in process
   * @returns Array of entity IDs
   */
  getInProcessEntityIds(): string[] {
    return Array.from(this.inProcess.keys());
  }

  /**
   * Get number of entities in process
   * @returns Count of entities
   */
  getInProcessCount(): number {
    return this.inProcess.size;
  }

  /**
   * Check if processor has entities in process
   * @returns true if has entities
   */
  hasEntitiesInProcess(): boolean {
    return this.inProcess.size > 0;
  }

  /**
   * Get resource IDs used by this processor
   * @returns Array of resource IDs
   */
  getResourceIds(): string[] {
    return [...this.resourceIds];
  }

  /**
   * Calculate utilization (0-1)
   * @returns Utilization ratio
   */
  getUtilization(): number {
    if (this.wipLimit === -1) {
      return this.inProcess.size > 0 ? 1 : 0; // Either working or idle
    }
    return this.inProcess.size / this.wipLimit;
  }

  /**
   * Create snapshot of processor state
   * @returns Processor snapshot
   */
  snapshot(): ProcessorSnapshot {
    return {
      entitiesInProcess: this.inProcess.size,
      wipLimit: this.wipLimit,
      utilization: this.getUtilization(),
      entityProgress: Array.from(this.inProcess.values()).map((p) => ({ ...p })),
    };
  }

  /**
   * Clear all in-process entities (for reset)
   */
  clear(): void {
    this.inProcess.clear();
    delete this.batchWaitingStart;
  }

  /**
   * Get total remaining complexity across all entities
   * @returns Sum of remaining complexity
   */
  getTotalRemainingComplexity(): number {
    return Array.from(this.inProcess.values()).reduce(
      (sum, p) => sum + p.remainingComplexity,
      0
    );
  }

  /**
   * Get total processed complexity across all entities
   * @returns Sum of processed complexity
   */
  getTotalProcessedComplexity(): number {
    return Array.from(this.inProcess.values()).reduce(
      (sum, p) => sum + p.processedComplexity,
      0
    );
  }
}
