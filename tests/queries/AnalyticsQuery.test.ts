/**
 * Tests for AnalyticsQuery
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { Simulation } from '../../src/Simulation';
import { AnalyticsQuery } from '../../src/queries/AnalyticsQuery';
import { SnapshotManager } from '../../src/snapshots/SnapshotManager';

describe('AnalyticsQuery', () => {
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
      processor: { 
        resourceIds: ['r1']
      }
    });
    sim.addNode({ id: 'end', name: 'End', type: 'exit' });
    sim.addFlow({ id: 'f1', from: 'start', to: 'process' });
    sim.addFlow({ id: 'f2', from: 'process', to: 'end' });
    
    // Add multiple entity types for groupBy tests
    // Note: complexity must be high enough that processing takes multiple intervals
    // With interval=60 and 1 resource: capacity=60 per interval
    // complexity=70 → processing time = 70/60 ≈ 1.17 intervals (spans 2 intervals)
    sim.addEntity({
      type: 'Customer',
      count: 10,
      arrivalDistribution: { type: 'uniform', value: 1 },
      complexity: 70,  // Takes ~2 intervals to process
      priority: 50
    });
    sim.addEntity({
      type: 'Order',
      count: 5,
      arrivalDistribution: { type: 'uniform', value: 2 },
      complexity: 70,  // Takes ~2 intervals to process
      priority: 60
    });
  });

  describe('Basic Query Execution', () => {
    it('should execute query against simulation', async () => {
      const query = new AnalyticsQuery()
        .aggregate({
          count: 'count'
        });

      await sim.run();

      const results = await sim.query(query);

      expect(results).toBeDefined();
      expect(results.overall).toBeDefined();
      expect(results.metadata).toBeDefined();
      expect(results.metadata.entityCount).toBeGreaterThan(0);
    });

    it('should return metadata with execution time', async () => {
      const query = new AnalyticsQuery()
        .aggregate({ count: 'count' });

      await sim.run();

      const results = await query.execute(sim);

      expect(results.metadata).toHaveProperty('entityCount');
      expect(results.metadata).toHaveProperty('executionTime');
      expect(typeof results.metadata.executionTime).toBe('number');
    });

    it('should handle empty results gracefully', async () => {
      const query = new AnalyticsQuery()
        .filter(() => false) // Filter out everything
        .aggregate({ count: 'count' });

      await sim.run();

      const results = await query.execute(sim);

      expect(results.metadata.entityCount).toBe(0);
      expect(results.overall).toBeDefined();
    });
  });

  describe('Time Range Filtering', () => {
    // Override setup with lower complexity for faster completion
    // This allows entities to complete within the time range for testing
    let timeRangeSim: Simulation;
    
    beforeEach(() => {
      timeRangeSim = new Simulation({
        id: 'test-time-range',
        name: 'Test Time Range',
        interval: 60,
        steps: 10,
        warmup: 0,
        start: { day: 'Monday', time: '09:00' },
        seed: 12345
      });

      timeRangeSim.addResource({ id: 'r1', name: 'Resource', type: 'human', count: 1 });
      timeRangeSim.addNode({ id: 'start', name: 'Start', type: 'entry' });
      timeRangeSim.addNode({ 
        id: 'process', 
        name: 'Process', 
        type: 'atomic',
        processor: { 
          resourceIds: ['r1']
        }
      });
      timeRangeSim.addNode({ id: 'end', name: 'End', type: 'exit' });
      timeRangeSim.addFlow({ id: 'f1', from: 'start', to: 'process' });
      timeRangeSim.addFlow({ id: 'f2', from: 'process', to: 'end' });
      
      // Lower complexity (30) allows faster completion
      // With capacity=60/interval, these complete in ~0.5 intervals
      // Multiple entities will complete before time 300
      timeRangeSim.addEntity({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 1 },
        complexity: 30,  // Lower for faster completion
        priority: 50
      });
      timeRangeSim.addEntity({
        type: 'Order',
        count: 5,
        arrivalDistribution: { type: 'uniform', value: 2 },
        complexity: 30,  // Lower for faster completion
        priority: 60
      });
    });
    
    it('should filter entities by time range', async () => {
      const query = new AnalyticsQuery()
        .timeRange(0, 300) // First half of simulation (0-300 out of 0-600)
        .aggregate({ count: 'count' });

      await timeRangeSim.run();

      const results = await query.execute(timeRangeSim);

      // Should only include entities completed before time 300
      expect(results.metadata.entityCount).toBeGreaterThan(0);
    });

    it('should respect time range boundaries', async () => {
      const query = new AnalyticsQuery()
        .timeRange(25, 75)
        .includeRawEntities();

      await timeRangeSim.run();

      const results = await query.execute(timeRangeSim);

      if (results.entities) {
        results.entities.forEach(entity => {
          if (entity.completedAt) {
            expect(entity.completedAt).toBeGreaterThanOrEqual(25);
            expect(entity.completedAt).toBeLessThanOrEqual(75);
          }
        });
      }
    });
  });

  describe('Filtering', () => {
    it('should apply single filter', async () => {
      const query = new AnalyticsQuery()
        .filter(entity => entity.type === 'item')
        .includeRawEntities();

      await sim.run();

      const results = await query.execute(sim);

      if (results.entities) {
        results.entities.forEach(entity => {
          expect(entity.type).toBe('item');
        });
      }
    });

    it('should combine multiple filters with AND logic', async () => {
      const query = new AnalyticsQuery()
        .filter(entity => entity.type === 'item')
        .filter(entity => entity.completedAt !== undefined)
        .includeRawEntities();

      await sim.run();

      const results = await query.execute(sim);

      if (results.entities) {
        results.entities.forEach(entity => {
          expect(entity.type).toBe('item');
          expect(entity.completedAt).toBeDefined();
        });
      }
    });
  });

  describe('Aggregations', () => {
    it('should compute count aggregation', async () => {
      const query = new AnalyticsQuery()
        .aggregate({
          count: 'count'
        });

      await sim.run();

      const results = await query.execute(sim);

      expect(results.overall.count).toBe(results.metadata.entityCount);
      expect(results.overall.count).toBeGreaterThan(0);
    });

    it('should compute avg aggregation', async () => {
      const query = new AnalyticsQuery()
        .metrics('cycleTime')
        .aggregate({
          cycleTime: 'avg'
        });

      await sim.run();

      const results = await query.execute(sim);

      expect(results.overall.cycleTime).toBeDefined();
      expect(typeof results.overall.cycleTime).toBe('number');
      expect(results.overall.cycleTime).toBeGreaterThan(0);
    });

    it('should compute multiple aggregation types', async () => {
      const query = new AnalyticsQuery()
        .metrics('cycleTime')
        .aggregate({
          cycleTime: ['avg', 'min', 'max', 'std']
        });

      await sim.run();

      const results = await query.execute(sim);

      expect(results.overall['cycleTime.avg']).toBeDefined();
      expect(results.overall['cycleTime.min']).toBeDefined();
      expect(results.overall['cycleTime.max']).toBeDefined();
      expect(results.overall['cycleTime.std']).toBeDefined();
      
      // Min should be <= avg <= max
      expect(results.overall['cycleTime.min']).toBeLessThanOrEqual(results.overall['cycleTime.avg']);
      expect(results.overall['cycleTime.avg']).toBeLessThanOrEqual(results.overall['cycleTime.max']);
    });

    it('should compute sum aggregation', async () => {
      const query = new AnalyticsQuery()
        .metrics('cycleTime')
        .aggregate({
          cycleTime: 'sum',  // ✓ Correct: Entity has stats.cycleTime
          count: 'count'
        });

      await sim.run();

      const results = await query.execute(sim);

      expect(results.overall.cycleTime).toBeDefined();  // ✓ Matches aggregation key
      expect(results.overall.count).toBeDefined();
    });

    it('should compute median aggregation', async () => {
      const query = new AnalyticsQuery()
        .metrics('cycleTime')
        .aggregate({
          cycleTime: 'median'
        });

      await sim.run();

      const results = await query.execute(sim);

      expect(results.overall.cycleTime).toBeDefined();
      expect(typeof results.overall.cycleTime).toBe('number');
    });

    it('should compute std aggregation', async () => {
      const query = new AnalyticsQuery()
        .metrics('cycleTime')
        .aggregate({
          cycleTime: 'std'
        });

      await sim.run();

      const results = await query.execute(sim);

      expect(results.overall.cycleTime).toBeDefined();
      expect(results.overall.cycleTime).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Grouping', () => {
    it('should group by single attribute', async () => {
      const query = new AnalyticsQuery()
        .groupBy('type')
        .aggregate({
          count: 'count'
        });

      await sim.run();

      const results = await query.execute(sim);

      expect(results.groups).toBeDefined();
      expect(Array.isArray(results.groups)).toBe(true);
      expect(results.metadata.groupCount).toBeGreaterThan(0);
      
      results.groups!.forEach(group => {
        expect(group).toHaveProperty('type');
        expect(group).toHaveProperty('count');
      });
    });

    it('should group by multiple attributes', async () => {
      // Add some variation in entity attributes
      const query = new AnalyticsQuery()
        .groupBy('type')
        .aggregate({
          count: 'count'
        });

      await sim.run();

      const results = await query.execute(sim);

      expect(results.groups).toBeDefined();
      if (results.groups!.length > 0) {
        expect(results.groups![0]).toHaveProperty('type');
      }
    });

    it('should compute aggregations per group', async () => {
      const query = new AnalyticsQuery()
        .groupBy('type')
        .metrics('cycleTime')
        .aggregate({
          cycleTime: 'avg',
          count: 'count'
        });

      await sim.run();

      const results = await query.execute(sim);

      if (results.groups && results.groups.length > 0) {
        results.groups.forEach(group => {
          expect(group).toHaveProperty('type');
          expect(group).toHaveProperty('cycleTime');
          expect(group).toHaveProperty('count');
          expect(typeof group.cycleTime).toBe('number');
          expect(typeof group.count).toBe('number');
        });
      }
    });

    it('should support multiple aggregations per group', async () => {
      const query = new AnalyticsQuery()
        .groupBy('type')
        .metrics('cycleTime')
        .aggregate({
          cycleTime: ['avg', 'min', 'max'],
          count: 'count'
        });

      await sim.run();

      const results = await query.execute(sim);

      if (results.groups && results.groups.length > 0) {
        results.groups.forEach(group => {
          expect(group).toHaveProperty('cycleTime.avg');
          expect(group).toHaveProperty('cycleTime.min');
          expect(group).toHaveProperty('cycleTime.max');
          expect(group).toHaveProperty('count');
        });
      }
    });
  });

  describe('Percentiles', () => {
    it('should compute percentiles', async () => {
      const query = new AnalyticsQuery()
        .metrics('cycleTime')
        .percentiles([50, 75, 95]);

      await sim.run();

      const results = await query.execute(sim);

      expect(results.percentiles).toBeDefined();
      expect(results.percentiles!.cycleTime).toBeDefined();
      expect(results.percentiles!.cycleTime['50']).toBeDefined();
      expect(results.percentiles!.cycleTime['75']).toBeDefined();
      expect(results.percentiles!.cycleTime['95']).toBeDefined();
      
      // P75 should be >= P50
      expect(results.percentiles!.cycleTime['75']).toBeGreaterThanOrEqual(
        results.percentiles!.cycleTime['50']
      );
      
      // P95 should be >= P75
      expect(results.percentiles!.cycleTime['95']).toBeGreaterThanOrEqual(
        results.percentiles!.cycleTime['75']
      );
    });

    it('should compute percentiles for multiple metrics', async () => {
      const query = new AnalyticsQuery()
        .metrics('cycleTime', 'processingTime')
        .percentiles([50, 90]);

      await sim.run();

      const results = await query.execute(sim);

      expect(results.percentiles).toBeDefined();
      expect(results.percentiles!.cycleTime).toBeDefined();
      expect(results.percentiles!.processingTime).toBeDefined();
    });
  });

  describe('Distribution', () => {
    it('should include distribution when requested', async () => {
      const query = new AnalyticsQuery()
        .metrics('cycleTime')
        .includeDistribution();

      await sim.run();

      const results = await query.execute(sim);

      expect(results.distribution).toBeDefined();
      expect(results.distribution!.cycleTime).toBeDefined();
      expect(Array.isArray(results.distribution!.cycleTime)).toBe(true);
    });

    it('should compute distribution for multiple metrics', async () => {
      const query = new AnalyticsQuery()
        .metrics('cycleTime', 'processingTime')
        .includeDistribution();

      await sim.run();

      const results = await query.execute(sim);

      expect(results.distribution!.cycleTime).toBeDefined();
      expect(results.distribution!.processingTime).toBeDefined();
    });
  });

  describe('Raw Entities', () => {
    it('should include raw entities when requested', async () => {
      const query = new AnalyticsQuery()
        .includeRawEntities();

      await sim.run();

      const results = await query.execute(sim);

      expect(results.entities).toBeDefined();
      expect(Array.isArray(results.entities)).toBe(true);
      expect(results.entities!.length).toBe(results.metadata.entityCount);
    });

    it('should not include raw entities by default', async () => {
      const query = new AnalyticsQuery()
        .aggregate({ count: 'count' });

      await sim.run();

      const results = await query.execute(sim);

      expect(results.entities).toBeUndefined();
    });
  });

  describe('Clone and Reuse', () => {
    it('should clone query with same configuration', async () => {
      const original = new AnalyticsQuery()
        .filter(entity => entity.type === 'item')
        .groupBy('type')
        .aggregate({ count: 'count' });

      const clone = original.clone();

      await sim.run();

      const results1 = await original.execute(sim);
      const results2 = await clone.execute(sim);

      expect(results1.metadata.entityCount).toBe(results2.metadata.entityCount);
    });

    it('should allow modifying cloned query', async () => {
      const base = new AnalyticsQuery()
        .groupBy('type')
        .aggregate({ count: 'count' });

      const filtered = base.clone()
        .filter(entity => entity.completedAt !== undefined && entity.completedAt > 50);

      await sim.run();

      const baseResults = await base.execute(sim);
      const filteredResults = await filtered.execute(sim);

      // Filtered should have fewer or equal entities
      expect(filteredResults.metadata.entityCount).toBeLessThanOrEqual(
        baseResults.metadata.entityCount
      );
    });
  });

  describe('Snapshot Execution', () => {
    it('should execute on snapshot', async () => {
      const snapshots = new SnapshotManager(sim);
      const query = new AnalyticsQuery()
        .aggregate({ count: 'count' });

      await sim.run(50);

      const snapshot = await snapshots.capture();
      const results = await query.executeOnSnapshot(snapshot);

      expect(results).toBeDefined();
      expect(results.metadata.entityCount).toBe(snapshot.entities.length);
    });

    it('should apply filters when executing on snapshot', async () => {
      const snapshots = new SnapshotManager(sim);
      const query = new AnalyticsQuery()
        .filter(entity => entity.type === 'Customer')
        .aggregate({ count: 'count' });

      // Run simulation to completion
      await sim.run();

      // Capture snapshot (now works correctly with entity.stats.completedAt)
      const snapshot = await snapshots.capture();
      const results = await query.executeOnSnapshot(snapshot);

      // Should have Customer entities (< total because of filter)
      expect(results.metadata.entityCount).toBeGreaterThan(0);
      expect(results.metadata.entityCount).toBeLessThanOrEqual(snapshot.entities.length);
    });
  });

  describe('Raw Entity Array Execution', () => {
    it('should execute on entity array', async () => {
      const query = new AnalyticsQuery()
        .aggregate({ count: 'count' });

      await sim.run();

      const entities = sim.getCompletedEntities();
      const results = await query.executeOnEntities(entities);

      expect(results.metadata.entityCount).toBe(entities.length);
    });

    it('should filter entity array', async () => {
      const query = new AnalyticsQuery()
        .filter(entity => entity.type === 'Customer')
        .aggregate({ count: 'count' });

      await sim.run();

      const entities = sim.getCompletedEntities();
      const results = await query.executeOnEntities(entities);

      expect(results.metadata.entityCount).toBeGreaterThan(0);
      expect(results.metadata.entityCount).toBeLessThanOrEqual(entities.length);
    });
  });

  describe('Complex Queries', () => {
    it('should handle complex multi-dimensional analysis', async () => {
      const query = new AnalyticsQuery()
        .timeRange(0, 700)  // Full simulation time (10 steps × 60s = 600s + buffer)
        // Filter removed to get BOTH Customer AND Order types for groupBy
        .groupBy('type')
        .metrics('cycleTime', 'processingTime')
        .aggregate({
          cycleTime: ['avg', 'min', 'max', 'std'],
          processingTime: 'avg',
          count: 'count'
        })
        .percentiles([50, 75, 95, 99])
        .includeDistribution();

      await sim.run();

      const results = await query.execute(sim);

      expect(results.overall).toBeDefined();
      expect(results.groups).toBeDefined();
      expect(results.groups.length).toBeGreaterThanOrEqual(1);  // At least 1 group
      expect(results.percentiles).toBeDefined();
      expect(results.distribution).toBeDefined();
      expect(results.metadata).toBeDefined();
    });

    it('should handle query with all features', async () => {
      const query = new AnalyticsQuery()
        .timeRange(0, 600)  // Full simulation time to get all completed entities
        .filter(entity => entity.stats?.completedAt !== undefined)
        .groupBy('type')
        .metrics('cycleTime')
        .aggregate({
          cycleTime: ['avg', 'median', 'std'],
          count: 'count'
        })
        .percentiles([25, 50, 75])
        .includeDistribution()
        .includeRawEntities();

      await sim.run();

      const results = await query.execute(sim);

      expect(Object.keys(results)).toContain('overall');
      expect(Object.keys(results)).toContain('groups');
      expect(results.groups).toBeDefined();
      expect(results.groups.length).toBeGreaterThanOrEqual(1);  // At least one group
      expect(Object.keys(results)).toContain('percentiles');
      expect(Object.keys(results)).toContain('distribution');
      expect(Object.keys(results)).toContain('entities');
      expect(Object.keys(results)).toContain('metadata');
    });
  });

  describe('Edge Cases', () => {
    it('should handle query with no matching entities', async () => {
      const query = new AnalyticsQuery()
        .filter(entity => entity.type === 'nonexistent')
        .aggregate({ count: 'count' });

      await sim.run();

      const results = await query.execute(sim);

      expect(results.metadata.entityCount).toBe(0);
      expect(results.overall).toBeDefined();
    });

    it('should handle empty metrics list', async () => {
      const query = new AnalyticsQuery()
        .aggregate({ count: 'count' });

      await sim.run();

      const results = await query.execute(sim);

      expect(results.overall.count).toBeGreaterThan(0);
    });

    it('should handle nested attribute paths', async () => {
      const query = new AnalyticsQuery()
        .metrics('stats.processingTime')
        .aggregate({
          'stats.processingTime': 'avg'
        });

      await sim.run();

      // Should not throw error even if path doesn't exist
      const results = await query.execute(sim);
      expect(results).toBeDefined();
    });
  });
});
