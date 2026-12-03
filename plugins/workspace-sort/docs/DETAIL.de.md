# Arbeitsbereich sortieren

Legt pro Arbeitsbereich in der DSH-Seitenleiste eine eigene Sortierung und Richtung fest. Nutzt nur lokale DSH-Sitzungsdaten und Erstellungszeitstempel ohne Konto, Schlüssel oder Internet.

Kein offizielles DeepSeek-Plug-in.

## Verwendung

1. Aktiviere **Arbeitsbereich sortieren** auf der DSH-Plug-in-Seite.
2. Öffne das **…**-Menü (oder Rechtsklick) eines Arbeitsbereichs in der Seitenleiste.
3. Fahre über **Sortieren nach** und wähle ein Kriterium (**Zuletzt aktualisiert**, **Erstellungsdatum**, **Name**, **Benutzerdefiniert**).
4. Wähle bei Bedarf unten **Absteigend** oder **Aufsteigend** (Zeitwerte starten absteigend, Namen aufsteigend; bei Benutzerdefiniert deaktiviert).
5. Häkchen zeigen die aktive Auswahl, die sofort nur für diesen Ordner gilt.

## Funktionen

| Aktion | Beschreibung | Bedienung |
|---|---|---|
| Zuletzt aktualisiert | Sortiert Sitzungen nach der letzten Aktivität (`updatedAt`). | Menü → **Sortieren nach** → **Zuletzt aktualisiert** |
| Erstellungsdatum | Sortiert nach dem Erstellungszeitpunkt (`createdAt`). | Menü → **Sortieren nach** → **Erstellungsdatum** |
| Name | Sortiert Titel natürlich (Hangul vor Latein, Zahlen nach Wert). | Menü → **Sortieren nach** → **Name** |
| Benutzerdefiniert | Beendet automatisches Sortieren und behält manuelle Anordnung bei. | Menü → **Sortieren nach** → **Benutzerdefiniert** |
| Richtung wechseln | Schaltet zwischen **Absteigend** und **Aufsteigend** um. | **Sortieren nach** → **Absteigend** / **Aufsteigend** |
| Automatisch pflegen | Sortiert gewählte Ordner bei Updates neu; manuelles Ziehen schaltet auf Benutzerdefiniert zurück. | Automatisch in Seitenleiste |

Ändert nur die Anzeigereihenfolge (`setSessionOrder`) des gewählten Ordners und Browser-Einstellungen, ohne Verläufe oder andere Ordner anzutasten.

## Einschränkungen

- **Menge & Größe**: Keine Sitzungsbegrenzung. Fixierte Sitzungen bleiben oben, archivierte unten; Einträge ohne Titel oder Zeit landen am Gruppenende.
- **Aufruflimits**: Nicht zutreffend. Keine externen Dienste; nutzt nur lokal authentifiziertes `GET /api/workspace-sort/created` für **Erstellungsdatum**.
- **Anmeldung & Rechte**: Nicht zutreffend. Kein Konto und kein Schlüssel nötig.
- **Datenaktualität**: Sortiert bei Änderungen live neu. **Erstellungsdatum** liest `createdAt` aus lokalen Sitzungsheadern und wird bei Fehler deaktiviert.
- **Nicht unterstützte Funktionen**: Sortiert keine Arbeitsbereiche selbst und ändert nicht die globale DSH-Filtersortierung. Fixierte und archivierte Blöcke bleiben getrennt.
- **Dienststatus**: Greift auf den internen Store von `sidebar.workspaces` statt einer öffentlichen API zu. Bei DSH-Änderungen blendet sich das Menü sicher aus, ohne etwas zu überschreiben.
- **Kosten**: Kostenlos.
- **Datenschutz & Speicherung**: Keine Übertragung nach außen. Die lokale Route liefert nur `{ sessionId: createdAtMs }`. Einstellungen liegen in `localStorage` (`lyngmn.dsh-workspace-sort.v2`).
- **Region & Sprache**: Keine Einschränkungen. Menütexte folgen der DSH-Sprache (9 Sprachen); die **Name**-Sortierung nutzt `Intl.Collator('ko', { numeric: true })`.
- **Netzwerk**: Offline nutzbar.

## Deaktivieren & Deinstallieren

- Deaktivieren: Karte auf der Plug-in-Seite ausschalten; die bestehende Reihenfolge bleibt erhalten.
- Deinstallieren: `./install.sh --remove` oder **Entfernen**; der Eintrag `lyngmn.dsh-workspace-sort.v2` kann bei Bedarf im Browser gelöscht werden.
