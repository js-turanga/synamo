import type { TimeDistribution } from './entity.ts';
export interface BatchProcessingConfig {
    minBatchSize: number;
    maxWaitTime: number;
}
export interface PreemptionConfig {
    enabled: boolean;
    priorityThreshold: number;
}
export interface ReworkConfig {
    enabled: boolean;
    distribution: TimeDistribution;
    targetNodeId: string;
}
export interface ProcessorConfig {
    resourceIds: string[];
    wipLimit?: number;
    batchProcessing?: BatchProcessingConfig;
    preemption?: PreemptionConfig;
    rework?: ReworkConfig;
}
export interface EntityProgress {
    entityId: string;
    remainingComplexity: number;
    processedComplexity: number;
    startTime: number;
}
export interface ProcessorSnapshot {
    entitiesInProcess: number;
    wipLimit: number;
    utilization: number;
    entityProgress: EntityProgress[];
}
//# sourceMappingURL=processor.d.ts.map