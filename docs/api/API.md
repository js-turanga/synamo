# SYNAMO API Reference

Complete API documentation for the SYNAMO Discrete Event Simulation library.

**Version:** 3.0.0

---

## Table of Contents

- [Simulation Class](#simulation-class)
- [Entity Types](#entity-types)
- [Entity Stats & Flow Efficiency](#entity-stats--flow-efficiency) ⭐ NEW
- [Resource Configuration](#resource-configuration)
- [Node Configuration](#node-configuration)
- [Flow Configuration](#flow-configuration)
- [Queue Strategies](#queue-strategies)
- [Time Distributions](#time-distributions)
- [Events](#events)
- [Metrics](#metrics)
- [AnalyticsQuery](#analyticsquery) ⭐ UPDATED

---

## Simulation Class

Main facade for creating and running discrete event simulations.

### Constructor

```typescript
new Simulation(config: SimulationConfig)
```

Creates a new simulation instance.

**Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `config.id` | string | Yes | Unique simulation identifier |
| `config.name` | string | Yes | Human-readable simulation name |
| `config.description` | string | No | Optional description |
| `config.interval` | string \| number | Yes | Time interval ('1h', 3600) |
| `config.steps` | string \| number | Yes | Simulation duration ('7d', 168) |
| `config.warmup` | string \| number | Yes | Warmup period ('24h', 24) |
| `config.start` | SimulationStart | Yes | Start day and time |
| `config.seed` | number | No | Random seed for reproducibility |
| `config.speed` | number | No | Playback speed (0.1x - 100x) |

**Time String Formats:**
- Minutes: `'15m'`, `'30m'`
- Hours: `'1h'`, `'8h'`, `'24h'`
- Days: `'1d'`, `'7d'`, `'30d'`
- Weeks: `'1w'`, `'4w'`

**Example:**

```typescript
const sim = new Simulation({
  id: 'product-dev',
  name: 'Product Development Simulation',
  description: 'Simulates software development workflow',
  interval: '1h',           // NEW: Time string support
  steps: '30d',             // NEW: Simulate 30 days
  warmup: '3d',             // NEW: 3 day warmup
  start: { 
    day: 'Monday', 
    time: '09:00' 
  },
  seed: 12345,              // Reproducible results
  speed: 1.0                // Normal speed
});
```

---

### addEntity(config)

Add an entity type to the simulation.

```typescript
addEntity(config: EntityTypeConfig): void
```

**Parameters:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `config.type` | string | Yes | - | Entity type identifier |
| `config.count` | number | Yes | - | Number of entities to create |
| `config.arrivalDistribution` | TimeDistribution | Yes | - | Arrival pattern |
| `config.priority` | number | No | 50 | Priority (0-100) |
| `config.complexity` | number | No | 100 | Work complexity units |
| `config.attributes` | object | No | {} | Custom attributes |

**Example:**

```typescript
sim.addEntity({
  type: 'Feature',
  count: 50,
  arrivalDistribution: { 
    type: 'exponential', 
    lambda: 0.1 
  },
  priority: 70,
  complexity: 100,
  attributes: {
    category: 'enhancement',
    team: 'backend'
  }
});
```

---

### addEntities(configs)

Add multiple entity types at once.

```typescript
addEntities(configs: EntityTypeConfig[]): void
```

**Example:**

```typescript
sim.addEntities([
  { type: 'Feature', count: 40, arrivalDistribution: {...}, priority: 70 },
  { type: 'Bug', count: 30, arrivalDistribution: {...}, priority: 85 },
  { type: 'TechDebt', count: 20, arrivalDistribution: {...}, priority: 40 }
]);
```

---

### addResource(config)

Add a resource to the simulation.

```typescript
addResource(config: ResourceConfig): void
```

**Parameters:**

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `config.id` | string | Yes | - | Unique resource identifier |
| `config.name` | string | Yes | - | Resource name |
| `config.type` | string | Yes | - | Resource type (e.g., 'human') |
| `config.count` | number | Yes | - | Number of resource units |
| `config.availability` | AvailabilityConfig[] | No | 24/7 | Work schedule (NEW: Optional!) |
| `config.unavailable` | TimeBlock[] | No | [] | Unavailable periods |
| `config.blocked` | TimeBlock[] | No | [] | Blocked periods |

**NEW in v2.1:** `availability` is now optional. If not specified, resource is available 24/7.

**Example (24/7 Resource):**

```typescript
// NEW: No availability = 24/7 available
sim.addResource({
  id: 'dev-team',
  name: 'Development Team',
  type: 'human',
  count: 6
  // availability not specified = always available ✅
});
```

**Example (Scheduled Resource):**

```typescript
sim.addResource({
  id: 'support',
  name: 'Customer Support',
  type: 'human',
  count: 3,
  availability: [
    {
      day: 'Monday',
      startTime: '09:00',
      endTime: '17:00'
    },
    {
      day: 'Tuesday',
      startTime: '09:00',
      endTime: '17:00'
    }
    // ... other days
  ]
});
```

---

### addNode(config)

Add a node (processing stage) to the simulation.

```typescript
addNode(config: NodeConfig): void
```

**Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `config.id` | string | Yes | Unique node identifier |
| `config.name` | string | Yes | Node name |
| `config.type` | NodeType | Yes | 'entry', 'atomic', 'composite', 'exit' |
| `config.processor` | ProcessorConfig | No | Processor configuration (for atomic) |
| `config.inputQueue` | QueueConfig | No | Input queue configuration |
| `config.outputQueue` | QueueConfig | No | Output queue configuration |
| `config.suspendedQueue` | QueueConfig | No | Suspended queue configuration |
| `config.childNodeIds` | string[] | No | Child nodes (for composite) |

**Node Types:**
- `entry` - Source of entities (no processor)
- `atomic` - Single processing unit
- `composite` - Contains sub-workflow
- `exit` - Sink for entities (no processor)

**Example (Entry Node):**

```typescript
sim.addNode({
  id: 'backlog',
  name: 'Product Backlog',
  type: 'entry',
  inputQueue: {
    strategy: 'HPF',    // Highest Priority First
    capacity: 200       // Unlimited-like capacity
  }
});
```

**Example (Atomic Node with Processor):**

```typescript
sim.addNode({
  id: 'development',
  name: 'Development',
  type: 'atomic',
  processor: {
    resourceIds: ['dev-team'],
    wipLimit: 5,        // Max 5 concurrent items
    batchProcessing: {
      minBatchSize: 3,
      maxWaitTime: 7200  // 2 hours
    }
  },
  inputQueue: {
    strategy: 'SPT',     // Shortest Processing Time
    capacity: 30
  }
});
```

**Example (Exit Node):**

```typescript
sim.addNode({
  id: 'done',
  name: 'Done',
  type: 'exit'
});
```

---

### addFlow(config)

Add a flow connection between nodes.

```typescript
addFlow(config: FlowConfig): void
```

**Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `config.id` | string | Yes | Unique flow identifier |
| `config.from` | string | Yes | Source node ID |
| `config.to` | string | Yes | Destination node ID |
| `config.condition` | FlowCondition | No | Routing condition |
| `config.isDefault` | boolean | No | Default flow (catches unmatched) |
| `config.transportTime` | number | No | Transport duration (seconds) |

**Condition Operators:**
- `'='` - Equals
- `'!='` - Not equals
- `'>'` - Greater than
- `'>='` - Greater than or equal
- `'<'` - Less than
- `'<='` - Less than or equal

**Example (Unconditional Flow):**

```typescript
sim.addFlow({
  id: 'backlog-to-dev',
  from: 'backlog',
  to: 'development'
});
```

**Example (Conditional Flow):**

```typescript
sim.addFlow({
  id: 'review-to-rework',
  from: 'review',
  to: 'development',
  condition: {
    attribute: 'quality',
    operator: '=',
    value: 'failed'
  }
});

sim.addFlow({
  id: 'review-to-done',
  from: 'review',
  to: 'done',
  isDefault: true  // Catches all others
});
```

**Example (Priority-Based Routing):**

```typescript
// High priority → urgent track
sim.addFlow({
  id: 'triage-to-urgent',
  from: 'triage',
  to: 'urgent-track',
  condition: {
    attribute: 'priority',
    operator: '>',
    value: 80
  }
});

// Normal priority → standard track
sim.addFlow({
  id: 'triage-to-standard',
  from: 'triage',
  to: 'standard-track',
  isDefault: true
});
```

---

### run()

Execute the simulation.

```typescript
run(): void
```

Runs the complete simulation from start to finish.

**Example:**

```typescript
sim.run();
console.log('Simulation complete!');
```

---

### step()

Execute one simulation interval.

```typescript
step(): void
```

**Example:**

```typescript
// Manual step-by-step execution
for (let i = 0; i < 100; i++) {
  sim.step();
  console.log(`Interval ${i} complete`);
}
```

---

### reset()

Reset the simulation to initial state.

```typescript
reset(): void
```

**Example:**

```typescript
sim.run();
const firstRun = sim.getMetrics();

sim.reset();
sim.run();
const secondRun = sim.getMetrics();
```

---

### getMetrics()

Get current simulation metrics.

```typescript
getMetrics(): SimulationMetrics
```

**Returns:**

```typescript
interface SimulationMetrics {
  entitiesCreated: number;        // Total entities created
  entitiesCompleted: number;      // Entities that reached exit
  entitiesInProcess: number;      // Currently being processed
  avgLeadTime: number;            // Average total time (seconds)
  avgCycleTime: number;           // Average processing time
  avgProcessingTime: number;      // Average active work time
  avgWaitTime: number;            // Average queue time
  flowEfficiency: number;         // Processing / Lead time (0-1)
  throughput: number;             // Entities per interval
}
```

**Example:**

```typescript
const metrics = sim.getMetrics();
console.log(`Throughput: ${metrics.throughput.toFixed(2)} items/hour`);
console.log(`Avg Lead Time: ${(metrics.avgLeadTime / 3600).toFixed(1)} hours`);
console.log(`Flow Efficiency: ${(metrics.flowEfficiency * 100).toFixed(1)}%`);
```

---

### getSnapshot()

Get current state snapshot.

```typescript
getSnapshot(): Snapshot
```

**Example:**

```typescript
const snapshot = sim.getSnapshot();
console.log(`Current interval: ${snapshot.interval}`);
console.log(`Entities in system: ${snapshot.entities.length}`);
```

---

### seek(interval)

Jump to a specific interval.

```typescript
seek(interval: number): Snapshot | null
```

**Example:**

```typescript
sim.run();

// Jump back to interval 50
const state = sim.seek(50);
if (state) {
  console.log(`State at interval 50:`, state.metrics);
}
```

---

### rewind(steps?)

Rewind by specified number of intervals.

```typescript
rewind(steps?: number): Snapshot | null
```

**Example:**

```typescript
// Rewind 10 intervals
const state = sim.rewind(10);

// Rewind 1 interval (default)
const previous = sim.rewind();
```

---

### fastForward(steps?)

Fast-forward by specified number of intervals.

```typescript
fastForward(steps?: number): Snapshot | null
```

**Example:**

```typescript
// Fast-forward 20 intervals
const state = sim.fastForward(20);

// Fast-forward 1 interval (default)
const next = sim.fastForward();
```

---

### on(event, listener)

Register event listener.

```typescript
on(event: SimulationEvent, listener: EventListener): void
```

**Events:**
- `'interval:start'` - Interval begins
- `'interval:complete'` - Interval ends
- `'entity:created'` - Entity created
- `'entity:queued'` - Entity enters queue
- `'entity:processing'` - Entity starts processing
- `'entity:completed'` - Entity completes processing
- `'entity:routed'` - Entity moves to next node
- `'entity:exited'` - Entity reaches exit
- `'simulation:start'` - Simulation begins
- `'simulation:complete'` - Simulation ends

**Example:**

```typescript
sim.on('entity:created', (entity) => {
  console.log(`Created: ${entity.type} (priority: ${entity.priority})`);
});

sim.on('interval:complete', (snapshot) => {
  console.log(`Interval ${snapshot.interval}: ${snapshot.metrics.throughput} items`);
});

sim.on('simulation:complete', () => {
  console.log('Simulation finished!');
});
```

---

## Entity Types

### EntityTypeConfig

```typescript
interface EntityTypeConfig {
  type: string;                      // Entity type identifier
  count: number;                     // Number to create
  arrivalDistribution: TimeDistribution;  // Arrival pattern
  priority?: number;                 // Priority (0-100), default: 50
  complexity?: number;               // Work units, default: 100
  attributes?: Record<string, any>;  // Custom attributes
}
```

---

## Resource Configuration

### ResourceConfig

```typescript
interface ResourceConfig {
  id: string;                        // Unique identifier
  name: string;                      // Resource name
  type: string;                      // Resource type
  count: number;                     // Number of units
  availability?: AvailabilityConfig[];  // Optional schedule (24/7 default)
  unavailable?: TimeBlock[];         // Breaks, vacation
  blocked?: TimeBlock[];             // Meetings, maintenance
}
```

### AvailabilityConfig

```typescript
interface AvailabilityConfig {
  day: string;          // Day of week
  startTime: string;    // Start time (24h format: '09:00')
  endTime: string;      // End time (24h format: '17:00')
}
```

### TimeBlock

```typescript
interface TimeBlock {
  startTime: string;     // Start time
  endTime: string;       // End time
  description?: string;  // Optional description
}
```

---

## Node Configuration

### NodeConfig

```typescript
interface NodeConfig {
  id: string;                    // Unique identifier
  name: string;                  // Node name
  type: NodeType;                // Node type
  processor?: ProcessorConfig;   // Processor (for atomic)
  inputQueue?: QueueConfig;      // Input queue
  outputQueue?: QueueConfig;     // Output queue
  suspendedQueue?: QueueConfig;  // Suspended queue
  childNodeIds?: string[];       // Child nodes (for composite)
}
```

### NodeType

```typescript
type NodeType = 'entry' | 'atomic' | 'composite' | 'exit';
```

### ProcessorConfig

```typescript
interface ProcessorConfig {
  resourceIds: string[];         // Required resources
  wipLimit?: number;             // WIP limit (-1 = no limit)
  batchProcessing?: {
    minBatchSize: number;        // Minimum batch size
    maxWaitTime: number;         // Max wait time (seconds)
  };
}
```

---

## Flow Configuration

### FlowConfig

```typescript
interface FlowConfig {
  id: string;                    // Unique identifier
  from: string;                  // Source node ID
  to: string;                    // Destination node ID
  condition?: FlowCondition;     // Optional routing condition
  isDefault?: boolean;           // Default flow (catches unmatched)
  transportTime?: number;        // Transport duration (seconds)
}
```

### FlowCondition

```typescript
interface FlowCondition {
  attribute: string;             // Entity attribute to check
  operator: '=' | '!=' | '>' | '>=' | '<' | '<=';
  value: any;                    // Value to compare against
}
```

---

## Queue Strategies

### QueueConfig

```typescript
interface QueueConfig {
  strategy?: QueueStrategyType;  // Queue ordering strategy
  capacity?: number;             // Max capacity (-1 = unlimited)
}
```

### QueueStrategyType

```typescript
type QueueStrategyType = 
  | 'FIFO'    // First In, First Out
  | 'LIFO'    // Last In, First Out
  | 'HPF'     // Highest Priority First
  | 'SPT'     // Shortest Processing Time
  | 'EDD'     // Earliest Due Date
  | 'CR';     // Critical Ratio
```

**Strategy Descriptions:**

- **FIFO:** First come, first served
- **LIFO:** Last come, first served (stack)
- **HPF:** Highest priority entities first
- **SPT:** Shortest complexity entities first
- **EDD:** Earliest due date first (requires `dueDate` attribute)
- **CR:** Critical ratio = (due date - now) / remaining work

---

## Time Distributions

### TimeDistribution

Used for entity arrival patterns.

### Constant

```typescript
{
  type: 'constant',
  value: number         // Fixed interval (seconds)
}
```

**Example:**
```typescript
{ type: 'constant', value: 3600 }  // Every hour exactly
```

### Uniform

```typescript
{
  type: 'uniform',
  min: number,          // Minimum value
  max: number           // Maximum value
}
```

**Example:**
```typescript
{ type: 'uniform', min: 1800, max: 7200 }  // Between 30min - 2h
```

### Exponential

```typescript
{
  type: 'exponential',
  lambda: number        // Rate parameter
}
```

**Example:**
```typescript
{ type: 'exponential', lambda: 0.1 }  // Mean = 1/0.1 = 10 intervals
```

### Normal

```typescript
{
  type: 'normal',
  mean: number,         // Mean value
  stdDev: number        // Standard deviation
}
```

**Example:**
```typescript
{ type: 'normal', mean: 3600, stdDev: 600 }  // 1h ± 10min
```

### Triangular

```typescript
{
  type: 'triangular',
  min: number,          // Minimum value
  mode: number,         // Most likely value
  max: number           // Maximum value
}
```

**Example:**
```typescript
{ type: 'triangular', min: 1800, mode: 3600, max: 7200 }
```

---

## Events

### Event Types

```typescript
type SimulationEvent =
  | 'interval:start'
  | 'interval:complete'
  | 'entity:created'
  | 'entity:queued'
  | 'entity:processing'
  | 'entity:completed'
  | 'entity:routed'
  | 'entity:exited'
  | 'simulation:start'
  | 'simulation:complete';
```

### Event Listeners

```typescript
type EventListener = (data: any) => void;
```

**Event Data:**

- `interval:start` → `{ interval: number }`
- `interval:complete` → `Snapshot`
- `entity:*` → `Entity`
- `simulation:start` → `void`
- `simulation:complete` → `SimulationMetrics`

---

## Entity Stats & Flow Efficiency

### EntityStats Interface

Every entity automatically tracks comprehensive statistics:

```typescript
interface EntityStats {
  // Timestamps
  createdAt: number;              // When entity was created
  firstEnteredAt?: number;        // When first entered processing
  completedAt?: number;           // When entity completed
  queueEntryTime?: number;        // Internal: for wait time tracking
  
  // Time Metrics
  leadTime: number;               // Total time: creation → completion
  cycleTime: number;              // Total time in system (= leadTime)
  processingTime: number;         // Time spent in active processing
  waitTime: number;               // Time spent in queues
  transportTime: number;          // Time spent in transport
  reworkTime: number;             // Time spent on rework
  
  // Suspend/Resume tracking
  suspendCount?: number;          // Number of times suspended
  suspendTime?: number;           // Total time suspended
  resumeCount?: number;           // Number of times resumed
  resumeTime?: number;            // Total time in resume overhead
  
  // Path tracking
  path: string[];                 // List of nodes visited
  remainingComplexity?: number;   // Complexity left to process
}
```

**Time Accounting Formula:**
```
cycleTime = processingTime + waitTime + transportTime + other
```

This formula is enforced by the system for accurate time tracking.

---

### Flow Efficiency

**Flow Efficiency** measures what percentage of cycle time was spent in value-add processing vs waiting.

**Formula:**
```
flowEfficiency = (processingTime / cycleTime) × 100%
```

**Interpretation:**
- **80-100%**: Excellent - Little waiting, high efficiency
- **40-80%**: Good - Typical for most systems
- **20-40%**: Poor - Significant queuing and waste
- **<20%**: Critical - Severe bottlenecks

---

### Entity Methods

```typescript
class Entity {
  // Get flow efficiency
  getFlowEfficiency(): number | undefined
  
  // Property getter (same as getFlowEfficiency)
  get flowEfficiency(): number | undefined
  
  // Check if entity is completed
  isCompleted(): boolean
  
  // Get entity snapshot
  snapshot(): EntitySnapshot
}
```

**Example Usage:**

```typescript
// Get completed entities
const completed = sim.getCompletedEntities();

// Analyze flow efficiency
completed.forEach(entity => {
  const eff = entity.getFlowEfficiency();
  
  console.log(`Entity ${entity.id}:`);
  console.log(`  Cycle Time: ${entity.stats.cycleTime}h`);
  console.log(`  Processing: ${entity.stats.processingTime}h`);
  console.log(`  Wait Time: ${entity.stats.waitTime}h`);
  console.log(`  Flow Efficiency: ${eff?.toFixed(1)}%`);
});

// Calculate average flow efficiency
const avgEfficiency = completed
  .map(e => e.getFlowEfficiency())
  .filter(e => e !== undefined)
  .reduce((sum, e) => sum + e, 0) / completed.length;

console.log(`Average Flow Efficiency: ${avgEfficiency.toFixed(1)}%`);
```

---

### EntitySnapshot Interface

```typescript
interface EntitySnapshot {
  id: string;
  type: string;
  priority: number;
  complexity: number;
  attributes: Record<string, unknown>;
  stats: EntityStats;
  flowEfficiency?: number;        // ⭐ NEW: Calculated field
}
```

The `flowEfficiency` field is automatically included in snapshots for completed entities.

---

## Metrics

### SimulationMetrics

```typescript
interface SimulationMetrics {
  entitiesCreated: number;
  entitiesCompleted: number;
  entitiesInProcess: number;
  avgLeadTime: number;          // Seconds
  avgCycleTime: number;         // Seconds
  avgProcessingTime: number;    // Seconds
  avgWaitTime: number;          // Seconds
  flowEfficiency: number;       // 0-1
  throughput: number;           // Entities per interval
}
```

---

## Type Exports

All types are exported from the main package:

```typescript
import {
  Simulation,
  type SimulationConfig,
  type EntityTypeConfig,
  type ResourceConfig,
  type NodeConfig,
  type FlowConfig,
  type QueueConfig,
  type TimeDistribution,
  type SimulationMetrics,
  type Snapshot
} from 'synamo';
```

---

## Complete Example

```typescript
import { Simulation } from 'synamo';

// Create simulation
const sim = new Simulation({
  id: 'example',
  name: 'Complete Example',
  interval: '1h',    // NEW: Time string
  steps: '7d',       // NEW: Time string
  warmup: '1d',      // NEW: Time string
  start: { day: 'Monday', time: '09:00' },
  seed: 42
});

// Add resources
sim.addResource({
  id: 'team',
  name: 'Development Team',
  count: 5
  // NEW: No availability = 24/7 ✅
});

// Define workflow
sim.addNode({ id: 'backlog', type: 'entry' });
sim.addNode({
  id: 'dev',
  type: 'atomic',
  processor: { resourceIds: ['team'], wipLimit: 3 },
  inputQueue: { strategy: 'HPF', capacity: 20 }
});
sim.addNode({ id: 'done', type: 'exit' });

// Connect flows
sim.addFlow({ id: 'f1', from: 'backlog', to: 'dev' });
sim.addFlow({ id: 'f2', from: 'dev', to: 'done' });

// Add work items
sim.addEntity({
  type: 'Task',
  count: 50,
  arrivalDistribution: { type: 'exponential', lambda: 0.2 },
  priority: 70,
  complexity: 100
});

// Listen to events
sim.on('interval:complete', (snapshot) => {
  console.log(`Interval ${snapshot.interval}: ${snapshot.metrics.throughput} items`);
});

// Run
sim.run();

// Analyze
const metrics = sim.getMetrics();
console.log('Results:', metrics);
```

---

## AnalyticsQuery

⭐ **NEW in v3.0:** Declarative query interface for analyzing simulation results.

### Basic Usage

```typescript
import { AnalyticsQuery } from 'synamo';

// Create query
const query = new AnalyticsQuery()
  .filter(e => e.type === 'Feature')
  .aggregate({
    cycleTime: 'avg',
    processingTime: 'avg',
    waitTime: 'avg',
    flowEfficiency: 'avg',  // ⭐ NEW
    count: 'count'
  })
  .groupBy('priority');

// Execute query
const results = await query.execute(sim);

// Access results
console.log(`Average Flow Efficiency: ${results.overall.flowEfficiency}%`);

// Group results
results.groups.forEach(group => {
  console.log(`Priority ${group.priority}: ${group.flowEfficiency}%`);
});
```

---

### Available Metrics

**From EntityStats:**
- `cycleTime` - Total time in system
- `leadTime` - Same as cycleTime  
- `processingTime` - Time in active processing
- `waitTime` - Time in queues
- `transportTime` - Time in transport
- `reworkTime` - Time spent on rework
- `createdAt` - Creation timestamp
- `completedAt` - Completion timestamp
- `firstEnteredAt` - First processing timestamp

**Calculated Metrics:**
- `flowEfficiency` - ⭐ NEW: Processing time / Cycle time × 100%

**From Entity:**
- `type` - Entity type
- `priority` - Entity priority
- `complexity` - Entity complexity

---

### Aggregation Functions

- `'avg'` - Average value
- `'sum'` - Sum of values
- `'min'` - Minimum value
- `'max'` - Maximum value
- `'std'` - Standard deviation
- `'count'` - Count of entities
- `['avg', 'min', 'max']` - Multiple functions

**Example:**

```typescript
const results = await new AnalyticsQuery()
  .aggregate({
    cycleTime: ['avg', 'min', 'max', 'std'],
    flowEfficiency: 'avg',
    count: 'count'
  })
  .execute(sim);

// Access different aggregations
console.log(`Avg Cycle Time: ${results.overall['cycleTime.avg']}`);
console.log(`Min Cycle Time: ${results.overall['cycleTime.min']}`);
console.log(`Max Cycle Time: ${results.overall['cycleTime.max']}`);
console.log(`Std Dev: ${results.overall['cycleTime.std']}`);
```

---

### Filtering

```typescript
// Filter by entity type
.filter(e => e.type === 'Feature')

// Filter by priority
.filter(e => e.priority > 50)

// Filter by completion
.filter(e => e.stats.completedAt !== undefined)

// Combine filters
.filter(e => e.type === 'Bug' && e.priority > 80)
```

---

### Grouping

```typescript
// Group by type
.groupBy('type')

// Group by priority
.groupBy('priority')

// Group by custom attribute
.groupBy('attributes.team')
```

---

### Time Range

```typescript
// Entities completed in first 100 hours
.timeRange(0, 100)

// Entities completed after warmup
.timeRange(warmupPeriod, totalTime)
```

---

### Percentiles

```typescript
// Calculate percentiles for cycle time
.percentiles([50, 75, 90, 95, 99])

// Access percentile results
const p95 = results.percentiles.cycleTime['95'];
console.log(`P95 Cycle Time: ${p95}h`);
```

---

### Complete Example

```typescript
const analysis = await new AnalyticsQuery()
  // Filter high-priority features
  .filter(e => e.type === 'Feature' && e.priority >= 80)
  
  // Group by team
  .groupBy('attributes.team')
  
  // Calculate metrics
  .aggregate({
    cycleTime: ['avg', 'min', 'max'],
    processingTime: 'avg',
    waitTime: 'avg',
    flowEfficiency: 'avg',  // ⭐ NEW
    complexity: 'sum',
    count: 'count'
  })
  
  // Get percentiles
  .percentiles([50, 90, 95])
  
  // Execute
  .execute(sim);

// Overall results
console.log('Overall Results:');
console.log(`  Total Features: ${analysis.overall.count}`);
console.log(`  Avg Cycle Time: ${analysis.overall['cycleTime.avg']}h`);
console.log(`  Avg Flow Efficiency: ${analysis.overall.flowEfficiency}%`);

// By team
console.log('\nBy Team:');
analysis.groups.forEach(team => {
  console.log(`  ${team['attributes.team']}:`);
  console.log(`    Count: ${team.count}`);
  console.log(`    Avg Cycle Time: ${team['cycleTime.avg']}h`);
  console.log(`    Flow Efficiency: ${team.flowEfficiency}%`);
});

// Percentiles
console.log('\nCycle Time Percentiles:');
console.log(`  P50: ${analysis.percentiles.cycleTime['50']}h`);
console.log(`  P90: ${analysis.percentiles.cycleTime['90']}h`);
console.log(`  P95: ${analysis.percentiles.cycleTime['95']}h`);
```

---

**Version:** 3.0.0  
**Last Updated:** 2026-02-19
