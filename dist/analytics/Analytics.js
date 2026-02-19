export class Analytics {
    static percentiles(items, metric, percentiles = [50, 75, 95]) {
        if (items.length === 0)
            return {};
        const values = items
            .map(i => i[metric])
            .filter(v => v !== undefined && v !== null && !isNaN(v))
            .sort((a, b) => a - b);
        if (values.length === 0)
            return {};
        const result = {};
        for (const p of percentiles) {
            const index = Math.ceil((values.length * p) / 100) - 1;
            const safeIndex = Math.max(0, Math.min(index, values.length - 1));
            result[`p${p}`] = values[safeIndex];
        }
        return result;
    }
    static groupBy(items, groupKey, aggregations) {
        const groups = {};
        for (const item of items) {
            const key = String(item[groupKey]);
            if (!groups[key])
                groups[key] = [];
            groups[key].push(item);
        }
        const result = {};
        for (const [key, groupItems] of Object.entries(groups)) {
            result[key] = {};
            for (const [metric, aggType] of Object.entries(aggregations)) {
                if (aggType === 'count') {
                    result[key][metric] = groupItems.length;
                }
                else {
                    const values = groupItems
                        .map(i => i[metric])
                        .filter(v => v !== undefined && v !== null && !isNaN(v));
                    if (values.length > 0) {
                        result[key][metric] = this.aggregate(values, aggType);
                    }
                    else {
                        result[key][metric] = 0;
                    }
                }
            }
        }
        return result;
    }
    static compareGroups(items, groupKey, metric, includeMinMax = false) {
        const groups = this.groupBy(items, groupKey, {
            [metric]: 'avg',
            count: 'count',
            ...(includeMinMax ? {
                [`${String(metric)}_min`]: 'min',
                [`${String(metric)}_max`]: 'max'
            } : {})
        });
        const result = {};
        for (const [key, values] of Object.entries(groups)) {
            result[key] = {
                avg: values[metric],
                count: values.count,
                ...(includeMinMax ? {
                    min: values[`${String(metric)}_min`],
                    max: values[`${String(metric)}_max`]
                } : {})
            };
        }
        return result;
    }
    static distribution(items, key) {
        const total = items.length;
        if (total === 0)
            return {};
        const counts = {};
        for (const item of items) {
            const value = String(item[key]);
            counts[value] = (counts[value] || 0) + 1;
        }
        const result = {};
        for (const [value, count] of Object.entries(counts)) {
            result[value] = {
                count,
                percentage: (count / total) * 100
            };
        }
        return result;
    }
    static statistics(items, metric) {
        const values = items
            .map(i => i[metric])
            .filter(v => v !== undefined && v !== null && !isNaN(v));
        if (values.length === 0)
            return null;
        const sorted = [...values].sort((a, b) => a - b);
        const avg = this.aggregate(values, 'avg');
        const median = sorted[Math.floor(sorted.length / 2)];
        const variance = values.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0) / values.length;
        const std = Math.sqrt(variance);
        return {
            avg,
            min: Math.min(...values),
            max: Math.max(...values),
            median,
            std,
            count: values.length
        };
    }
    static aggregate(values, type) {
        if (values.length === 0)
            return 0;
        switch (type) {
            case 'avg':
                return values.reduce((sum, v) => sum + v, 0) / values.length;
            case 'sum':
                return values.reduce((sum, v) => sum + v, 0);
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
                const avg = this.aggregate(values, 'avg');
                const variance = values.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0) / values.length;
                return Math.sqrt(variance);
            }
            default:
                return 0;
        }
    }
    static sortGrouped(grouped, metric, order = 'desc') {
        const entries = Object.entries(grouped);
        entries.sort((a, b) => {
            const aVal = a[1][metric] || 0;
            const bVal = b[1][metric] || 0;
            return order === 'asc' ? aVal - bVal : bVal - aVal;
        });
        return Object.fromEntries(entries);
    }
    static filterByMinCount(grouped, minCount = 1) {
        return Object.fromEntries(Object.entries(grouped).filter(([_, values]) => (values.count || 0) >= minCount));
    }
}
