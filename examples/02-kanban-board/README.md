# Kanban Board Simulation - AgileWorks GmbH

Simulation eines digitalen Produktentwicklungs-Teams mit striktem KANBAN-Ansatz und WIP-Limits.

---

## 📋 Szenario-Beschreibung

**Unternehmen:** AgileWorks GmbH  
**Team-Größe:** 11 Personen  
**Arbeitsweise:** Strict KANBAN with WIP Limits  
**Produkt:** Digital Products & Services

---

## 👥 Team-Struktur (11 Personen)

### Product Owner (1 Person)
**Rolle:** Backlog Management  
**Aktivitäten:**
- Priorisierung
- Stakeholder Communication
- Acceptance Criteria Definition

### UX/UI Designer (2 Personen)
**Rolle:** Design  
**Aktivitäten:**
- UI/UX Design
- Prototyping
- Design System Maintenance

### Full-Stack Entwickler (5 Personen)
**Rolle:** Implementation  
**Aktivitäten:**
- Frontend Development
- Backend Development
- Unit Testing

### Senior Developer (2 Personen)
**Rolle:** Code Review  
**Aktivitäten:**
- Code Review
- Architecture Guidance
- Technical Leadership

### Shared QA & Testing
**Rolle:** Das gesamte Team  
**Aktivitäten:**
- Automated Testing
- Manual Testing
- Bug Verification

---

## 🔄 Kanban Board Spalten

```
Backlog → Define → Design → Ready → Implement → Review → Done
```

### Backlog (Kein WIP Limit)
- **Queue:** Unbegrenzt
- **Aktivität:** Priorisierung durch Product Owner
- **Inhalt:** Alle offenen Items
- **Pull:** Define zieht wenn Kapazität

### Define (WIP: 3)
- **WIP Limit:** 3 Items gleichzeitig
- **Aktivität:**
  - Requirements klären
  - Acceptance Criteria definieren
  - User Story mit Details
- **Resources:** Product Owner
- **Pull:** Design zieht wenn bereit

### Design (WIP: 4)
- **WIP Limit:** 4 Items gleichzeitig
- **Aktivität:**
  - UI/UX Design erstellen
  - Technisches Design
- **Resources:** Designer (2)
- **Pull:** Developers ziehen wenn bereit

### Ready (Kein WIP Limit)
- **Queue:** Unbegrenzt
- **Aktivität:** Warten auf Developer Pull
- **Inhalt:** Ready-to-Implement Items
- **Status:** Alle Voraussetzungen erfüllt

### Implement (WIP: 5)
- **WIP Limit:** 5 Items gleichzeitig
- **Aktivität:**
  - Coding
  - Unit Tests
- **Resources:** Developer (5)
- **Pull:** Review zieht wenn bereit

### Review (WIP: 3)
- **WIP Limit:** 3 Items gleichzeitig
- **Aktivität:**
  - Code Review
  - QA Testing
- **Resources:** Senior Developer (2)
- **Rework:** 15% failure rate
- **Pull:** Deployment wenn passed

### Done
- **Queue:** Unbegrenzt
- **Status:** Deployed to Production
- **Exit:** Simulation Ende

---

## 📊 Work Item Sizes

### Small (30% der Items)
- **Komplexität:** 2
- **Beispiele:** 
  - Bug fixes
  - Text changes
  - Config updates
- **Erwartete Durchlaufzeit:** 0.5-1 Tag

### Medium (50% der Items)
- **Komplexität:** 5
- **Beispiele:**
  - Standard Features
  - API Endpoints
  - UI Components
- **Erwartete Durchlaufzeit:** 2-3 Tage

### Large (15% der Items)
- **Komplexität:** 13
- **Beispiele:**
  - Complex Features
  - Database Migrations
  - Major Refactorings
- **Erwartete Durchlaufzeit:** 5-8 Tage

### XLarge (5% der Items)
- **Komplexität:** 21
- **Beispiele:**
  - New Modules
  - System Integration
  - Architecture Changes
- **Erwartete Durchlaufzeit:** 10-15 Tage

---

## 🎯 KANBAN-Prinzipien

### 1. Visualize Workflow
- Transparente Board-Darstellung
- Sichtbare WIP-Limits
- Blockers erkennbar

### 2. Limit WIP
- **Define:** Max 3 concurrent items
- **Design:** Max 4 concurrent items
- **Implement:** Max 5 concurrent items
- **Review:** Max 3 concurrent items

### 3. Manage Flow
- Pull-basiert (nicht Push)
- Minimize Cycle Time
- Optimize Throughput

### 4. Make Policies Explicit
- Definition of Ready
- Definition of Done
- Review Criteria

### 5. Continuous Improvement
- Measure & Analyze
- Identify Bottlenecks
- Adjust WIP Limits

---

## 🔄 Rework-Loop

### Review Failures (15%)
- **Failure Rate:** 15% aller Items
- **Reasons:**
  - Code Quality Issues
  - Missing Tests
  - Requirements Mismatch
- **Action:** Zurück zu Implement
- **Rework Time:** ~50% der Original-Zeit

---

## 🎯 Zweck der Simulation

### Fragestellungen

1. **WIP Limit Optimization**
   - Sind aktuelle WIP-Limits optimal?
   - Wo entstehen Queues?
   - Welche Limits sollten angepasst werden?

2. **Cycle Time Analysis**
   - Durchschnittliche Cycle Time pro Size
   - Variabilität der Cycle Times
   - Predictability

3. **Flow Efficiency**
   - Anteil Processing vs. Waiting
   - Wo sind Verzögerungen?
   - Verbesserungspotential

4. **Throughput Prediction**
   - Wie viele Items pro Sprint?
   - Throughput nach Size
   - Seasonal Variations

