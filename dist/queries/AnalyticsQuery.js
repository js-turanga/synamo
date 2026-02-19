export class AnalyticsQuery {
    _timeRange;
    _filters = [];
    _groupByKeys;
    _aggregations;
    _percentilesConfig;
    _includeDistribution = false;
    _includeRawEntities = false;
    _metrics;
    timeRange(start, end) {
        this._timeRange = [start, end];
        return this;
    }
    filter(predicate) {
        this._filters.push(predicate);
        return this;
    }
    metrics(...metricNames) {
        this._metrics = metricNames;
        return this;
    }
    groupBy(...keys) {
        this._groupByKeys = keys;
        return this;
    }
    aggregate(config) {
        this._aggregations = config;
        return this;
    }
    percentiles(values) {
        this._percentilesConfig = values;
        return this;
    }
    includeDistribution() {
        this._includeDistribution = true;
        return this;
    }
    includeRawEntities() {
        this._includeRawEntities = true;
        return this;
    }
    async execute(simulation) {
        const startTime = Date.now();
        let entities = simulation.getCompletedEntities?.() || [];
        if (this._timeRange) {
            const [start, end] = this._timeRange;
            entities = entities.filter((entity) => entity.stats?.completedAt !== undefined &&
                entity.stats.completedAt >= start &&
                entity.stats.completedAt <= end);
        }
        for (const filter of this._filters) {
            entities = entities.filter(filter);
        }
        return this.analyzeEntities(entities, Date.now() - startTime);
    }
    async executeOnSnapshot(snapshot) {
        const startTime = Date.now();
        let entities = [...snapshot.entities];
        for (const filter of this._filters) {
            entities = entities.filter(filter);
        }
        return this.analyzeEntities(entities, Date.now() - startTime);
    }
    async executeOnEntities(entities) {
        const startTime = Date.now();
        let filteredEntities = [...entities];
        for (const filter of this._filters) {
            filteredEntities = filteredEntities.filter(filter);
        }
        return this.analyzeEntities(filteredEntities, Date.now() - startTime);
    }
    analyzeEntities(entities, executionTime) {
        const result = {
            overall: {},
            metadata: {
                entityCount: entities.length,
                executionTime
            }
        };
        if (entities.length === 0) {
            return result;
        }
        if (this._aggregations) {
            result.overall = this.computeAggregations(entities, this._aggregations);
        }
        if (this._groupByKeys && this._groupByKeys.length > 0) {
            result.groups = this.computeGroupedAggregations(entities);
            result.metadata.groupCount = result.groups.length;
        }
        if (this._percentilesConfig && this._metrics) {
            result.percentiles = {};
            for (const metric of this._metrics) {
                const values = entities
                    .map(e => this.getMetricValue(e, metric))
                    .filter(v => typeof v === 'number')
                    .sort((a, b) => a - b);
                if (values.length > 0) {
                    const percentileResult = {};
                    for (const p of this._percentilesConfig) {
                        const index = Math.ceil((values.length * p) / 100) - 1;
                        const safeIndex = Math.max(0, Math.min(index, values.length - 1));
                        percentileResult[String(p)] = values[safeIndex];
                    }
                    result.percentiles[metric] = percentileResult;
                }
            }
        }
        if (this._includeDistribution && this._metrics) {
            result.distribution = {};
            for (const metric of this._metrics) {
                const values = entities.map(e => this.getMetricValue(e, metric));
                result.distribution[metric] = values;
            }
        }
        if (this._includeRawEntities) {
            result.entities = entities;
        }
        return result;
    }
    computeAggregations(entities, config) {
        const result = {};
        for (const [metric, aggTypes] of Object.entries(config)) {
            const types = Array.isArray(aggTypes) ? aggTypes : [aggTypes];
            for (const aggType of types) {
                const key = types.length > 1 ? `${metric}.${aggType}` : metric;
                if (aggType === 'count') {
                    result[key] = entities.length;
                }
                else {
                    const values = entities
                        .map(entity => this.getMetricValue(entity, metric))
                        .filter(v => typeof v === 'number');
                    if (values.length > 0) {
                        result[key] = this.applyAggregation(values, aggType);
                    }
                }
            }
        }
        return result;
    }
    computeGroupedAggregations(entities) {
        if (!this._groupByKeys || this._groupByKeys.length === 0) {
            return [];
        }
        const groups = new Map();
        for (const entity of entities) {
            const groupKey = this._groupByKeys
                .map(key => this.getMetricValue(entity, key))
                .join('|');
            if (!groups.has(groupKey)) {
                groups.set(groupKey, []);
            }
            groups.get(groupKey).push(entity);
        }
        const results = [];
        for (const [groupKey, groupEntities] of groups) {
            const groupValues = groupKey.split('|');
            const result = {};
            this._groupByKeys.forEach((key, idx) => {
                result[key] = groupValues[idx];
            });
            if (this._aggregations) {
                const aggs = this.computeAggregations(groupEntities, this._aggregations);
                Object.assign(result, aggs);
            }
            results.push(result);
        }
        return results;
    }
    getMetricValue(entity, path) {
        const statsMetrics = [
            'cycleTime', 'leadTime', 'processingTime', 'waitTime',
            'transportTime', 'reworkTime', 'completedAt', 'createdAt',
            'firstEnteredAt', 'suspendCount', 'suspendTime', 'resumeCount', 'resumeTime'
        ];
        const calculatedMetrics = ['flowEfficiency'];
        if (statsMetrics.includes(path) && entity.stats?.[path] !== undefined) {
            return entity.stats[path];
        }
        if (calculatedMetrics.includes(path) && entity[path] !== undefined) {
            return entity[path];
        }
        const parts = path.split('.');
        let current = entity;
        for (const part of parts) {
            if (current == null)
                return undefined;
            current = current[part];
        }
        return current;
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
            case 'count':
                return values.length;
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
            default:
                throw new Error(`Unknown aggregation type: ${type}`);
        }
    }
    clone() {
        const clone = new AnalyticsQuery();
        clone._timeRange = this._timeRange;
        clone._filters = [...this._filters];
        clone._groupByKeys = this._groupByKeys ? [...this._groupByKeys] : undefined;
        clone._aggregations = this._aggregations ? { ...this._aggregations } : undefined;
        clone._percentilesConfig = this._percentilesConfig ? [...this._percentilesConfig] : undefined;
        clone._includeDistribution = this._includeDistribution;
        clone._includeRawEntities = this._includeRawEntities;
        clone._metrics = this._metrics ? [...this._metrics] : undefined;
        return clone;
    }
}
