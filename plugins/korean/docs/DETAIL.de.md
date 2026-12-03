# Koreanisches Sprachpaket

Fügt Koreanisch (`ko`) in DeepSeek Harness (DSH) unter Einstellungen → Allgemein → Sprache hinzu und ergänzt eine Schriftarten-Auswahl für Text, Code und Terminal. Nutzt ausschließlich offizielle DSH-Sprach- und Theme-APIs ohne Änderungen an Programmdateien, ohne Konto, Schlüssel oder Internet.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Aktiviere **Koreanisches Sprachpaket** auf der DSH-Plug-in-Seite.
2. Wähle unter **Einstellungen → Allgemein → Sprache** Koreanisch; das Fenster lädt automatisch neu.
3. Wähle unter **Einstellungen → Allgemein** unterhalb der Schriftgröße installierte Schriften für **Textschriftart wählen**, **Code-Schriftart wählen** und **Terminal-Schriftart wählen**.

## Funktionen

| Aktion | Beschreibung | API / Ort |
|---|---|---|
| Koreanisch-Wörterbuch | Registriert `ko` und UI-Wörterbücher auf Basis von DSH `0.2.2-rc.5` (macOS). | `ctx.locale.addLanguage`, `ctx.locale.register` |
| Integrierte Plug-in-Karten | Erweitert `locale.resolveText`, damit integrierte Karten ohne `ko`-Eintrag auf Koreanisch erscheinen. | `packages/ko.json` |
| Automatischer Reload | Lädt das Fenster `250 ms` nach Sprachwechsel in den Einstellungen neu. | `reloadOnLocaleChange` |
| Schriftarten-Auswahl | Prüft per `canvas`-Breitenmessung installierte Kandidaten (11 Text, 29 Code/Terminal) und listet nur verfügbare. | **Einstellungen → Allgemein** (`order: 12`) |
| Empfohlene Schriften | Wendet bei Standardeinstellung einmalig `Pretendard`, `D2Coding` bzw. `IBM Plex Mono` an, falls installiert. | `applyRecommended` |
| Koreanisches Monospace-Fallback | Hängt `D2Coding, NanumGothicCoding` an 24 lateinische Code-Schriften an, damit Koreanisch im Code festbreit bleibt. | `CODE_FONTS` |
| Detailbereich & Umbrüche | Zeigt **DSH Korean** und **Entwickler** auf Detailseiten von `@dsh-korean/*` und bewahrt Zeilenumbrüche. | `plugins.detail.section`, `DETAIL_BREAKS` |

Wörterbücher laufen im Arbeitsspeicher; gewählte Schriftarten speichert DSH selbst (`ctx.theme.setFontFamily`).

## Was unübersetzt bleibt

- macOS-Menüleiste, Tray-Menü, Update- und Willkommensfenster (Hauptprozess-Wörterbuch)
- Rohe Host-Fehlermeldungen und Tool-Beschreibungen
- Interne Modul-IDs (`ui-chat`, `agent-loop`), Dritt-Plug-ins, Marktplatz-Index und `dsh`-CLI-Ausgaben

## Einschränkungen

- **Menge & Größe**: Prüft 11 Text- und 29 Code/Terminal-Kandidaten (5 koreanische Festbreiten- + 24 englische Code-Schriften) und zeigt nur lokal installierte Schriften. Wörterbücher decken DSH `0.2.2-rc.5` (macOS) ab.
- **Aufruflimits**: Nicht zutreffend. Nur lokale DSH-Client-Dienste (`locale`, `theme`, `slots`).
- **Anmeldung & Rechte**: Nicht zutreffend. Kein Konto/Schlüssel; Schrifterkennung nur über lokale Canvas-Messung (`72 px`).
- **Datenaktualität**: Stand DSH `0.2.2-rc.5` (macOS). Neue oder geänderte Texte späterer Versionen bleiben bis zur Paketaktualisierung englisch. Installierte Schriften werden bei jedem Öffnen der Einstellungen neu geprüft.
- **Nicht unterstützte Funktionen**: Übersetzt keine macOS-Hauptprozess-Texte, rohe Host-Fehler/Tool-Texte, externe Plug-ins ohne `ko`-Eintrag, Index-Texte oder `dsh`-CLI. Keine Schriftdateien enthalten; Schriften separat installieren.
- **Dienststatus**: Nutzt DSH-Plug-in-APIs ohne App-Änderung. DSH-Updates an `locale.resolveText` oder Theme-Slots können Zusatzfunktionen beeinträchtigen, während die Grundübersetzung aktiv bleibt.
- **Kosten**: Kostenlos.
- **Datenschutz & Speicherung**: Keine Übertragung nach außen. Schriften bleiben in den DSH-Theme-Einstellungen; Empfehlungsstatus liegt in `localStorage` (`dsh-korean:font-picker:recommended`), Reload-Sperre (`3.000 ms`) in `sessionStorage` (`dsh-korean:locale-reload-at`).
- **Region & Sprache**: Keine Einschränkungen. Fügt Koreanisch (`ko`) hinzu; Schrift-UI unterstützt alle 9 DSH-Sprachen, Entwicklerbereich 10 Sprachen inkl. traditionellem Chinesisch.
- **Netzwerk**: Offline nutzbar.

## Deaktivieren & Deinstallieren

- Deaktivieren: **Koreanisches Sprachpaket** ausschalten; DSH fällt auf die Browser-/OS-Sprache zurück, gewählte Schriften bleiben erhalten.
- Deinstallieren: `./install.sh --remove` oder über die Plug-in-Seite.
