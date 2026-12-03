# Suche

Bindet 12 Websuchmaschinen (Exa, Brave, Naver, Kakao Daum, You.com, Parallel, Keenable, Tavily, TinyFish, Jina, Firecrawl und Bing) in DSH ein und ergänzt **Automatische Suche** (`auto`) in festgelegter Reihenfolge, kombinierte Korea-Modi (`korea`, `korea-group`, `korea-seq`), die Suchgruppe im `/`-Menü (`/search`, `/exa`, `/brave`) sowie eine **Suche**-Schaltfläche pro Chat.

Kein offizielles Exa-, Brave- oder DeepSeek-Plug-in.

## Verwendung

1. Aktivieren Sie **Suche** auf der DSH-Plug-in-Seite.
2. Wählen Sie auf dieser Plug-in-Seite die Standard-Suchmaschine (`auto`), ordnen Sie **Reihenfolge der automatischen Suche** und hinterlegen Sie bei Bedarf API-Schlüssel sowie **Ergebnisse pro Suche** (gilt ohne Neustart ab der nächsten Suche).
3. Fragen Sie im Chat normal an oder wählen Sie `/search`, `/exa` bzw. `/brave` aus der Suchgruppe im `/`-Menü, um Motor und Trefferzahl einmalig vorzugeben.
4. Über die Schaltfläche **Suche** unter dem Eingabefeld fixieren Sie einen Motor oder schalten die Suche für diesen Chat aus (Neustart setzt auf `auto` zurück). Sie können auch `/search off` eingeben, um diesem Chat die Suchwerkzeuge zu nehmen, `/search on`, um sie zurückzugeben, und `/search` mit Leerzeichen und Enter zeigt den Zustand.

Beispielbefehle:

- `/search ko Seoul weather` — durchsucht Naver und Kakao gemeinsam (gemeinsame Treffer zuerst)
- `/search naver 30 Seoul weather` — holt einmalig bis zu 30 Treffer von Naver
- `/search exa max Seoul weather` — nutzt einmalig das Exa-Maximum (100 Treffer)
- `/exa Seoul weather` · `/brave 10 Seoul weather` — direkte Suche mit Exa oder Brave
- `/search off` · `/search on` — Suchwerkzeuge in diesem Chat entfernen oder zurückgeben (`/search` mit Leerzeichen und Enter zeigt den Zustand)

## Funktionen

| Aktion | Details | Werkzeuge & Befehle |
|---|---|---|
| Automatische Suche | Probiert aktivierte Engines der **Reihenfolge** nach durch, wechselt bei Fehlern/leeren Treffern/Limits (402/429) weiter und überspringt Engines ohne nötigen Schlüssel. | `web_search` (Standard `auto`) / `/search auto` |
| 12 Einzel-Engines | Bietet 6 Engines ohne Schlüsselpflicht (`you`, `parallel`, `keenable`, `tavily`, `firecrawl`, `bing`) und 6 mit Schlüsselpflicht (`exa`, `brave`, `tinyfish`, `jina`, `naver`, `kakao`). | `engine_search`, `exa_search`, `brave_search` |
| Korea-Kombinationen | Naver + Kakao gemischt (`korea`/`ko`), nach Engine gruppiert (`korea-group`/`ko-group`) oder nacheinander (`korea-seq`/`ko-seq`). | `/search ko`, `/search ko-group`, `/search ko-seq` |
| Einmalige `/`-Befehle | Setzt Engine und Trefferzahl (`1`–`100` oder `max`) für eine Anfrage und klappt sich als Chip `Suche · Engine` ein. | `/search`, `/exa`, `/brave` |
| Chat-Suchschalter | Fixiert einen Motor für `web_search` im Chat oder deaktiviert Suchtools, während `web_fetch` aktiv bleibt. | Schaltfläche **Suche** am Eingabefeld, `/search off`, `/search on`, `/search` (Zustand) |

Sendet Suchanfragen an die gewählten externen Anbieter und speichert nur Reihenfolge, Trefferzahlen und API-Schlüssel lokal in DSH.

## Einschränkungen

