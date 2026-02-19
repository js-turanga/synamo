import { Queue } from './Queue.js';
import { Processor } from './Processor.js';
import { validateId, validateNonEmpty } from '../utils/validation.js';
export class Node {
    id;
    name;
    type;
    inputQueue;
    outputQueue;
    suspendedQueue;
    processor;
    childNodeIds;
    metrics;
    constructor(config) {
        validateId(config.id);
        validateNonEmpty(config.name, 'Node name');
        this.id = config.id;
        this.name = config.name;
        this.type = config.type;
        this.inputQueue = new Queue(config.inputQueue ?? {});
        this.outputQueue = new Queue(config.outputQueue ?? {});
        this.suspendedQueue = new Queue(config.suspendedQueue ?? {});
        if (config.type === 'atomic' && config.processor) {
            this.processor = new Processor(config.processor);
        }
        this.childNodeIds = config.childNodeIds ?? [];
        this.metrics = {
            avgCycleTime: 0,
            maxCycleTime: 0,
            avgWaitTime: 0,
            maxWaitTime: 0,
            avgInputQueueLength: 0,
            maxInputQueueLength: 0,
            avgOutputQueueLength: 0,
            maxOutputQueueLength: 0,
            entitiesProcessed: 0,
            flowEfficiency: 0,
            throughput: 0,
        };
    }
    enqueueInput(entity, currentTime) {
        entity.enterNode(this.id);
        return this.inputQueue.enqueue(entity, currentTime);
    }
    enqueueOutput(entity, currentTime) {
        return this.outputQueue.enqueue(entity, currentTime);
    }
    dequeueInput(currentTime) {
        return this.inputQueue.dequeue(currentTime);
    }
    dequeueOutput(currentTime) {
        return this.outputQueue.dequeue(currentTime);
    }
    getProcessor() {
        return this.processor;
    }
    getInputQueueLength() {
        return this.inputQueue.length();
    }
    getOutputQueueLength() {
        return this.outputQueue.length();
    }
    getSuspendedQueueLength() {
        return this.suspendedQueue.length();
    }
    hasCapacity() {
        if (this.inputQueue.isFull()) {
            return false;
        }
        if (this.processor && !this.processor.hasCapacity()) {
            return false;
        }
        return true;
    }
    process(availableCapacity, interval, currentTime) {
        if (!this.processor ||
            this.type === 'entry' ||
            this.type === 'exit' ||
            this.type === 'composite' ||
            this.type === 'queue') {
            const completed = [];
            while (!this.inputQueue.isEmpty()) {
                const entity = this.inputQueue.dequeue(currentTime);
                if (entity) {
                    if (this.type === 'exit') {
                        entity.complete(currentTime);
                    }
                    this.outputQueue.enqueue(entity, currentTime);
                    completed.push(entity.id);
                }
            }
            return completed;
        }
        while (this.processor.hasCapacity() && !this.inputQueue.isEmpty()) {
            const entity = this.inputQueue.dequeue(currentTime);
            if (entity) {
                this.processor.startProcessing(entity, currentTime);
            }
        }
        this.processor.advanceProgress(availableCapacity, interval);
        const completedEntities = this.processor.extractCompleted(currentTime);
        for (const entity of completedEntities) {
            this.outputQueue.enqueue(entity, currentTime);
        }
        return completedEntities.map(e => e.id);
    }
    updateMetrics() {
        const inputLen = this.inputQueue.length();
        const outputLen = this.outputQueue.length();
        this.metrics.maxInputQueueLength = Math.max(this.metrics.maxInputQueueLength, inputLen);
        this.metrics.maxOutputQueueLength = Math.max(this.metrics.maxOutputQueueLength, outputLen);
        this.metrics.avgInputQueueLength = inputLen;
        this.metrics.avgOutputQueueLength = outputLen;
    }
    getMetrics() {
        return { ...this.metrics };
    }
    getProcessorUtilization() {
        return this.processor?.getUtilization() ?? 0;
    }
    getEntitiesInProcess() {
        return this.processor?.getInProcessCount() ?? 0;
    }
    isEntry() {
        return this.type === 'entry';
    }
    isExit() {
        return this.type === 'exit';
    }
    snapshot() {
        return {
            id: this.id,
            name: this.name,
            type: this.type,
            inputQueueLength: this.inputQueue.length(),
            outputQueueLength: this.outputQueue.length(),
            suspendedQueueLength: this.suspendedQueue.length(),
            processorUtilization: this.getProcessorUtilization(),
            entitiesInProcess: this.getEntitiesInProcess(),
            metrics: this.getMetrics(),
        };
    }
    clear() {
        this.inputQueue.clear();
        this.outputQueue.clear();
        this.suspendedQueue.clear();
        this.processor?.clear();
    }
}
