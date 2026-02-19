# SYNAMO Tutorials

Step-by-step guides for common use cases and workflows.

**Version:** 3.0.0

---

## Table of Contents

1. [Basic Simulation](#tutorial-1-basic-simulation)
2. [Resource Management](#tutorial-2-resource-management)
3. [Complex Workflows](#tutorial-3-complex-workflows)
4. [Conditional Routing](#tutorial-4-conditional-routing)
5. [Metrics & Analysis](#tutorial-5-metrics--analysis)
6. [Flow Efficiency Analysis](#tutorial-6-flow-efficiency-analysis) ⭐ NEW
7. [Time Traversal](#tutorial-7-time-traversal)
8. [Event Handling](#tutorial-8-event-handling)

---

## Tutorial 1: Basic Simulation

Learn to create your first discrete event simulation.

### Objective

Create a simple workflow simulation with one processing stage.

### Step 1: Create Simulation

```typescript
import { Simulation } from 'synamo';

const sim = new Simulation({
  id: 'basic-sim',
  name: 'Basic Flow Tutorial',
  interval: '1h',      // 1 hour intervals
  steps: '7d',         // Simulate 7 days
  warmup: '1d',        // 1 day warmup
  start: { day: 'Monday', time: '09:00' },
  seed: 42             // Reproducible results
});
```

### Step 2: Add Resources

```typescript
sim.addResource({
  id: 'workers',
  name: 'Workers',
  type: 'human',
  count: 3
  // No availability = 24/7 (NEW in v2.1)
});
```

### Step 3: Define Workflow

```typescript
// Entry point
sim.addNode({
  id: 'input',
  name: 'Input Queue',
  type: 'entry',
  inputQueue: {
    strategy: 'FIFO',
    capacity: 100
  }
});

// Processing stage
sim.addNode({
  id: 'processing',
  name: 'Processing',
  type: 'atomic',
  processor: {
    resourceIds: ['workers'],
    wipLimit: 5          // Max 5 concurrent items
  },
  inputQueue: {
    strategy: 'FIFO',
    capacity: 20
  }
});

// Exit point
sim.addNode({
  id: 'output',
  name: 'Completed',
  type: 'exit'
});
```

### Step 4: Connect Flows

```typescript
sim.addFlow({
  id: 'input-to-processing',
  from: 'input',
  to: 'processing'
});

sim.addFlow({
  id: 'processing-to-output',
  from: 'processing',
  to: 'output'
});
```

### Step 5: Add Work Items

```typescript
sim.addEntity({
  type: 'Task',
  count: 100,
  arrivalDistribution: {
    type: 'exponential',
    lambda: 0.15
  },
  complexity: 50
});
```

### Step 6: Run Simulation

```typescript
sim.run();
```

### Step 7: Analyze Results

```typescript
const metrics = sim.getMetrics();

console.log('=== Simulation Results ===');
console.log(`Entities Created: ${metrics.entitiesCreated}`);
console.log(`Entities Completed: ${metrics.entitiesCompleted}`);
console.log(`Throughput: ${metrics.throughput.toFixed(2)} items/hour`);
console.log(`Avg Lead Time: ${(metrics.avgLeadTime / 3600).toFixed(1)} hours`);
console.log(`Flow Efficiency: ${(metrics.flowEfficiency * 100).toFixed(1)}%`);
```

---

## Tutorial 2: Resource Management

Learn to model resources with schedules and availability.

### Objective

Create a simulation with scheduled resources (9-5 workday).

### Step 1: Create Scheduled Resource

```typescript
const sim = new Simulation({
  id: 'scheduled-sim',
  name: 'Scheduled Resources',
  interval: '1h',
  steps: '14d',
  warmup: '2d',
  start: { day: 'Monday', time: '00:00' }
});

// Resource with 9-5 schedule
sim.addResource({
  id: 'support-team',
  name: 'Support Team',
  type: 'human',
  count: 5,
  availability: [
    { day: 'Monday', startTime: '09:00', endTime: '17:00' },
    { day: 'Tuesday', startTime: '09:00', endTime: '17:00' },
    { day: 'Wednesday', startTime: '09:00', endTime: '17:00' },
    { day: 'Thursday', startTime: '09:00', endTime: '17:00' },
    { day: 'Friday', startTime: '09:00', endTime: '17:00' }
  ]
});

// 24/7 Resource
sim.addResource({
  id: 'automation',
  name: 'Automated Systems',
  type: 'system',
  count: 10
  // No availability = 24/7
});
```

### Step 2: Create Multi-Stage Workflow

```typescript
sim.addNode({ id: 'backlog', type: 'entry' });

// Manual processing (9-5)
sim.addNode({
  id: 'manual-work',
  type: 'atomic',
  processor: {
    resourceIds: ['support-team'],
    wipLimit: 5
  }
});

// Automated processing (24/7)
sim.addNode({
  id: 'automated-work',
  type: 'atomic',
  processor: {
    resourceIds: ['automation'],
    wipLimit: 10
  }
});

sim.addNode({ id: 'done', type: 'exit' });

sim.addFlow({ from: 'backlog', to: 'manual-work' });
sim.addFlow({ from: 'manual-work', to: 'automated-work' });
sim.addFlow({ from: 'automated-work', to: 'done' });
```

### Step 3: Add Continuous Arrivals

```typescript
sim.addEntity({
  type: 'Ticket',
  count: 500,
  arrivalDistribution: {
    type: 'exponential',
    lambda: 0.05  // Continuous arrivals 24/7
  },
  complexity: 30
});
```

### Step 4: Observe Queue Buildup

```typescript
sim.on('interval:complete', (snapshot) => {
  // Check if manual queue grows after hours
  const hour = snapshot.interval % 24;
  if (hour === 17 || hour === 9) {  // 5pm or 9am
    console.log(`Hour ${hour}: Manual queue size = ...`);
  }
});

sim.run();
```

**Expected Outcome:**
- Queue builds up after 5pm
- Queue processes during 9am-5pm
- Automated stage runs 24/7

---

## Tutorial 3: Complex Workflows

Learn to model multi-stage workflows with branching.

### Objective

Create a software development workflow with multiple stages.

### Complete Workflow

```typescript
const sim = new Simulation({
  id: 'dev-workflow',
  name: 'Software Development',
  interval: '1h',
  steps: '30d',
  warmup: '3d',
  start: { day: 'Monday', time: '09:00' }
});

// Resources
sim.addResource({ id: 'devs', name: 'Developers', count: 6 });
sim.addResource({ id: 'qa', name: 'QA Engineers', count: 2 });
sim.addResource({ id: 'devops', name: 'DevOps', count: 2 });

// Workflow nodes
sim.addNode({ id: 'backlog', type: 'entry' });

sim.addNode({
  id: 'development',
  type: 'atomic',
  processor: { resourceIds: ['devs'], wipLimit: 6 },
  inputQueue: { strategy: 'HPF', capacity: 30 }
});

sim.addNode({
  id: 'code-review',
  type: 'atomic',
  processor: { resourceIds: ['devs'], wipLimit: 3 },
  inputQueue: { strategy: 'FIFO', capacity: 15 }
});

sim.addNode({
  id: 'qa-testing',
  type: 'atomic',
  processor: { resourceIds: ['qa'], wipLimit: 4 },
  inputQueue: { strategy: 'HPF', capacity: 10 }
});

sim.addNode({
  id: 'deployment',
  type: 'atomic',
  processor: { resourceIds: ['devops'], wipLimit: 2 },
  inputQueue: { strategy: 'HPF', capacity: 5 }
});

sim.addNode({ id: 'done', type: 'exit' });

// Flows
sim.addFlow({ from: 'backlog', to: 'development' });
sim.addFlow({ from: 'development', to: 'code-review' });
sim.addFlow({ from: 'code-review', to: 'qa-testing' });
sim.addFlow({ from: 'qa-testing', to: 'deployment' });
sim.addFlow({ from: 'deployment', to: 'done' });

// Work items
sim.addEntity({
  type: 'Feature',
  count: 50,
  arrivalDistribution: { type: 'exponential', lambda: 0.08 },
  priority: 70,
  complexity: 100
});

sim.addEntity({
  type: 'Bug',
  count: 30,
  arrivalDistribution: { type: 'exponential', lambda: 0.12 },
  priority: 85,
  complexity: 40
});

sim.run();
const metrics = sim.getMetrics();
console.log('Development Workflow Results:', metrics);
```

---

## Tutorial 4: Conditional Routing

Learn to route entities based on attributes.

### Objective

Route entities to different paths based on priority and quality.

### Step 1: Priority-Based Routing

```typescript
const sim = new Simulation({
  id: 'routing-sim',
  name: 'Conditional Routing',
  interval: '1h',
  steps: '14d',
  warmup: '2d',
  start: { day: 'Monday', time: '09:00' }
});

// Create paths
sim.addNode({ id: 'intake', type: 'entry' });
sim.addNode({ id: 'urgent', type: 'atomic', processor: {...} });
sim.addNode({ id: 'normal', type: 'atomic', processor: {...} });
sim.addNode({ id: 'done', type: 'exit' });

// Route by priority
sim.addFlow({
  from: 'intake',
  to: 'urgent',
  condition: {
    attribute: 'priority',
    operator: '>',
    value: 80
  }
});

sim.addFlow({
  from: 'intake',
  to: 'normal',
  isDefault: true  // Catches all others
});

sim.addFlow({ from: 'urgent', to: 'done' });
sim.addFlow({ from: 'normal', to: 'done' });
```

### Step 2: Quality-Based Rework Loop

```typescript
// Add review stage
sim.addNode({ id: 'review', type: 'atomic', processor: {...} });
sim.addNode({ id: 'rework', type: 'atomic', processor: {...} });

sim.addFlow({ from: 'normal', to: 'review' });

// Failed review → rework
sim.addFlow({
  from: 'review',
  to: 'rework',
  condition: {
    attribute: 'quality',
    operator: '=',
    value: 'failed'
  }
});

// Passed review → done
sim.addFlow({
  from: 'review',
  to: 'done',
  condition: {
    attribute: 'quality',
    operator: '=',
    value: 'passed'
  }
});

// After rework → back to review
sim.addFlow({ from: 'rework', to: 'review' });
```

### Step 3: Add Entities with Attributes

```typescript
sim.addEntity({
  type: 'Task',
  count: 100,
  arrivalDistribution: { type: 'exponential', lambda: 0.1 },
  priority: 50,  // Will go to normal path
  attributes: {
    quality: 'passed'  // Most pass
  }
});

sim.addEntity({
  type: 'UrgentTask',
  count: 20,
  arrivalDistribution: { type: 'exponential', lambda: 0.02 },
  priority: 90,  // Will go to urgent path
  attributes: {
    quality: 'passed'
  }
});
```

---

## Tutorial 5: Metrics & Analysis

Learn to collect and analyze simulation metrics.

### Objective

Track detailed metrics and identify bottlenecks.

### Step 1: Collect Interval Metrics

```typescript
const sim = new Simulation({...});

const intervalMetrics: any[] = [];

sim.on('interval:complete', (snapshot) => {
  intervalMetrics.push({
    interval: snapshot.interval,
    throughput: snapshot.metrics.throughput,
    entitiesInProcess: snapshot.metrics.entitiesInProcess,
    avgWaitTime: snapshot.metrics.avgWaitTime
  });
});

sim.run();
```

### Step 2: Analyze Throughput Over Time

```typescript
// Calculate average throughput per day
const dailyThroughput = [];
for (let day = 0; day < 30; day++) {
  const dayStart = day * 24;
  const dayEnd = dayStart + 24;
  const dayData = intervalMetrics.slice(dayStart, dayEnd);
  const avgThroughput = dayData.reduce((sum, m) => sum + m.throughput, 0) / dayData.length;
  
  dailyThroughput.push({
    day: day + 1,
    throughput: avgThroughput
  });
}

console.log('Daily Throughput:', dailyThroughput);
```

### Step 3: Identify Bottlenecks

```typescript
// Track entity by entity
const entityMetrics: any[] = [];

sim.on('entity:exited', (entity) => {
  entityMetrics.push({
    type: entity.type,
    leadTime: entity.stats.leadTime,
    waitTime: entity.stats.waitTime,
    processingTime: entity.stats.processingTime,
    path: entity.stats.path
  });
});

sim.run();

// Find longest wait times by node
const waitTimesByNode = entityMetrics.reduce((acc, e) => {
  e.path.forEach((node: string) => {
    if (!acc[node]) acc[node] = [];
    acc[node].push(e.waitTime);
  });
  return acc;
}, {});

// Calculate averages
Object.keys(waitTimesByNode).forEach(node => {
  const times = waitTimesByNode[node];
  const avg = times.reduce((sum: number, t: number) => sum + t, 0) / times.length;
  console.log(`${node}: Avg wait = ${(avg / 3600).toFixed(1)} hours`);
});
```

### Step 4: Calculate Flow Efficiency

```typescript
const finalMetrics = sim.getMetrics();

console.log('\n=== Performance Analysis ===');
console.log(`Flow Efficiency: ${(finalMetrics.flowEfficiency * 100).toFixed(1)}%`);
console.log(`Avg Lead Time: ${(finalMetrics.avgLeadTime / 3600).toFixed(1)} hours`);
console.log(`Avg Processing Time: ${(finalMetrics.avgProcessingTime / 3600).toFixed(1)} hours`);
console.log(`Avg Wait Time: ${(finalMetrics.avgWaitTime / 3600).toFixed(1)} hours`);

// Bottleneck: Stage with highest wait time
console.log('\nBottleneck Analysis:');
// Would need node-level metrics here
```

---

## Tutorial 6: Flow Efficiency Analysis

⭐ **NEW in v3.0:** Learn to analyze and improve flow efficiency.

### Objective

Understand flow efficiency metrics and identify improvement opportunities.

### What is Flow Efficiency?

**Flow Efficiency** measures the percentage of cycle time spent in value-add processing:

```
Flow Efficiency = (Processing Time / Cycle Time) × 100%
```

**Interpretation:**
- **80-100%**: Excellent - Minimal waiting
- **40-80%**: Good - Typical for most systems  
- **20-40%**: Poor - Significant queuing
- **<20%**: Critical - Severe bottlenecks

---

### Step 1: Run Simulation

```typescript
import { Simulation } from 'synamo';

const sim = new Simulation({
  id: 'flow-analysis',
  name: 'Flow Efficiency Analysis',
  interval: '1h',
  steps: '30d',
  warmup: '3d',
  start: { day: 'Monday', time: '09:00' }
});

// 2-stage pipeline
sim.addResource({ id: 'stage1', name: 'Stage 1', type: 'human', count: 2 });
sim.addResource({ id: 'stage2', name: 'Stage 2', type: 'human', count: 1 });

sim.addNode({ id: 'start', type: 'entry' });
sim.addNode({ 
  id: 'process1', 
  type: 'atomic',
  processor: { resourceIds: ['stage1'], wipLimit: 3 }
});
sim.addNode({ id: 'queue', type: 'queue' });  // Between stages
sim.addNode({ 
  id: 'process2', 
  type: 'atomic',
  processor: { resourceIds: ['stage2'], wipLimit: 2 }
});
sim.addNode({ id: 'done', type: 'exit' });

sim.addFlow({ from: 'start', to: 'process1' });
sim.addFlow({ from: 'process1', to: 'queue' });
sim.addFlow({ from: 'queue', to: 'process2' });
sim.addFlow({ from: 'process2', to: 'done' });

sim.addEntity({
  type: 'WorkItem',
  count: 100,
  arrivalDistribution: { type: 'exponential', lambda: 0.2 },
  complexity: 10
});

await sim.run();
```

---

### Step 2: Analyze Individual Entities

```typescript
const completed = sim.getCompletedEntities();

console.log('Individual Entity Analysis:\n');

completed.slice(0, 5).forEach((entity, i) => {
  console.log(`Entity ${i + 1}:`);
  console.log(`  Cycle Time: ${entity.stats.cycleTime}h`);
  console.log(`  Processing: ${entity.stats.processingTime}h`);
  console.log(`  Wait Time: ${entity.stats.waitTime}h`);
  console.log(`  Flow Efficiency: ${entity.getFlowEfficiency()?.toFixed(1)}%`);
  console.log();
});
```

**Output:**
```
Entity 1:
  Cycle Time: 15.0h
  Processing: 12.0h
  Wait Time: 3.0h
  Flow Efficiency: 80.0%

Entity 2:
  Cycle Time: 18.0h
  Processing: 12.0h
  Wait Time: 6.0h
  Flow Efficiency: 66.7%
```

---

### Step 3: Use AnalyticsQuery

```typescript
import { AnalyticsQuery } from 'synamo';

const analysis = await new AnalyticsQuery()
  .aggregate({
    cycleTime: ['avg', 'min', 'max'],
    processingTime: 'avg',
    waitTime: 'avg',
    flowEfficiency: 'avg',  // ⭐ NEW
    count: 'count'
  })
  .percentiles([50, 90, 95])
  .execute(sim);

console.log('Overall Results:');
console.log(`  Completed: ${analysis.overall.count}`);
console.log(`  Avg Cycle Time: ${analysis.overall['cycleTime.avg']}h`);
console.log(`  Avg Processing: ${analysis.overall.processingTime}h`);
console.log(`  Avg Wait Time: ${analysis.overall.waitTime}h`);
console.log(`  Avg Flow Efficiency: ${analysis.overall.flowEfficiency?.toFixed(1)}%`);
```

---

### Step 4: Identify Bottlenecks

```typescript
// Low flow efficiency indicates bottlenecks
if (analysis.overall.flowEfficiency < 40) {
  console.log('\n⚠️  WARNING: Low flow efficiency detected!');
  console.log('Improvement opportunities:');
  
  // Check if wait time is high
  const waitRatio = analysis.overall.waitTime / analysis.overall['cycleTime.avg'];
  if (waitRatio > 0.5) {
    console.log('  - High wait time (>50% of cycle time)');
    console.log('  - Consider: Add resources, increase WIP limits');
  }
  
  // Check cycle time variability
  const cv = analysis.overall['cycleTime.std'] / analysis.overall['cycleTime.avg'];
  if (cv > 0.5) {
    console.log('  - High variability in cycle time');
    console.log('  - Consider: Standardize work, reduce batch sizes');
  }
}
```

---

### Step 5: Compare Scenarios

```typescript
// Scenario A: Current state
const resultsA = await new AnalyticsQuery()
  .aggregate({ flowEfficiency: 'avg' })
  .execute(sim);

console.log(`Current Flow Efficiency: ${resultsA.overall.flowEfficiency}%`);

// Scenario B: Add resources to bottleneck
sim.addResource({ id: 'stage2', count: 2 });  // Double capacity
await sim.run();

const resultsB = await new AnalyticsQuery()
  .aggregate({ flowEfficiency: 'avg' })
  .execute(sim);

console.log(`After Improvement: ${resultsB.overall.flowEfficiency}%`);
console.log(`Improvement: ${(resultsB.overall.flowEfficiency - resultsA.overall.flowEfficiency).toFixed(1)}%`);
```

---

### Key Insights

**High Flow Efficiency (>80%):**
- System is well-balanced
- Minimal queuing
- May have excess capacity

**Medium Flow Efficiency (40-80%):**
- Normal for most systems
- Some queuing present
- Opportunities for improvement

**Low Flow Efficiency (<40%):**
- Severe bottlenecks
- Excessive queuing
- Urgent action needed

**Improvement Strategies:**
1. Add resources to bottleneck stages
2. Reduce WIP limits (counterintuitive!)
3. Balance capacity across stages
4. Reduce batch sizes
5. Implement pull systems (Kanban)

---

## Tutorial 7: Time Traversal

Learn to navigate through simulation timeline.

### Objective

Explore simulation state at different points in time.

### Step 1: Run Simulation

```typescript
const sim = new Simulation({
  id: 'time-travel',
  name: 'Time Traversal Tutorial',
  interval: '1h',
  steps: '7d',
  warmup: '1d',
  start: { day: 'Monday', time: '00:00' }
});

// ... add resources, nodes, flows, entities ...

sim.run();
console.log('Simulation complete!');
```

### Step 2: Seek to Specific Interval

```typescript
// Jump to interval 50
const state50 = sim.seek(50);
if (state50) {
  console.log('\n=== State at Interval 50 ===');
  console.log(`Entities in process: ${state50.metrics.entitiesInProcess}`);
  console.log(`Throughput: ${state50.metrics.throughput}`);
}

// Jump to end
const endState = sim.seek(168);  // Day 7
if (endState) {
  console.log('\n=== State at End ===');
  console.log(`Total completed: ${endState.metrics.entitiesCompleted}`);
}
```

### Step 3: Rewind and Fast-Forward

```typescript
// Rewind 10 intervals
const earlier = sim.rewind(10);
console.log(`Rewound to interval ${earlier?.interval}`);

// Fast-forward 5 intervals
const later = sim.fastForward(5);
console.log(`Advanced to interval ${later?.interval}`);
```

### Step 4: Compare States

```typescript
// Compare beginning, middle, end
const states = [
  sim.seek(24),   // Day 1
  sim.seek(84),   // Day 3.5
  sim.seek(168)   // Day 7
];

console.log('\n=== Throughput Over Time ===');
states.forEach((state, i) => {
  if (state) {
    console.log(`Period ${i + 1}: ${state.metrics.throughput.toFixed(2)} items/hour`);
  }
});
```

---

## Tutorial 8: Event Handling

Learn to react to simulation events.

### Objective

Monitor simulation progress with event listeners.

### Step 1: Track Simulation Lifecycle

```typescript
const sim = new Simulation({...});

sim.on('simulation:start', () => {
  console.log('🚀 Simulation started!');
});

sim.on('simulation:complete', () => {
  console.log('✅ Simulation completed!');
});
```

### Step 2: Monitor Interval Progress

```typescript
let lastProgressUpdate = 0;

sim.on('interval:complete', (snapshot) => {
  const progress = (snapshot.interval / 168) * 100;  // Assuming 168 intervals
  
  // Update every 10%
  if (progress >= lastProgressUpdate + 10) {
    console.log(`Progress: ${progress.toFixed(0)}% complete`);
    lastProgressUpdate = Math.floor(progress / 10) * 10;
  }
});
```

### Step 3: Track Entity Creation

```typescript
const entityCounts: Record<string, number> = {};

sim.on('entity:created', (entity) => {
  if (!entityCounts[entity.type]) {
    entityCounts[entity.type] = 0;
  }
  entityCounts[entity.type]++;
});

sim.on('simulation:complete', () => {
  console.log('\n=== Entity Creation Summary ===');
  Object.entries(entityCounts).forEach(([type, count]) => {
    console.log(`${type}: ${count} created`);
  });
});
```

### Step 4: Alert on High Wait Times

```typescript
sim.on('entity:completed', (entity) => {
  const waitTimeHours = entity.stats.waitTime / 3600;
  
  if (waitTimeHours > 24) {  // Alert if wait > 24 hours
    console.log(`⚠️  ${entity.id} waited ${waitTimeHours.toFixed(1)} hours!`);
  }
});
```

### Step 5: Track Queue Buildup

```typescript
const queueSizes: Record<string, number[]> = {};

sim.on('interval:complete', (snapshot) => {
  // Would need node snapshots here to track queue sizes
  // This is a placeholder for the concept
});

sim.on('simulation:complete', () => {
  console.log('\n=== Max Queue Sizes ===');
  Object.entries(queueSizes).forEach(([node, sizes]) => {
    const max = Math.max(...sizes);
    console.log(`${node}: Max queue size = ${max}`);
  });
});
```

### Complete Event Monitoring

```typescript
const sim = new Simulation({...});

// Lifecycle
sim.on('simulation:start', () => console.log('▶️  Starting...'));
sim.on('simulation:complete', () => console.log('⏹️  Complete!'));

// Progress
sim.on('interval:complete', (s) => {
  if (s.interval % 24 === 0) {
    console.log(`Day ${s.interval / 24}: ${s.metrics.throughput.toFixed(2)} items/hour`);
  }
});

// Alerts
sim.on('entity:created', (e) => {
  if (e.priority > 90) {
    console.log(`🔥 Urgent item created: ${e.type}`);
  }
});

sim.run();
```

---

## Best Practices

### 1. Start Simple
- Begin with basic workflows
- Add complexity gradually
- Validate each addition

### 2. Use Meaningful IDs
```typescript
// Good
sim.addNode({ id: 'code-review', name: 'Code Review' });

// Bad
sim.addNode({ id: 'n1', name: 'Node 1' });
```

### 3. Set Appropriate Intervals
```typescript
// For software development
interval: '1h'   // Track hourly progress

// For manufacturing
interval: '1m'   // Track minute-by-minute

// For long-term planning
interval: '1d'   // Track daily progress
```

### 4. Use Warmup Period
```typescript
// Allow system to reach steady state
warmup: '3d'     // 3 days of warmup
steps: '30d'     // Then 30 days of measurement
```

### 5. Monitor Events
```typescript
// Track progress
sim.on('interval:complete', (s) => {
  console.log(`Progress: ${(s.interval / totalIntervals * 100).toFixed(0)}%`);
});
```

### 6. Analyze Bottlenecks
- Check resource utilization
- Identify longest wait times
- Monitor queue lengths
- Calculate flow efficiency

### 7. Validate Results
- Check throughput makes sense
- Verify lead times are reasonable
- Ensure flow efficiency is realistic
- Compare with real-world data

---

## Next Steps

- Explore [Architecture Documentation](../architecture/ARCHITECTURE.md)
- Review [API Reference](../api/API.md)
- Check [Troubleshooting Guide](../troubleshooting/TROUBLESHOOTING.md)
- Try [Example Simulations](../../examples/)

---

**Version:** 3.0.0  
**Last Updated:** 2026-02-19
