import type { Simulation } from '../Simulation.ts';
export interface EventMetricConfig<T = any> {
    attributes?: string[];
    metrics?: string[];
    custom?: (event: any) => Partial<T>;
    filter?: (event: any) => boolean;
}
export interface EventTrackerConfig {
    [eventType: string]: EventMetricConfig;
}
export interface TrackedEvent {
    eventType: string;
    timestamp: number;
    data: any;
}
export declare class EventTracker {
    private simulation;
    private config;
    private events;
    private unsubscribers;
    constructor(simulation: Simulation, config: EventTrackerConfig);
    private setupEventListeners;
    private extractEventData;
    private getNestedValue;
    private calculateMetric;
    getEvents(eventType: string): TrackedEvent[];
    getData(eventType: string): any[];
    groupBy(eventType: string, attribute: string, aggregations?: {
        [metric: string]: 'avg' | 'sum' | 'min' | 'max' | 'count' | 'median' | 'std';
    }): any[];
    private applyAggregation;
    getCount(eventType: string): number;
    getEventTypes(): string[];
    clear(eventType?: string): void;
    destroy(): void;
    getStatistics(): {
        [eventType: string]: {
            count: number;
            firstEvent: number;
            lastEvent: number;
        };
    };
}
export declare class EventTrackerBuilder {
    private config;
    private simulation?;
    forSimulation(sim: Simulation): this;
    on(eventType: string): EventConfigBuilder;
    addEventConfig(eventType: string, config: EventMetricConfig): this;
    build(): EventTracker;
}
declare class EventConfigBuilder {
    private parent;
    private eventType;
    private config;
    constructor(parent: EventTrackerBuilder, eventType: string);
    trackAttributes(...attributes: string[]): this;
    trackMetrics(...metrics: string[]): this;
    transform(fn: (event: any) => any): this;
    filter(fn: (event: any) => boolean): this;
    on(eventType: string): EventConfigBuilder;
    build(): EventTracker;
}
export {};
//# sourceMappingURL=EventTracker.d.ts.map