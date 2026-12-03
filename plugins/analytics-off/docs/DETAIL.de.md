# Analyse aus

DSH Desktop versieht Ereignisse in der Oberfläche (App-Start, Senden-Taste, Modellwechsel, Klicks auf Menüs und Plug-in-Schaltflächen usw.) mit Geräte-ID, Konto-ID, App-Version sowie Angaben zu Betriebssystem, CPU und Arbeitsspeicher und sendet sie an den Sammelserver von DeepSeek. In der App gibt es keine Einstellung, um das abzuschalten. Dieses Plug-in schaltet die beiden DSH-Konfigurationszeilen aus, die das erledigen.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Wer das Kit mit `./install.sh` installiert, bekommt dieses Plug-in gleich mit, und es ist eingeschaltet.
2. DSH vollständig beenden (⌘Q) und neu öffnen. Die Konfigurationszeilen werden beim Start festgelegt.
3. Um die Analyse wieder zu senden, die Karte **Analyse aus** auf der Plug-in-Seite ausschalten und DSH neu starten.

## Funktionen

| Ausgeschaltete Zeile | Was sie tat |
|---|---|
| `product-analytics` (`@deepseek-ai/dsh-client-product-analytics`) | Sammelt Ereignisse der Oberfläche mit Geräte-ID, Konto-ID, App-Version, Name und Version des Betriebssystems, CPU-Modell und Kernzahl sowie Arbeitsspeichergröße. Außerdem speichert sie eine bereinigte Kopie dessen, was im Feld für Plug-in-Installationen eingegeben wird. |
| `desktop-product-telemetry` (`@deepseek-ai/dsh-host-product-telemetry-otel`) | Bündelt die Ereignisse alle 30 Sekunden und sendet sie an `https://dsh-otel-collector.deepseeksvc.com/v1/logs`. |

In der Standardkonfiguration von DSH sind beide Zeilen nur im Profil `desktop` aktiv. Dieses Plug-in überschreibt nur `disabled: true` in beiden Zeilen und ändert keine anderen Werte. Der gesamte Oberflächencode von DSH, der sie nutzt, kommt bereits ohne Analyse aus, die App bleibt also unverändert.

## Einschränkungen

- **Menge & Größe**: Schaltet zwei DSH-Konfigurationszeilen aus. Fügt weder Funktionen noch Speicher hinzu.
- **Aufruflimits**: Entfällt. Das Plug-in sendet keine Anfragen.
- **Anmeldung & Berechtigungen**: Nicht nötig. Beide Zeilen sind nur im Profil `desktop` aktiv, andere Profile ändern sich nicht.
- **Datenaktualität**: Nach dem Neustart von DSH wird nichts mehr gesendet. Bereits gesendete Daten liegen auf den Servern von DeepSeek und lassen sich mit diesem Plug-in nicht löschen.
- **Nicht unterstützte Funktionen**: Das Hochladen von Sitzungsprotokollen (`session-telemetry-otel`) bleibt an, weil DSH standardmäßig eine Unterhaltung nur sendet, wenn man selbst Feedback abschickt (`FEEDBACK_ONLY`). Anfragen, die DSH zum Arbeiten braucht, etwa Modellaufrufe, Kontoanmeldung und Update-Prüfung, bleiben gleich. Neue Übertragungen der Vorabversionen von DSH 0.2.3 (etwa personalisierte Empfehlungen) sind noch nicht abgedeckt.
- **Dienststatus**: Auf die Zeilennamen von DSH 0.2.2-rc.5 abgestimmt. Benennt eine neue DSH-Version sie um, kann das Plug-in wirkungslos werden. Die Kit-Tests prüfen die Namen gegen die Originaldatei.
- **Kosten**: Kostenlos.
- **Datenschutz & Speicherung**: Das Plug-in speichert und sendet nichts.
- **Region & Sprache**: Keine Einschränkungen.
- **Netzwerk**: Nicht nötig. Es verringert die Anfragen an den Sammelserver.

## Deaktivieren & Deinstallieren

- Vorübergehend ausschalten: **Analyse aus** auf der Plug-in-Seite ausschalten und DSH neu starten. Die Analyse kehrt zum DSH-Standard zurück.
- Deinstallieren: `./install.sh --remove` ausführen oder auf der Plug-in-Seite entfernen.
