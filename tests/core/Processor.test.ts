import { describe, it, expect, beforeEach } from 'vitest';
import { Processor } from '../../src/core/Processor';
import { Entity } from '../../src/core/Entity';

describe('Processor', () => {
  let processor: Processor;

  beforeEach(() => {
    processor = new Processor({ resourceIds: ['resource-1'] });
  });

  describe('constructor', () => {
    it('should create processor with resource IDs', () => {
      const proc = new Processor({ resourceIds: ['res-1', 'res-2'] });
      expect(proc.getResourceIds()).toEqual(['res-1', 'res-2']);
    });

    it('should accept WIP limit', () => {
      const proc = new Processor({ resourceIds: ['res-1'], wipLimit: 5 });
      expect(proc.getAvailableSlots()).toBe(5);
    });

    it('should default to no WIP limit', () => {
      const proc = new Processor({ resourceIds: ['res-1'] });
      expect(proc.hasCapacity()).toBe(true);
      expect(proc.getAvailableSlots()).toBe(Infinity);
    });

    it('should accept batch processing config', () => {
      const proc = new Processor({
        resourceIds: ['res-1'],
        batchProcessing: { minBatchSize: 5, maxWaitTime: 100 },
      });
      expect(proc.canStartBatch(3, 0)).toBe(false);
    });
  });

  describe('hasCapacity', () => {
    it('should return true with no WIP limit', () => {
      expect(processor.hasCapacity()).toBe(true);
    });

    it('should return true below WIP limit', () => {
      const proc = new Processor({ resourceIds: ['res-1'], wipLimit: 2 });
      const entity = new Entity({ type: 'Test' });
      proc.startProcessing(entity, 0);

      expect(proc.hasCapacity()).toBe(true);
    });

    it('should return false at WIP limit', () => {
      const proc = new Processor({ resourceIds: ['res-1'], wipLimit: 1 });
      const entity = new Entity({ type: 'Test' });
      proc.startProcessing(entity, 0);

      expect(proc.hasCapacity()).toBe(false);
    });
  });

  describe('getAvailableSlots', () => {
    it('should return Infinity for no limit', () => {
      expect(processor.getAvailableSlots()).toBe(Infinity);
    });

    it('should return correct slots with limit', () => {
      const proc = new Processor({ resourceIds: ['res-1'], wipLimit: 3 });
      expect(proc.getAvailableSlots()).toBe(3);

      const e1 = new Entity({ type: 'Test' });
      proc.startProcessing(e1, 0);
      expect(proc.getAvailableSlots()).toBe(2);
    });
  });

  describe('canStartBatch', () => {
    it('should return true without batch config', () => {
      expect(processor.canStartBatch(1, 0)).toBe(true);
    });

    it('should return true with enough entities', () => {
      const proc = new Processor({
        resourceIds: ['res-1'],
        batchProcessing: { minBatchSize: 5, maxWaitTime: 100 },
      });

      expect(proc.canStartBatch(5, 0)).toBe(true);
      expect(proc.canStartBatch(10, 0)).toBe(true);
    });

    it('should return false without enough entities initially', () => {
      const proc = new Processor({
        resourceIds: ['res-1'],
        batchProcessing: { minBatchSize: 5, maxWaitTime: 100 },
      });

      expect(proc.canStartBatch(3, 0)).toBe(false);
    });

    it('should return true after max wait time', () => {
      const proc = new Processor({
        resourceIds: ['res-1'],
        batchProcessing: { minBatchSize: 5, maxWaitTime: 100 },
      });

      proc.canStartBatch(3, 0); // Start waiting
      expect(proc.canStartBatch(3, 50)).toBe(false); // Not enough time
      expect(proc.canStartBatch(3, 100)).toBe(true); // Max wait reached
    });

    it('should process zero entities after timeout if queue empty', () => {
      const proc = new Processor({
        resourceIds: ['res-1'],
        batchProcessing: { minBatchSize: 5, maxWaitTime: 100 },
      });

      proc.canStartBatch(3, 0);
      expect(proc.canStartBatch(0, 100)).toBe(false); // Queue empty
    });
  });

  describe('startProcessing', () => {
    it('should start processing entity', () => {
      const entity = new Entity({ type: 'Test', id: 'e1', complexity: 100 });
      processor.startProcessing(entity, 0);

      expect(processor.isProcessing('e1')).toBe(true);
      expect(processor.getInProcessCount()).toBe(1);
    });

    it('should track entity progress', () => {
      const entity = new Entity({ type: 'Test', id: 'e1', complexity: 100 });
      processor.startProcessing(entity, 10);

      const progress = processor.getProgress('e1');
      expect(progress?.entityId).toBe('e1');
      expect(progress?.remainingComplexity).toBe(100);
      expect(progress?.processedComplexity).toBe(0);
      expect(progress?.startTime).toBe(10);
    });

    it('should throw when at WIP limit', () => {
      const proc = new Processor({ resourceIds: ['res-1'], wipLimit: 1 });
      const e1 = new Entity({ type: 'Test' });
      const e2 = new Entity({ type: 'Test' });

      proc.startProcessing(e1, 0);
      expect(() => proc.startProcessing(e2, 0)).toThrow(/at WIP limit/);
    });
  });

  describe('advanceProgress', () => {
    it('should advance progress for single entity', () => {
      const entity = new Entity({ type: 'Test', id: 'e1', complexity: 100 });
      processor.startProcessing(entity, 0);

      processor.advanceProgress(20, 10); // Capacity 20, interval 10

      const progress = processor.getProgress('e1');
      expect(progress?.processedComplexity).toBe(20);
      expect(progress?.remainingComplexity).toBe(80);
    });

    it('should split capacity among multiple entities', () => {
      const e1 = new Entity({ type: 'Test', id: 'e1', complexity: 100 });
      const e2 = new Entity({ type: 'Test', id: 'e2', complexity: 100 });

      processor.startProcessing(e1, 0);
      processor.startProcessing(e2, 0);

      processor.advanceProgress(40, 10); // 40 total, 20 each

      expect(processor.getProgress('e1')?.processedComplexity).toBe(20);
      expect(processor.getProgress('e2')?.processedComplexity).toBe(20);
    });

    it('should not over-process (cap at remaining)', () => {
      const entity = new Entity({ type: 'Test', id: 'e1', complexity: 100 });
      processor.startProcessing(entity, 0);

      processor.advanceProgress(150, 10); // More than needed

      const progress = processor.getProgress('e1');
      expect(progress?.processedComplexity).toBe(100);
      expect(progress?.remainingComplexity).toBe(0);
    });

    it('should do nothing with zero capacity', () => {
      const entity = new Entity({ type: 'Test', id: 'e1', complexity: 100 });
      processor.startProcessing(entity, 0);

      processor.advanceProgress(0, 10);

      const progress = processor.getProgress('e1');
      expect(progress?.processedComplexity).toBe(0);
      expect(progress?.remainingComplexity).toBe(100);
    });

    it('should do nothing when no entities', () => {
      processor.advanceProgress(100, 10);
      // Should not throw
    });
  });

  describe('extractCompleted', () => {
    it('should extract completed entities', () => {
      // Test parallel processing: capacity is shared among entities
      const e1 = new Entity({ type: 'Test', id: 'e1', complexity: 50 });  // Smaller complexity
      const e2 = new Entity({ type: 'Test', id: 'e2', complexity: 100 }); // Larger complexity

      processor.startProcessing(e1, 0);
      processor.startProcessing(e2, 0);

      // With 100 capacity and 2 entities: each gets 50
      // e1 needs 50 → will complete
      // e2 needs 100 → will be 50% done
      processor.advanceProgress(100, 10);

      const completed = processor.extractCompleted(30);
      expect(completed).toHaveLength(1);
      expect(completed[0].id).toBe('e1');
      expect(processor.isProcessing('e1')).toBe(false);
      expect(processor.isProcessing('e2')).toBe(true);
    });

    it('should return empty array when none completed', () => {
      const entity = new Entity({ type: 'Test', id: 'e1', complexity: 100 });
      processor.startProcessing(entity, 0);

      const completed = processor.extractCompleted(10);
      expect(completed).toEqual([]);
    });

    it('should handle parallel processing with time-sharing', () => {
      // Verify capacity is shared equally among entities (time-sharing model)
      const e1 = new Entity({ type: 'Test', id: 'e1', complexity: 100 });
      const e2 = new Entity({ type: 'Test', id: 'e2', complexity: 100 });

      processor.startProcessing(e1, 0);
      processor.startProcessing(e2, 0);

      // First interval: 60 capacity → 30 each
      processor.advanceProgress(60, 10);
      
      expect(processor.getProgress('e1')?.processedComplexity).toBe(30);
      expect(processor.getProgress('e2')?.processedComplexity).toBe(30);
      expect(processor.extractCompleted(10)).toEqual([]);

      // Second interval: 80 capacity → 40 each
      processor.advanceProgress(80, 10);
      
      expect(processor.getProgress('e1')?.processedComplexity).toBe(70);
      expect(processor.getProgress('e2')?.processedComplexity).toBe(70);
      expect(processor.extractCompleted(20)).toEqual([]);

      // Third interval: 60 capacity → 30 each (both complete)
      processor.advanceProgress(60, 10);
      
      const completed = processor.extractCompleted(30);
      expect(completed).toHaveLength(2);
      const completedIds = completed.map(e => e.id);
      expect(completedIds).toContain('e1');
      expect(completedIds).toContain('e2');
    });
  });

  describe('suspend and resume', () => {
    it('should suspend entity', () => {
      const entity = new Entity({ type: 'Test', id: 'e1', complexity: 100 });
      processor.startProcessing(entity, 0);
      processor.advanceProgress(30, 10);

      const progress = processor.suspend('e1');

      expect(progress?.entityId).toBe('e1');
      expect(progress?.processedComplexity).toBe(30);
      expect(processor.isProcessing('e1')).toBe(false);
    });

    it('should return null when suspending non-existent entity', () => {
      const progress = processor.suspend('non-existent');
      expect(progress).toBeNull();
    });

    it('should suspend all entities', () => {
      const e1 = new Entity({ type: 'Test', id: 'e1' });
      const e2 = new Entity({ type: 'Test', id: 'e2' });

      processor.startProcessing(e1, 0);
      processor.startProcessing(e2, 0);

      const suspended = processor.suspendAll();

      expect(suspended).toEqual(['e1', 'e2']);
      expect(processor.getInProcessCount()).toBe(0);
    });

    it('should resume entity', () => {
      const entity = new Entity({ type: 'Test', id: 'e1', complexity: 100 });
      entity.setRemainingComplexity(70); // Partially processed

      processor.resume(entity, 10);

      expect(processor.isProcessing('e1')).toBe(true);
      const progress = processor.getProgress('e1');
      expect(progress?.remainingComplexity).toBe(70);
      expect(progress?.processedComplexity).toBe(30);
    });

    it('should throw when resuming at WIP limit', () => {
      const proc = new Processor({ resourceIds: ['res-1'], wipLimit: 1 });
      const e1 = new Entity({ type: 'Test', id: 'e1' });
      const e2 = new Entity({ type: 'Test', id: 'e2' });

      proc.startProcessing(e1, 0);

      expect(() => proc.resume(e2, 0)).toThrow(/at WIP limit/);
    });
  });

  describe('utility methods', () => {
    it('should check if processing entity', () => {
      const entity = new Entity({ type: 'Test', id: 'e1' });
      expect(processor.isProcessing('e1')).toBe(false);

      processor.startProcessing(entity, 0);
      expect(processor.isProcessing('e1')).toBe(true);
    });

    it('should get in-process entity IDs', () => {
      const e1 = new Entity({ type: 'Test', id: 'e1' });
      const e2 = new Entity({ type: 'Test', id: 'e2' });

      processor.startProcessing(e1, 0);
      processor.startProcessing(e2, 0);

      expect(processor.getInProcessEntityIds()).toEqual(['e1', 'e2']);
    });

    it('should check if has entities in process', () => {
      expect(processor.hasEntitiesInProcess()).toBe(false);

      const entity = new Entity({ type: 'Test' });
      processor.startProcessing(entity, 0);

      expect(processor.hasEntitiesInProcess()).toBe(true);
    });

    it('should calculate utilization', () => {
      const proc = new Processor({ resourceIds: ['res-1'], wipLimit: 4 });

      expect(proc.getUtilization()).toBe(0);

      proc.startProcessing(new Entity({ type: 'Test' }), 0);
      expect(proc.getUtilization()).toBe(0.25);

      proc.startProcessing(new Entity({ type: 'Test' }), 0);
      expect(proc.getUtilization()).toBe(0.5);
    });

    it('should get total remaining complexity', () => {
      const e1 = new Entity({ type: 'Test', complexity: 100 });
      const e2 = new Entity({ type: 'Test', complexity: 200 });

      processor.startProcessing(e1, 0);
      processor.startProcessing(e2, 0);

      expect(processor.getTotalRemainingComplexity()).toBe(300);

      processor.advanceProgress(50, 10);
      expect(processor.getTotalRemainingComplexity()).toBe(250);
    });

    it('should clear all entities', () => {
      const e1 = new Entity({ type: 'Test' });
      const e2 = new Entity({ type: 'Test' });

      processor.startProcessing(e1, 0);
      processor.startProcessing(e2, 0);

      processor.clear();

      expect(processor.getInProcessCount()).toBe(0);
    });
  });

  describe('snapshot', () => {
    it('should create processor snapshot', () => {
      const e1 = new Entity({ type: 'Test', id: 'e1', complexity: 100 });
      processor.startProcessing(e1, 0);
      processor.advanceProgress(30, 10);

      const snapshot = processor.snapshot();

      expect(snapshot.entitiesInProcess).toBe(1);
      expect(snapshot.entityProgress).toHaveLength(1);
      expect(snapshot.entityProgress[0]?.entityId).toBe('e1');
      expect(snapshot.entityProgress[0]?.processedComplexity).toBe(30);
    });
  });
});
