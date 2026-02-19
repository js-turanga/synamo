/**
 * AnalyticsQuery - Declarative, composable analytics queries
 * 
 * Enables building reusable analysis definitions that can be executed
 * against snapshots, simulation state, or raw entity data.
 * 
 * @module queries/AnalyticsQuery
 */

import type { Simulation } from '../Simulation.ts';
import type { Snapshot } from '../snapshots/SnapshotManager.ts';
import { Analytics } from '../analytics/Analytics.ts';

/**
 * Supported aggregation types
 */
export type AggregationType = 'avg' | 'sum' | 'min' | 'max' | 'count' | 'median' | 'std';

/**
 * Configuration for aggregations to compute
 */
export interface AggregationConfig {
  [metric: string]: AggregationType | AggregationType[];
}

/**
 * Filter predicate function
 */
export interface QueryFilter {
  (entity: any): boolean;
}

/**
 * Result of executing an analytics query
 */
export interface QueryResult {
  /** Grouped results if groupBy was specified */
  groups?: any[];
  
  /** Overall aggregated results across all entities */
  overall: any;
  
  /** Percentiles if requested */
  percentiles?: { [metric: string]: { [percentile: string]: number } };
  
  /** Distribution if requested */
  distribution?: { [metric: string]: any[] };
  
  /** Raw entities that matched the query (if includeRawItems was set) */
  entities?: any[];
  
  /** Query execution metadata */
  metadata: {
    entityCount: number;
    groupCount?: number;
    executionTime: number;
  };
}

/**
 * AnalyticsQuery provides a declarative, fluent API for building
 * reusable analysis queries that can be executed at runtime or post-simulation.
 * 
 * @example
 * ```typescript
 * // Build reusable query
 * const query = new AnalyticsQuery()
 *   .timeRange(0, 8 * 60 * 60)
 *   .filter(entity => entity.priority === 'high')
 *   .groupBy('type', 'size')
 *   .aggregate({
 *     cycleTime: ['avg', 'min', 'max'],
 *     count: 'count'
 *   })
 *   .percentiles([50, 75, 95, 99]);
 * 
 * // Execute against simulation
 * const results = await sim.query(query);
 * 
 * // Or against snapshot
 * const results = await query.executeOnSnapshot(snapshot);
 * 
 * // Results structure:
 * console.log(results.overall);     // Overall aggregations
 * console.log(results.groups);      // Per-group aggregations
 * console.log(results.percentiles); // Percentile values
 * ```
 */
export class AnalyticsQuery {
  private _timeRange?: [number, number];
  private _filters: QueryFilter[] = [];
  private _groupByKeys?: string[];
  private _aggregations?: AggregationConfig;
  private _percentilesConfig?: number[];
  private _includeDistribution: boolean = false;
  private _includeRawEntities: boolean = false;
  private _metrics?: string[];

  /**
   * Set time range filter for entities
   * 
   * Filters to entities completed within the specified time range.
   * 
   * @param start - Start time (inclusive)
   * @param end - End time (inclusive)
   * @returns this for chaining
   */
  timeRange(start: number, end: number): this {
    this._timeRange = [start, end];
    return this;
  }

  /**
   * Add filter condition for entities
   * 
   * Multiple filters are combined with AND logic.
   * 
   * @param predicate - Filter function
   * @returns this for chaining
   */
  filter(predicate: QueryFilter): this {
    this._filters.push(predicate);
    return this;
  }

  /**
   * Specify metrics to analyze
   * 
   * @param metricNames - Metric names (e.g., 'cycleTime', 'queueTime')
   * @returns this for chaining
   */
  metrics(...metricNames: string[]): this {
    this._metrics = metricNames;
    return this;
  }

  /**
   * Group results by one or more entity attributes
   * 
   * @param keys - Attribute names to group by
   * @returns this for chaining
   * 
   * @example
   * ```typescript
   * query.groupBy('type', 'size')
   * // Results grouped by combination of type and size
   * ```
   */
  groupBy(...keys: string[]): this {
    this._groupByKeys = keys;
    return this;
  }

  /**
   * Specify aggregations to compute
   * 
   * @param config - Aggregation configuration
   * @returns this for chaining
   * 
   * @example
   * ```typescript
   * query.aggregate({
   *   cycleTime: ['avg', 'min', 'max', 'std'],
   *   queueTime: 'avg',
   *   count: 'count'
   * })
   * ```
   */
  aggregate(config: AggregationConfig): this {
    this._aggregations = config;
    return this;
  }

  /**
   * Calculate percentiles for specified metrics
   * 
   * Requires metrics() to be called first.
   * 
   * @param values - Percentile values (e.g., [50, 75, 95, 99])
   * @returns this for chaining
   */
  percentiles(values: number[]): this {
    this._percentilesConfig = values;
    return this;
  }

