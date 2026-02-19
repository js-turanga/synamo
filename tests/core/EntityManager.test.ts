import { describe, it, expect, beforeEach } from 'vitest';
import { EntityManager } from '../../src/core/EntityManager';
import { DistributionSampler } from '../../src/core/DistributionSampler';

describe('EntityManager', () => {
  let manager: EntityManager;
  let sampler: DistributionSampler;

  beforeEach(() => {
    manager = new EntityManager();
    sampler = new DistributionSampler(12345); // deterministic
    manager.setDistributionSampler(sampler);
  });

  describe('addEntityType', () => {
    it('should add entity type configuration', () => {
      manager.addEntityType({
        type: 'Customer',
        count: 100,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });

      expect(manager.getCreatedCount('Customer')).toBe(0);
    });

    it('should validate entity type ID', () => {
      expect(() =>
        manager.addEntityType({
          type: 'Invalid Type',
          count: 100,
          arrivalDistribution: { type: 'uniform', value: 10 },
        })
      ).toThrow(/can only contain/);
    });

    it('should validate positive count', () => {
      expect(() =>
        manager.addEntityType({
          type: 'Customer',
          count: 0,
          arrivalDistribution: { type: 'uniform', value: 10 },
        })
      ).toThrow(/must be positive/);
    });

    it('should accept custom priority and complexity', () => {
      manager.addEntityType({
        type: 'VIPCustomer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 10 },
        priority: 80,
        complexity: 200,
      });

      const entities = manager.createEntities(0);
      expect(entities[0]?.priority).toBe(80);
      expect(entities[0]?.complexity).toBe(200);
    });

    it('should accept custom attributes', () => {
      manager.addEntityType({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 10 },
        attributes: { region: 'EMEA', vip: true },
      });

      const entities = manager.createEntities(0);
      expect(entities[0]?.attributes).toEqual({ region: 'EMEA', vip: true });
    });
  });

  describe('createEntities', () => {
    it('should create first entity at time 0', () => {
      manager.addEntityType({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });

      const entities = manager.createEntities(0);
      expect(entities).toHaveLength(1);
      expect(entities[0]?.type).toBe('Customer');
      expect(entities[0]?.stats.createdAt).toBe(0);
    });

    it('should create entities based on arrival distribution', () => {
      manager.addEntityType({
        type: 'Customer',
        count: 100,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });

      // First arrival at 0
      let entities = manager.createEntities(0);
      expect(entities).toHaveLength(1);

      // No arrival before interval 10
      entities = manager.createEntities(5);
      expect(entities).toHaveLength(0);

      // Second arrival at interval 10
      entities = manager.createEntities(10);
      expect(entities).toHaveLength(1);

      // Third arrival at interval 20
      entities = manager.createEntities(20);
      expect(entities).toHaveLength(1);
    });

    it('should stop creating when count reached', () => {
      manager.addEntityType({
        type: 'Customer',
        count: 2,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });

      manager.createEntities(0); // 1st
      manager.createEntities(10); // 2nd
      const entities = manager.createEntities(20); // should not create 3rd

      expect(entities).toHaveLength(0);
      expect(manager.getCreatedCount('Customer')).toBe(2);
    });

    it('should handle multiple entity types', () => {
      manager.addEntityType({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });
      manager.addEntityType({
        type: 'Order',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 5 },
      });

      // Both arrive at 0
      let entities = manager.createEntities(0);
      expect(entities).toHaveLength(2);
      expect(entities.map((e) => e.type).sort()).toEqual(['Customer', 'Order']);

      // Only Order arrives at 5
      entities = manager.createEntities(5);
      expect(entities).toHaveLength(1);
      expect(entities[0]?.type).toBe('Order');
    });

    it('should throw if sampler not set', () => {
      const newManager = new EntityManager();
      newManager.addEntityType({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });

      expect(() => newManager.createEntities(0)).toThrow(/sampler not set/);
    });

    it('should initialize remaining complexity', () => {
      manager.addEntityType({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 10 },
        complexity: 200,
      });

      const entities = manager.createEntities(0);
      expect(entities[0]?.getRemainingComplexity()).toBe(200);
    });
  });

  describe('getEntity', () => {
    it('should retrieve entity by ID', () => {
      manager.addEntityType({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });

      const created = manager.createEntities(0);
      const entity = manager.getEntity(created[0]!.id);

      expect(entity).toBeDefined();
      expect(entity?.id).toBe(created[0]?.id);
    });

    it('should return undefined for non-existent ID', () => {
      const entity = manager.getEntity('non-existent');
      expect(entity).toBeUndefined();
    });
  });

  describe('getAllEntities', () => {
    it('should return all entities', () => {
      manager.addEntityType({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });

      manager.createEntities(0);
      manager.createEntities(10);
      manager.createEntities(20);

      expect(manager.getAllEntities()).toHaveLength(3);
    });

    it('should return empty array when no entities', () => {
      expect(manager.getAllEntities()).toEqual([]);
    });
  });

  describe('getEntitiesByType', () => {
    it('should filter entities by type', () => {
      manager.addEntityType({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });
      manager.addEntityType({
        type: 'Order',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });

      manager.createEntities(0);
      manager.createEntities(10);

      const customers = manager.getEntitiesByType('Customer');
      const orders = manager.getEntitiesByType('Order');

      expect(customers.length).toBeGreaterThan(0);
      expect(orders.length).toBeGreaterThan(0);
      expect(customers.every((e) => e.type === 'Customer')).toBe(true);
      expect(orders.every((e) => e.type === 'Order')).toBe(true);
    });
  });

  describe('getCompletedEntities', () => {
    it('should return only completed entities', () => {
      manager.addEntityType({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });

      const entity1 = manager.createEntities(0)[0]!;
      const entity2 = manager.createEntities(10)[0]!;

      entity1.complete(100);

      const completed = manager.getCompletedEntities();
      expect(completed).toHaveLength(1);
      expect(completed[0]?.id).toBe(entity1.id);
    });
  });

  describe('getInProcessEntities', () => {
    it('should return only in-process entities', () => {
      manager.addEntityType({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });

      const entity1 = manager.createEntities(0)[0]!;
      const entity2 = manager.createEntities(10)[0]!;

      entity1.complete(100);

      const inProcess = manager.getInProcessEntities();
      expect(inProcess).toHaveLength(1);
      expect(inProcess[0]?.id).toBe(entity2.id);
    });
  });

  describe('removeEntity', () => {
    it('should remove entity by ID', () => {
      manager.addEntityType({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });

      const entity = manager.createEntities(0)[0]!;
      expect(manager.getEntity(entity.id)).toBeDefined();

      manager.removeEntity(entity.id);
      expect(manager.getEntity(entity.id)).toBeUndefined();
    });
  });

  describe('getTotalCreated', () => {
    it('should return total count of entities', () => {
      manager.addEntityType({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });

      manager.createEntities(0);
      manager.createEntities(10);
      manager.createEntities(20);

      expect(manager.getTotalCreated()).toBe(3);
    });
  });

  describe('getCreatedCount', () => {
    it('should return count per type', () => {
      manager.addEntityType({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });
      manager.addEntityType({
        type: 'Order',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });

      manager.createEntities(0);
      manager.createEntities(10);

      expect(manager.getCreatedCount('Customer')).toBeGreaterThan(0);
      expect(manager.getCreatedCount('Order')).toBeGreaterThan(0);
    });

    it('should return 0 for unknown type', () => {
      expect(manager.getCreatedCount('Unknown')).toBe(0);
    });
  });

  describe('snapshot', () => {
    it('should create snapshot of all entities', () => {
      manager.addEntityType({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });

      manager.createEntities(0);
      manager.createEntities(10);

      const snapshot = manager.snapshot();
      expect(snapshot).toHaveLength(2);
      expect(snapshot[0]).toHaveProperty('id');
      expect(snapshot[0]).toHaveProperty('type');
      expect(snapshot[0]).toHaveProperty('stats');
    });
  });

  describe('reset', () => {
    it('should clear all entities and counts', () => {
      manager.addEntityType({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });

      manager.createEntities(0);
      manager.createEntities(10);

      expect(manager.getTotalCreated()).toBeGreaterThan(0);

      manager.reset();

      expect(manager.getTotalCreated()).toBe(0);
      expect(manager.getCreatedCount('Customer')).toBe(0);
    });

    it('should allow creating entities after reset', () => {
      manager.addEntityType({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });

      manager.createEntities(0);
      manager.reset();

      const entities = manager.createEntities(0);
      expect(entities).toHaveLength(1);
    });
  });

  describe('getStatistics', () => {
    it('should return summary statistics', () => {
      manager.addEntityType({
        type: 'Customer',
        count: 5,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });
      manager.addEntityType({
        type: 'Order',
        count: 3,
        arrivalDistribution: { type: 'uniform', value: 10 },
      });

      // Create first batch (both types at interval 0)
      manager.createEntities(0);
      manager.getAllEntities()[0]?.complete(100);

      const stats = manager.getStatistics();

      expect(stats.total).toBe(2); // Customer + Order created at interval 0
      expect(stats.completed).toBe(1);
      expect(stats.inProcess).toBe(1);
      expect(stats.byType).toHaveLength(2);
      expect(stats.byType.find((t) => t.type === 'Customer')).toMatchObject({
        type: 'Customer',
        created: 1,
        target: 5,
      });
      expect(stats.byType.find((t) => t.type === 'Order')).toMatchObject({
        type: 'Order',
        created: 1,
        target: 3,
      });
    });
  });
});
