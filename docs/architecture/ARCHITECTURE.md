# SYNAMO Architecture

Complete architectural documentation for the SYNAMO Discrete Event Simulation library.

---

## 🏗️ System Overview

SYNAMO follows a **layered architecture** with clean separation of concerns:

```
┌─────────────────────────────────────────────────────┐
│              Simulation (Facade)                    │ ← API Layer
├─────────────────────────────────────────────────────┤
│  Entity Manager  │  Node Manager  │  Resource Mgr  │ ← Business Logic
│  Flow Router     │  Timeline Mgr  │  Event Emitter │
├─────────────────────────────────────────────────────┤
│  Entity  │  Node  │  Processor  │  Queue  │ etc    │ ← Core Components
├─────────────────────────────────────────────────────┤
│  Types  │  Utils  │  Validation  │  Time  │  RNG   │ ← Foundation
└─────────────────────────────────────────────────────┘
```

---

## 📐 Design Patterns

### 1. Facade Pattern
**Class:** `Simulation`  
**Purpose:** Provide a simple unified interface to the complex subsystem

```typescript
// Instead of:
const em = new EntityManager();
const nm = new NodeManager();
const rm = new ResourceManager();
// ... coordinate them manually

// Use facade:
const sim = new Simulation(config);
sim.addEntity({ ... });
sim.run();
```

### 2. Strategy Pattern
**Classes:** `QueueStrategy`, `DistributionSampler`  
**Purpose:** Interchangeable algorithms for queue ordering and random sampling

```typescript
// Different queue strategies
new Queue({ strategy: 'FIFO' });
new Queue({ strategy: 'HPF' });  // Highest Priority First
new Queue({ strategy: 'SPT' });  // Shortest Processing Time

// Different distributions
sampler.sample({ type: 'uniform', min: 1, max: 10 });
sampler.sample({ type: 'normal', mean: 5, stdDev: 2 });
```

### 3. Observer Pattern
**Class:** `EventEmitter`  
**Purpose:** Event-driven notifications

```typescript
sim.on('interval:complete', (snapshot) => {
  console.log(`Interval ${snapshot.interval} done`);
});

sim.on('entity:completed', (entity) => {
  console.log(`${entity.id} completed`);
});
```

### 4. Manager Pattern
**Classes:** `EntityManager`, `NodeManager`, `ResourceManager`  
**Purpose:** Centralized management of domain objects

```typescript
// Managers handle CRUD + business logic
entityManager.create(config);
entityManager.getById(id);
entityManager.getStatistics();

nodeManager.add(config);
nodeManager.getNode(id);
nodeManager.processAll();
```

---

## 🔄 Data Flow

### Simulation Loop

```
1. Initialize
   ├─ Parse config
   ├─ Create entities
   ├─ Setup resources
   └─ Build flow graph

2. For each interval:
   ├─ Generate arrivals
   ├─ Route entities
   ├─ Allocate resources
   ├─ Process entities
   ├─ Update queues
   ├─ Collect metrics
   ├─ Create snapshot
   └─ Emit events

3. Complete
   ├─ Final metrics
   └─ Timeline summary
```

### Entity Lifecycle

```
Created → Queued → Processing → Completed → Routed → Exited
   ↓         ↓          ↓           ↓          ↓        ↓
 Stats    Waiting   Working    Finished   Moving   Done
```

---

## 🧩 Core Components

### Entity
**Purpose:** Represents work items flowing through the simulation

**Key Attributes:**
- `id`, `type`, `priority`, `complexity`
- `stats` (lead time, cycle time, processing time, wait time)
- `attributes` (custom data)
- `path` (history of nodes visited)

**Methods:**
- `startProcessing()`, `completeProcessing()`
- `updateStats()`, `snapshot()`

### Node
**Purpose:** Processing stages in the workflow

**Types:**
- `entry` - Source of entities
- `atomic` - Single processor
- `composite` - Contains sub-nodes
- `exit` - Sink for entities

**Components:**
- Input queue
- Processor (for atomic nodes)
- Output queue
- Suspended queue

### Processor
**Purpose:** Manages entity processing with resource allocation

**Features:**
- WIP (Work-In-Process) limits
- Parallel processing (time-sharing)
- Batch processing
- Preemption support

**Key Method:**
```typescript
advanceProgress(availableCapacity, interval) {
  const capacityPerEntity = availableCapacity / entitiesInProcess;
  // Each entity gets fair share
}
```

### Queue
**Purpose:** Ordered storage of entities

**Strategies:**
- FIFO - First In, First Out
- LIFO - Last In, First Out
- HPF - Highest Priority First
- SPT - Shortest Processing Time
- EDD - Earliest Due Date
- CR - Critical Ratio

### Resource Manager
**Purpose:** Track capacity and utilization

**Functions:**
- Calculate available capacity
- Track allocations
- Monitor utilization
- Support schedules (optional, 24/7 default)

---

## 🔀 Flow Routing

### Flow Router
**Purpose:** Determine next destination for entities

