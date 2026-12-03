# Befehls-Tastenkürzel

Löse Plan, Ziel, Komprimieren, Berechtigungen, Modell und Websuche direkt per Tastatur aus und zeige Planmodus sowie aktuelles Ziel als Chips unter dem Eingabefeld an. Läuft vollständig lokal in DSH ohne Konto, Schlüssel oder Internetverbindung.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Aktiviere **Befehls-Tastenkürzel** auf der DSH-Plug-in-Seite.
2. Beende DSH vollständig (⌘Q) und starte es neu. Unten rechts am Eingabefeld erscheinen die Chips `Ziel · Plan · Suche · Modell`.
3. Nutze die Tastenkürzel im Gespräch. Unter Windows und Linux verwende Strg statt ⌘.

| Aktion | macOS | Windows & Linux |
|---|---|---|
| Planmodus umschalten (`/plan`, `/plan off`) | ⌘⇧P | Ctrl+Shift+P |
| Ziel festlegen oder pausieren (`/goal`) | ⌘⇧G | Ctrl+Shift+G |
| Verlauf komprimieren (`/compact`) | ⌘⇧C | Ctrl+Shift+C (Alt+Shift+C unter Linux) |
| Berechtigungen wählen (`/permission`) | ⌘⌥P | Ctrl+Alt+P |
| Modell wählen (`/model`) | ⌘⇧M | Ctrl+Shift+M |
| Websuche umschalten (Suche-Chip) | ⌘⇧S | Ctrl+Shift+S |

4. Gib ein Ziel ein und drücke ⌘⇧G, um es zu setzen und das Feld zu leeren. Bei leerem Feld pausierst oder setzt du ein Ziel fort.

## Funktionen

| Funktion | Beschreibung | Werkzeuge & Befehle |
|---|---|---|
| Planmodus | Schaltet per Taste oder **Plan**-Chip um; im aktiven Zustand blau gefüllt. | `/plan`, `/plan off` |
| Ziel | Setzt, ändert, pausiert oder setzt ein Ziel aus dem Eingabetext fort und zeigt es im **Ziel**-Chip. | `/goal`, `/goal edit`, `/goal pause`, `/goal resume` |
| Komprimieren | Komprimiert den aktuellen Gesprächsverlauf. | `/compact` |
| Berechtigungen & Modell | Öffnet die integrierten DSH-Auswahlmenüs im Eingabefeld. | `/permission`, `/model` |
| Suche | Schaltet den Suche-Chip des Such-Plug-ins um. | Suche-Chip |
| Tastenkürzel anpassen | Alle Kürzel erscheinen in den DSH-Tastenkürzeln (⌘/ oder Einstellungen → Allgemein → Tastenkürzel bearbeiten). | DSH-Tastenkürzel |

Dieses Plug-in sendet nur einen DSH-Befehl oder öffnet eine DSH-Schaltfläche und ändert weder Dateien noch Einstellungen.

## Einschränkungen

- **Menge & Größe**: Sechs Tastenkürzel und zwei Chips (Plan und Ziel). Bei schmalem Eingabefeld zeigt der Ziel-Chip nur ein Symbol plus Pause-/Blockierstatus.
- **Aufruflimits**: Nicht zutreffend. Ruft keine externen Dienste auf.
- **Anmeldung & Rechte**: Nicht zutreffend. Kein Konto oder Schlüssel nötig. Das Berechtigungskürzel öffnet nur die Auswahl.
- **Datenaktualität**: Zeigt den Live-Zustand des aktuellen Gesprächs aus DSH ohne eigene Datenhaltung.
- **Nicht unterstützte Funktionen**: Ziel löschen hat kein Kürzel (nutze das Banner oder `/goal clear`). Im Web-DSH belegt der Browser ⌘⇧, sodass Kürzel manuell belegt werden müssen. Ist Suche deaktiviert, nennt das Kürzel nur den Grund.
- **Dienststatus**: Nutzt DSHs Kürzel-Dienst und Eingabe-Slots; nach DSH-Updates ggf. erneut prüfen.
- **Kosten**: Kostenlos. Modellaufrufe durch `/compact` oder `/plan` folgen den regulären DSH-Kosten.
- **Datenschutz & Speicherung**: Speichert und sendet nichts. Geänderte Kürzel speichert DSH selbst.
- **Region & Sprache**: Beschriftungen folgen der aktiven DSH-Sprache. Buchstaben stammen von den englischen Befehlen (S für Search, ⌘⌥P da Plan P belegt).
- **Netzwerk**: Offline nutzbar; Internet wird nur benötigt, wenn ein Befehl ein Modell aufruft.

## Deaktivieren & Deinstallieren

- Vorübergehend deaktivieren: Karte auf der Plug-in-Seite ausschalten, um den Standard-Plan-Chip wiederherzustellen.
- Deinstallieren: `./install.sh --remove` ausführen oder auf **Entfernen** klicken. Keine Rückstände.
