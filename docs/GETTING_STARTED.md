# Getting Started with SYNAMO v3.0

Welcome to SYNAMO! This guide will help you get started with building discrete event simulations using the v3.0 analytics features.

---

## Installation

```bash
npm install synamo
```

---

## Quick Start

### 1. Basic Simulation Setup

```typescript
import { Simulation } from 'synamo';

// Create simulation
const sim = new Simulation({
  interval: 1,      // Time units per interval
  steps: 100,       // Number of steps to simulate
  seed: 42          // Random seed for reproducibility
});

// Define entity types
sim.defineEntityType('task', { priority: 50 });

// Add resources
sim.addResource({ 
  id: 'worker', 
  name: 'Worker', 
  type: 'human', 
  count: 3 
});

// Create workflow
sim.addNode('source', { 
  type: 'source', 
  entityType: 'task', 
  interarrivalTime: 5 
});

sim.addNode('process', { 
  type: 'processor', 
  capacity: 3, 
  processingTime: 10 
});

sim.addNode('sink', { 
  type: 'sink' 
});

// Connect nodes
sim.addFlow('source', 'process');
sim.addFlow('process', 'sink');

// Run simulation
await sim.run();

console.log('Simulation complete!');
```

---

## v3.0 Analytics Features

### Event Tracking

Track specific events with custom metrics:

```typescript
import { EventTracker } from 'synamo';

const tracker = new EventTracker(sim, {
  'entity.completed': {
    attributes: ['type', 'priority'],
    metrics: ['cycleTime', 'queueTime'],
    custom: (event) => ({
      efficiency: event.entity.processingTime / event.entity.cycleTime
    })
  }
});

await sim.run();

// Get results
const completed = tracker.getData('entity.completed');
const byType = tracker.groupBy('entity.completed', 'type', {
  cycleTime: 'avg',
  count: 'count'
});

console.log('Completed:', completed.length);
console.log('By type:', byType);
```

---

### Runtime Monitoring

Monitor simulation progress in real-time:

```typescript
import { SnapshotManager } from 'synamo';

const snapshots = new SnapshotManager(sim);

// Log progress every 10 time units
snapshots.onInterval(10, (snapshot) => {
  console.log(`Time ${snapshot.time}: ${snapshot.entities.length} completed`);
});

await sim.run();
```

---

### Analytics Queries

Run declarative analysis queries:

```typescript
import { AnalyticsQuery } from 'synamo';

const query = new AnalyticsQuery()
  .groupBy('type')
  .aggregate({
    cycleTime: ['avg', 'min', 'max'],
    count: 'count'
  })
  .percentiles([50, 75, 95]);

const results = await sim.query(query);

console.log('Overall:', results.overall);
console.log('Groups:', results.groups);
console.log('Percentiles:', results.percentiles);
```

---

### Multi-Format Reports

Generate reports in multiple formats:

```typescript
import { ReportBuilder } from 'synamo';
import * as fs from 'fs';

const report = new ReportBuilder()
  .title('Simulation Report')
  .section('Overview', s => s
    .metric('Total Items', results.metadata.entityCount)
    .metric('Avg Cycle Time', results.overall['cycleTime.avg'], { 
      unit: 'time units' 
    })
  )
  .section('By Type', s => s
    .table(results.groups, { 
      columns: ['type', 'cycleTime.avg', 'count'] 
    })
  );

// Export to different formats
console.log(report.toConsole());
fs.writeFileSync('report.csv', report.toCSV());
fs.writeFileSync('report.json', report.toJSON());
fs.writeFileSync('report.md', report.toMarkdown());
fs.writeFileSync('report.html', report.toHTML());
```

---

## Complete Example

Here's a complete example using all v3.0 features:

