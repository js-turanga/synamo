import type { QueueConfig } from './queue.ts';
import type { ProcessorConfig } from './processor.ts';
export type NodeType = 'atomic' | 'composite' | 'entry' | 'exit' | 'queue';
export interface NodeConfig {
    id: string;
    name: string;
    type: NodeType;
    inputQueue?: QueueConfig;
    outputQueue?: QueueConfig;
    suspendedQueue?: QueueConfig;
    processor?: ProcessorConfig;
    childNodeIds?: string[];
}
export interface NodeMetrics {
    avgCycleTime: number;
    maxCycleTime: number;
    avgWaitTime: number;
    maxWaitTime: number;
    avgInputQueueLength: number;
    maxInputQueueLength: number;
    avgOutputQueueLength: number;
    maxOutputQueueLength: number;
    entitiesProcessed: number;
    flowEfficiency: number;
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
//# sourceMappingURL=node.d.ts.map