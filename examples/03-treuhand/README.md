# Treuhand Simulation - TreuhandPartner AG

Simulation eines klassischen Treuhandbüros mit Kundenbetreuern als Mandatsleitern und spezialisierten Backoffice-Mitarbeitern.

---

## 📋 Szenario-Beschreibung

**Unternehmen:** TreuhandPartner AG  
**Team-Größe:** 12 Mitarbeiter  
**Arbeitsweise:** Klassisch mit Mandatsleitern und Backoffice-Spezialisten  
**Kommunikation:** Email-basiert (mit Delays)

---

## 👥 Team-Struktur (12 Personen)

### Geschäftsführung (1 Person)
**Rolle:** Komplexe Fälle, Strategie  
**Aktivitäten:**
- Strategische Beratung
- Komplexe Mandate
- Geschäftsführung

### Kundenberater / Mandatsleiter (3 Personen)
**Rolle:** Touchpoint für Kunden, Triage, Quality Assurance  
**Aktivitäten:**
- Anfragen entgegennehmen
- Requirements klären
- An Spezialisten weiterleiten (per Email)
- Finale QA
- Kundenrückmeldung

### Buchhaltung (2 Personen)
**Rolle:** Experten für Finanzbuchhaltung  
**Aktivitäten:**
- Finanzbuchhaltung
- Kontierung
- Debitorenbuchhaltung

### Rechnungswesen (2 Personen)
**Rolle:** Jahresabschlüsse, Analysen  
**Aktivitäten:**
- Jahresabschlüsse
- Finanzanalysen
- Reporting

### Steuern (2 Personen)
**Rolle:** Steuererklärungen, Optimierung  
**Aktivitäten:**
- Steuererklärungen
- Steueroptimierung
- Behördenkommunikation

### Personal / HR (2 Personen)
**Rolle:** Lohnbuchhaltung, Sozialversicherungen  
**Aktivitäten:**
- Lohnbuchhaltung
- Sozialversicherungen
- Personaldossiers

---

## 🔄 Prozess-Flow

```
Kunde → Kundenberater (Triage) → Email → Spezialist → Email → 
Kundenberater (QA) → Kunde
```

### 1. Triage (Kundenberater)
- Anfrage entgegennehmen
- Requirements klären
- Auftragsart bestimmen
- **Action:** Email an zuständigen Spezialisten
- **Email Delay:** 2-8 Stunden

### 2. Spezialist-Arbeit
**Buchhaltung:**
- Bearbeitung: Finanzbuchhaltung
- **Rework:** 10% (Belege fehlen)

**Rechnungswesen:**
- Bearbeitung: Jahresabschluss, Analysen
- **Rework:** 15% (Unklarheiten)

**Steuern:**
- Bearbeitung: Steuererklärungen
- **Rework:** 20% (Nachfragen vom Amt)

**Personal:**
- Bearbeitung: Lohnbuchhaltung
- **Rework:** 5% (selten)

### 3. Email zurück an Kundenberater
- **Email Delay:** 1-4 Stunden

### 4. Quality Assurance (Kundenberater)
- Vollständigkeit prüfen: 30 Min - 2 Std
- Bei Mängeln: **Zurück an Spezialisten (10%)**
- **Rework Zeit:** 50% der Original-Zeit

### 5. Kundenrückmeldung
- Antwort verfassen
- An Kunden senden

---

## 📊 Work Item Charakterisierung

### Buchhaltung (35% der Aufträge)
- **Anteil:** 35%
- **Komplexität:** 40
- **Resource:** Buchhaltung (2)
- **Rework Rate:** 10%
- **Grund:** Fehlende Belege
- **Priority:** Normal (50)

### Rechnungswesen (25% der Aufträge)
- **Anteil:** 25%
- **Komplexität:** 80
- **Resource:** Rechnungswesen (2)
- **Rework Rate:** 15%
- **Grund:** Unklarheiten, zusätzliche Informationen
- **Priority:** Normal (50)

### Steuern (25% der Aufträge)
- **Anteil:** 25%
- **Komplexität:** 100
- **Resource:** Steuern (2)
- **Rework Rate:** 20%
- **Grund:** Nachfragen vom Steueramt
- **Priority:** Variabel (30-90)

### Personal (15% der Aufträge)
- **Anteil:** 15%
- **Komplexität:** 30
- **Resource:** Personal (2)
- **Rework Rate:** 5%
- **Grund:** Selten
- **Priority:** Normal (50)

---

## ⏱️ Email Handover Delays

