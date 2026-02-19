SYNAMO

🎯 INTRO
Synamo ist eine production-ready TypeScript Library für die Modulierung und Simulation von Prozessen, Value Streams, Flows, Workflows oder State-Machines als Discrete Event Simulation Library. Prozess Engineers, Entwickler können Simulation und Analyse von Outcome Performance, Flow Metriken, Resource Utilization, Queuing Theorien, Theory of Constraints oder Bottleneck Erkennung, What-if Szenarien ausführen.
Die Library kann sowohl über die Command Line eingesetzt oder von einem Frontend über moderne API genutzt werden. Die typensichere Architektur erlaubt die Verwendung der Typen im Frontend und damit implizite Konformität zwischen Frontend und Backend.


🎯 FEATURES

1.MODELING

1.1 SIMULATION
Die Simulation repräsentiert das Modell eines Prozesses, Value Streams, Flows, etc., der zu verarbeitenden Objekte definiert werden um eine Simulation ausführen zu können. Das Modell ist die Grundlage und Voraussetzung für eine Simulation, nicht die Simulation selbst.

Features
- eine Modell wird über eine eindeutige ID, einen Namen als Bezeichung sowie eine Beschreibung charakterisiert.
- ein Modell enthält sämtliche notwendigen Entitäten, Konfigurationen die für eine Simulation notwendig sind. Die Konfiguration vom Modell soll so einfach wie möglich gestalten werden, weshalb für viele Parameter default Werte gesetzt sind.
- das Modell kann als String oder aus einem Textfile im YAML oder JSON Format importiert werden.
- das Modell kann als String oder in Textfile im YAML, JSON Format exportiert werden.
- das Modell kann über einen fluent builder konfiguriert werden
- das Modell kann über die Public API übermitteln, importiert, validiert und geladen werden
- auf dem Modell der Simulation können verschiedeneste Analysen auch ohne effektive Simulation erstellt werden. Es werden Analysen zu Entity Verteilungen und Komplexitäten, Flow Pfaden und Beziehungen zwischen Nodes, Zirkulare Pfade, nicht benutzte Nodes, Analysen zu Ressourcen Kapazitäten, Verfügbarkeiten angeboten. Der Zugriff auf die Modell Analysen erfolgt über defizierte APIs
- eine Simulation wird neben dem Modell über den zeitlichen Kontext definiert:
  - Intervall (optional): Das Zeitintervall definiert die diskreten Intervalle zu denen die Simulation den Zustand, die Metriken, die Analysen bestimmt. Ein Intervall basiert auf einem Vielfachen einer Sekunde (kleinstmögliche Zeiteinheit). Ein Intervall (Zeitintervall) unterstützt String-basierte Zeitangaben ('5m', '2h', '1d'). Sämtliche Berechnungen von Kapazitäten, Fortschritten, Metriken (insbesondere Flow), etc. basieren auf diesem Intervall. Sämtliche Zeitangaben werden in Sexagesimalsystem (zB. 12:20 für 12 Minuten, 20 Sekunden) ausgegeben. Bei einem Zeitintervall von '10m' werden z.B. die processing time, wait time, etc. mit jedem Inkrement um dieses Intervall erhöht. Bei 5 Intervallen wären die resultierenden Zeitangaben 50:00. (Default: 15m).
  - Steps (optional): Steps definieren die Anzahl an Intervallen die für die Simulation durchlaufen werden sollen. Entsprechend werden neben einer summarischen Auswrtung über die ganze Simulation die Zustände, Metriken, Analysen für die Anzahl an Steps zur Verfügung gestellt. (Default: 10000). Steps können als Anzahl Intervalle oder auch als Time String (z.B. '5m') definiert werden.
  - Warmup (optional): eine Simulation startet zum Zeitpunkt Null in einem leeren Zustand. Der Prozess ist zu diesem Zeitpunkt noch nicht eingeschwungen und stabilisiert. Eine Warmup Phase ermöglicht es die Elemente des Prozesses zu "füllen" und für einen stabilisierten Zustand zu sorgen. Der Parameter Warmup wird in Anzahl Steps definiert. Die Anzahl Steps multipliziert mit dem Intervall ergibt die Zeit in der die Simulation hochläuft. Die Warmup Phase beginnt VOR dem Start Zeitpunkt. Die Steps und Intervalle der Warmup Phase werden entsprechend vor den Start Zeitpunkt vorangestellt. Die Analysen, Metriken, etc werden erst ab dem Start Zeitpunkt bestimmt. (Default: 1000)
  - Start (optional): Entspricht dem Startpunkt der Simulation. Wird als Wochentag und Zeitangabe im 24h Format definiert. (Default:  Monday, 09:00)
- das Modell unterstützt ein deterministisches Seeding um Reproduzierbarkeit bei gleichen Parametern für die Simuulation sicherstellen zu können.

Die Simulation muss entsprechend sowohl die Intervalle, als auch die konkrete Zeiteinheit in allen relevanten Objekten unterstützen.



1.2 SIMULATION MODEL VALIDATION
Jedes importierte Modell wird auf Konsistenz oder Fehler validiert. Bei Fehlern oder Inkonsistenz werden ausführliche Fehlermeldungen generiert. Nur validierte Modelle werden für eine Simulation akzeptiert.

