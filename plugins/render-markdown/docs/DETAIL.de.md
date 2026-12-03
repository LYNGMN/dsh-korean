# Markdown

Verbessert Darstellung und Bedienung von Markdown in Chat-Antworten und der rechten Seitenleiste mit sechs integrierten Helfern. Läuft vollständig lokal ohne externe Server, Konten oder API-Schlüssel.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Aktivieren Sie **Markdown** auf der DSH-Plug-in-Seite.
2. Schalten Sie unter **Funktionen** auf der Detailseite Fußnotenvorschau, Diagramme, Pfadlinks, Markdown-Codeblock-Vorschau und Scroll-Schaltflächen einzeln ein oder aus (wirkt sofort ohne Neustart).
3. Nutzen Sie die Funktionen direkt bei Fußnoten, ```` ```mermaid ````-/```` ```mmd ````- oder ```` ```markdown ````-/```` ```md ````-Blöcken im Chat sowie in der Kopfzeile von Dateivorschauen rechts.

Anwendungsbeispiele:

- Auf eine Fußnote im Chat oder in der Vorschau zeigen und per Klick zwischen Text und Fußnote springen
- Ein ```` ```mermaid ````-Diagramm zwischen Grafik und Quelltext umschalten, im Vollbild zoomen oder als SVG/PNG/`.mmd` speichern
- In der Kopfzeile einer Dateivorschau rechts auf Leseansicht (Auge), Gesamte Datei kopieren oder Herunterladen klicken

## Funktionen

| Aktion | Details | Werkzeuge & Optionen |
|---|---|---|
| Fußnotenvorschau | Zeigt Fußnoten beim Überfahren/Fokussieren an und springt per Klick zwischen Text und Fußnote. | Option `footnote` (Standard an) |
| Diagramme | Zeichnet ```` ```mermaid ````-/```` ```mmd ````-Blöcke in DSH-Farben mit Quelltextansicht, Kopieren, Vollbild-Zoom und SVG/PNG/`.mmd`-Export. | Option `mermaid` (Standard an) |
| Pfadlinks | Macht existierende absolute Pfade in Inline-Code der Markdown-Vorschau klickbar (öffnet Datei-Tab oder zeigt über `↗` im Finder). | Option `pathLinks` (Standard an) |
| Markdown-Codeblock-Vorschau | Stellt ```` ```markdown ````-/```` ```md ````-Blöcke im Chat formatiert dar, inklusive Quelltextansicht, Kopieren und `.md`-Speichern. | Option `markdownCard` (Standard an) |
| Scroll-Schaltflächen | Zeigt schwebende Nach-oben-/Nach-unten-Tasten in `/plan`-Ansichten, Markdown-Dokumenten und Text-/Code-Dateien. | Option `scrollNav` (`Aus` · `Beim Scrollen` · `Immer`, Standard `Beim Scrollen`) |
| Dokument- & Dateiwerkzeuge | Fügt `/plan`-Ansichten Alles kopieren / Herunterladen und Text-/Markdown-/Code-/CSV-/TSV-/HTML-Dateiköpfen Leseansicht, Kopieren und Herunterladen hinzu. Ein Klick auf den Pfad im Kopf der Dateivorschau oder Dateiliste (oder Enter) kopiert den vollständigen Pfad. | Immer aktiv |

Dieses Plug-in dient nur Anzeige und Export; Arbeitsbereichsdateien und Chatverlauf werden nicht verändert.

## Einschränkungen

- **Menge & Größe**: Mermaid-Diagramme sind auf 50.000 Zeichen (`MAX_TEXT`) und 500 Kanten (`MAX_EDGES`) mit einem Cache von 60 Einträgen begrenzt. Pfadlinks erkennen Pfade von 4 bis 1.024 Zeichen (`MAX_PATH`) und cachen bis zu 500 Prüfungen. Aus Überschriften erzeugte `.md`-Dateinamen sind auf 60 Zeichen begrenzt. Scroll-Schaltflächen erscheinen erst ab über 160 px Scrollbereich und blenden die jeweilige Richtung innerhalb von 80 px am Rand aus.
- **Aufruflimits**: Nicht zutreffend. Keine externen API-Aufrufe; alles läuft lokal im Browser.
- **Anmeldung & Rechte**: Kein Konto und kein Schlüssel nötig. Vollständiges Kopieren/Herunterladen nutzt DSHs Dienst `remote.workspaceFiles.readBytes`.
- **Datenaktualität**: Nicht zutreffend. Liest direkt den geöffneten Chat, Vorschau-DOM und aktuelle Dateien.
- **Nicht unterstützte Funktionen**: Binäre Tabellen wie `.xlsx` erhalten keine Kopfzeilen-Buttons. Die Leseansicht (Auge) gilt nur für Text- und Markdown-Viewer; der Tab-Zustand bleibt nur im Arbeitsspeicher. Markdown-Karten erlauben nur sichere `http://`-, `https://`- und `mailto:`-Links ohne `innerHTML`.
- **Dienststatus**: Nutzt DSH-Slots (`conversation.chat.markdown.fence`, `sidebar.right.tab.document.action`) und DOM-Strukturen; nach DSH-Updates erneut prüfen.
- **Kosten**: Kostenlos. Nutzt lokal gebündeltes Mermaid ohne kostenpflichtige Dienste.
- **Datenschutz & Speicherung**: Keine Übertragung nach außen. Speichert nur die fünf Optionen in `localStorage` (`dsh-markdown:options`); Tab-Leseansichten bleiben im Arbeitsspeicher.
- **Region & Sprache**: Keine Einschränkungen. Einstellungen, Schaltflächen und Hinweise unterstützen alle 9 DSH-Sprachen.
- **Netzwerk**: Nicht erforderlich. Funktioniert vollständig offline.

## Einstellungen

Einstellbar unter **Funktionen** auf der Detailseite (`localStorage`-Schlüssel: `dsh-markdown:options`):

| Schlüssel | Standard | Bedeutung |
|---|---|---|
| `footnote` | `true` | Fußnoten-Vorschau und Rücksprung |
| `mermaid` | `true` | Mermaid-/mmd-Diagramm-Rendering |
| `pathLinks` | `true` | Klickbare absolute Pfade in Markdown-Vorschauen |
| `markdownCard` | `true` | Formatierte Karten für markdown/md-Blöcke |
| `scrollNav` | `'auto'` | Scroll-Schaltflächen (`'off'`, `'auto'`, `'always'`) |

## Deaktivieren & Deinstallieren

- Deaktivieren: Einzelne Funktionen auf der Detailseite ausschalten oder **Markdown** auf der Plug-in-Seite deaktivieren.
- Deinstallieren: `./install.sh --remove` ausführen oder über die Plug-in-Seite entfernen. Nur der `localStorage`-Eintrag `dsh-markdown:options` bleibt erhalten.
