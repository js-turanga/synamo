import { describe, it, expect } from 'vitest';
import { Entity } from '../../src/core/Entity';

describe('Entity', () => {
  describe('constructor', () => {
    it('should create entity with required fields', () => {
      const entity = new Entity({ type: 'Customer' });

      expect(entity.id).toBeDefined();
      expect(entity.type).toBe('Customer');
      expect(entity.priority).toBe(50); // default
      expect(entity.complexity).toBe(100); // default
      expect(entity.attributes).toEqual({});
    });

    it('should accept custom id', () => {
      const entity = new Entity({ type: 'Customer', id: 'custom-id' });
      expect(entity.id).toBe('custom-id');
    });

    it('should accept custom priority', () => {
      const entity = new Entity({ type: 'Customer', priority: 75 });
      expect(entity.priority).toBe(75);
    });

    it('should accept custom complexity', () => {
      const entity = new Entity({ type: 'Customer', complexity: 200 });
      expect(entity.complexity).toBe(200);
    });

    it('should accept custom attributes', () => {
      const entity = new Entity({
        type: 'Customer',
        attributes: { region: 'EMEA', vip: true },
      });
      expect(entity.attributes).toEqual({ region: 'EMEA', vip: true });
    });

    it('should initialize stats', () => {
      const entity = new Entity({ type: 'Customer' });
      expect(entity.stats.createdAt).toBe(0);
      expect(entity.stats.leadTime).toBe(0);
      expect(entity.stats.cycleTime).toBe(0);
      expect(entity.stats.processingTime).toBe(0);
      expect(entity.stats.waitTime).toBe(0);
      expect(entity.stats.path).toEqual([]);
    });

    it('should validate priority range', () => {
      expect(() => new Entity({ type: 'Customer', priority: 0 })).toThrow(/between 1 and 100/);
      expect(() => new Entity({ type: 'Customer', priority: 101 })).toThrow(/between 1 and 100/);
      expect(() => new Entity({ type: 'Customer', priority: -1 })).toThrow(/between 1 and 100/);
    });

    it('should validate complexity range', () => {
      expect(() => new Entity({ type: 'Customer', complexity: 0 })).toThrow(/between 1 and 1000/);
      expect(() => new Entity({ type: 'Customer', complexity: 1001 })).toThrow(
        /between 1 and 1000/
      );
      expect(() => new Entity({ type: 'Customer', complexity: -1 })).toThrow(
        /between 1 and 1000/
      );
    });
  });

  describe('enterNode', () => {
    it('should record node in path', () => {
      const entity = new Entity({ type: 'Customer' });
      entity.enterNode('node-1');
      expect(entity.stats.path).toEqual(['node-1']);
    });

    it('should record multiple nodes in order', () => {
      const entity = new Entity({ type: 'Customer' });
      entity.enterNode('node-1');
      entity.enterNode('node-2');
      entity.enterNode('node-3');
      expect(entity.stats.path).toEqual(['node-1', 'node-2', 'node-3']);
    });
  });

  describe('complete', () => {
    it('should set completedAt timestamp', () => {
      const entity = new Entity({ type: 'Customer' });
      entity.stats.createdAt = 10;
      entity.complete(100);
      expect(entity.stats.completedAt).toBe(100);
    });

    it('should calculate lead time', () => {
      const entity = new Entity({ type: 'Customer' });
      entity.stats.createdAt = 10;
      entity.complete(100);
      expect(entity.stats.leadTime).toBe(90);
    });
  });

  describe('isCompleted', () => {
    it('should return false for new entity', () => {
      const entity = new Entity({ type: 'Customer' });
      expect(entity.isCompleted()).toBe(false);
    });

    it('should return true after completion', () => {
      const entity = new Entity({ type: 'Customer' });
      entity.complete(100);
      expect(entity.isCompleted()).toBe(true);
    });
  });

  describe('getRemainingComplexity', () => {
    it('should return full complexity initially', () => {
      const entity = new Entity({ type: 'Customer', complexity: 200 });
      expect(entity.getRemainingComplexity()).toBe(200);
    });

    it('should return updated remaining complexity', () => {
      const entity = new Entity({ type: 'Customer', complexity: 200 });
      entity.setRemainingComplexity(150);
      expect(entity.getRemainingComplexity()).toBe(150);
    });
  });

  describe('setRemainingComplexity', () => {
    it('should update remaining complexity', () => {
      const entity = new Entity({ type: 'Customer', complexity: 200 });
      entity.setRemainingComplexity(100);
      expect(entity.stats.remainingComplexity).toBe(100);
    });

    it('should not allow negative values', () => {
      const entity = new Entity({ type: 'Customer', complexity: 200 });
      entity.setRemainingComplexity(-10);
      expect(entity.stats.remainingComplexity).toBe(0);
    });
  });

  describe('snapshot', () => {
    it('should create a snapshot of entity state', () => {
      const entity = new Entity({
        type: 'Customer',
        id: 'entity-1',
        priority: 75,
        complexity: 200,
        attributes: { vip: true },
      });
      entity.stats.createdAt = 10;
      entity.enterNode('node-1');

      const snapshot = entity.snapshot();

      expect(snapshot.id).toBe('entity-1');
      expect(snapshot.type).toBe('Customer');
      expect(snapshot.priority).toBe(75);
      expect(snapshot.complexity).toBe(200);
      expect(snapshot.attributes).toEqual({ vip: true });
      expect(snapshot.stats.createdAt).toBe(10);
      expect(snapshot.stats.path).toEqual(['node-1']);
    });

    it('should create independent copy', () => {
      const entity = new Entity({ type: 'Customer', attributes: { vip: true } });
      const snapshot = entity.snapshot();

      // Modify original
      entity.attributes.vip = false;
      entity.enterNode('node-1');

      // Snapshot should be unchanged
      expect(snapshot.attributes.vip).toBe(true);
      expect(snapshot.stats.path).toEqual([]);
    });
  });

  describe('clone', () => {
    it('should create a clone of entity', () => {
      const entity = new Entity({
        type: 'Customer',
        id: 'entity-1',
        priority: 75,
        complexity: 200,
        attributes: { vip: true },
      });
      entity.stats.createdAt = 10;

      const clone = entity.clone();

      expect(clone.id).toBe(entity.id);
      expect(clone.type).toBe(entity.type);
      expect(clone.priority).toBe(entity.priority);
      expect(clone.complexity).toBe(entity.complexity);
      expect(clone.stats.createdAt).toBe(10);
    });

    it('should create independent instance', () => {
      const entity = new Entity({ type: 'Customer', attributes: { vip: true } });
      const clone = entity.clone();

      // Modify original
      entity.priority = 100;
      entity.attributes.vip = false;

      // Clone should be unchanged
      expect(clone.priority).toBe(50);
      expect(clone.attributes.vip).toBe(true);
    });
  });

  describe('getFlowEfficiency', () => {
    it('should return undefined for incomplete entities', () => {
      const entity = new Entity({ type: 'Customer' });
      expect(entity.getFlowEfficiency()).toBeUndefined();
    });

    it('should return undefined for zero cycle time', () => {
      const entity = new Entity({ type: 'Customer' });
      entity.complete(0);  // Completed immediately at time 0
      expect(entity.getFlowEfficiency()).toBeUndefined();
    });

    it('should calculate flow efficiency correctly', () => {
      const entity = new Entity({ type: 'Customer' });
      entity.stats.createdAt = 0;
      entity.stats.firstEnteredAt = 10;
      entity.stats.processingTime = 60;  // 60 time units of actual work
      entity.stats.waitTime = 50;  // 50 time units waiting in queues
      entity.complete(110);  // cycleTime = 110 - 0 = 110

      const efficiency = entity.getFlowEfficiency();
      expect(efficiency).toBeCloseTo(54.5, 1);  // 60/110 * 100 ≈ 54.5%
    });

    it('should handle 100% efficiency (no waiting)', () => {
      const entity = new Entity({ type: 'Customer' });
      entity.stats.createdAt = 0;
      entity.stats.firstEnteredAt = 0;
      entity.stats.processingTime = 50;
      entity.stats.waitTime = 0;
      entity.complete(50);  // cycleTime = 50 - 0 = 50

      const efficiency = entity.getFlowEfficiency();
      expect(efficiency).toBe(100);  // 50/50 * 100 = 100%
    });

    it('should handle low efficiency (lots of waiting)', () => {
      const entity = new Entity({ type: 'Customer' });
      entity.stats.createdAt = 0;
      entity.stats.firstEnteredAt = 10;
      entity.stats.processingTime = 10;  // Only 10 units of work
      entity.stats.waitTime = 90;  // 90 units waiting
      entity.complete(100);  // cycleTime = 100 - 0 = 100

      const efficiency = entity.getFlowEfficiency();
      expect(efficiency).toBe(10);  // 10/100 * 100 = 10%
    });

    it('should clamp to valid range', () => {
      const entity = new Entity({ type: 'Customer' });
      entity.stats.createdAt = 0;
      entity.stats.firstEnteredAt = 10;
      entity.stats.processingTime = 150;  // Edge case: processing > cycle
      entity.stats.waitTime = 0;
      entity.complete(110);  // cycleTime = 110 - 0 = 110

      const efficiency = entity.getFlowEfficiency();
      expect(efficiency).toBeLessThanOrEqual(100);
      expect(efficiency).toBeGreaterThanOrEqual(0);
    });
  });

  describe('priority modification', () => {
    it('should allow priority changes (for aging)', () => {
      const entity = new Entity({ type: 'Customer', priority: 50 });
      entity.priority = 75;
      expect(entity.priority).toBe(75);
    });
  });
});
