import type { NodeConfig, NodeType, NodeMetrics } from '../types/node.ts';
import { Entity } from './Entity.ts';
import { Processor } from './Processor.ts';
export declare class Node {
    readonly id: string;
    readonly name: string;
    readonly type: NodeType;
    private inputQueue;
    private outputQueue;
    private suspendedQueue;
    private processor?;
    private childNodeIds;
    private metrics;
    constructor(config: NodeConfig);
    enqueueInput(entity: Entity, currentTime: number): boolean;
    enqueueOutput(entity: Entity, currentTime: number): boolean;
    dequeueInput(currentTime: number): Entity | null;
    dequeueOutput(currentTime: number): Entity | null;
    getProcessor(): Processor | undefined;
    getInputQueueLength(): number;
    getOutputQueueLength(): number;
    getSuspendedQueueLength(): number;
    hasCapacity(): boolean;
    process(availableCapacity: number, interval: number, currentTime: number): string[];
    updateMetrics(): void;
    getMetrics(): NodeMetrics;
    getProcessorUtilization(): number;
    getEntitiesInProcess(): number;
    isEntry(): boolean;
    isExit(): boolean;
    snapshot(): {
        id: string;
        name: string;
        type: NodeType;
        inputQueueLength: number;
        outputQueueLength: number;
        suspendedQueueLength: number;
        processorUtilization: number;
        entitiesInProcess: number;
        metrics: NodeMetrics;
    };
    clear(): void;
}
//# sourceMappingURL=Node.d.ts.map