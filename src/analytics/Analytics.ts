/**
 * Analytics Utility Class
 * 
 * Provides common statistical and aggregation functions for simulation results.
 * Eliminates repetitive reduce/map/filter code in examples.
 */

export type AggregationType = 'avg' | 'sum' | 'min' | 'max' | 'count' | 'median' | 'std';

export interface GroupedResult {
  [groupValue: string]: {
    [metric: string]: number;
  };
}

export interface PercentileResult {
  [key: string]: number;
}

export interface DistributionResult {
  [value: string]: {
    count: number;
    percentage: number;
  };
}

export interface ComparisonResult {
  [groupValue: string]: {
    avg: number;
    count: number;
    min?: number;
    max?: number;
  };
}

/**
 * Analytics class providing statistical functions for simulation data
 */
export class Analytics {
  
  /**
   * Calculate percentiles for a metric
   * 
   * @example
   * const percentiles = Analytics.percentiles(items, 'cycleTime', [50, 75, 95]);
   * // → { p50: 7200, p75: 10800, p95: 14400 }
   */
  static percentiles<T extends Record<string, any>>(
    items: T[],
    metric: keyof T,
    percentiles: number[] = [50, 75, 95]
  ): PercentileResult {
    if (items.length === 0) return {};
    
    const values = items
      .map(i => i[metric] as number)
      .filter(v => v !== undefined && v !== null && !isNaN(v))
      .sort((a, b) => a - b);
    
    if (values.length === 0) return {};
    
    const result: PercentileResult = {};
    
    for (const p of percentiles) {
      const index = Math.ceil((values.length * p) / 100) - 1;
      const safeIndex = Math.max(0, Math.min(index, values.length - 1));
      result[`p${p}`] = values[safeIndex];
    }
    
    return result;
  }
  
  /**
   * Group items by a key and calculate aggregations
   * 
   * @example
   * const bySize = Analytics.groupBy(items, 'size', {
   *   cycleTime: 'avg',
   *   leadTime: 'median',
   *   count: 'count'
   * });
   * // → { Small: { cycleTime: 7200, leadTime: 14400, count: 30 }, ... }
   */
  static groupBy<T extends Record<string, any>>(
    items: T[],
    groupKey: keyof T,
    aggregations: Record<string, AggregationType>
  ): GroupedResult {
    const groups: Record<string, T[]> = {};
    
    // Group items by key
    for (const item of items) {
      const key = String(item[groupKey]);
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    }
    
    // Calculate aggregations for each group
    const result: GroupedResult = {};
    
    for (const [key, groupItems] of Object.entries(groups)) {
      result[key] = {};
      
      for (const [metric, aggType] of Object.entries(aggregations)) {
        if (aggType === 'count') {
          result[key][metric] = groupItems.length;
        } else {
          const values = groupItems
            .map(i => i[metric] as number)
            .filter(v => v !== undefined && v !== null && !isNaN(v));
          
          if (values.length > 0) {
            result[key][metric] = this.aggregate(values, aggType);
          } else {
            result[key][metric] = 0;
          }
        }
      }
    }
    
    return result;
  }
  
  /**
   * Compare groups on a metric (e.g., with rework vs. without)
   * 
   * @example
   * const impact = Analytics.compareGroups(items, 'hadRework', 'cycleTime');
   * // → { true: { avg: 12000, count: 15 }, false: { avg: 7200, count: 85 } }
   */
  static compareGroups<T extends Record<string, any>>(
    items: T[],
    groupKey: keyof T,
    metric: keyof T,
    includeMinMax: boolean = false
  ): ComparisonResult {
    const groups = this.groupBy(items, groupKey, {
      [metric as string]: 'avg',
      count: 'count',
      ...(includeMinMax ? { 
        [`${String(metric)}_min`]: 'min', 
        [`${String(metric)}_max`]: 'max' 
      } : {})
    });
    
    const result: ComparisonResult = {};
    
    for (const [key, values] of Object.entries(groups)) {
      result[key] = {
        avg: values[metric as string],
        count: values.count,
        ...(includeMinMax ? {
          min: values[`${String(metric)}_min`],
          max: values[`${String(metric)}_max`]
        } : {})
      };
    }
    
    return result;
  }
  
  /**
   * Calculate distribution of values
   * 
   * @example
   * const dist = Analytics.distribution(items, 'size');
   * // → { Small: { count: 30, percentage: 30.0 }, ... }
   */
  static distribution<T extends Record<string, any>>(
    items: T[],
    key: keyof T
  ): DistributionResult {
    const total = items.length;
    if (total === 0) return {};
    
    const counts: Record<string, number> = {};
    
    for (const item of items) {
      const value = String(item[key]);
      counts[value] = (counts[value] || 0) + 1;
    }
    
    const result: DistributionResult = {};
    
    for (const [value, count] of Object.entries(counts)) {
      result[value] = {
        count,
        percentage: (count / total) * 100
      };
    }
    
    return result;
  }
  
  /**
   * Calculate basic statistics for a metric
   * 
   * @example
   * const stats = Analytics.statistics(items, 'cycleTime');
   * // → { avg: 7200, min: 3600, max: 14400, median: 7200, std: 2500, count: 100 }
   */
  static statistics<T extends Record<string, any>>(
    items: T[],
    metric: keyof T
  ): {
    avg: number;
    min: number;
    max: number;
    median: number;
    std: number;
    count: number;
  } | null {
    const values = items
      .map(i => i[metric] as number)
      .filter(v => v !== undefined && v !== null && !isNaN(v));
    
    if (values.length === 0) return null;
    
    const sorted = [...values].sort((a, b) => a - b);
    const avg = this.aggregate(values, 'avg');
    const median = sorted[Math.floor(sorted.length / 2)];
    
    // Standard deviation
    const variance = values.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0) / values.length;
    const std = Math.sqrt(variance);
    
    return {
      avg,
      min: Math.min(...values),
      max: Math.max(...values),
      median,
      std,
      count: values.length
    };
  }
  
  /**
   * Aggregate values using specified method
   */
  private static aggregate(values: number[], type: AggregationType): number {
    if (values.length === 0) return 0;
    
    switch (type) {
      case 'avg':
        return values.reduce((sum, v) => sum + v, 0) / values.length;
      
      case 'sum':
        return values.reduce((sum, v) => sum + v, 0);
      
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
        const avg = this.aggregate(values, 'avg');
        const variance = values.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0) / values.length;
        return Math.sqrt(variance);
      }
      
      default:
        return 0;
    }
  }
  
  /**
   * Sort grouped results by a metric
   */
  static sortGrouped(
    grouped: GroupedResult,
    metric: string,
    order: 'asc' | 'desc' = 'desc'
  ): GroupedResult {
    const entries = Object.entries(grouped);
    
    entries.sort((a, b) => {
      const aVal = a[1][metric] || 0;
      const bVal = b[1][metric] || 0;
      return order === 'asc' ? aVal - bVal : bVal - aVal;
    });
    
    return Object.fromEntries(entries);
  }
  
  /**
   * Filter grouped results by minimum count
   */
  static filterByMinCount(
    grouped: GroupedResult,
    minCount: number = 1
  ): GroupedResult {
    return Object.fromEntries(
      Object.entries(grouped).filter(([_, values]) => 
        (values.count || 0) >= minCount
      )
    );
  }
}