### Kundenberater → Spezialist
- **Delay:** 2-8 Stunden (uniform distribution)
- **Grund:** Email liegt im Postfach
- **Impact:** Wartezeit

### Spezialist → Kundenberater
- **Delay:** 1-4 Stunden (uniform distribution)
- **Grund:** Email liegt im Postfach
- **Impact:** Wartezeit

---

## 🎯 Prioritäten

### Dringend (Priority 90)
- **Frist:** 3 Tage
- **Anteil:** ~15% der Aufträge
- **Beispiele:** 
  - Steuerfristen
  - Dringende Lohnabrechnungen
  - Sofort benötigte Abschlüsse

### Normal (Priority 50)
- **Frist:** 14 Tage
- **Anteil:** ~60% der Aufträge
- **Beispiele:**
  - Reguläre Buchhaltung
  - Standard-Steuererklärungen
  - Monatliche Lohnabrechnungen

### Routine (Priority 30)
- **Frist:** 30 Tage
- **Anteil:** ~25% der Aufträge
- **Beispiele:**
  - Jahresabschlüsse
  - Optimierungsprojekte
  - Analysen

---

## 🔄 Quality Gates & Rework

### Quality Gate 1: Nach Spezialist-Arbeit
**Kundenberater prüft:**
- Vollständigkeit
- Plausibilität
- Kundenerwartungen

**Bei Mängeln (10%):**
- Zurück an Spezialisten
- Rework dauert 50% der Original-Zeit

### Quality Gate 2: Spezialist Rework
**Spezialist selbst bemerkt (Work Item specific):**
- Buchhaltung: 10% (fehlende Belege)
- Rechnungswesen: 15% (Unklarheiten)
- Steuern: 20% (Behörden-Rückfragen)
- Personal: 5% (selten)

---

## 🎯 Zweck der Simulation

### Fragestellungen

1. **Email Delay Impact**
   - Wie stark beeinflussen Email-Delays die Lead Time?
   - Wo entstehen die längsten Wartezeiten?
   - Optimierungspotential?

2. **Resource Allocation**
   - Sind 3 Kundenberater ausreichend?
   - Sind Spezialisten über/unterausgelastet?
   - Bottleneck-Identifikation?

3. **Priority Handling**
   - Werden dringende Aufträge rechtzeitig bearbeitet?
   - Lead Time nach Priority-Level?
   - Service Level Achievement?

4. **Rework Impact**
   - Wie stark beeinflusst Rework die Gesamtdurchlaufzeit?
   - Welcher Spezialist hat höchste Rework-Rate?
   - Optimierungspotential?

5. **Traditional vs Modern**
   - Was wäre der Effekt einer direkten Zuweisung?
   - Impact von Email-Delays?
   - Verbesserungspotential durch Digitalisierung?

---

## 📈 Erwartete Metriken

### Baseline (Aktuelle Konfiguration)

| Metrik | Erwarteter Wert | Zielwert |
|--------|-----------------|----------|
| **Avg Lead Time** | 5-10 Tage | <7 Tage |
| **Dringend Lead Time** | 2-4 Tage | <3 Tage |
| **Routine Lead Time** | 10-20 Tage | <15 Tage |
| **Email Delay Impact** | +30% Lead Time | -50% durch Digitalisierung |
| **Rework Impact** | +20% Lead Time | <15% |

### Lead Time by Type

| Auftragsart | Expected | Target |
|-------------|----------|--------|
| **Buchhaltung** | 3-5 Tage | <4 Tage |
| **Rechnungswesen** | 7-10 Tage | <8 Tage |
| **Steuern** | 8-12 Tage | <10 Tage |
| **Personal** | 2-4 Tage | <3 Tage |

---

## 🔍 Bottleneck-Analyse

### Erwartete Bottlenecks

1. **Kundenberater (Triage)**
   - 3 Personen für alle Anfragen
   - Kann bei hohem Volumen zum Bottleneck werden

2. **Steuern**
   - Höchste Komplexität (100)
   - Höchste Rework-Rate (20%)
   - Nur 2 Spezialisten

3. **Email Delays**
   - Systematische Wartezeiten
   - 2-8h + 1-4h = 3-12h Email-Overhead pro Auftrag

---

## 🎯 Optimierungsszenarien

### Szenario 1: Digitale Triage
**Change:** Email Delay: 2-8h → 0h (direktes System)  
**Expected Impact:**
- -30% Lead Time
- Bessere Resource Utilization
- Höhere Kundenzufriedenheit