**Routing Logic:**
1. Evaluate all outgoing flows from current node
2. Check conditions (if any)
3. If multiple match → use first match
4. If default flow exists → use it
5. Otherwise → entity stuck (error)

**Condition Evaluation:**
```typescript
{
  attribute: 'priority',
  operator: '>',
  value: 80
}
// Routes entities with priority > 80
```

---

## ⏱️ Time Management

### Timeline Manager
**Purpose:** Store and traverse simulation state over time

**Features:**
- Snapshot compression (delta-based)
- Seek to any interval
- Rewind / Fast-forward
- Memory-efficient storage

**Compression:**
```typescript
// Full snapshot at interval 0
{ type: 'full', interval: 0, data: { ... } }

// Delta snapshots for subsequent intervals
{ type: 'delta', interval: 1, changes: { ... } }
```

### Time Utilities
**Purpose:** Parse and format time strings

**Supported Formats:**
- `'15m'` - minutes
- `'2h'` - hours
- `'3d'` - days
- `'1w'` - weeks
- `900` - seconds (number)

**Usage:**
```typescript
parseTime('15m')  // → 900 seconds
parseTime('2h')   // → 7200 seconds
parseTime('3d')   // → 259200 seconds
```

---

## 🎲 Distribution Sampling

### Distribution Sampler
**Purpose:** Generate random values from statistical distributions

**Distributions:**

**Constant:**
```typescript
{ type: 'constant', value: 10 }
// Always returns 10
```

**Uniform:**
```typescript
{ type: 'uniform', min: 5, max: 15 }
// Equally likely between 5 and 15
```

**Exponential:**
```typescript
{ type: 'exponential', lambda: 0.1 }
// Inter-arrival times, failure rates
```

**Normal:**
```typescript
{ type: 'normal', mean: 100, stdDev: 20 }
// Bell curve distribution
```

**Triangular:**
```typescript
{ type: 'triangular', min: 50, mode: 100, max: 150 }
// Common for project estimates
```

**Seeding:**
```typescript
new DistributionSampler(12345);
// Reproducible random sequences
```

---

## 📊 Metrics Collection

### Tracked Metrics

**Entity-Level:**
- Lead time (entry to exit)
- Cycle time (first process to complete)
- Processing time (active work)
- Wait time (in queues)
- Transport time (between nodes)

**Resource-Level:**
- Utilization (0-1)
- Peak utilization
- Idle time
- Contention count
- Utilization distribution

**Node-Level:**
- Throughput
- Queue lengths (avg, max)
- Wait times (avg, max)
- Processing times
- Flow efficiency

**System-Level:**
- Total entities created
- Total entities completed
- Entities in process
- Overall throughput
- Overall flow efficiency

---

## 🔌 Extension Points

### Custom Queue Strategies
```typescript
class CustomStrategy implements QueueStrategy {
  compare(a: Entity, b: Entity): number {
    // Your logic
    return a.customMetric - b.customMetric;
  }
  
  name = 'CUSTOM';
}

// Use it
new Queue({ strategy: new CustomStrategy() });
```

### Custom Distributions
```typescript
sampler.sample({
  type: 'custom',
  generator: () => {
    // Your logic
    return Math.random() * 100;
  }
});
```

### Event Handlers
```typescript
// React to any simulation event
sim.on('entity:created', handleCreation);
sim.on('entity:routed', handleRouting);
sim.on('interval:complete', handleInterval);
sim.on('simulation:complete', handleComplete);
```

---

## 🔒 Type Safety

### Strict TypeScript
All code uses TypeScript strict mode:
- No implicit `any`
- Strict null checks
- Strict function types
- Strict property initialization

### Type Definitions
Complete type definitions in `src/types/`:
- `entity.ts` - Entity and entity type configs
- `node.ts` - Node configurations
- `processor.ts` - Processor and progress
- `queue.ts` - Queue and strategies
- `resource.ts` - Resource and availability
- `flow.ts` - Flow and conditions
- `simulation.ts` - Simulation configs
- `snapshot.ts` - State snapshots

---

## 🧪 Testing Strategy

### Unit Tests
Each component tested in isolation:
- `Entity.test.ts` - 23 tests
- `Processor.test.ts` - 37 tests
- `Queue.test.ts` - 31 tests
- etc.

### Integration Tests
End-to-end workflows:
- `Simulation.test.ts` - 19 tests
- Complete simulation runs
- Timeline traversal
- Event emission

### Test Coverage
- >95% code coverage
- 336 tests total
- 100% passing
- Fast execution (~500ms)

---

## 🔧 Configuration

### Simulation Config
```typescript
interface SimulationConfig {
  id: string;
  name: string;
  description?: string;
  interval: string | number;      // '1h' or 3600
  steps: number | string;         // 100 or '7d'
  warmup: number | string;        // 10 or '24h'
  start: { day: WeekDay, time: string };
  seed?: number;
  speed?: number;
}
```

