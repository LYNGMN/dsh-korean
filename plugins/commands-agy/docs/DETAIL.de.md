# Antigravity-Befehle

Bringt neun Slash-Befehle aus Google Antigravity CLI 1.5.21 unter dem Präfix `/agy-*` in das `/`-Menü der DeepSeek Harness (DSH) Web-GUI. Nutzt integrierte Direktiven (`prompts.js`) und die lokale Host-Route `POST /api/dsh-agy-commands/prepare` ohne Antigravity-Konto oder externe CLI.

Kein offizielles Antigravity- oder DeepSeek-Plug-in.

## Verwendung

1. Aktiviere **Antigravity-Befehle** auf der DSH-Plug-in-Seite.
2. Tippe `/` im Eingabefeld und wähle einen Eintrag aus der Gruppe **Antigravity**, oder tippe `/agy` + Leertaste (erweitert zu `/agy-`, während alle 9 Zeilen offen bleiben) und filtere weiter.
3. Alternativ kannst du `/agy <Unterbefehl> <Aufgabe>` oder `/agy-boost <Aufgabe>` direkt mit Enter senden.
4. `/agy-plan` und `/agy-goal` werden mit angehängter Direktive über die eingebauten Befehle `/plan` und `/goal` ausgeführt; die anderen sieben stellen eine Nachricht in die Sitzungs-Warteschlange (`session.prompt(..., 'queue')`).

Beispiele:

- `/agy-grill-me OAuth-Login-Flow abklären`
- `/agy-plan Abrechnungsmodul refaktorieren`
- `/agy-boost Race-Condition in der Worker-Queue beheben`
- `/agy-review-agent`

## Funktionen

| Aktion | Beschreibung | Befehl |
|---|---|---|
| Plan | Startet `/plan` mit den Vorgaben zu Recherche, Planfreigabe, Prüfung und Zusammenfassung (`off` oder leer entspricht Standard-`/plan`). | `/agy-plan [off\|Nachricht]` |
| Ziel | Startet `/goal` mit der Ausdauer-Direktive bis zur vollständigen Erfüllung (`pause`, `resume`, `clear` bleiben Standard). | `/agy-goal [<Ziel>\|clear\|edit <Ziel>\|pause\|resume]` |
| Anforderungsinterview | Fragt Entscheidungsäste einzeln mit empfohlener Antwort ab (`ask_user_question`). | `/agy-grill-me [Aufgabe]` |
| Boost | Wählt zwischen Solo und Delegation an `subagent`-Worker inklusive iterativer Überprüfung. | `/agy-boost <Aufgabe>` |
| Teamwork | Führt ein Interview durch und steuert den allgemeinen Pfad (`SPEC.md`, Meilensteine, Test-/Review-Gates; unterstützt `[skip-interview]`). | `/agy-teamwork [Aufgabe]` |
| Lernen | Schlägt Regeln (`AGENTS.md`) oder Skills (`~/.dsh/skills`) aus Korrekturen zur Übernahme nach Freigabe vor. | `/agy-learn [Was merken]` |
| Debuggen | Markiert die gesendete Anfrage als Bitte um Debugging-Hilfe. | `/agy-debug [Problem]` |
| Review-Agent | Startet einen schreibgeschützten `subagent` für `P1`–`P3`-Befunde samt Urteil (experimentell). | `/agy-review-agent [Ziel]` |
| Deep Agent | Übergibt die Aufgabe an einen gründlich mit direkten Belegen prüfenden `subagent` (experimentell). | `/agy-deepagent <Aufgabe>` |

Das Plug-in schreibt keine Dateien und führt keine externen Anfragen aus; es wandelt die Eingabe lediglich in eine `/plan`/`/goal`-Zeile oder eine eingereihte Nachricht um.

## Einschränkungen

- **Menge & Größe**: Das Eingabeargument (`args`) ist auf 40.000 Zeichen begrenzt (`MAX_ARGS = 40000`, sonst `400 bad-request`). `/agy-teamwork` fügt ca. 54.000 Zeichen (~14.000 Tokens) hinzu. DSH führt nur einen Befehl pro Zeile aus.
- **Aufruflimits**: Keine eigenen Plug-in-Limits, aber `/agy-boost`, `/agy-teamwork`, `/agy-review-agent` und `/agy-deepagent` starten Subagenten und viele Runden unter den Raten- und Kontextlimits deines LLM-Anbieters.
- **Anmeldung & Rechte**: Kein Antigravity-Konto oder CLI-Login nötig. `/agy-plan` und `/agy-goal` setzen voraus, dass `/plan` und `/goal` im Sitzungs-Preset verfügbar sind (im `standard`-Preset enthalten).
- **Datenaktualität**: Direktiven stammen statisch aus Google Antigravity CLI 1.5.21 in `prompts.js`.
- **Nicht unterstützte Funktionen**: Nur im `/`-Menü der **Web-GUI** verfügbar (nicht in `headless`/CLI). Befehle ohne Steuertext (`/schedule`, `/browser`, Koordinaten-Browser, macOS-Steuerung, `/compact`, `/swarm`) fehlen. Da DSH-Subagenten Tiefe 1 haben, übernimmt der Hauptchat die Koordination. `/agy-teamwork` deckt nur den General-Pfad (`teamwork_orchestrator`) ab (kein Paper-Review, Lean 4, Math/Proof oder Optimizer). Nur `/agy-plan` und `/agy-goal` akzeptieren Anhänge.
- **Dienststatus**: `/agy-review-agent` und `/agy-deepagent` sind experimentell. Basiert auf `inputTriggers` und `/plan`/`/goal`; nach DSH-Updates prüfen.
- **Kosten**: Plug-in kostenlos; Multi-Agenten-Befehle können erhebliche Token-Kosten beim LLM-Anbieter verursachen.
- **Datenschutz & Speicherung**: `index.js` greift weder auf Festplatte noch Netzwerk zu und speichert nichts. `/agy-teamwork` verweist im Lauf auf `~/.dsh/scratch/teamwork/<run_id>/.agents/teamwork/`; die erzeugten Prompts gehen an deinen LLM-Anbieter.
- **Region & Sprache**: Keine Einschränkungen. Menütexte und Fehler folgen allen 9 DSH-Sprachen, während die an die KI gesendeten Direktiven im englischen Original bleiben.
- **Netzwerk**: Menü und `POST /api/dsh-agy-commands/prepare` laufen lokal; für KI-Antworten ist eine Verbindung zum LLM-Anbieter nötig.

## Deaktivieren & Deinstallieren

- Deaktivieren: Karte auf der Plug-in-Seite ausschalten.
- Deinstallieren: `./install.sh --remove` oder **Entfernen**; hinterlässt keinen Datenordner.
