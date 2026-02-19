export type QueueStrategy = 'FIFO' | 'LIFO' | 'HPF' | 'LPF' | 'SJF' | 'EDD';
export interface AgingConfig {
    enabled: boolean;
    priorityIncrement: number;
    interval: number;
}
export interface QueueConfig {
    capacity?: number;
    strategy?: QueueStrategy;
    aging?: AgingConfig;
    preemptTime?: number;
    resumeTime?: number;
}
export interface QueueSnapshot {
    length: number;
    capacity: number;
    strategy: QueueStrategy;
    entityIds: string[];
}
//# sourceMappingURL=queue.d.ts.map