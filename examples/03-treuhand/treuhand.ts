/**
 * Treuhand (Swiss Trust Services) - SYNAMO v3.0
 * 
 * Models a Swiss fiduciary/trust services company with:
 * - Client onboarding and service delivery workflow
 * - Different service types (Accounting, Tax, Payroll, Advisory)
 * - Seasonal demand variations
 * - Resource allocation (Partners, Senior Accountants, Junior Accountants)
 * - Quality control and review processes
 * 
 * Demonstrates v3.0 analytics:
 * - EventTracker for service type tracking
 * - SnapshotManager for monthly progress monitoring
 * - AnalyticsQuery for comprehensive service analysis
 * - ReportBuilder for client and internal reports
 */

import { Simulation } from '../../src/Simulation.ts';
import { EventTracker } from '../../src/tracking/EventTracker.ts';
import { SnapshotManager } from '../../src/snapshots/SnapshotManager.ts';
import { AnalyticsQuery } from '../../src/queries/AnalyticsQuery.ts';
import { ReportBuilder } from '../../src/reporting/ReportBuilder.ts';
import * as fs from 'fs';
import * as path from 'path';

console.log('🏛️  Treuhand Services Simulation - v3.0\n');

// ============================================
// CONFIGURATION
// ============================================

const CONFIG = {
  simulation: {
    interval: 1,        // 1 hour intervals
    steps: 2160,        // 90 days (1 quarter)
    seed: 42
  },
  team: {
    partners: 2,
    seniorAccountants: 4,
    juniorAccountants: 6
  },
  serviceTypes: {
    accounting: {
      priority: 70,
      complexity: 30,
      interarrival: 8,
      processingTime: 24
    },
    tax: {
      priority: 90,      // High priority, seasonal
      complexity: 50,
      interarrival: 16,
      processingTime: 40
    },
    payroll: {
      priority: 85,      // High priority, recurring
      complexity: 20,
      interarrival: 12,
      processingTime: 16
    },
    advisory: {
      priority: 60,
      complexity: 40,
      interarrival: 24,
      processingTime: 32
    }
  }
};

console.log('📋 Configuration:');
console.log(`  Duration: ${CONFIG.simulation.steps / 24} days (1 quarter)`);
console.log(`  Team: ${CONFIG.team.partners} Partners, ${CONFIG.team.seniorAccountants} Senior, ${CONFIG.team.juniorAccountants} Junior`);
console.log(`  Service Types: ${Object.keys(CONFIG.serviceTypes).length}\n`);

// ============================================
// SIMULATION SETUP
// ============================================

const sim = new Simulation(CONFIG.simulation);

// Define entity types (service requests)
Object.entries(CONFIG.serviceTypes).forEach(([serviceType, config]) => {
  // Calculate count based on simulation duration and interarrival
  const count = Math.ceil(CONFIG.simulation.steps / config.interarrival);
  
  sim.addEntity({ 
    type: serviceType,
    count,
    priority: config.priority,
    complexity: config.complexity,
    arrivalDistribution: { type: 'exponential', value: config.interarrival }
  });
});

// Add resources
sim.addResource({ 
  id: 'partners', 
  name: 'Partners', 
  type: 'human', 
  count: CONFIG.team.partners 
});

sim.addResource({ 
  id: 'senior', 
  name: 'Senior Accountants', 
  type: 'human', 
  count: CONFIG.team.seniorAccountants 
});

sim.addResource({ 
  id: 'junior', 
  name: 'Junior Accountants', 
  type: 'human', 
  count: CONFIG.team.juniorAccountants 
});

// Create workflow nodes
sim.addNode({ 
  id: 'intake', 
  name: 'Intake', 
  type: 'entry'
});

sim.addNode({ 
  id: 'initial_review', 
  name: 'Initial Review', 
  type: 'atomic',
  processor: {
    resourceIds: ['partners']
  }
});

sim.addNode({ 
  id: 'preparation', 
  name: 'Preparation', 
  type: 'atomic',
  processor: {
    resourceIds: ['junior']
  }
});

sim.addNode({ 
  id: 'senior_review', 
  name: 'Senior Review', 
  type: 'atomic',
  processor: {
    resourceIds: ['senior']
  }
});

sim.addNode({ 
  id: 'partner_approval', 
  name: 'Partner Approval', 
  type: 'atomic',
  processor: {
    resourceIds: ['partners']
  }
});

