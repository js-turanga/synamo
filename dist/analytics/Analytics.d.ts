export type AggregationType = 'avg' | 'sum' | 'min' | 'max' | 'count' | 'median' | 'std';
export interface GroupedResult {
    [groupValue: string]: {
        [metric: string]: number;
    };
}
export interface PercentileResult {
    [key: string]: number;
}
export interface DistributionResult {
    [value: string]: {
        count: number;
        percentage: number;
    };
}
export interface ComparisonResult {
    [groupValue: string]: {
        avg: number;
        count: number;
        min?: number;
        max?: number;
    };
}
export declare class Analytics {
    static percentiles<T extends Record<string, any>>(items: T[], metric: keyof T, percentiles?: number[]): PercentileResult;
    static groupBy<T extends Record<string, any>>(items: T[], groupKey: keyof T, aggregations: Record<string, AggregationType>): GroupedResult;
    static compareGroups<T extends Record<string, any>>(items: T[], groupKey: keyof T, metric: keyof T, includeMinMax?: boolean): ComparisonResult;
    static distribution<T extends Record<string, any>>(items: T[], key: keyof T): DistributionResult;
    static statistics<T extends Record<string, any>>(items: T[], metric: keyof T): {
        avg: number;
        min: number;
        max: number;
        median: number;
        std: number;
        count: number;
    } | null;
    private static aggregate;
    static sortGrouped(grouped: GroupedResult, metric: string, order?: 'asc' | 'desc'): GroupedResult;
    static filterByMinCount(grouped: GroupedResult, minCount?: number): GroupedResult;
}
//# sourceMappingURL=Analytics.d.ts.map