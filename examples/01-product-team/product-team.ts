/**
 * Product Team Development Flow - SYNAMO v3.0
 * 
 * Models a product development team with:
 * - Design → Development → Review → Deploy workflow
 * - Different work item types (Feature, Bug, Task)
 * - Resource constraints (PO, Developers, QA)
 * - WIP limits per stage
 * 
 * Demonstrates v3.0 analytics:
 * - EventTracker for tracking different item types
 * - SnapshotManager for sprint progress monitoring
 * - AnalyticsQuery for comprehensive analysis
 * - ReportBuilder for multi-format reports
 */

import { Simulation } from '../../src/Simulation.ts';
import { EventTracker } from '../../src/tracking/EventTracker.ts';
import { SnapshotManager } from '../../src/snapshots/SnapshotManager.ts';
import { AnalyticsQuery } from '../../src/queries/AnalyticsQuery.ts';
import { ReportBuilder } from '../../src/reporting/ReportBuilder.ts';
import * as fs from 'fs';
import * as path from 'path';

console.log('🚀 Product Team Simulation - v3.0\n');

// ============================================
// CONFIGURATION
// ============================================

const CONFIG = {
  simulation: {
    interval: 1,        // 1 hour
    steps: 336,         // 2 weeks (14 days)
    seed: 42
  },
  team: {
    po: 1,
    developers: 5,
    qa: 2
  },
  wipLimits: {
    design: 3,
    development: 8,
    review: 4
  },
  itemTypes: {
    feature: { priority: 70, complexity: 20, count: 15 },
    bug: { priority: 90, complexity: 8, count: 25 },
    task: { priority: 50, complexity: 5, count: 30 }
  }
};

console.log('📋 Configuration:');
console.log(`  Duration: ${CONFIG.simulation.steps} hours (${CONFIG.simulation.steps/24} days)`);
console.log(`  Team: ${CONFIG.team.po} PO, ${CONFIG.team.developers} Devs, ${CONFIG.team.qa} QA`);
console.log(`  WIP Limits: Design ${CONFIG.wipLimits.design}, Dev ${CONFIG.wipLimits.development}, Review ${CONFIG.wipLimits.review}\n`);

// ============================================
// SIMULATION SETUP
// ============================================

const sim = new Simulation(CONFIG.simulation);

// Define entity types
Object.entries(CONFIG.itemTypes).forEach(([type, config]) => {
  sim.addEntity({ 
    type,
    count: config.count,
    priority: config.priority,
    complexity: config.complexity,
    // Front-load arrivals: most items arrive in first 2 days (48 hours)
    arrivalDistribution: { type: 'uniform', value: 0.7 }  // Changed from 1 to 0.7
  });
});

// Add resources
sim.addResource({ 
  id: 'po', 
  name: 'Product Owner', 
  type: 'human', 
  count: CONFIG.team.po 
});

sim.addResource({ 
  id: 'dev', 
  name: 'Developers', 
  type: 'human', 
  count: CONFIG.team.developers 
});

sim.addResource({ 
  id: 'qa', 
  name: 'QA Engineers', 
  type: 'human', 
  count: CONFIG.team.qa 
});

// Create workflow nodes
sim.addNode({ 
  id: 'backlog', 
  name: 'Backlog', 
  type: 'entry'
});

sim.addNode({ 
  id: 'design', 
  name: 'Design', 
  type: 'atomic',
  processor: {
    resourceIds: ['po']
    // Processing time = entity.complexity / resource.capacity
    // With 1 PO: complexity=5 → 5 hours, complexity=20 → 20 hours
  }
});

sim.addNode({ 
  id: 'development', 
  name: 'Development', 
  type: 'atomic',
  processor: {
    resourceIds: ['dev']
    // Processing time = entity.complexity / resource.capacity
    // With 5 devs: complexity=5 → 1 hour, complexity=20 → 4 hours
  }
});

sim.addNode({ 
  id: 'review', 
  name: 'Review', 
  type: 'atomic',
  processor: {
    resourceIds: ['qa']
    // Processing time = entity.complexity / resource.capacity
    // With 2 QA: complexity=5 → 2.5 hours, complexity=20 → 10 hours
  }
});

sim.addNode({ 
  id: 'done', 
  name: 'Done', 
  type: 'exit'
});

// Define flows
sim.addFlow({ id: 'f1', from: 'backlog', to: 'design' });
sim.addFlow({ id: 'f2', from: 'design', to: 'development' });
sim.addFlow({ id: 'f3', from: 'development', to: 'review' });
sim.addFlow({ id: 'f4', from: 'review', to: 'done' });

console.log('✓ Simulation configured\n');

// ============================================
// v3.0 ANALYTICS SETUP
// ============================================

console.log('📊 Setting up analytics...\n');