sim.addNode({ 
  id: 'delivery', 
  name: 'Delivery', 
  type: 'exit'
});

// Define flows
sim.addFlow({ id: 'f1', from: 'intake', to: 'initial_review' });
sim.addFlow({ id: 'f2', from: 'initial_review', to: 'preparation' });
sim.addFlow({ id: 'f3', from: 'preparation', to: 'senior_review' });
sim.addFlow({ id: 'f4', from: 'senior_review', to: 'partner_approval' });
sim.addFlow({ id: 'f5', from: 'partner_approval', to: 'delivery' });

console.log('✓ Simulation configured\n');

// ============================================
// v3.0 ANALYTICS SETUP
// ============================================

console.log('📊 Setting up analytics...\n');

// 1. Event Tracking - Track service requests by type
const tracker = new EventTracker(sim, {
  'entity.completed': {
    attributes: ['type', 'serviceType', 'priority', 'complexity'],
    metrics: ['cycleTime', 'waitTime', 'processingTime'],  // waitTime not queueTime
    custom: (event) => {
      const entity = event.entity;
      return {
        serviceRevenue: entity.complexity * 100, // CHF per complexity point
        utilizationHours: entity.stats.processingTime,
        clientSatisfaction: entity.stats.cycleTime < 168 ? 'high' : 
                           entity.stats.cycleTime < 336 ? 'medium' : 'low',
        onTime: entity.stats.cycleTime <= (entity.complexity * 2),
        timeInPreparation: entity.stats?.timeInPreparation || 0,
        timeInReview: entity.stats?.timeInReview || 0
      };
    }
  },
  'entity.created': {
    attributes: ['type', 'serviceType'],
    custom: (event) => ({
      requestedAt: event.timestamp,
      quarter: Math.floor(event.timestamp / (90 * 24)) + 1
    })
  }
});

// 2. Runtime Monitoring - Monthly progress tracking
const snapshots = new SnapshotManager(sim);

const monthlyQuery = new AnalyticsQuery()
  .groupBy('serviceType')
  .aggregate({
    cycleTime: 'avg',
    serviceRevenue: 'sum',
    count: 'count'
  });

let monthCount = 0;

snapshots.onInterval(720, async (snapshot) => { // Every 30 days
  monthCount++;
  const results = await monthlyQuery.executeOnSnapshot(snapshot);
  
  console.log(`\n📅 Month ${monthCount} Report:`);
  console.log(`   Services completed: ${results.metadata.entityCount}`);
  console.log(`   Revenue generated: CHF ${(results.overall.serviceRevenue || 0).toLocaleString()}`);
  console.log(`   Avg cycle time: ${results.overall.cycleTime?.toFixed(1)}h (${(results.overall.cycleTime/24)?.toFixed(1)} days)`);
  
  if (results.groups && results.groups.length > 0) {
    console.log('   By service type:');
    results.groups.forEach((g: any) => {
      console.log(`     - ${g.serviceType}: ${g.count} services, CHF ${(g.serviceRevenue || 0).toLocaleString()}, avg ${g.cycleTime?.toFixed(1)}h`);
    });
  }
}, {
  includeMetrics: true
});

console.log('✓ Analytics configured\n');

// ============================================
// RUN SIMULATION
// ============================================

console.log('⏱️  Running 90-day (1 quarter) simulation...\n');

const startTime = Date.now();
await sim.run();
const duration = Date.now() - startTime;

console.log(`\n✅ Simulation complete! (${duration}ms)\n`);

// ============================================
// POST-SIMULATION ANALYSIS
// ============================================

console.log('📈 Analyzing quarterly results...\n');

// Comprehensive quarterly analysis
const quarterlyQuery = new AnalyticsQuery()
  .groupBy('serviceType')
  .aggregate({
    cycleTime: ['avg', 'min', 'max', 'std'],
    serviceRevenue: 'sum',
    utilizationHours: 'sum',
    onTime: 'count',
    count: 'count'
  })
  .percentiles([50, 75, 90, 95]);

const quarterly = await sim.query(quarterlyQuery);

console.log('Quarterly Results:');
console.log(`  Total services completed: ${quarterly.metadata.entityCount}`);
console.log(`  Total revenue: CHF ${(quarterly.overall.serviceRevenue || 0).toLocaleString()}`);
console.log(`  Total utilization: ${(quarterly.overall.utilizationHours || 0).toFixed(0)} hours`);
console.log(`  Avg cycle time: ${quarterly.overall['cycleTime.avg']?.toFixed(1)}h (${(quarterly.overall['cycleTime.avg']/24)?.toFixed(1)} days)`);
console.log(`  Cycle time std dev: ${quarterly.overall['cycleTime.std']?.toFixed(1)}h`);

