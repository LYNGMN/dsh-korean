# Subagenten-Baum

Zeigt Subagenten in der Seitenleiste von DSH Desktop verschachtelt unter ihrer übergeordneten Sitzung an. Liest nur den lokalen DSH-Sitzungsstatus ohne Konto, Schlüssel oder Internet.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Aktiviere **Subagenten-Baum** auf der DSH-Plug-in-Seite.
2. Starte oder öffne eine übergeordnete Sitzung mit Subagenten.
3. Prüfe den Zähler am Ende der Elternzeile sowie die darunter eingeblendeten Unterzeilen.
4. Klicke auf eine Unterzeile oder fahre über die Elternzeile und wähle einen Eintrag in der Schwebe-Karte, um die Subagenten-Sitzung zu öffnen.
5. Mit dem Pfeil-Symbol beim Überfahren der Elternzeile klappst du die Unterzeilen ein oder aus.

## Funktionen

| Aktion | Beschreibung | Bedienung |
|---|---|---|
| Zähler-Symbol | Zeigt die Anzahl der Subagenten am Zeilenende; wird blau, sobald mindestens einer läuft. | Ende der Elternzeile |
| Schwebe-Karte | Listet beim Überfahren Subagenten samt Status (Läuft, Fertig, Gestoppt, Bereit) zum Öffnen auf. | Elternzeile überfahren |
| Unterzeilen-Baum | Zeigt unter der Elternzeile eingerückte Zeilen mit Verbindungslinie, Status-Icon und Titel. | Unter Elternzeile |
| Ein-/Ausklappen | Klappt die Unterzeilen einer Elternsitzung ein oder aus. | Überfahren → Pfeil-Button |

Reine Lese- und Navigationsfunktion: erstellt, stoppt oder löscht keine Sitzungen.

## Einschränkungen

- **Menge & Größe**: Speichert bis zu 200 übergeordnete Sitzungen im Arbeitsspeicher. Es gibt kein festes Limit pro Elternsitzung, viele Subagenten verlängern jedoch die Seitenleiste.
- **Aufruflimits**: Nicht zutreffend. Keine externen Dienste; begrenzt interne DSH-Projektionsaktualisierungen auf alle 5 Sekunden pro Sitzung (sofort beim Überfahren).
- **Anmeldung & Rechte**: Nicht zutreffend. Kein Konto, kein API-Schlüssel, keine Zusatzrechte nötig.
- **Datenaktualität**: Abonniert den DSH-Sitzungsstatus in Echtzeit. Noch nie geöffnete Sitzungen laden den Katalog beim ersten Anzeigen im Hintergrund nach.
- **Nicht unterstützte Funktionen**: Schließt Subagenten im Modus `external` aus. Der Einklappstatus bleibt nur im Speicher und wird beim Neustart zurückgesetzt. Erstellen, Stoppen, Umbenennen oder Löschen über den Baum ist nicht möglich.
- **Dienststatus**: Zähler, Schwebe-Karte und Umschalter nutzen offizielle DSH-Slots (`sidebar.session.row.trailing`, `sidebar.session.row.hover`, `sidebar.workspaces.session.row.action`); Unterzeilen werden direkt nach dem DOM-Element eingefügt und können bei UI-Änderungen von DSH entfallen (Symbol und Karte bleiben).
- **Kosten**: Kostenlos.
- **Datenschutz & Speicherung**: Keine externe Übertragung und keine Datenträgerdateien; nur flüchtiger Speicherzustand zur Laufzeit.
- **Region & Sprache**: Keine Einschränkungen. Beschriftungen folgen der aktiven DSH-Sprache (9 Sprachen).
- **Netzwerk**: Offline nutzbar.

## Einstellungen

| Schlüssel | Standard | Bedeutung |
|---|---|---|
| `nestedRows` | `true` | Auf `false` setzen, um Unterzeilen und Umschalt-Button auszublenden und nur Zähler und Schwebe-Karte zu behalten. |

## Deaktivieren & Deinstallieren

- Deaktivieren: Karte auf der Plug-in-Seite ausschalten.
- Deinstallieren: `./install.sh --remove` oder **Entfernen**; es bleiben keine Datenordner zurück.
