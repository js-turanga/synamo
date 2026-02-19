/**
 * Node Class
 * Represents a processing stage in the simulation
 */

import type { NodeConfig, NodeType, NodeMetrics } from '../types/node.ts';
import { Entity } from './Entity.ts';
import { Queue } from './Queue.ts';
import { Processor } from './Processor.ts';
import { validateId, validateNonEmpty } from '../utils/validation.ts';

/**
 * Node represents a processing stage
 * Can be atomic (single processor) or composite (contains child nodes)
 */
export class Node {
  /** Unique node identifier */
  readonly id: string;

  /** Node name */
  readonly name: string;

  /** Node type */
  readonly type: NodeType;

  /** Input queue */
  private inputQueue: Queue;

  /** Output queue */
  private outputQueue: Queue;

  /** Suspended queue (for preemption) */
  private suspendedQueue: Queue;

  /** Processor (not for composite nodes) */
  private processor?: Processor;

  /** Child node IDs (only for composite nodes) */
  private childNodeIds: string[];

  /** Metrics tracking */
  private metrics: NodeMetrics;

  /**
   * Create a new node
   * @param config - Node configuration
   */
  constructor(config: NodeConfig) {
    validateId(config.id);
    validateNonEmpty(config.name, 'Node name');

    this.id = config.id;
    this.name = config.name;
    this.type = config.type;

    // Create queues
    this.inputQueue = new Queue(config.inputQueue ?? {});
    this.outputQueue = new Queue(config.outputQueue ?? {});
    this.suspendedQueue = new Queue(config.suspendedQueue ?? {});

    // Create processor (only for atomic nodes)
    // entry, exit, composite, and queue nodes do NOT have processors
    if (config.type === 'atomic' && config.processor) {
      this.processor = new Processor(config.processor);
    }

    // Child nodes (only for composite)
    this.childNodeIds = config.childNodeIds ?? [];

    // Initialize metrics
    this.metrics = {
      avgCycleTime: 0,
      maxCycleTime: 0,
      avgWaitTime: 0,
      maxWaitTime: 0,
      avgInputQueueLength: 0,
      maxInputQueueLength: 0,
      avgOutputQueueLength: 0,
      maxOutputQueueLength: 0,
      entitiesProcessed: 0,
      flowEfficiency: 0,
      throughput: 0,
    };
  }

  /**
   * Add entity to input queue
   * @param entity - Entity to add
   * @param currentTime - Current simulation time
   * @returns true if added successfully
   */
  enqueueInput(entity: Entity, currentTime: number): boolean {
    // Track that entity entered this node
    entity.enterNode(this.id);
    return this.inputQueue.enqueue(entity, currentTime);
  }

  /**
   * Add entity to output queue
   * @param entity - Entity to add
   * @param currentTime - Current simulation time
   * @returns true if added successfully
   */
  enqueueOutput(entity: Entity, currentTime: number): boolean {
    return this.outputQueue.enqueue(entity, currentTime);
  }

  /**
   * Dequeue entity from input queue
   * @param currentTime - Current simulation time
   * @returns Entity or null
   */
  dequeueInput(currentTime: number): Entity | null {
    return this.inputQueue.dequeue(currentTime);
  }

  /**
   * Dequeue entity from output queue
   * @param currentTime - Current simulation time
   * @returns Entity or null
   */
  dequeueOutput(currentTime: number): Entity | null {
    return this.outputQueue.dequeue(currentTime);
  }

  /**
   * Get processor
   * @returns Processor or undefined
   */
  getProcessor(): Processor | undefined {
    return this.processor;
  }

  /**
   * Get input queue length
   * @returns Queue length
   */
  getInputQueueLength(): number {
    return this.inputQueue.length();
  }

  /**
   * Get output queue length
   * @returns Queue length
   */
  getOutputQueueLength(): number {
    return this.outputQueue.length();
  }

  /**
   * Get suspended queue length
   * @returns Queue length
   */
  getSuspendedQueueLength(): number {
    return this.suspendedQueue.length();
  }

