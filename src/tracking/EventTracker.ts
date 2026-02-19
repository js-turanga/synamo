/**
 * EventTracker - Flexible event-specific metrics collection
 * 
 * Provides fine-grained control over event subscription and metrics extraction.
 * Supports event-specific configuration, custom transforms, and filtering.
 * 
 * @module tracking/EventTracker
 */

import type { Simulation } from '../Simulation.ts';

/**
 * Configuration for tracking a specific event type
 */
export interface EventMetricConfig<T = any> {
  /** Attribute names to extract from event data */
  attributes?: string[];
  
  /** Standard metric names to calculate (e.g., 'cycleTime', 'queueTime') */
  metrics?: string[];
  
  /** Custom transform function for additional metrics */
  custom?: (event: any) => Partial<T>;
  
  /** Optional filter to include only specific events */
  filter?: (event: any) => boolean;
}

/**
 * Complete configuration for EventTracker
 */
export interface EventTrackerConfig {
  [eventType: string]: EventMetricConfig;
}

/**
 * Tracked event with timestamp and extracted data
 */
export interface TrackedEvent {
  /** Event type (e.g., 'entity.completed') */
  eventType: string;
  
  /** Simulation time when event occurred */
  timestamp: number;
  
  /** Extracted and transformed data */
  data: any;
}

/**
 * EventTracker provides flexible, event-specific metrics collection
 * 
 * Unlike a generic collector, EventTracker allows different metrics
 * for different event types, with custom transforms and filters.
 * 
 * @example
 * ```typescript
 * // Declarative configuration
 * const tracker = new EventTracker(sim, {
 *   'entity.completed': {
 *     attributes: ['type', 'size', 'priority'],
 *     metrics: ['cycleTime', 'queueTime', 'processingTime'],
 *     custom: (event) => ({
 *       wasReworked: event.entity.reworkCount > 0,
 *       efficiency: event.entity.valueAdd / event.entity.cycleTime
 *     })
 *   },
 *   'resource.busy': {
 *     metrics: ['utilization', 'queueLength'],
 *     attributes: ['resourceId'],
 *     filter: (event) => event.resource.utilization > 0.8
 *   }
 * });
 * 
 * await sim.run();
 * 
 * const completed = tracker.getData('entity.completed');
 * const byType = tracker.groupBy('entity.completed', 'type', {
 *   cycleTime: 'avg',
 *   count: 'count'
 * });
 * ```
 */
export class EventTracker {
  private simulation: Simulation;
  private config: EventTrackerConfig;
  private events: Map<string, TrackedEvent[]>;
  private unsubscribers: (() => void)[];

  /**
   * Create a new EventTracker
   * 
   * @param simulation - Simulation instance to track
   * @param config - Event-specific tracking configuration
   */
  constructor(simulation: Simulation, config: EventTrackerConfig) {
    this.simulation = simulation;
    this.config = config;
    this.events = new Map();
    this.unsubscribers = [];

    this.setupEventListeners();
  }

  /**
   * Set up event listeners based on configuration
   */
  private setupEventListeners(): void {
    for (const [eventType, eventConfig] of Object.entries(this.config)) {
      // Initialize storage for this event type
      this.events.set(eventType, []);

      // Subscribe to the event
      const listener = (event: any) => {
        // Apply filter if configured
        if (eventConfig.filter && !eventConfig.filter(event)) {
          return;
        }

        // Build tracked event data
        const trackedEvent: TrackedEvent = {
          eventType,
          timestamp: event.timestamp || this.simulation.currentTime,
          data: this.extractEventData(event, eventConfig)
        };

        // Store the event
        this.events.get(eventType)!.push(trackedEvent);
      };

      // Subscribe using simulation's event system
      this.simulation.on(eventType as any, listener);
      
      // Store unsubscriber for cleanup
      this.unsubscribers.push(() => {
        this.simulation.off(eventType as any, listener);
      });
    }
  }

  /**
   * Extract relevant data from event based on configuration
   */
  private extractEventData(event: any, config: EventMetricConfig): any {
    const data: any = {};

    // Extract configured attributes
    if (config.attributes) {
      for (const attr of config.attributes) {
        // Try to get value directly from event first, then from event.entity
        let value = this.getNestedValue(event, attr);
        if (value === undefined && event.entity) {
          value = this.getNestedValue(event.entity, attr);
        }
        if (value !== undefined) {
          data[attr] = value;
        }
      }
    }

    // Extract configured metrics
    if (config.metrics) {
      for (const metric of config.metrics) {
        const value = this.calculateMetric(event, metric);
        if (value !== undefined) {
          data[metric] = value;
        }
      }
    }

    // Apply custom transform
    if (config.custom) {
      const customData = config.custom(event);
      Object.assign(data, customData);
    }

    return data;
  }

