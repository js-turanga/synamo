import type { SimulationMetrics } from '../types/analytics.types.ts';
export type MetricEvent = 'entity.completed' | 'interval' | 'wip:changed' | 'throughput:updated' | 'threshold:exceeded';
export interface MetricEventData {
    time: number;
    interval: number;
    progress: number;
    metrics: SimulationMetrics;
    entity?: any;
    threshold?: {
        metric: string;
        value: number;
        threshold: number;
    };
}
export interface ThresholdConfig {
    metric: string;
    value: number;
    condition: 'gt' | 'gte' | 'lt' | 'lte' | 'eq';
}
type EventCallback = (data: MetricEventData) => void;
export declare class MetricsObserver {
    private simulation;
    private listeners;
    private thresholds;
    private totalSteps;
    private lastThresholdValues;
    constructor(simulation: any);
    on(event: MetricEvent, callback: EventCallback): this;
    off(event: MetricEvent, callback?: EventCallback): this;
    onThreshold(metric: string, value: number, condition: 'gt' | 'gte' | 'lt' | 'lte' | 'eq', callback: () => void): this;
    private setupListeners;
    private createEventData;
    private emit;
    private hasListeners;
    private checkThreshold;
    private getMetricValue;
    private evaluateCondition;
    clear(): void;
    getCurrentMetrics(): MetricEventData | null;
    getListenerCount(): number;
    getThresholdCount(): number;
}
export {};
//# sourceMappingURL=MetricsObserver.d.ts.map