import { describe, it, expect, beforeEach } from 'vitest';
import { Queue } from '../../src/core/Queue';
import { Entity } from '../../src/core/Entity';

describe('Queue', () => {
  let queue: Queue;

  beforeEach(() => {
    queue = new Queue();
  });

  describe('constructor', () => {
    it('should create queue with default config', () => {
      const q = new Queue();
      expect(q.length()).toBe(0);
      expect(q.getCapacity()).toBe(-1);
      expect(q.getStrategyType()).toBe('FIFO');
    });

    it('should accept custom capacity', () => {
      const q = new Queue({ capacity: 10 });
      expect(q.getCapacity()).toBe(10);
    });

    it('should accept custom strategy', () => {
      const q = new Queue({ strategy: 'HPF' });
      expect(q.getStrategyType()).toBe('HPF');
    });

    it('should validate capacity', () => {
      expect(() => new Queue({ capacity: -2 })).toThrow(/must be -1/);
      expect(() => new Queue({ capacity: 1.5 })).toThrow(/must be an integer/);
    });

    it('should accept aging config', () => {
      const q = new Queue({
        aging: { enabled: true, priorityIncrement: 1, interval: 60 },
      });
      expect(q.length()).toBe(0);
    });

    it('should validate aging config', () => {
      expect(
        () =>
          new Queue({
            aging: { enabled: true, priorityIncrement: -1, interval: 60 },
          })
      ).toThrow(/non-negative/);
    });
  });

  describe('enqueue', () => {
    it('should add entity to queue', () => {
      const entity = new Entity({ type: 'Customer' });
      const result = queue.enqueue(entity, 0);

      expect(result).toBe(true);
      expect(queue.length()).toBe(1);
    });

    it('should add preempt time to wait time', () => {
      const q = new Queue({ preemptTime: 5 });
      const entity = new Entity({ type: 'Customer' });

      q.enqueue(entity, 0);
      expect(entity.stats.waitTime).toBe(5);
    });

    it('should reject when full', () => {
      const q = new Queue({ capacity: 2 });
      const e1 = new Entity({ type: 'Customer' });
      const e2 = new Entity({ type: 'Customer' });
      const e3 = new Entity({ type: 'Customer' });

      expect(q.enqueue(e1, 0)).toBe(true);
      expect(q.enqueue(e2, 0)).toBe(true);
      expect(q.enqueue(e3, 0)).toBe(false); // Full

      expect(q.length()).toBe(2);
    });

    it('should sort according to strategy', () => {
      const q = new Queue({ strategy: 'HPF' });
      const e1 = new Entity({ type: 'A', priority: 30 });
      const e2 = new Entity({ type: 'B', priority: 70 });
      const e3 = new Entity({ type: 'C', priority: 50 });

      q.enqueue(e1, 0);
      q.enqueue(e2, 0);
      q.enqueue(e3, 0);

      const peek = q.peek();
      expect(peek?.priority).toBe(70); // Highest
    });
  });

  describe('dequeue', () => {
    it('should remove and return first entity', () => {
      const entity = new Entity({ type: 'Customer', id: 'e1' });
      queue.enqueue(entity, 0);

      const dequeued = queue.dequeue(10);
      expect(dequeued?.id).toBe('e1');
      expect(queue.length()).toBe(0);
    });

    it('should return null when empty', () => {
      const dequeued = queue.dequeue(0);
      expect(dequeued).toBeNull();
    });

    it('should add resume time to wait time', () => {
      const q = new Queue({ resumeTime: 10 });
      const entity = new Entity({ type: 'Customer' });
      q.enqueue(entity, 0);

      q.dequeue(5);  // Dequeue after 5 time units
      // waitTime = queueTime (5) + resumeTime (10) = 15
      expect(entity.stats.waitTime).toBe(15);
    });

    it('should maintain FIFO order', () => {
      const e1 = new Entity({ type: 'A', id: 'e1' });
      const e2 = new Entity({ type: 'B', id: 'e2' });
      const e3 = new Entity({ type: 'C', id: 'e3' });

      queue.enqueue(e1, 0);
      queue.enqueue(e2, 0);
      queue.enqueue(e3, 0);

      expect(queue.dequeue(10)?.id).toBe('e1');
      expect(queue.dequeue(10)?.id).toBe('e2');
      expect(queue.dequeue(10)?.id).toBe('e3');
    });
  });

  describe('dequeueAll', () => {
    it('should remove all entities', () => {
      queue.enqueue(new Entity({ type: 'A' }), 0);
      queue.enqueue(new Entity({ type: 'B' }), 0);
      queue.enqueue(new Entity({ type: 'C' }), 0);

      const all = queue.dequeueAll(10);
      expect(all).toHaveLength(3);
      expect(queue.length()).toBe(0);
    });

    it('should return empty array when empty', () => {
      const all = queue.dequeueAll(0);
      expect(all).toEqual([]);
    });

    it('should add resume time to all', () => {
      const q = new Queue({ resumeTime: 10 });
      const e1 = new Entity({ type: 'A' });
      const e2 = new Entity({ type: 'B' });

      q.enqueue(e1, 0);
      q.enqueue(e2, 0);

      q.dequeueAll(5);  // Dequeue after 5 time units
      // waitTime = queueTime (5) + resumeTime (10) = 15
      expect(e1.stats.waitTime).toBe(15);
      expect(e2.stats.waitTime).toBe(15);
    });
  });

  describe('peek', () => {
    it('should return first entity without removing', () => {
      const entity = new Entity({ type: 'Customer', id: 'e1' });
      queue.enqueue(entity, 0);

      const peeked = queue.peek();
      expect(peeked?.id).toBe('e1');
      expect(queue.length()).toBe(1); // Still there
    });

    it('should return null when empty', () => {
      const peeked = queue.peek();
      expect(peeked).toBeNull();
    });
  });

  describe('isEmpty', () => {
    it('should return true when empty', () => {
      expect(queue.isEmpty()).toBe(true);
    });

    it('should return false when not empty', () => {
      queue.enqueue(new Entity({ type: 'Customer' }), 0);
      expect(queue.isEmpty()).toBe(false);
    });
  });

  describe('isFull', () => {
    it('should return false for unlimited queue', () => {
      const q = new Queue({ capacity: -1 });
      expect(q.isFull()).toBe(false);

      q.enqueue(new Entity({ type: 'A' }), 0);
      q.enqueue(new Entity({ type: 'B' }), 0);
      expect(q.isFull()).toBe(false);
    });

    it('should return true when at capacity', () => {
      const q = new Queue({ capacity: 2 });
      q.enqueue(new Entity({ type: 'A' }), 0);
      q.enqueue(new Entity({ type: 'B' }), 0);

      expect(q.isFull()).toBe(true);
    });

    it('should return false before capacity', () => {
      const q = new Queue({ capacity: 2 });
      q.enqueue(new Entity({ type: 'A' }), 0);

      expect(q.isFull()).toBe(false);
    });
  });

  describe('length', () => {
    it('should return correct length', () => {
      expect(queue.length()).toBe(0);

      queue.enqueue(new Entity({ type: 'A' }), 0);
      expect(queue.length()).toBe(1);

      queue.enqueue(new Entity({ type: 'B' }), 0);
      expect(queue.length()).toBe(2);

      queue.dequeue(0);
      expect(queue.length()).toBe(1);
    });
  });

  describe('findEntity', () => {
    it('should find entity by ID', () => {
      const entity = new Entity({ type: 'Customer', id: 'e1' });
      queue.enqueue(entity, 0);

      const found = queue.findEntity('e1');
      expect(found?.id).toBe('e1');
    });

    it('should return null if not found', () => {
      const found = queue.findEntity('non-existent');
      expect(found).toBeNull();
    });
  });

  describe('reprioritize', () => {
    it('should change entity priority and re-sort', () => {
      const q = new Queue({ strategy: 'HPF' });
      const e1 = new Entity({ type: 'A', id: 'e1', priority: 30 });
      const e2 = new Entity({ type: 'B', id: 'e2', priority: 70 });

      q.enqueue(e1, 0);
      q.enqueue(e2, 0);

      expect(q.peek()?.id).toBe('e2'); // Higher priority

      // Reprioritize e1 to be highest
      q.reprioritize('e1', 90);
      expect(q.peek()?.id).toBe('e1'); // Now highest
    });

    it('should do nothing if entity not found', () => {
      const q = new Queue({ strategy: 'FIFO' });
      q.reprioritize('non-existent', 90);
      // Should not throw
    });
  });

  describe('aging', () => {
    it('should increase priority over time', () => {
      const q = new Queue({
        strategy: 'HPF',
        aging: { enabled: true, priorityIncrement: 5, interval: 10 },
      });

      const e1 = new Entity({ type: 'A', id: 'e1', priority: 30 });
      const e2 = new Entity({ type: 'B', id: 'e2', priority: 70 });
      e1.stats.createdAt = 0;
      e2.stats.createdAt = 0;

      q.enqueue(e1, 0);
      q.enqueue(e2, 0);

      expect(q.peek()?.id).toBe('e2'); // e2 higher priority

      // Fast-forward time and enqueue new entity (triggers aging)
      const e3 = new Entity({ type: 'C', id: 'e3', priority: 50 });
      e3.stats.createdAt = 20;
      q.enqueue(e3, 20);

      // e1 waited 2 intervals (20 / 10), should get +10 priority (30 -> 40)
      // e2 waited 2 intervals, should get +10 priority (70 -> 80)
      // e3 just arrived, priority 50
      // Order should be: e2 (80), e3 (50), e1 (40)
      expect(q.getEntities()[0]?.id).toBe('e2');
    });

    it('should cap priority at 100', () => {
      const q = new Queue({
        aging: { enabled: true, priorityIncrement: 20, interval: 10 },
      });

      const entity = new Entity({ type: 'A', priority: 85 });
      entity.stats.createdAt = 0;
      q.enqueue(entity, 0);

      // Fast-forward, should increase to 100 (capped)
      q.forceAging(20);
      expect(entity.priority).toBe(100);
    });
  });
});
