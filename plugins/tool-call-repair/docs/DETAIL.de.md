# Werkzeugaufruf-Reparatur

Korrigiert fehlerhafte oder fehlende Argumente in Werkzeugaufrufen vor der Ausführung, gibt der KI bei nicht behebbaren Fehlern Hinweise zur Korrektur und merkt sich wiederkehrende Muster. Läuft lokal ohne Konto, Schlüssel oder Internet.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Aktiviere **Werkzeugaufruf-Reparatur** auf der DSH-Plug-in-Seite. Funktioniert sofort mit Standardwerten.
2. Beende DSH vollständig (⌘Q) und starte es neu, um die Regeln in den System-Prompt einzufügen.
3. Chatte wie gewohnt. Behebbare Fehler (z. B. fehlendes `description` bei `bash`) werden vorab repariert; nicht behebbare Fehler erhalten Korrekturhinweise.
4. Gib `/tool-repairs` ein, um das Protokoll anzuzeigen (Schraubenschlüssel-Symbol im `/`-Menü).

## Regeln für die KI

| Regel | Zweck | Werkzeuge |
|---|---|---|
| Kurze Pflichtfelder vor langen Texten schreiben und nie weglassen | Wird direkt hinter der `bash`-Anleitung eingefügt. | Alle Werkzeuge |
| `justification` ist keine Beschreibung und wird nur mit `sandbox_permissions` gesendet | Gleiche Stelle. | `bash`, `run_code` usw. |
| Mistakes made with these tools before; avoid them | Fügt beim Start bis zu 5 Zeilen für Fehler hinzu, die in 14 Tagen mind. 2× auftraten. | Betroffene Werkzeuge |

## Funktionen

| Funktion | Beschreibung | Werkzeuge & Befehle |
|---|---|---|
| Vorab-Reparatur | Füllt leeres `description` mit `[auto] Befehlsanfang` (60 Zeichen), entfernt verwaistes `justification`, parst JSON-kodierte Arrays/Objekte und streicht unbekannte Felder. Befehle, Pfade und Dateiinhalte bleiben unverändert. | Automatisch |
| Fehlerhinweise | Ergänzt erforderliche, gesendete, fehlende und unerwartete Felder samt Lösungshinweis. | Automatisch |
| Muster lernen | Speichert nur Werkzeug- und Feldnamen und wandelt Wiederholungen beim Neustart in Regeln um. | Automatisch |
| Protokoll anzeigen | Fasst reparierte und fehlgeschlagene Aufrufe nach Werkzeug, Fehler und Regeln zusammen. | `/tool-repairs` |
| Ursachenbehebung | Erzeugt Anweisungen für eine andere Sitzung oder bittet den aktuellen Agenten um Behebung (`<value>` / `<path>` maskiert). | `/tool-repairs prompt`, `/tool-repairs fix` |
| Protokoll löschen | Löscht den Verlauf; gelernte Regeln entfallen beim nächsten Neustart. | `/tool-repairs reset` |

Führt niemals Werkzeuge aus oder genehmigt sie; repariert nur Argumente und schreibt eine Statistikdatei.

## Einschränkungen

- **Menge & Größe**: Speichert die letzten 2.000 Ereignisse und 100 Fehler-Skelette; injiziert max. 5 Regeln (`learnMaxRules`, 0–20).
- **Aufruflimits**: Nicht zutreffend. Keine externen Dienste.
- **Anmeldung & Rechte**: Nicht zutreffend. Kein Konto oder Schlüssel nötig.
- **Datenaktualität**: Gelernte Regeln werden beim DSH-Start geladen; neue Fehler wirken ab dem nächsten Start. `/tool-repairs` liest aktuell.
- **Nicht unterstützte Funktionen**: Erfindet keine fehlenden Werte (`file_path`, `old_string`) und rät kein kaputtes JSON. Streaming-Vorschauen zeigen die Rohausgabe bis zum Aufrufende.
- **Dienststatus**: Nutzt DSHs `llm/stream` und Tool-Schemas; nach DSH-Updates prüfen.
- **Kosten**: Keine Zusatzkosten. Fügt ~60 englische Tokens plus ~10 je Regel hinzu; baut beim ersten Request nach Umschalten den KV-Cache neu auf.
- **Datenschutz & Speicherung**: Speichert nur Werkzeugnamen, Feldnamen und maskierte Skelette in `~/.dsh/dsh-tool-arg-hints/stats.json` (Rechte `600`). Niemals Befehle, Pfade oder Dateien.
- **Region & Sprache**: `/tool-repairs` und das Menü folgen der aktiven DSH-Sprache; Regeln und Hinweise für die KI sind auf Englisch.
- **Netzwerk**: Nicht nötig; alles läuft lokal.

## Einstellungen

Standardwerte in `cordis.patch.yml`:

| Schlüssel | Standard | Bedeutung |
|---|---|---|
| `enabled` | `true` | `false` deaktiviert das Plug-in komplett. |
| `repairArgs` | `true` | Argumente vor Ausführung reparieren. |
| `promptGuide` | `true` | Regeln in den System-Prompt einfügen. |
| `errorHints` | `true` | Fehlerhinweise anhängen. |
| `learn` | `true` | Wiederholte Fehler aufzeichnen. |
| `learnThreshold` | `2` | Mindestanzahl für eine Regel (1–100). |
| `learnWindowDays` | `14` | Rückblick in Tagen (1–365). |
| `learnMaxRules` | `5` | Max. gelernte Regeln (0–20). |

## Deaktivieren & Deinstallieren

- Deaktivieren: Karte auf der Plug-in-Seite ausschalten.
- Nur Verlauf löschen: `/tool-repairs reset`.
- Deinstallieren: `./install.sh --remove` oder **Entfernen**. Ordner `~/.dsh/dsh-tool-arg-hints/` bei Bedarf manuell löschen.
