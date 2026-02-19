/**
 * MetricsObserver - Event-based Runtime Metrics
 * 
 * Enables real-time monitoring and event-based subscriptions during simulation.
 * Implements Layer 1 of the architecture: Runtime monitoring.
 * 
 * Architecture Principles:
 * - Separation of Concerns: Runtime ≠ Post-Simulation
 * - Event-driven: Subscribe to specific simulation events
 * - Real-time: Metrics available during simulation
 * - Threshold monitoring: Alerts when conditions are met
 * 
 * Use Cases:
 * - Real-time dashboards and monitoring
 * - Alerts and threshold-based actions
 * - Progress tracking
 * - Live metrics streaming
 */

import type { SimulationMetrics } from '../types/analytics.types.ts';

/**
 * Metric events that can be subscribed to
 */
export type MetricEvent = 
  | 'entity.completed'    // After each entity completes
  | 'interval'            // After each simulation interval
  | 'wip:changed'         // When WIP changes
  | 'throughput:updated'  // When throughput is calculated
  | 'threshold:exceeded'; // When a threshold is exceeded

/**
 * Data passed to event callbacks
 */
export interface MetricEventData {
  /** Current simulation time */
  time: number;
  
  /** Current interval number */
  interval: number;
  
  /** Progress percentage (0-100) */
  progress: number;
  
  /** Current simulation metrics */
  metrics: SimulationMetrics;
  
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
 * Threshold configuration
 */
export interface ThresholdConfig {
  metric: string;
  value: number;
  condition: 'gt' | 'gte' | 'lt' | 'lte' | 'eq';
}

type EventCallback = (data: MetricEventData) => void;

/**
 * Observer for real-time metrics during simulation
 * 
 * Implements the Observer pattern for simulation events.
 * Allows subscribing to specific events and setting up threshold monitoring.
 * 
 * @example
 * const observer = new MetricsObserver(sim);
 * 
 * // Monitor progress
 * observer.on('interval', (data) => {
 *   console.log(`Progress: ${data.progress.toFixed(0)}%`);
 *   updateDashboard(data.metrics);
 * });
 * 
 * // Alert on high WIP
 * observer.onThreshold('wip', 20, 'gt', () => {
 *   console.warn('WIP threshold exceeded!');
 * });
 * 
 * await sim.run();
 */
export class MetricsObserver {
  private listeners: Map<MetricEvent, EventCallback[]> = new Map();
  private thresholds: Array<{
    config: ThresholdConfig;
    callback: () => void;
  }> = [];
  private totalSteps = 0;
  private lastThresholdValues: Map<string, number> = new Map();
  
  constructor(private simulation: any) {
    this.setupListeners();
  }
  
  /**
   * Subscribe to a metric event
   * 
   * @param event - The event to subscribe to
   * @param callback - Function to call when event occurs
   * @returns this for chaining
   * 
   * @example
   * observer.on('interval', (data) => {
   *   console.log(`Progress: ${data.progress}%`);
   * });
   */
  on(event: MetricEvent, callback: EventCallback): this {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
    return this;
  }
  
  /**
   * Remove event listener
   * 
   * @param event - The event to unsubscribe from
   * @param callback - Specific callback to remove (if omitted, removes all)
   * @returns this for chaining
   */
  off(event: MetricEvent, callback?: EventCallback): this {
    if (!callback) {
      // Remove all listeners for this event
      this.listeners.delete(event);
    } else {
      // Remove specific callback
      const callbacks = this.listeners.get(event);
      if (callbacks) {
        const index = callbacks.indexOf(callback);
        if (index !== -1) {
          callbacks.splice(index, 1);
        }
      }
    }
    return this;
  }
  
  /**
   * Set up threshold monitoring
   * 
   * Monitors a metric and calls callback when threshold condition is met.
   * Threshold is checked on every relevant event (interval, wip:changed).
   * 
   * @param metric - Metric to monitor ('wip', 'throughput', 'avgLeadTime', 'avgCycleTime')
   * @param value - Threshold value
   * @param condition - Condition to check (gt, gte, lt, lte, eq)
   * @param callback - Function to call when threshold is exceeded
   * @returns this for chaining
   * 
   * @example
   * observer.onThreshold('wip', 20, 'gt', () => {
   *   console.warn('WIP exceeded 20!');
   * });
   */
  onThreshold(
    metric: string,
    value: number,
    condition: 'gt' | 'gte' | 'lt' | 'lte' | 'eq',
    callback: () => void
  ): this {
    const config: ThresholdConfig = { metric, value, condition };
    this.thresholds.push({ config, callback });
    
    // Subscribe to appropriate events for threshold checking
    this.on('interval', (data) => {
      this.checkThreshold(data, config, callback);
    });
    
    if (metric === 'wip') {
      this.on('wip:changed', (data) => {
        this.checkThreshold(data, config, callback);
      });
    }
    
    return this;
  }
  
