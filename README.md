# Pfiffbeleg-Daten

Öffentliche Daten für die App Pfiffbeleg (Spesenquittungen für Schiedsrichter). Die App lädt von hier auf Knopfdruck die Spielklassen und die Spesenordnungen eines Landesverbands, unter Einstellungen → Spielklassen und Einstellungen → Spesensätze. Dabei wird nur die Datei abgerufen, die App sendet keine Daten.

## Inhalt

| Datei | Inhalt |
|---|---|
| `spielklassen/verzeichnis.json` | Welche Listen es gibt, mit Verband, Stand, Fassung und Dateiname |
| `spielklassen/tfv.json` | Spielklassen des Thüringer Fußball-Verbands, Stand 01.07.2026 |
| `ordnungen/verzeichnis.json` | Welche Spesenordnungen es gibt, mit Verband, Gültigkeit, Fassung und Dateiname |
| `ordnungen/tfv-2026-07.json` | Spesenordnung des TFV, gültig ab 01.07.2026 |
| `ordnungen/tfv-2025-07.json` | Spesenordnung des TFV für die Saison 2025/26 |

## Dateien ändern sich nicht

Eine veröffentlichte Datei bleibt für immer, wie sie ist. Wird eine Liste oder eine Ordnung berichtigt, erscheint eine neue Datei mit der nächsten Fassung, zum Beispiel `tfv-2026-07-f2.json` neben `tfv-2026-07.json`. Die Verzeichnisse nennen zu jedem Eintrag die Fassung und den Dateinamen.

Die App merkt sich, welche Dateien sie eingelesen hat. Beim Einlesen fragt sie nur das Verzeichnis: Gibt es keine neuere Fassung, lädt sie nichts. Gibt es eine, liest sie nur diese ein.

## Aufbau einer Liste

Eine Liste hat `format`, `id`, `kuerzel`, `verband`, `herausgeber`, `stand`, `quellen` und `klassen`. Jede Spielklasse hat:

- `id`: stabile Kennung, zum Beispiel `tfv-m-kreisoberliga`
- `name`: so steht sie auf der Quittung
- `mannschaftsart`: für welche Mannschaftsart sie gilt (fehlt bei Pokalwettbewerben)
- `wettbewerb`: Spielart, wenn sie mit der Spielklasse feststeht
- `satzId`: Zeile der Spesenordnung, nach der dort abgerechnet wird
- `auch`: weitere Schreibweisen, unter denen sie in Ansetzungen vorkommt

Die App prüft jede geladene Liste, bevor sie etwas übernimmt, und lehnt sie als Ganzes ab, wenn etwas nicht passt.

## Aufbau einer Spesenordnung

Eine Ordnung hat `format`, `id`, `name`, `herausgeber`, `gueltigAb`, optional `gueltigBis`, `quelle`, `saetze`, `fahrtkosten` und optional `regeln`. Jeder Satz hat eine `id`, eine `bezeichnung`, optional eine `gruppe`, die Spielarten, für die er gilt (`wettbewerbe`), und die Beträge je Funktion in ganzen Cent (`betraege`: `SR`, `SRA`, `VIERTER`, `PATE`, `BEOBACHTER`). `fahrtkosten.jeKm` nennt den Satz je Kilometer in Cent.

Die App prüft auch jede Ordnung und zeigt vor dem Übernehmen, was sich gegenüber dem Stand auf dem Handy ändert. Übernommen wird erst nach Bestätigung.

## Quellen der TFV-Daten

- Spielordnung des TFV, Stand 01.07.2026, § 4 Ziff. 1 und § 22
- Jugendordnung des TFV, Stand 01.07.2026, § 7 Abs. 1 und 2
- Finanzordnung des TFV, Anlage 1 Spesenordnung, Stand 01.07.2026, §§ 2 und 3 sowie § 10 Abs. 1 (Sätze und Fahrtkosten)
- Die Ordnung für 2025/26 ist aus der Fassung vom 01.07.2026 zurückgerechnet, um die Änderungsanträge 74 und 75/2025-28 des TFV. Das steht auch in ihrer Quellenangabe.

Das ist kein Angebot des Thüringer Fußball-Verbands. Maßgeblich sind die Ordnungen des Verbands.

## Pflege

Die Dateien werden aus dem Quelltext der App erzeugt und hier unverändert abgelegt. Änderungen bitte nicht von Hand in diesem Repo vornehmen.

`main` ist geschützt:

- Änderungen kommen nur über einen Pull Request nach `main`, direkte Pushes sind gesperrt. Das gilt auch für Administratoren.
- Force-Push und Löschen von `main` sind gesperrt.
- Ein Pull Request lässt sich erst mergen, wenn die Prüfung `pruefen` bestanden ist.
- Die Prüfung lehnt jeden Pull Request ab, der eine vorhandene Datei unter `ordnungen/` oder `spielklassen/` ändert, umbenennt oder löscht. Ausgenommen sind nur die beiden Dateien `verzeichnis.json`.

Die Prüfung (`pruefen.mjs`, läuft ohne Abhängigkeiten mit `node pruefen.mjs`) kontrolliert jede Datei: gültiges JSON, erwartete Felder, Kennungen, Beträge im Rahmen (Pauschalen bis 1.000 €, Kilometersätze bis 2 €) und dass jede Spielklasse auf einen Satz zeigt, den die aktuelle Ordnung des Verbands kennt. Dateien, die nicht im Verzeichnis stehen, werden abgelehnt.
