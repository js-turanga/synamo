import type { EntityTypeConfig, EntitySnapshot } from '../types/entity.ts';
import type { TimeDistribution } from '../types/entity.ts';
import { Entity } from './Entity.ts';
export declare class EntityManager {
    private entities;
    private typeConfigs;
    private createdCounts;
    private nextArrivalTimes;
    private distributionSampler?;
    addEntityType(config: EntityTypeConfig): void;
    setDistributionSampler(sampler: {
        sample(distribution: TimeDistribution): number;
    }): void;
    createEntities(currentTime: number): Entity[];
    getEntity(id: string): Entity | undefined;
    getAllEntities(): Entity[];
    getEntitiesByType(type: string): Entity[];
    getCompletedEntities(): Entity[];
    getInProcessEntities(): Entity[];
    removeEntity(id: string): void;
    getTotalCreated(): number;
    getCreatedCount(type: string): number;
    snapshot(): EntitySnapshot[];
    reset(): void;
    getStatistics(): {
        total: number;
        completed: number;
        inProcess: number;
        byType: {
            type: string;
            created: number;
            target: number;
        }[];
    };
}
//# sourceMappingURL=EntityManager.d.ts.map