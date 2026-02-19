import type { EntityConfig, EntityStats } from '../types/entity.ts';
export declare class Entity {
    readonly id: string;
    readonly type: string;
    priority: number;
    readonly complexity: number;
    attributes: Record<string, unknown>;
    stats: EntityStats;
    constructor(config: EntityConfig);
    enterNode(nodeId: string): void;
    complete(currentTime: number): void;
    isCompleted(): boolean;
    getRemainingComplexity(): number;
    setRemainingComplexity(value: number): void;
    getFlowEfficiency(): number | undefined;
    get flowEfficiency(): number | undefined;
    snapshot(): {
        id: string;
        type: string;
        priority: number;
        complexity: number;
        attributes: {
            [x: string]: unknown;
        };
        stats: {
            createdAt: number;
            completedAt: number | undefined;
            leadTime: number;
            cycleTime: number;
            processingTime: number;
            waitTime: number;
            transportTime: number;
            reworkTime: number;
            remainingComplexity: number | undefined;
            path: string[];
        };
        flowEfficiency: number | undefined;
    };
    clone(): Entity;
}
//# sourceMappingURL=Entity.d.ts.map