/**
 * Entity Class
 * Represents a work item flowing through the simulation
 */

import type { EntityConfig, EntityStats } from '../types/entity.ts';
import { generateId } from '../utils/seeding.ts';
import { validatePriority, validateComplexity } from '../utils/validation.ts';

/**
 * Entity represents a work item in the simulation
 * Entities flow through nodes, get processed, and accumulate statistics
 */
export class Entity {
  /** Unique identifier */
  readonly id: string;

  /** Entity type (e.g., 'Customer', 'Order', 'Request') */
  readonly type: string;

  /** Priority (1-100, higher = more important) */
  priority: number;

  /** Complexity (processing effort required) */
  readonly complexity: number;

  /** Custom attributes for routing and analysis */
  attributes: Record<string, unknown>;

  /** Statistical tracking */
  stats: EntityStats;

  /**
   * Create a new Entity
   * @param config - Entity configuration
   */
  constructor(config: EntityConfig) {
    this.id = config.id ?? generateId('entity');
    this.type = config.type;
    
    // Validate and set priority
    const priority = config.priority ?? 50;
    validatePriority(priority);
    this.priority = priority;

    // Validate and set complexity
    const complexity = config.complexity ?? 100;
    validateComplexity(complexity);
    this.complexity = complexity;

    this.attributes = config.attributes ?? {};

    // Initialize statistics
    this.stats = {
      createdAt: 0,
      leadTime: 0,
      cycleTime: 0,
      processingTime: 0,
      waitTime: 0,
      transportTime: 0,
      reworkTime: 0,
      path: [],
    };
  }

  /**
   * Record entry into a node
   * @param nodeId - Node ID being entered
   */
  enterNode(nodeId: string): void {
    this.stats.path.push(nodeId);
  }

  /**
   * Mark entity as completed
   * @param currentTime - Current simulation time
   */
  complete(currentTime: number): void {
    this.stats.completedAt = currentTime;
    
    // Lead time: total time from creation to completion
    this.stats.leadTime = currentTime - this.stats.createdAt;
    
    // Cycle time: for flow efficiency calculation, should be total time in system
    // This ensures: cycleTime = processingTime + waitTime + other
    this.stats.cycleTime = currentTime - this.stats.createdAt;
  }

  /**
   * Check if entity is completed
   */
  isCompleted(): boolean {
    return this.stats.completedAt !== undefined;
  }

  /**
   * Get remaining complexity to process
   */
  getRemainingComplexity(): number {
    return this.stats.remainingComplexity ?? this.complexity;
  }

  /**
   * Set remaining complexity
   * @param value - New remaining complexity
   */
  setRemainingComplexity(value: number): void {
    this.stats.remainingComplexity = Math.max(0, value);
  }

  /**
   * Calculate flow efficiency (processing time / cycle time)
   * Flow efficiency measures what percentage of cycle time was spent in actual processing
   * vs waiting in queues
   * @returns Flow efficiency as percentage (0-100), or undefined if not yet completed
   */
  getFlowEfficiency(): number | undefined {
    // Can only calculate for completed entities
    if (!this.isCompleted()) {
      return undefined;
    }

    // If cycleTime is 0, avoid division by zero
    if (this.stats.cycleTime === 0) {
      return undefined;
    }

    // Handle edge case: due to timing in discrete simulation, processingTime
    // can sometimes be slightly greater than cycleTime (by one interval).
    // In this case, treat as 100% efficiency.
    if (this.stats.processingTime >= this.stats.cycleTime) {
      return 100;
    }

    // Flow Efficiency = (Processing Time / Cycle Time) × 100
    const efficiency = (this.stats.processingTime / this.stats.cycleTime) * 100;
    
    // Clamp to 0-100 range
    return Math.min(100, Math.max(0, efficiency));
  }

  /**
   * Getter for flowEfficiency (makes it accessible as a property for queries)
   */
  get flowEfficiency(): number | undefined {
    return this.getFlowEfficiency();
  }

  /**
   * Create a snapshot of entity state
   */
  snapshot() {
    return {
      id: this.id,
      type: this.type,
      priority: this.priority,
      complexity: this.complexity,
      attributes: { ...this.attributes },
      stats: { 
        createdAt: this.stats.createdAt,
        completedAt: this.stats.completedAt,
        leadTime: this.stats.leadTime,
        cycleTime: this.stats.cycleTime,
        processingTime: this.stats.processingTime,
        waitTime: this.stats.waitTime,
        transportTime: this.stats.transportTime,
        reworkTime: this.stats.reworkTime,
        remainingComplexity: this.stats.remainingComplexity,
        path: [...this.stats.path], // Create new array
      },
      flowEfficiency: this.getFlowEfficiency(), // Calculated field
    };
  }

  /**
   * Clone the entity (for testing)
   */
  clone(): Entity {
    const cloned = new Entity({
      type: this.type,
      id: this.id,
      priority: this.priority,
      complexity: this.complexity,
      attributes: { ...this.attributes },
    });
    cloned.stats = { 
      ...this.stats,
      path: [...this.stats.path], // Deep copy array
    };
    return cloned;
  }
}
