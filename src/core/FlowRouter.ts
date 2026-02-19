/**
 * Flow Router
 * Manages flows between nodes with conditional routing and validation
 */

import type { FlowConfig, FlowCondition, FlowOperator } from '../types/flow.ts';
import type { ValidationResult } from '../types/simulation.ts';
import type { Entity } from './Entity.ts';
import { validateId } from '../utils/validation.ts';
import { parseTime } from '../utils/time.ts';

interface Flow {
  id: string;
  from: string;
  to: string;
  transportTime: number;
  condition?: FlowCondition;
  isDefault: boolean;
}

/**
 * Routes entities between nodes with conditional logic
 */
export class FlowRouter {
  /** All flows */
  private flows: Flow[] = [];

  /** Flows indexed by source node for fast lookup */
  private flowMap: Map<string, Flow[]> = new Map();

  /** Track flow usage for statistics */
  private flowUsage: Map<string, number> = new Map();

  /**
   * Add a flow between nodes
   * @param config - Flow configuration
   */
  addFlow(config: FlowConfig): void {
    validateId(config.id);
    validateId(config.from);
    if (config.to !== 'EXIT') {
      validateId(config.to);
    }

    const flow: Flow = {
      id: config.id,
      from: config.from,
      to: config.to,
      transportTime: config.transportTime ? parseTime(config.transportTime) : 0,
      condition: config.condition,
      isDefault: config.isDefault ?? false,
    };

    this.flows.push(flow);

    // Index by source
    if (!this.flowMap.has(flow.from)) {
      this.flowMap.set(flow.from, []);
    }
    this.flowMap.get(flow.from)!.push(flow);

    // Initialize usage tracking
    this.flowUsage.set(flow.id, 0);
  }

  /**
   * Route an entity from a node
   * @param entity - Entity to route
   * @param fromNodeId - Source node ID
   * @returns Target node ID or 'EXIT'
   */
  route(entity: Entity, fromNodeId: string): string {
    const flows = this.flowMap.get(fromNodeId) ?? [];

    if (flows.length === 0) {
      return 'EXIT'; // No flows = exit
    }

    if (flows.length === 1) {
      // Single flow: check condition if exists
      const flow = flows[0]!;
      
      if (flow.condition) {
        // Has condition: evaluate it
        if (this.evaluateCondition(entity, flow.condition)) {
          this.applyFlow(entity, flow);
          return flow.to;
        }
        // Condition failed and no default
        throw new Error(
          `No matching flow and no default flow for entity ${entity.id} at node ${fromNodeId}`
        );
      }
      
      // No condition: use it directly
      this.applyFlow(entity, flow);
      return flow.to;
    }

    // Multi-flow: evaluate conditions
    for (const flow of flows) {
      if (flow.isDefault) {
        continue; // Skip default, evaluate last
      }

      if (this.evaluateCondition(entity, flow.condition)) {
        this.applyFlow(entity, flow);
        return flow.to;
      }
    }

    // No condition matched: use default
    const defaultFlow = flows.find((f) => f.isDefault);
    if (!defaultFlow) {
      throw new Error(
        `No matching flow and no default flow for entity ${entity.id} at node ${fromNodeId}`
      );
    }

    this.applyFlow(entity, defaultFlow);
    return defaultFlow.to;
  }

  /**
   * Apply flow effects to entity
   * @param entity - Entity
   * @param flow - Flow to apply
   */
  private applyFlow(entity: Entity, flow: Flow): void {
    // Add transport time to wait time
    entity.stats.waitTime += flow.transportTime;
    entity.stats.transportTime += flow.transportTime;

    // Track usage
    const usage = this.flowUsage.get(flow.id) ?? 0;
    this.flowUsage.set(flow.id, usage + 1);
  }

  /**
   * Evaluate flow condition
   * @param entity - Entity to check
   * @param condition - Condition to evaluate
   * @returns true if condition matches
   */
  private evaluateCondition(entity: Entity, condition?: FlowCondition): boolean {
    if (!condition) {
      return true; // No condition = always match
    }

    const { attribute, operator, value } = condition;
    
    // Check entity properties first (priority, complexity, type, id)
    // Then fall back to custom attributes
    let entityValue: unknown;
    if (attribute in entity) {
      entityValue = entity[attribute as keyof Entity];
    } else {
      entityValue = entity.attributes[attribute];
    }

    return this.compareValues(entityValue, operator, value);
  }

