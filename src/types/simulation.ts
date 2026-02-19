/**
 * Core Simulation Types
 * Defines the configuration and state for discrete event simulations
 */

export type WeekDay =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export interface SimulationStart {
  /** Day of week to start simulation */
  day: WeekDay;
  /** Time in 24h format (e.g., '09:00') */
  time: string;
}

export interface SimulationConfig {
  /** Unique identifier */
  id: string;
  /** Simulation name */
  name: string;
  /** Optional description */
  description?: string;
  /** Time interval (e.g., '15m', 900) - smallest time unit */
  interval: string | number;
  /** Number of intervals to simulate OR time duration (e.g., '3d', 72) */
  steps: number | string;
  /** Warmup intervals before tracking starts OR time duration (e.g., '15h', 15) */
  warmup: number | string;
  /** Simulation start point */
  start: SimulationStart;
  /** Optional seed for deterministic randomness */
  seed?: number;
  /** Playback speed multiplier (0.1x - 100x) */
  speed?: number;
}

export type SimulationState = 'idle' | 'running' | 'paused' | 'stopped' | 'completed';

export interface SimulationMetrics {
  /** Total entities created */
  entitiesCreated: number;
  /** Entities completed (reached exit) */
  entitiesCompleted: number;
  /** Entities in process */
  entitiesInProcess: number;
  /** Average lead time (seconds) */
  avgLeadTime: number;
  /** Average cycle time (seconds) */
  avgCycleTime: number;
  /** Average processing time (seconds) */
  avgProcessingTime: number;
  /** Average wait time (seconds) */
  avgWaitTime: number;
  /** Overall flow efficiency (processing / lead time) */
  flowEfficiency: number;
  /** Throughput (entities per interval) */
  throughput: number;
  /** WIP (Work In Progress) tracking over time */
  wipByInterval?: WIPDataPoint[];
  /** Average WIP */
  avgWIP?: number;
  /** Maximum WIP observed */
  maxWIP?: number;
  /** Minimum WIP observed */
  minWIP?: number;
}

/** WIP data point for a specific interval */
export interface WIPDataPoint {
  /** Interval number */
  interval: number;
  /** WIP at this interval */
  wip: number;
  /** Optional timestamp */
  timestamp?: number;
}

export interface ValidationResult {
  /** Whether validation passed */
  valid: boolean;
  /** List of errors (empty if valid) */
  errors: string[];
  /** Optional warnings */
  warnings?: string[];
}
