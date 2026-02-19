import { describe, it, expect, vi } from 'vitest';
import { Simulation } from '../../src/Simulation';

describe('Simulation - Integration', () => {
  describe('constructor', () => {
    it('should create simulation with config', () => {
      const sim = new Simulation({
        id: 'test-sim',
        name: 'Test Simulation',
        interval: '1m',
        steps: 100,
        warmup: 10,
        start: { day: 'Monday', time: '09:00' },
        seed: 12345,
      });

      expect(sim.getState()).toBe('idle');
    });
  });

  describe('modeling', () => {
    it('should add entity type', () => {
      const sim = new Simulation({
        id: 'test',
        name: 'Test',
        interval: 60,
        steps: 10,
        warmup: 0,
        start: { day: 'Monday', time: '09:00' },
      });

      sim.addEntity({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 5 },
      });

      const stats = sim.getEntityStats();
      expect(stats.byType).toHaveLength(1);
    });

    it('should add multiple entities', () => {
      const sim = new Simulation({
        id: 'test',
        name: 'Test',
        interval: 60,
        steps: 10,
        warmup: 0,
        start: { day: 'Monday', time: '09:00' },
      });

      sim.addEntities([
        {
          type: 'Customer',
          count: 10,
          arrivalDistribution: { type: 'uniform', value: 5 },
        },
        {
          type: 'Order',
          count: 20,
          arrivalDistribution: { type: 'exponential', mean: 3 },
        },
      ]);

      const stats = sim.getEntityStats();
      expect(stats.byType).toHaveLength(2);
    });
  });

  describe('execution', () => {
    it('should start simulation', async () => {
      const sim = new Simulation({
        id: 'test',
        name: 'Test',
        interval: 60,
        steps: 5,
        warmup: 0,
        start: { day: 'Monday', time: '09:00' },
        seed: 12345,
      });

      sim.addEntity({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 5 },
      });

      await sim.start();
      expect(sim.getState()).toBe('running');
    });

    it('should execute steps', async () => {
      const sim = new Simulation({
        id: 'test',
        name: 'Test',
        interval: 60,
        steps: 5,
        warmup: 0,
        start: { day: 'Monday', time: '09:00' },
        seed: 12345,
      });

      sim.addEntity({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 1 },
      });

      await sim.start();

      const snapshot1 = await sim.step();
      expect(snapshot1?.interval).toBe(0);

      const snapshot2 = await sim.step();
      expect(snapshot2?.interval).toBe(1);
    });

    it('should pause and resume', async () => {
      const sim = new Simulation({
        id: 'test',
        name: 'Test',
        interval: 60,
        steps: 10,
        warmup: 0,
        start: { day: 'Monday', time: '09:00' },
      });

      await sim.start();

      sim.pause();
      expect(sim.getState()).toBe('paused');

      sim.resume();
      expect(sim.getState()).toBe('running');
    });

    it('should stop simulation', async () => {
      const sim = new Simulation({
        id: 'test',
        name: 'Test',
        interval: 60,
        steps: 10,
        warmup: 0,
        start: { day: 'Monday', time: '09:00' },
      });

      await sim.start();

      sim.stop();
      expect(sim.getState()).toBe('stopped');
    });

    it('should set speed', async () => {
      const sim = new Simulation({
        id: 'test',
        name: 'Test',
        interval: 60,
        steps: 10,
        warmup: 0,
        start: { day: 'Monday', time: '09:00' },
      });

      await sim.start();
      sim.setSpeed(2.0);

      // Should not throw
    });

    it('should run to completion', async () => {
      const sim = new Simulation({
        id: 'test',
        name: 'Test',
        interval: 60,
        steps: 3,
        warmup: 0,
        start: { day: 'Monday', time: '09:00' },
        seed: 12345,
      });

      sim.addEntity({
        type: 'Customer',
        count: 5,
        arrivalDistribution: { type: 'uniform', value: 1 },
      });

      const finalSnapshot = await sim.run();

      expect(finalSnapshot).not.toBeNull();
      expect(sim.getState()).toBe('completed');
    });
  });

  describe('time traversal', () => {
    it('should seek to interval', async () => {
      const sim = new Simulation({
        id: 'test',
        name: 'Test',
        interval: 60,
        steps: 5,
        warmup: 0,
        start: { day: 'Monday', time: '09:00' },
      });

      await sim.start();
      await sim.step();
      await sim.step();
      await sim.step();

      const snapshot = sim.seek(1);
      expect(snapshot?.interval).toBe(1);
    });

    it('should rewind', async () => {
      const sim = new Simulation({
        id: 'test',
        name: 'Test',
        interval: 60,
        steps: 5,
        warmup: 0,
        start: { day: 'Monday', time: '09:00' },
      });

      await sim.start();
      await sim.step();
      await sim.step();

      const snapshot = sim.rewind(1);
      expect(snapshot?.interval).toBeLessThan(2);
    });

    it('should fast-forward', async () => {
      const sim = new Simulation({
        id: 'test',
        name: 'Test',
        interval: 60,
        steps: 5,
        warmup: 0,
        start: { day: 'Monday', time: '09:00' },
      });

      await sim.start();

      const snapshot = sim.fastForward(1);
      expect(snapshot).not.toBeNull();
    });

    it('should get current snapshot', async () => {
      const sim = new Simulation({
        id: 'test',
        name: 'Test',
        interval: 60,
        steps: 5,
        warmup: 0,
        start: { day: 'Monday', time: '09:00' },
      });

      await sim.start();
      await sim.step();

      const snapshot = sim.getCurrentSnapshot();
      expect(snapshot).not.toBeNull();
    });
  });

  describe('observation', () => {
    it('should register event listeners', async () => {
      const sim = new Simulation({
        id: 'test',
        name: 'Test',
        interval: 60,
        steps: 3,
        warmup: 0,
        start: { day: 'Monday', time: '09:00' },
      });

      const startListener = vi.fn();
      sim.on('start', startListener);

      await sim.start();

      expect(startListener).toHaveBeenCalled();
    });

    it('should observe with callback', async () => {
      const sim = new Simulation({
        id: 'test',
        name: 'Test',
        interval: 60,
        steps: 2,
        warmup: 0,
        start: { day: 'Monday', time: '09:00' },
      });

      const snapshots: number[] = [];
      sim.observe((snapshot) => {
        snapshots.push(snapshot.interval);
      });

      await sim.start();
      await sim.step();
      await sim.step();

      expect(snapshots.length).toBeGreaterThan(0);
    });

    it('should remove event listener', async () => {
      const sim = new Simulation({
        id: 'test',
        name: 'Test',
        interval: 60,
        steps: 3,
        warmup: 0,
        start: { day: 'Monday', time: '09:00' },
      });

      const listener = vi.fn();
      sim.on('start', listener);
      sim.off('start', listener);

      await sim.start();

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('queries', () => {
    it('should get timeline stats', async () => {
      const sim = new Simulation({
        id: 'test',
        name: 'Test',
        interval: 60,
        steps: 3,
        warmup: 1,
        start: { day: 'Monday', time: '09:00' },
      });

      await sim.start();
      await sim.step();
      await sim.step();

      const stats = sim.getTimelineStats();
      expect(stats.totalSnapshots).toBeGreaterThan(0);
    });

    it('should get entity stats', async () => {
      const sim = new Simulation({
        id: 'test',
        name: 'Test',
        interval: 60,
        steps: 5,
        warmup: 0,
        start: { day: 'Monday', time: '09:00' },
        seed: 12345,
      });

      sim.addEntity({
        type: 'Customer',
        count: 10,
        arrivalDistribution: { type: 'uniform', value: 1 },
      });

      await sim.start();
      await sim.step();
      await sim.step();

      const stats = sim.getEntityStats();
      expect(stats.total).toBeGreaterThan(0);
    });
  });

  describe('reset', () => {
    it('should reset simulation', async () => {
      const sim = new Simulation({
        id: 'test',
        name: 'Test',
        interval: 60,
        steps: 5,
        warmup: 0,
        start: { day: 'Monday', time: '09:00' },
      });

      await sim.start();
      await sim.step();

      sim.reset();

      expect(sim.getState()).toBe('idle');
      expect(sim.getCurrentInterval()).toBe(0);
    });
  });
});
