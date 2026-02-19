# SYNAMO Troubleshooting Guide

Common issues, solutions, and frequently asked questions.

**Version:** 3.0.0

---

## Table of Contents

- [Common Errors](#common-errors)
- [Configuration Issues](#configuration-issues)
- [Performance Problems](#performance-problems)
- [Testing Issues](#testing-issues)
- [FAQ](#faq)

---

## Common Errors

### Error: "Entity stuck, no valid flow"

**Symptom:**
```
Error: Entity e123 stuck at node 'review', no valid flow found
```

**Cause:**
Entity at a node with no outgoing flows, or all flows have unmet conditions.

**Solution 1: Add Default Flow**
```typescript
// Add a catch-all default flow
sim.addFlow({
  from: 'review',
  to: 'done',
  isDefault: true  // ← Catches all unmatched entities
});
```

**Solution 2: Check Conditions**
```typescript
// Ensure conditions are reachable
sim.addFlow({
  from: 'review',
  to: 'rework',
  condition: {
    attribute: 'quality',
    operator: '=',
    value: 'failed'  // Make sure entities CAN have this value
  }
});
```

---

### Error: "Resource not found"

**Symptom:**
```
Error: Resource 'developers' not found
```

**Cause:**
Processor references a resource ID that doesn't exist.

**Solution:**
```typescript
// 1. Add the resource BEFORE creating the node
sim.addResource({ 
  id: 'developers',  // ← Must match exactly
  name: 'Developers',
  count: 5
});

// 2. Then create the node
sim.addNode({
  id: 'dev',
  type: 'atomic',
  processor: {
    resourceIds: ['developers']  // ← Must match resource ID
  }
});
```

**Common Mistake:**
```typescript
// Wrong: Using name instead of id
resourceIds: ['Developers']  // ✗ Wrong
resourceIds: ['developers']  // ✓ Correct
```

---

### Error: "Invalid time string"

**Symptom:**
```
Error: Cannot parse time string '3days'
```

**Cause:**
Invalid time string format (v2.1 feature).

**Supported Formats:**
- `'15m'` - minutes
- `'2h'` - hours
- `'3d'` - days
- `'1w'` - weeks

**Solution:**
```typescript
// Wrong
interval: '3days'  // ✗
steps: '1 week'    // ✗
warmup: '24hrs'    // ✗

// Correct
interval: '3d'     // ✓
steps: '1w'        // ✓
warmup: '24h'      // ✓
```

---

### Error: "Queue capacity exceeded"

**Symptom:**
```
Error: Queue 'input' capacity exceeded (20/20)
```

**Cause:**
Queue is full and cannot accept more entities.

**Solution 1: Increase Capacity**
```typescript
sim.addNode({
  id: 'processing',
  inputQueue: {
    strategy: 'FIFO',
    capacity: 50  // ← Increase capacity
  }
});
```

**Solution 2: Use Unlimited Queue**
```typescript
sim.addNode({
  inputQueue: {
    capacity: -1  // ← Unlimited
  }
});
```

**Solution 3: Add More Processing Capacity**
```typescript
// Increase resources or WIP limit
sim.addResource({
  id: 'workers',
  count: 10  // ← More workers
});

sim.addNode({
  processor: {
    resourceIds: ['workers'],
    wipLimit: 10  // ← Higher WIP limit
  }
});
```

---

### Error: "Circular flow detected"

**Symptom:**
```
Warning: Potential circular flow detected: A → B → C → A
```

**Cause:**
Flows create an infinite loop.

**Valid Use Cases:**
- Rework loops (intentional)
- Iterative processes

**Invalid Use Cases:**
- Accidental loops with no exit

**Solution:**
```typescript
// Add condition or counter to break loop
sim.addFlow({
  from: 'review',
  to: 'rework',
  condition: {
    attribute: 'reworkCount',
    operator: '<',
    value: 3  // ← Max 3 reworks
  }
});

// Then exit after max reworks
sim.addFlow({
  from: 'review',
  to: 'done',
  isDefault: true  // ← Exit after max reworks
});
```

---

## Configuration Issues

### Issue: Unexpected metrics

**Symptom:**
- Very high flow efficiency (>90%)
- Very low throughput
- Unrealistic lead times

**Cause:**
Missing warmup period.

**Solution:**
```typescript
new Simulation({
  warmup: '3d',  // ← Add warmup period
  steps: '30d'
});
```

**Why:**
System needs time to reach steady state. Without warmup:
- First entities flow through empty system (unrealistic)
- Metrics include transient startup phase

---

### Issue: Resources always at 100% utilization

**Symptom:**
```
Resource 'dev-team': Utilization = 1.00 (100%)
```

**Cause 1: Insufficient resources**

**Solution:**
```typescript
sim.addResource({
  id: 'dev-team',
  count: 10  // ← Increase count
});
```

**Cause 2: Too many entities**

**Solution:**
```typescript
sim.addEntity({
  count: 50,  // ← Reduce count
  arrivalDistribution: { 
    type: 'exponential', 
    lambda: 0.05  // ← Lower arrival rate
  }
});
```

**Cause 3: Unrealistic arrival distribution**

**Solution:**
```typescript
// Don't use constant arrival in production sims
{ type: 'constant', value: 3600 }  // ✗ Unrealistic

// Use exponential (more realistic)
{ type: 'exponential', lambda: 0.1 }  // ✓ Realistic
```

---

### Issue: No entities completed

**Symptom:**
```
Entities Created: 100
Entities Completed: 0
```

**Cause 1: No exit node**

**Solution:**
```typescript
sim.addNode({ 
  id: 'done', 
  type: 'exit'  // ← Required!
});

sim.addFlow({ from: 'last-stage', to: 'done' });
```

**Cause 2: Entities stuck in queues**

**Solution:**
Check for:
- Insufficient resources
- Too-low WIP limits
- Bottlenecks

```typescript
// Debug: Track where entities are
sim.on('interval:complete', (snapshot) => {
  console.log('In process:', snapshot.metrics.entitiesInProcess);
  // If this keeps growing → bottleneck
});
```

---

### Issue: Time strings not working

**Symptom:**
```
Error: Property 'steps' expects number, got string
```

**Cause:**
Using old type definitions (pre-v2.1).

**Solution:**
```typescript
// Ensure using SYNAMO v2.1+
import { Simulation } from 'synamo';

const sim = new Simulation({
  interval: '1h',  // ✓ Should work in v2.1
  steps: '7d',
  warmup: '1d'
});
```

**Workaround (if needed):**
```typescript
// Use numbers instead
const sim = new Simulation({
  interval: 3600,  // 1 hour in seconds
  steps: 168,      // 7 days in hours
  warmup: 24       // 1 day in hours
});
```

---

## Performance Problems

### Issue: Simulation runs too slowly

**Symptom:**
Simulation takes minutes to complete.

**Solution 1: Increase Interval Length**
```typescript
// Before
interval: '1m'   // 1-minute intervals (very detailed)

// After
interval: '1h'   // 1-hour intervals (faster)
```

**Solution 2: Reduce Steps**
```typescript
// Before
steps: '365d'    // Full year (slow)

// After
steps: '30d'     // One month (faster)
```

**Solution 3: Reduce Entity Count**
```typescript
// Before
count: 10000     // 10k entities (slow)

// After
count: 1000      // 1k entities (faster)
```

**Solution 4: Disable Timeline Compression**
```typescript
// Only if not using seek/rewind/fastForward
// (saves memory, slight speed boost)
```

---

### Issue: High memory usage

**Symptom:**
Node.js crashes with "Out of memory" error.

**Cause:**
Too many snapshots stored in timeline.

**Solution 1: Limit Simulation Duration**
```typescript
new Simulation({
  steps: '30d'   // Instead of '365d'
});
```

**Solution 2: Use Fewer Entities**
```typescript
sim.addEntity({
  count: 1000   // Instead of 100000
});
```

**Solution 3: Don't Store Every Interval**
```typescript
// Only collect metrics you need
const keyMetrics: any[] = [];

sim.on('interval:complete', (snapshot) => {
  // Store only what you need
  keyMetrics.push({
    interval: snapshot.interval,
    throughput: snapshot.metrics.throughput
  });
  // Don't store entire snapshot
});
```

---

### Issue: Tests timeout

**Symptom:**
```
Test timeout exceeded (5000ms)
```

**Solution 1: Reduce Simulation Size in Tests**
```typescript
// In tests, use smaller simulations
const sim = new Simulation({
  interval: '1h',
  steps: '1d',    // ← Just 1 day for tests
  warmup: '1h'    // ← Minimal warmup
});

sim.addEntity({
  count: 10       // ← Few entities
});
```

**Solution 2: Increase Timeout**
```typescript
it('should complete simulation', async () => {
  // ...
}, 30000);  // ← 30 second timeout
```

---

## Testing Issues

### Issue: Tests fail randomly

**Symptom:**
Tests pass sometimes, fail other times.

**Cause:**
Non-deterministic randomness.

**Solution: Use Seed**
```typescript
new Simulation({
  seed: 12345  // ← Always same random sequence
});
```

---

### Issue: Can't access test snapshots

**Symptom:**
```
Error: Cannot read property 'interval' of undefined
```

**Cause:**
Trying to access timeline before running simulation.

**Solution:**
```typescript
// Run simulation first
sim.run();

// Then access snapshots
const snapshot = sim.getSnapshot();  // ✓
```

---

## FAQ

### Q: How do I model rework?

**A:** Use conditional routing back to an earlier stage.

```typescript
sim.addFlow({
  from: 'qa-testing',
  to: 'development',  // Back to dev
  condition: {
    attribute: 'testResult',
    operator: '=',
    value: 'failed'
  }
});

sim.addFlow({
  from: 'qa-testing',
  to: 'done',  // Pass to done
  isDefault: true
});
```

---

### Q: How do I track custom metrics?

**A:** Use event listeners and custom attributes.

```typescript
const customMetrics: any = {
  highPriorityCount: 0,
  avgCustomMetric: 0
};

sim.on('entity:completed', (entity) => {
  if (entity.priority > 80) {
    customMetrics.highPriorityCount++;
  }
  
  if (entity.attributes.customMetric) {
    // Track custom attribute
    customMetrics.avgCustomMetric += entity.attributes.customMetric;
  }
});

sim.run();
console.log('Custom Metrics:', customMetrics);
```

---

### Q: Can I pause and resume a simulation?

**A:** Not directly, but you can use step-by-step execution.

```typescript
// Manual control
for (let i = 0; i < 100; i++) {
  sim.step();
  
  // Check condition
  if (shouldPause()) {
    console.log('Paused at interval', i);
    break;
  }
}

// Later: Resume
for (let i = 100; i < 200; i++) {
  sim.step();
}
```

---

### Q: How do I model batch processing?

**A:** Use batch processing configuration.

```typescript
sim.addNode({
  processor: {
    resourceIds: ['machine'],
    batchProcessing: {
      minBatchSize: 5,      // Wait for 5 items
      maxWaitTime: 7200     // Or wait max 2 hours
    }
  }
});
```

---

### Q: Can I model machine breakdowns?

**A:** Use unavailable time blocks.

```typescript
sim.addResource({
  id: 'machine',
  count: 1,
  unavailable: [
    {
      startTime: '10:00',
      endTime: '12:00',
      description: 'Scheduled maintenance'
    }
  ]
});
```

---

### Q: How do I model shift work?

**A:** Use availability schedules.

```typescript
sim.addResource({
  id: 'shift-workers',
  count: 8,
  availability: [
    // Morning shift
    { day: 'Monday', startTime: '06:00', endTime: '14:00' },
    // Afternoon shift  
    { day: 'Monday', startTime: '14:00', endTime: '22:00' },
    // Night shift
    { day: 'Monday', startTime: '22:00', endTime: '06:00' }
  ]
});
```

---

### Q: Can I export results to CSV?

**A:** Yes, collect metrics and write to file.

```typescript
import * as fs from 'fs';

const results: any[] = [];

sim.on('entity:exited', (entity) => {
  results.push({
    id: entity.id,
    type: entity.type,
    leadTime: entity.stats.leadTime,
    waitTime: entity.stats.waitTime
  });
});

sim.run();

// Convert to CSV
const csv = [
  'id,type,leadTime,waitTime',
  ...results.map(r => `${r.id},${r.type},${r.leadTime},${r.waitTime}`)
].join('\n');

fs.writeFileSync('results.csv', csv);
```

---

### Q: How do I compare two scenarios?

**A:** Run simulations with different configurations.

```typescript
// Scenario 1: Current state
const sim1 = new Simulation({...});
sim1.addResource({ id: 'team', count: 5 });
sim1.run();
const metrics1 = sim1.getMetrics();

// Scenario 2: With more resources
const sim2 = new Simulation({...});
sim2.addResource({ id: 'team', count: 10 });
sim2.run();
const metrics2 = sim2.getMetrics();

// Compare
console.log('Throughput increase:', 
  ((metrics2.throughput / metrics1.throughput - 1) * 100).toFixed(1) + '%'
);
```

---

### Q: Can I visualize the results?

**A:** Yes, export data and use charting libraries.

```typescript
// Collect data
const throughputData: any[] = [];
sim.on('interval:complete', (snapshot) => {
  throughputData.push({
    interval: snapshot.interval,
    value: snapshot.metrics.throughput
  });
});

sim.run();

// Use with Chart.js, D3.js, etc.
// Or export to CSV and use Excel/Tableau
```

---

### Q: What's the difference between lead time and cycle time?

**A:**
- **Lead Time:** Total time from entry to exit (customer perspective)
- **Cycle Time:** Time from first processing to completion (worker perspective)
- **Processing Time:** Active work time only
- **Wait Time:** Time spent in queues

```typescript
const metrics = sim.getMetrics();

console.log('Lead Time:', metrics.avgLeadTime);      // Entry → Exit
console.log('Cycle Time:', metrics.avgCycleTime);    // Start → Complete
console.log('Processing:', metrics.avgProcessingTime); // Active work
console.log('Wait Time:', metrics.avgWaitTime);      // Queue time

// Lead Time = Cycle Time + Queue Time before processing
```

---

### Q: How do I model seasonal variation?

**A:** Change arrival rates over time using custom distributions.

```typescript
// Vary arrival rate by day
let currentDay = 0;

sim.addEntity({
  type: 'Order',
  count: 1000,
  arrivalDistribution: {
    type: 'custom',
    generator: () => {
      // Higher rate on weekdays
      const isWeekday = currentDay % 7 < 5;
      const lambda = isWeekday ? 0.2 : 0.05;
      
      // Exponential with varying lambda
      return -Math.log(Math.random()) / lambda;
    }
  }
});
```

---

### Q: Can I model multiple entity types competing for resources?

**A:** Yes, they automatically share resources based on priority and queue strategy.

```typescript
// High priority entities
sim.addEntity({
  type: 'Urgent',
  count: 20,
  priority: 90  // High priority
});

// Normal priority entities
sim.addEntity({
  type: 'Normal',
  count: 80,
  priority: 50  // Normal priority
});

// They share the same resources
sim.addNode({
  processor: {
    resourceIds: ['shared-team']
  },
  inputQueue: {
    strategy: 'HPF'  // Highest priority first
  }
});
```

---

## Flow Efficiency Issues

⭐ **NEW in v3.0:** Common questions about flow efficiency metrics.

### Q: Flow Efficiency is 100%, but entities are waiting?

**Issue:**
```typescript
entity.stats.waitTime = 10h
entity.stats.cycleTime = 20h
entity.getFlowEfficiency() = 100%  // ❌ Should be 50%!
```

**Cause:**
Processing time being over-counted, or time accounting formula not balanced.

**Solution:**
This was fixed in v3.0. Make sure you're using the latest version where:
- Processing time excludes completion interval
- Cycle time = completedAt - createdAt (not firstEnteredAt)
- Formula enforced: `cycleTime = processingTime + waitTime`

---

### Q: Flow Efficiency is undefined?

**Issue:**
```typescript
entity.getFlowEfficiency() === undefined
```

**Possible Causes:**

**1. Entity Not Completed**
```typescript
// Check completion status
if (!entity.isCompleted()) {
  console.log('Entity not completed yet');
}
```

**2. Zero Cycle Time**
```typescript
// Entity completed immediately
if (entity.stats.cycleTime === 0) {
  // Cannot calculate efficiency
}
```

**Solution:**
Flow efficiency is only calculated for completed entities with non-zero cycle time.

---

### Q: Flow Efficiency changes between runs?

**Issue:**
Same simulation, different flow efficiency each run.

**Cause:**
Non-deterministic simulation (no seed).

**Solution:**
```typescript
const sim = new Simulation({
  //...
  seed: 42  // ← Add seed for reproducibility
});
```

---

### Q: How to improve low flow efficiency (<40%)?

**Strategies:**

**1. Identify Bottleneck**
```typescript
const analysis = await new AnalyticsQuery()
  .groupBy('path')  // By stage
  .aggregate({
    waitTime: 'avg',
    flowEfficiency: 'avg'
  })
  .execute(sim);

// Find stage with highest wait time
const bottleneck = analysis.groups
  .sort((a, b) => b.waitTime - a.waitTime)[0];
console.log(`Bottleneck: ${bottleneck.path}`);
```

**2. Add Resources**
```typescript
// Double capacity at bottleneck
sim.addResource({ 
  id: 'bottleneck-resource', 
  count: 4  // Was 2
});
```

**3. Reduce WIP Limits**
```typescript
// Counterintuitive but effective!
sim.addNode({
  id: 'bottleneck',
  processor: {
    wipLimit: 2  // Was 5 - forces focus
  }
});
```

**4. Balance Capacity**
```typescript
// Make stages roughly equal capacity
// Stage 1: 2 resources × 10 capacity = 20 units/hour
// Stage 2: 4 resources × 5 capacity = 20 units/hour
```

---

### Q: Wait time is 0 but flow efficiency is not 100%?

**Issue:**
```typescript
entity.stats.waitTime = 0h
entity.getFlowEfficiency() = 80%  // Why not 100%?
```

**Explanation:**
Other non-value-add time exists:
```typescript
cycleTime = processingTime + waitTime + transportTime + other

// Example:
cycleTime = 100h
processingTime = 80h
waitTime = 0h
transportTime = 20h  // ← This reduces efficiency!
flowEfficiency = 80/100 = 80%
```

**Check transport time:**
```typescript
console.log(`Transport: ${entity.stats.transportTime}h`);
```

---

### Q: Where are reports written?

**Issue:**
Can't find generated reports from examples.

**Solution:**
⭐ **NEW in v3.0:** All reports are written to `tests/reports/`:

```bash
# Run example
npm run example:kanban

# Find reports
ls tests/reports/
# kanban-report.csv
# kanban-report.json
# kanban-report.md
# kanban-report.html
```

Reports are no longer written to the project root directory.

---

## Getting Help

### Still stuck?

1. Check [Architecture Documentation](../architecture/ARCHITECTURE.md)
2. Review [API Reference](../api/API.md)
3. Try [Tutorials](../tutorials/TUTORIALS.md)
4. Examine [Examples](../../examples/)
5. Report issues on GitHub

### Debug Checklist

- [ ] Added all required resources?
- [ ] Connected all flows?
- [ ] Added exit node?
- [ ] Set reasonable intervals?
- [ ] Used warmup period?
- [ ] Checked entity attributes?
- [ ] Validated queue capacities?
- [ ] Reviewed error messages carefully?

---

**Version:** 3.0.0  
**Last Updated:** 2026-02-19
