import type { QueueStrategy as QueueStrategyType } from '../types/queue.ts';
import type { Entity } from './Entity.ts';
export interface QueueingStrategy {
    sort(entities: Entity[]): void;
    getType(): QueueStrategyType;
}
export declare class FIFOStrategy implements QueueingStrategy {
    sort(_entities: Entity[]): void;
    getType(): QueueStrategyType;
}
export declare class LIFOStrategy implements QueueingStrategy {
    sort(entities: Entity[]): void;
    getType(): QueueStrategyType;
}
export declare class HPFStrategy implements QueueingStrategy {
    sort(entities: Entity[]): void;
    getType(): QueueStrategyType;
}
export declare class LPFStrategy implements QueueingStrategy {
    sort(entities: Entity[]): void;
    getType(): QueueStrategyType;
}
export declare class SJFStrategy implements QueueingStrategy {
    sort(entities: Entity[]): void;
    getType(): QueueStrategyType;
}
export declare class EDDStrategy implements QueueingStrategy {
    sort(entities: Entity[]): void;
    getType(): QueueStrategyType;
}
export declare function createQueueStrategy(type: QueueStrategyType): QueueingStrategy;
//# sourceMappingURL=QueueStrategy.d.ts.map