import { parseTime } from '../utils/time.js';
export class SimulationEngine {
    config;
    state = 'idle';
    events;
    timeline;
    entityManager;
    nodeManager;
    resourceManager;
    flowRouter;
    currentInterval = 0;
    paused = false;
    stopped = false;
    speed = 1.0;
    intervalLength;
    wipHistory = [];
    wipIntervalCounter = 0;
    constructor(config, events, timeline, entityManager, nodeManager, resourceManager, flowRouter) {
        this.config = config;
        this.events = events;
        this.timeline = timeline;
        this.entityManager = entityManager;
        this.nodeManager = nodeManager;
        this.resourceManager = resourceManager;
        this.flowRouter = flowRouter;
        this.speed = config.speed ?? 1.0;
        this.intervalLength = parseTime(config.interval);
    }
    async *executeStepByStep() {
        this.state = 'running';
        this.currentInterval = 0;
        this.paused = false;
        this.stopped = false;
        this.wipHistory = [];
        this.wipIntervalCounter = 0;
        await this.events.emit('start');
        const initialSnapshot = this.createSnapshot();
        this.timeline.append(initialSnapshot, false);
        yield initialSnapshot;
        for (let i = 0; i < this.config.warmup; i++) {
            if (this.stopped)
                break;
            await this.waitIfPaused();
            this.processInterval();
            const snapshot = this.createSnapshot();
            this.timeline.append(snapshot, true);
            yield snapshot;
            await this.waitForNextTick();
        }
        this.currentInterval = 0;
        for (let step = 0; step < this.config.steps; step++) {
            if (this.stopped)
                break;
            await this.waitIfPaused();
            this.processInterval();
            const snapshot = this.createSnapshot();
            this.timeline.append(snapshot, false);
            await this.events.emit('interval', snapshot);
            yield snapshot;
            this.currentInterval++;
            await this.waitForNextTick();
        }
        this.state = 'completed';
        await this.events.emit('complete');
        yield this.createSnapshot();
    }
    processInterval() {
        const currentTime = this.currentInterval * this.intervalLength;
        const arrivedEntities = this.entityManager.createEntities(currentTime);
        const entryNode = this.nodeManager.getEntryNode();
        for (const entity of arrivedEntities) {
            this.events.emit('entity.created', {
                entity,
                timestamp: currentTime
            }).catch(() => {
            });
            if (entryNode) {
                entryNode.enqueueInput(entity, currentTime);
            }
        }
        const resourceCapacities = new Map();
        for (const resourceId of this.resourceManager.getAllResourceIds()) {
            const capacity = this.resourceManager.getAvailableCapacity([resourceId], this.intervalLength, currentTime);
            resourceCapacities.set(resourceId, capacity);
        }
        const currentWIP = this.entityManager.getInProcessEntities().length;
        this.wipHistory.push({
            interval: this.wipIntervalCounter,
            wip: currentWIP,
            timestamp: currentTime
        });
        this.wipIntervalCounter++;
        const completedByNode = this.nodeManager.processAll(resourceCapacities, this.intervalLength, currentTime);
        for (const [nodeId, completedEntityIds] of completedByNode) {
            for (const entityId of completedEntityIds) {
                const entity = this.entityManager.getEntity(entityId);
                if (!entity)
                    continue;
                const nextNodeId = this.flowRouter.route(entity, nodeId);
                this.nodeManager.routeEntity(entity, nodeId, nextNodeId, currentTime);
                if (nextNodeId === 'EXIT' || entity.isCompleted()) {
                    this.events.emit('entity.completed', {
                        entity,
                        timestamp: currentTime
                    }).catch(() => {
                    });
                }
            }
        }
        this.resourceManager.updateUtilization(this.currentInterval, this.intervalLength);
    }
    createSnapshot() {
        const completedEntities = this.entityManager.getCompletedEntities();
        const totalCreated = this.entityManager.getTotalCreated();
        let totalLeadTime = 0;
        let totalCycleTime = 0;
        let totalProcessingTime = 0;
        let totalWaitTime = 0;
        for (const entity of completedEntities) {
            if (entity.stats.completedAt && entity.stats.createdAt) {
                const leadTime = entity.stats.completedAt - entity.stats.createdAt;
                totalLeadTime += leadTime;
                if (entity.stats.firstEnteredAt) {
                    const cycleTime = entity.stats.completedAt - entity.stats.firstEnteredAt;
                    totalCycleTime += cycleTime;
                }
                totalProcessingTime += entity.stats.processingTime || 0;
                totalWaitTime += entity.stats.waitTime || 0;
            }
        }
        const completedCount = completedEntities.length;
        const avgLeadTime = completedCount > 0 ? totalLeadTime / completedCount : 0;
        const avgCycleTime = completedCount > 0 ? totalCycleTime / completedCount : 0;
        const avgProcessingTime = completedCount > 0 ? totalProcessingTime / completedCount : 0;
        const avgWaitTime = completedCount > 0 ? totalWaitTime / completedCount : 0;
        const flowEfficiency = avgCycleTime > 0 ? avgProcessingTime / avgCycleTime : 0;
        const totalTime = this.currentInterval * this.intervalLength;
        const throughput = totalTime > 0 ? completedCount / (totalTime / 3600) : 0;
        let avgWIP;
        let maxWIP;
        let minWIP;
        let wipByInterval;
        if (this.wipHistory.length > 0) {
            const warmupIntervals = this.config.warmup;
            const mainSimWIP = this.wipHistory.filter(h => h.interval >= warmupIntervals);
            if (mainSimWIP.length > 0) {
                const wipValues = mainSimWIP.map(h => h.wip);
                avgWIP = wipValues.reduce((sum, w) => sum + w, 0) / wipValues.length;
                maxWIP = Math.max(...wipValues);
                minWIP = Math.min(...wipValues);
                wipByInterval = mainSimWIP.map(h => ({
                    interval: h.interval - warmupIntervals,
                    wip: h.wip
                }));
            }
        }
        const metrics = {
            entitiesCreated: totalCreated,
            entitiesCompleted: completedCount,
            entitiesInProcess: this.entityManager.getInProcessEntities().length,
            currentWIP: this.wipHistory.length > 0 ? this.wipHistory[this.wipHistory.length - 1].wip : 0,
            avgLeadTime,
            avgCycleTime,
            avgProcessingTime,
            avgWaitTime,
            flowEfficiency,
            throughput,
            avgWIP,
            maxWIP,
            minWIP,
            wipByInterval,
        };
        return {
            timestamp: new Date().toISOString(),
            interval: this.currentInterval,
            time: this.currentInterval * this.intervalLength,
            state: this.state,
            speed: this.speed,
            entities: this.entityManager.snapshot(),
            nodes: this.nodeManager.snapshot(),
            resources: this.resourceManager.snapshot(),
            metrics,
        };
    }
    async waitIfPaused() {
        while (this.paused && !this.stopped) {
            await this.delay(100);
        }
    }
    async waitForNextTick() {
        if (this.speed >= 100) {
            return;
        }
        const baseDelay = 16;
        const delay = baseDelay / this.speed;
        await this.delay(delay);
    }
    delay(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
    pause() {
        if (this.state === 'running') {
            this.paused = true;
            this.state = 'paused';
            this.events.emit('pause').catch(() => {
            });
        }
    }
    resume() {
        if (this.state === 'paused') {
            this.paused = false;
            this.state = 'running';
            this.events.emit('resume').catch(() => {
            });
        }
    }
    stop() {
        this.stopped = true;
        this.paused = false;
        this.state = 'stopped';
        this.events.emit('stop').catch(() => {
        });
    }
    setSpeed(speed) {
        if (speed < 0.1 || speed > 100) {
            throw new Error('Speed must be between 0.1 and 100');
        }
        this.speed = speed;
    }
    getState() {
        return this.state;
    }
    getCurrentInterval() {
        return this.currentInterval;
    }
    isRunning() {
        return this.state === 'running';
    }
    isPaused() {
        return this.state === 'paused';
    }
    isCompleted() {
        return this.state === 'completed';
    }
}
