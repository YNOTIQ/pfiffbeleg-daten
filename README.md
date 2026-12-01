# Pfiffbeleg-Daten

Öffentliche Daten für die App Pfiffbeleg (Spesenquittungen für Schiedsrichter). Die App lädt von hier auf Knopfdruck die Spielklassen eines Landesverbands, unter Einstellungen → Spielklassen. Dabei wird nur die Datei abgerufen, die App sendet keine Daten.

## Inhalt

| Datei | Inhalt |
|---|---|
| `spielklassen/verzeichnis.json` | Welche Landesverbände es gibt, mit Stand und Dateiname |
| `spielklassen/tfv.json` | Spielklassen des Thüringer Fußball-Verbands, Stand 01.07.2026 |

## Aufbau einer Liste

Eine Liste hat `format`, `id`, `kuerzel`, `verband`, `herausgeber`, `stand`, `quellen` und `klassen`. Jede Spielklasse hat:

- `id`: stabile Kennung, zum Beispiel `tfv-m-kreisoberliga`
- `name`: so steht sie auf der Quittung
- `mannschaftsart`: für welche Mannschaftsart sie gilt (fehlt bei Pokalwettbewerben)
- `wettbewerb`: Spielart, wenn sie mit der Spielklasse feststeht
- `satzId`: Zeile der Spesenordnung, nach der dort abgerechnet wird
- `auch`: weitere Schreibweisen, unter denen sie in Ansetzungen vorkommt

Die App prüft jede geladene Liste, bevor sie etwas übernimmt, und lehnt sie als Ganzes ab, wenn etwas nicht passt. Beträge stehen nicht in diesen Dateien. Sie kommen aus der Spesenordnung, die in der App hinterlegt ist.

## Quellen der TFV-Liste

- Spielordnung des TFV, Stand 01.07.2026, § 4 Ziff. 1 und § 22
- Jugendordnung des TFV, Stand 01.07.2026, § 7 Abs. 1 und 2
- Finanzordnung des TFV, Anlage 1 Spesenordnung, Stand 01.07.2026, § 2 Abs. 2 und 3 (Zuordnung der Sätze)

Das ist kein Angebot des Thüringer Fußball-Verbands. Maßgeblich sind die Ordnungen des Verbands.

## Pflege

Die Dateien werden aus dem Quelltext der App erzeugt und hier unverändert abgelegt. Änderungen bitte nicht von Hand in diesem Repo vornehmen.
