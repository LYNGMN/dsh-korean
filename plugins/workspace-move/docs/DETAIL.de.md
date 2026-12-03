# Arbeitsbereich verschieben

Verschiebt Unterhaltungen in der DSH-Seitenleiste in einen anderen Arbeitsbereich oder sendet unerwünschte Sitzungen in den Papierkorb. Arbeitet nur mit lokalen DSH-Sitzungsdaten ohne Konto, Schlüssel oder Internet.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Aktiviere **Arbeitsbereich verschieben** auf der DSH-Plug-in-Seite.
2. Öffne das **…**-Menü der gewünschten Unterhaltung.
3. Wähle **In Arbeitsbereich verschieben**.
4. Wähle das Ziel und klicke auf **Verschieben**.
5. Klicke auf **Schließen** oder auf **Rückgängig**, um den Vorgang zurückzunehmen.
6. Bei der aktuell geöffneten Unterhaltung wähle **Neu starten und verschieben** und starte DSH komplett neu; die Sitzungs-ID bleibt erhalten.

Du kannst eine Unterhaltung auch einfach per **Drag-and-Drop** auf einen anderen Arbeitsbereich ziehen.

## Funktionen

| Aktion | Beschreibung | Bedienung |
|---|---|---|
| Sofort verschieben | Verschiebt eine geschlossene Sitzung samt ID, Titel und Verlauf. | `…`-Menü → **In Arbeitsbereich verschieben** → **Verschieben** |
| Neu starten und verschieben | Plant den Umzug einer offenen Sitzung für den nächsten Start samt Ziel-Abzeichen. | Dialog → **Neu starten und verschieben** |
| Planung abbrechen | Hebt den vorgemerkten Umzug auf. | Dialog → **Planung abbrechen** |
| Drag-and-Drop | Ziehe eine Unterhaltung auf einen anderen Arbeitsbereich. | Seitenleiste |
| Rückgängig | Setzt die verschobene Sitzung zurück in den Ursprungsbereich. | Ergebnis → **Rückgängig** |
| Sitzung löschen | Sendet das Protokoll in den Papierkorb und entfernt es aus der Liste. | `…`-Menü → **Sitzung löschen** |

## Einschränkungen

- **Menge & Größe**: Jeweils eine Sitzung bis standardmäßig 16 MiB komprimiert (`maxArtifactBytes` 16777216 Bytes).
- **Aufruflimits**: Nicht zutreffend. Keine externen Dienste.
- **Anmeldung & Rechte**: Nicht zutreffend. Kein Konto/Schlüssel; nutzt lokal authentifiziertes `/api/workspace-move`.
- **Datenaktualität**: Nicht zutreffend. Direkt auf lokalen Protokollen; vorgemerkte Umzüge laufen beim nächsten Start.
- **Nicht unterstützte Funktionen**: Geöffnete Sitzungen brauchen **Neu starten und verschieben**. Subagenten, fehlende Zielordner oder in anderem Fenster geöffnete Sitzungen sowie Sammelverschiebung werden nicht unterstützt.
- **Dienststatus**: Überbrückt fehlende DSH-Funktion über Header und Listen; nach DSH-Updates prüfen.
- **Kosten**: Kostenlos.
- **Datenschutz & Speicherung**: Keine Übertragung nach außen. Bis zu 5 Backups in `~/.dsh/dsh-workspace-move/backups/`, gelöschte Daten in `~/.Trash`.
- **Region & Sprache**: Keine Einschränkungen. Menüs, Dialoge und Hinweise folgen der aktiven DSH-Sprache.
- **Netzwerk**: Offline nutzbar.

## Deaktivieren & Deinstallieren

- Deaktivieren: Karte auf der Plug-in-Seite ausschalten.
- Deinstallieren: `./install.sh --remove` oder **Entfernen**; `~/.dsh/dsh-workspace-move/` bei Bedarf manuell löschen.