Features:
- es werden Entity Konfigurationen validiert (count > 0, etc)
- es werden Node Konfigurationen validiert (capacity > 0, composit node only with at least one atomic node)
- es werden Processor Konfigurationen validiert (capacity > 0, resource allocation > 0)
- es werden Queue Konfigurationen validiert
- es werden Resource Konfigurationen validiert (allocation > 0)
- es werden Flows validiert (Entry Node, Exit Node)
- es wird für den Flow eine Cycle-Detection durchführt (Infinite Loops)
- es werden Referenzen von Processor auf Resources validiert (existieren alle, vorhandene und plausible ID)
- es werden Deadlock-Möglichkeiten erkennen
- es werden Warnings für Performance-Probleme generieren
- es werden hilfreiche Error Meldungen bereit gestellt.



1.2 TIME DISTRIBUTIONS
Für die Modellierung von Entity Ankunftszeiten im ersten Node der Simulation wie auch für die realistische Modellierung von erfolgreichen oder fehlerhaften Verarbeitungen im Processor werden Zeitverteilungen (Time Distribions) eingesetzt.

Features:
- Zeitverteilungen unterstütze String-basierte Zeitangaben ('5m', '2h', '1d')
- Zeitverteilungen unterstützen deterministisches Seeding um Reproduzierbarkeit von Verteilungen sicherstellen zu können
- Zeitverteilungen unterstützen Uniforme Verteilung als konstante Werte (number, Vielfaches von Sekunden)
- Zeitverteilungen unterstützen eine Exponential-Verteilung
- Zeitverteilungen unterstützen eine Normal-Verteilung
- Zeitverteilungen unterstützen eine Triangular-Verteilung (min, mean, max)
- Zeitverteilungen werden plausibilisiert und validiert (nur positive Werte, in Relation zu Zeitintervall, etc)


1.3 ENTITY
Entities repräsentieren Objekte die durch die Simulation fliessen (Kunden, Aufträge, Produkte, etc.). Sie stellen vereinfacht Work Items dar die von verschiedenen Stages in einem Prozess bearbeitet oder verarbeitet werden. Abhängig von Attribut Werten einer Entity kann der Fluss durch die Simulation gesteuert, Prioritäten gesetzt, die Komplexität zu unterschiedlich hohem Aufwand in den Stages führen. 

Features:
- Es können verschiedene Entity Typen definiert werden
- Es kann die Anzahl zu generierender Entities pro Entity Typ definiert werden
- Es kann definiert werden, in welcher Ankunftsrate/Intervall, in welchem Intervall ein Entity Typ in den Prozess eintritt. Alternativ können verschiedene Verteilungsfunktionen konfiguriert werden, welche die Varianz der Ankunftsrate beeinflussen.
- Eine Entity verfügt über eine Priorität (1-100). Eine höhere Zahl bedeutet eine höhere Priorität. Als Default Priorität wird 50 gesetzt.
- Eine Entity verfügt über einen Komplexität (1-1000). Die Komplexität repräsentiert den erforderlichen Aufwand der für die Verarbeitung der Entity erforderlich ist. Als Default Komplexität wird 100 gesetzt.
- Eine Entity kann über konfigurierbare, benutzerdefinierte Attribute und Werte verfügen.


1.4 ENTRY NODE
Im Modell der Simulation werden Entities in den Prozess einspeist. Die Ankunft der Entities im Entry Node wird über die Entity Typen und ihre Konfigurationen zur Ankunftszeit, und Varianz (Time Distribution) bestimmt. Mit dem Erscheinen von Entities im Entry Node,beginnt die lead time. In den Analysen und Statistiken werden erst Entities analysiert und berechnet, die nach der warmup Phase und mit Beginn der Startzeit der Simulation im Entry Node eintreten.
Der Entry Node verfügt über eine FIFO Queue mit unendlicher Kapazität (siehe Queue). Dies ist notwendig da der erste Node im Flow nach dem Entry Node möglicherweise über keine oder eine volle Input Queue verfügt. Wenn die Input Queue des ersten Nodes belegt ist, oder die Queue eine Kapazität von Null hat und der Processer im WIP Limit läuft, müssen die Entities in der Queue des Entry Nodes warten.


1.5 EXIT NODE
Das Exit markiert einen Node 
Der Exit-Node (auch: Collector) repräsentiert das Ende eines Prozesses. Entities, die das Exit erreichen, gelten im Flow als "abgeschlossen“ (completed), entsprechend entfernt der Exit Node Entities aus der Simulation, finalisiert Analysen und Kennzahlen für das spezifische Entity. Es dürfen nur Entities in den Analysen und Statistiken berücksichtigt werden, die nach der warmup Phase und mit Beginn der Startzeit im Entry Node erschienen sind. 
Über den Exit-Node können Metriken wie completed-count, lead-time, cycle-time, processing-time, wait-time und alle anderen Metriken gesammelt, konsolidiert und ausgewertet werden.


1.6 NODE
Ein Node repräsentiert einen einzelnen Abschnitt im Prozess, Value Stream, Workflow oder Flow. Als Blackbox betrachtet verfügt ein Node über einen Eingang (Input) und einen Ausgang (Output). Die Verbindung zwischen Nodes erfolgt über die Ein- und Ausgänge.
Eine Node wird intern über folgende Elemente charakterisiert:
- Input Queue (siehe Queue): sie repräsentiert den Eingang in den Node
- Output Queue (siehe Queue): sie repräsentiert den Ausgang aus einem Node
- Suspended Queue (siehe Queue): sie repräsentiert eine Warteschlange für unterbrochene Bearbeitungen
- Processor (siehe Processor): als Server der mittels verfügbarer Ressourcen die Entities verarbeitet.

