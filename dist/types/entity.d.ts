export interface EntityConfig {
    type: string;
    id?: string;
    priority?: number;
    complexity?: number;
    attributes?: Record<string, unknown>;
}
export interface EntityTypeConfig {
    type: string;
    count: number;
    arrivalDistribution: TimeDistribution;
    priority?: number;
    complexity?: number;
    attributes?: Record<string, unknown>;
}
export interface EntityStats {
    createdAt: number;
    firstEnteredAt?: number;
    completedAt?: number;
    queueEntryTime?: number;
    leadTime: number;
    cycleTime: number;
    processingTime: number;
    waitTime: number;
    transportTime: number;
    reworkTime: number;
    suspendCount?: number;
    suspendTime?: number;
    resumeCount?: number;
    resumeTime?: number;
    path: string[];
    remainingComplexity?: number;
}
export interface TimeDistribution {
    type: 'constant' | 'uniform' | 'exponential' | 'normal' | 'triangular';
    value?: number;
    mean?: number;
    stdDev?: number;
    min?: number;
    mode?: number;
    max?: number;
}
export interface EntitySnapshot {
    id: string;
    type: string;
    priority: number;
    complexity: number;
    attributes: Record<string, unknown>;
    stats: EntityStats;
    flowEfficiency?: number;
}
//# sourceMappingURL=entity.d.ts.map