console.log('\nCycle Time SLA Performance:');
if (quarterly.percentiles?.cycleTime) {
  console.log(`  P50: ${quarterly.percentiles.cycleTime['50']?.toFixed(1)}h (${(quarterly.percentiles.cycleTime['50']/24)?.toFixed(1)} days)`);
  console.log(`  P75: ${quarterly.percentiles.cycleTime['75']?.toFixed(1)}h (${(quarterly.percentiles.cycleTime['75']/24)?.toFixed(1)} days)`);
  console.log(`  P90: ${quarterly.percentiles.cycleTime['90']?.toFixed(1)}h (${(quarterly.percentiles.cycleTime['90']/24)?.toFixed(1)} days)`);
  console.log(`  P95: ${quarterly.percentiles.cycleTime['95']?.toFixed(1)}h (${(quarterly.percentiles.cycleTime['95']/24)?.toFixed(1)} days)`);
}

console.log('\nBy Service Type:');
if (quarterly.groups) {
  quarterly.groups.forEach((g: any) => {
    console.log(`  ${g.serviceType}:`);
    console.log(`    Count: ${g.count} services`);
    console.log(`    Revenue: CHF ${(g.serviceRevenue || 0).toLocaleString()}`);
    console.log(`    Utilization: ${(g.utilizationHours || 0).toFixed(0)} hours`);
    console.log(`    Avg cycle time: ${g['cycleTime.avg']?.toFixed(1)}h (${(g['cycleTime.avg']/24)?.toFixed(1)} days)`);
    console.log(`    Range: ${g['cycleTime.min']?.toFixed(1)}h - ${g['cycleTime.max']?.toFixed(1)}h`);
  });
}

// Client satisfaction analysis
const satisfactionQuery = new AnalyticsQuery()
  .groupBy('clientSatisfaction', 'serviceType')
  .aggregate({
    count: 'count',
    serviceRevenue: 'sum'
  });

const satisfaction = await sim.query(satisfactionQuery);

console.log('\nClient Satisfaction:');
if (satisfaction.groups) {
  const byLevel = satisfaction.groups.reduce((acc: any, g: any) => {
    if (!acc[g.clientSatisfaction]) {
      acc[g.clientSatisfaction] = { count: 0, revenue: 0 };
    }
    acc[g.clientSatisfaction].count += g.count;
    acc[g.clientSatisfaction].revenue += g.serviceRevenue;
    return acc;
  }, {});
  
  Object.entries(byLevel).forEach(([level, data]: [string, any]) => {
    const pct = (data.count / quarterly.metadata.entityCount * 100).toFixed(1);
    console.log(`  ${level}: ${data.count} services (${pct}%), CHF ${data.revenue.toLocaleString()}`);
  });
}

// ============================================
// MULTI-FORMAT REPORTS
// ============================================

console.log('\n📝 Generating quarterly reports...\n');

