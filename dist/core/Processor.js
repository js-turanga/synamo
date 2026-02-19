import { validateNonNegative, validateCapacity } from '../utils/validation.js';
export class Processor {
    resourceIds;
    wipLimit;
    batchConfig;
    inProcess = new Map();
    entities = new Map();
    batchWaitingStart;
    constructor(config) {
        if (!config.resourceIds || config.resourceIds.length === 0) {
            throw new Error('Processor requires at least one resource ID. ' +
                'Processing time is calculated as: entity.complexity / resource.capacity. ' +
                'For pass-through nodes without processing, use node types: "entry", "exit", or "queue" (without processor config).');
        }
        this.resourceIds = config.resourceIds;
        this.wipLimit = config.wipLimit ?? -1;
        validateCapacity(this.wipLimit);
        if (config.batchProcessing) {
            const { minBatchSize, maxWaitTime } = config.batchProcessing;
            validateNonNegative(minBatchSize, 'Batch size');
            validateNonNegative(maxWaitTime, 'Max wait time');
            this.batchConfig = { minBatchSize, maxWaitTime };
        }
    }
    hasCapacity() {
        if (this.wipLimit === -1) {
            return true;
        }
        return this.inProcess.size < this.wipLimit;
    }
    getAvailableSlots() {
        if (this.wipLimit === -1) {
            return Infinity;
        }
        return Math.max(0, this.wipLimit - this.inProcess.size);
    }
    canStartBatch(queueSize, currentTime) {
        if (!this.batchConfig) {
            return true;
        }
        const { minBatchSize, maxWaitTime } = this.batchConfig;
        if (queueSize >= minBatchSize) {
            delete this.batchWaitingStart;
            return true;
        }
        if (this.batchWaitingStart === undefined) {
            this.batchWaitingStart = currentTime;
            return false;
        }
        const waitTime = currentTime - this.batchWaitingStart;
        if (waitTime >= maxWaitTime) {
            delete this.batchWaitingStart;
            return queueSize > 0;
        }
        return false;
    }
    startProcessing(entity, currentTime) {
        if (!this.hasCapacity()) {
            throw new Error(`Processor at WIP limit (${this.wipLimit}). Cannot start processing entity ${entity.id}`);
        }
        if (entity.stats.firstEnteredAt === undefined) {
            entity.stats.firstEnteredAt = currentTime;
        }
        this.inProcess.set(entity.id, {
            entityId: entity.id,
            remainingComplexity: entity.getRemainingComplexity(),
            processedComplexity: entity.complexity - entity.getRemainingComplexity(),
            startTime: currentTime,
        });
        this.entities.set(entity.id, entity);
    }
    advanceProgress(availableCapacity, interval) {
        if (this.inProcess.size === 0 || availableCapacity <= 0) {
            return;
        }
        const capacityPerEntity = availableCapacity / this.inProcess.size;
        for (const [entityId, progress] of this.inProcess) {
            const processed = Math.min(progress.remainingComplexity, capacityPerEntity);
            progress.processedComplexity += processed;
            progress.remainingComplexity -= processed;
            if (processed > 0 && progress.remainingComplexity > 0) {
                const entity = this.entities.get(entityId);
                if (entity) {
                    entity.stats.processingTime += interval;
                }
            }
        }
    }
    extractCompleted(_currentTime) {
        const completed = [];
        for (const [entityId, progress] of this.inProcess) {
            if (progress.remainingComplexity <= 0) {
                const entity = this.entities.get(entityId);
                if (entity) {
                    completed.push(entity);
                }
            }
        }
        for (const entity of completed) {
            this.inProcess.delete(entity.id);
            this.entities.delete(entity.id);
        }
        return completed;
    }
    suspend(entityId) {
        const progress = this.inProcess.get(entityId);
        if (!progress) {
            return null;
        }
        this.inProcess.delete(entityId);
        this.entities.delete(entityId);
        return progress;
    }
    suspendAll() {
        const suspended = Array.from(this.inProcess.keys());
        this.inProcess.clear();
        this.entities.clear();
        return suspended;
    }
    resume(entity, currentTime) {
        if (!this.hasCapacity()) {
            throw new Error(`Processor at WIP limit. Cannot resume entity ${entity.id}`);
        }
        const remainingComplexity = entity.getRemainingComplexity();
        const processedComplexity = entity.complexity - remainingComplexity;
        this.inProcess.set(entity.id, {
            entityId: entity.id,
            remainingComplexity,
            processedComplexity,
            startTime: currentTime,
        });
        this.entities.set(entity.id, entity);
    }
    isProcessing(entityId) {
        return this.inProcess.has(entityId);
    }
    getProgress(entityId) {
        return this.inProcess.get(entityId) ?? null;
    }
    getInProcessEntityIds() {
        return Array.from(this.inProcess.keys());
    }
    getInProcessCount() {
        return this.inProcess.size;
    }
    hasEntitiesInProcess() {
        return this.inProcess.size > 0;
    }
    getResourceIds() {
        return [...this.resourceIds];
    }
    getUtilization() {
        if (this.wipLimit === -1) {
            return this.inProcess.size > 0 ? 1 : 0;
        }
        return this.inProcess.size / this.wipLimit;
    }
    snapshot() {
        return {
            entitiesInProcess: this.inProcess.size,
            wipLimit: this.wipLimit,
            utilization: this.getUtilization(),
            entityProgress: Array.from(this.inProcess.values()).map((p) => ({ ...p })),
        };
    }
    clear() {
        this.inProcess.clear();
        delete this.batchWaitingStart;
    }
    getTotalRemainingComplexity() {
        return Array.from(this.inProcess.values()).reduce((sum, p) => sum + p.remainingComplexity, 0);
    }
    getTotalProcessedComplexity() {
        return Array.from(this.inProcess.values()).reduce((sum, p) => sum + p.processedComplexity, 0);
    }
}
