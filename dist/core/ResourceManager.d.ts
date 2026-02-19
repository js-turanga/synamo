import type { ResourceConfig, ResourceSnapshot, AvailabilityConfig, TimeBlock } from '../types/resource.ts';
interface Resource {
    id: string;
    name: string;
    type: string;
    count: number;
    availability?: AvailabilityConfig[];
    unavailable: TimeBlock[];
    blocked: TimeBlock[];
}
export declare class ResourceManager {
    private resources;
    private allocations;
    private utilizationHistory;
    private contentionCount;
    private processedIntervals;
    addResource(config: ResourceConfig): void;
    getResource(id: string): Resource | undefined;
    getAvailableCapacity(resourceIds: string[], interval: number, currentTime: number): number;
    allocate(resourceIds: string[], processorId: string, complexity: number, interval: number): void;
    clearAllocations(interval: number): void;
    updateUtilization(interval: number, intervalLength: number): void;
    private getSharedUsage;
    private getAvailabilityFactor;
    private getUnavailableFactor;
    private getBlockedFactor;
    getAverageUtilization(resourceId: string): number;
    getPeakUtilization(resourceId: string): number;
    getContentionCount(resourceId: string): number;
    getUtilizationDistribution(resourceId: string): {
        idle: number;
        normal: number;
        critical: number;
        overload: number;
    };
    snapshot(): ResourceSnapshot[];
    reset(): void;
    getAllResourceIds(): string[];
}
export {};
//# sourceMappingURL=ResourceManager.d.ts.map