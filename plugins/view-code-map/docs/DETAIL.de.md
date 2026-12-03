# Code-Karte

Fügt den Gesprächsansichten in DSH Desktop einen Tab **Code-Karte** mit Projektübersicht, Änderungsfolgen, lokalen Projektnotizen und 6 nativen KI-Code-Werkzeugen hinzu. Analysiert lokal per `codebase-memory-mcp` ohne zusätzliche API-Schlüssel.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Lade die ausführbare Datei [Codebase Memory v0.12.1](https://github.com/DeusData/codebase-memory-mcp/releases/tag/v0.12.1) für dein System herunter und lege sie im PATH (`/opt/homebrew/bin`, `/usr/local/bin`, `~/.local/bin` usw.) ab oder trage den absoluten Pfad unter `executable` ein.
2. Aktiviere **Code-Karte** auf der DSH-Plug-in-Seite.
3. Öffne eine Unterhaltung in einem Git-Repository und wähle den Tab **Code-Karte** (oder über **…**). Repos bis 5.000 verfolgte Dateien starten automatisch; größere zeigen **In diesem Repository aktivieren**.
4. Bei Code-Anfragen erhält die KI passende Stellen und Notizen; danach zeigt **Gemeinsam zu prüfende Orte** betroffene Aufrufer und fügt per **Prüfung anfragen** einen Text ins Eingabefeld ein, ohne selbst zu senden.
5. Öffne **Direkt suchen · KI-Hinweise** für Symbolsuche, **Aufrufer** und **Gliederung**, oder speichere Notizen unter **Projektgedächtnis & Hinweise**.

## Werkzeuge für die KI

6 registrierte Werkzeuge für den DSH-Agenten:

| Zweck | Aktion | Werkzeug |
|---|---|---|
| Symbole/Dateien finden | Durchsucht die Karte nach Namen, Pfad oder Stichworten (1–12 Treffer, Standard 8). | `code_find` |
| Dateigliederung | Listet Deklarationen und Zeilenbereiche einer Datei (max. 60 Symbole) ohne Volltext-Lesen. | `code_outline` |
| Code-Ausschnitt | Liest per `qualified_name` nur den Bereich eines Symbols (10–160 Zeilen, Standard 120). | `code_snippet` |
| Aufrufpfade verfolgen | Verfolgt Aufrufer (`inbound`), Aufgerufene (`outbound`) oder beides über 1–3 Stufen. | `code_trace` |
| Überblick & Notizen abrufen | Lädt Bereiche, zentrale Dateien und gespeicherte Lokalnotizen. | `code_recall` |
| Lokalnotiz speichern | Speichert `decision`, `caution` oder `fact` nur auf ausdrücklichen Wunsch oder Bestätigung. | `code_remember` |

## Funktionen

| Aktion | Beschreibung | Bedienung |
|---|---|---|
| Projektübersicht | Fasst `README.md` (max. 220 Zeichen), Hauptbereiche, zentrale Dateien (max. 6) und Inline-**Gliederung** zusammen. | **Projektübersicht** |
| Änderungsfolgen & Prüfung | Vergleicht Arbeitsbaum vor/nach der Anfrage, nennt Aufrufer und fügt eine Prüfanfrage unter Erhalt von Entwurf/Anhängen ein. | **Gemeinsam zu prüfende Orte** / **Alle Änderungen seit letztem Commit** |
| In Seitenleiste öffnen | Klick auf Dateinamen öffnet die Datei (samt Zeile) in der rechten DSH-Seitenleiste. | Dateiname anklicken |
| Projektgedächtnis | Speichert, erinnert und löscht `Hinweis`-, `Entscheidung`- und `Fakt`-Notizen lokal je Repo. | **Projektgedächtnis** / `code_remember` |
| Ungelesene Abdeckung | Trennt unkartierten Code, Teil-Parsings (Sprung zur ersten Fehlerzeile), unlesbare Dateien (je max. 12), unbekannte Formate (Top 5) und Nicht-Code. | **Ungelesene Abdeckung** |
| Automatische KI-Hilfe | Fügt bis zu 3 Stellen/Notizen bei Code-Prompts an und ergänzt `bash`/`grep`-, `read`- und `edit`/`write`-Ausgaben. | `agent/pre-step`, `tools/post-execute` |

Verändert keine Quellcodedateien des Repos; schreibt nur nach `~/.dsh/dsh-code-map/` und fügt per Klick Entwürfe ein.

## Einschränkungen

- **Menge & Größe**: Auto-Start bis 5.000 Git-Dateien (`MAX_SURVEY_FILES`); darüber manuell aktivieren. Request-Snapshots erfassen bis zu 256 Pfade / 16 MiB; Auswirkung zeigt bis zu 8 Dateien und 8 Aufrufer (12 geänderte Dateien / 8 Stellen gegen HEAD). Prompt-Hinweise liefern max. 3 Stellen/Notizen, Tool-Notizen max. 5 Definitionen / 1.400 Zeichen, Gedächtnis max. 60 Notizen je Repo (400 Zeichen, 8 Dateien), ungelesene Listen max. 12 Dateien und `code_snippet` 10–160 Zeilen (6.000 Zeichen).
- **Aufruflimits**: Nicht zutreffend (keine kostenpflichtige externe API). Index-Timeout 120s, Abfragen 6s; Prompt-Hinweise brechen nach 950ms, Such-/Lese-Notizen nach 300ms und Edit-Folgen nach 600ms ab, um den Agenten nicht zu verzögern.
- **Anmeldung & Rechte**: Kein Konto oder Zusatzschlüssel nötig. Benötigt `codebase-memory-mcp` im PATH oder `executable` sowie lokale Leserechte.
- **Datenaktualität**: Indiziert nach Code-Änderungen automatisch neu (überspringt unveränderte Runden innerhalb von 10 Min.). UI aktualisiert alle 8s (2.2s beim Indizieren) oder über **Karte aktualisieren**.
- **Nicht unterstützte Funktionen**: Funktioniert nicht außerhalb von Git-Repos. Parallele Anfragen im selben Worktree oder Verzeichniswechsel machen die Request-Differenz unverfügbar. Nicht erfasste Dateien und dynamische Laufzeitaufrufe fehlen bei **Aufrufer**. **Prüfung anfragen** sendet nie automatisch. Notizen lehnen API-Keys/Tokens ab.
- **Dienststatus**: Hängt von `codebase-memory-mcp` (v0.12.1) und DSH-Hooks/-Slots (`agent/pre-step`, `tools/post-execute`, `conversation.view`, `sidebarRight`) ab.
- **Kosten**: Kostenlos. Lokale Indizierung und Notizen kosten nichts (übermittelte Stellen/Notizen werden Teil der DSH-Modellanfrage).
- **Datenschutz & Speicherung**: Cache (`engine/`), Repo-Status (`workspaces/`), Notizen (`memories/`), `.gs`-Zuordnung (`engine/xdg-config/`) und Zähler (`metrics.ndjson`, Stopp bei 1 MiB, ohne Code/Prompts) liegen unter `~/.dsh/dsh-code-map/` (bzw. `$DSH_HOME/dsh-code-map/`).
- **Region & Sprache**: Keine Einschränkungen. UI folgt der DSH-Sprache (9 Sprachen) samt Koreanisch-Englisch-Glossar (max. 10 Begriffe); die Engine-Textsuche ist englischorientiert und KI-Tool-Ausgaben sind auf Englisch.
- **Netzwerk**: Indizierung, Suche und Notizen laufen offline; Internet ist nur für den Download von `codebase-memory-mcp` und den DSH-Chat nötig.

## Einstellungen & Verbindung

| Schlüssel | Standard | Bedeutung |
|---|---|---|
| `executable` | `codebase-memory-mcp` | Absoluter Pfad zu `codebase-memory-mcp` |

Datenordner: `~/.dsh/dsh-code-map/` (oder `$DSH_HOME/dsh-code-map/`); lokale Route: `/api/dsh-code-map`.

## Deaktivieren & Deinstallieren

- Deaktivieren: Unten im Tab **Karte für dieses Repo deaktivieren** wählen oder die Karte auf der Plug-in-Seite ausschalten; Index und Notizen bleiben lokal erhalten.
- Deinstallieren: `./install.sh --remove` oder **Entfernen**; `~/.dsh/dsh-code-map/` bei Bedarf manuell löschen.
