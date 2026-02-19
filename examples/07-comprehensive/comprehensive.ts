/**
 * Comprehensive v3.0 Features Example
 * 
 * This example demonstrates ALL features of SYNAMO v3.0:
 * - EventTracker with event-specific configuration
 * - SnapshotManager with runtime monitoring
 * - AnalyticsQuery with complex queries
 * - ReportBuilder with all output formats
 * - Integration of all components
 */

import { Simulation } from '../../src/Simulation.ts';
import { EventTracker } from '../../src/tracking/EventTracker.ts';
import { SnapshotManager } from '../../src/snapshots/SnapshotManager.ts';
import { AnalyticsQuery } from '../../src/queries/AnalyticsQuery.ts';
import { Analytics } from '../../src/analytics/Analytics.ts';
import { ReportBuilder } from '../../src/reporting/ReportBuilder.ts';
import * as fs from 'fs';
import * as path from 'path';

console.log('🚀 SYNAMO v3.0 - Comprehensive Features Demo\n');
console.log('This example showcases all advanced analytics features.\n');

// ============================================
// 1. SIMULATION SETUP
// ============================================

console.log('📋 Step 1: Setting up simulation...');

const sim = new Simulation({
  interval: 1,
  steps: 168, // 1 week
  seed: 42
});

// Define entity types with arrivals
sim.addEntity({ 
  type: 'feature', 
  count: 20,
  priority: 70,
  complexity: 1,
  arrivalDistribution: { type: 'exponential', value: 2 }
});
sim.addEntity({ 
  type: 'bug', 
  count: 15,
  priority: 90,
  complexity: 1,
  arrivalDistribution: { type: 'exponential', value: 3 }
});
sim.addEntity({ 
  type: 'task', 
  count: 10,
  priority: 50,
  complexity: 1,
  arrivalDistribution: { type: 'exponential', value: 4 }
});

// Resources
sim.addResource({ id: 'team', name: 'Dev Team', type: 'human', count: 5 });

// Simple workflow using v3.0 API
sim.addNode({ id: 'start', name: 'Start', type: 'entry' });
sim.addNode({ 
  id: 'process', 
  name: 'Process', 
  type: 'atomic',
  processor: { 
    resourceIds: ['team']
  }
});
sim.addNode({ id: 'end', name: 'End', type: 'exit' });
sim.addFlow({ id: 'f1', from: 'start', to: 'process' });
sim.addFlow({ id: 'f2', from: 'process', to: 'end' });

console.log('✓ Simulation configured\n');

// ============================================
// 2. EVENT TRACKER - Flexible Event Tracking
// ============================================

console.log('📊 Step 2: Configuring EventTracker...');

const tracker = new EventTracker(sim, {
  'entity.created': {
    attributes: ['type', 'priority'],
    custom: (event) => ({
      createdAt: event.timestamp,
      isHighPriority: event.entity.priority > 60
    })
  },
  'entity.completed': {
    attributes: ['type', 'priority'],
    metrics: ['cycleTime', 'waitTime', 'processingTime'],  // waitTime not queueTime
    custom: (event) => ({
      flowEfficiency: event.entity.stats.processingTime / event.entity.stats.cycleTime,
      throughputContribution: 1
    }),
    filter: (event) => event.entity.stats.completedAt !== undefined
  }
});

console.log('✓ EventTracker configured with 2 event types\n');

// ============================================
// 3. SNAPSHOT MANAGER - Runtime Monitoring
// ============================================

console.log('⏱️  Step 3: Setting up SnapshotManager...');

const snapshots = new SnapshotManager(sim);

// Define reusable query for hourly monitoring
const hourlyQuery = new AnalyticsQuery()
  .groupBy('type')
  .aggregate({
    cycleTime: 'avg',
    count: 'count'
  });

// Monitor every 24 hours
let checkpointCount = 0;
snapshots.onInterval(24, async (snapshot) => {
  checkpointCount++;
  const results = await hourlyQuery.executeOnSnapshot(snapshot);
  
  console.log(`\n📸 Checkpoint ${checkpointCount} (t=${snapshot.time}h):`);
  console.log(`   Items completed: ${results.metadata.entityCount}`);
  console.log(`   Avg cycle time: ${results.overall.cycleTime?.toFixed(1) || 'N/A'}h`);
  
  if (results.groups && results.groups.length > 0) {
    console.log('   By type:');
    results.groups.forEach((g: any) => {
      console.log(`     - ${g.type}: ${g.count} items (avg ${g.cycleTime?.toFixed(1)}h)`);
    });
  }
}, {
  includeMetrics: true
});

