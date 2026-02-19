import { describe, it, expect, beforeEach } from 'vitest';
import {
  FIFOStrategy,
  LIFOStrategy,
  HPFStrategy,
  LPFStrategy,
  SJFStrategy,
  EDDStrategy,
  createQueueStrategy,
} from '../../src/core/QueueStrategy';
import { Entity } from '../../src/core/Entity';

describe('QueueStrategy', () => {
  describe('FIFOStrategy', () => {
    it('should maintain insertion order', () => {
      const strategy = new FIFOStrategy();
      const entities = [
        new Entity({ type: 'A', id: 'e1', priority: 30 }),
        new Entity({ type: 'B', id: 'e2', priority: 70 }),
        new Entity({ type: 'C', id: 'e3', priority: 50 }),
      ];

      strategy.sort(entities);

      expect(entities.map((e) => e.id)).toEqual(['e1', 'e2', 'e3']);
    });

    it('should return correct type', () => {
      const strategy = new FIFOStrategy();
      expect(strategy.getType()).toBe('FIFO');
    });
  });

  describe('LIFOStrategy', () => {
    it('should reverse order', () => {
      const strategy = new LIFOStrategy();
      const entities = [
        new Entity({ type: 'A', id: 'e1' }),
        new Entity({ type: 'B', id: 'e2' }),
        new Entity({ type: 'C', id: 'e3' }),
      ];

      strategy.sort(entities);

      expect(entities.map((e) => e.id)).toEqual(['e3', 'e2', 'e1']);
    });

    it('should return correct type', () => {
      const strategy = new LIFOStrategy();
      expect(strategy.getType()).toBe('LIFO');
    });
  });

  describe('HPFStrategy', () => {
    it('should sort by priority descending', () => {
      const strategy = new HPFStrategy();
      const entities = [
        new Entity({ type: 'A', id: 'e1', priority: 30 }),
        new Entity({ type: 'B', id: 'e2', priority: 70 }),
        new Entity({ type: 'C', id: 'e3', priority: 50 }),
      ];

      strategy.sort(entities);

      expect(entities.map((e) => e.id)).toEqual(['e2', 'e3', 'e1']); // 70, 50, 30
    });

    it('should use FIFO tiebreaker for equal priorities', () => {
      const strategy = new HPFStrategy();
      const entities = [
        new Entity({ type: 'A', id: 'e1', priority: 50 }),
        new Entity({ type: 'B', id: 'e2', priority: 50 }),
        new Entity({ type: 'C', id: 'e3', priority: 50 }),
      ];
      entities[0]!.stats.createdAt = 10;
      entities[1]!.stats.createdAt = 20;
      entities[2]!.stats.createdAt = 15;

      strategy.sort(entities);

      // Same priority, should be FIFO order by createdAt
      expect(entities.map((e) => e.id)).toEqual(['e1', 'e3', 'e2']); // 10, 15, 20
    });

    it('should return correct type', () => {
      const strategy = new HPFStrategy();
      expect(strategy.getType()).toBe('HPF');
    });
  });

  describe('LPFStrategy', () => {
    it('should sort by priority ascending', () => {
      const strategy = new LPFStrategy();
      const entities = [
        new Entity({ type: 'A', id: 'e1', priority: 30 }),
        new Entity({ type: 'B', id: 'e2', priority: 70 }),
        new Entity({ type: 'C', id: 'e3', priority: 50 }),
      ];

      strategy.sort(entities);

      expect(entities.map((e) => e.id)).toEqual(['e1', 'e3', 'e2']); // 30, 50, 70
    });

    it('should use FIFO tiebreaker for equal priorities', () => {
      const strategy = new LPFStrategy();
      const entities = [
        new Entity({ type: 'A', id: 'e1', priority: 50 }),
        new Entity({ type: 'B', id: 'e2', priority: 50 }),
        new Entity({ type: 'C', id: 'e3', priority: 50 }),
      ];
      entities[0]!.stats.createdAt = 10;
      entities[1]!.stats.createdAt = 20;
      entities[2]!.stats.createdAt = 15;

      strategy.sort(entities);

      expect(entities.map((e) => e.id)).toEqual(['e1', 'e3', 'e2']); // 10, 15, 20
    });

    it('should return correct type', () => {
      const strategy = new LPFStrategy();
      expect(strategy.getType()).toBe('LPF');
    });
  });

  describe('SJFStrategy', () => {
    it('should sort by complexity ascending', () => {
      const strategy = new SJFStrategy();
      const entities = [
        new Entity({ type: 'A', id: 'e1', complexity: 300 }),
        new Entity({ type: 'B', id: 'e2', complexity: 100 }),
        new Entity({ type: 'C', id: 'e3', complexity: 200 }),
      ];

      strategy.sort(entities);

      expect(entities.map((e) => e.id)).toEqual(['e2', 'e3', 'e1']); // 100, 200, 300
    });

    it('should use FIFO tiebreaker for equal complexity', () => {
      const strategy = new SJFStrategy();
      const entities = [
        new Entity({ type: 'A', id: 'e1', complexity: 100 }),
        new Entity({ type: 'B', id: 'e2', complexity: 100 }),
        new Entity({ type: 'C', id: 'e3', complexity: 100 }),
      ];
      entities[0]!.stats.createdAt = 10;
      entities[1]!.stats.createdAt = 20;
      entities[2]!.stats.createdAt = 15;

      strategy.sort(entities);

      expect(entities.map((e) => e.id)).toEqual(['e1', 'e3', 'e2']); // 10, 15, 20
    });

    it('should return correct type', () => {
      const strategy = new SJFStrategy();
      expect(strategy.getType()).toBe('SJF');
    });
  });

  describe('EDDStrategy', () => {
    it('should sort by due date ascending', () => {
      const strategy = new EDDStrategy();
      const entities = [
        new Entity({ type: 'A', id: 'e1', attributes: { dueDate: 300 } }),
        new Entity({ type: 'B', id: 'e2', attributes: { dueDate: 100 } }),
        new Entity({ type: 'C', id: 'e3', attributes: { dueDate: 200 } }),
      ];

      strategy.sort(entities);

      expect(entities.map((e) => e.id)).toEqual(['e2', 'e3', 'e1']); // 100, 200, 300
    });

    it('should use FIFO tiebreaker for equal due dates', () => {
      const strategy = new EDDStrategy();
      const entities = [
        new Entity({ type: 'A', id: 'e1', attributes: { dueDate: 100 } }),
        new Entity({ type: 'B', id: 'e2', attributes: { dueDate: 100 } }),
        new Entity({ type: 'C', id: 'e3', attributes: { dueDate: 100 } }),
      ];
      entities[0]!.stats.createdAt = 10;
      entities[1]!.stats.createdAt = 20;
      entities[2]!.stats.createdAt = 15;

      strategy.sort(entities);

      expect(entities.map((e) => e.id)).toEqual(['e1', 'e3', 'e2']); // 10, 15, 20
    });

    it('should handle entities without due date (treated as Infinity)', () => {
      const strategy = new EDDStrategy();
      const entities = [
        new Entity({ type: 'A', id: 'e1', attributes: { dueDate: 100 } }),
        new Entity({ type: 'B', id: 'e2', attributes: {} }), // No due date
        new Entity({ type: 'C', id: 'e3', attributes: { dueDate: 200 } }),
      ];

      strategy.sort(entities);

      // Entity without due date should be last
      expect(entities.map((e) => e.id)).toEqual(['e1', 'e3', 'e2']);
    });

    it('should return correct type', () => {
      const strategy = new EDDStrategy();
      expect(strategy.getType()).toBe('EDD');
    });
  });

  describe('createQueueStrategy', () => {
    it('should create FIFO strategy', () => {
      const strategy = createQueueStrategy('FIFO');
      expect(strategy.getType()).toBe('FIFO');
    });

    it('should create LIFO strategy', () => {
      const strategy = createQueueStrategy('LIFO');
      expect(strategy.getType()).toBe('LIFO');
    });

    it('should create HPF strategy', () => {
      const strategy = createQueueStrategy('HPF');
      expect(strategy.getType()).toBe('HPF');
    });

    it('should create LPF strategy', () => {
      const strategy = createQueueStrategy('LPF');
      expect(strategy.getType()).toBe('LPF');
    });

    it('should create SJF strategy', () => {
      const strategy = createQueueStrategy('SJF');
      expect(strategy.getType()).toBe('SJF');
    });

    it('should create EDD strategy', () => {
      const strategy = createQueueStrategy('EDD');
      expect(strategy.getType()).toBe('EDD');
    });

    it('should throw on unknown strategy', () => {
      expect(() => createQueueStrategy('UNKNOWN' as any)).toThrow(/Unknown queue strategy/);
    });
  });
});
