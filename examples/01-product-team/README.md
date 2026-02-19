# Product Team Simulation - SoftwareCo AG

Simulation eines mittelständischen Software-Unternehmens mit einem 12-köpfigen Product Team.

---

## 📋 Szenario-Beschreibung

**Unternehmen:** SoftwareCo AG  
**Team-Größe:** 12 Personen  
**Produkt:** Cloud-basierte SaaS-Plattform  
**Arbeitsweise:** Agile Produktentwicklung

---

## 👥 Team-Struktur (12 Personen)

### Product Owner (1 Person)
**Rolle:** Exploration, Produktsteuerung  
**Aktivitäten:**
- Requirements Gathering
- Stakeholder Management
- Priorisierung
- Product Roadmap

### Solution Architect (1 Person)
**Rolle:** Exploration, Architektur, Spezifikation  
**Aktivitäten:**
- Technisches Design
- Architektur-Entscheidungen
- Technische Spezifikationen
- Feasibility Analysis

### Entwickler (6 Personen)
**Rolle:** Development und Integration  
**Aktivitäten:**
- Coding
- Unit Testing
- Code Integration
- Code Review

### QA Engineers (2 Personen)
**Rolle:** Testing  
**Aktivitäten:**
- Test Planning
- Test Execution
- Bug Reporting
- Quality Assurance

### DevOps Engineers (2 Personen)
**Rolle:** Deployment und Operations  
**Aktivitäten:**
- CI/CD Pipeline
- Infrastructure Management
- Monitoring
- Incident Response

---

## 🔄 Prozess-Flow

```
Exploration → Development → Integration → Deployment → Operation
```

### 1. Exploration (PO + Architect)
- Requirements-Analyse
- Technische Machbarkeit
- Spezifikation erstellen
- **WIP Limit:** 3

### 2. Development (Developers)
- Implementation
- Unit Tests
- Code Review
- **WIP Limit:** 6

### 3. Integration (Developers)
- Code Merging
- Integration Testing
- Konflikt-Behebung
- **WIP Limit:** 4

### 4. Testing (QA Engineers)
- Test Execution
- Bug Verification
- Quality Gates
- **WIP Limit:** 4

### 5. Deployment (DevOps)
- Build Pipeline
- Staging/Production Deployment
- Smoke Tests
- **WIP Limit:** 3

### 6. Operation (DevOps)
- Monitoring
- Support
- Incident Response
- **WIP Limit:** 5

---

## 📊 Work Item Types

### Exploration (10% der Aufträge)
- **Zweck:** Neue Feature-Exploration
- **Priorität:** 60
- **Komplexität:** 50
- **Arrival Rate:** λ = 0.05 (exponential)

### Feature (40% der Aufträge)
- **Zweck:** Geplante Features
- **Priorität:** 70
- **Komplexität:** 100
- **Arrival Rate:** λ = 0.15 (exponential)

### Bugfix (25% der Aufträge)
- **Zweck:** Bug-Behebungen
- **Priorität:** 80
- **Komplexität:** 30
- **Arrival Rate:** λ = 0.10 (exponential)

### Tech Debt (15% der Aufträge)
- **Zweck:** Technische Verbesserungen
- **Priorität:** 40
- **Komplexität:** 80
- **Arrival Rate:** λ = 0.06 (exponential)

### Incident (5% der Aufträge)
- **Zweck:** Production Issues
- **Priorität:** 95 (HÖCHSTE!)
- **Komplexität:** 20
- **Arrival Rate:** λ = 0.02 (exponential)
- **Besonderheit:** Überspringt Testing (direkt zu Deployment)

### Support (5% der Aufträge)
- **Zweck:** Customer Support
- **Priorität:** 85
- **Komplexität:** 15
- **Arrival Rate:** λ = 0.02 (exponential)

---

## 🎯 Zweck der Simulation

### Fragestellungen

1. **Throughput-Analyse**
   - Wie viele Items werden pro Sprint completed?
   - Welche Work Item Types dominieren?
   - Gibt es saisonale Muster?

2. **Resource Utilization**
   - Sind Entwickler über/unterausgelastet?
   - Benötigen wir mehr QA Engineers?
   - Ist DevOps ein Bottleneck?

3. **Lead Time Distribution**
   - Durchschnittliche Zeit von Backlog bis Done
   - Lead Time nach Work Item Type
   - Impact von Incidents auf andere Work Items

4. **Bottleneck Identification**
   - Welche Stage hat die längsten Queues?
   - Wo warten Items am längsten?
   - Was limitiert den Durchsatz?

5. **WIP Management**
   - Optimale WIP Limits pro Stage?
   - Effekt von concurrent Work Items?
   - Flow Efficiency?

---

## 📈 Erwartete Analysen

### Throughput Metrics
```typescript
// Items pro Woche
const weeklyThroughput = metrics.throughput * 24 * 7;

// Nach Type
const byType = {
  Feature: ...,
  Bugfix: ...,
  TechDebt: ...,
  Incident: ...,
  Support: ...
};
```

### Resource Utilization
```typescript
// Utilization pro Resource
const utilization = {
  'product-owner': 0.75,
  'architect': 0.80,
  'developers': 0.85,
  'qa-engineers': 0.70,
  'devops': 0.65
};
```

### Lead Time Analysis
```typescript
// Durchschnittliche Lead Time in Tagen
const avgLeadTime = metrics.avgLeadTime / (3600 * 24);

// 95th Percentile
const p95LeadTime = calculatePercentile(leadTimes, 0.95);

// Nach Priority
const urgentLeadTime = ...;
const normalLeadTime = ...;
```

