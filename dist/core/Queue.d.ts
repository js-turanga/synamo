import type { QueueConfig, QueueSnapshot } from '../types/queue.ts';
import type { Entity } from './Entity.ts';
export declare class Queue {
    private items;
    private readonly capacity;
    private readonly strategy;
    private readonly aging?;
    private readonly preemptTime;
    private readonly resumeTime;
    private lastAgingTime;
    constructor(config?: QueueConfig);
    enqueue(entity: Entity, currentTime: number): boolean;
    dequeue(currentTime: number): Entity | null;
    dequeueAll(currentTime: number): Entity[];
    peek(): Entity | null;
    isEmpty(): boolean;
    isFull(): boolean;
    length(): number;
    getCapacity(): number;
    getEntities(): Entity[];
    findEntity(id: string): Entity | null;
    reprioritize(entityId: string, newPriority: number): void;
    private applyAging;
    forceAging(currentTime: number): void;
    snapshot(): QueueSnapshot;
    clear(): void;
    getStrategyType(): import("../types/queue.ts").QueueStrategy;
}
//# sourceMappingURL=Queue.d.ts.map