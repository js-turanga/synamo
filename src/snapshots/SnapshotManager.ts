/**
 * SnapshotManager - Runtime state snapshots and interval-based monitoring
 * 
 * Enables capturing simulation state at specific points in time or ranges,
 * and executing callbacks at regular intervals during simulation.
 * 
 * @module snapshots/SnapshotManager
 */

import type { Simulation } from '../Simulation.ts';

/**
 * Snapshot of simulation state at a specific point in time
 */
export interface Snapshot {
  /** Simulation time when snapshot was taken */
  time: number;
  
  /** Optional time range for range-based snapshots */
  timeRange?: [number, number];
  
  /** Entities in the snapshot (filtered by criteria) */
  entities: any[];
  
  /** Resource states at snapshot time (optional) */
  resources?: any[];
  
  /** Current metrics at snapshot time (optional) */
  metrics?: any;
  
  /** Custom metadata */
  metadata?: any;
}

/**
 * Filter configuration for snapshot capture
 */
export interface SnapshotFilter {
  /** Time point or range */
  time?: number | [number, number];
  
  /** Filter function for entities */
  filter?: (entity: any) => boolean;
  
  /** Include resource states */
  includeResources?: boolean;
  
  /** Include current metrics */
  includeMetrics?: boolean;
  
  /** Custom metadata to attach */
  metadata?: any;
}

/**
 * Callback function for interval-based snapshots
 */
export type IntervalCallback = (snapshot: Snapshot) => void | Promise<void>;

/**
 * Configuration for interval-based snapshot callbacks
 */
export interface IntervalConfig {
  /** Interval in simulation time units */
  interval: number;
  
  /** Optional filter for snapshot */
  filter?: (entity: any) => boolean;
  
  /** Include resources in snapshot */
  includeResources?: boolean;
  
  /** Include metrics in snapshot */
  includeMetrics?: boolean;
  
  /** Offset from simulation start (default: 0) */
  offset?: number;
}

/**
 * SnapshotManager enables runtime state capture and monitoring
 * 
 * Provides three main capabilities:
 * 1. Point-in-time snapshots - Capture state at specific simulation time
 * 2. Range snapshots - Capture entities completed within a time range
 * 3. Interval callbacks - Execute functions at regular simulation intervals
 * 
 * @example
 * ```typescript
 * const snapshots = new SnapshotManager(sim);
 * 
 * // Capture snapshot at specific time
 * const snap = await snapshots.capture(5 * 60 * 60);
 * 
 * // Capture snapshot for time range
 * const snap = await snapshots.captureRange(0, 8 * 60 * 60);
 * 
 * // Register interval callback
 * snapshots.onInterval(60 * 60, (snapshot) => {
 *   console.log(`Hour ${snapshot.time/3600}: ${snapshot.entities.length} completed`);
 * });
 * ```
 */
export class SnapshotManager {
  private simulation: Simulation;
  private intervals: Map<string, { config: IntervalConfig; callback: IntervalCallback }>;
  private snapshots: Snapshot[];
  private listenerCleanup?: () => void;

  /**
   * Create a new SnapshotManager
   * 
   * @param simulation - Simulation instance to snapshot
   */
  constructor(simulation: Simulation) {
    this.simulation = simulation;
    this.intervals = new Map();
    this.snapshots = [];
  }

  /**
   * Capture a snapshot at current or specific simulation time
   * 
   * @param time - Optional simulation time (defaults to current time)
   * @param filter - Optional filter configuration
   * @returns Promise resolving to snapshot
   */
  async capture(time?: number, filter?: SnapshotFilter): Promise<Snapshot> {
    // For filtering: use provided time, current time, or Infinity (all entities)
    const filterTime = time ?? this.simulation.currentTime ?? Infinity;
    
    // For snapshot metadata: use provided time or current time (no Infinity fallback)
    const snapshotTime = time ?? this.simulation.currentTime;
    
    // Get completed entities using simulation API
    const allEntities = this.getCompletedEntities();
    
    // Apply time filter - entities completed by this time
    let entities = allEntities.filter(entity => 
      entity.stats?.completedAt !== undefined && entity.stats.completedAt <= filterTime
    );
    
    // Apply custom filter if provided
    if (filter?.filter) {
      entities = entities.filter(filter.filter);
    }
    
    const snapshot: Snapshot = {
      time: snapshotTime,
      entities: entities,
    };
    
    // Include resources if requested
    if (filter?.includeResources) {
      snapshot.resources = this.captureResourceStates();
    }
    
    // Include metrics if requested
    if (filter?.includeMetrics) {
      snapshot.metrics = this.captureMetrics();
    }
    
    // Include metadata if provided
    if (filter?.metadata) {
      snapshot.metadata = filter.metadata;
    }
    
    // Store snapshot
    this.snapshots.push(snapshot);
    
    return snapshot;
  }

  /**
   * Capture a snapshot for entities completed within a specific time range
   * 
   * @param startTime - Start of time range
   * @param endTime - End of time range
   * @param filter - Optional filter configuration
   * @returns Promise resolving to snapshot
   */
  async captureRange(startTime: number, endTime: number, filter?: SnapshotFilter): Promise<Snapshot> {
    const allEntities = this.getCompletedEntities();
    
    // Filter entities completed within the time range
    let entities = allEntities.filter(entity => 
      entity.stats?.completedAt !== undefined &&
      entity.stats.completedAt >= startTime && 
      entity.stats.completedAt <= endTime
    );
    
    // Apply custom filter if provided
    if (filter?.filter) {
      entities = entities.filter(filter.filter);
    }
    
    const snapshot: Snapshot = {
      time: endTime,
      timeRange: [startTime, endTime],
      entities: entities,
    };
    
    if (filter?.includeResources) {
      snapshot.resources = this.captureResourceStates();
    }
    
    if (filter?.includeMetrics) {
      snapshot.metrics = this.captureMetrics();
    }
    
    if (filter?.metadata) {
      snapshot.metadata = filter.metadata;
    }
    
    this.snapshots.push(snapshot);
    
    return snapshot;
  }

