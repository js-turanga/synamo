/**
 * Simulation
 * Main API facade for discrete event simulation (God Object pattern)
 */

import type { SimulationConfig, SimulationState } from './types/simulation.ts';
import type { EntityTypeConfig } from './types/entity.ts';
import type { NodeConfig } from './types/node.ts';
import type { ResourceConfig } from './types/resource.ts';
import type { FlowConfig } from './types/flow.ts';
import type { Snapshot } from './types/snapshot.ts';
import { EntityManager } from './core/EntityManager.ts';
import { NodeManager } from './core/NodeManager.ts';
import { ResourceManager } from './core/ResourceManager.ts';
import { FlowRouter } from './core/FlowRouter.ts';
import { DistributionSampler } from './core/DistributionSampler.ts';
import { EventEmitter, type SimulationEvent, type EventListener } from './engine/EventEmitter.ts';
import { TimelineManager } from './engine/TimelineManager.ts';
import { SimulationEngine } from './engine/SimulationEngine.ts';
import { parseTime } from './utils/time.ts';

/**
 * Main simulation class - God Object facade
 * Provides unified API for all simulation operations
 */
export class Simulation {
  /** Simulation configuration */
  private config: SimulationConfig;

  /** Entity manager */
  private entityManager: EntityManager;

  /** Node manager */
  private nodeManager: NodeManager;

  /** Resource manager */
  private resourceManager: ResourceManager;

  /** Flow router */
  private flowRouter: FlowRouter;

  /** Distribution sampler */
  private sampler: DistributionSampler;

  /** Event emitter */
  private events: EventEmitter;

  /** Timeline manager */
  private timeline: TimelineManager;

  /** Simulation engine */
  private engine?: SimulationEngine;

  /** Execution generator */
  private executionGenerator?: AsyncGenerator<Snapshot, void, void>;

  /**
   * Create a new simulation
   * @param config - Simulation configuration
   */
  constructor(config: SimulationConfig) {
    // Normalize config: convert time strings to intervals
    this.config = this.normalizeConfig(config);

    // Initialize components
    this.entityManager = new EntityManager();
    this.nodeManager = new NodeManager();
    this.resourceManager = new ResourceManager();
    this.flowRouter = new FlowRouter();
    this.sampler = new DistributionSampler(config.seed);
    this.entityManager.setDistributionSampler(this.sampler);

    this.events = new EventEmitter();
    this.timeline = new TimelineManager({
      maxSnapshots: 10000,
      compressionEnabled: true,
      snapshotInterval: 1,
    });
  }

  /**
   * Normalize configuration: convert time strings to interval numbers
   * @param config - Raw configuration
   * @returns Normalized configuration with numeric intervals
   */
  private normalizeConfig(config: SimulationConfig): SimulationConfig {
    // Get interval length in seconds
    const intervalLength = typeof config.interval === 'string' 
      ? parseTime(config.interval) 
      : config.interval;

    // Convert steps to number of intervals
    let steps: number;
    if (typeof config.steps === 'string') {
      const stepsDuration = parseTime(config.steps);
      steps = Math.ceil(stepsDuration / intervalLength);
    } else {
      steps = config.steps;
    }

    // Convert warmup to number of intervals
    let warmup: number;
    if (typeof config.warmup === 'string') {
      const warmupDuration = parseTime(config.warmup);
      warmup = Math.ceil(warmupDuration / intervalLength);
    } else {
      warmup = config.warmup;
    }

    return {
      ...config,
      interval: intervalLength,
      steps,
      warmup,
    };
  }

  // ============================================
  // MODELING API
  // ============================================

  /**
   * Add entity type to simulation
   * @param config - Entity type configuration
   */
  addEntity(config: EntityTypeConfig): void {
    this.entityManager.addEntityType(config);
  }

  /**
   * Add multiple entity types
   * @param configs - Array of entity type configurations
   */
  addEntities(configs: EntityTypeConfig[]): void {
    for (const config of configs) {
      this.addEntity(config);
    }
  }

  /**
   * Add node to simulation
   * @param config - Node configuration
   */
  addNode(config: NodeConfig): void {
    this.nodeManager.addNode(config);
  }

  /**
   * Add multiple nodes
   * @param configs - Array of node configurations
   */
  addNodes(configs: NodeConfig[]): void {
    for (const config of configs) {
      this.addNode(config);
    }
  }

  /**
   * Add resource to simulation
   * @param config - Resource configuration
   */
  addResource(config: ResourceConfig): void {
    this.resourceManager.addResource(config);
  }

  /**
   * Add multiple resources
   * @param configs - Array of resource configurations
   */
  addResources(configs: ResourceConfig[]): void {
    for (const config of configs) {
      this.addResource(config);
    }
  }

  /**
   * Add flow between nodes
   * @param config - Flow configuration
   */
  addFlow(config: FlowConfig): void {
    this.flowRouter.addFlow(config);
  }

  /**
   * Add multiple flows
   * @param configs - Array of flow configurations
   */
  addFlows(configs: FlowConfig[]): void {
    for (const config of configs) {
      this.addFlow(config);
    }
  }

  /**
   * Validate simulation model
   * @returns Validation result
   */
  validate() {
    const cycleCheck = this.flowRouter.validateNoCycles();
    
    return {
      valid: cycleCheck.valid,
      errors: cycleCheck.errors,
    };
  }

  // ============================================
  // EXECUTION API
  // ============================================

