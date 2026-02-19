/**
 * Entity Types
 * Entities represent work items flowing through the simulation
 */

export interface EntityConfig {
  /** Entity type identifier */
  type: string;
  /** Optional custom ID (generated if not provided) */
  id?: string;
  /** Priority (1-100, higher = more important, default: 50) */
  priority?: number;
  /** Complexity (processing effort required, default: 100) */
  complexity?: number;
  /** Custom attributes for routing and tracking */
  attributes?: Record<string, unknown>;
}

export interface EntityTypeConfig {
  /** Type identifier */
  type: string;
  /** Number of entities to generate */
  count: number;
  /** Arrival distribution */
  arrivalDistribution: TimeDistribution;
  /** Default priority for this type */
  priority?: number;
  /** Default complexity for this type */
  complexity?: number;
  /** Default attributes for this type */
  attributes?: Record<string, unknown>;
}

export interface EntityStats {
  /** Timestamp when created (in seconds) */
  createdAt: number;
  /** Timestamp when first entered a non-queue node (in seconds) */
  firstEnteredAt?: number;
  /** Timestamp when completed (in seconds) */
  completedAt?: number;
  /** Timestamp when entity last entered a queue (for wait time calculation) */
  queueEntryTime?: number;
  /** Total lead time (created to completed) - same as cycleTime for consistency */
  leadTime: number;
  /** Total cycle time (created to completed) - for flow efficiency calculation */
  cycleTime: number;
  /** Total processing time */
  processingTime: number;
  /** Total wait time (queue + transport) */
  waitTime: number;
  /** Transport time portion of wait time */
  transportTime: number;
  /** Rework time (processing time in reworked nodes) */
  reworkTime: number;
  /** Number of times suspended (preemption) */
  suspendCount?: number;
  /** Total time in suspended state */
  suspendTime?: number;
  /** Number of times resumed */
  resumeCount?: number;
  /** Total time for resuming */
  resumeTime?: number;
  /** Path through nodes (node IDs in order) */
  path: string[];
  /** Remaining complexity to process */
  remainingComplexity?: number;
}

export interface TimeDistribution {
  /** Distribution type */
  type: 'constant' | 'uniform' | 'exponential' | 'normal' | 'triangular';
  /** For constant/uniform: constant value, for exponential/normal: mean */
  value?: number;
  /** For exponential distribution */
  mean?: number;
  /** For normal distribution */
  stdDev?: number;
  /** For triangular distribution */
  min?: number;
  /** For triangular distribution */
  mode?: number;
  /** For triangular distribution */
  max?: number;
}

export interface EntitySnapshot {
  id: string;
  type: string;
  priority: number;
  complexity: number;
  attributes: Record<string, unknown>;
  stats: EntityStats;
  /** Flow efficiency (calculated field, only defined for completed entities) */
  flowEfficiency?: number;
}