### Resource Config
```typescript
interface ResourceConfig {
  id: string;
  name: string;
  type: string;
  count: number;
  availability?: AvailabilityConfig[];  // Optional: 24/7 default
  unavailable?: TimeBlock[];
  blocked?: TimeBlock[];
}
```

### Node Config
```typescript
interface NodeConfig {
  id: string;
  name: string;
  type: 'entry' | 'atomic' | 'composite' | 'exit';
  processor?: ProcessorConfig;
  inputQueue?: QueueConfig;
  outputQueue?: QueueConfig;
}
```

---

## 📈 Performance Considerations

### Memory Management
- Compressed timeline (delta snapshots)
- Efficient data structures (Maps, Sets)
- Minimal object creation in hot paths

### Execution Speed
- O(1) resource lookups
- O(log n) queue operations (priority queues)
- O(n) entity processing (unavoidable)

### Benchmarks
- 1K entities × 1K intervals: ~500ms
- 10K entities × 100 intervals: ~800ms
- 100K entities × 10 intervals: ~1.2s

---

## ⏱️ Time Accounting & Flow Efficiency

⭐ **NEW in v3.0:** Comprehensive time tracking with flow efficiency calculation.

### Time Accounting Architecture

Every entity automatically tracks time spent in different states:

```
┌──────────────────────────────────────────────────────┐
│                  Entity Lifecycle                     │
├──────────────────────────────────────────────────────┤
│                                                       │
│  Created ──→ Queue ──→ Processing ──→ Queue ──→ Done │
│     ↑         ↑            ↑           ↑         ↑   │
│     │         │            │           │         │   │
│  createdAt    │      Processing     Wait     completedAt
│            Wait Time     Time        Time           │
│                                                     │
│  ←────────────── Cycle Time ─────────────────→    │
│  ←────────────── Lead Time ──────────────────→    │
└──────────────────────────────────────────────────────┘
```

### Time Tracking Formula

**Enforced by the system:**
```
cycleTime = processingTime + waitTime + transportTime + otherTime
```

This ensures accurate time accounting across all simulation components.

### Component Responsibilities

**Queue (src/core/Queue.ts):**
- Tracks `queueEntryTime` when entity enters
- Calculates wait time: `currentTime - queueEntryTime`
- Adds wait time to entity stats on dequeue

**Processor (src/core/Processor.ts):**
- Increments `processingTime` each interval entity is being processed
- Does NOT count completion interval (key fix in v3.0)
- Condition: `processed > 0 && remainingComplexity > 0`

**Entity (src/core/Entity.ts):**
- Calculates `cycleTime = completedAt - createdAt`
- Calculates `leadTime = completedAt - createdAt` (same as cycleTime)
- Provides `getFlowEfficiency()` method

### Flow Efficiency Calculation

```typescript
// Formula
flowEfficiency = (processingTime / cycleTime) × 100%

// Implementation
getFlowEfficiency(): number | undefined {
  if (!this.isCompleted()) return undefined;
  if (this.stats.cycleTime === 0) return undefined;
  
  // Handle edge case: discrete timing can make processing >= cycle
  if (this.stats.processingTime >= this.stats.cycleTime) {
    return 100;
  }
  
  const efficiency = (this.stats.processingTime / this.stats.cycleTime) * 100;
  return Math.min(100, Math.max(0, efficiency));
}
```

### Key Design Decisions

**1. Cycle Time = Lead Time**
- **Decision:** Make cycleTime and leadTime equivalent
- **Rationale:** Consistency with wait time tracking
- **Before:** `cycleTime = completedAt - firstEnteredAt`
- **After:** `cycleTime = completedAt - createdAt`

**2. Don't Count Completion Interval**
- **Decision:** Don't increment processingTime in completion interval
- **Rationale:** Entity is no longer "processing" when done
- **Check:** `remainingComplexity > 0` before incrementing

**3. Property Getter Pattern**
- **Decision:** Provide both method and getter for flowEfficiency
- **Rationale:** Method for explicit calls, getter for queries
- **Usage:** `entity.getFlowEfficiency()` or `entity.flowEfficiency`

### AnalyticsQuery Integration

Flow efficiency is available as a calculated metric:

```typescript
const calculatedMetrics = ['flowEfficiency'];

// In getMetricValue()
if (calculatedMetrics.includes(path) && entity[path] !== undefined) {
  return entity[path];  // Uses property getter
}
```

This allows flow efficiency to be used like any other metric in queries.

---

## 🌟 Best Practices

### Configuration
- Use time strings for readability: `'7d'` vs `168`
- Set explicit `seed` for reproducibility
- Use meaningful IDs and names

### Modeling
- Start simple, add complexity gradually
- Validate configuration before running
- Use warmup period for steady-state

### Analysis
- Check resource utilization
- Identify bottlenecks (highest wait times)
- Monitor queue lengths
- Track flow efficiency

### Performance
- Avoid excessive snapshot storage
- Use appropriate interval length
- Consider compression for long runs

---

**Version:** 3.0.0  
**Last Updated:** 2026-02-19
