/**
 * Complete Manufacturing Simulation Example
 * Demonstrates all features of SYNAMO v2.0
 */

import { Simulation } from '../src/Simulation.ts';

async function runManufacturingExample() {
  console.log('🏭 Manufacturing Process Simulation\n');

  // ============================================
  // 1. CREATE SIMULATION
  // ============================================
  const sim = new Simulation({
    id: 'manufacturing-sim',
    name: 'Manufacturing Process',
    description: 'Simulates a manufacturing line with multiple stages',
    interval: '15m', // 15 minutes per interval
    steps: 192, // 2 days (192 × 15min = 48 hours)
    warmup: 32, // 8 hours warmup
    start: {
      day: 'Monday',
      time: '08:00',
    },
    seed: 42, // Deterministic for reproducibility
    speed: 1.0,
  });

  console.log('✅ Simulation created');

  // ============================================
  // 2. DEFINE RESOURCES
  // ============================================
  sim.addResources([
    {
      id: 'operators',
      name: 'Production Operators',
      type: 'human',
      count: 5,
      availability: [
        { day: 'Monday', startTime: '08:00', endTime: '17:00' },
        { day: 'Tuesday', startTime: '08:00', endTime: '17:00' },
        { day: 'Wednesday', startTime: '08:00', endTime: '17:00' },
        { day: 'Thursday', startTime: '08:00', endTime: '17:00' },
        { day: 'Friday', startTime: '08:00', endTime: '17:00' },
      ],
    },
    {
      id: 'machines',
      name: 'CNC Machines',
      type: 'equipment',
      count: 3,
      availability: [
        { day: 'Monday', startTime: '00:00', endTime: '23:59' },
        { day: 'Tuesday', startTime: '00:00', endTime: '23:59' },
        { day: 'Wednesday', startTime: '00:00', endTime: '23:59' },
        { day: 'Thursday', startTime: '00:00', endTime: '23:59' },
        { day: 'Friday', startTime: '00:00', endTime: '23:59' },
      ],
    },
    {
      id: 'qa-team',
      name: 'Quality Assurance',
      type: 'human',
      count: 2,
      availability: [
        { day: 'Monday', startTime: '08:00', endTime: '17:00' },
        { day: 'Tuesday', startTime: '08:00', endTime: '17:00' },
        { day: 'Wednesday', startTime: '08:00', endTime: '17:00' },
        { day: 'Thursday', startTime: '08:00', endTime: '17:00' },
        { day: 'Friday', startTime: '08:00', endTime: '17:00' },
      ],
    },
  ]);

  console.log('✅ Resources defined: operators, machines, QA team');

  // ============================================
  // 3. DEFINE NODES (PROCESS STAGES)
  // ============================================
  sim.addNodes([
    // Entry node
    {
      id: 'ENTRY',
      name: 'Work Order Entry',
      type: 'entry',
    },
    // Preparation stage
    {
      id: 'preparation',
      name: 'Material Preparation',
      type: 'atomic',
      inputQueue: { strategy: 'FIFO', capacity: 10 },
      outputQueue: { capacity: -1 },
      processor: {
        resourceIds: ['operators'],
        wipLimit: 2
      },
    },
    // Machining stage
    {
      id: 'machining',
      name: 'CNC Machining',
      type: 'atomic',
      inputQueue: {
        strategy: 'HPF', // Highest Priority First
        capacity: 20,
        aging: {
          enabled: true,
          priorityIncrement: 1,
          interval: 60, // Increase priority every hour
        },
      },
      outputQueue: { capacity: -1 },
      processor: {
        resourceIds: ['machines', 'operators'],
        wipLimit: 3
      },
    },
    // Quality check
    {
      id: 'quality-check',
      name: 'Quality Inspection',
      type: 'atomic',
      inputQueue: { strategy: 'FIFO', capacity: 15 },
      outputQueue: { capacity: -1 },
      processor: {
        resourceIds: ['qa-team'],
        wipLimit: 2
      },
    },
    // Exit node
    {
      id: 'EXIT',
      name: 'Completed Orders',
      type: 'exit',
    },
  ]);

  console.log('✅ Process stages defined: preparation → machining → QA');

  // ============================================
  // 4. DEFINE FLOWS (ROUTING)
  // ============================================
  sim.addFlows([
    // Entry → Preparation
    {
      id: 'flow-1',
      from: 'ENTRY',
      to: 'preparation',
      transportTime: '5m',
    },
    // Preparation → Machining
    {
      id: 'flow-2',
      from: 'preparation',
      to: 'machining',
      transportTime: '10m',
    },
    // Machining → QA
    {
      id: 'flow-3',
      from: 'machining',
      to: 'quality-check',
      transportTime: '5m',
    },
    // QA → Exit (passed)
    {
      id: 'flow-4',
      from: 'quality-check',
      to: 'EXIT',
      condition: {
        attribute: 'qa-passed',
        operator: '=',
        value: true,
      },
    },
    // QA → Machining (rework)
    {
      id: 'flow-5',
      from: 'quality-check',
      to: 'machining',
      transportTime: '15m',
      isDefault: true, // If QA fails
    },
  ]);

  console.log('✅ Routing flows defined with conditional logic');

  // ============================================
  // 5. VALIDATE MODEL
  // ============================================
  const validation = sim.validate();
  if (!validation.valid) {
    console.error('❌ Validation errors:', validation.errors);
    return;
  }
  console.log('✅ Model validated (no cycles detected)');

  // ============================================
  // 6. DEFINE WORK ORDERS (ENTITIES)
  // ============================================
  sim.addEntities([
    {
      type: 'StandardOrder',
      count: 100,
      arrivalDistribution: {
        type: 'exponential',
        mean: 2, // Average 2 intervals between arrivals
      },
      priority: 50,
      complexity: 100,
      attributes: {
        'qa-passed': Math.random() > 0.1, // 90% pass rate
      },
    },
    {
      type: 'UrgentOrder',
      count: 20,
      arrivalDistribution: {
        type: 'uniform',
        value: 10, // Every 10 intervals
      },
      priority: 90,
      complexity: 150,
      attributes: {
        'qa-passed': Math.random() > 0.05, // 95% pass rate
      },
    },
  ]);

  console.log('✅ Work orders defined: 100 standard + 20 urgent\n');

  // ============================================
  // 7. SET UP MONITORING
  // ============================================
  let intervalCount = 0;

  sim.on('start', () => {
    console.log('🚀 Simulation started\n');
  });

  sim.on('interval', (data) => {
    const snapshot = data as any;
    intervalCount++;

    // Print status every 10 intervals
    if (intervalCount % 10 === 0) {
      console.log(`📊 Interval ${snapshot.interval}:`);
      console.log(`   Entities created: ${snapshot.metrics.entitiesCreated}`);
      console.log(`   In process: ${snapshot.metrics.entitiesInProcess}`);
      console.log(`   Completed: ${snapshot.metrics.entitiesCompleted}`);
    }
  });

  sim.on('complete', () => {
    console.log('\n✅ Simulation completed!');
  });

  // ============================================
  // 8. RUN SIMULATION
  // ============================================
  console.log('⏳ Running simulation...\n');
  await sim.run();

  // ============================================
  // 9. ANALYZE RESULTS
  // ============================================
  console.log('\n📈 FINAL RESULTS\n');

  const entityStats = sim.getEntityStats();
  console.log('Entity Statistics:');
  console.log(`  Total created: ${entityStats.total}`);
  console.log(`  Completed: ${entityStats.completed}`);
  console.log(`  In process: ${entityStats.inProcess}`);
  console.log('');

  entityStats.byType.forEach((typeStats) => {
    console.log(`  ${typeStats.type}:`);
    console.log(`    Created: ${typeStats.created}/${typeStats.target}`);
  });

  console.log('\n✅ Simulation complete!\n');

  // ============================================
  // 10. DEMONSTRATE TIME TRAVEL
  // ============================================
  console.log('⏪ Time Travel Demo:\n');

  // Go to middle of simulation
  const midpoint = Math.floor(sim.getCurrentInterval() / 2);
  const midSnapshot = sim.seek(midpoint);
  if (midSnapshot) {
    console.log(`Jumped to interval ${midSnapshot.interval}:`);
    console.log(`  Entities: ${midSnapshot.metrics.entitiesCreated}`);
  }

  // Rewind 10 steps
  const rewound = sim.rewind(10);
  if (rewound) {
    console.log(`Rewound to interval ${rewound.interval}`);
  }

  // Fast-forward 5 steps
  const forwarded = sim.fastForward(5);
  if (forwarded) {
    console.log(`Fast-forwarded to interval ${forwarded.interval}`);
  }

  console.log('\n🎬 Demo complete!');
}

// Run the example
runManufacturingExample().catch(console.error);
