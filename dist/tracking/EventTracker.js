export class EventTracker {
    simulation;
    config;
    events;
    unsubscribers;
    constructor(simulation, config) {
        this.simulation = simulation;
        this.config = config;
        this.events = new Map();
        this.unsubscribers = [];
        this.setupEventListeners();
    }
    setupEventListeners() {
        for (const [eventType, eventConfig] of Object.entries(this.config)) {
            this.events.set(eventType, []);
            const listener = (event) => {
                if (eventConfig.filter && !eventConfig.filter(event)) {
                    return;
                }
                const trackedEvent = {
                    eventType,
                    timestamp: event.timestamp || this.simulation.currentTime,
                    data: this.extractEventData(event, eventConfig)
                };
                this.events.get(eventType).push(trackedEvent);
            };
            this.simulation.on(eventType, listener);
            this.unsubscribers.push(() => {
                this.simulation.off(eventType, listener);
            });
        }
    }
    extractEventData(event, config) {
        const data = {};
        if (config.attributes) {
            for (const attr of config.attributes) {
                let value = this.getNestedValue(event, attr);
                if (value === undefined && event.entity) {
                    value = this.getNestedValue(event.entity, attr);
                }
                if (value !== undefined) {
                    data[attr] = value;
                }
            }
        }
        if (config.metrics) {
            for (const metric of config.metrics) {
                const value = this.calculateMetric(event, metric);
                if (value !== undefined) {
                    data[metric] = value;
                }
            }
        }
        if (config.custom) {
            const customData = config.custom(event);
            Object.assign(data, customData);
        }
        return data;
    }
    getNestedValue(obj, path) {
        const parts = path.split('.');
        let current = obj;
        for (const part of parts) {
            if (current == null)
                return undefined;
            current = current[part];
        }
        return current;
    }
    calculateMetric(event, metric) {
        const entity = event.entity || event.item;
        if (!entity)
            return undefined;
        switch (metric) {
            case 'cycleTime':
                return entity.stats?.cycleTime;
            case 'leadTime':
                return entity.stats?.leadTime;
            case 'queueTime':
                return entity.stats?.queueTime;
            case 'processingTime':
                return entity.stats?.processingTime;
            case 'waitTime':
                return entity.stats?.waitTime;
            case 'valueAddTime':
                return entity.stats?.valueAddTime;
            default:
                return entity.stats?.[metric] ?? entity[metric];
        }
    }
    getEvents(eventType) {
        return [...(this.events.get(eventType) || [])];
    }
    getData(eventType) {
        const events = this.getEvents(eventType);
        return events.map(e => e.data);
    }
    groupBy(eventType, attribute, aggregations) {
        const data = this.getData(eventType);
        if (data.length === 0) {
            return [];
        }
        const groups = new Map();
        for (const item of data) {
            const key = item[attribute];
            if (key === undefined)
                continue;
            if (!groups.has(key)) {
                groups.set(key, []);
            }
            groups.get(key).push(item);
        }
        const results = [];
        for (const [key, items] of groups.entries()) {
            const result = { [attribute]: key };
            if (aggregations) {
                for (const [metric, aggType] of Object.entries(aggregations)) {
                    if (aggType === 'count') {
                        result[metric] = items.length;
                    }
                    else {
                        const values = items
                            .map(item => item[metric])
                            .filter(v => typeof v === 'number');
                        if (values.length > 0) {
                            result[metric] = this.applyAggregation(values, aggType);
                        }
                    }
                }
            }
            else {
                result.items = items;
                result.count = items.length;
            }
            results.push(result);
        }
        return results;
    }
    applyAggregation(values, type) {
        switch (type) {
            case 'avg':
                return values.reduce((a, b) => a + b, 0) / values.length;
            case 'sum':
                return values.reduce((a, b) => a + b, 0);
            case 'min':
                return Math.min(...values);
            case 'max':
                return Math.max(...values);
            case 'median': {
                const sorted = [...values].sort((a, b) => a - b);
                const mid = Math.floor(sorted.length / 2);
                return sorted.length % 2 === 0
                    ? (sorted[mid - 1] + sorted[mid]) / 2
                    : sorted[mid];
            }
            case 'std': {
                const avg = values.reduce((a, b) => a + b, 0) / values.length;
                const squareDiffs = values.map(v => Math.pow(v - avg, 2));
                const avgSquareDiff = squareDiffs.reduce((a, b) => a + b, 0) / values.length;
                return Math.sqrt(avgSquareDiff);
            }
        }
    }
    getCount(eventType) {
        return this.getEvents(eventType).length;
    }
    getEventTypes() {
        return Array.from(this.events.keys());
    }
    clear(eventType) {
        if (eventType) {
            this.events.set(eventType, []);
        }
        else {
            for (const key of this.events.keys()) {
                this.events.set(key, []);
            }
        }
    }
    destroy() {
        for (const unsubscribe of this.unsubscribers) {
            unsubscribe();
        }
        this.unsubscribers = [];
        this.events.clear();
    }
    getStatistics() {
        const stats = {};
        for (const [eventType, events] of this.events.entries()) {
            if (events.length > 0) {
                stats[eventType] = {
                    count: events.length,
                    firstEvent: events[0].timestamp,
                    lastEvent: events[events.length - 1].timestamp
                };
            }
        }
        return stats;
    }
}
export class EventTrackerBuilder {
    config = {};
    simulation;
    forSimulation(sim) {
        this.simulation = sim;
        return this;
    }
    on(eventType) {
        return new EventConfigBuilder(this, eventType);
    }
    addEventConfig(eventType, config) {
        this.config[eventType] = config;
        return this;
    }
    build() {
        if (!this.simulation) {
            throw new Error('Simulation not specified. Call forSimulation() first.');
        }
        return new EventTracker(this.simulation, this.config);
    }
}
class EventConfigBuilder {
    parent;
    eventType;
    config = {};
    constructor(parent, eventType) {
        this.parent = parent;
        this.eventType = eventType;
    }
    trackAttributes(...attributes) {
        this.config.attributes = attributes;
        return this;
    }
    trackMetrics(...metrics) {
        this.config.metrics = metrics;
        return this;
    }
    transform(fn) {
        this.config.custom = fn;
        return this;
    }
    filter(fn) {
        this.config.filter = fn;
        return this;
    }
    on(eventType) {
        this.parent.addEventConfig(this.eventType, this.config);
        return this.parent.on(eventType);
    }
    build() {
        this.parent.addEventConfig(this.eventType, this.config);
        return this.parent.build();
    }
}
