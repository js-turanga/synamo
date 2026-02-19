import type { Simulation } from '../Simulation.ts';
export interface Snapshot {
    time: number;
    timeRange?: [number, number];
    entities: any[];
    resources?: any[];
    metrics?: any;
    metadata?: any;
}
export interface SnapshotFilter {
    time?: number | [number, number];
    filter?: (entity: any) => boolean;
    includeResources?: boolean;
    includeMetrics?: boolean;
    metadata?: any;
}
export type IntervalCallback = (snapshot: Snapshot) => void | Promise<void>;
export interface IntervalConfig {
    interval: number;
    filter?: (entity: any) => boolean;
    includeResources?: boolean;
    includeMetrics?: boolean;
    offset?: number;
}
export declare class SnapshotManager {
    private simulation;
    private intervals;
    private snapshots;
    private listenerCleanup?;
    constructor(simulation: Simulation);
    capture(time?: number, filter?: SnapshotFilter): Promise<Snapshot>;
    captureRange(startTime: number, endTime: number, filter?: SnapshotFilter): Promise<Snapshot>;
    onInterval(interval: number, callback: IntervalCallback, config?: Partial<IntervalConfig>): string;
    private scheduleInterval;
    removeInterval(id: string): boolean;
    getSnapshots(): Snapshot[];
    getSnapshotsInRange(startTime: number, endTime: number): Snapshot[];
    clearSnapshots(): void;
    private getCompletedEntities;
    private captureResourceStates;
    private captureMetrics;
    getStatistics(): {
        snapshotCount: number;
        intervalCount: number;
        timeRange: [number, number] | null;
    };
    destroy(): void;
}
//# sourceMappingURL=SnapshotManager.d.ts.map