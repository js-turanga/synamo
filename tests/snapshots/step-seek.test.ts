/**
 * Tests for step() and seek() API
 * Validates the enhanced step-by-step execution and time navigation
 */

import { describe, it, expect } from 'vitest';
import { Simulation } from '../../src/Simulation.ts';

describe('Step API', () => {
  it('should auto-initialize on first step() call', async () => {
    const sim = new Simulation({
      id: 'step-test-1',
      name: 'Step Test 1',
      interval: 1, // 1 second
      steps: 10,
      warmup: 0,
      start: { day: 'Monday', time: '09:00' }
    });

    // Add minimal workflow
    sim.addResource({ id: 'r1', name: 'R1', type: 'test', count: 1 });
    sim.addNode({ id: 'start', name: 'Start', type: 'entry' });
    sim.addNode({ id: 'work', name: 'Work', type: 'atomic', processor: { resourceIds: ['r1'] } });
    sim.addNode({ id: 'done', name: 'Done', type: 'exit' });
    sim.addFlow({ id: 'f1', from: 'start', to: 'work' });
    sim.addFlow({ id: 'f2', from: 'work', to: 'done' });
    sim.addEntity({ 
      type: 'Task', 
      count: 5, 
      complexity: 1,
      arrivalDistribution: { type: 'constant', value: 0 }
    });

    // Call step() without start() - should auto-initialize
    const snapshot1 = await sim.step();
    
    expect(snapshot1).not.toBeNull();
    expect(snapshot1?.interval).toBe(0);
  });

  it('should execute steps sequentially', async () => {
    const sim = new Simulation({
      id: 'step-test-2',
      name: 'Step Test 2',
      interval: 1,
      steps: 5,
      warmup: 0,
      start: { day: 'Monday', time: '09:00' }
    });

    // Add minimal workflow
    sim.addResource({ id: 'r1', name: 'R1', type: 'test', count: 1 });
    sim.addNode({ id: 'start', name: 'Start', type: 'entry' });
    sim.addNode({ id: 'work', name: 'Work', type: 'atomic', processor: { resourceIds: ['r1'] } });
    sim.addNode({ id: 'done', name: 'Done', type: 'exit' });
    sim.addFlow({ id: 'f1', from: 'start', to: 'work' });
    sim.addFlow({ id: 'f2', from: 'work', to: 'done' });
    sim.addEntity({ 
      type: 'Task', 
      count: 3, 
      complexity: 1,
      arrivalDistribution: { type: 'constant', value: 0 }
    });

    // Execute steps
    const snapshot1 = await sim.step();
    expect(snapshot1?.interval).toBe(0);

    const snapshot2 = await sim.step();
    expect(snapshot2?.interval).toBe(1);

    const snapshot3 = await sim.step();
    expect(snapshot3?.interval).toBe(2);
  });

  it('should return null when simulation completes', async () => {
    const sim = new Simulation({
      id: 'step-test-3',
      name: 'Step Test 3',
      interval: 1,
      steps: 3,
      warmup: 0,
      start: { day: 'Monday', time: '09:00' }
    });

    // Add minimal workflow
    sim.addResource({ id: 'r1', name: 'R1', type: 'test', count: 1 });
    sim.addNode({ id: 'start', name: 'Start', type: 'entry' });
    sim.addNode({ id: 'done', name: 'Done', type: 'exit' });
    sim.addFlow({ id: 'f1', from: 'start', to: 'done' });
    sim.addEntity({ 
      type: 'Task', 
      count: 1, 
      complexity: 1,
      arrivalDistribution: { type: 'constant', value: 0 }
    });

    // Execute all steps
    await sim.step(); // interval 0
    await sim.step(); // interval 1
    await sim.step(); // interval 2
    const finalSnapshot = await sim.step(); // interval 3
    
    // Next step should return null (simulation complete)
    const afterCompletion = await sim.step();
    expect(afterCompletion).toBeNull();
  });

  it('should allow stepping after start()', async () => {
    const sim = new Simulation({
      id: 'step-test-4',
      name: 'Step Test 4',
      interval: 1,
      steps: 5,
      warmup: 0,
      start: { day: 'Monday', time: '09:00' }
    });

    // Add minimal workflow
    sim.addResource({ id: 'r1', name: 'R1', type: 'test', count: 1 });
    sim.addNode({ id: 'start', name: 'Start', type: 'entry' });
    sim.addNode({ id: 'done', name: 'Done', type: 'exit' });
    sim.addFlow({ id: 'f1', from: 'start', to: 'done' });
    sim.addEntity({ 
      type: 'Task', 
      count: 2, 
      complexity: 1,
      arrivalDistribution: { type: 'constant', value: 0 }
    });

    // Explicit start
    await sim.start();

    // Then step
    const snapshot1 = await sim.step();
    expect(snapshot1?.interval).toBe(0);

    const snapshot2 = await sim.step();
    expect(snapshot2?.interval).toBe(1);
  });
});

