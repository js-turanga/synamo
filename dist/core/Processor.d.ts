import type { ProcessorConfig, EntityProgress, ProcessorSnapshot } from '../types/processor.ts';
import type { Entity } from './Entity.ts';
export declare class Processor {
    private readonly resourceIds;
    private readonly wipLimit;
    private readonly batchConfig?;
    private inProcess;
    private entities;
    private batchWaitingStart?;
    constructor(config: ProcessorConfig);
    hasCapacity(): boolean;
    getAvailableSlots(): number;
    canStartBatch(queueSize: number, currentTime: number): boolean;
    startProcessing(entity: Entity, currentTime: number): void;
    advanceProgress(availableCapacity: number, interval: number): void;
    extractCompleted(_currentTime: number): Entity[];
    suspend(entityId: string): EntityProgress | null;
    suspendAll(): string[];
    resume(entity: Entity, currentTime: number): void;
    isProcessing(entityId: string): boolean;
    getProgress(entityId: string): EntityProgress | null;
    getInProcessEntityIds(): string[];
    getInProcessCount(): number;
    hasEntitiesInProcess(): boolean;
    getResourceIds(): string[];
    getUtilization(): number;
    snapshot(): ProcessorSnapshot;
    clear(): void;
    getTotalRemainingComplexity(): number;
    getTotalProcessedComplexity(): number;
}
//# sourceMappingURL=Processor.d.ts.map