Features:
- eine Node verfügt über eine eindeutige ID und eine Bezeichnung
- Entities treten über den Eingang in die Node ein und werden in der Input Queue abgelegt
- Der Processor zieht Entities aus der Input Queue in Bearbeitung, sofern Kapazität verfügbar ist. Die Kapazität eines Processor kann über ein WIP-Limit (Work-in-Process Limit) modelliert werden, das die maximale Anzahl gleichzeitig bearbeiteter Entities begrenzt.
- Entities werden nach vollständiger Bearbeitung als completed betrachtet und in die Output Queue überführt, von wo aus sie die Node verlassen bzw. an eine nachgelagerte Node weitergegeben werden.
- Über einen prempt Event (mit eindeutigen Attributen zur Identifizierung einer Entity) kann ein Trigger gesetzt werden, der einen Prioritäts-/Preemption-Mechanismus auslöst, um Unterbrechungen und Wiederaufnahmen laufender Bearbeitungen zu modellieren. Die Bearbeitung an Entities im Processor werden unterbrochen, die Entities in die Suspended Queue überführt und Kapazität im Processor für die prioritäre Entity geschaffen. Nach vollstängiger Bearbeitung der prioritäeren Entity werden Entiies aus der Suspended Queue in den Processor überführt. Diese Eigenschaften erlauben die Simulation von Context Switches.


Ein Node kann als Atomic oder Composite Node instanziert werden. Ein Atomic Node ist eine bearbeitende Einheit. Ein Composite Node enthält eine oder mehrere Atomic Nodes. Der Eingang des Composite Node wird direkt auf die Input Queue des ersten Atomic Nodes gelenkt. Die Output Queue des letzten Atomic Node wird auf den Ausgang der Composite Node gelenkt. Damit wird die Composite Node lediglich zu einer Facade und Blackbox in der Simulation gegenüber Nachbar Nodes und ist nicht selbst für Bearbeitungen oder Warteschlangen zuständig.


1.7 QUEUE
Queues repräsentieren Warteschlangen in der Simulation und haben mehrere Ausprägungen:
- Input Queue: Warteschlange für alle eingehenden, noch nicht gestarteten Entities.
- Output Queue: Puffer für fertig bearbeitete Entities, die die Node verlassen.
- Suspend Queue: Warteschlange für Entities, deren Bearbeitung unterbrochen wurde und die später wiederaufgenommen werden sollen.

Features:
- Queuing: über die Queues wird der Mechanismus definiert, welches Entity bei verfügbarer Kapazität als nächstes vom Processor bearbeitet wird. Folgende Queuing Mechanisen werden angeboten:
  - Earliest Due Date (EDD), innerhalb gleichem Due Date erfolgt Reihenfolde nach FIFO
  - First in First Out (FIFO), wird als Default gesetzt wenn kein expliziter Queueung Mechansismus konfiguriert wird
  - Last in First out (LIFO)
  - Shortest Job First (SJF), innerhalb gleicher Job Komplexität erfolgt Reihenfolde nach FIFO
  - Highes Priority First (HPF), innerhalb der gleichen Priorität erfolgt Reihenfolde nach FIFO
  - Lowest Priority First (LPF), innerhalb der gleichen Priorität erfolgt Reihenfolde nach FIFO
- Aging: die Queues unterstützen Aging, sprich eine Erhöhung der Priorität von Entities.
- Queue Capacity: Eine Queue verfügt über eine Kapazität welche die Aufnahmefähigkeit als Anzahl an Entities repräsentiert. Die Kapazität einer Queue kann folgende Ausprägungen ausweisen (default: -1):
  - 0: die Queue hat eine Kapazit von 0, dass heisst sie kann keine Entities aufnehmen. Ein Node kann am Eingang nur Entities aufnehmen, sofern der Processor noch Kapazität für die Bearbeitung hat.
  - n: ein numerischer Wert grösser 0.
  - -1: als repräsentation von unendlich, das heisst die Queue hat keine Limite für die Aufnahme an Entities.
  Die Suspended Queue muss zwecks non-blocking Logik standardmässig mit einer Kapazität von -1 (nicht limitiert) versehen werden.
- Repriorization: die Queues unterstützen Reprioritizsation damit im Falle eines preempt Events eine spezifische Entity priorisiert, respektive bevorzugt wrden kann.
- Preempt-Time: Der Eingang eines Entity in eine Queue führt zu Zeitkosten die notwendig sind um das Entity zu analyisieren, die Priorisierung neu zu berechnen. Die Zeitkosten für den Eintritt in eine Queue können als preempt-time konfiguriert werden. (Default 0)
- Resume-Time: Wird ein Entity aus einer Queue gezogen führt dies Zeitkosten die notwendig sind um das Entity zu verschieben, die Queue neu zu priorisieren. Die Zeitkosten für den Austritt aus einer Queue können als release-time konfiguriert werden. (Default 0)
- Wait-Time: Die Zeit die Entities in einer Queue liegen wird der Wartezeit (wait time) zugeordnet. Der wait time zugeordnet werden auch suspend time und resume time, die ebenfalls einzeln pro Entity pro Queue und über den ganzen Flow ausgewiesen werden.