  /**
   * Get nested value from object using dot notation
   * 
   * @example
   * getNestedValue({ entity: { type: 'feature' } }, 'entity.type') // 'feature'
   */
  private getNestedValue(obj: any, path: string): any {
    const parts = path.split('.');
    let current = obj;
    
    for (const part of parts) {
      if (current == null) return undefined;
      current = current[part];
    }
    
    return current;
  }

  /**
   * Calculate standard metrics from event
   * 
   * Supports common metrics like cycleTime, leadTime, queueTime, etc.
   */
  private calculateMetric(event: any, metric: string): number | undefined {
    const entity = event.entity || event.item;
    if (!entity) return undefined;

    switch (metric) {
      case 'cycleTime':
        return entity.stats?.cycleTime;
      
      case 'leadTime':
        return entity.stats?.leadTime;
      
      case 'queueTime':
        return entity.stats?.queueTime;
      
      case 'processingTime':
        return entity.stats?.processingTime;
      
      case 'waitTime':
        return entity.stats?.waitTime;
      
      case 'valueAddTime':
        return entity.stats?.valueAddTime;
      
      default:
        // Try to get from entity.stats or entity directly
        return entity.stats?.[metric] ?? entity[metric];
    }
  }

  /**
   * Get all tracked events for a specific event type
   * 
   * @param eventType - Type of event to retrieve
   * @returns Array of tracked events with timestamps
   */
  getEvents(eventType: string): TrackedEvent[] {
    return [...(this.events.get(eventType) || [])];
  }

  /**
   * Get data from all events of a type (without metadata)
   * 
   * @param eventType - Type of event to retrieve
   * @returns Array of event data objects
   */
  getData(eventType: string): any[] {
    const events = this.getEvents(eventType);
    return events.map(e => e.data);
  }

  /**
   * Group events by attribute value with optional aggregations
   * 
   * @param eventType - Type of event to group
   * @param attribute - Attribute to group by
   * @param aggregations - Optional aggregations to compute per group
   * @returns Array of grouped results
   * 
   * @example
   * ```typescript
   * const byType = tracker.groupBy('entity.completed', 'type', {
   *   cycleTime: 'avg',
   *   queueTime: 'avg',
   *   count: 'count'
   * });
   * // Result: [
   * //   { type: 'feature', cycleTime: 120, queueTime: 30, count: 45 },
   * //   { type: 'bug', cycleTime: 60, queueTime: 15, count: 30 }
   * // ]
   * ```
   */
  groupBy(
    eventType: string, 
    attribute: string, 
    aggregations?: { [metric: string]: 'avg' | 'sum' | 'min' | 'max' | 'count' | 'median' | 'std' }
  ): any[] {
    const data = this.getData(eventType);
    
    if (data.length === 0) {
      return [];
    }

    // Group by attribute
    const groups = new Map<any, any[]>();
    for (const item of data) {
      const key = item[attribute];
      if (key === undefined) continue;
      
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)!.push(item);
    }

    // Apply aggregations if specified
    const results: any[] = [];
    for (const [key, items] of groups.entries()) {
      const result: any = { [attribute]: key };

      if (aggregations) {
        for (const [metric, aggType] of Object.entries(aggregations)) {
          if (aggType === 'count') {
            result[metric] = items.length;
          } else {
            const values = items
              .map(item => item[metric])
              .filter(v => typeof v === 'number');
            
            if (values.length > 0) {
              result[metric] = this.applyAggregation(values, aggType);
            }
          }
        }
      } else {
        // No aggregations - include all items
        result.items = items;
        result.count = items.length;
      }

      results.push(result);
    }

