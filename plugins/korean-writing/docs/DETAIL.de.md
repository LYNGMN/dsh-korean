# Koreanisch schreiben

Fügt den Skill `korean-natural-writing` zur Skill-Liste von DSH hinzu. Er schreibt und überarbeitet koreanische Texte für Leser, etwa Blogbeiträge, Arbeitsdokumente, Social-Media-Beiträge und E-Mails. Sinn und Ton des Originals bleiben erhalten; gekürzt werden nur Übersetzungsstil, Füllwörter und sich wiederholende Satzmuster.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Bei der Installation des Kits mit `./install.sh` wird dieses Plug-in mit installiert und aktiviert. DSH vollständig beenden (⌘Q) und neu öffnen, dann erscheint der Skill in der Liste.
2. Im Chat zum Beispiel „Lass diesen Text natürlich klingen“ oder „Entferne das Übersetzungsstil“ bitten; der Agent liest den Skill und folgt ihm.
3. Zum direkten Aufruf `/korean-natural-writing` ins Eingabefeld tippen und den Text oder die Datei anhängen.
4. Zurück kommt nur der überarbeitete Text ohne Erklärung. Gründe oder einen Vorher-nachher-Vergleich bei Bedarf mit anfragen.

## Funktionen

| Funktion | Was sie tut | Wo |
|---|---|---|
| Schreiben | Klärt Thema, Leser und Ton; ohne Vorgabe in schlichtem, höflichem Koreanisch. | Chat-Anfrage, `/korean-natural-writing` |
| Überarbeiten | Lässt Fakten, Zahlen, Daten, Eigennamen, Links, Zitate und Code unverändert und korrigiert lange Nominalphrasen, doppeltes Passiv, Floskeln am Schluss und aus dem Englischen übernommene Adverbien. Änderungen, die den Sinn verschieben, werden zurückgenommen. | Eingefügter Text, im Chat genannter Text, eine Datei |
| Beispiele und Prüffälle | Liest bei Unklarheit die mitgelieferten Beispiele (`references/examples.md`) und Prüffälle (`references/validation-cases.md`). | Im Skill |
| Eigene Kopie zuerst | Liegt ein gleichnamiger Skill in `~/.dsh/skills` oder `~/.agents/skills`, nutzt DSH diesen und registriert diese Kopie nicht. Skills in `.dsh/skills` oder `.agents/skills` eines Arbeitsbereichs haben in DSH ohnehin Vorrang. | Beim Start von DSH |

## Einschränkungen

- **Menge und Größe**: Ein Skill (49 Zeilen Text und drei Referenzdateien). Beim Aufruf landet dieser Text im Gesprächskontext.
- **Aufrufbegrenzung**: Das Plug-in sendet keine Anfragen. Geschrieben wird vom in DSH gewählten Modell; dessen Grenzen gelten.
- **Anmeldung und Berechtigungen**: Für das Plug-in keine. Ein Modellaufruf braucht eine DSH-Anmeldung oder einen API-Schlüssel. Dateiänderungen laufen über die Schreibfreigabe von DSH.
- **Datenstand**: Die Leitlinien wurden anhand von am 2026-09-16 geprüften Quellen neu geschrieben. Änderungen an koreanischer Rechtschreibung oder Wörterbüchern werden nicht selbst übernommen.
- **Nicht unterstützt**: Erkennt nicht, ob ein Mensch einen Text geschrieben hat, und garantiert nicht, KI-Detektoren zu bestehen. Greift nicht von selbst bei reinen Rechtschreibprüfungen, allgemeinen Fragen oder Codeänderungen. Der Präzisionsmodus mit mehreren Durchgängen für lange Texte ist nicht enthalten. Nur koreanische Texte.
- **Dienststatus**: Hängt von der Skill-Registrierung von DSH (`skills`) ab, geprüft mit DSH 0.2.2-rc.5. Ändert DSH diese Funktion, erscheint der Skill eventuell nicht; im DSH-Protokoll steht dann eine Warnung `[dsh-korean-writing]`.
- **Kosten**: Das Plug-in ist kostenlos. Die Modellnutzung richtet sich nach dem Tarif des in DSH genutzten Modells.
- **Datenschutz und Speicherung**: Das Plug-in speichert und sendet nichts. Der zu überarbeitende Text geht wie der restliche Chat an das Modell von DSH. Bei sensiblen Texten zuerst die Datenrichtlinie des Modellanbieters prüfen.
- **Region und Sprache**: Keine regionalen Grenzen. Nur koreanische Texte; der Skill selbst ist auf Koreanisch. Karte und diese Seite folgen der DSH-Anzeigesprache (9 Sprachen).
- **Netzwerk**: Das Plug-in funktioniert offline. DSH braucht Internet nur für den Modellaufruf.

## Ausschalten oder entfernen

- Vorübergehend ausschalten: **Koreanisch schreiben** im Plug-in-Bildschirm von DSH ausschalten und DSH neu starten.
- Entfernen: `./install.sh --remove` oder im Plug-in-Bildschirm entfernen.
