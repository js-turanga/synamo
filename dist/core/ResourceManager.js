import { validatePositive, validateId } from '../utils/validation.js';
export class ResourceManager {
    resources = new Map();
    allocations = new Map();
    utilizationHistory = new Map();
    contentionCount = new Map();
    processedIntervals = new Map();
    addResource(config) {
        validateId(config.id);
        validatePositive(config.count, 'Resource count');
        const resource = {
            id: config.id,
            name: config.name,
            type: config.type,
            count: config.count,
            availability: config.availability,
            unavailable: config.unavailable ?? [],
            blocked: config.blocked ?? [],
        };
        this.resources.set(resource.id, resource);
        this.allocations.set(resource.id, []);
        this.utilizationHistory.set(resource.id, []);
        this.contentionCount.set(resource.id, 0);
    }
    getResource(id) {
        return this.resources.get(id);
    }
    getAvailableCapacity(resourceIds, interval, currentTime) {
        let totalCapacity = 0;
        for (const resourceId of resourceIds) {
            const resource = this.resources.get(resourceId);
            if (!resource) {
                continue;
            }
            let capacity = resource.count * interval;
            const availFactor = this.getAvailabilityFactor(resource, currentTime);
            capacity *= availFactor;
            const unavailFactor = this.getUnavailableFactor(resource, currentTime);
            capacity *= 1 - unavailFactor;
            const blockedFactor = this.getBlockedFactor(resource, currentTime);
            capacity *= 1 - blockedFactor;
            const sharedUsage = this.getSharedUsage(resourceId);
            capacity -= sharedUsage;
            totalCapacity += Math.max(0, capacity);
        }
        return totalCapacity;
    }
    allocate(resourceIds, processorId, complexity, interval) {
        for (const resourceId of resourceIds) {
            const allocations = this.allocations.get(resourceId) ?? [];
            allocations.push({
                processorId,
                entityComplexity: complexity,
                interval,
                timestamp: Date.now(),
            });
            this.allocations.set(resourceId, allocations);
        }
    }
    clearAllocations(interval) {
        for (const [resourceId, allocations] of this.allocations) {
            const filtered = allocations.filter((a) => a.interval !== interval);
            this.allocations.set(resourceId, filtered);
        }
    }
    updateUtilization(interval, intervalLength) {
        for (const [resourceId, resource] of this.resources) {
            const processed = this.processedIntervals.get(resourceId) ?? new Set();
            if (processed.has(interval)) {
                continue;
            }
            const totalCapacity = resource.count * intervalLength;
            const allocations = this.allocations.get(resourceId) ?? [];
            const currentIntervalAllocations = allocations.filter((a) => a.interval === interval);
            const usedCapacity = currentIntervalAllocations.reduce((sum, a) => sum + a.entityComplexity, 0);
            const utilization = totalCapacity > 0 ? Math.min(1, usedCapacity / totalCapacity) : 0;
            const history = this.utilizationHistory.get(resourceId) ?? [];
            history.push(utilization);
            this.utilizationHistory.set(resourceId, history);
            if (utilization >= 1.0) {
                const count = this.contentionCount.get(resourceId) ?? 0;
                this.contentionCount.set(resourceId, count + 1);
            }
            processed.add(interval);
            this.processedIntervals.set(resourceId, processed);
        }
    }
    getSharedUsage(resourceId) {
        const allocations = this.allocations.get(resourceId) ?? [];
        return allocations.reduce((sum, a) => sum + a.entityComplexity, 0);
    }
    getAvailabilityFactor(resource, currentTime) {
        if (!resource.availability || resource.availability.length === 0) {
            return 1;
        }
        return 1;
    }
    getUnavailableFactor(resource, currentTime) {
        if (resource.unavailable.length === 0) {
            return 0;
        }
        return 0;
    }
    getBlockedFactor(resource, currentTime) {
        if (resource.blocked.length === 0) {
            return 0;
        }
        return 0;
    }
    getAverageUtilization(resourceId) {
        const history = this.utilizationHistory.get(resourceId) ?? [];
        if (history.length === 0) {
            return 0;
        }
        const sum = history.reduce((acc, val) => acc + val, 0);
        return sum / history.length;
    }
    getPeakUtilization(resourceId) {
        const history = this.utilizationHistory.get(resourceId) ?? [];
        if (history.length === 0) {
            return 0;
        }
        return Math.max(...history);
    }
    getContentionCount(resourceId) {
        return this.contentionCount.get(resourceId) ?? 0;
    }
    getUtilizationDistribution(resourceId) {
        const history = this.utilizationHistory.get(resourceId) ?? [];
        if (history.length === 0) {
            return { idle: 0, normal: 0, critical: 0, overload: 0 };
        }
        const distribution = {
            idle: 0,
            normal: 0,
            critical: 0,
            overload: 0,
        };
        for (const util of history) {
            if (util < 0.5) {
                distribution.idle++;
            }
            else if (util < 0.75) {
                distribution.normal++;
            }
            else if (util < 0.85) {
                distribution.critical++;
            }
            else {
                distribution.overload++;
            }
        }
        const total = history.length;
        return {
            idle: distribution.idle / total,
            normal: distribution.normal / total,
            critical: distribution.critical / total,
            overload: distribution.overload / total,
        };
    }
    snapshot() {
        return Array.from(this.resources.values()).map((resource) => ({
            id: resource.id,
            name: resource.name,
            type: resource.type,
            count: resource.count,
            utilization: this.getAverageUtilization(resource.id),
            allocations: [...(this.allocations.get(resource.id) ?? [])],
            metrics: {
                avgUtilization: this.getAverageUtilization(resource.id),
                peakUtilization: this.getPeakUtilization(resource.id),
                idleTime: 0,
                contentionCount: this.getContentionCount(resource.id),
                utilizationDistribution: this.getUtilizationDistribution(resource.id),
            },
        }));
    }
    reset() {
        for (const resourceId of this.resources.keys()) {
            this.allocations.set(resourceId, []);
            this.utilizationHistory.set(resourceId, []);
            this.contentionCount.set(resourceId, 0);
            this.processedIntervals.set(resourceId, new Set());
        }
    }
    getAllResourceIds() {
        return Array.from(this.resources.keys());
    }
}
