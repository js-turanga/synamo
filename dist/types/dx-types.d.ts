export type MetricEvent = 'entity.completed' | 'interval' | 'wip:changed' | 'throughput:updated' | 'threshold:exceeded';
export interface MetricEventData {
    time: number;
    interval: number;
    progress: number;
    metrics: MetricsSnapshot;
    entity?: any;
    threshold?: {
        metric: string;
        value: number;
        threshold: number;
    };
}
export interface MetricsSnapshot {
    entitiesCompleted: number;
    entitiesCreated: number;
    entitiesInProcess: number;
    currentWIP: number;
    throughput: number;
    avgLeadTime: number;
    avgCycleTime: number;
    avgWIP?: number;
    maxWIP?: number;
    minWIP?: number;
    flowEfficiency?: number;
}
export interface MetricsCollectorConfig {
    trackBy?: string[];
    metrics?: string[];
    reworkRate?: number;
    reworkFunction?: (entity: any) => boolean;
    trackProgress?: boolean;
    progressInterval?: number;
}
export interface CollectedMetric extends Record<string, any> {
    hadRework?: boolean;
}
export type TimeUnit = 'seconds' | 'minutes' | 'hours' | 'days' | 'weeks';
export type Unit = TimeUnit | 'items' | 'items/hour' | 'items/day' | '%' | '';
export interface MetricOptions {
    unit?: Unit;
    decimals?: number;
    multiplier?: number;
}
export type ThresholdCondition = 'gt' | 'gte' | 'lt' | 'lte' | 'eq';
export interface ThresholdConfig {
    metric: string;
    value: number;
    condition: ThresholdCondition;
}
//# sourceMappingURL=dx-types.d.ts.map