  /**
   * Start simulation
   * Begins step-by-step execution
   */
  async start(): Promise<void> {
    if (this.engine) {
      throw new Error('Simulation already started');
    }

    // Create engine
    this.engine = new SimulationEngine(
      this.config,
      this.events,
      this.timeline,
      this.entityManager,
      this.nodeManager,
      this.resourceManager,
      this.flowRouter
    );

    // Start execution
    this.executionGenerator = this.engine.executeStepByStep();

    // Execute first step to initialize
    await this.executionGenerator.next();
  }

  /**
   * Pause simulation
   */
  pause(): void {
    if (!this.engine) {
      throw new Error('Simulation not started');
    }
    this.engine.pause();
  }

  /**
   * Resume simulation
   */
  resume(): void {
    if (!this.engine) {
      throw new Error('Simulation not started');
    }
    this.engine.resume();
  }

  /**
   * Stop simulation
   */
  stop(): void {
    if (!this.engine) {
      throw new Error('Simulation not started');
    }
    this.engine.stop();
  }

  /**
   * Set playback speed
   * @param speed - Speed multiplier (0.1 - 100)
   */
  setSpeed(speed: number): void {
    if (!this.engine) {
      throw new Error('Simulation not started');
    }
    this.engine.setSpeed(speed);
  }

  /**
   * Step forward one interval
   * Auto-initializes if not started
   * @returns Snapshot at new position or null if simulation complete
   */
  async step(): Promise<Snapshot | null> {
    // Auto-initialize if not started
    if (!this.executionGenerator) {
      await this.start();
    }

    // Execute one step
    const result = await this.executionGenerator.next();
    return result.done ? null : result.value;
  }

  /**
   * Run until completion
   * @returns Final snapshot
   */
  async run(): Promise<Snapshot | null> {
    if (!this.executionGenerator) {
      await this.start();
    }

    let lastSnapshot: Snapshot | null = null;

    // Execute all steps
    while (this.executionGenerator) {
      const result = await this.executionGenerator.next();
      if (result.done) {
        break;
      }
      lastSnapshot = result.value;
    }

    return lastSnapshot;
  }

  // ============================================
  // TIME TRAVERSE API
  // ============================================

  /**
   * Seek to specific interval
   * @param interval - Target interval
   * @returns Snapshot at that interval or null
   */
  seek(interval: number): Snapshot | null {
    return this.timeline.seek(interval);
  }

  /**
   * Rewind by N intervals
   * @param steps - Number of intervals to rewind (default: 1)
   * @returns Snapshot at new position or null
   */
  rewind(steps: number = 1): Snapshot | null {
    return this.timeline.rewind(steps);
  }

  /**
   * Fast-forward by N intervals
   * @param steps - Number of intervals to fast-forward (default: 1)
   * @returns Snapshot at new position or null
   */
  fastForward(steps: number = 1): Snapshot | null {
    return this.timeline.fastForward(steps);
  }

  /**
   * Get current snapshot
   * @returns Current snapshot or null
   */
  getCurrentSnapshot(): Snapshot | null {
    return this.timeline.getCurrentSnapshot();
  }

  // ============================================
  // OBSERVATION API
  // ============================================

  /**
   * Register event listener
   * @param event - Event name
   * @param listener - Listener function
   */
  on(event: SimulationEvent, listener: EventListener): void {
    this.events.on(event, listener);
  }

  /**
   * Remove event listener
   * @param event - Event name
   * @param listener - Listener function
   */
  off(event: SimulationEvent, listener: EventListener): void {
    this.events.off(event, listener);
  }

  /**
   * Observe simulation with callback (convenience method)
   * @param callback - Callback to receive snapshots
   */
  observe(callback: (snapshot: Snapshot) => void): void {
    this.on('interval', (data) => {
      if (data && typeof data === 'object' && 'interval' in data) {
        callback(data as Snapshot);
      }
    });
  }

  /**
   * Execute callback at simulation intervals
   * @param callback - Callback to execute
   */
  onInterval(callback: (data: any) => void): void {
    this.on('interval', callback);
  }

  // ============================================
  // QUERY API
  // ============================================

  /**
   * Get current simulation state
   * @returns Current state
   */
  getState(): SimulationState {
    return this.engine?.getState() ?? 'idle';
  }

  /**
   * Get current interval
   * @returns Current interval number
   */
  getCurrentInterval(): number {
    return this.engine?.getCurrentInterval() ?? 0;
  }

  /**
   * Get timeline statistics
   */
  getTimelineStats() {
    return this.timeline.getStatistics();
  }

  /**
   * Get entity statistics
   */
  getEntityStats() {
    return this.entityManager.getStatistics();
  }

  /**
   * Get all completed entities
   * @returns Array of completed entities
   */
  getCompletedEntities(): any[] {
    return this.entityManager.getCompletedEntities();
  }

  /**
   * Get all entities
   * @returns Array of all entities
   */
  getAllEntities(): any[] {
    return this.entityManager.getAllEntities();
  }

  /**
   * Execute an analytics query against this simulation
   * @param query - AnalyticsQuery instance
   * @returns Promise resolving to query results
   */
  async query(query: any): Promise<any> {
    return query.execute(this);
  }

  // ============================================
  // IMPORT/EXPORT API
  // ============================================

  /**
   * Export timeline
   */
  exportTimeline() {
    return this.timeline.export();
  }

  /**
   * Reset simulation
   */
  reset(): void {
    this.engine = undefined;
    this.executionGenerator = undefined;
    this.entityManager.reset();
    this.nodeManager.reset();
    this.resourceManager.reset();
    this.flowRouter.clear();
    this.timeline.clear();
    this.events.removeAllListeners();
  }
}