```typescript
import { 
  Simulation, 
  EventTracker, 
  SnapshotManager,
  AnalyticsQuery,
  ReportBuilder 
} from 'synamo';
import * as fs from 'fs';

async function runSimulation() {
  // 1. Setup
  const sim = new Simulation({ interval: 1, steps: 100 });
  
  sim.defineEntityType('task', { priority: 50 });
  sim.addResource({ id: 'team', name: 'Team', type: 'human', count: 5 });
  
  sim.addNode('source', { type: 'source', entityType: 'task', interarrivalTime: 3 });
  sim.addNode('process', { type: 'processor', capacity: 5, processingTime: 8 });
  sim.addNode('sink', { type: 'sink' });
  
  sim.addFlow('source', 'process');
  sim.addFlow('process', 'sink');

  // 2. Event Tracking
  const tracker = new EventTracker(sim, {
    'entity.completed': {
      attributes: ['type'],
      metrics: ['cycleTime', 'queueTime']
    }
  });

  // 3. Runtime Monitoring
  const snapshots = new SnapshotManager(sim);
  snapshots.onInterval(25, (snapshot) => {
    console.log(`Progress: ${snapshot.entities.length} completed`);
  });

  // 4. Run
  await sim.run();

  // 5. Analysis
  const query = new AnalyticsQuery()
    .aggregate({
      cycleTime: ['avg', 'min', 'max'],
      count: 'count'
    })
    .percentiles([50, 75, 95]);

  const results = await sim.query(query);

  // 6. Report
  const report = new ReportBuilder()
    .title('Simulation Report')
    .section('Results', s => s
      .metric('Total', results.metadata.entityCount)
      .metric('Avg Cycle Time', results.overall['cycleTime.avg'])
    );

  console.log(report.toConsole());
  fs.writeFileSync('report.html', report.toHTML());

  // 7. Cleanup
  tracker.destroy();
  snapshots.destroy();
}

runSimulation();
```

---

## Next Steps

- **Examples:** Check out the `examples/` folder for more detailed examples
- **API Docs:** See `API_DOCUMENTATION.md` for complete API reference
- **Advanced Features:** Explore multi-dimensional grouping, custom transforms, and more

---

## Common Patterns

### Pattern 1: Daily Progress Tracking

```typescript
const snapshots = new SnapshotManager(sim);

snapshots.onInterval(24, async (snapshot) => {
  const query = new AnalyticsQuery()
    .aggregate({ count: 'count' });
  
  const results = await query.executeOnSnapshot(snapshot);
  console.log(`Day ${snapshot.time/24}: ${results.overall.count} items`);
});
```

### Pattern 2: High Priority Analysis

```typescript
const query = new AnalyticsQuery()
  .filter(e => e.priority > 70)
  .aggregate({
    cycleTime: 'avg',
    count: 'count'
  });

const highPriority = await sim.query(query);
```

### Pattern 3: Comparative Analysis

```typescript
const baseQuery = new AnalyticsQuery()
  .groupBy('type')
  .aggregate({ cycleTime: 'avg', count: 'count' });

const week1 = await baseQuery.clone()
  .timeRange(0, 168)
  .execute(sim);

const week2 = await baseQuery.clone()
  .timeRange(168, 336)
  .execute(sim);

// Compare week1 vs week2
```

---

## Tips & Best Practices

1. **Use EventTracker** for event-specific metrics instead of manual listeners
2. **Use SnapshotManager** for runtime monitoring and progress tracking
3. **Use AnalyticsQuery** for reusable analysis instead of manual calculations
4. **Use ReportBuilder** to export results in multiple formats
5. **Always call `.destroy()`** on trackers and snapshot managers when done
6. **Use meaningful entity types** to make analysis easier
7. **Set random seeds** for reproducible simulations

---

## Troubleshooting

### No entities completing?
- Check that flows connect all nodes
- Verify processing times are set
- Ensure resources have capacity

### Tests failing?
```bash
npm test
```

### Need help?
- Check the examples in `examples/`
- Read the API documentation in `API_DOCUMENTATION.md`
- Review the test files in `tests/` for usage patterns

---

## Version Information

**Current Version:** 3.0.0

**Major Changes in v3.0:**
- NEW: EventTracker for flexible event-specific metrics
- NEW: SnapshotManager for runtime state snapshots
- NEW: AnalyticsQuery for declarative analytics
- NEW: ReportBuilder multi-format export (Console, CSV, JSON, Markdown, HTML)
- IMPROVED: Simulation API with query(), getCompletedEntities()
- REMOVED: Legacy collectors and builders

---

Happy Simulating! 🚀
