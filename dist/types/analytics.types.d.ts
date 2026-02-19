export type AggregationType = 'avg' | 'sum' | 'min' | 'max' | 'median' | 'std' | 'count';
export type TimeUnit = 'seconds' | 'minutes' | 'hours' | 'days' | 'weeks';
export type Unit = TimeUnit | 'items' | 'items/hour' | 'items/day' | '%' | '';
export interface PercentileResult {
    p50: number;
    p75?: number;
    p90?: number;
    p95?: number;
    p99?: number;
    [key: string]: number | undefined;
}
export interface GroupedResult {
    [groupKey: string]: {
        [metric: string]: number;
        count?: number;
    };
}
export interface DistributionResult {
    [value: string]: {
        count: number;
        percentage: number;
    };
}
export interface StatisticsResult {
    avg: number;
    min: number;
    max: number;
    median: number;
    std: number;
    count: number;
}
export interface ComparisonResult {
    [groupValue: string]: {
        avg: number;
        median: number;
        count: number;
        min: number;
        max: number;
    };
}
export interface CollectedMetric extends Record<string, any> {
    hadRework?: boolean;
}
export interface SimulationMetrics {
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
    flowEfficiency: number;
}
//# sourceMappingURL=analytics.types.d.ts.map