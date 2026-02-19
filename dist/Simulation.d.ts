import type { SimulationConfig, SimulationState } from './types/simulation.ts';
import type { EntityTypeConfig } from './types/entity.ts';
import type { NodeConfig } from './types/node.ts';
import type { ResourceConfig } from './types/resource.ts';
import type { FlowConfig } from './types/flow.ts';
import type { Snapshot } from './types/snapshot.ts';
import { type SimulationEvent, type EventListener } from './engine/EventEmitter.ts';
export declare class Simulation {
    private config;
    private entityManager;
    private nodeManager;
    private resourceManager;
    private flowRouter;
    private sampler;
    private events;
    private timeline;
    private engine?;
    private executionGenerator?;
    constructor(config: SimulationConfig);
    private normalizeConfig;
    addEntity(config: EntityTypeConfig): void;
    addEntities(configs: EntityTypeConfig[]): void;
    addNode(config: NodeConfig): void;
    addNodes(configs: NodeConfig[]): void;
    addResource(config: ResourceConfig): void;
    addResources(configs: ResourceConfig[]): void;
    addFlow(config: FlowConfig): void;
    addFlows(configs: FlowConfig[]): void;
    validate(): {
        valid: boolean;
        errors: string[];
    };
    start(): Promise<void>;
    pause(): void;
    resume(): void;
    stop(): void;
    setSpeed(speed: number): void;
    step(): Promise<Snapshot | null>;
    run(): Promise<Snapshot | null>;
    seek(interval: number): Snapshot | null;
    rewind(steps?: number): Snapshot | null;
    fastForward(steps?: number): Snapshot | null;
    getCurrentSnapshot(): Snapshot | null;
    on(event: SimulationEvent, listener: EventListener): void;
    off(event: SimulationEvent, listener: EventListener): void;
    observe(callback: (snapshot: Snapshot) => void): void;
    onInterval(callback: (data: any) => void): void;
    getState(): SimulationState;
    getCurrentInterval(): number;
    getTimelineStats(): {
        totalSnapshots: number;
        warmupSnapshots: number;
        fullSnapshots: number;
        deltaSnapshots: number;
        currentIndex: number;
        compressionRatio: number;
    };
    getEntityStats(): {
        total: number;
        completed: number;
        inProcess: number;
        byType: {
            type: string;
            created: number;
            target: number;
        }[];
    };
    getCompletedEntities(): any[];
    getAllEntities(): any[];
    query(query: any): Promise<any>;
    exportTimeline(): {
        snapshots: import("./types/snapshot.ts").CompressedSnapshot[];
        warmup: Snapshot[];
        config: {
            maxSnapshots: number;
            compressionEnabled: boolean;
            snapshotInterval?: number;
        };
    };
    reset(): void;
}
//# sourceMappingURL=Simulation.d.ts.map