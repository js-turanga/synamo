/**
 * Simulation Engine
 * Core execution loop with step-by-step processing
 */

import type { SimulationConfig, SimulationState, SimulationMetrics } from '../types/simulation.ts';
import type { Snapshot } from '../types/snapshot.ts';
import { EntityManager } from '../core/EntityManager.ts';
import { NodeManager } from '../core/NodeManager.ts';
import { ResourceManager } from '../core/ResourceManager.ts';
import { FlowRouter } from '../core/FlowRouter.ts';
import { EventEmitter } from './EventEmitter.ts';
import { TimelineManager } from './TimelineManager.ts';
import { parseTime } from '../utils/time.ts';

/**
 * Simulation engine executing discrete event simulation step-by-step
 * Uses async generator pattern for controllable execution
 */
export class SimulationEngine {
  /** Simulation configuration */
  private config: SimulationConfig;

  /** Current simulation state */
  private state: SimulationState = 'idle';

  /** Event emitter */
  private events: EventEmitter;

  /** Timeline manager */
  private timeline: TimelineManager;

  /** Entity manager */
  private entityManager: EntityManager;

  /** Node manager */
  private nodeManager: NodeManager;

  /** Resource manager */
  private resourceManager: ResourceManager;

  /** Flow router */
  private flowRouter: FlowRouter;

  /** Current interval (time step) */
  private currentInterval: number = 0;

  /** Pause flag */
  private paused: boolean = false;

  /** Stop flag */
  private stopped: boolean = false;

  /** Speed multiplier */
  private speed: number = 1.0;

  /** Interval length in seconds */
  private intervalLength: number;

  /** WIP (Work In Progress) history tracking */
  private wipHistory: Array<{ interval: number; wip: number; timestamp: number }> = [];
  
  /** WIP tracking interval counter (continuous, not reset after warmup) */
  private wipIntervalCounter: number = 0;

  /**
   * Create simulation engine
   * @param config - Simulation configuration
   * @param events - Event emitter
   * @param timeline - Timeline manager
   * @param entityManager - Entity manager
   * @param nodeManager - Node manager
   * @param resourceManager - Resource manager
   * @param flowRouter - Flow router
   */
  constructor(
    config: SimulationConfig,
    events: EventEmitter,
    timeline: TimelineManager,
    entityManager: EntityManager,
    nodeManager: NodeManager,
    resourceManager: ResourceManager,
    flowRouter: FlowRouter
  ) {
    this.config = config;
    this.events = events;
    this.timeline = timeline;
    this.entityManager = entityManager;
    this.nodeManager = nodeManager;
    this.resourceManager = resourceManager;
    this.flowRouter = flowRouter;
    this.speed = config.speed ?? 1.0;
    this.intervalLength = parseTime(config.interval);
  }

  /**
   * Execute simulation step-by-step
   * Yields snapshots at each interval
   */
  async *executeStepByStep(): AsyncGenerator<Snapshot, void, void> {
    this.state = 'running';
    this.currentInterval = 0;
    this.paused = false;
    this.stopped = false;
    this.wipHistory = [];  // Reset WIP history for new simulation run
    this.wipIntervalCounter = 0;  // Reset WIP interval counter

    await this.events.emit('start');

    // Initial snapshot (before warmup)
    const initialSnapshot = this.createSnapshot();
    this.timeline.append(initialSnapshot, false);
    yield initialSnapshot;

    // Warmup phase
    for (let i = 0; i < this.config.warmup; i++) {
      if (this.stopped) break;
      await this.waitIfPaused();

      this.processInterval();
      const snapshot = this.createSnapshot();
      this.timeline.append(snapshot, true); // Mark as warmup
      yield snapshot;

      await this.waitForNextTick();
    }

    // Reset statistics after warmup
    this.currentInterval = 0;

    // Main simulation
    for (let step = 0; step < this.config.steps; step++) {
      if (this.stopped) break;
      await this.waitIfPaused();

      this.processInterval();
      const snapshot = this.createSnapshot();
      this.timeline.append(snapshot, false);

      await this.events.emit('interval', snapshot);
      yield snapshot;

      this.currentInterval++;
      await this.waitForNextTick();
    }

    // Final snapshot
    this.state = 'completed';
    await this.events.emit('complete');
    yield this.createSnapshot();
  }