// 1. Event Tracking - Track by item type
const tracker = new EventTracker(sim, {
  'entity.completed': {
    attributes: ['type', 'priority', 'complexity'],
    metrics: ['cycleTime', 'waitTime', 'processingTime'],  // waitTime not queueTime
    custom: (event) => ({
      flowEfficiency: event.entity.stats.processingTime / event.entity.stats.cycleTime,
      velocityPoints: event.entity.complexity || 1,
      itemCategory: event.entity.priority > 80 ? 'critical' : 
                    event.entity.priority > 60 ? 'high' : 'normal'
    })
  },
  'entity.created': {
    attributes: ['type'],
    custom: (event) => ({
      createdAt: event.timestamp
    })
  }
});

// 2. Runtime Monitoring - Daily sprint progress
const snapshots = new SnapshotManager(sim);

const dailyQuery = new AnalyticsQuery()
  .groupBy('type')
  .aggregate({
    cycleTime: 'avg',
    complexity: 'sum',  // complexity not velocityPoints
    count: 'count'
  });

let dayNumber = 0;
snapshots.onInterval(24, async (snapshot) => {
  dayNumber++;
  const results = await dailyQuery.executeOnSnapshot(snapshot);
  
  // Note: Snapshot contains ALL entities completed UP TO this point in time,
  // not just those completed in the last interval
  console.log(`\n📅 Day ${dayNumber} (Sprint Progress):`);
  console.log(`   Completed so far: ${results.metadata.entityCount}`);
  console.log(`   Velocity so far: ${results.overall.complexity || 0} points`);
  
  if (results.groups && results.groups.length > 0) {
    console.log('   Breakdown:');
    results.groups.forEach((g: any) => {
      console.log(`     - ${g.type}: ${g.count} items (${g.complexity} pts, avg ${g.cycleTime?.toFixed(1)}h)`);
    });
  }
}, {
  includeMetrics: true
});

console.log('✓ Analytics configured\n');

// ============================================
// RUN SIMULATION
// ============================================

console.log('⏱️  Running 2-week sprint simulation...\n');

const startTime = Date.now();
await sim.run();
const duration = Date.now() - startTime;

console.log(`\n✅ Simulation complete! (${duration}ms)\n`);

// ============================================
// POST-SIMULATION ANALYSIS
// ============================================

console.log('📈 Analyzing results...\n');

// Overall sprint analysis
const overallQuery = new AnalyticsQuery()
  .groupBy('type')  // Removed 'itemCategory' - it's a custom EventTracker field, not on Entity
  .aggregate({
    cycleTime: ['avg', 'min', 'max', 'std'],
    complexity: 'sum',  // Use actual Entity property
    waitTime: 'avg',
    processingTime: 'avg',
    count: 'count'
  })
  .percentiles([50, 75, 90, 95]);

const overall = await sim.query(overallQuery);

console.log('Sprint Results:');
console.log(`  Total items completed: ${overall.metadata.entityCount}`);
console.log(`  Total velocity: ${overall.overall.complexity} points`);
console.log(`  Avg cycle time: ${overall.overall['cycleTime.avg']?.toFixed(1)}h (${(overall.overall['cycleTime.avg']/24)?.toFixed(1)} days)`);
console.log(`  Avg wait time: ${overall.overall.waitTime?.toFixed(1)}h`);
const p95 = overall.percentiles?.cycleTime?.['95'];
console.log(`  P95 cycle time: ${p95 ? p95.toFixed(1) + 'h' : 'N/A (insufficient data)'}`);

// Analysis by item type
const byTypeQuery = new AnalyticsQuery()
  .groupBy('type')
  .aggregate({
    cycleTime: ['avg', 'min', 'max'],
    complexity: 'sum',
    waitTime: 'avg',
    count: 'count'
  });

const byType = await sim.query(byTypeQuery);

console.log('\nBy Item Type:');
if (byType.groups) {
  byType.groups.forEach((g: any) => {
    console.log(`  ${g.type}:`);
    console.log(`    Count: ${g.count} items`);
    console.log(`    Velocity: ${g.complexity} points`);
    console.log(`    Avg cycle time: ${g['cycleTime.avg']?.toFixed(1)}h`);
    console.log(`    Avg wait time: ${g.waitTime?.toFixed(1)}h`);
  });
}

// Critical items analysis (priority > 80)
const criticalQuery = overallQuery.clone()
  .filter(e => e.priority > 80);

const critical = await sim.query(criticalQuery);

if (critical.metadata.entityCount > 0) {
  console.log('\nCritical Items (Priority > 80):');
  console.log(`  Count: ${critical.metadata.entityCount}`);
  console.log(`  Avg cycle time: ${critical.overall['cycleTime.avg']?.toFixed(1)}h`);
  const critP95 = critical.percentiles?.cycleTime?.['95'];
  console.log(`  P95: ${critP95 ? critP95.toFixed(1) + 'h' : 'N/A'}`);
}

// ============================================
// MULTI-FORMAT REPORTS
// ============================================

