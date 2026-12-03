# GPSM-Befehle

Hilft dir, Skills aus den Paketen `gstack`, `pstack`, `superpowers` und `matt` nach Entwicklungsrolle in DeepSeek Harness (DSH) auszuwählen. Zeigt die 17 mitgelieferten Rollen-Leitfäden des Plug-ins (`~/.agents/skills/gpsm` hat Vorrang, falls vorhanden) als Gruppe **GPSM** im `/`-Menü und fügt beim Senden den gewählten Leitfaden an diesen Computer angepasst in die Nachricht ein. Fehlen die vier Pakete, prüfst und ergänzt du sie mit `/gpsm-setup`.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Aktiviere **GPSM-Befehle** auf der DSH-Plug-in-Seite. Beim ersten Mal tippst du `/gpsm-setup` ins Eingabefeld, um zu prüfen, ob die vier Pakete in DSH aufrufbar sind, und ergänzt Fehlendes mit `/gpsm-setup installieren`.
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
| Pakete prüfen & installieren | `/gpsm-setup` zeigt je Paket die bereiten Skills, die nur unter ihrem ursprünglichen Namen (`/review`) vorhandenen und die fehlenden; `/gpsm-setup installieren` lädt nur fehlende Pakete auf einem festen Commit herunter und legt Hüllen `~/.dsh/skills/<Paket>-<Name>.md` an. Nennt ein Leitfaden fehlende Skills, schlägt die KI die Installation über das Werkzeug `gpsm_setup` vor; installiert wird erst, wenn du im DSH-Freigabefenster selbst zustimmst. | `/gpsm-setup`, `gpsm_setup` |
| An diesen Computer angepasster Text | Füllt beim Senden die Tabelle der ausführbaren Dateien im Leitfaden mit echten Pfaden, markiert fehlende Skills als nicht installiert und nur unter ursprünglichem Namen vorhandene als auf diesem Computer noch ohne GPSM-Namen (mit dem aktuellen `/Namen`). Auch die Menüzeilen zeigen diese Anzahl. | `GET /api/dsh-gpsm` |
| 9-Sprachen-UI | Lokalisiert Titel, Kurzbeschreibungen, Chips und Kopfzeilen für 17 Standardrollen (`gpsm`-Index plus 16 Workflow-Rollen). | `ROLE_TITLE`, `ROLE_SUMMARY` |

Leitfäden werden nur gelesen. Dateien schreibt das Plug-in nur, wenn du `/gpsm-setup installieren` eingibst oder `gpsm_setup` im Freigabefenster erlaubst, und vorhandene Dateien rührt es nie an.

## Einschränkungen

- **Menge & Größe**: Integrierte Übersetzungen umfassen 17 Rollen (inklusive `gpsm`-Übersicht). Weitere eigene `gpsm-*`-Dateien nutzen Titel und Beschreibung direkt aus der Datei.
- **Aufruflimits**: Keine externen API-Aufrufe. Menü und Leitfadentext lesen nur lokale Dateien über `GET /api/dsh-gpsm` (Fokus-Aktualisierung höchstens alle 5 Sekunden). Nur `/gpsm-setup installieren` lädt GitHub-Repositorys mit `git` herunter, einmal pro Paket.
- **Anmeldung & Rechte**: Kein Konto oder API-Schlüssel nötig. Das Menü braucht nur Leserechte im Home-Ordner; die Installation braucht die ausführbare Datei `git` und Schreibrechte auf `~/.agents/sources` und `~/.dsh/skills`. `gpsm_setup` öffnet, wenn die KI es aufruft, unabhängig von den Berechtigungseinstellungen immer ein Freigabefenster.
- **Datenaktualität**: Liest Dateien bei Menüöffnung, Fensterfokus (5 s Sperrfrist) und Senden jeweils mit `cache-control: no-store` neu, sodass Änderungen ohne DSH-Neustart greifen.
- **Nicht unterstützte Funktionen**: Heruntergeladener Skill-Code wird nie ausgeführt. Schritte, die die `bin/`-Werkzeuge oder den Browser (`browse`) von gstack brauchen, erfordern separat die offizielle gstack-Installation (`./setup`, benötigt bun). Heruntergeladene Quellen werden nicht auf neue Versionen aktualisiert, und einige `pstack`-Flows sind nur für Claude Code / Codex. `codex` und `claude-code` (gstack), `using-superpowers` sowie `poteto-mode` und `poteto-help` (pstack) werden in DSH bewusst ausgelassen. Neu angelegte Hüllen erscheinen eventuell erst im `/`-Menü, nachdem du DSH mit ⌘Q beendet und neu geöffnet hast. Doppelte Dateien in `~/.dsh/skills/gpsm*.md` erscheinen zweifach im `/`-Menü. Nur für Web-GUI (nicht in `headless`/CLI).
- **Dienststatus**: Basiert auf `inputTriggers`, `uiConversation.userText` und `conversation.user.text.node`; ändern sich die Skill-Pakete, müssen auch die Leitfäden angepasst werden. Die Installation braucht Zugriff auf GitHub (`garrytan/gstack`, `obra/superpowers`, `backnotprop/pstack`, `mattpocock/skills`), und die festen Commits ändern sich, wenn die Version dieses Plug-ins steigt.
- **Kosten**: Plug-in kostenlos; der vollständig eingebettete Leitfaden verbraucht beim Senden entsprechende Eingabe-Tokens bei deinem LLM-Anbieter.
- **Datenschutz & Speicherung**: Sendet nichts nach außen. Beim Installieren werden Quellen nach `~/.agents/sources/<Autor>/<Repository>` geladen (oder nach `~/.dsh/dsh-gpsm/sources`, wenn dort schon ein anderer Ordner liegt) und Hüllen unter `~/.dsh/skills/<Paket>-<Name>.md` angelegt. Alle vier Pakete belegen etwa 150 MB. Beim Senden gehen Leitfaden und Eingabetext an den aktiven LLM-Anbieter.
- **Region & Sprache**: Keine Einschränkungen. Die 17 Standardrollen folgen allen 9 DSH-Sprachen; Inhalte von `SKILL.md` und eigene Rollen bleiben in der Dateisprache.
- **Netzwerk**: Menü und Chips funktionieren offline. Für KI-Empfehlungen ist eine Verbindung zum LLM-Anbieter erforderlich, für das Herunterladen der Quellen mit `/gpsm-setup installieren` eine Verbindung zu GitHub (meist einige Dutzend Sekunden).

## Deaktivieren & Deinstallieren

- Deaktivieren: Karte auf der DSH-Plug-in-Seite ausschalten.
- Deinstallieren: `./install.sh --remove` oder **Entfernen**. Durch die Installation angelegte Dateien bleiben erhalten: Lösche in `~/.dsh/skills` die Dateien mit dem Vermerk `@dsh-korean/commands-gpsm` unter der ersten Zeile sowie den Ordner `~/.dsh/dsh-gpsm`. In `~/.agents/sources` geladene Pakete können auch andere Werkzeuge nutzen, prüfe sie daher vor dem Löschen.