console.log('✓ Runtime monitoring configured (24h intervals)\n');

// ============================================
// 4. RUN SIMULATION
// ============================================

console.log('🎬 Step 4: Running simulation (168 hours / 1 week)...\n');

const startTime = Date.now();
await sim.run();
const duration = Date.now() - startTime;

console.log(`\n✅ Simulation complete! (${duration}ms)\n`);

// ============================================
// 5. ANALYTICS QUERY - Declarative Analysis
// ============================================

console.log('🔍 Step 5: Running analytics queries...\n');

// Query 1: Overall statistics
const overallQuery = new AnalyticsQuery()
  .metrics('cycleTime', 'waitTime', 'processingTime')
  .aggregate({
    cycleTime: ['avg', 'min', 'max', 'std'],
    waitTime: 'avg',
    processingTime: 'avg',
    count: 'count'
  })
  .percentiles([50, 75, 90, 95, 99]);

const overall = await sim.query(overallQuery);

console.log('Overall Statistics:');
console.log(`  Total items: ${overall.metadata.entityCount}`);
console.log(`  Avg cycle time: ${overall.overall['cycleTime.avg']?.toFixed(1)}h`);
console.log(`  Cycle time range: ${overall.overall['cycleTime.min']?.toFixed(1)}h - ${overall.overall['cycleTime.max']?.toFixed(1)}h`);
console.log(`  Std deviation: ${overall.overall['cycleTime.std']?.toFixed(1)}h`);
console.log(`  Avg wait time: ${overall.overall.waitTime?.toFixed(1)}h`);

// Query 2: Grouped analysis
const groupedQuery = new AnalyticsQuery()
  .groupBy('type', 'priority')
  .aggregate({
    cycleTime: ['avg', 'min', 'max'],
    waitTime: 'avg',
    count: 'count'
  });

const grouped = await sim.query(groupedQuery);

console.log(`\nGrouped by type & priority (${grouped.metadata.groupCount} groups):`);
if (grouped.groups) {
  grouped.groups.forEach((g: any) => {
    console.log(`  ${g.type} (priority ${g.priority}):`);
    console.log(`    Count: ${g.count}`);
    console.log(`    Cycle time: ${g['cycleTime.avg']?.toFixed(1)}h (${g['cycleTime.min']?.toFixed(1)} - ${g['cycleTime.max']?.toFixed(1)})`);
    console.log(`    Wait time: ${g.waitTime?.toFixed(1)}h`);
  });
}

// Query 3: High priority items only
const highPriorityQuery = overallQuery.clone()
  .filter(e => e.priority > 60);

const highPriority = await sim.query(highPriorityQuery);

console.log(`\nHigh Priority Items (priority > 60):`);
console.log(`  Count: ${highPriority.metadata.entityCount}`);
console.log(`  Avg cycle time: ${highPriority.overall['cycleTime.avg']?.toFixed(1)}h`);

// ============================================
// 6. CORE ANALYTICS UTILITIES
// ============================================

console.log('\n📐 Step 6: Using core Analytics utilities...\n');

const completedItems = sim.getCompletedEntities();

// Percentiles
const p = Analytics.percentiles(completedItems, 'cycleTime', [50, 75, 95]);
console.log('Cycle Time Percentiles (Analytics.percentiles):');
console.log(`  P50: ${p['50']?.toFixed(1)}h`);
console.log(`  P75: ${p['75']?.toFixed(1)}h`);
console.log(`  P95: ${p['95']?.toFixed(1)}h`);

// Statistics
const stats = Analytics.statistics(completedItems, 'cycleTime');
console.log('\nCycle Time Statistics (Analytics.statistics):');
console.log(`  Count: ${stats.count}`);
console.log(`  Average: ${stats.avg?.toFixed(1)}h`);
console.log(`  Median: ${stats.median?.toFixed(1)}h`);
console.log(`  Min/Max: ${stats.min?.toFixed(1)}h / ${stats.max?.toFixed(1)}h`);
console.log(`  Std Dev: ${stats.std?.toFixed(1)}h`);

// GroupBy
const byType = Analytics.groupBy(completedItems, 'type', {
  cycleTime: 'avg',
  count: 'count'
});
console.log('\nGrouped by Type (Analytics.groupBy):');
byType.forEach((g: any) => {
  console.log(`  ${g.type}: ${g.count} items, avg ${g.cycleTime?.toFixed(1)}h`);
});