  /**
   * Include distribution analysis in results
   * 
   * @returns this for chaining
   */
  includeDistribution(): this {
    this._includeDistribution = true;
    return this;
  }

  /**
   * Include raw entities in result
   * 
   * Useful for further custom analysis.
   * 
   * @returns this for chaining
   */
  includeRawEntities(): this {
    this._includeRawEntities = true;
    return this;
  }

  /**
   * Execute query against simulation
   * 
   * @param simulation - Simulation instance
   * @returns Promise resolving to query results
   */
  async execute(simulation: Simulation): Promise<QueryResult> {
    const startTime = Date.now();
    
    // Get completed entities from simulation
    let entities = (simulation as any).getCompletedEntities?.() || [];
    
    // Apply time range filter
    if (this._timeRange) {
      const [start, end] = this._timeRange;
      entities = entities.filter((entity: any) => 
        entity.stats?.completedAt !== undefined &&
        entity.stats.completedAt >= start && 
        entity.stats.completedAt <= end
      );
    }
    
    // Apply custom filters
    for (const filter of this._filters) {
      entities = entities.filter(filter);
    }
    
    // Execute analysis
    return this.analyzeEntities(entities, Date.now() - startTime);
  }

  /**
   * Execute query against snapshot
   * 
   * @param snapshot - Snapshot to analyze
   * @returns Promise resolving to query results
   */
  async executeOnSnapshot(snapshot: Snapshot): Promise<QueryResult> {
    const startTime = Date.now();
    
    let entities = [...snapshot.entities];
    
    // Apply custom filters (time range already applied in snapshot)
    for (const filter of this._filters) {
      entities = entities.filter(filter);
    }
    
    return this.analyzeEntities(entities, Date.now() - startTime);
  }

  /**
   * Execute query against raw entity array
   * 
   * @param entities - Array of entities to analyze
   * @returns Promise resolving to query results
   */
  async executeOnEntities(entities: any[]): Promise<QueryResult> {
    const startTime = Date.now();
    
    let filteredEntities = [...entities];
    
    // Apply filters
    for (const filter of this._filters) {
      filteredEntities = filteredEntities.filter(filter);
    }
    
    return this.analyzeEntities(filteredEntities, Date.now() - startTime);
  }

  /**
   * Core analysis logic
   * @internal
   */
  private analyzeEntities(entities: any[], executionTime: number): QueryResult {
    const result: QueryResult = {
      overall: {},
      metadata: {
        entityCount: entities.length,
        executionTime
      }
    };

    if (entities.length === 0) {
      return result;
    }

    // Compute overall aggregations
    if (this._aggregations) {
      result.overall = this.computeAggregations(entities, this._aggregations);
    }

    // Compute grouped results
    if (this._groupByKeys && this._groupByKeys.length > 0) {
      result.groups = this.computeGroupedAggregations(entities);
      result.metadata.groupCount = result.groups.length;
    }

    // Compute percentiles
    if (this._percentilesConfig && this._metrics) {
      result.percentiles = {};
      for (const metric of this._metrics) {
        const values = entities
          .map(e => this.getMetricValue(e, metric))
          .filter(v => typeof v === 'number')
          .sort((a, b) => a - b);
        
        if (values.length > 0) {
          const percentileResult: any = {};
          for (const p of this._percentilesConfig) {
            const index = Math.ceil((values.length * p) / 100) - 1;
            const safeIndex = Math.max(0, Math.min(index, values.length - 1));
            percentileResult[String(p)] = values[safeIndex];  // ✓ String key
          }
          result.percentiles[metric] = percentileResult;
        }
      }
    }

    // Compute distribution
    if (this._includeDistribution && this._metrics) {
      result.distribution = {};
      for (const metric of this._metrics) {
        const values = entities.map(e => this.getMetricValue(e, metric));
        result.distribution[metric] = values;
      }
    }

    // Include raw entities if requested
    if (this._includeRawEntities) {
      result.entities = entities;
    }

    return result;
  }

  /**
   * Compute aggregations for a set of entities
   * @internal
   */
  private computeAggregations(entities: any[], config: AggregationConfig): any {
    const result: any = {};

    for (const [metric, aggTypes] of Object.entries(config)) {
      const types = Array.isArray(aggTypes) ? aggTypes : [aggTypes];
      
      for (const aggType of types) {
        const key = types.length > 1 ? `${metric}.${aggType}` : metric;
        
        if (aggType === 'count') {
          result[key] = entities.length;
        } else {
          const values = entities
            .map(entity => this.getMetricValue(entity, metric))
            .filter(v => typeof v === 'number');
          
          if (values.length > 0) {
            result[key] = this.applyAggregation(values, aggType);
          }
        }
      }
    }

    return result;
  }

