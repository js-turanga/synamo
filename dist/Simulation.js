import { EntityManager } from './core/EntityManager.js';
import { NodeManager } from './core/NodeManager.js';
import { ResourceManager } from './core/ResourceManager.js';
import { FlowRouter } from './core/FlowRouter.js';
import { DistributionSampler } from './core/DistributionSampler.js';
import { EventEmitter } from './engine/EventEmitter.js';
import { TimelineManager } from './engine/TimelineManager.js';
import { SimulationEngine } from './engine/SimulationEngine.js';
import { parseTime } from './utils/time.js';
export class Simulation {
    config;
    entityManager;
    nodeManager;
    resourceManager;
    flowRouter;
    sampler;
    events;
    timeline;
    engine;
    executionGenerator;
    constructor(config) {
        this.config = this.normalizeConfig(config);
        this.entityManager = new EntityManager();
        this.nodeManager = new NodeManager();
        this.resourceManager = new ResourceManager();
        this.flowRouter = new FlowRouter();
        this.sampler = new DistributionSampler(config.seed);
        this.entityManager.setDistributionSampler(this.sampler);
        this.events = new EventEmitter();
        this.timeline = new TimelineManager({
            maxSnapshots: 10000,
            compressionEnabled: true,
            snapshotInterval: 1,
        });
    }
    normalizeConfig(config) {
        const intervalLength = typeof config.interval === 'string'
            ? parseTime(config.interval)
            : config.interval;
        let steps;
        if (typeof config.steps === 'string') {
            const stepsDuration = parseTime(config.steps);
            steps = Math.ceil(stepsDuration / intervalLength);
        }
        else {
            steps = config.steps;
        }
        let warmup;
        if (typeof config.warmup === 'string') {
            const warmupDuration = parseTime(config.warmup);
            warmup = Math.ceil(warmupDuration / intervalLength);
        }
        else {
            warmup = config.warmup;
        }
        return {
            ...config,
            interval: intervalLength,
            steps,
            warmup,
        };
    }
    addEntity(config) {
        this.entityManager.addEntityType(config);
    }
    addEntities(configs) {
        for (const config of configs) {
            this.addEntity(config);
        }
    }
    addNode(config) {
        this.nodeManager.addNode(config);
    }
    addNodes(configs) {
        for (const config of configs) {
            this.addNode(config);
        }
    }
    addResource(config) {
        this.resourceManager.addResource(config);
    }
    addResources(configs) {
        for (const config of configs) {
            this.addResource(config);
        }
    }
    addFlow(config) {
        this.flowRouter.addFlow(config);
    }
    addFlows(configs) {
        for (const config of configs) {
            this.addFlow(config);
        }
    }
    validate() {
        const cycleCheck = this.flowRouter.validateNoCycles();
        return {
            valid: cycleCheck.valid,
            errors: cycleCheck.errors,
        };
    }
    async start() {
        if (this.engine) {
            throw new Error('Simulation already started');
        }
        this.engine = new SimulationEngine(this.config, this.events, this.timeline, this.entityManager, this.nodeManager, this.resourceManager, this.flowRouter);
        this.executionGenerator = this.engine.executeStepByStep();
        await this.executionGenerator.next();
    }
    pause() {
        if (!this.engine) {
            throw new Error('Simulation not started');
        }
        this.engine.pause();
    }
    resume() {
        if (!this.engine) {
            throw new Error('Simulation not started');
        }
        this.engine.resume();
    }
    stop() {
        if (!this.engine) {
            throw new Error('Simulation not started');
        }
        this.engine.stop();
    }
    setSpeed(speed) {
        if (!this.engine) {
            throw new Error('Simulation not started');
        }
        this.engine.setSpeed(speed);
    }
    async step() {
        if (!this.executionGenerator) {
            throw new Error('Simulation not started');
        }
        const result = await this.executionGenerator.next();
        return result.done ? null : result.value;
    }
    async run() {
        if (!this.executionGenerator) {
            await this.start();
        }
        let lastSnapshot = null;
        while (this.executionGenerator) {
            const result = await this.executionGenerator.next();
            if (result.done) {
                break;
            }
            lastSnapshot = result.value;
        }
        return lastSnapshot;
    }
    seek(interval) {
        return this.timeline.seek(interval);
    }
    rewind(steps = 1) {
        return this.timeline.rewind(steps);
    }
    fastForward(steps = 1) {
        return this.timeline.fastForward(steps);
    }
    getCurrentSnapshot() {
        return this.timeline.getCurrentSnapshot();
    }
    on(event, listener) {
        this.events.on(event, listener);
    }
    off(event, listener) {
        this.events.off(event, listener);
    }
    observe(callback) {
        this.on('interval', (data) => {
            if (data && typeof data === 'object' && 'interval' in data) {
                callback(data);
            }
        });
    }
    onInterval(callback) {
        this.on('interval', callback);
    }
    getState() {
        return this.engine?.getState() ?? 'idle';
    }
    getCurrentInterval() {
        return this.engine?.getCurrentInterval() ?? 0;
    }
    getTimelineStats() {
        return this.timeline.getStatistics();
    }
    getEntityStats() {
        return this.entityManager.getStatistics();
    }
    getCompletedEntities() {
        return this.entityManager.getCompletedEntities();
    }
    getAllEntities() {
        return this.entityManager.getAllEntities();
    }
    async query(query) {
        return query.execute(this);
    }
    exportTimeline() {
        return this.timeline.export();
    }
    reset() {
        this.engine = undefined;
        this.executionGenerator = undefined;
        this.entityManager.reset();
        this.nodeManager.reset();
        this.resourceManager.reset();
        this.flowRouter.clear();
        this.timeline.clear();
        this.events.removeAllListeners();
    }
}
