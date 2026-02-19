export class MetricsObserver {
    simulation;
    listeners = new Map();
    thresholds = [];
    totalSteps = 0;
    lastThresholdValues = new Map();
    constructor(simulation) {
        this.simulation = simulation;
        this.setupListeners();
    }
    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
        return this;
    }
    off(event, callback) {
        if (!callback) {
            this.listeners.delete(event);
        }
        else {
            const callbacks = this.listeners.get(event);
            if (callbacks) {
                const index = callbacks.indexOf(callback);
                if (index !== -1) {
                    callbacks.splice(index, 1);
                }
            }
        }
        return this;
    }
    onThreshold(metric, value, condition, callback) {
        const config = { metric, value, condition };
        this.thresholds.push({ config, callback });
        this.on('interval', (data) => {
            this.checkThreshold(data, config, callback);
        });
        if (metric === 'wip') {
            this.on('wip:changed', (data) => {
                this.checkThreshold(data, config, callback);
            });
        }
        return this;
    }
    setupListeners() {
        if (this.simulation.on) {
            this.simulation.on('start', () => {
                const snapshot = this.simulation.getCurrentSnapshot?.();
                if (snapshot?.config) {
                    this.totalSteps = snapshot.config.steps || 0;
                }
            });
            this.simulation.on('entity.completed', (event) => {
                this.emit('entity.completed', this.createEventData({ entity: event.entity }));
            });
            this.simulation.on('interval', (snapshot) => {
                const data = this.createEventData();
                this.emit('interval', data);
                if (this.hasListeners('wip:changed')) {
                    this.emit('wip:changed', data);
                }
                if (this.hasListeners('throughput:updated')) {
                    this.emit('throughput:updated', data);
                }
            });
        }
    }
    createEventData(extra) {
        const snapshot = this.simulation.getCurrentSnapshot?.();
        if (!snapshot) {
            throw new Error('No simulation snapshot available');
        }
        const progress = this.totalSteps > 0
            ? (snapshot.interval / this.totalSteps) * 100
            : 0;
        return {
            time: snapshot.time || 0,
            interval: snapshot.interval || 0,
            progress,
            metrics: {
                entitiesCompleted: snapshot.metrics?.entitiesCompleted || 0,
                entitiesCreated: snapshot.metrics?.entitiesCreated || 0,
                entitiesInProcess: snapshot.metrics?.entitiesInProcess || 0,
                currentWIP: snapshot.metrics?.currentWIP || 0,
                throughput: snapshot.metrics?.throughput || 0,
                avgLeadTime: snapshot.metrics?.avgLeadTime || 0,
                avgCycleTime: snapshot.metrics?.avgCycleTime || 0,
                avgWIP: snapshot.metrics?.avgWIP,
                maxWIP: snapshot.metrics?.maxWIP,
                minWIP: snapshot.metrics?.minWIP,
                flowEfficiency: snapshot.metrics?.flowEfficiency || 0
            },
            ...extra
        };
    }
    emit(event, data) {
        const callbacks = this.listeners.get(event);
        if (callbacks) {
            callbacks.forEach(cb => {
                try {
                    cb(data);
                }
                catch (error) {
                    console.error(`Error in ${event} listener:`, error);
                }
            });
        }
    }
    hasListeners(event) {
        const callbacks = this.listeners.get(event);
        return callbacks !== undefined && callbacks.length > 0;
    }
    checkThreshold(data, config, callback) {
        const value = this.getMetricValue(data.metrics, config.metric);
        if (value === null)
            return;
        const lastValue = this.lastThresholdValues.get(config.metric);
        const conditionMet = this.evaluateCondition(value, config.value, config.condition);
        if (conditionMet) {
            if (lastValue === undefined || lastValue !== value) {
                this.emit('threshold:exceeded', {
                    ...data,
                    threshold: {
                        metric: config.metric,
                        value,
                        threshold: config.value
                    }
                });
                callback();
            }
        }
        this.lastThresholdValues.set(config.metric, value);
    }
    getMetricValue(metrics, metric) {
        switch (metric) {
            case 'wip':
            case 'currentWIP':
                return metrics.currentWIP;
            case 'throughput':
                return metrics.throughput;
            case 'avgLeadTime':
                return metrics.avgLeadTime;
            case 'avgCycleTime':
                return metrics.avgCycleTime;
            case 'avgWIP':
                return metrics.avgWIP ?? null;
            case 'flowEfficiency':
                return metrics.flowEfficiency;
            default:
                return null;
        }
    }
    evaluateCondition(value, threshold, condition) {
        switch (condition) {
            case 'gt':
                return value > threshold;
            case 'gte':
                return value >= threshold;
            case 'lt':
                return value < threshold;
            case 'lte':
                return value <= threshold;
            case 'eq':
                return value === threshold;
            default:
                return false;
        }
    }
    clear() {
        this.listeners.clear();
        this.thresholds = [];
        this.lastThresholdValues.clear();
    }
    getCurrentMetrics() {
        try {
            return this.createEventData();
        }
        catch {
            return null;
        }
    }
    getListenerCount() {
        let count = 0;
        for (const callbacks of this.listeners.values()) {
            count += callbacks.length;
        }
        return count;
    }
    getThresholdCount() {
        return this.thresholds.length;
    }
}
