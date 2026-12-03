# Eingabetaste

Wähle in DSH Desktop, ob Enter sendet oder eine neue Zeile einfügt, verarbeite Enter bei koreanischer IME-Eingabe mit einem Tastendruck und erhalte Text hinter dem Cursor bei Auswahl aus dem `/`- oder `@`-Menü. Arbeitet rein lokal über Browser-Ereignisse und `localStorage` ohne Konto, Schlüssel oder Internet.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Aktiviere **Eingabetaste** auf der DSH-Plug-in-Seite.
2. Wähle unter **Einstellungen → Allgemein → Beim Drücken von Enter** den Modus **Senden** (Standard) oder **Zeilenumbruch**.
3. Bei koreanischer IME-Eingabe genügt ein einzelnes Enter zum Senden (bzw. für einen Zeilenumbruch).
4. Wenn vor vorhandenem Text `/befehl` oder `@erwähnung` per Tab oder Enter ausgewählt wird, bleibt der nachfolgende Text erhalten.

## Funktionen

| Aktion | Beschreibung | Einstellung / Mechanismus |
|---|---|---|
| Senden / Zeilenumbruch | Fügt **Beim Drücken von Enter** in den allgemeinen Einstellungen hinzu. | **Einstellungen → Allgemein → Beim Drücken von Enter** |
| Warteschlange bei Betrieb | Normales Senden während einer Antwort landet immer in der Warteschlange; direktes Lenken erfordert die feste Kombination. | `Cmd+Enter` (Senden) / `Shift+Cmd+Enter` (Zeilenumbruch), Windows `Ctrl` |
| Schutz vor Leer-Lenkung | Blockiert `Cmd/Ctrl+Enter` bei leerem Feld im Status `stop`, damit Warteschlangen-Einträge nicht gesammelt losgeschickt werden. | `busyMode === 'stop'`-Schutz |
| Einmal-Enter bei Koreanisch-IME | Merkt sich Enter während koreanischer IME-Komposition, sendet 30 ms nach `compositionend` einmal nach und filtert Duplikate (100 ms). | Koreanischer IME-Handler |
| Textschutz nach Autovervollständigung | Sichert Klartext hinter dem Cursor vor Tab/Enter, prüft nach 0, 80 und 300 ms und stellt verlorenen Text per synthetischem `paste` wieder her. | `TAIL_CHECKS_MS`-Schutz |

Speichert nur `dsh-enter-keys:enterKey` im `localStorage` des Browsers, ohne Protokolle oder Servereinstellungen zu ändern.

## Tastenbelegung

| Taste | Senden (Standard) | Zeilenumbruch |
|---|---|---|
| Enter | Senden (während Antwort: **immer Warteschlange**) | Zeilenumbruch |
| Shift+Enter | Zeilenumbruch | Zeilenumbruch |
| Cmd+Enter (Windows: Ctrl+Enter) | **Sofort lenken** (bei leerem Feld blockiert) | Senden (während Antwort: **immer Warteschlange**, leer blockiert) |
| Shift+Cmd+Enter (Windows: Shift+Ctrl+Enter) | - | **Sofort lenken** |

Bei geöffnetem `/`- oder `@`-Menü bestätigt Enter in beiden Modi den Eintrag.

## Einschränkungen

- **Menge & Größe**: Speichert nur eine Einstellung (`send` oder `newline`), ohne Zeichenlimit. Der Textschutz stellt nur reinen Klartext hinter dem Cursor wieder her.
- **Aufruflimits**: Nicht zutreffend. Keine externen Dienste.
- **Anmeldung & Rechte**: Nicht zutreffend. Kein Konto, Schlüssel oder Serverrecht nötig.
- **Datenaktualität**: Nicht zutreffend. Keine externen Daten; Änderungen synchronisieren sich per `storage`-Ereignis sofort zwischen DSH-Fenstern.
- **Nicht unterstützte Funktionen**: Andere IMEs (Japanisch, Chinesisch usw.) nutzen das DSH-Standardverhalten. Kein Textschutz bei Mausklick oder wenn nicht editierbare Chips/Zitate (`contenteditable="false"`) hinter dem Cursor stehen. IME-Wartezeit läuft nach 1.000 ms ab.
- **Dienststatus**: Nutzt Event-Capture in `conversation.input.overlay` und synthetisches `paste`; DSH-Updates an DOM oder Keymap können die Funktion beeinträchtigen.
- **Kosten**: Kostenlos.
- **Datenschutz & Speicherung**: Sendet keine Eingaben nach außen. Nur `dsh-enter-keys:enterKey` wird in `localStorage` gespeichert.
- **Region & Sprache**: Keine Einschränkungen. Einstellungs-UI unterstützt alle 9 DSH-Sprachen; IME-Einzel-Enter zielt auf koreanisches IME.
- **Netzwerk**: Offline nutzbar.

## Einstellungen & Speicherung

- Schlüssel: `dsh-enter-keys:enterKey` in `localStorage` (Standard `send`, Werte `send` | `newline`)
- Ort: **Einstellungen → Allgemein → Beim Drücken von Enter**

## Deaktivieren & Deinstallieren

- Deaktivieren: **Eingabetaste** ausschalten stellt sofort das ursprüngliche DSH-Verhalten wieder her.
- Deinstallieren: `./install.sh --remove` oder über die Plug-in-Seite entfernen.
