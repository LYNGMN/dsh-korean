# Terminal-Blöcke

Stellt Shell-Codeblöcke (`bash`, `sh`, `zsh`, `shell`, `fish`, `console`, `terminal`) in DSH-Chats als dunkles Terminalfenster dar, öffnet rechts per Klick das Terminal zur Ausführung und zeigt Live-Ausgaben unter der Karte an.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Aktivieren Sie **Terminal-Blöcke** auf der DSH-Plug-in-Seite.
2. Prüfen Sie bei einem Shell-Codeblock im Chat den Befehl und klicken Sie oben rechts auf Play (`▶`).
3. Rechts öffnet sich der Terminal-Tab, der Befehl läuft und der Bereich **Ausgabe** unter der Karte zeigt Live-Fortschritt und Laufzeit (`Läuft · N s`).
4. Klicken Sie auf Stoppen (`■`) für `Ctrl+C`. Blöcke mit Platzhaltern (`<name>`, `YOUR_API_KEY` usw.) werden ohne Enter eingefügt (`Wartet auf Enter`), damit Sie sie vorher anpassen können.

Anwendungsbeispiele:

- Ein- oder mehrzeilige `bash`-/`zsh`-Befehle per Klick der Reihe nach im rechten Terminal ausführen
- Blöcke über 14 Zeilen ausklappen (`Alle anzeigen`), Zeilenumbruch umschalten oder bereinigte Befehle kopieren
- In **Ausgabe** Text kopieren, auf 2 Zeilen einklappen oder zum Terminal-Tab springen

## Funktionen

| Aktion | Details | Werkzeuge & Steuerung |
|---|---|---|
| Terminal-Karte | Zeichnet `bash`, `sh`, `zsh`, `shell`, `fish`, `console`, `terminal` mit `$`-Präfix (klappt über 14 Zeilen ein). | Slot `conversation.chat.markdown.fence` |
| Ein-Klick-Ausführung | Entfernt `#`-Kommentare/Leerzeilen, verkettet Befehle mit `&&` und stoppt beim ersten Fehler. | Play (`▶`) (`webTerminals`, `sidebarRight`) |
| Live-Ausgabebereich | Zeigt ANSI-Farben und klickbare URLs unter der Karte mit Zeilenzähler, Kopieren, 2-Zeilen-Ansicht und `Nach unten`. | Bereich **Ausgabe** |
| Platzhalterschutz | Erkennt `<name>`, `YOUR_*`, `MY_*`, `REPLACE_ME`, `CHANGE_ME`, `your-*`, `=...` und fügt ohne Start ein (`Wartet auf Enter`). | **Ins Terminal einfügen** / Stoppen (`■`) |
| Laufzeitkontrolle | Sperrt andere Karten während der Ausführung (`zsh`, `bash`, `fish`), markiert **Ausgeführt** und fragt vor Wiederholung nach. | Stoppen (`■`) / Bestätigung |
| Block-Einfügen | Sendet `if`/`for` und Here-Docs (`<<EOF`) per Bracketed Paste in `zsh`/`fish`; in anderen Shells wird in die Zwischenablage kopiert. | Bracketed Paste / Kopie |

Befehle werden erst nach ausdrücklichem Klick auf die Schaltfläche an das lokale DSH-Terminal gesendet.

## Einschränkungen

- **Menge & Größe**: Blöcke über 14 Zeilen werden eingeklappt (`FOLD_THRESHOLD: 14`). Der Ausgabepuffer speichert bis zu 400 Zeilen und 4.096 Spalten (`MAX_COLS`) und kürzt ältere Zeilen.
- **Aufruflimits**: Nicht zutreffend. Keine externen APIs; nutzt nur lokale DSH-Terminaldienste.
- **Anmeldung & Rechte**: Kein Konto/Schlüssel nötig; ausgeführte Befehle laufen lokal mit den Rechten Ihres Terminal-Benutzers.
- **Datenaktualität**: Nicht zutreffend. Live-Terminalausgabe; der Status **Ausgeführt** liegt nur im Speicher und wird beim DSH-Neustart zurückgesetzt.
- **Nicht unterstützte Funktionen**: Andere Sprachen (Python, JSON) und `#!`-Skripte haben keinen Start-Button. End-Erkennung funktioniert nur in `zsh`, `bash` und `fish` (ohne diese fehlen Stopp-Button und Sperre). Automatisches Einfügen von `if`/`for`/Here-Docs funktioniert nur in `zsh` und `fish` (sonst Zwischenablage). Vollbild-TUI-Programme gehören ins rechte Terminal. Hält ein anderes Fenster oder Mobilgerät die Eingabe, wird kopiert.
- **Dienststatus**: Basiert auf `conversation.chat.markdown.fence`, `sidebarRight`, `webTerminals` und einer einmaligen Ende-Markierung in vom Plug-in geöffneten Tabs (`zsh`, `bash`, `fish`); nach DSH-Updates erneut prüfen.
- **Kosten**: Kostenlos.
- **Datenschutz & Speicherung**: Keine externe Übertragung oder Datenträgerspeicherung. Entfernt Steuerzeichen außer `\n` und `\t` gegen Escape-Injektionen.
- **Region & Sprache**: Keine Einschränkungen. Beschriftungen, Hinweise und Dialoge unterstützen alle 9 DSH-Sprachen.
- **Netzwerk**: Nicht erforderlich (sofern der gestartete Befehl kein Netzwerk nutzt).

## Deaktivieren & Deinstallieren

- Deaktivieren: **Terminal-Blöcke** auf der Plug-in-Seite ausschalten, um normale Codeblöcke wiederherzustellen.
- Deinstallieren: `./install.sh --remove` ausführen oder über die Plug-in-Seite entfernen. Keine Konfigurationsdateien verbleiben auf der Festplatte.
