/**
 * Tests for SnapshotManager
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { Simulation } from '../../src/Simulation';
import { SnapshotManager } from '../../src/snapshots/SnapshotManager';

describe('SnapshotManager', () => {
  let sim: Simulation;

  beforeEach(() => {
    sim = new Simulation({
      id: 'test',
      name: 'Test',
      interval: 60,
      steps: 10,
      warmup: 0,
      start: { day: 'Monday', time: '09:00' },
      seed: 12345
    });

    // Node/Flow/Resource model - THE INTENDED API
    sim.addResource({ id: 'r1', name: 'Resource', type: 'human', count: 1 });
    sim.addNode({ id: 'start', name: 'Start', type: 'entry' });
    sim.addNode({ 
      id: 'process', 
      name: 'Process', 
      type: 'atomic',
      processor: { resourceIds: ['r1'] }
    });
    sim.addNode({ id: 'end', name: 'End', type: 'exit' });
    sim.addFlow({ id: 'f1', from: 'start', to: 'process' });
    sim.addFlow({ id: 'f2', from: 'process', to: 'end' });
    sim.addEntity({
      type: 'Customer',
      count: 10,
      arrivalDistribution: { type: 'uniform', value: 1 },
      complexity: 1
    });
  });

  describe('Point-in-time Snapshots', () => {
    it('should capture snapshot at current time', async () => {
      const snapshots = new SnapshotManager(sim);
      
      await sim.run(50);
      
      const snapshot = await snapshots.capture();
      
      expect(snapshot).toBeDefined();
      expect(snapshot.time).toBe(sim.currentTime);
      expect(snapshot.entities).toBeDefined();
      expect(Array.isArray(snapshot.entities)).toBe(true);
    });

    it('should capture snapshot at specific time', async () => {
      const snapshots = new SnapshotManager(sim);
      
      await sim.run(100);
      
      const snapshot = await snapshots.capture(50);
      
      expect(snapshot.time).toBe(50);
      // Should only include entities completed by time 50
      snapshot.entities.forEach(entity => {
        if (entity.completedAt) {
          expect(entity.completedAt).toBeLessThanOrEqual(50);
        }
      });
    });

    it('should include resources when requested', async () => {
      const snapshots = new SnapshotManager(sim);
      
      await sim.run(50);
      
      const snapshot = await snapshots.capture(undefined, {
        includeResources: true
      });
      
      expect(snapshot.resources).toBeDefined();
    });

    it('should include metrics when requested', async () => {
      const snapshots = new SnapshotManager(sim);
      
      await sim.run(50);
      
      const snapshot = await snapshots.capture(undefined, {
        includeMetrics: true
      });
      
      expect(snapshot.metrics).toBeDefined();
      expect(snapshot.metrics).toHaveProperty('currentTime');
      expect(snapshot.metrics).toHaveProperty('completedEntities');
    });

    it('should include custom metadata', async () => {
      const snapshots = new SnapshotManager(sim);
      
      await sim.run(50);
      
      const metadata = { source: 'test', version: '1.0' };
      const snapshot = await snapshots.capture(undefined, {
        metadata
      });
      
      expect(snapshot.metadata).toEqual(metadata);
    });

    it('should apply filter to entities', async () => {
      const snapshots = new SnapshotManager(sim);
      
      await sim.run(100);
      
      const snapshot = await snapshots.capture(undefined, {
        filter: (entity) => entity.completedAt !== undefined && entity.completedAt > 50
      });
      
      // All entities should have completedAt > 50
      snapshot.entities.forEach(entity => {
        if (entity.completedAt) {
          expect(entity.completedAt).toBeGreaterThan(50);
        }
      });
    });
  });

  describe('Range Snapshots', () => {
    it('should capture entities within time range', async () => {
      const snapshots = new SnapshotManager(sim);
      
      await sim.run(100);
      
      const snapshot = await snapshots.captureRange(20, 60);
      
      expect(snapshot.time).toBe(60);
      expect(snapshot.timeRange).toEqual([20, 60]);
      
      // All entities should be completed within range
      snapshot.entities.forEach(entity => {
        if (entity.completedAt) {
          expect(entity.completedAt).toBeGreaterThanOrEqual(20);
          expect(entity.completedAt).toBeLessThanOrEqual(60);
        }
      });
    });

    it('should apply filter to range snapshot', async () => {
      const snapshots = new SnapshotManager(sim);
      
      await sim.run(100);
      
      const snapshot = await snapshots.captureRange(0, 100, {
        filter: (entity) => entity.type === 'item'
      });
      
      snapshot.entities.forEach(entity => {
        expect(entity.type).toBe('item');
      });
    });

    it('should include resources and metrics in range snapshot', async () => {
      const snapshots = new SnapshotManager(sim);
      
      await sim.run(100);
      
      const snapshot = await snapshots.captureRange(0, 100, {
        includeResources: true,
        includeMetrics: true
      });
      
      expect(snapshot.resources).toBeDefined();
      expect(snapshot.metrics).toBeDefined();
    });
  });

  describe('Interval Callbacks', () => {
    it('should execute callback at regular intervals', async () => {
      const snapshots = new SnapshotManager(sim);
      const callbackTimes: number[] = [];
      
      snapshots.onInterval(120, (snapshot) => { // Every 2 intervals
        callbackTimes.push(snapshot.time);
      });
      
      await sim.run();
      
      // Should have callbacks at ~120, ~240, ~360, ~480, ~600
      expect(callbackTimes.length).toBeGreaterThan(0);
      
      // Check intervals are approximately correct
      for (let i = 1; i < callbackTimes.length; i++) {
        const interval = callbackTimes[i] - callbackTimes[i-1];
        expect(interval).toBeGreaterThanOrEqual(100); // Allow some tolerance
        expect(interval).toBeLessThanOrEqual(140); // 120 ± 20 tolerance
      }
    });

    it('should support async callbacks', async () => {
      const snapshots = new SnapshotManager(sim);
      const processedTimes: number[] = [];
      
      snapshots.onInterval(120, async (snapshot) => {
        // Simulate async processing
        await new Promise(resolve => setTimeout(resolve, 1));
        processedTimes.push(snapshot.time);
      });
      
      await sim.run();
      
      expect(processedTimes.length).toBeGreaterThan(0);
    });

    it('should pass correct snapshot data to callback', async () => {
      const snapshots = new SnapshotManager(sim);
      let receivedSnapshot: any = null;
      
      snapshots.onInterval(120, (snapshot) => {
        receivedSnapshot = snapshot;
      }, {
        includeMetrics: true,
        includeResources: true
      });
      
      await sim.run();
      
      expect(receivedSnapshot).toBeDefined();
      expect(receivedSnapshot).toHaveProperty('time');
      expect(receivedSnapshot).toHaveProperty('entities');
      expect(receivedSnapshot).toHaveProperty('metrics');
      expect(receivedSnapshot).toHaveProperty('resources');
    });

    it('should apply filter to interval snapshots', async () => {
      const snapshots = new SnapshotManager(sim);
      let lastSnapshot: any = null;
      
      snapshots.onInterval(120, (snapshot) => {
        lastSnapshot = snapshot;
      }, {
        filter: (entity) => entity.type === 'Customer'
      });
      
      await sim.run();
      
      if (lastSnapshot) {
        lastSnapshot.entities.forEach((entity: any) => {
          expect(entity.type).toBe('Customer');
        });
      }
    });

    it('should support offset for interval start', async () => {
      const snapshots = new SnapshotManager(sim);
      const callbackTimes: number[] = [];
      
      snapshots.onInterval(120, (snapshot) => {
        callbackTimes.push(snapshot.time);
      }, {
        offset: 60
      });
      
      await sim.run();
      
      // First callback should be around time 60
      if (callbackTimes.length > 0) {
        expect(callbackTimes[0]).toBeGreaterThanOrEqual(60);
        expect(callbackTimes[0]).toBeLessThan(120);
      }
    });

    it('should handle errors in callbacks gracefully', async () => {
      const snapshots = new SnapshotManager(sim);
      const successfulCalls: number[] = [];
      
      snapshots.onInterval(120, (snapshot) => {
        if (snapshot.time > 300) {
          throw new Error('Test error');
        }
        successfulCalls.push(snapshot.time);
      });
      
      // Should not crash the simulation
      await expect(sim.run()).resolves.not.toThrow();
      
      // Should have some successful calls before error
      expect(successfulCalls.length).toBeGreaterThan(0);
    });
  });

  describe('Snapshot Management', () => {
    it('should store captured snapshots', async () => {
      const snapshots = new SnapshotManager(sim);
      
      await sim.run(100);
      
      await snapshots.capture(25);
      await snapshots.capture(50);
      await snapshots.capture(75);
      
      const allSnapshots = snapshots.getSnapshots();
      expect(allSnapshots.length).toBeGreaterThanOrEqual(3);
    });

    it('should retrieve snapshots in time range', async () => {
      const snapshots = new SnapshotManager(sim);
      
      await sim.run(100);
      
      await snapshots.capture(20);
      await snapshots.capture(40);
      await snapshots.capture(60);
      await snapshots.capture(80);
      
      const rangeSnapshots = snapshots.getSnapshotsInRange(30, 70);
      
      rangeSnapshots.forEach(snap => {
        expect(snap.time).toBeGreaterThanOrEqual(30);
        expect(snap.time).toBeLessThanOrEqual(70);
      });
    });

    it('should clear snapshots', async () => {
      const snapshots = new SnapshotManager(sim);
      
      await sim.run(100);
      await snapshots.capture(50);
      
      expect(snapshots.getSnapshots().length).toBeGreaterThan(0);
      
      snapshots.clearSnapshots();
      
      expect(snapshots.getSnapshots().length).toBe(0);
    });

    it('should provide statistics', async () => {
      const snapshots = new SnapshotManager(sim);
      
      const id1 = snapshots.onInterval(25, () => {});
      const id2 = snapshots.onInterval(50, () => {});
      
      await sim.run(100);
      await snapshots.capture(50);
      
      const stats = snapshots.getStatistics();
      
      expect(stats).toHaveProperty('snapshotCount');
      expect(stats).toHaveProperty('intervalCount');
      expect(stats).toHaveProperty('timeRange');
      expect(stats.intervalCount).toBeGreaterThanOrEqual(2);
    });

    it('should remove interval callback', async () => {
      const snapshots = new SnapshotManager(sim);
      const calls: number[] = [];
      
      const id = snapshots.onInterval(25, (snapshot) => {
        calls.push(snapshot.time);
      });
      
      await sim.run(30);
      const callsBeforeRemove = calls.length;
      
      snapshots.removeInterval(id);
      
      await sim.run(100);
      
      // Should not have more calls after removal
      expect(calls.length).toBe(callsBeforeRemove);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty simulation gracefully', async () => {
      const snapshots = new SnapshotManager(sim);
      
      const snapshot = await snapshots.capture(0);
      
      expect(snapshot.entities).toEqual([]);
    });

    it('should handle snapshot before any entities complete', async () => {
      const snapshots = new SnapshotManager(sim);
      
      await sim.run(5); // Very short run
      
      const snapshot = await snapshots.capture();
      
      expect(snapshot).toBeDefined();
      expect(Array.isArray(snapshot.entities)).toBe(true);
    });

    it('should handle range with no entities', async () => {
      const snapshots = new SnapshotManager(sim);
      
      await sim.run(100);
      
      // Range where no entities were completed
      const snapshot = await snapshots.captureRange(0, 1);
      
      expect(snapshot.entities).toBeDefined();
      expect(Array.isArray(snapshot.entities)).toBe(true);
    });

    it('should cleanup on destroy', async () => {
      const snapshots = new SnapshotManager(sim);
      
      snapshots.onInterval(25, () => {});
      await sim.run(50);
      await snapshots.capture(50);
      
      expect(snapshots.getSnapshots().length).toBeGreaterThan(0);
      expect(snapshots.getStatistics().intervalCount).toBeGreaterThan(0);
      
      snapshots.destroy();
      
      expect(snapshots.getSnapshots().length).toBe(0);
      expect(snapshots.getStatistics().intervalCount).toBe(0);
    });
  });

  describe('Integration with Simulation', () => {
    it('should capture entities at different simulation stages', async () => {
      const snapshots = new SnapshotManager(sim);
      
      await sim.run(25);
      const snap1 = await snapshots.capture();
      
      await sim.run(50);
      const snap2 = await snapshots.capture();
      
      await sim.run(100);
      const snap3 = await snapshots.capture();
      
      // Later snapshots should have more or equal entities
      expect(snap2.entities.length).toBeGreaterThanOrEqual(snap1.entities.length);
      expect(snap3.entities.length).toBeGreaterThanOrEqual(snap2.entities.length);
    });

    it('should track simulation progress accurately', async () => {
      const snapshots = new SnapshotManager(sim);
      const progressPoints: number[] = [];
      
      snapshots.onInterval(20, (snapshot) => {
        progressPoints.push(snapshot.entities.length);
      });
      
      await sim.run(100);
      
      // Entity count should generally increase over time
      let increasing = true;
      for (let i = 1; i < progressPoints.length; i++) {
        if (progressPoints[i] < progressPoints[i-1]) {
          increasing = false;
          break;
        }
      }
      
      // Most of the time it should be increasing
      expect(increasing || progressPoints.length < 2).toBe(true);
    });
  });
});
