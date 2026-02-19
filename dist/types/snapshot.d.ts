import type { EntitySnapshot } from './entity.ts';
import type { NodeSnapshot } from './node.ts';
import type { ResourceSnapshot } from './resource.ts';
import type { SimulationMetrics, SimulationState } from './simulation.ts';
export interface Snapshot {
    timestamp: string;
    interval: number;
    time: number;
    state: SimulationState;
    speed: number;
    entities: EntitySnapshot[];
    nodes: NodeSnapshot[];
    resources: ResourceSnapshot[];
    metrics: SimulationMetrics;
}
export interface SnapshotDelta {
    interval: number;
    timestamp: string;
    entityChanges: Map<string, Partial<EntitySnapshot>>;
    nodeChanges: Map<string, Partial<NodeSnapshot>>;
    resourceChanges: Map<string, Partial<ResourceSnapshot>>;
    metrics: SimulationMetrics;
}
export type CompressedSnapshot = {
    type: 'full';
    data: Snapshot;
} | {
    type: 'delta';
    data: SnapshotDelta;
};
export interface TimelineConfig {
    maxSnapshots: number;
    compressionEnabled: boolean;
    snapshotInterval?: number;
}
export interface TimelineExport {
    snapshots: CompressedSnapshot[];
    warmup: Snapshot[];
    config: TimelineConfig;
}
//# sourceMappingURL=snapshot.d.ts.map