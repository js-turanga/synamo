import { describe, it, expect } from 'vitest';
import { Node } from '../../src/core/Node';
import { Entity } from '../../src/core/Entity';

describe('Node', () => {
  describe('constructor', () => {
    it('should create atomic node with processor', () => {
      const node = new Node({
        id: 'test-node',
        name: 'Test Node',
        type: 'atomic',
        processor: {
          resourceIds: ['res-1'],
          wipLimit: 2,
        },
      });

      expect(node.id).toBe('test-node');
      expect(node.name).toBe('Test Node');
      expect(node.getProcessor()).toBeDefined();
    });

    it('should create entry node without processor', () => {
      const node = new Node({
        id: 'ENTRY',
        name: 'Entry',
        type: 'entry',
      });

      expect(node.isEntry()).toBe(true);
      expect(node.getProcessor()).toBeUndefined();
    });

    it('should create exit node', () => {
      const node = new Node({
        id: 'EXIT',
        name: 'Exit',
        type: 'exit',
      });

      expect(node.isExit()).toBe(true);
    });
  });

  describe('queue operations', () => {
    let node: Node;

    beforeEach(() => {
      node = new Node({
        id: 'test',
        name: 'Test',
        type: 'atomic',
        processor: {
          resourceIds: ['res-1'],
        },
      });
    });

    it('should enqueue to input', () => {
      const entity = new Entity({ type: 'Test' });
      const result = node.enqueueInput(entity, 0);

      expect(result).toBe(true);
      expect(node.getInputQueueLength()).toBe(1);
    });

    it('should dequeue from input', () => {
      const entity = new Entity({ type: 'Test', id: 'e1' });
      node.enqueueInput(entity, 0);

      const dequeued = node.dequeueInput();
      expect(dequeued?.id).toBe('e1');
      expect(node.getInputQueueLength()).toBe(0);
    });

    it('should enqueue to output', () => {
      const entity = new Entity({ type: 'Test' });
      const result = node.enqueueOutput(entity, 0);

      expect(result).toBe(true);
      expect(node.getOutputQueueLength()).toBe(1);
    });
  });

  describe('processing', () => {
    it('should process entities', () => {
      const node = new Node({
        id: 'test',
        name: 'Test',
        type: 'atomic',
        processor: {
          resourceIds: ['res-1'],
          wipLimit: 2,
        },
      });

      const e1 = new Entity({ type: 'Test', complexity: 100 });
      const e2 = new Entity({ type: 'Test', complexity: 100 });

      node.enqueueInput(e1, 0);
      node.enqueueInput(e2, 0);

      // Process with capacity
      const completed = node.process(50, 10, 0);

      expect(node.getEntitiesInProcess()).toBeGreaterThan(0);
      expect(completed).toEqual([]); // Not completed yet
    });
  });

  describe('capacity check', () => {
    it('should check if has capacity', () => {
      const node = new Node({
        id: 'test',
        name: 'Test',
        type: 'atomic',
        inputQueue: { capacity: 2 },
        processor: {
          resourceIds: ['res-1'],
          wipLimit: 1,
        },
      });

      expect(node.hasCapacity()).toBe(true);

      // Fill input queue
      node.enqueueInput(new Entity({ type: 'Test' }), 0);
      node.enqueueInput(new Entity({ type: 'Test' }), 0);

      expect(node.hasCapacity()).toBe(false); // Queue full
    });
  });

  describe('snapshot', () => {
    it('should create snapshot', () => {
      const node = new Node({
        id: 'test',
        name: 'Test Node',
        type: 'atomic',
        processor: {
          resourceIds: ['res-1'],
        },
      });

      node.enqueueInput(new Entity({ type: 'Test' }), 0);

      const snapshot = node.snapshot();

      expect(snapshot.id).toBe('test');
      expect(snapshot.name).toBe('Test Node');
      expect(snapshot.inputQueueLength).toBe(1);
    });
  });
});