1.8 PROCESSOR
Der Processor repräsentiert die Verarbeitungseinheit in einer Node mit der die Entities verarbeitet werden. Er verwaltet die aktiven Bearbeitungen (In-Process Entities). Besteht genügend Kapazität kann der Processor Entities anhand des Queuing Mechanismus der Input Queue ziehen und mit der Bearbeitung beginnen. Ist eine Entity vollständig verarbeitet, übergibt der Processor das Entity in die Output Queue. Wird der Preempt Event identifiziert, werden die In-Process Entities in die Suspended Queue verschoben, das priorisierte Entity verarbeitet. Nach Verarbeitung und Übergage des priorisierten Entitiy werden die Entities in der Suspended Queue wieder in den Processor übernommen und die Bearbeitung fortgesetzt.

Features:
- Capacity: ein Processor verfügt über eine Kapazität im Sinne Units pro Zeitintervall. Die Kapazität errechnet sich aus der Summe der dem Processor zugeordneten Ressourcen, respektive den Resourcen Kapazitäten pro Zeitintervall. Benutzen mehrere Processor im gleichen Zeitintervall die gleiche Ressource, ist der Progress auf jeder Entity die Summer aller Komplexitäten der Entity in allen Processor die diese Ressource benutzen geteilt durch die Kapazität der Resource.
- Progress: jede Entity weist eine Komplexität auf die zu verarbeiten ist. Es werden remaining complexity und processed complexity für jedes Zeitintervall berechnet. Wird eine Entity von der Input Queue in den Processor überführt, ist die remaining complexity gleich der Entity Komplexität und die processed complexity gleich null. Abhängig davon wieviele Entities parallel auf einem Processor verarbeitet werden, wieviele Processor parallel eine Resource nutzen, wird die processed complexiy erhöht. Ein Entity ist erst dann vollständig verarbeitet wenn nach einem Zeitintervall die remaining complexiy gleich Null und die processed complexity der Entity Komplexität entspricht. Mit dem nächsten Zeitintervall kann die Entity vom Processor in die Output Queue überführt werden.
- Parallel Processing: Eine Entity mit einer Komplexität von 10 wird von einem Processor mit einer Kapazität von 1 innerhalb von 10 Zeitintervallen verarbeitet. Falls 10 Entities mit je einer Kompleität von 10 gleichzeitig von der Queue in den Processor in Bearbeitung genommen werden, kann die Bearbeitung der Entities in 100 Zeitintervallen abgeschlossen werden. Das Zeitintervall wird in der Konfiguration der Simulation bestimmt.
- Processing-/Remaining-Time: Für jedes Entity wird im Processor die verbleibende Zeit (remaining time) und die Verarbeitungszeit (processing time) berechnet. Die remaining time ist zum Zeitpunkt des Eintritts in den processor durch die Anzahl Entities, die Summe ihrer Komplexität und die Kapazität des Processors bestimmt. Nach jedem Zeitintervall werden die Veränderung an einem dieser Parameter, sowie anhand der processing time eine neue und aktuelle remaining time berechnet. Die processing time entspricht der Zeit die ein Entity in Verarbeitung steht. Je höher die Parallelität an verarbeitenden Entities, umso länger wird entsprechend die Zeit die ein Entity im Processor in Bearbeitung steht (processing time). Die Zeit die Entities im Processor in Bearbeitung sind wird der Verarbeitungszeit (processing time) zugeordnet.
- WIP-Limit: die in einem Processor gleichzeitig bearbeiteten Entities kann über ein WIP Limit beschränkt werden (Default: -1, kein Limit). Bei einem WIP Limit kann der Processor nur dann Entities in Bearbeitung nehmen, wenn das WIP Limit nicht überschritten wird.
- Batch-Processing: ein Processor kann optional Batch Processing erzwingen (default: deaktiviert). Über eine konfigurerbare batch size (-1: deaktiviert, 1-10) werden die parallel und gleichzeitig aus der Input Queue in Verarbeitung genommenen Entities bestimmt. Hat die Queue weniger Entities in der Queue wie die batch size, muss der Processor mit der Verarbeitung zuwarten bis genügend Entities zur Verfügung stehen.
- Preemption: über einen preempt Event (mit eindeutigen Attributen zur Identifizierung einer Entity) kann ein Trigger gesetzt werden, der einen Prioritäts-/Preemption-Mechanismus auslöst, um Unterbrechungen und Wiederaufnahmen laufender Bearbeitungen zu modellieren. Die Bearbeitung an Entities im Processor werden unterbrochen, die Entities in die Suspended Queue überführt und Kapazität im Processor für die prioritäre Entity geschaffen. Nach vollstängiger Bearbeitung der prioritäeren Entity werden Entiies aus der Suspended Queue in den Processor überführt. Diese Eigenschaften erlauben die Simulation von Context Switches.
- Rework: ein Processor kann in der Bearbeitung Fehler machen. Verschiedene Möglichkeiten nach Verteilungsfunktionen (analog Entity Ankunft) können entscheiden, ob eine Entity vollständig und korrekt bearbeitet (complete and accurate) wurde oder ob das Entity auf den benutzerdefinieten Attributen zum revwork gekennzeichnet worde. Eine Markierung zum Rework kann über eine Multi Flow Konfiguration (siehe Flow) genutzt werden um ein Entity wieder einem Vorgänger Node zuzuführen (zum Bespiel: ein fehlgeschlagener Test wird wieder in den Node Development zurück gegeben).


