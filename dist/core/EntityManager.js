import { Entity } from './Entity.js';
import { validatePositive, validateId } from '../utils/validation.js';
export class EntityManager {
    entities = new Map();
    typeConfigs = new Map();
    createdCounts = new Map();
    nextArrivalTimes = new Map();
    distributionSampler;
    addEntityType(config) {
        validateId(config.type);
        validatePositive(config.count, 'Entity count');
        this.typeConfigs.set(config.type, config);
        this.createdCounts.set(config.type, 0);
        this.nextArrivalTimes.set(config.type, 0);
    }
    setDistributionSampler(sampler) {
        this.distributionSampler = sampler;
    }
    createEntities(currentTime) {
        if (!this.distributionSampler) {
            throw new Error('Distribution sampler not set. Call setDistributionSampler() first.');
        }
        const created = [];
        for (const [type, config] of this.typeConfigs) {
            const createdCount = this.createdCounts.get(type) ?? 0;
            if (createdCount >= config.count) {
                continue;
            }
            let typeCreatedCount = createdCount;
            while (typeCreatedCount < config.count) {
                const nextArrival = this.nextArrivalTimes.get(type) ?? 0;
                if (currentTime < nextArrival) {
                    break;
                }
                const entity = new Entity({
                    type: config.type,
                    priority: config.priority,
                    complexity: config.complexity,
                    attributes: config.attributes ? { ...config.attributes } : {},
                });
                entity.stats.createdAt = currentTime;
                entity.setRemainingComplexity(entity.complexity);
                this.entities.set(entity.id, entity);
                created.push(entity);
                typeCreatedCount++;
                const interarrivalTime = this.distributionSampler.sample(config.arrivalDistribution);
                this.nextArrivalTimes.set(type, currentTime + interarrivalTime);
            }
            this.createdCounts.set(type, typeCreatedCount);
        }
        return created;
    }
    getEntity(id) {
        return this.entities.get(id);
    }
    getAllEntities() {
        return Array.from(this.entities.values());
    }
    getEntitiesByType(type) {
        return this.getAllEntities().filter((e) => e.type === type);
    }
    getCompletedEntities() {
        return this.getAllEntities().filter((e) => e.isCompleted());
    }
    getInProcessEntities() {
        return this.getAllEntities().filter((e) => !e.isCompleted());
    }
    removeEntity(id) {
        this.entities.delete(id);
    }
    getTotalCreated() {
        return this.entities.size;
    }
    getCreatedCount(type) {
        return this.createdCounts.get(type) ?? 0;
    }
    snapshot() {
        return this.getAllEntities().map((entity) => entity.snapshot());
    }
    reset() {
        this.entities.clear();
        for (const type of this.typeConfigs.keys()) {
            this.createdCounts.set(type, 0);
            this.nextArrivalTimes.set(type, 0);
        }
    }
    getStatistics() {
        const all = this.getAllEntities();
        const completed = this.getCompletedEntities();
        return {
            total: all.length,
            completed: completed.length,
            inProcess: all.length - completed.length,
            byType: Array.from(this.typeConfigs.keys()).map((type) => ({
                type,
                created: this.getCreatedCount(type),
                target: this.typeConfigs.get(type).count,
            })),
        };
    }
}
