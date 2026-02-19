import type { QueueStrategy } from '../types/queue.ts';
import type { WeekDay } from '../types/simulation.ts';
export declare function isValidQueueStrategy(value: string): value is QueueStrategy;
export declare function isValidWeekDay(value: string): value is WeekDay;
export declare function validatePriority(priority: number): void;
export declare function validateComplexity(complexity: number): void;
export declare function validateCapacity(capacity: number): void;
export declare function validateSpeed(speed: number): void;
export declare function validatePositive(value: number, name: string): void;
export declare function validateNonNegative(value: number, name: string): void;
export declare function validateNonEmpty(value: string, name: string): void;
export declare function validateId(id: string): void;
//# sourceMappingURL=validation.d.ts.map