  /**
   * Process one simulation interval
   * This is the core DES logic
   */
  private processInterval(): void {
    const currentTime = this.currentInterval * this.intervalLength;

    // 1. Create entities (arrivals)
    const arrivedEntities = this.entityManager.createEntities(currentTime);
    
    // Route arrived entities to entry node
    const entryNode = this.nodeManager.getEntryNode();
    
    for (const entity of arrivedEntities) {
      this.events.emit('entity.created', {
        entity,
        timestamp: currentTime
      }).catch(() => {
        /* ignore */
      });
      
      if (entryNode) {
        entryNode.enqueueInput(entity, currentTime);
      }
    }

    // 2. Calculate resource capacities for this interval
    const resourceCapacities = new Map<string, number>();
    for (const resourceId of this.resourceManager.getAllResourceIds()) {
      const capacity = this.resourceManager.getAvailableCapacity(
        [resourceId],
        this.intervalLength,
        currentTime
      );
      resourceCapacities.set(resourceId, capacity);
    }

    // 3. Track WIP (Work In Progress) BEFORE processing
    // Must be measured BEFORE entities are extracted from processors
    const currentWIP = this.entityManager.getInProcessEntities().length;
    this.wipHistory.push({
      interval: this.wipIntervalCounter,
      wip: currentWIP,
      timestamp: currentTime
    });
    
    // Increment WIP interval counter (continuous tracking)
    this.wipIntervalCounter++;

    // 4. Process all nodes (this extracts completed entities from processors)
    const completedByNode = this.nodeManager.processAll(
      resourceCapacities,
      this.intervalLength,
      currentTime
    );

    // 5. Route completed entities to next nodes
    for (const [nodeId, completedEntityIds] of completedByNode) {
      for (const entityId of completedEntityIds) {
        const entity = this.entityManager.getEntity(entityId);
        if (!entity) continue;

        // Use FlowRouter to determine next node
        const nextNodeId = this.flowRouter.route(entity, nodeId);
        
        // Route to next node or complete
        this.nodeManager.routeEntity(entity, nodeId, nextNodeId, currentTime);
        
        // Emit completion event if entity exited
        if (nextNodeId === 'EXIT' || entity.isCompleted()) {
          this.events.emit('entity.completed', {
            entity,
            timestamp: currentTime
          }).catch(() => {
            /* ignore */
          });
        }
      }
    }

    // 6. Update resource utilization
    this.resourceManager.updateUtilization(this.currentInterval, this.intervalLength);
  }

