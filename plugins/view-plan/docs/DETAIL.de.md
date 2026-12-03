# Planansicht

Fügt den Gesprächsansichten in DSH Desktop einen Tab **Plan** sowie einen Fortschritts-Chip im Chat-Kopf hinzu, um Aufgabenliste und `/plan`-Dokumente auf einem Bildschirm zu bündeln. Liest nur lokale DSH-Sitzungsereignisse ohne Konto oder Schlüssel.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Aktiviere **Planansicht** auf der DSH-Plug-in-Seite.
2. Öffne eine Sitzung und wähle oben den Tab **Plan** (oder über das Menü **…**).
3. Sobald Aufgaben vorliegen, erscheint oben rechts der Chip `2/4`; ein Klick öffnet das Kurzpanel.
4. Stoppt der Agent mit offenen Aufgaben, klicke auf **Fortsetzen** (ein vorhandener Entwurf im Eingabefeld wird nicht überschrieben, sondern nur ergänzt).
5. Bei eingereichten Plänen stehen oben rechts **Im Chat ansehen**, **Alles kopieren** und **Herunterladen** bereit.

## Funktionen

| Aktion | Beschreibung | Bedienung |
|---|---|---|
| Live-Aufgabenverfolgung | Fortschrittsbalken, laufende Dauer, Start-/Endzeiten und **Im Ablauf ansehen**. Behält die letzte Liste über Runden hinweg und faltet ältere unter **Vergangene Aufgaben**. | Tab **Plan** → **Aufgaben** / **Vergangene Aufgaben** |
| Fortschritts-Chip | Zeigt `erledigt/gesamt` und einen Pause-Punkt im Chat-Kopf. | Chip im Chat-Kopf |
| Fortsetzen | Sendet eine Fortsetzungsanfrage für offene Aufgaben (bis zu 5 benannt) nach Stopp oder Fehler. | Button **Fortsetzen** |
| Eingereichte Pläne | Zeigt `/plan`-Dokumente (`exit_plan_mode`) chronologisch absteigend und hakt passende Schritte automatisch ab. | Tab **Plan** → **Eingereichte Pläne** |
| Springen, kopieren, laden | Springt zur Stelle im Chat, kopiert reines Markdown oder speichert als UTF-8-`.md`. | **Im Chat ansehen** / **Alles kopieren** / **Herunterladen** |
| Scroll-Buttons | Zeigt bei über 160px Scrollbereich schwebende Oben/Unten-Buttons gemäß `dsh-markdown:options`. | Schwebende Buttons |

Liest ausschließlich Sitzungsereignisse und verändert keine Projektdateien; schreibt nur bei Klick auf **Fortsetzen**, **Alles kopieren** oder **Herunterladen**.

## Einschränkungen

- **Menge & Größe**: **Fortsetzen** nennt maximal 5 offene Aufgaben und kürzt den Rest mit `+N weitere`. Der Stamm des `.md`-Dateinamens wird auf 60 Zeichen begrenzt (Fallback `plan.md`).
- **Aufruflimits**: Nicht zutreffend. Keine externen Dienste; abonniert nur lokale DSH-Sitzungsereignisse.
- **Anmeldung & Rechte**: Nicht zutreffend. Kein Konto oder Schlüssel nötig.
- **Datenaktualität**: Aktualisiert sich live über `todo/write` und `exit_plan_mode`; laufende Timer ticken sekündlich.
- **Nicht unterstützte Funktionen**: **Fortsetzen** ist in Subagenten-Sitzungen und während laufender Ausführung ausgeblendet. Automatische Häkchen erfordern nahezu identischen Wortlaut und fehlen ohne spätere `todo_write`-Ereignisse. Keine direkte Bearbeitung im Tab.
- **Dienststatus**: Nutzt offizielle DSH-Slots (`conversation.view`, `conversation.session.header.utilities`) sowie `todo/write`, `exit_plan_mode` und `dsh-markdown:options`; nach DSH-Updates prüfen.
- **Kosten**: Kostenlos.
- **Datenschutz & Speicherung**: Keine Übertragung nach außen und kein eigener Datenordner. Liest `dsh-markdown:options` aus `localStorage`; speichert `.md` nur beim Download-Klick.
- **Region & Sprache**: Keine Einschränkungen. Texte, Uhrzeiten und Anfragen folgen der DSH-Sprache (9 Sprachen).
- **Netzwerk**: Anzeige, Kopieren und Download funktionieren offline; zum Senden über **Fortsetzen** ist die normale Chat-Verbindung nötig.

## Deaktivieren & Deinstallieren

- Deaktivieren: Karte auf der Plug-in-Seite ausschalten; Verläufe und Pläne bleiben erhalten.
- Deinstallieren: `./install.sh --remove` oder **Entfernen**; es bleiben keine Datenordner zurück.