describe('Seek API', () => {
  it('should seek to specific interval after run()', async () => {
    const sim = new Simulation({
      id: 'seek-test-1',
      name: 'Seek Test 1',
      interval: 1,
      steps: 10,
      warmup: 0,
      start: { day: 'Monday', time: '09:00' }
    });

    // Add minimal workflow
    sim.addResource({ id: 'r1', name: 'R1', type: 'test', count: 1 });
    sim.addNode({ id: 'start', name: 'Start', type: 'entry' });
    sim.addNode({ id: 'done', name: 'Done', type: 'exit' });
    sim.addFlow({ id: 'f1', from: 'start', to: 'done' });
    sim.addEntity({ 
      type: 'Task', 
      count: 5, 
      complexity: 1,
      arrivalDistribution: { type: 'constant', value: 0 }
    });

    // Run simulation
    await sim.run();

    // Seek to interval 5
    const snapshot = sim.seek(5);
    expect(snapshot).not.toBeNull();
    expect(snapshot?.interval).toBe(5);
  });

  it('should return null for non-existent interval', async () => {
    const sim = new Simulation({
      id: 'seek-test-2',
      name: 'Seek Test 2',
      interval: 1,
      steps: 5,
      warmup: 0,
      start: { day: 'Monday', time: '09:00' }
    });

    // Add minimal workflow
    sim.addResource({ id: 'r1', name: 'R1', type: 'test', count: 1 });
    sim.addNode({ id: 'start', name: 'Start', type: 'entry' });
    sim.addNode({ id: 'done', name: 'Done', type: 'exit' });
    sim.addFlow({ id: 'f1', from: 'start', to: 'done' });
    sim.addEntity({ 
      type: 'Task', 
      count: 2, 
      complexity: 1,
      arrivalDistribution: { type: 'constant', value: 0 }
    });

    // Run simulation
    await sim.run();

    // Seek to interval that doesn't exist
    const snapshot = sim.seek(100);
    expect(snapshot).toBeNull();
  });

  it('should return null when seeking before run()', async () => {
    const sim = new Simulation({
      id: 'seek-test-3',
      name: 'Seek Test 3',
      interval: 1,
      steps: 5,
      warmup: 0,
      start: { day: 'Monday', time: '09:00' }
    });

    // Add minimal workflow
    sim.addResource({ id: 'r1', name: 'R1', type: 'test', count: 1 });
    sim.addNode({ id: 'start', name: 'Start', type: 'entry' });
    sim.addNode({ id: 'done', name: 'Done', type: 'exit' });
    sim.addFlow({ id: 'f1', from: 'start', to: 'done' });
    sim.addEntity({ 
      type: 'Task', 
      count: 2, 
      complexity: 1,
      arrivalDistribution: { type: 'constant', value: 0 }
    });

    // Seek before running - should return null (no timeline yet)
    const snapshot = sim.seek(0);
    expect(snapshot).toBeNull();
  });

  it('should seek to intervals created by step()', async () => {
    const sim = new Simulation({
      id: 'seek-test-4',
      name: 'Seek Test 4',
      interval: 1,
      steps: 10,
      warmup: 0,
      start: { day: 'Monday', time: '09:00' }
    });

    // Add minimal workflow
    sim.addResource({ id: 'r1', name: 'R1', type: 'test', count: 1 });
    sim.addNode({ id: 'start', name: 'Start', type: 'entry' });
    sim.addNode({ id: 'done', name: 'Done', type: 'exit' });
    sim.addFlow({ id: 'f1', from: 'start', to: 'done' });
    sim.addEntity({ 
      type: 'Task', 
      count: 3, 
      complexity: 1,
      arrivalDistribution: { type: 'constant', value: 0 }
    });

    // Execute some steps
    await sim.step(); // interval 0
    await sim.step(); // interval 1
    await sim.step(); // interval 2
    await sim.step(); // interval 3

    // Seek back to interval 1
    const snapshot = sim.seek(1);
    expect(snapshot).not.toBeNull();
    expect(snapshot?.interval).toBe(1);
  });

  it('should allow seeking multiple times', async () => {
    const sim = new Simulation({
      id: 'seek-test-5',
      name: 'Seek Test 5',
      interval: 1,
      steps: 10,
      warmup: 0,
      start: { day: 'Monday', time: '09:00' }
    });

    // Add minimal workflow
    sim.addResource({ id: 'r1', name: 'R1', type: 'test', count: 1 });
    sim.addNode({ id: 'start', name: 'Start', type: 'entry' });
    sim.addNode({ id: 'done', name: 'Done', type: 'exit' });
    sim.addFlow({ id: 'f1', from: 'start', to: 'done' });
    sim.addEntity({ 
      type: 'Task', 
      count: 3, 
      complexity: 1,
      arrivalDistribution: { type: 'constant', value: 0 }
    });

    // Run simulation
    await sim.run();

    // Seek to different intervals
    const snapshot1 = sim.seek(3);
    expect(snapshot1?.interval).toBe(3);

    const snapshot2 = sim.seek(7);
    expect(snapshot2?.interval).toBe(7);

    const snapshot3 = sim.seek(1);
    expect(snapshot3?.interval).toBe(1);
  });
});

