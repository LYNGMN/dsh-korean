# Arbeitsschritte

Fügt den Gesprächsansichten in DSH Desktop einen Tab **Arbeitsschritte** und einen 6-Punkte-Chip im Chat-Kopf hinzu, um vom Branch bis zum Deploy den Stand der Git-Arbeit und die nächste Genehmigung zu zeigen. Enthält zudem den Skill `git-message-writing` zum Schreiben und Prüfen von Commit- und PR-Texten.

Kein offizielles Git- oder DeepSeek-Plug-in.

## Verwendung

1. Aktiviere **Arbeitsschritte** auf der DSH-Plug-in-Seite.
2. Öffne eine Sitzung in einem Git-Repository (oder einem Überordner mit mehreren Repos) und wähle den Tab **Arbeitsschritte** (oder über **…**).
3. Sieh oben in der Karte **Aktuell** Phase, ausgehende Commits/Dateien und den nächsten Schritt ein (oder klicke den Kopf-Chip an).
4. In Freigabephasen (Teilen, Mergen, Deploy) erscheint **Genehmigung nötig**. Mit **In Eingabefeld einfügen** wird ein Textvorschlag am Cursor eingefügt; prüfe und sende selbst.
5. Nutze `/git-message-writing` (oder lass den Agenten vor Commits/PRs darauf zugreifen), um Nachrichten regelkonform zu erstellen und zu prüfen.

## Funktionen

| Aktion | Beschreibung | Bedienung |
|---|---|---|
| 6-Phasen-Tracking | Ermittelt den Stand über **1. Branch → 2. Commit → 3. Prüfen → 4. Teilen (Push · PR) → 5. Mergen → 6. Deploy**. | Tab **Arbeitsschritte** / Chip |
| Prüfnachweis | Wertet erfolgreiche Test-/Build-Läufe der Sitzung (inkl. späterer Dateiänderungen) oder erledigte Prüf-Aufgaben aus. | Phase 3 **Prüfen** |
| Ausgehende Vorschau | Zeigt bis zu 20 ausgehende Commit-Titel, geänderte Dateien/Zeilen sowie bis zu 30 nicht committete Dateien. | Bereich **Ausgehend** |
| GitHub-PR-Status | Liest über `gh pr view` PR-Nummer, Entwurf/Status, CI-Checks und Review-Status; meldet fehlende Anmeldung oder Fehler. | Badges Phasen 4–5 |
| Multi-Repo-Folgen | Folgt in übergeordneten Ordnern dem von Sitzungsbefehlen genutzten Repo oder erlaubt das Anheften eines Repos. | Auswahl **Repository** |
| Vorschlag & Glossar | Fügt passende Bitten ohne automatisches Senden ein und erklärt Git-Begriffe verständlich. | **In Eingabefeld einfügen** / **Glossar** |
| Commit-/PR-Skill | Registriert `git-message-writing` samt Prüfskript `check-message.mjs`. | `/git-message-writing` |

Strikt schreibgeschützt: führt niemals `git fetch`, `git push`, `git merge` oder Schreibbefehle aus.

## Einschränkungen

- **Menge & Größe**: Zeigt bis zu 20 ausgehende Commits (Betreff max. 200 Zeichen), 30 uncommittete Dateien und 3 fehlgeschlagene Check-Namen. Multi-Repo-Suche scannt bis Tiefe 3 und 600 Ordner für bis zu 40 Repos; prüft die letzten 600 Ereignisse und 60 Befehle.
- **Aufruflimits**: Nicht zutreffend (keine bezahlte API). Fragt `/api/dsh-git-stage` bei Sichtbarkeit alle 10s ab; Server puffert PRs 30s, Basis-Branch 60s und Repo-Liste 10s (CLI-Timeout 5s).
- **Anmeldung & Rechte**: Phasen 1–3 laufen ohne Anmeldung. Für PRs, CI-Checks und Reviews in Phase 4–5 muss `gh` CLI installiert und per `gh auth login` angemeldet sein.
- **Datenaktualität**: Die Fußzeile zeigt den Lesezeitpunkt; aktualisiert sich alle 10s, nach Tool-Aktivität sowie bei Aufgaben-/Statuswechseln (plus **Jetzt aktualisieren**). Da kein `git fetch` läuft, erscheinen fremde Remote-Merges erst nach lokalem Abgleich.
- **Nicht unterstützte Funktionen**: Nur-Lese-Ansicht: erstellt keine Branches, Commits, Pushes, Merges oder Tags direkt. Liest keine echten Deploy-Logs (schließt aus `wrangler.*`, `scripts.deploy` oder `v*`-Tags). Keine PR-Prüfung außerhalb von GitHub.
- **Dienststatus**: Nutzt offizielle DSH-Slots (`conversation.view`, `conversation.session.header.utilities`, `skills`) sowie lokale `git`-/`gh`-Ausgaben; nach Updates prüfen.
- **Kosten**: Kostenlos.
- **Datenschutz & Speicherung**: Überträgt keinen Code oder Chatverlauf (nur `gh pr view` für den aktuellen Branch). Keine lokalen Plug-in-Dateien; nur eine manuelle Repo-Auswahl je Sitzung liegt in `localStorage` (`dsh-git-stage:repo:<sessionId>`).
- **Region & Sprache**: Keine Einschränkungen. UI, Glossar und Vorschläge folgen der DSH-Sprache (9 Sprachen); die Skill-Anleitung `git-message-writing` ist auf Koreanisch verfasst.
- **Netzwerk**: Phasen 1–3 und Skill funktionieren offline; Internet ist nur in Phase 4–5 für `gh` erforderlich.

## Deaktivieren & Deinstallieren

- Deaktivieren: Karte auf der Plug-in-Seite ausschalten; Repositories und Git-Verlauf bleiben unverändert.
- Deinstallieren: `./install.sh --remove` oder **Entfernen**; es bleiben keine Datenordner zurück (höchstens `dsh-git-stage:repo:*` in `localStorage`).