1.9 FLOW
Mit dem Flow werden die Verbindungen, respektive die Übergänge zwischen Nodes definiert und damit der Weg von Entities über die Nodes. Die Verbindung zwischen zwei Nodes kann auch als Transport im Sinne von Lean Thinking verstanden werden. Ein Transport kann zu Zeitkosten führen welche die Zeit einer Entity im System beeinflussen. Ist er Ausgang einer Node mit den Eingängen von mehreren Nodes verbunden, muss anhand von Regeln und benutzerdefinierten Attributen auf den Entities bestimmt werden welchen der möglichen Wege die Entities nehmen.

Features:
- ein Flow wird über eine eindeutige ID und einen Namen bezeichnet.
- ein Flow stellt die Verbindung von (from) einem Node, zu (to) einem anderen Node her. Von (from) wird als Ausgang eines Nodes, respektive der Output Queue interpretiert, zu (to) wird als Eingang eines Nodes, respektive der Input Queue des Folge Nodes interpretiert.
- alle Nodes müssen entweder einen anderen Node oder einen Entry Node als Vorgänger im Flow aufweisen. Die Flow Validierung schlägt fehl wenn diese Bedingung nicht erfüllt ist.
- alle Nodes müssen entweder einen anderen Node oder einen Exit Node als Nachfolger im Flow aufweisen. Die Flow Validierung schlägt fehl wenn diese Bedingung nicht erfüllt ist.
- Transport Time: ein Flow kann Zeitkosten im Sinne von Transport Zeit (transport time) aufweisen. Die transport time wird der waiting time zugeordnet.
- Multi Flow: es können durch mehrere Flows, Multi Flows angelegt werden. Dabei entstehen von (from) einem Node mehrere Verbindungen zu Ziel Nodes (to). 
- Split/Join: die Flows unterstützen split und join Konfigurationen. Ein Split kann über den Multi Flow konfiguriert werden. Falls mehrere Nodes (from) auf den Eingang einer Node (to) konfiguriert sind, entsteht ein Join. In diesem Fall werden alle Entity unabhängig von ihrer Quelle in die gleiche Queue eingereit.
- Conditional Routing: in Multi Flows werden für jede Verbindung condition angelegt, die basierend auf benutzerdefinierten Attributen auf den Entity entscheiden welchen der möglichen Wege eine Entity nehmen soll. In Multi Flows muss einer der Flows als default gekennzeichnet werden um Eindeutigkeit für den Fluss von Entities zu erhalten, falls die Conditions nicht eindeutig sind oder die Entity Attribute keine Auswertung zulassen.
- Schleifen/Loops: über Multi Flow lassen sich Schleifen/Loops wie z.B für Rework modellieren. Der Processor kann nach Verteilungfunktionen ein Entity auf den benutzerdefinierten Attributen für rework markieren. Diese Markierung kann von den Flow Conditions genutzt werden um das Entity in einer Schlaufe zurück zu führen.
- Source Tracking: zur Identifikation vom Fluss der Entitäten über die Nodes, muss zur Unterstützung von Multi Flow, Split und Join Funktionalität ein Source Tracking unterstützt werden. Für jede Entität muss der Flow über die Nodes nachvollziehbar und nachweisbar sein. Die Flows müssen anhand von Sourcen auswertbar gemacht werden. 
- Path Validation: es werden Funktionen angeboten, die den Flow über Nodes als Pfad anzeigen können.
- Circular Validation: es werden Validierungen ermöglicht, die zirkulare Beziehungen in den Flows ausweisen können.
- Unused Validation: es werden Validierungen ermöglicht, die Nodes ausweisen welche nicht in einen Flow integriert sind.



1.10 RESOURCE
Resourcen (Server, Maschinen, Personal) stellen Kapazitäten für die Processor zur Verfügung. Eine Resource kann dabei von mehreren Processor genutzt werden (Shared Resource)

Features:
- Resourcen verfügen über eine eindeutige ID, einen Typ sowie einen Namen als Bezeichner
- Resourcen sind in Bezug auf ihre Kapazität über eine Anzahl an Ressourcen Einheiten charakterisiert (Default: 1)
- Ressourcen haben eine Verfügbarkeit durch Arbeitszeit (availability), die eine oder mehrere Einträge für Arbeitstage und Arbeitszeit (start/end Zeit) bestimmt ist
- Ressourcen haben eine Nicht-Verfügbarkeit (unavailable time), die durch keine oder mehrere Einträge für Ferien, Pausen pro Arbeitstag und einem Intervall (start/end Zeit) entstehen kann
- Ressourcen haben eine blockierte Verfügbarkeit (blocked time), die durch keine oder mehrere Einträge für Meetings, Schichten pro Arbeitszeit und Intervall (start/end Zeit) entstehen kann
- die Kapaziät eine Resource wird pro Zeitintervall bestimmt. Pro Zeitintervall werden die Verfügbarkeit, abzüglich Nicht-Verfügbarkeit und blockierter Zeit mal Anzahl an Ressourcen berechnet. Das Zeitintervall wird durch die Konfiguration der Simulation definiert.
- eine Resource kann von keinem oder mehreren Processor genutzt werden. Die Kapazität der Resource wird anhand der Komplexität der Entities die in den Processor in Verarbeitung sind verteilt
- für jede Resource wird pro Zeitintervall die prozentuale Resourcen Allokation (resource allocation), die prozentuale Resourcen Nutzung (resource usage) und die ungenutzten Resource (resource idle time) ausgewiesen.



