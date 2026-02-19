import { describe, it, expect, beforeEach } from 'vitest';
import { TimelineManager } from '../../src/engine/TimelineManager';
import type { Snapshot } from '../../src/types/snapshot';

describe('TimelineManager', () => {
  let timeline: TimelineManager;

  const createSnapshot = (interval: number): Snapshot => ({
    timestamp: new Date().toISOString(),
    interval,
    state: 'running',
    speed: 1.0,
    entities: [],
    nodes: [],
    resources: [],
    metrics: {
      entitiesCreated: 0,
      entitiesCompleted: 0,
      entitiesInProcess: 0,
      avgLeadTime: 0,
      avgCycleTime: 0,
      avgProcessingTime: 0,
      avgWaitTime: 0,
      flowEfficiency: 0,
      throughput: 0,
    },
  });

  beforeEach(() => {
    timeline = new TimelineManager({
      maxSnapshots: 1000,
      compressionEnabled: true,
      snapshotInterval: 1,
    });
  });

  describe('append', () => {
    it('should append snapshot to timeline', () => {
      timeline.append(createSnapshot(0));
      expect(timeline.length()).toBe(1);
    });

    it('should append warmup snapshots separately', () => {
      timeline.append(createSnapshot(0), true);
      timeline.append(createSnapshot(1), false);

      expect(timeline.length()).toBe(1); // Only non-warmup
      expect(timeline.getWarmupSnapshots()).toHaveLength(1);
    });

    it('should update current index', () => {
      timeline.append(createSnapshot(0));
      timeline.append(createSnapshot(1));

      expect(timeline.getCurrentIndex()).toBe(1);
    });
  });

  describe('getSnapshotAt', () => {
    beforeEach(() => {
      timeline.append(createSnapshot(0));
      timeline.append(createSnapshot(10));
      timeline.append(createSnapshot(20));
    });

    it('should get snapshot at specific interval', () => {
      const snapshot = timeline.getSnapshotAt(10);
      expect(snapshot?.interval).toBe(10);
    });

    it('should return null for non-existent interval', () => {
      const snapshot = timeline.getSnapshotAt(15);
      expect(snapshot).toBeNull();
    });
  });

  describe('getCurrentSnapshot', () => {
    it('should return null when empty', () => {
      expect(timeline.getCurrentSnapshot()).toBeNull();
    });

    it('should return latest snapshot', () => {
      timeline.append(createSnapshot(0));
      timeline.append(createSnapshot(10));

      const snapshot = timeline.getCurrentSnapshot();
      expect(snapshot?.interval).toBe(10);
    });
  });

  describe('seek', () => {
    beforeEach(() => {
      timeline.append(createSnapshot(0));
      timeline.append(createSnapshot(10));
      timeline.append(createSnapshot(20));
    });

    it('should seek to specific interval', () => {
      const snapshot = timeline.seek(10);
      expect(snapshot?.interval).toBe(10);
      expect(timeline.getCurrentIndex()).toBe(1);
    });

    it('should return null for non-existent interval', () => {
      const snapshot = timeline.seek(15);
      expect(snapshot).toBeNull();
    });
  });

  describe('rewind', () => {
    beforeEach(() => {
      timeline.append(createSnapshot(0));
      timeline.append(createSnapshot(10));
      timeline.append(createSnapshot(20));
    });

    it('should rewind by N steps', () => {
      timeline.seek(20); // Go to end
      const snapshot = timeline.rewind(1);

      expect(snapshot?.interval).toBe(10);
      expect(timeline.getCurrentIndex()).toBe(1);
    });

    it('should not rewind past start', () => {
      timeline.rewind(10);
      expect(timeline.getCurrentIndex()).toBe(0);
    });

    it('should default to 1 step', () => {
      timeline.seek(20);
      timeline.rewind();
      expect(timeline.getCurrentIndex()).toBe(1);
    });
  });

  describe('fastForward', () => {
    beforeEach(() => {
      timeline.append(createSnapshot(0));
      timeline.append(createSnapshot(10));
      timeline.append(createSnapshot(20));
      timeline.seek(0); // Reset to start for testing
    });

    it('should fast-forward by N steps', () => {
      const snapshot = timeline.fastForward(1);
      expect(snapshot?.interval).toBe(10);
      expect(timeline.getCurrentIndex()).toBe(1);
    });

    it('should not fast-forward past end', () => {
      timeline.fastForward(10);
      expect(timeline.getCurrentIndex()).toBe(2); // Last index
    });

    it('should default to 1 step', () => {
      timeline.fastForward();
      expect(timeline.getCurrentIndex()).toBe(1);
    });
  });

  describe('pruning', () => {
    it('should prune old snapshots when over limit', () => {
      const manager = new TimelineManager({
        maxSnapshots: 3,
        compressionEnabled: false,
      });

      manager.append(createSnapshot(0));
      manager.append(createSnapshot(1));
      manager.append(createSnapshot(2));
      manager.append(createSnapshot(3)); // Should trigger pruning

      expect(manager.length()).toBe(3);
    });
  });

  describe('navigation helpers', () => {
    beforeEach(() => {
      timeline.append(createSnapshot(0));
      timeline.append(createSnapshot(10));
      timeline.append(createSnapshot(20));
    });

    it('should check if at start', () => {
      expect(timeline.isAtStart()).toBe(false); // At end by default
      timeline.seek(0);
      expect(timeline.isAtStart()).toBe(true);
    });

    it('should check if at end', () => {
      expect(timeline.isAtEnd()).toBe(true);
      timeline.seek(0);
      expect(timeline.isAtEnd()).toBe(false);
    });
  });

  describe('export', () => {
    it('should export timeline', () => {
      timeline.append(createSnapshot(0));
      timeline.append(createSnapshot(10), true);

      const exported = timeline.export();

      expect(exported.snapshots).toHaveLength(1);
      expect(exported.warmup).toHaveLength(1);
      expect(exported.config).toBeDefined();
    });
  });

  describe('clear', () => {
    it('should clear all snapshots', () => {
      timeline.append(createSnapshot(0));
      timeline.append(createSnapshot(10), true);

      timeline.clear();

      expect(timeline.length()).toBe(0);
      expect(timeline.getWarmupSnapshots()).toHaveLength(0);
      expect(timeline.getCurrentIndex()).toBe(0);
    });
  });

  describe('getStatistics', () => {
    it('should return statistics', () => {
      timeline.append(createSnapshot(0));
      timeline.append(createSnapshot(10));
      timeline.append(createSnapshot(20), true);

      const stats = timeline.getStatistics();

      expect(stats.totalSnapshots).toBe(2);
      expect(stats.warmupSnapshots).toBe(1);
      expect(stats.fullSnapshots).toBeGreaterThan(0);
    });
  });
});
