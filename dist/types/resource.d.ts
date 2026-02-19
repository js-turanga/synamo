export interface AvailabilityConfig {
    day: string;
    startTime: string;
    endTime: string;
}
export interface TimeBlock {
    startTime: string;
    endTime: string;
    description?: string;
}
export interface ResourceConfig {
    id: string;
    name: string;
    type: string;
    count: number;
    availability?: AvailabilityConfig[];
    unavailable?: TimeBlock[];
    blocked?: TimeBlock[];
}
export interface ResourceAllocation {
    processorId: string;
    entityComplexity: number;
    interval: number;
    timestamp: number;
}
export interface ResourceMetrics {
    avgUtilization: number;
    peakUtilization: number;
    idleTime: number;
    contentionCount: number;
    utilizationDistribution: {
        idle: number;
        normal: number;
        critical: number;
        overload: number;
    };
}
export interface ResourceSnapshot {
    id: string;
    name: string;
    type: string;
    count: number;
    utilization: number;
    allocations: ResourceAllocation[];
    metrics: ResourceMetrics;
}
//# sourceMappingURL=resource.d.ts.map