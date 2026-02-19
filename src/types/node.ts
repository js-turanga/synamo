/**
 * Node Types
 * Nodes represent processing stages in the simulation
 */

import type { QueueConfig } from './queue.ts';
import type { ProcessorConfig } from './processor.ts';

export type NodeType = 'atomic' | 'composite' | 'entry' | 'exit' | 'queue';

export interface NodeConfig {
  /** Unique node identifier */
  id: string;
  /** Node name */
  name: string;
  /** Node type */
  type: NodeType;
  /** Input queue configuration */
  inputQueue?: QueueConfig;
  /** Output queue configuration */
  outputQueue?: QueueConfig;
  /** Suspended queue configuration (for preemption) */
  suspendedQueue?: QueueConfig;
  /** Processor configuration (not for composite nodes) */
  processor?: ProcessorConfig;
  /** Child node IDs (only for composite nodes) */
  childNodeIds?: string[];
}

export interface NodeMetrics {
  /** Average cycle time through this node */
  avgCycleTime: number;
  /** Maximum cycle time observed */
  maxCycleTime: number;
  /** Average wait time in queues */
  avgWaitTime: number;
  /** Maximum wait time observed */
  maxWaitTime: number;
  /** Average input queue length */
  avgInputQueueLength: number;
  /** Maximum input queue length */
  maxInputQueueLength: number;
  /** Average output queue length */
  avgOutputQueueLength: number;
  /** Maximum output queue length */
  maxOutputQueueLength: number;
  /** Number of entities processed */
  entitiesProcessed: number;
  /** Flow efficiency (processing time / cycle time) */
  flowEfficiency: number;
  /** Throughput (entities per interval) */
  throughput: number;
}

export interface NodeSnapshot {
  id: string;
  name: string;
  type: NodeType;
  inputQueueLength: number;
  outputQueueLength: number;
  suspendedQueueLength: number;
  processorUtilization: number;
  entitiesInProcess: number;
  metrics: NodeMetrics;
}