1.11 EVENT
Events repräsentieren Lifecycle Events für wichtige Zustandsänderungen für die Simulation, Entities und Nodes.

Die Events für die Simulation sind wie folgt charakterisiert:
- imported: das Modell der Simulation wurde importiert
- validated: das Modell der Simulation wurde validiert
- loaded: das Modell der Simulation wurde geladen
- started: die Simulation wurde gestartet
- paused: die Simulation wurde pausiert
- resumed: die Simulation wurde fortgesetzt
- stopped: die Simulation wurde gestoppt
- completed: die Simulation ist abgeschlossen
- speed: der Speed der Simulation wurde angepasst
- error: im Lifecycle der Simulation bestehen Fehler

Mit jedem Event werden relevante Informationen über den Zustand und Statistiken der Simulation übermittelt.


Die Events für die Nodes sind wie folgt charakterisiert:
- created: die Entity wurde der Simulation im Entry Node übergeben
- queued: die Entity wurde in eine Queue übergeben
- suspended: die Entity wurde aus dem Processor in die Suspended Queue übergeben
- resumed: die Entity wurde aus der Suspended Queue in die Processor übernommen
- processing: die Bearbeitung der Entity wurde aufgenomen
- processed: die Bearbeitung der Entity wurde im Processor abgeschlossen
- completed: die Entity hat den Exit Node erreicht, die Bearbeitung ist vollständig

Mit jedem Event werden relevante Informationen über den Zustand und Statistiken des Nodes übermittelt.
Der Event gibt Auskunft über den Node, der Anzahl an Entities in den Queues, der Anzahl an Entities im Processor, der Flow Efficiency im Node.


Die Events für die Entities sind wie folgt charakterisiert:
- started: die Entity wurde der Simulation im Entry Node übergeben
- queued: die Entity wurde in eine Queue übergeben
- suspended: die Entity wurde aus dem Processor in die Suspended Queue übergeben
- resumed: die Entity wurde aus der Suspended Queue in die Processor übernommen
- processing: die Bearbeitung der Entity wurde aufgenomen
- processed: die Bearbeitung der Entity wurde im Processor abgeschlossen
- completed: die Entity hat den Exit Node erreicht, die Bearbeitung ist vollständig

Mit jedem Event werden relevante Informationen über den Zustand und Statistiken eines Entity übermittelt.
Der Event gibt Auskunft über die Entity, den Pfad im Flow, Flow Metriken pro Node und konsolidiert



2. EXECUTION

2.1 BASIC
Das API der Library soll sowohl über die Command Line als auch für Frontend Integrationen genutzt werden können. Für diese beiden Anwendungsfälle können unterschiedliche Facaden bestehen, die Funktionalität ist in beiden Fällen identisch.

Features
- es lässt sich die Simulation starten(start())
- es lässt sich die Simulation pausieren (pause())
- es lässt sich die Simulation fortsetzen (resume())
- es lässt sich die Simulation stoppen (stop())
- es lässt sich die Simulation zurück gesetzt werden (reset())
- es kann der aktuelle Status der Simulation abgefragt werden (idle/running/paused/completed/stopped)
- es müssen Transitions validiert werden (z.B. resume nur von paused)
- es müssen Errors bei ungültigen Transitions geworfen werden


2.2 SPEED CONTROL
In der Ausführung der Simulation soll die Geschwindigkeit gesteuert werden und damit Zeitraffer, Slow Motions ermöglicht werden.

Features: 
- es lässt sich die Geschwindigkeit der Simulation anpassen
- es kann die Geschwindigkeit gesetzt werden (0.1x - 100x)
- es kann die Geschwindigkeit während der Simulation geändern werden
- es wird die Geschwindigkeit = 1.0 als "real-time" definiert
- es wird die Geschwindigkeit = 0 als Pause behandelt
- es dürfen nur gültige Werte innerhalb des Ranges oben akzeptiert werden
- es müssen ungültige Werte (z.B. negativ, NaN) mit Fehlermeldung abgewiesen werden
- es werden Speed Changes als Events emittiert.


2.3 TIME TRAVERSE
Sobald eine Simulation vollständig ausgeführt oder manuell gestoppt wurde, erlaubt die Simulation eine Time Traversal, d.h. mann kann innerhalb der Simulation Vor- und Zurückspulen.

Features
- es wird die komplette Event-History aufgezeichnet
- es lässt sich zu beliebigem Zeitpunkt springen (seek(time))
- es lässt sich vorwärts spulen (fastForward())
- es lässt sich rückwärts spulen (rewind())
- es lässt sich auf den Anfang springen (seekToStart())
- es lässt sich zum Ende springen (seekToEnd())
- es können die Snapshots auf dem Zeitintervall korrekt wiedergegeben werden
- es werden Memory-Limits für die History respektiert
- es können die Snapshots mit History exportiert werden für Replay
- es können Snapshots mit History importiert werden für Replay
- es werden Snapshots mit History validiert bevor ein Replay angeboten wird



3. OBSERVATION

3.2 SNAPSHOT OBERSERVATION
Die Library ermöglicht einen Real-time Zugriff auf den Simulationszustand respektive auf die Snapshots die pro Zeitintervall erstellt werden. Damit wird in einem Frontend ein detaillierter Zustand, Status, Metriken zur Simulation und den verschiedenen Objekten ermöglichte
 