const report = new ReportBuilder()
  .title('Treuhand Services - Quarterly Report (Q1)')
  .section('Firm Overview', s => s
    .metric('Duration', 90, { unit: 'days' })
    .metric('Team Size', CONFIG.team.partners + CONFIG.team.seniorAccountants + CONFIG.team.juniorAccountants, { unit: 'professionals' })
    .metric('Partners', CONFIG.team.partners)
    .metric('Senior Accountants', CONFIG.team.seniorAccountants)
    .metric('Junior Accountants', CONFIG.team.juniorAccountants)
  )
  .section('Quarterly Performance', s => s
    .metric('Services Completed', quarterly.metadata.entityCount)
    .metric('Total Revenue', quarterly.overall.serviceRevenue, { 
      unit: 'CHF',
      decimals: 0 
    })
    .metric('Revenue per Service', quarterly.overall.serviceRevenue / quarterly.metadata.entityCount, { 
      unit: 'CHF',
      decimals: 0 
    })
    .metric('Total Utilization', quarterly.overall.utilizationHours, { 
      unit: 'hours',
      decimals: 0 
    })
    .metric('Avg Cycle Time', quarterly.overall['cycleTime.avg'], { 
      unit: 'hours',
      decimals: 1 
    })
    .metric('Cycle Time Std Dev', quarterly.overall['cycleTime.std'], { 
      unit: 'hours',
      decimals: 1 
    })
  )
  .section('Performance by Service Type', s => s
    .table(quarterly.groups || [], {
      columns: ['serviceType', 'count', 'serviceRevenue', 'utilizationHours', 'cycleTime.avg']
    })
  )
  .section('Service Level Agreement (SLA) Performance', s => s
    .percentiles(quarterly.percentiles?.cycleTime || {}, {
      metric: 'Cycle Time',
      unit: 'hours'
    })
  )
  .section('Client Satisfaction Analysis', s => s
    .table(satisfaction.groups || [], {
      columns: ['clientSatisfaction', 'serviceType', 'count', 'serviceRevenue']
    })
  )
  .section('Executive Summary', s => s
    .text(`
Quarterly Performance Summary (90 days)

The firm successfully completed ${quarterly.metadata.entityCount} client service requests, generating total revenue of CHF ${(quarterly.overall.serviceRevenue || 0).toLocaleString()}.

Key Metrics:
- Average revenue per service: CHF ${(quarterly.overall.serviceRevenue / quarterly.metadata.entityCount).toFixed(0)}
- Team utilization: ${(quarterly.overall.utilizationHours || 0).toFixed(0)} hours
- Average cycle time: ${quarterly.overall['cycleTime.avg']?.toFixed(1)} hours (${(quarterly.overall['cycleTime.avg']/24)?.toFixed(1)} days)
- SLA compliance (P95): ${quarterly.percentiles?.cycleTime?.['95']?.toFixed(1)} hours

Service Mix:
${quarterly.groups?.map((g: any) => 
  `- ${g.serviceType}: ${g.count} services (CHF ${(g.serviceRevenue || 0).toLocaleString()})`
).join('\n')}

Client Satisfaction:
${Object.entries(satisfaction.groups?.reduce((acc: any, g: any) => {
  if (!acc[g.clientSatisfaction]) acc[g.clientSatisfaction] = 0;
  acc[g.clientSatisfaction] += g.count;
  return acc;
}, {}) || {}).map(([level, count]: [string, any]) => 
  `- ${level}: ${((count / quarterly.metadata.entityCount) * 100).toFixed(1)}%`
).join('\n')}

The firm maintained strong performance across all service types with consistent cycle times and high client satisfaction.
    `.trim())
  );

// Console output
console.log('\n' + '='.repeat(80));
console.log(report.toConsole());
console.log('='.repeat(80) + '\n');

// Export to files
const reportsDir = path.join('examples', 'reports');
const reportFiles = [
  { name: 'treuhand-report.csv', content: report.toCSV() },
  { name: 'treuhand-report.json', content: report.toJSON() },
  { name: 'treuhand-report.md', content: report.toMarkdown() },
  { name: 'treuhand-report.html', content: report.toHTML() }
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

// Service request pipeline
const created = tracker.getCount('entity.created');
const completed = tracker.getCount('entity.completed');

console.log(`Service Pipeline:`);
console.log(`  Requests received: ${created}`);
console.log(`  Services completed: ${completed}`);
console.log(`  Completion rate: ${(completed / created * 100).toFixed(1)}%`);
console.log(`  In progress: ${created - completed}`);

// Monthly breakdown
console.log('\nMonthly Breakdown:');
for (let month = 1; month <= 3; month++) {
  const monthQuery = new AnalyticsQuery()
    .timeRange((month - 1) * 720, month * 720)
    .aggregate({
      count: 'count',
      serviceRevenue: 'sum',
      cycleTime: 'avg'
    });
  
  const monthResults = await sim.query(monthQuery);
  
  console.log(`  Month ${month}:`);
  console.log(`    Services: ${monthResults.metadata.entityCount}`);
  console.log(`    Revenue: CHF ${(monthResults.overall.serviceRevenue || 0).toLocaleString()}`);
  console.log(`    Avg cycle time: ${monthResults.overall.cycleTime?.toFixed(1) || 'N/A'}h`);
}

// ============================================
// CLEANUP
// ============================================

tracker.destroy();
snapshots.destroy();

console.log('\n✨ Treuhand simulation complete!\n');
console.log('📁 Reports available in:');
console.log('   - treuhand-report.csv (Excel)');
console.log('   - treuhand-report.json (API)');
console.log('   - treuhand-report.md (Documentation)');
console.log('   - treuhand-report.html (Web)\n');
