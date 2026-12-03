# Mobiles Gerät

Verfolge DSH-Sitzungen, sende Nachrichten, beantworte Freigaben und Fragen und prüfe Codeänderungen über eine installierbare Web-App (PWA) auf deinem Smartphone. Das Gateway lauscht nur auf `127.0.0.1:3090` und nutzt Cloudflare Tunnel und Cloudflare Access für den Fernzugriff.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Aktiviere **Mobiles Gerät** auf der DSH-Plug-in-Seite.
2. Installiere `cloudflared` auf deinem Mac und richte Cloudflare Tunnel sowie eine Access-App ein (siehe [Cloudflare-Anleitung](setup-cloudflare.en.md)).
3. Führe im Kit-Ordner das Setup-Skript aus, um Smartphone-URL, Team-Domain, AUD-Tag, erlaubte E-Mails und Tunnel-Token zu speichern:
   ```bash
   node plugins/handheld/scripts/configure.mjs
   ```
4. Starte DSH Desktop neu.
5. Öffne `https://<deine-domain>/h/` auf dem Smartphone, melde dich über Access an und füge die Seite zum Home-Bildschirm hinzu.
6. Öffne die App über das Home-Symbol und aktiviere Push-Benachrichtigungen in den Einstellungen.

## Funktionen

| Aktion | Beschreibung | Pfad / Funktion |
|---|---|---|
| Sitzungen & Bereiche | Sitzungen und Arbeitsbereiche anzeigen, neue Sitzungen starten oder Verläufe verzweigen (`fork`). | `/h/`, `/h/api/sessions`, `/h/api/workspaces` |
| Live-Chat & Senden | Streaming-Antworten, Gedankengang und Tool-Ausgaben lesen; im Betrieb als Warteschlange oder direkt (`steer`) senden. | `/h/live`, `/h/api/sessions/:id/prompt` |
| Warteschlange & Stopp | Wartende Nachrichten bearbeiten, löschen oder vorziehen und laufende Vorgänge abbrechen. | `/h/api/sessions/:id/queue/:itemId`, `cancel` |
| Freigaben & Fragen | Freigaben, Fragen und Planprüfungen manuell bestätigen oder ablehnen (keine automatische Freigabe). | `/h/api/pending/:id` |
| Web-Push-Meldungen | Sendet VAPID-Push (`ES256`) bei Freigaben, Fragen, Planprüfungen und Rundenende (bis zu 20 Geräte). | `/h/api/push/*` |
| Diffs, Docs & Git-Phasen | Diffs je Runde/Tool, Arbeitsbereichs-Markdown (`.md`/`.markdown`), Checklisten und schreibgeschützte Git-Phasen prüfen. | `DiffSheet`, `document`, `stages` |
| Befehle, Modelle & Subagenten | Slash-Befehle ausführen, Modell wechseln, Spracheingabe im Browser nutzen und Subagenten mitlesen. | `commands`, `model`, `subagents` |

Schreibzugriffe erfolgen ausschließlich beim Senden von Nachrichten, Ändern der Warteschlange, Abbrechen, Modellwechsel oder Beantworten von Freigaben/Fragen; Git-Phasen, Dokumente und Subagenten sind schreibgeschützt.

## Einschränkungen