// ============================================
// 7. MULTI-FORMAT REPORTS
// ============================================

console.log('\n📝 Step 7: Generating multi-format reports...\n');

const report = new ReportBuilder()
  .title('SYNAMO v3.0 - Comprehensive Simulation Report')
  .section('Simulation Configuration', s => s
    .metric('Duration', 168, { unit: 'hours' })
    .metric('Team Size', 5, { unit: 'developers' })
    .metric('Interval', 1, { unit: 'hour' })
  )
  .section('Overall Performance', s => s
    .metric('Total Items Completed', overall.metadata.entityCount)
    .metric('Throughput', overall.metadata.entityCount / 168, { 
      unit: 'items/hour',
      decimals: 2 
    })
    .metric('Average Cycle Time', overall.overall['cycleTime.avg'], { 
      unit: 'hours',
      decimals: 1 
    })
    .metric('Cycle Time Std Dev', overall.overall['cycleTime.std'], { 
      unit: 'hours',
      decimals: 1 
    })
    .metric('Average Wait Time', overall.overall.waitTime, { 
      unit: 'hours',
      decimals: 1 
    })
  )
  .section('Performance by Type & Priority', s => s
    .table(grouped.groups || [], {
      columns: ['type', 'priority', 'count', 'cycleTime.avg', 'waitTime']
    })
  )
  .section('Cycle Time Percentiles', s => s
    .percentiles(overall.percentiles?.cycleTime || {}, {
      metric: 'Cycle Time',
      unit: 'hours'
    })
  )
  .section('Insights', s => s
    .text(`
This simulation demonstrates SYNAMO v3.0's advanced analytics capabilities:
- EventTracker captured ${tracker.getCount('entity.completed')} completed and ${tracker.getCount('entity.created')} created events
- SnapshotManager took ${checkpointCount} runtime snapshots
- AnalyticsQuery executed complex multi-dimensional analysis
- ReportBuilder generated reports in 5 formats

Key findings:
- ${overall.metadata.entityCount} items completed in ${168} hours
- Average cycle time: ${overall.overall['cycleTime.avg']?.toFixed(1)} hours
- Average wait time: ${overall.overall.waitTime?.toFixed(1)} hours
- P95 cycle time: ${overall.percentiles?.cycleTime?.['95']?.toFixed(1)} hours
    `.trim())
  );

// Console output
console.log('\n' + '='.repeat(60));
console.log(report.toConsole());
console.log('='.repeat(60) + '\n');

// Export to all formats
const reportsDir = path.join('examples', 'reports');
const files = [
  { name: 'comprehensive-report.csv', content: report.toCSV() },
  { name: 'comprehensive-report.json', content: report.toJSON() },
  { name: 'comprehensive-report.md', content: report.toMarkdown() },
  { name: 'comprehensive-report.html', content: report.toHTML() }
];

files.forEach(file => {
  const filePath = path.join(reportsDir, file.name);
  fs.writeFileSync(filePath, file.content);
  console.log(`✓ Exported ${filePath}`);
});

console.log('\n📊 All reports generated in examples/reports/!\n');

// ============================================
// 8. EVENT TRACKER INSIGHTS
// ============================================

console.log('📈 Step 8: EventTracker insights...\n');

const createdByType = tracker.groupBy('entity.created', 'type', {
  count: 'count'
});

console.log('Created by type:');
createdByType.forEach((g: any) => {
  console.log(`  ${g.type}: ${g.count} items`);
});

const completedByType = tracker.groupBy('entity.completed', 'type', {
  cycleTime: 'avg',
  waitTime: 'avg',
  count: 'count'
});

console.log('\nCompleted by type:');
completedByType.forEach((g: any) => {
  console.log(`  ${g.type}:`);
  console.log(`    Count: ${g.count}`);
  console.log(`    Avg cycle time: ${g.cycleTime?.toFixed(1)}h`);
  console.log(`    Avg wait time: ${g.waitTime?.toFixed(1)}h`);
});

// ============================================
// 9. CLEANUP
// ============================================

tracker.destroy();
snapshots.destroy();

console.log('\n✨ Example complete! All features demonstrated.\n');
console.log('Key takeaways:');
console.log('  ✓ EventTracker provides flexible event-specific metrics');
console.log('  ✓ SnapshotManager enables runtime monitoring');
console.log('  ✓ AnalyticsQuery offers declarative, reusable queries');
console.log('  ✓ ReportBuilder exports to 5 formats');
console.log('  ✓ All components integrate seamlessly\n');
