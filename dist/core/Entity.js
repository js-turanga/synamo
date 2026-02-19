import { generateId } from '../utils/seeding.js';
import { validatePriority, validateComplexity } from '../utils/validation.js';
export class Entity {
    id;
    type;
    priority;
    complexity;
    attributes;
    stats;
    constructor(config) {
        this.id = config.id ?? generateId('entity');
        this.type = config.type;
        const priority = config.priority ?? 50;
        validatePriority(priority);
        this.priority = priority;
        const complexity = config.complexity ?? 100;
        validateComplexity(complexity);
        this.complexity = complexity;
        this.attributes = config.attributes ?? {};
        this.stats = {
            createdAt: 0,
            leadTime: 0,
            cycleTime: 0,
            processingTime: 0,
            waitTime: 0,
            transportTime: 0,
            reworkTime: 0,
            path: [],
        };
    }
    enterNode(nodeId) {
        this.stats.path.push(nodeId);
    }
    complete(currentTime) {
        this.stats.completedAt = currentTime;
        this.stats.leadTime = currentTime - this.stats.createdAt;
        this.stats.cycleTime = currentTime - this.stats.createdAt;
    }
    isCompleted() {
        return this.stats.completedAt !== undefined;
    }
    getRemainingComplexity() {
        return this.stats.remainingComplexity ?? this.complexity;
    }
    setRemainingComplexity(value) {
        this.stats.remainingComplexity = Math.max(0, value);
    }
    getFlowEfficiency() {
        if (!this.isCompleted()) {
            return undefined;
        }
        if (this.stats.cycleTime === 0) {
            return undefined;
        }
        if (this.stats.processingTime >= this.stats.cycleTime) {
            return 100;
        }
        const efficiency = (this.stats.processingTime / this.stats.cycleTime) * 100;
        return Math.min(100, Math.max(0, efficiency));
    }
    get flowEfficiency() {
        return this.getFlowEfficiency();
    }
    snapshot() {
        return {
            id: this.id,
            type: this.type,
            priority: this.priority,
            complexity: this.complexity,
            attributes: { ...this.attributes },
            stats: {
                createdAt: this.stats.createdAt,
                completedAt: this.stats.completedAt,
                leadTime: this.stats.leadTime,
                cycleTime: this.stats.cycleTime,
                processingTime: this.stats.processingTime,
                waitTime: this.stats.waitTime,
                transportTime: this.stats.transportTime,
                reworkTime: this.stats.reworkTime,
                remainingComplexity: this.stats.remainingComplexity,
                path: [...this.stats.path],
            },
            flowEfficiency: this.getFlowEfficiency(),
        };
    }
    clone() {
        const cloned = new Entity({
            type: this.type,
            id: this.id,
            priority: this.priority,
            complexity: this.complexity,
            attributes: { ...this.attributes },
        });
        cloned.stats = {
            ...this.stats,
            path: [...this.stats.path],
        };
        return cloned;
    }
}