### Szenario 2: Mehr Kundenberater
**Change:** Kundenberater: 3 → 4  
**Expected Impact:**
- +15% Throughput
- -10% Lead Time
- +33% Personalkosten (Triage)

### Szenario 3: Spezialisierte Queues
**Change:** Dedicated Queues pro Spezialist-Typ  
**Expected Impact:**
- +5% Throughput
- Bessere Auslastung
- Weniger Rework

### Szenario 4: Rework Reduction
**Change:** Steuern Rework: 20% → 10%  
**Expected Impact:**
- -8% Lead Time
- +10% Capacity
- Bessere Quality

---

## 🔧 Ausführung

```bash
cd examples/03-treuhand
npm install
ts-node treuhand.ts
```

### Erwartete Ausgabe

```
=== TreuhandPartner AG Simulation ===

Konfiguration:
  Interval: 1h
  Duration: 60 days
  Email Delays: 2-8h (Triage→Specialist), 1-4h (Specialist→QA)

Running simulation... [████████████████████] 100%

=== RESULTS ===

Overall Metrics:
  Aufträge Completed: 245
  Avg Lead Time: 7.2 days
  Flow Efficiency: 35%

Lead Time by Priority:
  Dringend (90): 2.8 days ✓
  Normal (50): 6.9 days ✓
  Routine (30): 14.3 days ⚠️

Lead Time by Type:
  Buchhaltung: 3.8 days
  Rechnungswesen: 8.5 days
  Steuern: 10.2 days ⚠️
  Personal: 2.9 days

Email Delay Impact:
  Avg Email Delay: 4.2 hours
  Impact on Lead Time: +28%
  Potential Savings: 2.0 days

Rework Analysis:
  Buchhaltung: 10% (9 items)
  Rechnungswesen: 15% (9 items)
  Steuern: 20% (12 items) ⚠️
  Personal: 5% (2 items)
  Total Rework: 13.1%

Resource Utilization:
  Kundenberater: 72%
  Buchhaltung: 68%
  Rechnungswesen: 75%
  Steuern: 82% ⚠️
  Personal: 58%

Recommendations:
  ✓ Dringende Aufträge within SLA
  ⚠️  Steuern is bottleneck - consider +1 person
  ⚠️  High email delays - consider digital workflow
  ✓ Rework rates acceptable except Steuern
```

---

## 💡 Insights & Empfehlungen

### Typische Erkenntnisse

1. **Email Delays sind signifikant**
   - Empfehlung: Digitales Workflow-System

2. **Steuern ist Bottleneck**
   - Höchste Komplexität + Rework Rate
   - Empfehlung: +1 Steuer-Spezialist

3. **Kundenberater sind gut ausgelastet**
   - 3 Personen scheinen angemessen
   - Bei Wachstum: +1 Person

4. **Rework bei Steuern problematisch**
   - 20% ist hoch
   - Empfehlung: Bessere Prozesse, Checklisten

5. **Personal läuft sehr effizient**
   - Niedrige Komplexität
   - Wenig Rework
   - Best Practice beibehalten

---

## 📊 Traditional vs Modern Approach

### Traditional (Current)
- **Pros:**
  - Persönlicher Kontakt
  - Hohe Flexibilität
  - Kundenberater kennen Kunden

- **Cons:**
  - Email Delays
  - Doppelarbeit (Triage + QA)
  - Intransparenz

### Modern (Potential)
- **Pros:**
  - Direkter Workflow
  - Keine Email Delays
  - Bessere Transparenz
  - Höhere Effizienz

- **Cons:**
  - Weniger persönlich
  - Höhere Anfangsinvestition
  - Change Management

---

## 📚 Weiterführende Analysen

1. **Service Level Achievement** - % within SLA
2. **Customer Satisfaction** - Correlation mit Lead Time
3. **Resource Capacity Planning** - Forecast für Wachstum
4. **Email Delay Distribution** - Actual vs Expected
5. **Rework Root Cause Analysis** - Prevention

---

## 🎓 Lernziele

Nach dieser Simulation verstehen Sie:

- ✅ Email-basierte Workflows modellieren
- ✅ Handover Delays einbauen (transportTime)
- ✅ Priority-based Processing
- ✅ Multi-Specialist Routing
- ✅ Rework Loops mit unterschiedlichen Rates
- ✅ Quality Gates implementieren
- ✅ Traditional vs Modern Workflows vergleichen
- ✅ Service Level Agreements tracken

---

**Version:** 2.1.0  
**Last Updated:** 2025-02-17