  /**
   * Create snapshot of current state
   * @returns Snapshot
   */
  private createSnapshot(): Snapshot {
    const completedEntities = this.entityManager.getCompletedEntities();
    const totalCreated = this.entityManager.getTotalCreated();
    
    // Calculate metrics from completed entities
    let totalLeadTime = 0;
    let totalCycleTime = 0;
    let totalProcessingTime = 0;
    let totalWaitTime = 0;
    
    for (const entity of completedEntities) {
      if (entity.stats.completedAt && entity.stats.createdAt) {
        const leadTime = entity.stats.completedAt - entity.stats.createdAt;
        totalLeadTime += leadTime;
        
        // Cycle time = time from first entered node to completion
        if (entity.stats.firstEnteredAt) {
          const cycleTime = entity.stats.completedAt - entity.stats.firstEnteredAt;
          totalCycleTime += cycleTime;
        }
        
        // Processing time and wait time from entity stats
        totalProcessingTime += entity.stats.processingTime || 0;
        totalWaitTime += entity.stats.waitTime || 0;
      }
    }
    
    const completedCount = completedEntities.length;
    const avgLeadTime = completedCount > 0 ? totalLeadTime / completedCount : 0;
    const avgCycleTime = completedCount > 0 ? totalCycleTime / completedCount : 0;
    const avgProcessingTime = completedCount > 0 ? totalProcessingTime / completedCount : 0;
    const avgWaitTime = completedCount > 0 ? totalWaitTime / completedCount : 0;
    
    // Flow efficiency = processing time / cycle time
    const flowEfficiency = avgCycleTime > 0 ? avgProcessingTime / avgCycleTime : 0;
    
    // Throughput = completed / total time elapsed
    const totalTime = this.currentInterval * this.intervalLength;
    const throughput = totalTime > 0 ? completedCount / (totalTime / 3600) : 0; // per hour
    
    // Calculate WIP statistics from history (excluding warmup period)
    let avgWIP: number | undefined;
    let maxWIP: number | undefined;
    let minWIP: number | undefined;
    let wipByInterval: Array<{ interval: number; wip: number }> | undefined;
    
    if (this.wipHistory.length > 0) {
      // Exclude warmup intervals from statistics
      const warmupIntervals = this.config.warmup;
      const mainSimWIP = this.wipHistory.filter(h => h.interval >= warmupIntervals);
      
      if (mainSimWIP.length > 0) {
        const wipValues = mainSimWIP.map(h => h.wip);
        avgWIP = wipValues.reduce((sum, w) => sum + w, 0) / wipValues.length;
        maxWIP = Math.max(...wipValues);
        minWIP = Math.min(...wipValues);
        
        // Renumber intervals to start from 0 (for main simulation)
        wipByInterval = mainSimWIP.map(h => ({ 
          interval: h.interval - warmupIntervals, 
          wip: h.wip 
        }));
      }
    }
    
    const metrics: SimulationMetrics = {
      entitiesCreated: totalCreated,
      entitiesCompleted: completedCount,
      entitiesInProcess: this.entityManager.getInProcessEntities().length,
      currentWIP: this.wipHistory.length > 0 ? this.wipHistory[this.wipHistory.length - 1].wip : 0,
      avgLeadTime,
      avgCycleTime,
      avgProcessingTime,
      avgWaitTime,
      flowEfficiency,
      throughput,
      avgWIP,
      maxWIP,
      minWIP,
      wipByInterval,
    };

    return {
      timestamp: new Date().toISOString(),
      interval: this.currentInterval,
      time: this.currentInterval * this.intervalLength,
      state: this.state,
      speed: this.speed,
      entities: this.entityManager.snapshot(),
      nodes: this.nodeManager.snapshot(),
      resources: this.resourceManager.snapshot(),
      metrics,
    };
  }

  /**
   * Wait if simulation is paused
   */
  private async waitIfPaused(): Promise<void> {
    while (this.paused && !this.stopped) {
      await this.delay(100);
    }
  }

  /**
   * Wait for next tick based on speed
   */
  private async waitForNextTick(): Promise<void> {
    if (this.speed >= 100) {
      return; // Max speed, no delay
    }

    const baseDelay = 16; // ~60 FPS
    const delay = baseDelay / this.speed;
    await this.delay(delay);
  }

  /**
   * Delay helper
   * @param ms - Milliseconds to delay
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Pause simulation
   */
  pause(): void {
    if (this.state === 'running') {
      this.paused = true;
      this.state = 'paused';
      this.events.emit('pause').catch(() => {
        /* ignore */
      });
    }
  }

  /**
   * Resume simulation
   */
  resume(): void {
    if (this.state === 'paused') {
      this.paused = false;
      this.state = 'running';
      this.events.emit('resume').catch(() => {
        /* ignore */
      });
    }
  }

  /**
   * Stop simulation
   */
  stop(): void {
    this.stopped = true;
    this.paused = false;
    this.state = 'stopped';
    this.events.emit('stop').catch(() => {
      /* ignore */
    });
  }

  /**
   * Set simulation speed
   * @param speed - Speed multiplier (0.1 - 100)
   */
  setSpeed(speed: number): void {
    if (speed < 0.1 || speed > 100) {
      throw new Error('Speed must be between 0.1 and 100');
    }
    this.speed = speed;
  }

  /**
   * Get current state
   * @returns Current state
   */
  getState(): SimulationState {
    return this.state;
  }

  /**
   * Get current interval
   * @returns Current interval number
   */
  getCurrentInterval(): number {
    return this.currentInterval;
  }

  /**
   * Check if simulation is running
   * @returns true if running
   */
  isRunning(): boolean {
    return this.state === 'running';
  }

  /**
   * Check if simulation is paused
   * @returns true if paused
   */
  isPaused(): boolean {
    return this.state === 'paused';
  }

  /**
   * Check if simulation is completed
   * @returns true if completed
   */
  isCompleted(): boolean {
    return this.state === 'completed';
  }
}
