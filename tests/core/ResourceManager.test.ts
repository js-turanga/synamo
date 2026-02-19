import { describe, it, expect, beforeEach } from 'vitest';
import { ResourceManager } from '../../src/core/ResourceManager';

describe('ResourceManager', () => {
  let manager: ResourceManager;

  beforeEach(() => {
    manager = new ResourceManager();
  });

  describe('addResource', () => {
    it('should add resource', () => {
      manager.addResource({
        id: 'dev-1',
        name: 'Developer 1',
        type: 'developer',
        count: 1,
        availability: [],
      });

      const resource = manager.getResource('dev-1');
      expect(resource?.id).toBe('dev-1');
      expect(resource?.name).toBe('Developer 1');
      expect(resource?.count).toBe(1);
    });

    it('should validate resource ID', () => {
      expect(() =>
        manager.addResource({
          id: 'invalid id',
          name: 'Test',
          type: 'test',
          count: 1,
          availability: [],
        })
      ).toThrow(/can only contain/);
    });

    it('should validate positive count', () => {
      expect(() =>
        manager.addResource({
          id: 'res-1',
          name: 'Test',
          type: 'test',
          count: 0,
          availability: [],
        })
      ).toThrow(/must be positive/);
    });

    it('should accept unavailable and blocked time', () => {
      manager.addResource({
        id: 'dev-1',
        name: 'Developer',
        type: 'developer',
        count: 1,
        availability: [],
        unavailable: [{ startTime: '12:00', endTime: '13:00', description: 'Lunch' }],
        blocked: [{ startTime: '14:00', endTime: '15:00', description: 'Meeting' }],
      });

      const resource = manager.getResource('dev-1');
      expect(resource?.unavailable).toHaveLength(1);
      expect(resource?.blocked).toHaveLength(1);
    });
  });

  describe('getResource', () => {
    it('should get resource by ID', () => {
      manager.addResource({
        id: 'res-1',
        name: 'Resource 1',
        type: 'server',
        count: 1,
        availability: [],
      });

      const resource = manager.getResource('res-1');
      expect(resource?.id).toBe('res-1');
    });

    it('should return undefined for non-existent resource', () => {
      const resource = manager.getResource('non-existent');
      expect(resource).toBeUndefined();
    });
  });

  describe('getAvailableCapacity', () => {
    it('should calculate base capacity', () => {
      manager.addResource({
        id: 'res-1',
        name: 'Resource',
        type: 'server',
        count: 2,
        availability: [],
      });

      const capacity = manager.getAvailableCapacity(['res-1'], 100, 0);
      expect(capacity).toBe(200); // 2 resources × 100 interval
    });

    it('should sum capacity for multiple resources', () => {
      manager.addResource({
        id: 'res-1',
        name: 'Resource 1',
        type: 'server',
        count: 2,
        availability: [],
      });
      manager.addResource({
        id: 'res-2',
        name: 'Resource 2',
        type: 'server',
        count: 3,
        availability: [],
      });

      const capacity = manager.getAvailableCapacity(['res-1', 'res-2'], 100, 0);
      expect(capacity).toBe(500); // (2+3) × 100
    });

    it('should handle non-existent resources', () => {
      manager.addResource({
        id: 'res-1',
        name: 'Resource 1',
        type: 'server',
        count: 2,
        availability: [],
      });

      const capacity = manager.getAvailableCapacity(['res-1', 'non-existent'], 100, 0);
      expect(capacity).toBe(200); // Only res-1
    });

    it('should subtract shared usage', () => {
      manager.addResource({
        id: 'res-1',
        name: 'Resource',
        type: 'server',
        count: 2,
        availability: [],
      });

      // Allocate some capacity
      manager.allocate(['res-1'], 'proc-1', 50, 0);

      const capacity = manager.getAvailableCapacity(['res-1'], 100, 0);
      expect(capacity).toBe(150); // 200 - 50
    });

    it('should not return negative capacity', () => {
      manager.addResource({
        id: 'res-1',
        name: 'Resource',
        type: 'server',
        count: 1,
        availability: [],
      });

      // Over-allocate
      manager.allocate(['res-1'], 'proc-1', 200, 0);

      const capacity = manager.getAvailableCapacity(['res-1'], 100, 0);
      expect(capacity).toBe(0); // Capped at 0
    });
  });

  describe('allocate', () => {
    beforeEach(() => {
      manager.addResource({
        id: 'res-1',
        name: 'Resource',
        type: 'server',
        count: 1,
        availability: [],
      });
    });

    it('should allocate capacity', () => {
      manager.allocate(['res-1'], 'proc-1', 50, 0);

      const capacity = manager.getAvailableCapacity(['res-1'], 100, 0);
      expect(capacity).toBe(50); // 100 - 50
    });

    it('should track multiple allocations', () => {
      manager.allocate(['res-1'], 'proc-1', 30, 0);
      manager.allocate(['res-1'], 'proc-2', 20, 0);

      const capacity = manager.getAvailableCapacity(['res-1'], 100, 0);
      expect(capacity).toBe(50); // 100 - 30 - 20
    });

    it('should allocate to multiple resources', () => {
      manager.addResource({
        id: 'res-2',
        name: 'Resource 2',
        type: 'server',
        count: 1,
        availability: [],
      });

      manager.allocate(['res-1', 'res-2'], 'proc-1', 50, 0);

      expect(manager.getAvailableCapacity(['res-1'], 100, 0)).toBe(50);
      expect(manager.getAvailableCapacity(['res-2'], 100, 0)).toBe(50);
    });
  });

  describe('clearAllocations', () => {
    beforeEach(() => {
      manager.addResource({
        id: 'res-1',
        name: 'Resource',
        type: 'server',
        count: 1,
        availability: [],
      });
    });

    it('should clear allocations for interval', () => {
      manager.allocate(['res-1'], 'proc-1', 50, 0);
      manager.allocate(['res-1'], 'proc-2', 30, 1);

      manager.clearAllocations(0);

      // Allocation from interval 0 cleared, interval 1 remains
      expect(manager.getAvailableCapacity(['res-1'], 100, 0)).toBe(70); // 100 - 30
    });
  });

  describe('updateUtilization', () => {
    beforeEach(() => {
      manager.addResource({
        id: 'res-1',
        name: 'Resource',
        type: 'server',
        count: 1,
        availability: [],
      });
    });

    it('should track utilization history', () => {
      manager.allocate(['res-1'], 'proc-1', 50, 0);
      manager.updateUtilization(0, 100);

      expect(manager.getAverageUtilization('res-1')).toBe(0.5);
    });

    it('should track peak utilization', () => {
      manager.allocate(['res-1'], 'proc-1', 30, 0);
      manager.updateUtilization(0, 100);

      manager.allocate(['res-1'], 'proc-1', 80, 1);
      manager.updateUtilization(1, 100);

      expect(manager.getPeakUtilization('res-1')).toBe(0.8);
    });

    it('should track contention count', () => {
      manager.allocate(['res-1'], 'proc-1', 100, 0);
      manager.updateUtilization(0, 100);

      manager.allocate(['res-1'], 'proc-1', 50, 1);
      manager.updateUtilization(1, 100);

      expect(manager.getContentionCount('res-1')).toBe(1); // Only interval 0 at 100%
    });

    it('should cap utilization at 1.0', () => {
      manager.allocate(['res-1'], 'proc-1', 150, 0); // Over capacity
      manager.updateUtilization(0, 100);

      expect(manager.getAverageUtilization('res-1')).toBe(1.0);
    });
  });

  describe('getUtilizationDistribution', () => {
    beforeEach(() => {
      manager.addResource({
        id: 'res-1',
        name: 'Resource',
        type: 'server',
        count: 1,
        availability: [],
      });
    });

    it('should calculate distribution', () => {
      // Idle < 50%
      manager.allocate(['res-1'], 'proc-1', 30, 0);
      manager.updateUtilization(0, 100);

      // Normal 50-75%
      manager.allocate(['res-1'], 'proc-1', 60, 1);
      manager.updateUtilization(1, 100);

      // Critical 76-85%
      manager.allocate(['res-1'], 'proc-1', 80, 2);
      manager.updateUtilization(2, 100);

      // Overload > 85%
      manager.allocate(['res-1'], 'proc-1', 90, 3);
      manager.updateUtilization(3, 100);

      const dist = manager.getUtilizationDistribution('res-1');

      expect(dist.idle).toBe(0.25);
      expect(dist.normal).toBe(0.25);
      expect(dist.critical).toBe(0.25);
      expect(dist.overload).toBe(0.25);
    });

    it('should return zeros for resource without history', () => {
      const dist = manager.getUtilizationDistribution('res-1');

      expect(dist.idle).toBe(0);
      expect(dist.normal).toBe(0);
      expect(dist.critical).toBe(0);
      expect(dist.overload).toBe(0);
    });
  });

  describe('snapshot', () => {
    it('should create snapshot of all resources', () => {
      manager.addResource({
        id: 'res-1',
        name: 'Resource 1',
        type: 'server',
        count: 2,
        availability: [],
      });
      manager.addResource({
        id: 'res-2',
        name: 'Resource 2',
        type: 'server',
        count: 3,
        availability: [],
      });

      manager.allocate(['res-1'], 'proc-1', 50, 0);
      manager.updateUtilization(0, 100);

      const snapshot = manager.snapshot();

      expect(snapshot).toHaveLength(2);
      expect(snapshot[0]?.id).toBe('res-1');
      expect(snapshot[0]?.metrics.avgUtilization).toBeGreaterThan(0);
    });
  });

  describe('reset', () => {
    beforeEach(() => {
      manager.addResource({
        id: 'res-1',
        name: 'Resource',
        type: 'server',
        count: 1,
        availability: [],
      });
    });

    it('should clear all tracking data', () => {
      manager.allocate(['res-1'], 'proc-1', 50, 0);
      manager.updateUtilization(0, 100);

      manager.reset();

      expect(manager.getAverageUtilization('res-1')).toBe(0);
      expect(manager.getContentionCount('res-1')).toBe(0);
      expect(manager.getAvailableCapacity(['res-1'], 100, 0)).toBe(100);
    });
  });

  describe('getAllResourceIds', () => {
    it('should return all resource IDs', () => {
      manager.addResource({
        id: 'res-1',
        name: 'Resource 1',
        type: 'server',
        count: 1,
        availability: [],
      });
      manager.addResource({
        id: 'res-2',
        name: 'Resource 2',
        type: 'server',
        count: 1,
        availability: [],
      });

      const ids = manager.getAllResourceIds();
      expect(ids).toEqual(['res-1', 'res-2']);
    });
  });
});
