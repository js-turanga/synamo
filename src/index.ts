/**
 * SYNAMO - Systematic Analytics & Monitoring for Simulations
 * 
 * Main exports for the optimized DX solution with:
 * - EventTracker: Flexible event-specific metrics collection
 * - SnapshotManager: Runtime state capture and monitoring
 * - AnalyticsQuery: Declarative, composable analytics queries
 * - Analytics: Core utility functions for statistical analysis
 * - ReportBuilder: Multi-format report generation (Console, CSV, JSON, Markdown, HTML)
 */

// Core Simulation
export { Simulation } from './Simulation.ts';

// Event Tracking
export { EventTracker } from './tracking/EventTracker.ts';
export type {
  EventMetricConfig,
  EventTrackerConfig,
  TrackedEvent
} from './tracking/EventTracker.ts';

// Runtime Snapshots
export { SnapshotManager } from './snapshots/SnapshotManager.ts';
export type {
  Snapshot,
  SnapshotFilter,
  IntervalCallback,
  IntervalConfig
} from './snapshots/SnapshotManager.ts';

// Analytics Queries
export { AnalyticsQuery } from './queries/AnalyticsQuery.ts';
export type {
  AggregationType,
  AggregationConfig,
  QueryFilter,
  QueryResult
} from './queries/AnalyticsQuery.ts';

// Analytics Utilities
export { Analytics } from './analytics/Analytics.ts';
export type {
  GroupedResult,
  PercentileResult,
  DistributionResult,
  ComparisonResult
} from './analytics/Analytics.ts';

// Multi-Format Reporting
export { ReportBuilder } from './reporting/ReportBuilder.ts';
export type {
  ReportSection,
  ReportMetric,
  ReportTable,
  ReportPercentiles,
  ReportDistribution,
  ReportConfig
} from './reporting/ReportBuilder.ts';

// Runtime Observers
export { MetricsObserver } from './observers/MetricsObserver.ts';
export type {
  MetricEvent,
  MetricEventData,
  ThresholdConfig
} from './observers/MetricsObserver.ts';

// Core Types
export type * from './types.ts';
