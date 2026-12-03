# Modell-Ersatzschlüssel

Speichert bis zu 4 Ersatz-API-Schlüssel (Slots 2–5) pro Modellanbieter und wechselt automatisch zum nächsten nutzbaren Schlüssel, wenn vor der ersten Ausgabe ein Auth- (401/403), Kontingent-/Guthaben- (402) oder Rate-Limit-Fehler (429) auftritt. Das Hauptfeld bleibt unverändert; die Umleitung läuft über `*_ACTIVE_KEY`.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Aktivieren Sie **Modell-Ersatzschlüssel** auf der DSH-Plug-in-Seite.
2. Öffnen Sie unter **Einstellungen → Modelle** `llm-deepseek` (`DEEPSEEK_API_KEY`) oder einen `llm-pi-ai`-Anbieter mit `apiKeyEnv` und speichern Sie den Hauptschlüssel.
3. Geben Sie im Bereich **Modell-Ersatzschlüssel** darunter ab Schlüssel 2 Ersatzschlüssel ein und klicken Sie auf **Schlüssel speichern**.
4. Wählen Sie im Chat **Modellschlüssel** (`/model-keys`) im `/`-Menü oder geben Sie einen Befehl ein.

Beispielbefehle:

- `/model-keys` — Status aller Anbieter-Slots anzeigen
- `/model-keys next deepseek-official` — zum nächsten Schlüssel wechseln
- `/model-keys sync deepseek-official` — zu Schlüssel 1 (Hauptschlüssel) zurückkehren

## Funktionen

| Aktion | Details | Werkzeuge & Befehle |
|---|---|---|
| Automatischer Wechsel | Wechselt zum nächsten nutzbaren Schlüssel und wiederholt die Anfrage bei Fehlern vor sichtbarer Ausgabe. | `llm/stream`-Hook |
| Ersatzschlüssel-Panel | Speichert Ersatzschlüssel (2–5) unter Einstellungen → Modelle mit Maskierung und Aktiv-Anzeige. | Einstellungen → Modelle → **Modell-Ersatzschlüssel** |
| Statusabfrage | Zeigt den Slot-Status (`active`, `ready`, `resting`) als Text oder JSON ohne Schlüsselwerte. | `/model-keys status [route]` / `/model-keys describe <route>` |
| Manueller Wechsel | Schaltet weiter oder kehrt zu Schlüssel 1 zurück und leert Sperrzeiten. | `/model-keys next <route>` / `/model-keys sync <route>` |
| Wechselprotokoll | Zeigt bis zu 50 letzte Entscheidungen und den Umleitungsstatus. | `/model-keys log [route]` |
| Speichern per Befehl | Speichert Schlüssel per `REF=Wert`-Zeilen. | `/model-keys set <REF=Wert>` |

Speichert nur Ersatzschlüssel und `*_ACTIVE_KEY` im DSH-Zugangsdatenspeicher, ohne das Hauptschlüsselfeld zu überschreiben.

## Einschränkungen

- **Menge & Größe**: Das UI-Panel unterstützt 4 Ersatzschlüssel pro Anbieter (2–5; `spareSlots` erlaubt 1–9 in der Konfiguration). Das Wechselprotokoll im Speicher hält maximal 50 Einträge.
- **Aufruflimits**: Kein eigenes Limit; 429-Schlüssel pausieren 60 Sekunden (`rateLimitCooldownMs: 60000`), abgelehnte oder erschöpfte Schlüssel (401/402/403) pausieren 6 Stunden (`rejectedCooldownMs: 21600000`).
- **Anmeldung & Rechte**: Gilt nur für Anbieter mit benanntem `apiKeyEnv` (`llm-deepseek`, `llm-pi-ai`). Konto-/OAuth-Anbieter (z. B. `deepseek-account`) haben kein Panel. Schreibgeschützte Speicher erlauben kein Speichern.
- **Datenaktualität**: Anbieter-Cache gilt bis zu 3 Sekunden (`DISCOVERY_TTL_MS: 3000`). Pausen und Protokoll liegen nur im Arbeitsspeicher und werden beim DSH-Neustart gelöscht.
- **Nicht unterstützte Funktionen**: Kein Wechsel nach bereits begonnener Ausgabe (`text-delta`, `reasoning-delta`, `tool-call-start`, `tool-call-delta`). Netzwerk-/Timeout-Fehler, Kontextüberlauf, ungültige Anfragen und Abbrüche lösen keinen Wechsel aus. Mehrere Schlüssel desselben Kontos teilen sich ein Guthaben.
- **Dienststatus**: Kapselt DSHs `credentials.resolve`; nach DSH-Updates erneut prüfen.
- **Kosten**: Kostenloses Plug-in; API-Gebühren richten sich nach Ihren Anbieterkonten.
- **Datenschutz & Speicherung**: Schlüssel verbleiben lokal im DSH-Zugangsdatenspeicher (`~/.dsh/.credentials.yaml`, Modus 600) und werden weder nach außen gesendet noch in Logs oder `/api/dsh-model-key-failover/providers` ausgegeben.
- **Region & Sprache**: Keine regionalen Einschränkungen. Panels, `/`-Menü und Meldungen unterstützen alle 9 DSH-Sprachen.
- **Netzwerk**: Verwaltung funktioniert offline; automatischer Wechsel erfolgt bei Online-Modellanfragen.

## Einstellungen

| Schlüssel | Standard | Bedeutung |
|---|---|---|
| `spareSlots` | `4` | Anzahl Ersatzschlüssel-Slots pro Anbieter (1–9) |
| `rateLimitCooldownMs` | `60000` | Pause nach Rate-Limit 429 (ms, 60 s) |
| `rejectedCooldownMs` | `21600000` | Pause nach Ablehnung/Erschöpfung (ms, 6 h) |
| `exclude` | `[]` | Ausgeschlossene Anbieter-Routen |

## Deaktivieren & Deinstallieren

- Deaktivieren: Schalten Sie **Modell-Ersatzschlüssel** auf der Plug-in-Seite aus, um die Umleitung zu beenden.
- Deinstallieren: Führen Sie `./install.sh --remove` aus oder entfernen Sie das Plug-in über die UI. Gespeicherte `*_API_KEY_2`–`_5` und `*_ACTIVE_KEY` verbleiben im Speicher, sofern nicht manuell entfernt.