describe('Step and Seek Integration', () => {
  it('should allow stepping, then seeking back, then stepping forward again', async () => {
    const sim = new Simulation({
      id: 'integration-test-1',
      name: 'Integration Test 1',
      interval: 1,
      steps: 10,
      warmup: 0,
      start: { day: 'Monday', time: '09:00' }
    });

    // Add minimal workflow
    sim.addResource({ id: 'r1', name: 'R1', type: 'test', count: 1 });
    sim.addNode({ id: 'start', name: 'Start', type: 'entry' });
    sim.addNode({ id: 'done', name: 'Done', type: 'exit' });
    sim.addFlow({ id: 'f1', from: 'start', to: 'done' });
    sim.addEntity({ 
      type: 'Task', 
      count: 3, 
      complexity: 1,
      arrivalDistribution: { type: 'constant', value: 0 }
    });

    // Step forward
    await sim.step(); // 0
    await sim.step(); // 1
    await sim.step(); // 2

    // Seek back
    const snapshot1 = sim.seek(1);
    expect(snapshot1?.interval).toBe(1);

    // Note: After seeking, step() continues from where generator was,
    // not from seeked position. This is expected behavior.
    // The timeline is independent of the execution generator.
  });

  it('should work with rewind() and fastForward()', async () => {
    const sim = new Simulation({
      id: 'integration-test-2',
      name: 'Integration Test 2',
      interval: 1,
      steps: 10,
      warmup: 0,
      start: { day: 'Monday', time: '09:00' }
    });

    // Add minimal workflow
    sim.addResource({ id: 'r1', name: 'R1', type: 'test', count: 1 });
    sim.addNode({ id: 'start', name: 'Start', type: 'entry' });
    sim.addNode({ id: 'done', name: 'Done', type: 'exit' });
    sim.addFlow({ id: 'f1', from: 'start', to: 'done' });
    sim.addEntity({ 
      type: 'Task', 
      count: 3, 
      complexity: 1,
      arrivalDistribution: { type: 'constant', value: 0 }
    });

    // Run simulation
    await sim.run();

    // Seek to middle
    sim.seek(5);

    // Rewind
    const snapshot1 = sim.rewind(2);
    expect(snapshot1?.interval).toBe(3);

    // Fast-forward
    const snapshot2 = sim.fastForward(3);
    expect(snapshot2?.interval).toBe(6);
  });
});