  /**
   * Setup internal listeners on simulation
   * 
   * This method hooks into simulation events and translates them
   * to MetricsObserver events.
   */
  private setupListeners(): void {
    // Track total steps for progress calculation
    if (this.simulation.on) {
      this.simulation.on('start', () => {
        const snapshot = this.simulation.getCurrentSnapshot?.();
        if (snapshot?.config) {
          this.totalSteps = snapshot.config.steps || 0;
        }
      });
      
      // Entity completed
      this.simulation.on('entity.completed', (event: any) => {
        this.emit('entity.completed', this.createEventData({ entity: event.entity }));
      });
      
      // Interval updates
      this.simulation.on('interval', (snapshot: any) => {
        const data = this.createEventData();
        this.emit('interval', data);
        
        // Check for WIP changes
        if (this.hasListeners('wip:changed')) {
          this.emit('wip:changed', data);
        }
        
        // Check for throughput updates
        if (this.hasListeners('throughput:updated')) {
          this.emit('throughput:updated', data);
        }
      });
    }
  }
  
  /**
   * Create event data from current simulation state
   */
  private createEventData(extra?: Partial<MetricEventData>): MetricEventData {
    const snapshot = this.simulation.getCurrentSnapshot?.();
    if (!snapshot) {
      throw new Error('No simulation snapshot available');
    }
    
    const progress = this.totalSteps > 0 
      ? (snapshot.interval / this.totalSteps) * 100 
      : 0;
    
    return {
      time: snapshot.time || 0,
      interval: snapshot.interval || 0,
      progress,
      metrics: {
        entitiesCompleted: snapshot.metrics?.entitiesCompleted || 0,
        entitiesCreated: snapshot.metrics?.entitiesCreated || 0,
        entitiesInProcess: snapshot.metrics?.entitiesInProcess || 0,
        currentWIP: snapshot.metrics?.currentWIP || 0,
        throughput: snapshot.metrics?.throughput || 0,
        avgLeadTime: snapshot.metrics?.avgLeadTime || 0,
        avgCycleTime: snapshot.metrics?.avgCycleTime || 0,
        avgWIP: snapshot.metrics?.avgWIP,
        maxWIP: snapshot.metrics?.maxWIP,
        minWIP: snapshot.metrics?.minWIP,
        flowEfficiency: snapshot.metrics?.flowEfficiency || 0
      },
      ...extra
    };
  }
  
  /**
   * Emit event to listeners
   */
  private emit(event: MetricEvent, data: MetricEventData): void {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach(cb => {
        try {
          cb(data);
        } catch (error) {
          console.error(`Error in ${event} listener:`, error);
        }
      });
    }
  }
  
  /**
   * Check if event has listeners
   */
  private hasListeners(event: MetricEvent): boolean {
    const callbacks = this.listeners.get(event);
    return callbacks !== undefined && callbacks.length > 0;
  }
  
  /**
   * Check threshold condition
   */
  private checkThreshold(
    data: MetricEventData,
    config: ThresholdConfig,
    callback: () => void
  ): void {
    const value = this.getMetricValue(data.metrics, config.metric);
    if (value === null) return;
    
    // Check if value has changed since last check (avoid duplicate alerts)
    const lastValue = this.lastThresholdValues.get(config.metric);
    const conditionMet = this.evaluateCondition(value, config.value, config.condition);
    
    if (conditionMet) {
      // Only trigger if value changed or this is first check
      if (lastValue === undefined || lastValue !== value) {
        // Emit threshold event
        this.emit('threshold:exceeded', {
          ...data,
          threshold: { 
            metric: config.metric, 
            value, 
            threshold: config.value 
          }
        });
        
        // Call callback
        callback();
      }
    }
    
    // Update last value
    this.lastThresholdValues.set(config.metric, value);
  }
  
  /**
   * Get metric value from metrics object
   */
  private getMetricValue(metrics: SimulationMetrics, metric: string): number | null {
    switch (metric) {
      case 'wip':
      case 'currentWIP':
        return metrics.currentWIP;
      case 'throughput':
        return metrics.throughput;
      case 'avgLeadTime':
        return metrics.avgLeadTime;
      case 'avgCycleTime':
        return metrics.avgCycleTime;
      case 'avgWIP':
        return metrics.avgWIP ?? null;
      case 'flowEfficiency':
        return metrics.flowEfficiency;
      default:
        return null;
    }
  }
  
  /**
   * Evaluate threshold condition
   */
  private evaluateCondition(
    value: number, 
    threshold: number, 
    condition: ThresholdConfig['condition']
  ): boolean {
    switch (condition) {
      case 'gt':
        return value > threshold;
      case 'gte':
        return value >= threshold;
      case 'lt':
        return value < threshold;
      case 'lte':
        return value <= threshold;
      case 'eq':
        return value === threshold;
      default:
        return false;
    }
  }
  
  /**
   * Remove all listeners and thresholds
   */
  clear(): void {
    this.listeners.clear();
    this.thresholds = [];
    this.lastThresholdValues.clear();
  }
  
  /**
   * Get current metrics snapshot (convenience method)
   * 
   * Returns current metrics without subscribing to events.
   * Useful for one-time checks during simulation.
   * 
   * @returns Current metrics or null if not available
   */
  getCurrentMetrics(): MetricEventData | null {
    try {
      return this.createEventData();
    } catch {
      return null;
    }
  }
  
  /**
   * Get count of active listeners
   */
  getListenerCount(): number {
    let count = 0;
    for (const callbacks of this.listeners.values()) {
      count += callbacks.length;
    }
    return count;
  }
  
  /**
   * Get count of active thresholds
   */
  getThresholdCount(): number {
    return this.thresholds.length;
  }
}
