export type SimulationEvent = 'start' | 'pause' | 'resume' | 'stop' | 'complete' | 'interval' | 'entity:created' | 'entity:completed' | 'error';
export type EventListener = (data?: unknown) => void | Promise<void>;
export declare class EventEmitter {
    private listeners;
    private errorHandler?;
    on(event: SimulationEvent, listener: EventListener): void;
    off(event: SimulationEvent, listener: EventListener): void;
    removeAllListeners(event?: SimulationEvent): void;
    emit(event: SimulationEvent, data?: unknown): Promise<void>;
    onError(handler: (error: Error, event: SimulationEvent) => void): void;
    listenerCount(event: SimulationEvent): number;
    eventNames(): SimulationEvent[];
    hasListeners(event: SimulationEvent): boolean;
}
//# sourceMappingURL=EventEmitter.d.ts.map