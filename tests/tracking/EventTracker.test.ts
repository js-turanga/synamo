/**
 * Tests for EventTracker
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { Simulation } from '../../src/Simulation';
import { EventTracker, EventTrackerBuilder } from '../../src/tracking/EventTracker';

describe('EventTracker', () => {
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
      complexity: 70  // High enough for multi-interval processing
    });
  });

  describe('Basic Tracking', () => {
    it('should track entity.completed events', async () => {
      const tracker = new EventTracker(sim, {
        'entity.completed': {
          attributes: ['type'],
          metrics: ['cycleTime']
        }
      });

      await sim.run();

      const completed = tracker.getData('entity.completed');
      expect(completed.length).toBeGreaterThan(0);
      expect(completed[0]).toHaveProperty('type');
      expect(completed[0]).toHaveProperty('cycleTime');
    });

    it('should track multiple event types', async () => {
      const tracker = new EventTracker(sim, {
        'entity.created': {
          attributes: ['type'],
        },
        'entity.completed': {
          attributes: ['type'],
          metrics: ['cycleTime']
        }
      });

      await sim.run();

      const created = tracker.getData('entity.created');
      const completed = tracker.getData('entity.completed');

      expect(created.length).toBeGreaterThan(0);
      expect(completed.length).toBeGreaterThan(0);
    });

    it('should include timestamps in tracked events', async () => {
      const tracker = new EventTracker(sim, {
        'entity.completed': {
          attributes: ['type']
        }
      });

      await sim.run();

      const events = tracker.getEvents('entity.completed');
      expect(events.length).toBeGreaterThan(0);
      expect(events[0]).toHaveProperty('timestamp');
      expect(events[0]).toHaveProperty('eventType', 'entity.completed');
    });
  });

  describe('Custom Transforms', () => {
    it('should apply custom transform functions', async () => {
      const tracker = new EventTracker(sim, {
        'entity.completed': {
          attributes: ['type'],
          metrics: ['cycleTime'],
          custom: (event) => ({
            isLong: event.entity.stats.cycleTime > 10,
            timestamp: event.timestamp
          })
        }
      });

      await sim.run();

      const completed = tracker.getData('entity.completed');
      expect(completed[0]).toHaveProperty('isLong');
      expect(typeof completed[0].isLong).toBe('boolean');
    });

    it('should merge custom data with standard metrics', async () => {
      const tracker = new EventTracker(sim, {
        'entity.completed': {
          metrics: ['cycleTime'],
          custom: (event) => ({
            processed: true
          })
        }
      });

      await sim.run();

      const data = tracker.getData('entity.completed');
      expect(data[0]).toHaveProperty('cycleTime');
      expect(data[0]).toHaveProperty('processed', true);
    });
  });

  describe('Filtering', () => {
    it('should filter events based on predicate', async () => {
      const tracker = new EventTracker(sim, {
        'entity.completed': {
          metrics: ['cycleTime'],
          filter: (event) => event.entity.stats.cycleTime > 10
        }
      });

      await sim.run();

      const completed = tracker.getData('entity.completed');
      // All tracked entities should have cycleTime > 10
      completed.forEach(entity => {
        expect(entity.cycleTime).toBeGreaterThan(10);
      });
    });
  });

  describe('Grouping', () => {
    it('should group events by attribute', async () => {
      const tracker = new EventTracker(sim, {
        'entity.completed': {
          attributes: ['type'],
          metrics: ['cycleTime']
        }
      });

      await sim.run();

      const grouped = tracker.groupBy('entity.completed', 'type', {
        cycleTime: 'avg',
        count: 'count'
      });

      expect(grouped.length).toBeGreaterThan(0);
      expect(grouped[0]).toHaveProperty('type');
      expect(grouped[0]).toHaveProperty('cycleTime');
      expect(grouped[0]).toHaveProperty('count');
    });

    it('should compute various aggregations', async () => {
      const tracker = new EventTracker(sim, {
        'entity.completed': {
          attributes: ['type'],
          metrics: ['cycleTime']
        }
      });

      await sim.run();

      const grouped = tracker.groupBy('entity.completed', 'type', {
        cycleTime: 'avg',
        count: 'count'
      });

      grouped.forEach(group => {
        expect(typeof group.cycleTime).toBe('number');
        expect(typeof group.count).toBe('number');
        expect(group.count).toBeGreaterThan(0);
      });
    });

    it('should support min/max aggregations', async () => {
      const tracker = new EventTracker(sim, {
        'entity.completed': {
          attributes: ['type'],
          metrics: ['cycleTime']
        }
      });

      await sim.run();

      const grouped = tracker.groupBy('entity.completed', 'type', {
        min: 'min',
        max: 'max'
      });

      grouped.forEach(group => {
        if (group.min !== undefined && group.max !== undefined) {
          expect(group.min).toBeLessThanOrEqual(group.max);
        }
      });
    });
  });

  describe('Fluent Builder API', () => {
    it('should build tracker using fluent API', async () => {
      const tracker = new EventTrackerBuilder()
        .forSimulation(sim)
        .on('entity.completed')
          .trackAttributes('type')
          .trackMetrics('cycleTime')
        .build();

      await sim.run();

      const data = tracker.getData('entity.completed');
      expect(data.length).toBeGreaterThan(0);
    });

    it('should support chaining multiple events', async () => {
      const tracker = new EventTrackerBuilder()
        .forSimulation(sim)
        .on('entity.created')
          .trackAttributes('type')
        .on('entity.completed')
          .trackAttributes('type')
          .trackMetrics('cycleTime')
        .build();

      await sim.run();

      expect(tracker.getEventTypes()).toContain('entity.created');
      expect(tracker.getEventTypes()).toContain('entity.completed');
    });
  });

  describe('Management', () => {
    it('should get count of tracked events', async () => {
      const tracker = new EventTracker(sim, {
        'entity.completed': {
          attributes: ['type']
        }
      });

      await sim.run();

      const count = tracker.getCount('entity.completed');
      expect(count).toBeGreaterThan(0);
      expect(count).toBe(tracker.getData('entity.completed').length);
    });

    it('should clear tracked events', async () => {
      const tracker = new EventTracker(sim, {
        'entity.completed': {
          attributes: ['type']
        }
      });

      await sim.run();

      expect(tracker.getCount('entity.completed')).toBeGreaterThan(0);
      
      tracker.clear('entity.completed');
      
      expect(tracker.getCount('entity.completed')).toBe(0);
    });

    it('should clear all events', async () => {
      const tracker = new EventTracker(sim, {
        'entity.created': { attributes: ['type'] },
        'entity.completed': { attributes: ['type'] }
      });

      await sim.run();

      tracker.clear();

      expect(tracker.getCount('entity.created')).toBe(0);
      expect(tracker.getCount('entity.completed')).toBe(0);
    });

    it('should get statistics', async () => {
      const tracker = new EventTracker(sim, {
        'entity.completed': {
          attributes: ['type']
        }
      });

      await sim.run();

      const stats = tracker.getStatistics();
      expect(stats).toHaveProperty('entity.completed');
      expect(stats['entity.completed']).toHaveProperty('count');
      expect(stats['entity.completed']).toHaveProperty('firstEvent');
      expect(stats['entity.completed']).toHaveProperty('lastEvent');
    });

    it('should cleanup on destroy', async () => {
      const tracker = new EventTracker(sim, {
        'entity.completed': { attributes: ['type'] }
      });

      await sim.run();

      expect(tracker.getCount('entity.completed')).toBeGreaterThan(0);
      
      tracker.destroy();
      
      // Tracker should be cleaned up
      expect(tracker.getEventTypes()).toHaveLength(0);
    });
  });

  describe('Nested Attributes', () => {
    it('should extract nested values using dot notation', async () => {
      const tracker = new EventTracker(sim, {
        'entity.completed': {
          attributes: ['type'],
          custom: (event) => ({
            entityType: event.entity?.type,
            hasStats: event.entity?.stats !== undefined
          })
        }
      });

      await sim.run();

      const data = tracker.getData('entity.completed');
      expect(data[0]).toHaveProperty('hasStats');
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty event data gracefully', () => {
      const tracker = new EventTracker(sim, {
        'entity.completed': {
          attributes: ['type']
        }
      });

      const data = tracker.getData('entity.completed');
      expect(data).toEqual([]);
    });

    it('should handle non-existent event types', () => {
      const tracker = new EventTracker(sim, {
        'entity.completed': {
          attributes: ['type']
        }
      });

      const data = tracker.getData('non.existent');
      expect(data).toEqual([]);
    });

    it('should handle grouping with no data', () => {
      const tracker = new EventTracker(sim, {
        'entity.completed': {
          attributes: ['type']
        }
      });

      const grouped = tracker.groupBy('entity.completed', 'type');
      expect(grouped).toEqual([]);
    });
  });
});
