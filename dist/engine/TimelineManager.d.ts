import type { Snapshot, CompressedSnapshot, TimelineConfig } from '../types/snapshot.ts';
export declare class TimelineManager {
    private timeline;
    private warmupSnapshots;
    private config;
    private currentIndex;
    constructor(config: TimelineConfig);
    append(snapshot: Snapshot, isWarmup?: boolean): void;
    private compressSnapshot;
    private pruneIfNeeded;
    getSnapshotAt(interval: number): Snapshot | null;
    getCurrentSnapshot(): Snapshot | null;
    seek(interval: number): Snapshot | null;
    rewind(steps?: number): Snapshot | null;
    fastForward(steps?: number): Snapshot | null;
    private reconstructSnapshot;
    getAllSnapshots(): Snapshot[];
    getWarmupSnapshots(): Snapshot[];
    length(): number;
    getCurrentIndex(): number;
    isAtEnd(): boolean;
    isAtStart(): boolean;
    export(): {
        snapshots: CompressedSnapshot[];
        warmup: Snapshot[];
        config: {
            maxSnapshots: number;
            compressionEnabled: boolean;
            snapshotInterval?: number;
        };
    };
    clear(): void;
    getStatistics(): {
        totalSnapshots: number;
        warmupSnapshots: number;
        fullSnapshots: number;
        deltaSnapshots: number;
        currentIndex: number;
        compressionRatio: number;
    };
}
//# sourceMappingURL=TimelineManager.d.ts.map