console.log('\n📝 Generating sprint reports...\n');

const report = new ReportBuilder()
  .title('Product Team - 2 Week Sprint Report')
  .section('Sprint Overview', s => s
    .metric('Duration', CONFIG.simulation.steps / 24, { unit: 'days' })
    .metric('Team Size', CONFIG.team.po + CONFIG.team.developers + CONFIG.team.qa, { unit: 'people' })
    .metric('Total Items Completed', overall.metadata.entityCount)
    .metric('Total Velocity', overall.overall.complexity, { unit: 'points' })
    .metric('Throughput', overall.metadata.entityCount / (CONFIG.simulation.steps / 24), { 
      unit: 'items/day',
      decimals: 1 
    })
  )
  .section('Cycle Time Metrics', s => s
    .metric('Average Cycle Time', overall.overall['cycleTime.avg'], { 
      unit: 'hours',
      decimals: 1 
    })
    .metric('Min Cycle Time', overall.overall['cycleTime.min'], { 
      unit: 'hours',
      decimals: 1 
    })
    .metric('Max Cycle Time', overall.overall['cycleTime.max'], { 
      unit: 'hours',
      decimals: 1 
    })
    .metric('Std Deviation', overall.overall['cycleTime.std'], { 
      unit: 'hours',
      decimals: 1 
    })
    .metric('Average Wait Time', overall.overall.waitTime, { 
      unit: 'hours',
      decimals: 1 
    })
  )
  .section('By Item Type', s => s
    .table(byType.groups || [], {
      columns: ['type', 'count', 'complexity', 'cycleTime.avg', 'waitTime']
    })
  )
  .section('Cycle Time Distribution', s => s
    .table(overall.groups || [], {
      columns: ['type', 'count', 'complexity', 'cycleTime.min', 'cycleTime.avg', 'cycleTime.max', 'cycleTime.std']
    })
  )
  .section('Cycle Time Percentiles', s => s
    .percentiles(overall.percentiles?.cycleTime || {}, {
      metric: 'Cycle Time',
      unit: 'hours'
    })
  )
  .section('Sprint Insights', s => s
    .text(`
This 2-week sprint simulation modeled a product development team working on ${overall.metadata.entityCount} items.

Key Metrics:
- Team delivered ${overall.overall.complexity} complexity points
- Average cycle time was ${overall.overall['cycleTime.avg']?.toFixed(1)} hours (${(overall.overall['cycleTime.avg']/24)?.toFixed(1)} days)
- Average wait time was ${overall.overall.waitTime?.toFixed(1)} hours
- 95% of items completed within ${overall.percentiles?.cycleTime?.['95']?.toFixed(1) || 'N/A'} hours

Work Distribution:
${byType.groups?.map((g: any) => `- ${g.type}: ${g.count} items (${g.complexity} points)`).join('\n')}

The team's throughput was ${(overall.metadata.entityCount / (CONFIG.simulation.steps / 24)).toFixed(1)} items per day.
    `.trim())
  );

// Console output
console.log('\n' + '='.repeat(80));
console.log(report.toConsole());
console.log('='.repeat(80) + '\n');

// Export to files
const reportsDir = path.join('examples', 'reports');
const reportFiles = [
  { name: 'product-team-report.csv', content: report.toCSV() },
  { name: 'product-team-report.json', content: report.toJSON() },
  { name: 'product-team-report.md', content: report.toMarkdown() },
  { name: 'product-team-report.html', content: report.toHTML() }
];

reportFiles.forEach(file => {
  const filePath = path.join(reportsDir, file.name);
  fs.writeFileSync(filePath, file.content);
  console.log(`✓ Exported ${filePath}`);
});

// ============================================
// DETAILED INSIGHTS
// ============================================

console.log('\n📊 Detailed Insights:\n');

// EventTracker insights
const createdByType = tracker.groupBy('entity.created', 'type', {
  count: 'count'
});

console.log('Items Created:');
createdByType.forEach((g: any) => {
  console.log(`  ${g.type}: ${g.count}`);
});

const completedByCategory = tracker.groupBy('entity.completed', 'itemCategory', {
  count: 'count',
  complexity: 'sum',
  cycleTime: 'avg'
});

console.log('\nCompleted by Category:');
completedByCategory.forEach((g: any) => {
  console.log(`  ${g.itemCategory}:`);
  console.log(`    Count: ${g.count}`);
  console.log(`    Velocity: ${g.complexity} points`);
  console.log(`    Avg cycle time: ${g.cycleTime?.toFixed(1)}h`);
});

// ============================================
// CLEANUP
// ============================================

tracker.destroy();
snapshots.destroy();

console.log('\n✨ Product Team simulation complete!\n');
console.log('📁 Reports available in:');
console.log('   - product-team-report.csv (Excel)');
console.log('   - product-team-report.json (API)');
console.log('   - product-team-report.md (Documentation)');
console.log('   - product-team-report.html (Web)\n');
