export class SnapshotManager {
    simulation;
    intervals;
    snapshots;
    listenerCleanup;
    constructor(simulation) {
        this.simulation = simulation;
        this.intervals = new Map();
        this.snapshots = [];
    }
    async capture(time, filter) {
        const filterTime = time ?? this.simulation.currentTime ?? Infinity;
        const snapshotTime = time ?? this.simulation.currentTime;
        const allEntities = this.getCompletedEntities();
        let entities = allEntities.filter(entity => entity.stats?.completedAt !== undefined && entity.stats.completedAt <= filterTime);
        if (filter?.filter) {
            entities = entities.filter(filter.filter);
        }
        const snapshot = {
            time: snapshotTime,
            entities: entities,
        };
        if (filter?.includeResources) {
            snapshot.resources = this.captureResourceStates();
        }
        if (filter?.includeMetrics) {
            snapshot.metrics = this.captureMetrics();
        }
        if (filter?.metadata) {
            snapshot.metadata = filter.metadata;
        }
        this.snapshots.push(snapshot);
        return snapshot;
    }
    async captureRange(startTime, endTime, filter) {
        const allEntities = this.getCompletedEntities();
        let entities = allEntities.filter(entity => entity.stats?.completedAt !== undefined &&
            entity.stats.completedAt >= startTime &&
            entity.stats.completedAt <= endTime);
        if (filter?.filter) {
            entities = entities.filter(filter.filter);
        }
        const snapshot = {
            time: endTime,
            timeRange: [startTime, endTime],
            entities: entities,
        };
        if (filter?.includeResources) {
            snapshot.resources = this.captureResourceStates();
        }
        if (filter?.includeMetrics) {
            snapshot.metrics = this.captureMetrics();
        }
        if (filter?.metadata) {
            snapshot.metadata = filter.metadata;
        }
        this.snapshots.push(snapshot);
        return snapshot;
    }
    onInterval(interval, callback, config) {
        const id = `interval_${Date.now()}_${Math.random().toString(36).substring(7)}`;
        const fullConfig = {
            interval,
            offset: config?.offset ?? 0,
            filter: config?.filter,
            includeResources: config?.includeResources ?? false,
            includeMetrics: config?.includeMetrics ?? true,
        };
        this.intervals.set(id, {
            config: fullConfig,
            callback
        });
        this.scheduleInterval(id, fullConfig, callback);
        return id;
    }
    scheduleInterval(id, config, callback) {
        let nextTime = config.offset;
        const listener = async (snapshot) => {
            const currentTime = snapshot.time;
            if (currentTime >= nextTime) {
                const capturedSnapshot = await this.capture(currentTime, {
                    filter: config.filter,
                    includeResources: config.includeResources,
                    includeMetrics: config.includeMetrics,
                });
                try {
                    const result = callback(capturedSnapshot);
                    if (result instanceof Promise) {
                        await result;
                    }
                }
                catch (error) {
                    console.error(`Error in interval callback ${id}:`, error);
                }
                while (nextTime <= currentTime) {
                    nextTime += config.interval;
                }
            }
        };
        this.simulation.on('interval', listener);
        if (!this.listenerCleanup) {
            this.listenerCleanup = () => {
            };
        }
    }
    removeInterval(id) {
        return this.intervals.delete(id);
    }
    getSnapshots() {
        return [...this.snapshots];
    }
    getSnapshotsInRange(startTime, endTime) {
        return this.snapshots.filter(s => s.time >= startTime && s.time <= endTime);
    }
    clearSnapshots() {
        this.snapshots = [];
    }
    getCompletedEntities() {
        return this.simulation.getCompletedEntities?.() || [];
    }
    captureResourceStates() {
        return this.simulation.getResources?.() || [];
    }
    captureMetrics() {
        return {
            currentTime: this.simulation.currentTime,
            completedEntities: this.getCompletedEntities().length,
        };
    }
    getStatistics() {
        const times = this.snapshots.map(s => s.time);
        return {
            snapshotCount: this.snapshots.length,
            intervalCount: this.intervals.size,
            timeRange: times.length > 0
                ? [Math.min(...times), Math.max(...times)]
                : null
        };
    }
    destroy() {
        this.intervals.clear();
        this.snapshots = [];
        if (this.listenerCleanup) {
            this.listenerCleanup();
            this.listenerCleanup = undefined;
        }
    }
}