    return results;
  }

  /**
   * Apply aggregation function to values
   */
  private applyAggregation(
    values: number[], 
    type: 'avg' | 'sum' | 'min' | 'max' | 'median' | 'std'
  ): number {
    switch (type) {
      case 'avg':
        return values.reduce((a, b) => a + b, 0) / values.length;
      case 'sum':
        return values.reduce((a, b) => a + b, 0);
      case 'min':
        return Math.min(...values);
      case 'max':
        return Math.max(...values);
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
    }
  }

  /**
   * Get count of events for a specific type
   * 
   * @param eventType - Type of event to count
   * @returns Number of tracked events
   */
  getCount(eventType: string): number {
    return this.getEvents(eventType).length;
  }

  /**
   * Get all tracked event types
   * 
   * @returns Array of event type names
   */
  getEventTypes(): string[] {
    return Array.from(this.events.keys());
  }

  /**
   * Clear all tracked events (useful for long-running simulations)
   * 
   * @param eventType - Optional event type to clear (clears all if not specified)
   */
  clear(eventType?: string): void {
    if (eventType) {
      this.events.set(eventType, []);
    } else {
      for (const key of this.events.keys()) {
        this.events.set(key, []);
      }
    }
  }

  /**
   * Cleanup: unsubscribe from all events
   * 
   * Call this when done with the tracker to prevent memory leaks.
   */
  destroy(): void {
    for (const unsubscribe of this.unsubscribers) {
      unsubscribe();
    }
    this.unsubscribers = [];
    this.events.clear();
  }

  /**
   * Get statistics about tracked events
   * 
   * @returns Object with statistics per event type
   */
  getStatistics(): { [eventType: string]: { count: number; firstEvent: number; lastEvent: number } } {
    const stats: any = {};
    
    for (const [eventType, events] of this.events.entries()) {
      if (events.length > 0) {
        stats[eventType] = {
          count: events.length,
          firstEvent: events[0].timestamp,
          lastEvent: events[events.length - 1].timestamp
        };
      }
    }
    
    return stats;
  }
}

/**
 * Fluent API builder for EventTracker (alternative construction style)
 * 
 * @example
 * ```typescript
 * const tracker = new EventTrackerBuilder()
 *   .forSimulation(sim)
 *   .on('entity.completed')
 *     .trackAttributes('type', 'size', 'priority')
 *     .trackMetrics('cycleTime', 'queueTime')
 *     .transform((event) => ({ wasReworked: event.entity.reworkCount > 0 }))
 *   .on('resource.busy')
 *     .trackMetrics('utilization', 'queueLength')
 *     .filter((event) => event.resource.utilization > 0.8)
 *   .build();
 * ```
 */
export class EventTrackerBuilder {
  private config: EventTrackerConfig = {};
  private simulation?: Simulation;

  /**
   * Set the simulation to track
   */
  forSimulation(sim: Simulation): this {
    this.simulation = sim;
    return this;
  }

  /**
   * Configure tracking for an event type
   */
  on(eventType: string): EventConfigBuilder {
    return new EventConfigBuilder(this, eventType);
  }

  /**
   * Add event configuration (called by EventConfigBuilder)
   * @internal
   */
  addEventConfig(eventType: string, config: EventMetricConfig): this {
    this.config[eventType] = config;
    return this;
  }

  /**
   * Build the EventTracker
   */
  build(): EventTracker {
    if (!this.simulation) {
      throw new Error('Simulation not specified. Call forSimulation() first.');
    }
    return new EventTracker(this.simulation, this.config);
  }
}

/**
 * Builder for individual event configuration
 * @internal
 */
class EventConfigBuilder {
  private parent: EventTrackerBuilder;
  private eventType: string;
  private config: EventMetricConfig = {};

  constructor(parent: EventTrackerBuilder, eventType: string) {
    this.parent = parent;
    this.eventType = eventType;
  }

  /**
   * Track specific attributes
   */
  trackAttributes(...attributes: string[]): this {
    this.config.attributes = attributes;
    return this;
  }

  /**
   * Track specific metrics
   */
  trackMetrics(...metrics: string[]): this {
    this.config.metrics = metrics;
    return this;
  }

  /**
   * Add custom transform function
   */
  transform(fn: (event: any) => any): this {
    this.config.custom = fn;
    return this;
  }

  /**
   * Add filter function
   */
  filter(fn: (event: any) => boolean): this {
    this.config.filter = fn;
    return this;
  }

  /**
   * Continue configuring another event
   */
  on(eventType: string): EventConfigBuilder {
    this.parent.addEventConfig(this.eventType, this.config);
    return this.parent.on(eventType);
  }

  /**
   * Finish configuration and build
   */
  build(): EventTracker {
    this.parent.addEventConfig(this.eventType, this.config);
    return this.parent.build();
  }
}
