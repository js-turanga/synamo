import { describe, it, expect, beforeEach } from 'vitest';
import { Simulation } from '../../src/Simulation';
import { MetricsObserver } from '../../src/observers/MetricsObserver';

describe('MetricsObserver', () => {
  let sim: Simulation;
  let observer: MetricsObserver;
  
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
    sim.addEntity({
      type: 'Customer',
      count: 10,
      arrivalDistribution: { type: 'uniform', value: 1 },
      complexity: 1
    });
    
    observer = new MetricsObserver(sim);
  });
  
  describe('Constructor', () => {
    it('should create observer instance', () => {
      expect(observer).toBeDefined();
    });
  });
  
  describe('Event Subscriptions', () => {
    it('should subscribe to interval events', async () => {
      let eventCount = 0;
      
      observer.on('interval', (data) => {
        eventCount++;
        expect(data.time).toBeGreaterThanOrEqual(0);
        expect(data.interval).toBeGreaterThanOrEqual(0);
        expect(data.progress).toBeGreaterThanOrEqual(0);
      });
      
      await sim.run();
      
      expect(eventCount).toBeGreaterThan(0);
    });
    
    it('should subscribe to entity.completed events', async () => {
      let completedCount = 0;
      
      observer.on('entity.completed', (data) => {
        completedCount++;
        expect(data.entity).toBeDefined();
      });
      
      await sim.run();
      
      expect(completedCount).toBeGreaterThan(0);
    });
    
    it('should chain multiple subscriptions', () => {
      const result = observer
        .on('interval', () => {})
        .on('entity.completed', () => {});
      
      expect(result).toBe(observer);
    });
  });
  
  describe('Event Removal', () => {
    it('should remove specific callback', async () => {
      let count1 = 0;
      let count2 = 0;
      
      const callback1 = () => { count1++; };
      const callback2 = () => { count2++; };
      
      observer.on('interval', callback1);
      observer.on('interval', callback2);
      observer.off('interval', callback1);
      
      await sim.run();
      
      expect(count1).toBe(0);
      expect(count2).toBeGreaterThan(0);
    });
    
    it('should remove all callbacks for event', async () => {
      let count = 0;
      
      observer.on('interval', () => { count++; });
      observer.on('interval', () => { count++; });
      observer.off('interval');
      
      await sim.run();
      
      expect(count).toBe(0);
    });
  });
  
  describe('Threshold Monitoring', () => {
    it('should trigger on gt threshold', async () => {
      // Create simulation with WIP buildup
      const testSim = new Simulation({
        id: 'threshold-test',
        name: 'Threshold Test',
        interval: 1,
        steps: 30,
        warmup: 0,
        seed: 12345
      });
      
      testSim.addResource({ id: 'r1', name: 'Resource', type: 'human', count: 1 });
      testSim.addNode({ id: 'start', name: 'Start', type: 'entry' });
      testSim.addNode({ 
        id: 'process', 
        name: 'Process', 
        type: 'atomic',
        processor: { 
          resourceIds: ['r1']
        }
      });
      testSim.addNode({ id: 'end', name: 'End', type: 'exit' });
      testSim.addFlow({ id: 'f1', from: 'start', to: 'process' });
      testSim.addFlow({ id: 'f2', from: 'process', to: 'end' });
      
      // Entities arrive every second, processing takes 5 seconds
      // This guarantees WIP buildup
      testSim.addEntity({
        type: 'Customer',
        count: 20,
        arrivalDistribution: { type: 'constant', value: 1 },
        complexity: 1
      });
      
      const testObserver = new MetricsObserver(testSim);
      let triggered = false;
      
      testObserver.onThreshold('wip', 0, 'gt', () => {
        triggered = true;
      });
      
      await testSim.run();
      
      // With arrivals every 1s and processing 5s, WIP MUST be > 0
      expect(triggered).toBe(true);
    });
    
    it('should not trigger if condition not met', async () => {
      let triggered = false;
      
      observer.onThreshold('wip', 1000, 'gt', () => {
        triggered = true;
      });
      
      await sim.run();
      
      // WIP unlikely to exceed 1000 in small test
      expect(triggered).toBe(false);
    });
  });
  
  describe('getCurrentMetrics', () => {
    it('should return null before simulation starts', () => {
      const metrics = observer.getCurrentMetrics();
      expect(metrics).toBeNull();
    });
    
    it('should return metrics during simulation', async () => {
      let metricsSnapshot: any = null;
      
      observer.on('interval', () => {
        metricsSnapshot = observer.getCurrentMetrics();
      });
      
      await sim.run();
      
      expect(metricsSnapshot).not.toBeNull();
      expect(metricsSnapshot.metrics).toBeDefined();
    });
  });
  
  describe('clear', () => {
    it('should remove all listeners', async () => {
      let count = 0;
      
      observer.on('interval', () => { count++; });
      observer.onThreshold('wip', 0, 'gt', () => { count++; });
      observer.clear();
      
      await sim.run();
      
      expect(count).toBe(0);
    });
  });
});
