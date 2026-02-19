/**
 * Kanban Board Example - SYNAMO v3.0
 * 
 * Demonstrates the new v3.0 analytics features:
 * - EventTracker for flexible event-specific metrics
 * - SnapshotManager for runtime monitoring
 * - AnalyticsQuery for declarative analysis
 * - ReportBuilder for multi-format reports
 * 
 * This example shows a software development team using a Kanban board
 * with Define → Design → Implement → Review → Done workflow.
 */

import { Simulation } from '../../src/Simulation.ts';
import { EventTracker } from '../../src/tracking/EventTracker.ts';
import { SnapshotManager } from '../../src/snapshots/SnapshotManager.ts';
import { AnalyticsQuery } from '../../src/queries/AnalyticsQuery.ts';
import { ReportBuilder } from '../../src/reporting/ReportBuilder.ts';
import * as fs from 'fs';
import * as path from 'path';

// ============================================
// CONFIGURATION
// ============================================

const CONFIG = {
  simulation: {
    interval: 1,     // 1 hour intervals
    steps: 720,      // 30 days
    seed: 12345
  },
  team: {
    po: 1,
    developers: 3,
    qa: 2
  },
  wipLimits: {
    define: 3,
    design: 4,
    implement: 5,
    review: 3
  }
};

// ============================================
// SIMULATION SETUP
// ============================================

console.log('🚀 Setting up Kanban simulation...\n');

const sim = new Simulation(CONFIG.simulation);

// Define entity types (work items)
sim.addEntity({ 
  type: 'small', 
  count: 30,
  priority: 50,
  complexity: 10,
  arrivalDistribution: { type: 'exponential', value: 15 }
});
sim.addEntity({ 
  type: 'medium', 
  count: 20,
  priority: 50,
  complexity: 20,
  arrivalDistribution: { type: 'exponential', value: 20 }
});
sim.addEntity({ 
  type: 'large', 
  count: 10,
  priority: 60,
  complexity: 40,
  arrivalDistribution: { type: 'exponential', value: 30 }
});
sim.addEntity({ 
  type: 'xlarge', 
  count: 5,
  priority: 70,
  complexity: 80,
  arrivalDistribution: { type: 'exponential', value: 50 }
});

// Add resources
sim.addResource({ id: 'po', name: 'Product Owner', type: 'human', count: CONFIG.team.po });
sim.addResource({ id: 'dev', name: 'Developers', type: 'human', count: CONFIG.team.developers });
sim.addResource({ id: 'qa', name: 'QA Engineers', type: 'human', count: CONFIG.team.qa });

// Create workflow nodes
sim.addNode({ id: 'backlog', name: 'Backlog', type: 'entry' });
sim.addNode({ 
  id: 'define', 
  name: 'Define', 
  type: 'atomic',
  processor: {
    resourceIds: ['po']
  }
});
sim.addNode({ 
  id: 'design', 
  name: 'Design', 
  type: 'atomic',
  processor: {
    resourceIds: ['dev']
  }
});
sim.addNode({ 
  id: 'implement', 
  name: 'Implement', 
  type: 'atomic',
  processor: {
    resourceIds: ['dev']
  }
});
sim.addNode({ 
  id: 'review', 
  name: 'Review', 
  type: 'atomic',
  processor: {
    resourceIds: ['qa']
  }
});
sim.addNode({ id: 'done', name: 'Done', type: 'exit' });

// Define workflow
sim.addFlow({ id: 'f1', from: 'backlog', to: 'define' });
sim.addFlow({ id: 'f2', from: 'define', to: 'design' });
sim.addFlow({ id: 'f3', from: 'design', to: 'implement' });
sim.addFlow({ id: 'f4', from: 'implement', to: 'review' });
sim.addFlow({ id: 'f5', from: 'review', to: 'done' });

// ============================================
// v3.0 ANALYTICS SETUP
// ============================================

console.log('📊 Setting up analytics...\n');

