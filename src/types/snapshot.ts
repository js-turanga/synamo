/**
 * Snapshot Types
 * Snapshots represent the complete simulation state at a point in time
 */

import type { EntitySnapshot } from './entity.ts';
import type { NodeSnapshot } from './node.ts';
import type { ResourceSnapshot } from './resource.ts';
import type { SimulationMetrics, SimulationState } from './simulation.ts';

export interface Snapshot {
  /** Timestamp in ISO format */
  timestamp: string;
  /** Interval number */
  interval: number;
  /** Simulation time in seconds */
  time: number;
  /** Simulation state */
  state: SimulationState;
  /** Current speed */
  speed: number;
  /** Entity snapshots */
  entities: EntitySnapshot[];
  /** Node snapshots */
  nodes: NodeSnapshot[];
  /** Resource snapshots */
  resources: ResourceSnapshot[];
  /** Overall metrics */
  metrics: SimulationMetrics;
}

export interface SnapshotDelta {
  /** Interval number */
  interval: number;
  /** Timestamp */
  timestamp: string;
  /** Changed entities (only differences) */
  entityChanges: Map<string, Partial<EntitySnapshot>>;
  /** Changed nodes (only differences) */
  nodeChanges: Map<string, Partial<NodeSnapshot>>;
  /** Changed resources (only differences) */
  resourceChanges: Map<string, Partial<ResourceSnapshot>>;
  /** Metrics (always included, small) */
  metrics: SimulationMetrics;
}

export type CompressedSnapshot =
  | {
      type: 'full';
      data: Snapshot;
    }
  | {
      type: 'delta';
      data: SnapshotDelta;
    };

export interface TimelineConfig {
  /** Maximum snapshots to keep in memory */
  maxSnapshots: number;
  /** Enable delta compression */
  compressionEnabled: boolean;
  /** Snapshot every N intervals (default: 1) */
  snapshotInterval?: number;
}

export interface TimelineExport {
  snapshots: CompressedSnapshot[];
  warmup: Snapshot[];
  config: TimelineConfig;
}
