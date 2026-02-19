/**
 * Node Manager
 * Manages all nodes in the simulation
 */

import type { NodeConfig, NodeSnapshot } from '../types/node.ts';
import type { Entity } from './Entity.ts';
import { Node } from './Node.ts';
import { validateId } from '../utils/validation.ts';

/**
 * Manages all nodes in the simulation
 */
export class NodeManager {
  /** All nodes by ID */
  private nodes: Map<string, Node> = new Map();

  /** Entry node ID */
  private entryNodeId?: string;

  /** Exit node ID */
  private exitNodeId?: string;

  /**
   * Add a node
   * @param config - Node configuration
   */
  addNode(config: NodeConfig): void {
    validateId(config.id);

    const node = new Node(config);
    this.nodes.set(node.id, node);

    // Track entry/exit nodes
    if (node.isEntry()) {
      this.entryNodeId = node.id;
    }
    if (node.isExit()) {
      this.exitNodeId = node.id;
    }
  }

  /**
   * Get node by ID
   * @param id - Node ID
   * @returns Node or undefined
   */
  getNode(id: string): Node | undefined {
    return this.nodes.get(id);
  }

  /**
   * Get entry node
   * @returns Entry node or undefined
   */
  getEntryNode(): Node | undefined {
    return this.entryNodeId ? this.nodes.get(this.entryNodeId) : undefined;
  }

  /**
   * Get exit node
   * @returns Exit node or undefined
   */
  getExitNode(): Node | undefined {
    return this.exitNodeId ? this.nodes.get(this.exitNodeId) : undefined;
  }

  /**
   * Process all nodes for one interval
   * @param resourceCapacities - Available capacity per resource
   * @param interval - Interval length
   * @param currentTime - Current simulation time
   * @returns Map of completed entities per node
   */
  processAll(
    resourceCapacities: Map<string, number>,
    interval: number,
    currentTime: number
  ): Map<string, string[]> {
    const completedByNode = new Map<string, string[]>();

    for (const [nodeId, node] of this.nodes) {
      // Calculate available capacity for this node
      const processor = node.getProcessor();
      
      let totalCapacity = 0;
      if (processor) {
        // Atomic nodes: calculate resource capacity
        const resourceIds = processor.getResourceIds();
        for (const resourceId of resourceIds) {
          totalCapacity += resourceCapacities.get(resourceId) ?? 0;
        }
      }
      // Entry/Exit/Composite nodes: no capacity needed (will be 0)

      // Process node (ALL nodes, not just those with processors)
      const completed = node.process(totalCapacity, interval, currentTime);
      if (completed.length > 0) {
        completedByNode.set(nodeId, completed);
      }

      // Update metrics
      node.updateMetrics();
    }

    return completedByNode;
  }

  /**
   * Route entity from one node to another
   * @param entity - Entity to route
   * @param fromNodeId - Source node ID
   * @param toNodeId - Target node ID
   * @param currentTime - Current simulation time
   * @returns true if routed successfully
   */
  routeEntity(
    entity: Entity,
    fromNodeId: string,
    toNodeId: string,
    currentTime: number
  ): boolean {
    // Get source node
    const fromNode = this.nodes.get(fromNodeId);
    if (!fromNode) {
      return false;
    }

    // Try to remove entity from source node's output queue
    // Note: This assumes entity is in output queue from process()
    const dequeuedEntity = fromNode.dequeueOutput(currentTime);
    
    // If we couldn't dequeue or got wrong entity, something is wrong
    // But continue anyway to not break the simulation
    if (!dequeuedEntity) {
      console.warn(`Warning: Could not dequeue entity ${entity.id} from node ${fromNodeId}`);
    } else if (dequeuedEntity.id !== entity.id) {
      console.warn(`Warning: Dequeued wrong entity from node ${fromNodeId}: expected ${entity.id}, got ${dequeuedEntity.id}`);
      // Put it back
      fromNode.enqueueOutput(dequeuedEntity, currentTime);
    }

    // Get target node to check type
    const toNode = this.nodes.get(toNodeId);
    
    // If target node is exit type, complete entity
    if (toNode && toNode.type === 'exit') {
      entity.complete(currentTime);
      return true;
    }

    // If target is special 'EXIT' marker (legacy), complete entity  
    if (toNodeId === 'EXIT') {
      entity.complete(currentTime);
      return true;
    }

    if (!toNode) {
      return false;
    }

    // Enqueue to target node
    return toNode.enqueueInput(entity, currentTime);
  }

  /**
   * Get all node IDs
   * @returns Array of node IDs
   */
  getAllNodeIds(): string[] {
    return Array.from(this.nodes.keys());
  }

  /**
   * Create snapshots of all nodes
   * @returns Array of node snapshots
   */
  snapshot(): NodeSnapshot[] {
    return Array.from(this.nodes.values()).map((node) => node.snapshot());
  }

  /**
   * Clear all nodes
   */
  clear(): void {
    for (const node of this.nodes.values()) {
      node.clear();
    }
  }

  /**
   * Reset all nodes
   */
  reset(): void {
    this.nodes.clear();
    this.entryNodeId = undefined;
    this.exitNodeId = undefined;
  }

  /**
   * Get statistics summary
   */
  getStatistics() {
    return {
      totalNodes: this.nodes.size,
      entryNode: this.entryNodeId,
      exitNode: this.exitNodeId,
      nodes: Array.from(this.nodes.values()).map((node) => ({
        id: node.id,
        type: node.type,
        inputQueueLength: node.getInputQueueLength(),
        outputQueueLength: node.getOutputQueueLength(),
        entitiesInProcess: node.getEntitiesInProcess(),
        utilization: node.getProcessorUtilization(),
      })),
    };
  }
}
