# Genehmigungsregeln

Reduziert wiederholte Genehmigungsabfragen vor Tool-Aufrufen in DSH, indem freigegebene Befehle dauerhaft erlaubt und schreibgeschützte Prüfungen ohne Rückfrage durchgelassen werden. Arbeitet ausschließlich mit lokalen DSH-Hooks und einer lokalen Regeldatei ohne Konto oder API-Schlüssel.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Aktiviere **Genehmigungsregeln** auf der DSH-Plug-in-Seite.
2. Schreibgeschützte Prüfungen (`git status`, `git diff`, `gh pr view`, `gh api` GET usw.) passieren automatisch ohne Nachfrage.
3. Prüfe bei einer `bash`-Genehmigungskarte das angezeigte Präfix über der Schaltfläche und klicke auf **Immer erlauben**, um den Aufruf zuzulassen und die Regel zu speichern.
4. Verwalte Regeln jederzeit mit `/allow` (im `/`-Menü unter **Genehmigungsregeln**).
5. Wähle bei Bedarf im Zugriffsmenü **Vibe Coding** (`/permission vibe-coding`) oder **Nur bei Risiko fragen** (`/permission ask-risky`).

Häufige Befehle:

- `/allow` — Gespeicherte Regeln und bis zu 10 letzte Aufrufe anzeigen
- `/allow last` — Zuletzt manuell erlaubten Befehl für alle Ordner speichern
- `/allow last here` — Zuletzt erlaubten Befehl auf seinen Ordner beschränken
- `/allow add npm test` — Regel manuell hinzufügen
- `/allow remove 1` — Regel Nr. 1 entfernen
- `/allow off` / `/allow on` — Regeln und schreibgeschütztes Preset pausieren oder fortsetzen

## Funktionen

| Aktion | Beschreibung | Bedienung |
|---|---|---|
| Schreibgeschütztes Preset | Lässt schreibgeschützte `git`-Befehle, `gh`-Abfragen, GET `gh api` und HTTPS-`curl`-GET an `curlHosts` (Standard `api.github.com`) ohne Nachfrage durch. | `readOnlyPreset: true` |
| Dauerhafte Regeln | Speichert Befehlspräfixe über **Immer erlauben** oder `/allow last` / `/allow add`. | **Immer erlauben**, `/allow` |
| Vibe-Coding-Modus | Führt Projekt-Bearbeitungen, Installationen, sichere Build-/Cache-Bereinigung (`dist`, `.next`, `build`, `coverage`, `node_modules/.cache` usw.), relatives `chmod +x`/`755`, relative Heredoc-Dateien und Lese-MCPs direkt aus; fragt bei Änderungen außerhalb, Gefahrbefehlen, Secrets oder Schreib-MCPs. | **Vibe Coding** (`/permission vibe-coding`) |
| Nur-bei-Risiko-Modus | Vollzugriff ohne Modell-Auto-Review; fragt nur bei der Immer-fragen-Liste und geschützten MCP-Aufrufen. | **Nur bei Risiko fragen** (`/permission ask-risky`) |
| Skill-Ordnerrechte | Erlaubt Schreiben in `~/.gstack`, `~/.impeccable`, `~/.agents`, `~/.dsh/skills` sowie aufgelösten `/skills/`-Symlinks und Lesen in Skill-/Plug-in-Ordnern. | `skillFolders`, `skillReadPreset` |
| MCP-Schutz | Lässt installierte MCP-Server (`allowInstalledMcp`) und `trustedMcpServers` durch; prüft übrige je nach `guardMcpTools`. | `guardMcpTools`, `allowInstalledMcp` |
| Lokalisierte Texte | Übersetzt Auto-Review-Ablehnungen und Sandbox-Eskalationen in alle 9 DSH-Sprachen. | Automatisch |

Schreibt nur gespeicherte Regeln und den Pausenstatus nach `~/.dsh/dsh-approval-rules/rules.json`. Erlaubt niemals automatisch Einträge der Gefahrliste (außer bei `allowDangerRules: true`) und lehnt Aufrufe nie selbstständig ab.

## Einschränkungen

- **Menge & Größe**: Bis zu 8 Präfix-Wörter pro Regel (max. 120 Zeichen je Wort). Merkt bis zu 300 laufende Aufrufe (`MAX_CALLS`) und zeigt bis zu 10 letzte Einträge (`MAX_RECENT`) in `/allow`.
- **Aufruflimits**: Nicht zutreffend. Keine externen Dienste; Skill-Ordner-Cache 15 s, MCP-Server-Cache 10 s.
- **Anmeldung & Rechte**: Kein Konto oder Schlüssel nötig. Regeln liegen eigentümerbeschränkt (`0700` Ordner, `0600` Datei). Läuft nicht in `headless`-Profilen.
- **Datenaktualität**: `/allow`-Änderungen wirken sofort; Skill-Ordner und MCP-Listen werden alle 15 s bzw. 10 s aktualisiert.
- **Nicht unterstützte Funktionen**: Nicht zerlegbare Shell-Syntax (`$(...)`, Backticks, `>`-Umleitungen, `&`, `<`, Subshells), indirekte Ausführung (`bash -c`, `node -e`, `python3 -c`, `eval`, `xargs`, `env`) sowie Löschen, Push auf Standard-Branch, Merges, Deployments, Secrets und externes Schreiben fragen immer nach. Verkettete Befehle erfordern Übereinstimmung aller Teile. **Immer erlauben** erscheint nur auf `bash`-Karten. Auf dem Startbildschirm gewählte Presets greifen teils erst nach erneuter Auswahl in der offenen Sitzung.
- **Dienststatus**: Hängt von internen DSH-UI-Slots und dem Überschreiben der `presets`-Tabelle in `cordis.patch.yml` ab; nach DSH-Updates prüfen.
- **Kosten**: Kostenlos. Keine bezahlten APIs; **Vibe Coding** und **Nur bei Risiko fragen** sparen zudem Auto-Review-Tokens.
- **Datenschutz & Speicherung**: Keine Übertragung nach außen. Regeln liegen in `~/.dsh/dsh-approval-rules/rules.json` (bzw. `$DSH_HOME/dsh-approval-rules/rules.json`), Icon-Kontur-Cache im `localStorage` (`dsh-approval-rules:shield`).
- **Region & Sprache**: Keine Einschränkungen. `/allow`, Karten und Presets folgen allen 9 DSH-Sprachen.
- **Netzwerk**: Offline nutzbar.

## Deaktivieren & Deinstallieren

- Deaktivieren: Karte auf der Plug-in-Seite ausschalten oder `/allow off` ausführen.
- Deinstallieren: `./install.sh --remove` oder **Entfernen**; `~/.dsh/dsh-approval-rules/rules.json` bei Bedarf manuell löschen.
