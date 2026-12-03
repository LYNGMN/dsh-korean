# Skill-Hinweise

Zeigt graue Eingabehinweise nach `/skill` im Eingabefeld samt Vervollständigung per Tab / →, passt Skill-Menübeschreibungen an die DSH-Sprache an, ersetzt wiederholte „Nur für Benutzer“-Präfixe durch „KI-aufrufbar“ bei Skills, die auch die KI nutzen darf, ermöglicht die Stichwortsuche in Beschreibungen und bietet `/skill-hints` sowie eine Ein-Klick-Kopie für Befehlsausgaben. Greift nur auf lokale Skill-Ordner (`~/.dsh/skills`, `~/.agents/skills`) und ein lokales Skript zu.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Aktiviere **Skill-Hinweise** auf der DSH-Plug-in-Seite.
2. Tippe `/skill-name`, um seinen grauen `argument-hint` (in koreanischer DSH-Sprache) zu sehen; tippe den Anfang einer Option und drücke **Tab** oder **→**, um sie samt Leerzeichen einzufügen.
3. Im `/`-Menü kannst du per koreanischem Stichwort, 2+ koreanischen Anfangskonsonanten oder 2+ ASCII-Zeichen auch in Kurzbeschreibungen suchen.
4. Nutze `/skill-hints` für den Status oder `/skill-hints sync` zum sofortigen Abgleich.

## Funktionen

| Aktion | Beschreibung | Werkzeug / Pfad |
|---|---|---|
| Eingabehinweis & Vervollständigung | Zeigt übersetzte `argument-hint` in allen 9 DSH-Sprachen nach `/skill` und ergänzt `--`-Optionen/Unterbefehle per **Tab** / **→**. | `--dsh-composer-hint`, synthetisches `paste` |
| Sprachabgleich & Neustart-Hinweis | Führt `~/.agents/bin/dsh-sync-skills --apply` beim Start und Sprachwechsel aus und warnt bei Änderungen zum Neustart. | `sync.js`, `/api/dsh-skill-hints` |
| KI-aufrufbar & Sprach-Kurzinfos | Entfernt „Nur für Benutzer · “ in 9 Sprachen und zeigt kurze `translations`-Beschreibungen sowie 6 integrierte DSH-Skills ohne Änderung der Original-`SKILL.md`. | `SKILL_ROW`, `skill-hints.json` |
| Beschreibungssuche | Durchsucht Kurzbeschreibungen im `/`-Menü nach Koreanisch, Nicht-ASCII-Text (CJK, Kyrillisch, Umlaute) oder 2+ ASCII-Zeichen. | `installSkillSearch` |
| Status- & Sync-Befehl | Zeigt Sprache, Skill-Anzahl, fehlende koreanische Zusammenfassungen (max. 20 Namen) und Sync-Status. | `/skill-hints`, `/skill-hints sync` |
| Kopieren für Befehlsausgaben | Fügt aufgeklappten Slash-Befehlsausgaben einen **Kopieren**-Button hinzu (ohne Dateivorschauen). | `installCommandCopy` |

Dateien werden nur verändert, wenn `~/.agents/bin/dsh-sync-skills --apply` die Wrapper in `~/.dsh/skills/*.md` aktualisiert; ursprüngliche `SKILL.md` und KI-Beschreibungen bleiben unverändert.

## Einschränkungen

- **Menge & Größe**: Host-Cache gilt `2.000 ms`; Client-Suchcache fasst maximal `2.000` Einträge. `/skill-hints` listet bis zu `20` fehlende Namen auf. Skript-Timeout beträgt `30 s` (`30.000 ms`), Fokus-Aktualisierung höchstens alle `5 s` (`5.000 ms`).
- **Aufruflimits**: Nicht zutreffend. Keine externen APIs; nutzt nur lokale Dateien und `/api/dsh-skill-hints`.
- **Anmeldung & Rechte**: Kein Konto oder Schlüssel nötig. Automatischer Abgleich setzt ein ausführbares `~/.agents/bin/dsh-sync-skills` (`X_OK`) voraus.
- **Datenaktualität**: Hinweise spiegeln lokale Dateien innerhalb von 2 s wider; nach Wrapper-Änderungen muss DSH vollständig beendet (`⌘Q`) und neu geöffnet werden.
- **Nicht unterstützte Funktionen**: Skills ohne `translations[locale]`-Eintrag in `skill-hints.json` zeigen die ursprüngliche `SKILL.md`-Beschreibung. Vervollständigung greift nur für kleingeschriebene englische Optionen/Unterbefehle in `[…]` (keine Platzhalter) und reicht **Tab** / **→** bei offenem Menü, IME-Komposition oder Cursor vor Ende durch. Überspringt Auto-Sync, wenn `dsh-sync-skills` fehlt.
- **Dienststatus**: Die Wrapper-Synchronisation nutzt `~/.dsh/skills/*.md`, während Kurzinfos und Eingabehinweise im `/`-Menü live über `/api/dsh-skill-hints` umschalten. Nach DSH-Updates DOM-Selektoren prüfen.
- **Kosten**: Kostenlos.
- **Datenschutz & Speicherung**: Sendet nichts nach außen. Liest lokal `~/.dsh/skills`, `~/.agents/skills` und `~/.agents/skill-hints.json`; ausgeblendeter Neustart-Hinweis liegt nur in `sessionStorage` (`dsh-skill-hints:restart-dismissed`).
- **Region & Sprache**: Keine Einschränkungen. `/skill-hints`, Hinweisbanner, Kopier-Button, KI-Markierung, 6 integrierte DSH-Skills sowie `skill-hints.json`-Zusammenfassungen und -Hinweise unterstützen alle 9 DSH-Sprachen (`ko`, `en`, `zh`, `ja`, `es`, `fr`, `de`, `ru`, `pt`).
- **Netzwerk**: Offline nutzbar.

## Einstellungen & Pfade

- Host-Route: `GET /api/dsh-skill-hints` (`locale`, `hints`, `labels`, `aiAlso`, `restart`)
- Pfade: `~/.dsh/skills`, `~/.agents/skills`, `~/.agents/skill-hints.json`, `~/.agents/bin/dsh-sync-skills`

## Deaktivieren & Deinstallieren

- Deaktivieren: **Skill-Hinweise** in Plug-ins ausschalten entfernt Hinweise, Banner und Kopier-Buttons und stellt ursprüngliche Labels wieder her.
- Deinstallieren: `./install.sh --remove` oder über die Plug-in-Seite.