// 1. Event Tracking - Track completed items with custom metrics
const tracker = new EventTracker(sim, {
  'entity.completed': {
    attributes: ['type', 'priority'],
    metrics: ['cycleTime', 'waitTime', 'processingTime'],  // waitTime not queueTime
    custom: (event) => ({
      flowEfficiency: event.entity.stats.processingTime / event.entity.stats.cycleTime,
      size: event.entity.type
    })
  }
});

// 2. Runtime Monitoring - Log progress every 24 hours
const snapshots = new SnapshotManager(sim);

const dailyQuery = new AnalyticsQuery()
  .groupBy('size')
  .aggregate({
    cycleTime: 'avg',
    count: 'count'
  });

let dayCount = 0;
snapshots.onInterval(24, async (snapshot) => {
  dayCount++;
  const results = await dailyQuery.executeOnSnapshot(snapshot);
  
  console.log(`\n📅 Day ${dayCount}:`);
  console.log(`   Total completed: ${results.metadata.entityCount}`);
  console.log(`   Throughput: ${(results.metadata.entityCount / dayCount).toFixed(1)} items/day`);
});

// ============================================
// RUN SIMULATION
// ============================================

console.log('⏱️  Running 30-day simulation...\n');

await sim.run();

console.log('\n✅ Simulation complete!\n');

// ============================================
// POST-SIMULATION ANALYSIS
// ============================================

console.log('📈 Analyzing results...\n');

// Comprehensive analysis query
const detailedQuery = new AnalyticsQuery()
  .groupBy('size')
  .metrics('cycleTime', 'waitTime', 'processingTime')
  .aggregate({
    cycleTime: ['avg', 'min', 'max', 'std'],
    waitTime: 'avg',
    processingTime: 'avg',
    count: 'count'
  })
  .percentiles([50, 75, 95, 99]);

const results = await sim.query(detailedQuery);

// ============================================
// MULTI-FORMAT REPORTING
// ============================================

console.log('📝 Generating reports...\n');

const report = new ReportBuilder()
  .title('Kanban Board Simulation Report - 30 Days')
  .section('Overall Metrics', s => s
    .metric('Total Items Completed', results.metadata.entityCount)
    .metric('Average Cycle Time', results.overall['cycleTime.avg'], { 
      unit: 'hours',
      decimals: 1 
    })
    .metric('Throughput', results.metadata.entityCount / 30, { 
      unit: 'items/day',
      decimals: 1 
    })
    .metric('Average Wait Time', results.overall.waitTime, { 
      unit: 'hours',
      decimals: 1 
    })
  )
  .section('By Item Size', s => s
    .table(results.groups || [], {
      columns: ['size', 'cycleTime.avg', 'waitTime', 'count'],
      units: { 'cycleTime.avg': 'hours', 'waitTime': 'hours' }
    })
  )
  .section('Cycle Time Percentiles', s => s
    .percentiles(results.percentiles?.cycleTime || {}, {
      metric: 'Cycle Time',
      unit: 'hours'
    })
  )
  .section('Summary', s => s
    .text(`
This 30-day simulation modeled a software development team using a Kanban board.
The team processed ${results.metadata.entityCount} work items with an average cycle time
of ${results.overall['cycleTime.avg'].toFixed(1)} hours and a throughput of 
${(results.metadata.entityCount / 30).toFixed(1)} items per day.
    `.trim())
  );

// Output to console
console.log(report.toConsole());

// Export to files
const reportsDir = path.join('examples', 'reports');
fs.writeFileSync(path.join(reportsDir, 'kanban-report.csv'), report.toCSV());
fs.writeFileSync(path.join(reportsDir, 'kanban-report.json'), report.toJSON());
fs.writeFileSync(path.join(reportsDir, 'kanban-report.md'), report.toMarkdown());
fs.writeFileSync(path.join(reportsDir, 'kanban-report.html'), report.toHTML());

console.log('\n📁 Reports exported to examples/reports/:');
console.log('   - kanban-report.csv');
console.log('   - kanban-report.json');
console.log('   - kanban-report.md');
console.log('   - kanban-report.html');

// ============================================
// CLEANUP
// ============================================

tracker.destroy();
snapshots.destroy();

console.log('\n✨ Done!\n');