Features
- es können Snapshots via Callback empfangen werden (observe())
- es kann die Snapshot-Frequenz konfiguriert werden (Anzahl Intervalle)
- es kann der Empfang von Snapshots pausiert/fortsetzt werden
- es kann der Empfang von Snapshots (Observer) entfernt werden (unsubscribe)
- es werden mehrere gleichzeitige Observer unterstützt
- es ist das Snapshot Format dokumentiert
- es ist ein Snapshot immutable (copy-on-read)
- es lassen sich Observer Errors isolieren (nicht ganze Simulation crashen)

Weitere Features
- es können Snapshots zur Simulation, mit Statistiken und Metriken empfangen werden
- es können Snapshots zu Entities, mit Statistiken und Metriken empfangen werden
- es können Snapshots zu Nodes, mit Statistiken und Metriken empfangen werden
- es können Snapshots zu Resourcen, mit Statistiken und Metriken empfangen werden



3.3 EVENT LISTENERS
Die Library ermöglicht den Empfang von Lifecycle Events zur Simulation, Entities, Nodes für die Notifikation wichtiger Zustandsänderungen. Neben den Veränderungen können über Events alternative Möglichkeiten für die Ableitung von Zustand, Status und Metriken verschiedener Objekte erhalten werden. Über das API können die Events der Simulation subscribed oder unsubscribed werden (siehe Events).

Features:
- es werden mehrere Listener pro Event unterstützt
- es können Event-Listener registriert werden (on())
- es können Event-Listener entfernen werde (off())
- es kann eine Registrierung auf Events erfolgen (subscribe())
- es kann eine Registrierung auf die Simulation Events erfolgen
- es kann eine summarische Registrierung auf alle Node Events erfolgen
- es kann eine Registrierung auf Events eines spezifischen Nodes erfolgen
- es kann eine summarische Registrierung auf alle Entity Events erfolgen
- es kann eine summarische Registrierung Events eines spezifischen Event Typs erfolgen
- es können Registrierungen für Events entfernt werden (unsubscribe())
- es können Registierungen summarisch oder spezifisch auf Simulation, Nodes und Event Typen entfernt werden



3. TRACKING & ANALYTICS

3.1 ENTITY STATISTICS
Über das Entity Timeline Tracking wird der Zustand als Historie von jedem Zeitintervall für jedes einzelne Entity aufgezeichnet.

Features:
- es werden Entity-Lifecycle Events aufgezeichnet (siehe Events)
- es werden Timestamps für alle Events gespeichert
- es werden Node Transitions aufgezeichnet
- es wird die Lead Time (lead time) berechnet (created bis completed)
- es werden Wartezeiten (wait time) berechnet
- es werden Bearbeitungszeiten (processing time) berechnet
- es werden Rework Zeiten berechnet (rework time) berechnet (processing time der nochmals zu durchlaufenden Vorgänger Nodes)
- es werden Queue Wartezeiten (queue time) berechnet (Anteil an wait time)
- es werden Transport Zeiten (transport time) berechnet (Anteil an wait time)
- es kann die Timeline für jedes einzelne Entity abgefragt werden
- es kann die Timeline exportiert (csv, json) werden für externe Analysen
- das Timeline Tracking muss Memory-effizient sein (optional compression)


3.2 NODE STATISTICS
Die Node Statistiken erlauben für jeden einzelnen Node die Abfrage vom Zustand als Historie für jedes Zeitintervall. 

Features:
- es wird die durchschnittle Cycle Time (vom Eintritt in Input Queue, bis Austritt aus Output Queue) berechnet.
- es wird die maximale Cycle Time (vom Eintritt in Input Queue, bis Austritt aus Output Queue) berechnet.
- es wird die durchschnittliche Wartezeit pro Node, und pro Queue in der Node berechnet
- es wird die maximale Wartezeit pro Node, und pro Queue in der Node berechnet
- es werden die durchschnittlichen Queue Längen in der Node berechnet
- es werden die maximalen Queue Längen in der Node berechnet
- es wird die Wartezeit-Verteilung im Node berechnet (Percentile: p50, p95, p99)
- es wird werden pro Node die Queue-Längen über die Zeit getracked (Zeitreihe)
- es wird die Einhaltung von Little's Law validieret (L = λW)
- es wird der Durchsatz (throughput) an Entities berechnet


3.3 RESOURCE STATISTICS
Resourcen werden von keinem oder mehreren Nodes, respektive deren Processor genutzt. Resources sind besonders interessant zur Analyse von Bottlenecks, weshalb Analysen und Statistiken von hoher Relevant sind. Die Resource Statistiken erlauben für jede einzelne Resource die Abfrage vom Zustand als Historie für jedes Zeitintervall. 

Features:
- es wird die Utilization berechnet (0-1)
- es wird die Utilization über die Zeit (als Zeitreihe) berechnet
- es wird die Idle-Time einer Resource berechnet
- es wird die Contention einer Resource berechnet (wie oft war Resource voll ausgelastet)
- es wird die Utilization-Verteilung einer Resource berechnet (wie oft war Resource in einem der Bänder: idle: < 50%, normal: 50-75%, critical: 76- 85%, overload: > 85%)
- es wird die Wartezeit berechnet, in der ein Processor auf Ressourcen warten musste.
- es wird die berechnet, wie gross die durchschnittliche Ressourcen Allokation pro Node war
- es wird die berechnet, wie gross die maximale Ressourcen Allokation pro Node war


