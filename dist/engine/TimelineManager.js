export class TimelineManager {
    timeline = [];
    warmupSnapshots = [];
    config;
    currentIndex = 0;
    constructor(config) {
        this.config = config;
    }
    append(snapshot, isWarmup = false) {
        if (isWarmup) {
            this.warmupSnapshots.push(snapshot);
            return;
        }
        const compressed = this.compressSnapshot(snapshot);
        this.timeline.push(compressed);
        this.currentIndex = this.timeline.length - 1;
        this.pruneIfNeeded();
    }
    compressSnapshot(snapshot) {
        if (!this.config.compressionEnabled) {
            return { type: 'full', data: snapshot };
        }
        const shouldBeFull = this.timeline.length % 100 === 0;
        if (shouldBeFull || this.timeline.length === 0) {
            return { type: 'full', data: snapshot };
        }
        return { type: 'full', data: snapshot };
    }
    pruneIfNeeded() {
        if (this.timeline.length <= this.config.maxSnapshots) {
            return;
        }
        const toRemove = this.timeline.length - this.config.maxSnapshots;
        this.timeline.splice(0, toRemove);
        this.currentIndex = Math.max(0, this.currentIndex - toRemove);
    }
    getSnapshotAt(interval) {
        const index = this.timeline.findIndex((s) => s.data.interval === interval);
        if (index === -1) {
            return null;
        }
        return this.reconstructSnapshot(index);
    }
    getCurrentSnapshot() {
        if (this.timeline.length === 0) {
            return null;
        }
        return this.reconstructSnapshot(this.currentIndex);
    }
    seek(interval) {
        const index = this.timeline.findIndex((s) => s.data.interval === interval);
        if (index === -1) {
            return null;
        }
        this.currentIndex = index;
        return this.reconstructSnapshot(index);
    }
    rewind(steps = 1) {
        const newIndex = Math.max(0, this.currentIndex - steps);
        if (newIndex === this.currentIndex) {
            return this.getCurrentSnapshot();
        }
        this.currentIndex = newIndex;
        return this.reconstructSnapshot(newIndex);
    }
    fastForward(steps = 1) {
        const newIndex = Math.min(this.timeline.length - 1, this.currentIndex + steps);
        if (newIndex === this.currentIndex) {
            return this.getCurrentSnapshot();
        }
        this.currentIndex = newIndex;
        return this.reconstructSnapshot(newIndex);
    }
    reconstructSnapshot(index) {
        if (index < 0 || index >= this.timeline.length) {
            return null;
        }
        const compressed = this.timeline[index];
        if (compressed.type === 'full') {
            return compressed.data;
        }
        return compressed.data;
    }
    getAllSnapshots() {
        return this.timeline.map((_, index) => this.reconstructSnapshot(index)).filter(Boolean);
    }
    getWarmupSnapshots() {
        return [...this.warmupSnapshots];
    }
    length() {
        return this.timeline.length;
    }
    getCurrentIndex() {
        return this.currentIndex;
    }
    isAtEnd() {
        return this.currentIndex >= this.timeline.length - 1;
    }
    isAtStart() {
        return this.currentIndex <= 0;
    }
    export() {
        return {
            snapshots: [...this.timeline],
            warmup: [...this.warmupSnapshots],
            config: { ...this.config },
        };
    }
    clear() {
        this.timeline = [];
        this.warmupSnapshots = [];
        this.currentIndex = 0;
    }
    getStatistics() {
        const fullCount = this.timeline.filter((s) => s.type === 'full').length;
        const deltaCount = this.timeline.filter((s) => s.type === 'delta').length;
        return {
            totalSnapshots: this.timeline.length,
            warmupSnapshots: this.warmupSnapshots.length,
            fullSnapshots: fullCount,
            deltaSnapshots: deltaCount,
            currentIndex: this.currentIndex,
            compressionRatio: deltaCount > 0 ? deltaCount / this.timeline.length : 0,
        };
    }
}