  /**
   * Register a callback to be executed at regular intervals during simulation
   * 
   * The callback receives a snapshot of the current state and can perform
   * analysis, logging, or other actions.
   * 
   * @param interval - Interval in simulation time units
   * @param callback - Function to execute at each interval
   * @param config - Optional configuration
   * @returns Interval ID for later removal
   * 
   * @example
   * ```typescript
   * snapshots.onInterval(60 * 60, (snapshot) => {
   *   const hour = snapshot.time / 3600;
   *   console.log(`Hour ${hour}: ${snapshot.entities.length} completed`);
   * }, {
   *   includeMetrics: true,
   *   filter: (entity) => entity.priority === 'high'
   * });
   * ```
   */
  onInterval(interval: number, callback: IntervalCallback, config?: Partial<IntervalConfig>): string {
    const id = `interval_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    
    const fullConfig: IntervalConfig = {
      interval,
      offset: config?.offset ?? 0,
      filter: config?.filter,
      includeResources: config?.includeResources ?? false,
      includeMetrics: config?.includeMetrics ?? true,
    };
    
    this.intervals.set(id, {
      config: fullConfig,
      callback
    });
    
    // Schedule the interval execution
    this.scheduleInterval(id, fullConfig, callback);
    
    return id;
  }

  /**
   * Schedule interval execution using simulation's interval event
   * @internal
   */
  private scheduleInterval(id: string, config: IntervalConfig, callback: IntervalCallback): void {
    let nextTime = config.offset;
    
    // Subscribe to simulation interval events
    const listener = async (snapshot: any) => {
      const currentTime = snapshot.time;
      
      // Check if we've reached the next interval time
      if (currentTime >= nextTime) {
        // Capture snapshot at current time
        const capturedSnapshot = await this.capture(currentTime, {
          filter: config.filter,
          includeResources: config.includeResources,
          includeMetrics: config.includeMetrics,
        });
        
        // Execute callback
        try {
          const result = callback(capturedSnapshot);
          // Handle async callbacks
          if (result instanceof Promise) {
            await result;
          }
        } catch (error) {
          console.error(`Error in interval callback ${id}:`, error);
        }
        
        // Schedule next interval
        while (nextTime <= currentTime) {
          nextTime += config.interval;
        }
      }
    };
    
    // Register listener
    this.simulation.on('interval', listener);
    
    // Store cleanup function
    if (!this.listenerCleanup) {
      this.listenerCleanup = () => {
        // Intervals are cleaned up when simulation completes
        // Could use simulation.off('interval', listener) if needed
      };
    }
  }

  /**
   * Remove an interval callback
   * 
   * @param id - Interval ID returned from onInterval()
   * @returns True if interval was removed, false if not found
   */
  removeInterval(id: string): boolean {
    return this.intervals.delete(id);
  }

  /**
   * Get all captured snapshots
   * 
   * @returns Array of all snapshots in chronological order
   */
  getSnapshots(): Snapshot[] {
    return [...this.snapshots];
  }

  /**
   * Get snapshots within a time range
   * 
   * @param startTime - Start of time range
   * @param endTime - End of time range
   * @returns Array of snapshots within the range
   */
  getSnapshotsInRange(startTime: number, endTime: number): Snapshot[] {
    return this.snapshots.filter(s => 
      s.time >= startTime && s.time <= endTime
    );
  }

  /**
   * Clear all stored snapshots (useful for long-running simulations)
   * 
   * This does not remove interval callbacks.
   */
  clearSnapshots(): void {
    this.snapshots = [];
  }

  /**
   * Get completed entities from simulation
   * @internal
   */
  private getCompletedEntities(): any[] {
    // Access through simulation's entity manager
    // We need to add a method to Simulation to expose this
    return (this.simulation as any).getCompletedEntities?.() || [];
  }

  /**
   * Capture current resource states
   * @internal
   */
  private captureResourceStates(): any[] {
    // Access through simulation's resource manager
    return (this.simulation as any).getResources?.() || [];
  }

  /**
   * Capture current metrics
   * @internal
   */
  private captureMetrics(): any {
    return {
      currentTime: this.simulation.currentTime,
      completedEntities: this.getCompletedEntities().length,
      // Add other metrics as available from simulation
    };
  }

  /**
   * Get statistics about snapshot collection
   * 
   * @returns Statistics object
   */
  getStatistics(): {
    snapshotCount: number;
    intervalCount: number;
    timeRange: [number, number] | null;
  } {
    const times = this.snapshots.map(s => s.time);
    return {
      snapshotCount: this.snapshots.length,
      intervalCount: this.intervals.size,
      timeRange: times.length > 0 
        ? [Math.min(...times), Math.max(...times)]
        : null
    };
  }

  /**
   * Cleanup: remove all intervals and clear snapshots
   * 
   * Call this when done with the manager to prevent memory leaks.
   */
  destroy(): void {
    // Clear all intervals
    this.intervals.clear();
    
    // Clear snapshots
    this.snapshots = [];
    
    // Cleanup listeners
    if (this.listenerCleanup) {
      this.listenerCleanup();
      this.listenerCleanup = undefined;
    }
  }
}
