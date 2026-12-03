# Auto-Review-Wiederherstellung

Reduziert blockierte Tool-Aufrufe, wenn das DSH-Auto-Review wegen Ratenlimits oder vorübergehender Fehler scheitert. Umschließt ausschließlich Auto-Review-Streams (`purpose: 'auto-review'`), wiederholt transiente Fehler mit Backoff und wechselt nach Ausschöpfung zu manueller Genehmigung.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Aktiviere **Auto-Review-Wiederherstellung** auf der DSH-Plug-in-Seite.
2. Nutze eine Sitzung mit aktiviertem **Auto review**; es arbeitet sofort mit den Standardwerten (`maxRetries: 3`, `initialDelayMs: 500`, `maxDelayMs: 8000`, `jitterRatio: 0.2`, `askOnFailure: true`, `reasonLanguage: 'auto'`).
3. Tritt vor einem Tool-Aufruf ein `429`, `5xx` oder Timeout auf, wartet das Plug-in und wiederholt die Prüfung automatisch.
4. Schlagen alle Versuche fehl, erscheint eine manuelle Genehmigungsabfrage statt einer sofortigen Blockade. Optional lässt sich `fallback` in `cordis.patch.yml` konfigurieren.

## Funktionen

| Aktion | Beschreibung | Hooks / Optionen |
|---|---|---|
| Fehler-Wiederholung | Wiederholt `RATE_LIMIT`, `SERVER`, `TIMEOUT`, `TRANSPORT`, `EMPTY_RESPONSE` sowie `HTTP_429`/`500`/`502`/`503`/`504` mit exponentiellem Backoff (ab 500 ms, max. 8.000 ms, Jitter `0.2`). | Hook `llm/stream` (`purpose: 'auto-review'`) |
| Stream-Pufferung | Sammelt bis zu 2.000 Chunks bzw. 2 MiB pro Versuch, damit bei Wiederholung keine Teilausgaben durchsickern. | `collect`-Puffer |
| Fallback-Modell | Leitet ab Versuch `fallbackAfter` (Standard `2`) an `fallback: { provider, model }` weiter, falls konfiguriert. | `fallback`, `fallbackAfter` |
| Manuelle Genehmigung | Wandelt `AUTO_REVIEW_FAILED` in `ask` mit lokalisierten Hinweisen in 9 Sprachen um. | Hook `tools/pre-execute` (`askOnFailure: true`) |
| Sprache des Ablehnungsgrunds | Bei `reasonLanguage: 'auto'` wird die Anweisung angehängt, den Ablehnungstext in der aktiven DSH-Sprache zu verfassen. | `reasonLanguage` |

Schreibt nichts auf die Festplatte, umgeht niemals echte Ablehnungen (`AUTO_REVIEW_DENIED`) und vergibt niemals eigenmächtig `allow`.

## Einschränkungen

- **Menge & Größe**: Puffert maximal 2.000 Chunks (`MAX_COLLECT_CHUNKS`) oder 2 MiB (`2 * 1024 * 1024` Bytes) pro Stream. Fehlerdetails im Dialog werden auf 240 Zeichen gekürzt. Zulässige Bereiche: `maxRetries` 0–10, `initialDelayMs` 10–60.000 ms, `maxDelayMs` `initialDelayMs`–120.000 ms, `jitterRatio` 0–1.
- **Aufruflimits**: Hebt Kontolimits nicht auf, mildert aber Abbrüche durch Retries und manuelle Nachfrage. Wiederholt keine Auth-/Key-Fehler, `quota`, Kontextlängen-Fehler oder Abbrüche (`AbortError`/`ABORTED`).
- **Anmeldung & Rechte**: Nutzt die in DSH hinterlegten Modell-Zugangsdaten. Bei `askOnFailure` muss ein Mensch bestätigen; in `headless`-Läufen ohne Genehmiger schlägt der Aufruf fehl.
- **Datenaktualität**: Nicht zutreffend. Kein Cache; verarbeitet nur Live-Review-Streams.
- **Nicht unterstützte Funktionen**: Ohne aktives Auto-Review oder bei normalen Chats (`purpose !== 'auto-review'`) wirkungslos. Echte `AUTO_REVIEW_DENIED`-Urteile bleiben bestehen. Wechselt ohne `fallback` kein Modell; manuell bestätigte Fallback-Aufrufe laufen ohne Auto-Review.
- **Dienststatus**: Basiert auf `llm/stream`, `tools/pre-execute` und `AUTO_REVIEW_FAILED`; nach DSH-Updates prüfen.
- **Kosten**: Plug-in kostenlos; Retries und `fallback`-Aufrufe werden vom jeweiligen Modellanbieter regulär berechnet.
- **Datenschutz & Speicherung**: Keine Datenträgerspeicherung. Standardmäßig gehen Retries nur an dasselbe Modell; mit aktiviertem `fallback` wird die Review-Eingabe an den gewählten Fallback-Anbieter gesendet.
- **Region & Sprache**: Keine Einschränkungen. Genehmigungshinweise unterstützen alle 9 DSH-Sprachen; `reasonLanguage: 'auto'` fordert bei nicht-englischer Oberfläche Gründe in der Anzeigesprache an (Englisch bleibt unverändert).
- **Netzwerk**: Internetverbindung für die Modell-API erforderlich. Bei Verbindungsabbruch laufen `TRANSPORT`/`TIMEOUT`-Retries aus und wechseln zur manuellen Genehmigung oder scheitern.

## Deaktivieren & Deinstallieren

- Deaktivieren: Karte auf der Plug-in-Seite ausschalten, um sofort zum Standardverhalten zurückzukehren.
- Deinstallieren: `./install.sh --remove` oder **Entfernen**; hinterlässt keinen Datenordner.
