export type WeekDay = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
export interface SimulationStart {
    day: WeekDay;
    time: string;
}
export interface SimulationConfig {
    id: string;
    name: string;
    description?: string;
    interval: string | number;
    steps: number | string;
    warmup: number | string;
    start: SimulationStart;
    seed?: number;
    speed?: number;
}
export type SimulationState = 'idle' | 'running' | 'paused' | 'stopped' | 'completed';
export interface SimulationMetrics {
    entitiesCreated: number;
    entitiesCompleted: number;
    entitiesInProcess: number;
    avgLeadTime: number;
    avgCycleTime: number;
    avgProcessingTime: number;
    avgWaitTime: number;
    flowEfficiency: number;
    throughput: number;
    wipByInterval?: WIPDataPoint[];
    avgWIP?: number;
    maxWIP?: number;
    minWIP?: number;
}
export interface WIPDataPoint {
    interval: number;
    wip: number;
    timestamp?: number;
}
export interface ValidationResult {
    valid: boolean;
    errors: string[];
    warnings?: string[];
}
//# sourceMappingURL=simulation.d.ts.map