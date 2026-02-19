/**
 * Resource Types
 * Resources provide capacity for processors
 */

export interface AvailabilityConfig {
  /** Day of week */
  day: string;
  /** Start time (24h format, e.g., '09:00') */
  startTime: string;
  /** End time (24h format, e.g., '17:00') */
  endTime: string;
}

export interface TimeBlock {
  /** Start time (24h format) */
  startTime: string;
  /** End time (24h format) */
  endTime: string;
  /** Description */
  description?: string;
}

export interface ResourceConfig {
  /** Unique resource identifier */
  id: string;
  /** Resource name */
  name: string;
  /** Resource type (e.g., 'developer', 'machine', 'server') */
  type: string;
  /** Number of resource units */
  count: number;
  /** Availability schedule (work hours). If not specified, resource is available 24/7 */
  availability?: AvailabilityConfig[];
  /** Unavailable time blocks (breaks, vacation) */
  unavailable?: TimeBlock[];
  /** Blocked time blocks (meetings, maintenance) */
  blocked?: TimeBlock[];
}

export interface ResourceAllocation {
  processorId: string;
  entityComplexity: number;
  interval: number;
  timestamp: number;
}

export interface ResourceMetrics {
  /** Average utilization (0-1) */
  avgUtilization: number;
  /** Peak utilization (0-1) */
  peakUtilization: number;
  /** Total idle time (seconds) */
  idleTime: number;
  /** Contention count (times at capacity) */
  contentionCount: number;
  /** Utilization distribution (by band) */
  utilizationDistribution: {
    idle: number; // < 50%
    normal: number; // 50-75%
    critical: number; // 76-85%
    overload: number; // > 85%
  };
}

export interface ResourceSnapshot {
  id: string;
  name: string;
  type: string;
  count: number;
  utilization: number;
  allocations: ResourceAllocation[];
  metrics: ResourceMetrics;
}
