import type { Simulation } from '../Simulation.ts';
import type { Snapshot } from '../snapshots/SnapshotManager.ts';
export type AggregationType = 'avg' | 'sum' | 'min' | 'max' | 'count' | 'median' | 'std';
export interface AggregationConfig {
    [metric: string]: AggregationType | AggregationType[];
}
export interface QueryFilter {
    (entity: any): boolean;
}
export interface QueryResult {
    groups?: any[];
    overall: any;
    percentiles?: {
        [metric: string]: {
            [percentile: string]: number;
        };
    };
    distribution?: {
        [metric: string]: any[];
    };
    entities?: any[];
    metadata: {
        entityCount: number;
        groupCount?: number;
        executionTime: number;
    };
}
export declare class AnalyticsQuery {
    private _timeRange?;
    private _filters;
    private _groupByKeys?;
    private _aggregations?;
    private _percentilesConfig?;
    private _includeDistribution;
    private _includeRawEntities;
    private _metrics?;
    timeRange(start: number, end: number): this;
    filter(predicate: QueryFilter): this;
    metrics(...metricNames: string[]): this;
    groupBy(...keys: string[]): this;
    aggregate(config: AggregationConfig): this;
    percentiles(values: number[]): this;
    includeDistribution(): this;
    includeRawEntities(): this;
    execute(simulation: Simulation): Promise<QueryResult>;
    executeOnSnapshot(snapshot: Snapshot): Promise<QueryResult>;
    executeOnEntities(entities: any[]): Promise<QueryResult>;
    private analyzeEntities;
    private computeAggregations;
    private computeGroupedAggregations;
    private getMetricValue;
    private applyAggregation;
    clone(): AnalyticsQuery;
}
//# sourceMappingURL=AnalyticsQuery.d.ts.map