- **Menge & Größe**: Standardmäßig 10 Treffer (`DEFAULT_COUNT: 10`); Befehle akzeptieren `1`–`100` oder `max`, begrenzt auf das jeweilige Engine-Maximum: 100 bei Exa, Naver, Firecrawl, You.com (mit Schlüssel); 50 bei Kakao, Keenable, You.com (ohne Schlüssel); 20 bei Brave, Tavily, Jina, Parallel (mit Schlüssel); 10 bei TinyFish, Bing und Parallel (ohne Schlüssel, fest). Exa-Snippets standardmäßig 400 Zeichen (max. 2.000). Befehlsargumente max. 4.000 Zeichen (`MAX_ARGS`).
- **Aufruflimits**: You.com (100/Tag ohne Schlüssel, ~20.000 in 60 Tagen mit Schlüssel), Keenable (1.000/Std. pro IP ohne Schlüssel, 100.000/Monat mit Schlüssel), Naver (25.000/Tag), Kakao (30.000/Tag), TinyFish (12.000/Tag, 30/Min.), Tavily (kleines Tageslimit ohne Schlüssel, 1.000 Credits/Monat mit Schlüssel), Firecrawl (kleines IP-Limit ohne Schlüssel, 1.000 Credits/Monat / max. 500 Suchen mit Schlüssel), Exa ($10/Monat ~1.400), Brave ($5/Monat ~1.000), Jina (10 Mio. Token bei Registrierung ~1.000), Parallel (leichtes Limit ohne Schlüssel, $5/Monat ~5.000 mit Schlüssel), Bing (kein festes Kontingent; häufige Nutzung kann blockiert werden oder CAPTCHAs auslösen). Bei 402/429 (oder Firecrawl 403 ohne Schlüssel) pausiert `auto` die Engine 10 Minuten (`QUOTA_COOLDOWN_MS`). Timeout pro Engine 20 s (`timeoutMs`, 1–60 s), `auto`-Gesamtbudget 50 s (`AUTO_BUDGET_MS`).
- **Anmeldung & Rechte**: Exa, Brave, TinyFish, Jina, Naver (`NAVER_CLIENT_ID` + `NAVER_CLIENT_SECRET`) und Kakao (`KAKAO_REST_API_KEY`, nur REST-API-Schlüssel) benötigen Schlüssel und werden ohne diese in `auto` übersprungen. You.com, Parallel, Keenable, Tavily, Firecrawl und Bing laufen ohne Schlüssel. Schreibgeschützte Speicher erlauben kein UI-Speichern.
- **Datenaktualität**: Live-Websuchergebnisse zum Anfragezeitpunkt. Per Befehl gewährte Trefferzahlen (`createCountGrants`) gelten 30 Minuten (`COUNT_GRANT_MS`).
- **Nicht unterstützte Funktionen**: `/search`, `/exa` und `/brave` erlauben keine Dateianhänge. Die Auswahl der **Suche**-Schaltfläche pro Chat liegt nur im Speicher (Reset auf `auto` bei Neustart) und greift nicht, wenn `web_search` ein anderes Plug-in nutzt. Bing-CAPTCHA-Seiten werden als Fehler gemeldet und nicht umgangen. Firecrawl ohne Schlüssel kann hinter VPNs/Proxys 403 liefern. Die Zeilen `/search off` und `/search on` nehmen keine Frage, und der ausgeschaltete Zustand liegt nur im Speicher: Ein DSH-Neustart schaltet die Suche wieder ein.
- **Dienststatus**: Kostenlose Kontingente und Anbieter-APIs können sich ändern (Naver nutzt primär NAVER API HUB und fällt bei 401/403 auf `openapi.naver.com` zurück).
- **Kosten**: Plug-in kostenlos; schlüssellose und Gratis-Kontingente sind kostenfrei, darüber hinausgehende Nutzung oder Aufpreise (Exa >10 Treffer, Parallel mit Schlüssel >10, Firecrawl 2 Credits je 10 Treffer, Jina-Tokens) gehen zulasten der Anbieterkonten.
- **Datenschutz & Speicherung**: Suchbegriffe gehen an die gewählten externen Engines. Schlüssel bleiben lokal im DSH-Zugangsdatenspeicher (Exa und Brave prüfen zusätzlich `~/.dsh/exa-api-key`, `~/.dsh/brave-api-key` sowie Umgebungsvariablen), werden in Fehlern mit `***` maskiert und nie über `/api/dsh-search/*` ausgegeben. Reihenfolge und Mengen landen im Profil; Chat-Fixierung und Pausen nur im Arbeitsspeicher.
- **Region & Sprache**: Keine regionalen Sperren; Firecrawl ohne Schlüssel und Bing hängen teils von IP/Netz ab. UI in allen 9 DSH-Sprachen; Bing-Standardmarkt `ko-KR`, SafeSearch `moderate`.
- **Netzwerk**: Internetverbindung zwingend erforderlich; offline schlagen Suchanfragen fehl.

## Einstellungen

| Schlüssel | Standard | Bedeutung |
|---|---|---|
| `autoOrder` | `exa, brave, you, parallel, keenable, tavily, tinyfish, jina, firecrawl, naver, kakao, bing` | Reihenfolge & Auswahl für `auto` |
| `count` / `counts` | `10` | Standard-Trefferzahl je Engine |
| `timeoutMs` | `20000` | Zeitlimit pro Engine (ms, 1.000–60.000) |
| `bingMarket` | `'ko-KR'` | Bing-`mkt` und `Accept-Language` |
| `safeSearch` | `'moderate'` | SafeSearch für Brave und Bing (`off`, `moderate`, `strict`) |
| `exa.type` / `exa.snippetChars` | `'auto'` / `400` | Exa-Suchtyp und Auszugslänge (max. 2.000) |

## Deaktivieren & Deinstallieren

- Deaktivieren: **Suche** auf der Plug-in-Seite ausschalten; falls `web.searchProvider` auf eine dieser Engines zeigt, unter **Einstellungen → Websuche und Abruf** umstellen.
- Deinstallieren: `./install.sh --remove` ausführen oder über die Plug-in-Seite entfernen. Schlüssel im Speicher bzw. in `~/.dsh/exa-api-key` und `~/.dsh/brave-api-key` bleiben bis zum manuellen Löschen erhalten.
