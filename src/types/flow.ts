/**
 * Flow Types
 * Flows define connections between nodes and routing logic
 */

export type FlowOperator = '=' | '!=' | '>' | '<' | '>=' | '<=' | 'in';

export interface FlowCondition {
  /** Entity attribute to check */
  attribute: string;
  /** Comparison operator */
  operator: FlowOperator;
  /** Value to compare against */
  value: unknown;
}

export interface FlowConfig {
  /** Flow identifier */
  id: string;
  /** Source node ID */
  from: string;
  /** Target node ID (or 'EXIT') */
  to: string;
  /** Transport time (seconds or string like '5m') */
  transportTime?: number | string;
  /** Routing condition (for multi-flow) */
  condition?: FlowCondition;
  /** Mark as default flow (fallback) */
  isDefault?: boolean;
}

export interface FlowSnapshot {
  id: string;
  from: string;
  to: string;
  transportTime: number;
  entitiesTransported: number;
}
