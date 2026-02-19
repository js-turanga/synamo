import { createQueueStrategy } from './QueueStrategy.js';
import { validateCapacity, validateNonNegative } from '../utils/validation.js';
export class Queue {
    items = [];
    capacity;
    strategy;
    aging;
    preemptTime;
    resumeTime;
    lastAgingTime = 0;
    constructor(config = {}) {
        this.capacity = config.capacity ?? -1;
        validateCapacity(this.capacity);
        this.strategy = createQueueStrategy(config.strategy ?? 'FIFO');
        if (config.aging) {
            validateNonNegative(config.aging.priorityIncrement, 'Aging priority increment');
            validateNonNegative(config.aging.interval, 'Aging interval');
            this.aging = config.aging;
        }
        this.preemptTime = config.preemptTime ?? 0;
        validateNonNegative(this.preemptTime, 'Preempt time');
        this.resumeTime = config.resumeTime ?? 0;
        validateNonNegative(this.resumeTime, 'Resume time');
    }
    enqueue(entity, currentTime) {
        if (this.isFull()) {
            return false;
        }
        entity.stats.queueEntryTime = currentTime;
        entity.stats.waitTime += this.preemptTime;
        this.items.push(entity);
        if (this.aging?.enabled) {
            this.applyAging(currentTime);
        }
        this.strategy.sort(this.items);
        return true;
    }
    dequeue(currentTime) {
        if (this.items.length === 0) {
            return null;
        }
        const entity = this.items.shift();
        if (entity.stats.queueEntryTime !== undefined) {
            const timeInQueue = currentTime - entity.stats.queueEntryTime;
            entity.stats.waitTime += timeInQueue;
            delete entity.stats.queueEntryTime;
        }
        entity.stats.waitTime += this.resumeTime;
        return entity;
    }
    dequeueAll(currentTime) {
        const entities = [...this.items];
        this.items = [];
        for (const entity of entities) {
            if (entity.stats.queueEntryTime !== undefined) {
                const timeInQueue = currentTime - entity.stats.queueEntryTime;
                entity.stats.waitTime += timeInQueue;
                delete entity.stats.queueEntryTime;
            }
            entity.stats.waitTime += this.resumeTime;
        }
        return entities;
    }
    peek() {
        return this.items[0] ?? null;
    }
    isEmpty() {
        return this.items.length === 0;
    }
    isFull() {
        if (this.capacity === -1) {
            return false;
        }
        return this.items.length >= this.capacity;
    }
    length() {
        return this.items.length;
    }
    getCapacity() {
        return this.capacity;
    }
    getEntities() {
        return [...this.items];
    }
    findEntity(id) {
        return this.items.find((e) => e.id === id) ?? null;
    }
    reprioritize(entityId, newPriority) {
        const entity = this.findEntity(entityId);
        if (entity) {
            entity.priority = newPriority;
            this.strategy.sort(this.items);
        }
    }
    applyAging(currentTime) {
        if (!this.aging?.enabled) {
            return;
        }
        const timeSinceAging = currentTime - this.lastAgingTime;
        if (timeSinceAging < this.aging.interval) {
            return;
        }
        for (const entity of this.items) {
            const waitingTime = currentTime - entity.stats.createdAt;
            const intervalsWaiting = Math.floor(waitingTime / this.aging.interval);
            const priorityIncrease = intervalsWaiting * this.aging.priorityIncrement;
            entity.priority = Math.min(100, entity.priority + priorityIncrease);
        }
        this.lastAgingTime = currentTime;
        this.strategy.sort(this.items);
    }
    forceAging(currentTime) {
        this.applyAging(currentTime);
    }
    snapshot() {
        return {
            length: this.items.length,
            capacity: this.capacity,
            strategy: this.strategy.getType(),
            entityIds: this.items.map((e) => e.id),
        };
    }
    clear() {
        this.items = [];
    }
    getStrategyType() {
        return this.strategy.getType();
    }
}
