# GPSM-Befehle

Hilft dir, Skills aus den Paketen `gstack`, `pstack`, `superpowers` und `matt` nach Entwicklungsrolle in DeepSeek Harness (DSH) auszuwählen. Liest `~/.agents/skills/gpsm/*/SKILL.md` sowie `~/.agents/skill-hints.json` für die Gruppe **GPSM** im `/`-Menü und fügt beim Senden den gewählten Leitfaden vollständig ein.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Aktiviere **GPSM-Befehle** auf der DSH-Plug-in-Seite (benötigt Dateien unter `~/.agents/skills/gpsm/*/SKILL.md`).
2. Tippe `/` ins Eingabefeld und wähle eine Rolle unter **GPSM**, oder filtere nach Befehl bzw. Name (z. B. `/gpsm-re`, `/rev`).
3. Sobald der Chip (z. B. `GPSM · Review`) eingefügt ist, ergänze deinen Kontext davor oder dahinter und sende ab.
4. Die KI listet passende Skills auf, empfiehlt 1–2 begründet für deine Lage und wartet auf deine Auswahl.

Beispiele:

- `/gpsm-plan` OAuth-Anmeldearchitektur neu planen
- `/gpsm-review` Änderungen vor dem Billing-PR prüfen
- `/gpsm-test` Regressionstest für API-Timeouts schreiben
- `/gpsm` Passende Rolle für die aktuelle Aufgabe finden

## Funktionen

| Aktion | Beschreibung | Werkzeuge / Route |
|---|---|---|
| GPSM-Gruppe im `/`-Menü | Fügt die Gruppe **GPSM** (`order: 1.5`, zwischen Befehlen und Skills) mit Suche nach Rolle, Befehl oder Teilfolge hinzu. | `/`-Menü → **GPSM** |
| Rollen-Chip | Fügt `GPSM · <Rolle>` ein und stellt auch gesendete `<gpsm-guide>`-Blöcke im Chat kompakt als Chip dar. | `inputTriggers`, `conversation.user.text.node` |
| Live-Erweiterung | Lädt beim Senden `GET /api/dsh-gpsm` (`no-store`) neu und bettet den `<gpsm-guide>`-Text vollständig für die KI ein. | `GET /api/dsh-gpsm` |
| 9-Sprachen-UI | Lokalisiert Titel, Kurzbeschreibungen, Chips und Kopfzeilen für 17 Standardrollen (`gpsm`-Index plus 16 Workflow-Rollen). | `ROLE_TITLE`, `ROLE_SUMMARY` |

Liest lokale Leitfäden nur lesend aus und erweitert beim Senden den gewählten Chip, ohne Dateien auf dem Datenträger zu ändern.

## Einschränkungen

- **Menge & Größe**: Integrierte Übersetzungen umfassen 17 Rollen (inklusive `gpsm`-Übersicht). Weitere eigene `gpsm-*`-Dateien nutzen Titel und Beschreibung direkt aus der Datei.
- **Aufruflimits**: Nicht zutreffend. Keine externen API-Aufrufe; liest lokale Dateien über `GET /api/dsh-gpsm` (Fokus-Aktualisierung höchstens alle 5 Sekunden).
- **Anmeldung & Rechte**: Kein Konto oder Schlüssel nötig; erfordert lediglich Leserechte auf `~/.agents/skills/gpsm` und `~/.agents/skill-hints.json`.
- **Datenaktualität**: Liest Dateien bei Menüöffnung, Fensterfokus (5 s Sperrfrist) und Senden jeweils mit `cache-control: no-store` neu, sodass Änderungen ohne DSH-Neustart greifen.
- **Nicht unterstützte Funktionen**: Fehlt `~/.agents/skills/gpsm` oder ist der Ordner leer, erscheint die GPSM-Gruppe nicht. Das Plug-in liefert nur Empfehlungs-Leitfäden, installiert oder startet aber keine `gstack`-, `pstack`-, `superpowers`- oder `matt`-Skills selbst (einige `pstack`-Flows sind nur für Claude Code / Codex). Doppelte Dateien in `~/.dsh/skills/gpsm*.md` erscheinen zweifach im `/`-Menü. Nur für Web-GUI (nicht in `headless`/CLI).
- **Dienststatus**: Basiert auf `inputTriggers`, `uiConversation.userText` und `conversation.user.text.node`; passe `SKILL.md` bei Änderungen an den Skill-Paketen an.
- **Kosten**: Plug-in kostenlos; der vollständig eingebettete Leitfaden verbraucht beim Senden entsprechende Eingabe-Tokens bei deinem LLM-Anbieter.
- **Datenschutz & Speicherung**: Speichert nichts und sendet von sich aus nichts; liest nur `~/.agents/skills/gpsm/*/SKILL.md` und `~/.agents/skill-hints.json`. Beim Senden gehen Leitfaden und Eingabetext an den aktiven LLM-Anbieter.
- **Region & Sprache**: Keine Einschränkungen. Die 17 Standardrollen folgen allen 9 DSH-Sprachen; Inhalte von `SKILL.md` und eigene Rollen bleiben in der Dateisprache.
- **Netzwerk**: Menü und Chips funktionieren offline; für KI-Empfehlungen ist eine Verbindung zum LLM-Anbieter erforderlich.

## Deaktivieren & Deinstallieren

- Deaktivieren: Karte auf der DSH-Plug-in-Seite ausschalten.
- Deinstallieren: `./install.sh --remove` oder **Entfernen**; Quelldateien unter `~/.agents/skills/gpsm` bleiben erhalten.