3.4 BOTTLENECK ANALYSIS
Die Erfassung der Zustände auf der Simulation, den Nodes, den Resourcen ermöglicht eine automatische Identifkation von Engpässen im System.

Features:
- es werden die Nodes nach Utilization ausgewiesen
- es werden die Nodes mit den höchsten Wartezeiten ausgewiesen
- es werden die Nodes mit dem niedristen Durchsatz ausgewiesen
- es wird der kritische Pfad durch den Flow identiifziert
- es werden Verbesserungsvorschläge generiert
- es werden Impact Simulationen ermöglicht (what-if Szenarios)


3.5 SIMULATION RESULTS
Nach automatischem Abschluss der Simulation oder nach manuellem Abbruch (stopped) werden die finalen Ergebnisse der Simulation berechnet, aufbereitet und für einen Export zur Verfügung gestellt.

Features:
- es wird ein Simulatoin Summary erstellt
- es werden alle Entities mit Details bereitgestellt
- es werden alle Nodes mit Details bereitgestellt
- es werden alle Resources mit Details bereitgestellt
- es werden System Metriken berechnet (Throughput, Cycle Time, Processing Time, Wait Time, Flow Efficiency, etc)
- die Resultate können exportiert werden (JSON, CSV)


3.6 SIMULATION QUERY
Die Ergebnisse der Simulation (siehe Simulation Results) können flexibel über eine fluent query abgefragt werden.

Entity Features:
- die Entities können über eine Query Builder API abgefragt, gefiltert, sortiert werden
- die Entities und Details können nach Entity Typ gefiltert werden
- die Entities können nach Attributen gefiltert werden
- die Entities können nach Completion Status gefiltert werden
- die Entities können nach Lead Time gefiltert werden
- die Entities können nach Processing Time gefiltert werden
- die Entities können nach Wait Time gefiltert werden
- die Entities können gruppieren werde (nach Typ, Stunde, Node)
- die Entities können über Aggregate Funktionen abgefragt werden (avg, sum, min, max, count)

Nodes Features:
- die Nodes können über eine Query Builder API abgefragt, gefiltert, sortiert werden
- die Nodes können nach Queue Typen gefiltert werden
- die Nodes können nach Processor Attributen gefiltert werden
- die Nodes können nach Queue Attributen gefiltert werden
- die Nodes können nach Flow Metriken gruppiert oder gefiltert werden
- die Nodes können über Aggregate Funktionen abgefragt werden (avg, sum, min, max, count)



🎯 NON-FUNCTIONAL

1. PERFORMANCE
Die Simulation soll sowohl für die Ausführung auf der Command Line als auch für die Frontend Integration Performance Anforderungen erfüllen können.

Die Library muss
- 1 Million Events in < 10 Sekunden verarbeiten können
- 10000 gleichzeitige Entities unterstützen
- die Simulation darf den UI-Thread nicht blockieren (< 16ms Frame-Time)
- die Memory-Usage unter Kontrolle halten (< 500MB für typische Sim)
- Snapshot-Generation optimieren (< 1ms per snapshot)
- grosse Timelines effizient speichern (Compression)



2. TYPE SAFETY
Mittels Type Safty soll eine produktionskritischer Einsatz der Library ermöglicht werden. Die Frontend Integration soll die bereitgestellten Typen verwenden und damit auf grösstmögliche Konformität setzen könen. 

Die Library muss
- TypeScript Strict Mode aktiviert haben
- alle Public APIs typed haben
- Generic Types für Flexibility nutzen
- keine any Types in Public API haben
- Type Guards bereitstellen
- Branded Types für IDs nutzen (Entity ID vs Stage ID)


3. TESTABILITY
Die Stabilität, Wartbarkeit und Erweiterbarkeit der Library fordern auf eine hohe Testabdeckung.

Die Library muss
- Unit-Tests für alle Core Components haben
- Integration-Tests für Execution & Observability haben
- End-to-End Tests für Public API haben
- Test Coverage > 90% erreichen
- deterministisches Testing ermöglichen (Seeding)
- Performance-Benchmarks haben


4. DEVELOPER EXPERIENCE
Die Library soll Process Engineers und Frontend Entwicklern eine möglichst effiziente Anwendung und Integration ermöglichen.

Die Library muss
- eine Fluent Builder API bereitstellen für die Konfiguration und Modellierung der Simulation
- klare, konsistente Naming Convention habe
- ausführliche JSDoc Comments haben
- TypeScript Auto-Complete unterstützen
- klar strukturierte, aussagekräftige Error Messages haben
- Beispiele für alle Features haben


5. DOCUMENTATION
Die Library soll in einfachen bis komplexen Anwendungsfällen eingesetzt werden können. Eine umfangreiche, spezifische und konsistente Dokmentation muss gewährleistet sein.

Die Library muss
- README mit Intro, Quick Start, Simple Usage, Directory Structure, Docuentation haben
- Architecture Documentation haben
- API Documentation mit Attributen und Beispielen haben
- Tutorial für häufige Use Cases haben
- Troubleshooting Guide haben
- Example Anwendungsfälle als Beschreibung, als Modell (YAML) und als Simulation haben