  /**
   * Compare values with operator
   * @param entityValue - Value from entity
   * @param operator - Comparison operator
   * @param conditionValue - Value to compare against
   * @returns Comparison result
   */
  private compareValues(
    entityValue: unknown,
    operator: FlowOperator,
    conditionValue: unknown
  ): boolean {
    switch (operator) {
      case '=':
        return entityValue === conditionValue;
      case '!=':
        return entityValue !== conditionValue;
      case '>':
        return typeof entityValue === 'number' &&
          typeof conditionValue === 'number' &&
          entityValue > conditionValue;
      case '<':
        return typeof entityValue === 'number' &&
          typeof conditionValue === 'number' &&
          entityValue < conditionValue;
      case '>=':
        return typeof entityValue === 'number' &&
          typeof conditionValue === 'number' &&
          entityValue >= conditionValue;
      case '<=':
        return typeof entityValue === 'number' &&
          typeof conditionValue === 'number' &&
          entityValue <= conditionValue;
      case 'in':
        return Array.isArray(conditionValue) && conditionValue.includes(entityValue);
      default:
        return false;
    }
  }

  /**
   * Validate flows for cycles (infinite loops)
   * @returns Validation result
   */
  validateNoCycles(): ValidationResult {
    const errors: string[] = [];
    const visited = new Set<string>();
    const recursionStack = new Set<string>();

    // Check all nodes
    const allNodes = this.getAllNodeIds();
    for (const nodeId of allNodes) {
      if (this.detectCycle(nodeId, visited, recursionStack)) {
        errors.push(`Circular flow detected involving node: ${nodeId}`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Detect cycle using DFS
   * @param nodeId - Current node
   * @param visited - Visited nodes
   * @param recStack - Recursion stack
   * @returns true if cycle detected
   */
  private detectCycle(
    nodeId: string,
    visited: Set<string>,
    recStack: Set<string>
  ): boolean {
    // If in recursion stack, we found a cycle
    if (recStack.has(nodeId)) {
      return true;
    }

    // If already visited (and not in recursion stack), no cycle from here
    if (visited.has(nodeId)) {
      return false;
    }

    // Mark as visited and add to recursion stack
    visited.add(nodeId);
    recStack.add(nodeId);

    // Check all outgoing flows
    const flows = this.flowMap.get(nodeId) ?? [];
    for (const flow of flows) {
      if (flow.to === 'EXIT') {
        continue; // Exit is not part of cycle
      }

      if (this.detectCycle(flow.to, visited, recStack)) {
        return true;
      }
    }

    // Remove from recursion stack
    recStack.delete(nodeId);
    return false;
  }

  /**
   * Validate that all nodes have predecessors
   * @param entryNodeId - Entry node ID (can have no predecessor)
   * @returns Validation result
   */
  validateAllNodesHavePredecessors(entryNodeId: string): ValidationResult {
    const errors: string[] = [];
    const nodesWithPredecessors = new Set<string>();

    // Collect all nodes that have predecessors
    for (const flow of this.flows) {
      if (flow.to !== 'EXIT') {
        nodesWithPredecessors.add(flow.to);
      }
    }

    // Check all nodes
    const allNodes = this.getAllNodeIds();
    for (const nodeId of allNodes) {
      if (nodeId === entryNodeId) {
        continue; // Entry node doesn't need predecessor
      }

      if (!nodesWithPredecessors.has(nodeId)) {
        errors.push(`Node ${nodeId} has no predecessor (unreachable)`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate that all nodes have successors
   * @param exitNodeId - Exit node ID (can have no successor)
   * @returns Validation result
   */
  validateAllNodesHaveSuccessors(exitNodeId: string): ValidationResult {
    const errors: string[] = [];

    const allNodes = this.getAllNodeIds();
    for (const nodeId of allNodes) {
      if (nodeId === exitNodeId) {
        continue; // Exit node doesn't need successor
      }

      const flows = this.flowMap.get(nodeId) ?? [];
      if (flows.length === 0) {
        errors.push(`Node ${nodeId} has no successor (dead end)`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Get all unique node IDs involved in flows
   * @returns Set of node IDs
   */
  private getAllNodeIds(): Set<string> {
    const nodes = new Set<string>();

    for (const flow of this.flows) {
      nodes.add(flow.from);
      if (flow.to !== 'EXIT') {
        nodes.add(flow.to);
      }
    }

    return nodes;
  }

  /**
   * Get flow usage statistics
   * @param flowId - Flow ID
   * @returns Number of times flow was used
   */
  getFlowUsage(flowId: string): number {
    return this.flowUsage.get(flowId) ?? 0;
  }

  /**
   * Get all flows from a node
   * @param nodeId - Node ID
   * @returns Array of flows
   */
  getFlowsFrom(nodeId: string): Flow[] {
    return [...(this.flowMap.get(nodeId) ?? [])];
  }

  /**
   * Get all flows
   * @returns Array of all flows
   */
  getAllFlows(): Flow[] {
    return [...this.flows];
  }

  /**
   * Reset usage statistics
   */
  resetUsage(): void {
    for (const flowId of this.flowUsage.keys()) {
      this.flowUsage.set(flowId, 0);
    }
  }

  /**
   * Clear all flows
   */
  clear(): void {
    this.flows = [];
    this.flowMap.clear();
    this.flowUsage.clear();
  }
}