### Bottleneck Detection
```typescript
// Queue Sizes über Zeit
const queueSizes = {
  exploration: [3, 4, 3, 5, ...],
  development: [15, 18, 20, 22, ...],  // BOTTLENECK!
  integration: [8, 9, 7, 10, ...],
  testing: [5, 6, 4, 7, ...],
  deployment: [2, 3, 2, 4, ...]
};

// Longest Stage
const bottleneck = 'development';  // Höchste avg queue size
```

### Flow Efficiency
```typescript
// Flow Efficiency = Processing Time / Lead Time
const flowEfficiency = 
  metrics.avgProcessingTime / metrics.avgLeadTime;

// Expected: 30-50%
// Target: >40%
```

---

## 🔧 Ausführung

### Simulation starten

```bash
cd examples/01-product-team
npm install
ts-node product-team.ts
```

### Mit YAML Config

```bash
# Falls YAML Loader implementiert
ts-node product-team.ts --config config.yaml
```

### Erwartete Ausgabe

```
=== SoftwareCo Product Team Simulation ===

Konfiguration:
  Interval: 1h
  Duration: 30 days
  Warmup: 3 days
  Seed: 12345

Resources:
  ✓ Product Owner (1)
  ✓ Solution Architect (1)
  ✓ Developers (6)
  ✓ QA Engineers (2)
  ✓ DevOps Engineers (2)

Workflow:
  ✓ 8 Nodes
  ✓ 7 Flows
  ✓ 6 Work Item Types

Running simulation... [████████████████████] 100%

=== RESULTS ===

Overall Metrics:
  Entities Created: 100
  Entities Completed: 87
  Throughput: 0.12 items/hour (20 items/week)
  Avg Lead Time: 4.5 days
  Flow Efficiency: 38%

Resource Utilization:
  Product Owner: 68%
  Solution Architect: 72%
  Developers: 87%
  QA Engineers: 65%
  DevOps: 58%

Bottleneck Analysis:
  Stage: Development
  Avg Queue Size: 18 items
  Avg Wait Time: 2.3 days

Work Item Distribution:
  Exploration: 10 (11%)
  Feature: 40 (46%)
  Bugfix: 25 (29%)
  Tech Debt: 12 (14%)
  Incident: 0 (0%)
  Support: 0 (0%)
```

---

## 📊 Erwartete Metriken

### Baseline (Aktuelle Konfiguration)

| Metrik | Erwarteter Wert | Zielwert |
|--------|-----------------|----------|
| **Throughput** | 20-25 items/Woche | >25 items/Woche |
| **Avg Lead Time** | 3-7 Tage | <5 Tage |
| **Flow Efficiency** | 30-50% | >40% |
| **Developer Utilization** | 70-85% | 75-80% |
| **Deployment Frequency** | 2-3/Tag | >3/Tag |

### Optimierungsszenarien

**Szenario 1: +2 Developers**
- Erwartung: +30% Throughput
- Kosten: +33% Personalkosten

**Szenario 2: Automation (DevOps)**
- Erwartung: +50% Deployment Speed
- Kosten: Einmalig

**Szenario 3: Höhere WIP Limits**
- Erwartung: +15% Throughput, -10% Flow Efficiency
- Kosten: Keine

---

## 💡 Insights & Empfehlungen

### Typische Erkenntnisse

1. **Developer Capacity ist der Haupt-Constraint**
   - Empfehlung: Hiring oder Automation

2. **Integration erzeugt häufig Queues**
   - Empfehlung: Pair Programming, besseres Branching

3. **Incidents disrupten geplante Arbeit**
   - Empfehlung: Dedicated Support Rotation

4. **QA kann zum Bottleneck werden bei hohem WIP**
   - Empfehlung: Test Automation erhöhen

5. **DevOps handled Deployment effizient**
   - Empfehlung: Best Practice beibehalten

---

## 🔍 Analyse-Beispiele

### Queue Length Over Time

```typescript
// Visualisierung: Queue Sizes
const queueData = intervalMetrics.map(m => ({
  interval: m.interval,
  development: m.nodes.development.queueSize,
  testing: m.nodes.testing.queueSize
}));

// Peak Detection
const peakQueues = queueData.filter(d => 
  d.development > 20  // Alert threshold
);
```

### Lead Time by Priority

```typescript
// Vergleich: Urgent vs Normal
const urgentItems = completed.filter(e => e.priority > 80);
const normalItems = completed.filter(e => e.priority <= 80);

const urgentAvg = average(urgentItems.map(e => e.leadTime));
const normalAvg = average(normalItems.map(e => e.leadTime));

console.log(`Urgent: ${urgentAvg}h vs Normal: ${normalAvg}h`);
```

### Resource Contention

```typescript
// Zeitpunkte mit voller Auslastung
const contentionEvents = intervals.filter(i => 
  i.resources.developers.utilization === 1.0
);

console.log(`Resource at capacity: ${contentionEvents.length} intervals`);
```

---

## 📚 Weiterführende Analysen

1. **Cumulative Flow Diagram (CFD)**
2. **Cycle Time Scatterplot**
3. **Monte Carlo Simulation** für Forecasting
4. **Little's Law** Validierung
5. **Statistical Process Control (SPC)** Charts

---

## 🎓 Lernziele

Nach Durchführung dieser Simulation verstehen Sie:

- ✅ Multi-Resource Workflows modellieren
- ✅ WIP Limits konfigurieren und analysieren
- ✅ Bottlenecks identifizieren
- ✅ Flow Efficiency berechnen
- ✅ Resource Utilization optimieren
- ✅ Priority-based Processing
- ✅ Incident Handling vs Regular Work

---

**Version:** 2.1.0  
**Last Updated:** 2025-02-17
