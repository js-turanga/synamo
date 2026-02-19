/**
 * Core Type Definitions for Analytics System
 * 
 * This file defines all shared types used across the analytics,
 * collectors, observers, and reporting modules.
 */

/**
 * Aggregation types for groupBy operations
 */
export type AggregationType = 
  | 'avg' 
  | 'sum' 
  | 'min' 
  | 'max' 
  | 'median' 
  | 'std'
  | 'count';

/**
 * Time units for reporting
 */
export type TimeUnit = 'seconds' | 'minutes' | 'hours' | 'days' | 'weeks';

/**
 * All supported units
 */
export type Unit = TimeUnit | 'items' | 'items/hour' | 'items/day' | '%' | '';

/**
 * Percentile result type
 */
export interface PercentileResult {
  p50: number;
  p75?: number;
  p90?: number;
  p95?: number;
  p99?: number;
  [key: string]: number | undefined;
}

/**
 * Grouped data result
 */
export interface GroupedResult {
  [groupKey: string]: {
    [metric: string]: number;
    count?: number;
  };
}

/**
 * Distribution result
 */
export interface DistributionResult {
  [value: string]: {
    count: number;
    percentage: number;
  };
}

/**
 * Statistics result
 */
export interface StatisticsResult {
  avg: number;
  min: number;
  max: number;
  median: number;
  std: number;
  count: number;
}

/**
 * Comparison result
 */
export interface ComparisonResult {
  [groupValue: string]: {
    avg: number;
    median: number;
    count: number;
    min: number;
    max: number;
  };
}

/**
 * Generic collected metric
 */
export interface CollectedMetric extends Record<string, any> {
  hadRework?: boolean;
}

/**
 * Simulation metrics snapshot
 */
export interface SimulationMetrics {
  entitiesCompleted: number;
  entitiesCreated: number;
  entitiesInProcess: number;
  currentWIP: number;
  throughput: number;
  avgLeadTime: number;
  avgCycleTime: number;
  avgWIP?: number;
  maxWIP?: number;
  minWIP?: number;
  flowEfficiency: number;
}