  /**
   * Compute grouped aggregations
   * @internal
   */
  private computeGroupedAggregations(entities: any[]): any[] {
    if (!this._groupByKeys || this._groupByKeys.length === 0) {
      return [];
    }

    // Create groups
    const groups = new Map<string, any[]>();
    
    for (const entity of entities) {
      const groupKey = this._groupByKeys
        .map(key => this.getMetricValue(entity, key))
        .join('|');
      
      if (!groups.has(groupKey)) {
        groups.set(groupKey, []);
      }
      groups.get(groupKey)!.push(entity);
    }

    // Compute aggregations for each group
    const results: any[] = [];
    
    for (const [groupKey, groupEntities] of groups) {
      const groupValues = groupKey.split('|');
      const result: any = {};
      
      // Add group keys
      this._groupByKeys.forEach((key, idx) => {
        result[key] = groupValues[idx];
      });
      
      // Add aggregations
      if (this._aggregations) {
        const aggs = this.computeAggregations(groupEntities, this._aggregations);
        Object.assign(result, aggs);
      }
      
      results.push(result);
    }

    return results;
  }

  /**
   * Get metric value from entity (supports nested paths)
   * @internal
   */
  private getMetricValue(entity: any, path: string): any {
    // Common metrics that are typically in entity.stats
    const statsMetrics = [
      'cycleTime', 'leadTime', 'processingTime', 'waitTime',
      'transportTime', 'reworkTime', 'completedAt', 'createdAt', 
      'firstEnteredAt', 'suspendCount', 'suspendTime', 'resumeCount', 'resumeTime'
    ];
    
    // Calculated metrics at entity level (not in stats)
    const calculatedMetrics = ['flowEfficiency'];
    
    // If path is a known stats metric and exists in entity.stats, return it
    if (statsMetrics.includes(path) && entity.stats?.[path] !== undefined) {
      return entity.stats[path];
    }
    
    // If path is a calculated metric at entity level, return it
    if (calculatedMetrics.includes(path) && entity[path] !== undefined) {
      return entity[path];
    }
    
    // Otherwise, use nested path resolution (for entity.complexity, entity.type, etc.)
    const parts = path.split('.');
    let current = entity;
    
    for (const part of parts) {
      if (current == null) return undefined;
      current = current[part];
    }
    
    return current;
  }

  /**
   * Apply aggregation function
   * @internal
   */
  private applyAggregation(values: number[], type: AggregationType): number {
    switch (type) {
      case 'avg':
        return values.reduce((a, b) => a + b, 0) / values.length;
      case 'sum':
        return values.reduce((a, b) => a + b, 0);
      case 'min':
        return Math.min(...values);
      case 'max':
        return Math.max(...values);
      case 'count':
        return values.length;
      case 'median': {
        const sorted = [...values].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        return sorted.length % 2 === 0
          ? (sorted[mid - 1] + sorted[mid]) / 2
          : sorted[mid];
      }
      case 'std': {
        const avg = values.reduce((a, b) => a + b, 0) / values.length;
        const squareDiffs = values.map(v => Math.pow(v - avg, 2));
        const avgSquareDiff = squareDiffs.reduce((a, b) => a + b, 0) / values.length;
        return Math.sqrt(avgSquareDiff);
      }
      default:
        throw new Error(`Unknown aggregation type: ${type}`);
    }
  }

  /**
   * Clone this query for reuse with modifications
   * 
   * @returns New AnalyticsQuery instance with same configuration
   * 
   * @example
   * ```typescript
   * const baseQuery = new AnalyticsQuery()
   *   .groupBy('type')
   *   .aggregate({ cycleTime: 'avg' });
   * 
   * const highPriorityQuery = baseQuery.clone()
   *   .filter(e => e.priority === 'high');
   * 
   * const lowPriorityQuery = baseQuery.clone()
   *   .filter(e => e.priority === 'low');
   * ```
   */
  clone(): AnalyticsQuery {
    const clone = new AnalyticsQuery();
    clone._timeRange = this._timeRange;
    clone._filters = [...this._filters];
    clone._groupByKeys = this._groupByKeys ? [...this._groupByKeys] : undefined;
    clone._aggregations = this._aggregations ? { ...this._aggregations } : undefined;
    clone._percentilesConfig = this._percentilesConfig ? [...this._percentilesConfig] : undefined;
    clone._includeDistribution = this._includeDistribution;
    clone._includeRawEntities = this._includeRawEntities;
    clone._metrics = this._metrics ? [...this._metrics] : undefined;
    return clone;
  }
}