  /**
   * Check if node can accept more entities
   * @returns true if has capacity
   */
  hasCapacity(): boolean {
    // Check input queue capacity
    if (this.inputQueue.isFull()) {
      return false;
    }

    // Check processor capacity (if has processor)
    if (this.processor && !this.processor.hasCapacity()) {
      return false;
    }

    return true;
  }

  /**
   * Process entities for one interval
   * @param availableCapacity - Available resource capacity
   * @param interval - Interval length
   * @param currentTime - Current simulation time
   * @returns Completed entity IDs
   */
  process(availableCapacity: number, interval: number, currentTime: number): string[] {
    
    // Entry, Exit, Composite, and Queue nodes: pass entities through immediately
    // These node types do NOT process - they just move entities along
    if (!this.processor || 
        this.type === 'entry' || 
        this.type === 'exit' || 
        this.type === 'composite' ||
        this.type === 'queue') {
      const completed: string[] = [];
      while (!this.inputQueue.isEmpty()) {
        const entity = this.inputQueue.dequeue(currentTime);
        if (entity) {
          // For exit nodes, mark as completed
          if (this.type === 'exit') {
            entity.complete(currentTime);
          }
          this.outputQueue.enqueue(entity, currentTime);
          completed.push(entity.id);
        }
      }
      return completed;
    }

    // Atomic nodes with processor: normal processing
    
    // Move entities from input to processor if capacity available
    while (this.processor.hasCapacity() && !this.inputQueue.isEmpty()) {
      const entity = this.inputQueue.dequeue(currentTime);
      if (entity) {
        this.processor.startProcessing(entity, currentTime);
      }
    }

    // Advance processing
    this.processor.advanceProgress(availableCapacity, interval);

    // Extract completed entities and move to output queue
    const completedEntities = this.processor.extractCompleted(currentTime);
    for (const entity of completedEntities) {
      this.outputQueue.enqueue(entity, currentTime);
    }
    
    // Return IDs for routing
    return completedEntities.map(e => e.id);
  }

  /**
   * Update metrics
   */
  updateMetrics(): void {
    // Track max queue lengths
    const inputLen = this.inputQueue.length();
    const outputLen = this.outputQueue.length();

    this.metrics.maxInputQueueLength = Math.max(this.metrics.maxInputQueueLength, inputLen);
    this.metrics.maxOutputQueueLength = Math.max(this.metrics.maxOutputQueueLength, outputLen);

    // Update averages (simplified - should use proper running average)
    this.metrics.avgInputQueueLength = inputLen;
    this.metrics.avgOutputQueueLength = outputLen;
  }

  /**
   * Get metrics
   * @returns Node metrics
   */
  getMetrics(): NodeMetrics {
    return { ...this.metrics };
  }

  /**
   * Get processor utilization
   * @returns Utilization (0-1)
   */
  getProcessorUtilization(): number {
    return this.processor?.getUtilization() ?? 0;
  }

  /**
   * Get entities in process
   * @returns Count
   */
  getEntitiesInProcess(): number {
    return this.processor?.getInProcessCount() ?? 0;
  }

  /**
   * Check if node is entry
   * @returns true if entry node
   */
  isEntry(): boolean {
    return this.type === 'entry';
  }

  /**
   * Check if node is exit
   * @returns true if exit node
   */
  isExit(): boolean {
    return this.type === 'exit';
  }

  /**
   * Create snapshot
   */
  snapshot() {
    return {
      id: this.id,
      name: this.name,
      type: this.type,
      inputQueueLength: this.inputQueue.length(),
      outputQueueLength: this.outputQueue.length(),
      suspendedQueueLength: this.suspendedQueue.length(),
      processorUtilization: this.getProcessorUtilization(),
      entitiesInProcess: this.getEntitiesInProcess(),
      metrics: this.getMetrics(),
    };
  }

  /**
   * Clear all queues and processor
   */
  clear(): void {
    this.inputQueue.clear();
    this.outputQueue.clear();
    this.suspendedQueue.clear();
    this.processor?.clear();
  }
}
