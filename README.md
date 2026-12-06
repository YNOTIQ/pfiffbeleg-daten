# Pfiffbeleg-Daten

Öffentliche Daten für die App Pfiffbeleg (Spesenquittungen für Schiedsrichter). Die App lädt von hier auf Knopfdruck die Spielklassen und die Spesenordnungen eines Landes- oder Regionalverbands, unter Einstellungen → Spielklassen und Einstellungen → Spesensätze. Dabei wird nur die Datei abgerufen, die App sendet keine Daten.

## Inhalt

| Datei | Inhalt |
|---|---|
| `spielklassen/verzeichnis.json` | Welche Listen es gibt, mit Verband, Stand, Fassung und Dateiname |
| `spielklassen/tfv.json` | Spielklassen des Thüringer Fußball-Verbands, Stand 01.07.2026 |
| `ordnungen/verzeichnis.json` | Welche Spesenordnungen es gibt, mit Verband, Gültigkeit, Fassung und Dateiname |
| `ordnungen/tfv-2026-07.json` | Spesenordnung des TFV, gültig ab 01.07.2026 |
| `ordnungen/tfv-2025-07.json` | Spesenordnung des TFV für die Saison 2025/26 |
| `spielklassen/fsa.json` | Spielklassen des Fußballverbands Sachsen-Anhalt, Stand 01.07.2026 |
| `ordnungen/fsa-2026-07.json` | Spesenordnung des FSA, gültig ab 01.07.2026 |
| `spielklassen/bfv.json` | Spielklassen des Bayerischen Fußball-Verbands, Stand 01.07.2026 |
| `ordnungen/bfv-2026-07.json` | Spesenordnung des BFV, gültig ab 01.07.2026 |
| `spielklassen/nofv.json` | Spielklassen des Nordostdeutschen Fußballverbands (Regionalliga Nordost, NOFV-Oberliga, Frauen- und Junioren-Regionalligen), Stand 04.12.2026 |
| `ordnungen/nofv-2026-07.json` | Spesenordnung des NOFV, gültig ab 01.07.2026 (Finanzordnung § 9) |
| `ordnungen/tfv-2026-07-f2.json`, `tfv-2025-07-f2.json`, `bfv-2026-07-f2.json` | Zweite Fassung dieser drei Ordnungen: dazu die Turniersätze nach Dauer |

Kennungen von Ordnungen und Spielklassen beginnen mit dem Kürzel des Verbands (`tfv-`, `fsa-`, `bfv-`, `nofv-`).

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

Vier Angaben sind freiwillig und kommen nur bei manchen Verbänden vor:

- `fahrtkosten.jeKmMitGespann`: Satz je Kilometer für den Schiedsrichter, der sein Gespann mitnimmt (BFV: 35 Cent)
- `hoechstKm` an einem Satz: höchstens abrechenbare Kilometer der einfachen Strecke je Funktion (BFV)
- `hoechstsatz` an einem Satz: Die Beträge sind Höchstsätze, der Kreis darf weniger festlegen (FSA, Kreisebene)
- `nachDauer` an einem Satz: Abrechnung nach Dauer statt je Spiel (Turniere). `jeStunde` nennt den Betrag je Stunde und Funktion. Mit `pauschalBisStunden` gilt bis zu dieser Dauer die Pauschale aus `betraege`, darüber der Stundensatz für die ganze Dauer (TFV: bis 3 Stunden 30 €, darüber 8 € je Stunde). `schrittMinuten` sagt, auf welche Schritte die Dauer aufgerundet wird (ohne Angabe volle Stunden, BFV: 30), `vorlaufMinuten`, wie lange vor dem Beginn die Zeit frühestens zählt (TFV: 30).

Wer `jeKmMitGespann`, `hoechstKm` oder `nachDauer` verwendet, nennt das in `braucht`. Eine App, die eine dort genannte Regel nicht kennt, übernimmt die Ordnung nicht, statt falsch zu rechnen.

Die App prüft auch jede Ordnung und zeigt vor dem Übernehmen, was sich gegenüber dem Stand auf dem Handy ändert. Übernommen wird erst nach Bestätigung.

## Quellen der TFV-Daten

- Spielordnung des TFV, Stand 01.07.2026, § 4 Ziff. 1 und § 22
- Jugendordnung des TFV, Stand 01.07.2026, § 7 Abs. 1 und 2
- Finanzordnung des TFV, Anlage 1 Spesenordnung, Stand 01.07.2026, §§ 2, 3 und 5 sowie § 10 Abs. 1 (Sätze, Turniere und Fahrtkosten)
- Die Ordnung für 2025/26 ist aus der Fassung vom 01.07.2026 zurückgerechnet, um die Änderungsanträge 74 und 75/2025-28 des TFV. Das steht auch in ihrer Quellenangabe.

Das ist kein Angebot des Thüringer Fußball-Verbands. Maßgeblich sind die Ordnungen des Verbands.

## Pflege

Die Dateien werden aus dem Quelltext der App erzeugt und hier unverändert abgelegt. Änderungen bitte nicht von Hand in diesem Repo vornehmen.

`main` ist geschützt:

- Änderungen kommen nur über einen Pull Request nach `main`, direkte Pushes sind gesperrt. Das gilt auch für Administratoren.
- Force-Push und Löschen von `main` sind gesperrt.
- Ein Pull Request lässt sich erst mergen, wenn die Prüfung `pruefen` bestanden ist.
- Die Prüfung lehnt jeden Pull Request ab, der eine vorhandene Datei unter `ordnungen/` oder `spielklassen/` ändert, umbenennt oder löscht. Ausgenommen sind nur die beiden Dateien `verzeichnis.json`.

Die Prüfung (`pruefen.mjs`, läuft ohne Abhängigkeiten mit `node pruefen.mjs`) kontrolliert jede Datei: gültiges JSON, erwartete Felder, Kennungen, Beträge im Rahmen (Pauschalen bis 2.000 €, Kilometersätze bis 2 €) und dass jede Spielklasse auf einen Satz zeigt, den die aktuelle Ordnung des Verbands kennt. Dateien, die nicht im Verzeichnis stehen, werden abgelehnt.

## Quellen der FSA-Daten

- Finanz- und Wirtschaftsordnung des FSA, Stand 01.07.2026, § 14 Abs. 2 (Sätze) und § 12 Abs. 2 (Fahrtkosten)
- Spielordnung des FSA, Stand 01.07.2026, § 17 Ziff. 1; Jugendordnung, Stand 09.10.2026; Ausschreibungen 2026/27

## Quellen der BFV-Daten

- Anlage zur Schiedsrichterordnung des BFV, Stand 01.07.2026 bzw. 16.07.2026, Teile A bis C (Sätze, Fahrtkosten, Höchst-Kilometer)
- Spielordnung, Stand 06.07.2026; Jugendordnung, Stand 16.07.2026; Frauen- und Mädchenordnung, Stand 01.07.2026; Spesen-Saisonkarte 2026/27 des Verbands-Schiedsrichterausschusses (daraus auch die Stundensätze für Turniere)