5. **Rework Impact**
   - Einfluss der 15% Rework-Rate
   - Zusätzliche Cycle Time
   - Capacity Impact

---

## 📈 Erwartete Metriken

### Baseline (Aktuelle Konfiguration)

| Metrik | Erwarteter Wert | Zielwert |
|--------|-----------------|----------|
| **Throughput** | 15-20 items/Woche | >20 items/Woche |
| **Avg Cycle Time** | 3-5 Tage | <4 Tage |
| **Flow Efficiency** | 40-60% | >50% |
| **Review Pass Rate** | 85% | >90% |
| **WIP** | 12-15 items | Stabil |

### Cycle Time by Size

| Size | Expected | Target |
|------|----------|--------|
| **Small** | 0.5-1 Tag | <1 Tag |
| **Medium** | 2-3 Tage | <3 Tage |
| **Large** | 5-8 Tage | <7 Tage |
| **XLarge** | 10-15 Tage | <12 Tage |

---

## 📊 Cumulative Flow Diagram (CFD)

Die Simulation ermöglicht die Erstellung eines CFD:

```
Items
  ↑
  │                    ┌─ Done
  │               ┌────┘
  │          ┌────┘ Review
  │     ┌────┘ Implement
  │ ┌───┘ Design
  │┌┘ Define
  └─────────────────→ Time
```

**Insights aus CFD:**
- Stabile Abstände = konstanter Flow
- Zunehmende Abstände = Bottleneck
- Horizontale Linien = keine Bewegung

---

## 🔍 Bottleneck-Analyse

### Typische Bottlenecks

1. **Implement Stage**
   - Limitation: 5 concurrent items
   - Häufigster Bottleneck
   - Indikator: Queue in Ready

2. **Review Stage**
   - Limitation: 3 concurrent items + Rework
   - Kann zum Bottleneck werden
   - Indikator: Queue nach Implement

3. **Design Stage**
   - Limitation: 2 Designer
   - Bei vielen Large/XLarge Items
   - Indikator: Queue in Design

---

## 🎯 Optimierungsszenarien

### Szenario 1: WIP Limits erhöhen
**Change:** Implement WIP: 5 → 7  
**Expected Impact:**
- +20% Throughput
- -15% Flow Efficiency
- Höheres WIP

### Szenario 2: Rework reduzieren
**Change:** Review Failure: 15% → 10%  
**Expected Impact:**
- +8% Throughput
- +5% Flow Efficiency
- Bessere Predictability

### Szenario 3: Mehr Developers
**Change:** Developers: 5 → 6  
**Expected Impact:**
- +15% Throughput
- +20% Personalkosten
- Geringere Auslastung

### Szenario 4: Pair Programming
**Change:** Implement WIP: 5 → 3  
**Expected Impact:**
- -20% Throughput
- +30% Quality (weniger Rework)
- Höhere Flow Efficiency

---

## 🔧 Ausführung

```bash
cd examples/02-kanban-board
npm install
ts-node kanban-board.ts
```

### Erwartete Ausgabe

```
=== AgileWorks Kanban Board Simulation ===

Konfiguration:
  Interval: 1h
  Duration: 30 days
  WIP Limits: Define=3, Design=4, Implement=5, Review=3

Running simulation... [████████████████████] 100%

=== RESULTS ===

Overall Metrics:
  Items Completed: 82
  Throughput: 19.5 items/week
  Avg Cycle Time: 4.2 days
  Flow Efficiency: 48%

Cycle Time by Size:
  Small (2): 0.8 days
  Medium (5): 2.9 days
  Large (13): 6.5 days
  XLarge (21): 12.3 days

WIP Analysis:
  Avg WIP: 13.5 items
  Max WIP: 18 items
  Stable: Yes

Rework Impact:
  Items with Rework: 12 (15%)
  Additional Time: 1.2 days avg
  Capacity Loss: 8%

Bottleneck Analysis:
  Primary: Implement (avg queue: 6 items)
  Secondary: Review (avg queue: 2 items)
  
Recommendations:
  ✓ Consider increasing Implement WIP to 6
  ⚠️  Focus on reducing rework rate
  ✓ Flow efficiency within target range
```

---

## 💡 KANBAN Best Practices

### 1. Start with Current State
- Aktuelle WIP-Limits beibehalten
- Beobachten und Messen
- Dann optimieren

### 2. Focus on Flow
- Minimiere Wartezeiten
- Reduziere Batch-Größen
- Optimize für schnellen Flow

### 3. Classes of Service
- Expedite: Höchste Priorität
- Standard: Normal Flow
- Fixed Date: Deadline-getrieben
- Intangible: Tech Debt, Refactoring

### 4. Pull System
- Nie Push in volle Stages
- Warte auf Pull-Signal
- Respect WIP Limits

### 5. Metrics Matter
- Track Cycle Time
- Monitor Throughput
- Measure Flow Efficiency
- Analyze CFD

---

## 📚 Weiterführende Analysen

1. **Monte Carlo Simulation** - Forecast Completion
2. **Control Charts** - Process Stability
3. **Scatter Plots** - Cycle Time Distribution
4. **Aging Report** - Items in Progress
5. **Little's Law** Validation: WIP = Throughput × Cycle Time

---

## 🎓 Lernziele

Nach dieser Simulation verstehen Sie:

- ✅ KANBAN-Prinzipien in der Praxis
- ✅ WIP-Limits konfigurieren und optimieren
- ✅ Pull-System vs Push-System
- ✅ Rework-Loops modellieren
- ✅ Cycle Time analysieren
- ✅ Bottlenecks identifizieren
- ✅ CFD interpretieren
- ✅ Flow Efficiency berechnen

---

**Version:** 2.1.0  
**Last Updated:** 2025-02-17
