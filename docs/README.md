# SYNAMO Documentation

Complete documentation for the SYNAMO Discrete Event Simulation library.

---

## 📚 Documentation Structure

### [Architecture](architecture/ARCHITECTURE.md)
System design, components, design patterns, and key concepts.

### [API Reference](api/API.md)
Complete API documentation with examples for all classes and methods.

### [Tutorials](tutorials/TUTORIALS.md)
Step-by-step guides for common use cases and workflows.

### [Troubleshooting](troubleshooting/TROUBLESHOOTING.md)
Common issues, solutions, and frequently asked questions.

---

## 🚀 Quick Start

```typescript
import { Simulation } from 'synamo';

// Create simulation with time strings
const sim = new Simulation({
  id: 'my-sim',
  name: 'My First Simulation',
  interval: '1h',      // 1 hour intervals
  steps: '7d',         // Simulate 7 days
  warmup: '24h',       // 24 hour warmup
  start: { day: 'Monday', time: '09:00' }
});

// Add resources (24/7 by default)
sim.addResource({
  id: 'team',
  name: 'Development Team',
  type: 'human',
  count: 5
});

// Define workflow
sim.addNode({ id: 'backlog', type: 'entry' });
sim.addNode({ 
  id: 'development', 
  type: 'atomic',
  processor: { resourceIds: ['team'], wipLimit: 3 }
});
sim.addNode({ id: 'done', type: 'exit' });

sim.addFlow({ from: 'backlog', to: 'development' });
sim.addFlow({ from: 'development', to: 'done' });

// Run and analyze
sim.run();
console.log(sim.getMetrics());
```

---

## 📖 Main Concepts

### Discrete Event Simulation
Events occur at specific time intervals. State changes only when events occur. Efficient for sparse event spaces.

### Time-Sharing Processing
Multiple entities share available capacity fairly. Realistic parallel processing model used in modern DES systems.

### Resource Management
Resources have finite capacity, can have schedules, and track utilization over time.

### Process Flows
Define workflows as nodes (stages) connected by flows (transitions) with conditional routing.

---

## ✨ New in v3.0

### Flow Efficiency Tracking
Automatically track and calculate flow efficiency for all entities:
```typescript
// Automatically tracked for all entities
entity.getFlowEfficiency()  // Returns 0-100%
entity.flowEfficiency       // Property getter

// In analytics queries
const results = await AnalyticsQuery
  .from(sim)
  .aggregate({
    cycleTime: 'avg',
    processingTime: 'avg',
    waitTime: 'avg',
    flowEfficiency: 'avg'  // ✓ Works!
  })
  .execute();
```

**Flow Efficiency = (Processing Time / Cycle Time) × 100%**
- Shows percentage of time spent in value-add processing vs waiting
- Typical values: 40-80% (good), <40% (high waste), >80% (little queuing)

### Accurate Time Accounting
- **Wait time** now includes actual queue time (not just overhead)
- **Processing time** excludes completion interval for accuracy
- **Cycle time** equals lead time for consistency
- Formula enforced: `cycleTime = processingTime + waitTime + other`

### Reports Directory
All example reports now write to `tests/reports/` for clean organization:
```typescript
// Reports automatically go to tests/reports/
report.toFile('tests/reports/my-report.csv');
```

---

## 📝 Examples

Complete working examples are available in the `/examples` directory:

- **Product Team** - Software development team with multiple roles
- **Kanban Board** - Agile workflow with WIP limits
- **Treuhand** - Consulting firm with email-based handovers
- **Comprehensive** - Showcase of all v3.0 analytics features

Each example includes:
- Detailed README explaining the scenario
- TypeScript implementation with analysis
- Multi-format reports (CSV, JSON, Markdown, HTML)
- Reports output to `tests/reports/` directory

---

## 🔗 Additional Resources

- [Main README](../README.md) - Project overview
- [CHANGELOG](../CHANGELOG.md) - Version history
- [Requirements](../REQUIREMENTS_CHECKLIST.md) - Feature list
- [GitHub](https://github.com/your-org/synamo) - Source code

---

**Version:** 3.0.0  
**Last Updated:** 2026-02-19
