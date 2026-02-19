/**
 * Shared Types for Developer Experience (DX) System
 * 
 * These types are used across all DX components:
 * - MetricsObserver (Layer 1)
 * - EnhancedMetricsCollector (Layer 2)
 * - AnalyticsBuilder (Layer 3)
 * - ReportBuilder (Layer 4)
 */

/**
 * Metric events that can be observed during simulation runtime
 */
export type MetricEvent = 
  | 'entity.completed'    // Triggered when an entity completes
  | 'interval'            // Triggered at each simulation interval
  | 'wip:changed'         // Triggered when WIP changes
  | 'throughput:updated'  // Triggered when throughput is calculated
  | 'threshold:exceeded'; // Triggered when a threshold is exceeded

/**
 * Data provided with metric events
 */
export interface MetricEventData {
  /** Current simulation time */
  time: number;
  
  /** Current interval number */
  interval: number;
  
  /** Progress percentage (0-100) */
  progress: number;
  
  /** Current simulation metrics snapshot */
  metrics: MetricsSnapshot;
  
  /** Entity data (for entity.completed events) */
  entity?: any;
  
  /** Threshold data (for threshold:exceeded events) */
  threshold?: {
    metric: string;
    value: number;
    threshold: number;
  };
}

/**
 * Snapshot of current metrics
 */
export interface MetricsSnapshot {
  entitiesCompleted: number;
  entitiesCreated: number;
  entitiesInProcess: number;
  currentWIP: number;  // Same as entitiesInProcess but kept for clarity
  throughput: number;
  avgLeadTime: number;
  avgCycleTime: number;
  avgWIP?: number;
  maxWIP?: number;
  minWIP?: number;
  flowEfficiency?: number;
}

/**
 * Configuration for metrics collection
 */
export interface MetricsCollectorConfig {
  /** Attributes to track from entities */
  trackBy?: string[];
  
  /** Metrics to extract from entity stats */
  metrics?: string[];
  
  /** Rework rate for simulation (0-1) */
  reworkRate?: number;
  
  /** Custom rework function */
  reworkFunction?: (entity: any) => boolean;
  
  /** Enable progress tracking */
  trackProgress?: boolean;
  
  /** Progress update interval (percentage) */
  progressInterval?: number;
}

/**
 * Collected metric item
 */
export interface CollectedMetric extends Record<string, any> {
  /** Whether this item had rework */
  hadRework?: boolean;
}

/**
 * Time units for reporting
 */
export type TimeUnit = 'seconds' | 'minutes' | 'hours' | 'days' | 'weeks';

/**
 * All supported units
 */
export type Unit = TimeUnit | 'items' | 'items/hour' | 'items/day' | '%' | '';

/**
 * Options for metric formatting
 */
export interface MetricOptions {
  unit?: Unit;
  decimals?: number;
  multiplier?: number;
}

/**
 * Threshold condition operators
 */
export type ThresholdCondition = 'gt' | 'gte' | 'lt' | 'lte' | 'eq';

/**
 * Threshold configuration
 */
export interface ThresholdConfig {
  metric: string;
  value: number;
  condition: ThresholdCondition;
}