- **Menge & Größe**: Nachrichten und Befehle bis 100.000 Zeichen; API-Body bis 256 KiB; WebSocket-Frames bis 64 KiB (darüber aufgeteilt); Sitzungscache bis 512 KiB. Verlauf lädt 20 Nachrichten je Seite (30 für Arbeitsstatus, 100 je Plan-Scan), Markdown-Dateien bis 512 KiB und Git-Phasen bis zu 40 Repos, 20 Commits und 30 offene Dateien. Maximal 4 Live-Sitzungen je Verbindung (30 inaktive Feeds, 200 gesamt) und 20 Push-Abos.
- **Aufruflimits**: Kein eigenes Plug-in-Limit, abhängig von Cloudflare-Tunnel/Access-Sitzungsdauer (24 h empfohlen) und Push-Diensten der Browser (Apple, Google, Mozilla, Microsoft). Access-Schlüssel werden frühestens alle 30 s neu geladen und nach 1 h erneuert.
- **Anmeldung & Rechte**: Erfordert Cloudflare-Konto, verbundene Domain und Access-Anmeldung (`teamDomain`, `audience`, `allowedEmails`). Ohne Access-Konfiguration werden alle externen Anfragen abgelehnt.
- **Datenaktualität**: Sitzungen, Nachrichten, Warteschlangen und Freigaben werden per WebSocket live synchronisiert. Git-Phasen werden bei Abruf gelesen (Cache: 30 s für PR, 60 s für Basis-Branch, 10 s für Repos).
- **Nicht unterstützte Funktionen**: Keine Bild-/Dateianhänge vom Smartphone; Subagenten sind nur lesbar; kein Öffnen von Dateien außerhalb des Arbeitsbereichs oder anderer Dateitypen als Markdown; kein direktes `git push`/`merge`/Deploy; keine Änderung von DSH-Einstellungen. Unter iOS sind Push-Meldungen erst ab iOS 16.4 und über die Safari-Home-App verfügbar.
- **Dienststatus**: DSH Desktop muss auf dem Mac aktiv und verbunden bleiben. Nach DSH- oder `cloudflared`-Updates erneut prüfen.
- **Kosten**: Das Plug-in ist kostenlos. Für den Fernzugriff werden eine eigene Domain und ein Cloudflare-Konto (kostenlos oder kostenpflichtig) benötigt.
- **Datenschutz & Speicherung**: Gespräche und Code verbleiben auf dem Mac; Fernzugriff läuft nur über deinen eigenen Cloudflare Tunnel und Access. Konfiguration (`config.json`, `settings.json`), VAPID-Schlüssel (`vapid.json`), Abos (`subscriptions.json`) und `tunnel-token` liegen mit Rechten `0600` (Ordner `0700`) in `~/.dsh/dsh-handheld/` (bzw. `$DSH_HOME/dsh-handheld/`). Entwürfe und Ansichtsoptionen bleiben im Mobilbrowser.
- **Region & Sprache**: Keine regionalen Sperren. Die Plug-in-Karte unterstützt 9 Sprachen; Mobile-App und Push-Texte unterstützen 10 Sprachen (Deutsch, Englisch, Koreanisch, Japanisch, Chinesisch vereinfacht/traditionell, Spanisch, Französisch, Russisch, Portugiesisch).
- **Netzwerk**: Für Fernzugriff, Access-Anmeldung und Web-Push ist auf Mac und Smartphone Internet erforderlich.

## Einstellungen & Verbindung

| Eintrag | Pfad / Standardwert | Bedeutung |
|---|---|---|
| Gateway | `127.0.0.1:3090` (Pfad `/h/`) | Lokales HTTP- und WebSocket-Gateway |
| Datenordner | `~/.dsh/dsh-handheld/` (`$DSH_HOME/dsh-handheld/`) | Speichert `config.json`, `settings.json`, `vapid.json`, `subscriptions.json`, `tunnel-token` |
| `scripts/configure.mjs` | `--origin`, `--team`, `--aud`, `--emails` | Einrichtungshelfer für Cloudflare Tunnel & Access |

## Deaktivieren & Deinstallieren

- Nur Fernzugriff stoppen: `"tunnel": false` in `~/.dsh/dsh-handheld/config.json` setzen und DSH Desktop neu starten oder den Tunnel in Cloudflare löschen.
- Deaktivieren oder entfernen: **Mobiles Gerät** auf der Plug-in-Seite ausschalten oder `./install.sh --remove` ausführen; `~/.dsh/dsh-handheld/` bei Bedarf manuell löschen.
