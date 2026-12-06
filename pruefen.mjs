// Prüft die Dateien dieses Repos, bevor sie nach main kommen: gültiges JSON, erwartete Felder,
// Kennungen, Fassungen, Mengen und Beträge im Rahmen. Läuft ohne Abhängigkeiten: node pruefen.mjs
// Die App prüft dieselben Dinge beim Laden noch einmal selbst.
//
// Veröffentlichte Dateien ändern sich nie. Eine Berichtigung erscheint als neue Datei mit der nächsten
// Fassung: tfv-2026-07.json, dann tfv-2026-07-f2.json. Dass vorhandene Dateien unverändert bleiben,
// prüft der Workflow (.github/workflows/pruefen.yml) gegen den Stand von main.
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const fehler = [];
const melde = (datei, text) => fehler.push(`${datei}: ${text}`);

const DATUM = /^\d{4}-\d{2}-\d{2}$/;
const KENNUNG = /^[a-z0-9-]{2,64}$/;
const KUERZEL = /^[a-z0-9-]{2,24}$/;
const MANNSCHAFTSARTEN = ['MAENNER', 'FRAUEN', 'MAEDCHEN', 'ALTE_HERREN', 'SONSTIGE', 'A_JUNIOREN', 'B_JUNIOREN', 'C_JUNIOREN', 'D_JUNIOREN', 'E_JUNIOREN', 'F_JUNIOREN'];
const WETTBEWERBE = ['PUNKTSPIEL', 'POKALSPIEL', 'ENTSCHEIDUNGSSPIEL', 'FREUNDSCHAFTSSPIEL'];
const FUNKTIONEN = ['SR', 'SRA', 'VIERTER', 'PATE', 'BEOBACHTER'];
const VERKEHRSMITTEL = ['PKW', 'MOTORRAD'];
// 2.000,00 € in Cent: NOFV zahlt bei sonstigen Spielen der Bundesliga bis 1.500 € (FO § 9 Nr. 7.19).
const MAX_PAUSCHALE = 200_000;
const MAX_JE_KM = 200; // 2,00 € in Cent
const MAX_JE_STUNDE = 20_000; // 200,00 € in Cent
/** Regeln, die eine Ordnung in „braucht“ nennen muss, wenn sie sie verwendet (ADR-011 im App-Repo). */
const MERKMALE = ['jeKmMitGespann', 'hoechstKm', 'nachDauer'];

const fassungGut = (w) => Number.isInteger(w) && w >= 1 && w <= 999;
/** Dateiname aus Kennung und Fassung: erste Fassung ohne Zusatz, danach -f2, -f3 … */
const dateiname = (kennung, fassung) => (fassung === 1 ? `${kennung}.json` : `${kennung}-f${fassung}.json`);

const objekt = (w) => typeof w === 'object' && w !== null && !Array.isArray(w);
const text = (w, max) => typeof w === 'string' && w.trim() !== '' && w.length <= max;
const cent = (w, max) => Number.isInteger(w) && w >= 0 && w <= max;

function lies(datei) {
  if (!existsSync(datei)) {
    melde(datei, 'Datei fehlt.');
    return undefined;
  }
  try {
    return JSON.parse(readFileSync(datei, 'utf8'));
  } catch {
    melde(datei, 'kein gültiges JSON.');
    return undefined;
  }
}

function pruefeQuelle(datei, q) {
  if (!objekt(q) || !text(q.dokument, 300) || !text(q.fassung, 200)) return melde(datei, 'Quelle unvollständig (dokument, fassung).');
  if (q.url !== undefined && !(text(q.url, 400) && q.url.startsWith('https://'))) melde(datei, 'Adresse der Quelle muss mit https:// beginnen.');
  if (q.fundstelle !== undefined && !text(q.fundstelle, 300)) melde(datei, 'Fundstelle der Quelle ist leer oder zu lang.');
}

// ——— Spesenordnungen ———

/** Kennungen der Sätze je Verband, aus der Ordnung mit dem jüngsten „gültig ab“. Für die Spielklassen. */
const saetzeJeVerband = new Map();

/** Abrechnung nach Dauer (Turniere, ADR-013 im App-Repo): Stundensatz je Funktion, optional Pauschale bis zu einer Grenze. */
function pruefeDauerregel(datei, wo, s) {
  const d = s.nachDauer;
  if (!objekt(d) || !objekt(d.jeStunde) || Object.keys(d.jeStunde).length === 0) return melde(datei, `${wo}: „nachDauer“ ohne Stundensatz.`);
  for (const [funktion, betrag] of Object.entries(d.jeStunde)) {
    if (!FUNKTIONEN.includes(funktion)) melde(datei, `${wo}: unbekannte Funktion „${funktion}“ beim Stundensatz.`);
    if (!cent(betrag, MAX_JE_STUNDE)) melde(datei, `${wo}: Stundensatz ${funktion} ist kein Betrag in ganzen Cent zwischen 0 und ${MAX_JE_STUNDE}.`);
  }
  const betraege = objekt(s.betraege) ? s.betraege : {};
  if (d.pauschalBisStunden !== undefined) {
    if (!(Number.isInteger(d.pauschalBisStunden) && d.pauschalBisStunden >= 1 && d.pauschalBisStunden <= 24)) melde(datei, `${wo}: „pauschalBisStunden“ ist keine ganze Zahl zwischen 1 und 24.`);
    for (const funktion of Object.keys(d.jeStunde)) if (betraege[funktion] === undefined) melde(datei, `${wo}: Für ${funktion} fehlt die Pauschale bis ${d.pauschalBisStunden} Stunden.`);
  } else if (Object.keys(betraege).length > 0) melde(datei, `${wo}: Eine Pauschale neben dem Stundensatz braucht „pauschalBisStunden“.`);
  if (d.schrittMinuten !== undefined && !(Number.isInteger(d.schrittMinuten) && d.schrittMinuten >= 1 && d.schrittMinuten <= 60 && 60 % d.schrittMinuten === 0)) {
    melde(datei, `${wo}: „schrittMinuten“ muss die Stunde ohne Rest teilen (1 bis 60).`);
  }
  if (d.vorlaufMinuten !== undefined && !(Number.isInteger(d.vorlaufMinuten) && d.vorlaufMinuten >= 0 && d.vorlaufMinuten <= 180)) melde(datei, `${wo}: „vorlaufMinuten“ ist keine ganze Zahl zwischen 0 und 180.`);
}

function pruefeOrdnung(datei, o, eintrag) {
  if (!objekt(o)) return melde(datei, 'keine Spesenordnung.');
  if (o.format !== 1) melde(datei, `unbekanntes Format ${JSON.stringify(o.format)}.`);
  if (o.id !== eintrag.id) melde(datei, `Kennung „${o.id}“ passt nicht zum Verzeichnis („${eintrag.id}“).`);
  if (!text(o.name, 100) || !text(o.herausgeber, 120)) melde(datei, 'Name oder Herausgeber fehlen oder sind zu lang.');
  if (!DATUM.test(o.gueltigAb ?? '')) melde(datei, '„gueltigAb“ ist kein Datum (JJJJ-MM-TT).');
  if (o.gueltigBis !== undefined && !(DATUM.test(o.gueltigBis) && o.gueltigBis >= o.gueltigAb)) melde(datei, '„gueltigBis“ ist kein Datum oder liegt vor „gueltigAb“.');
  if (o.gueltigAb !== eintrag.gueltigAb || o.gueltigBis !== eintrag.gueltigBis) melde(datei, 'Gültigkeit passt nicht zum Verzeichnis.');
  pruefeQuelle(datei, o.quelle);

  if (!Array.isArray(o.saetze) || o.saetze.length === 0 || o.saetze.length > 300) return melde(datei, 'keine oder zu viele Sätze.');
  const ids = new Set();
  for (const s of o.saetze) {
    const wo = `Satz „${objekt(s) ? String(s.id) : '?'}“`;
    if (!objekt(s) || typeof s.id !== 'string' || !KENNUNG.test(s.id) || s.id.startsWith('eigen-')) {
      melde(datei, `${wo}: ungültige Kennung.`);
      continue;
    }
    if (ids.has(s.id)) melde(datei, `${wo}: Kennung doppelt.`);
    ids.add(s.id);
    if (!text(s.bezeichnung, 120)) melde(datei, `${wo}: Bezeichnung fehlt oder ist zu lang.`);
    if (s.gruppe !== undefined && !text(s.gruppe, 80)) melde(datei, `${wo}: Gruppe ist leer oder zu lang.`);
    if (s.hinweis !== undefined && !text(s.hinweis, 300)) melde(datei, `${wo}: Hinweis ist leer oder zu lang.`);
    // Ein Satz nach Dauer (Turnier) braucht keinen Betrag je Spiel, wenn er nur je Stunde rechnet.
    if (!objekt(s.betraege) || (Object.keys(s.betraege).length === 0 && s.nachDauer === undefined)) melde(datei, `${wo}: kein Betrag.`);
    else {
      for (const [funktion, betrag] of Object.entries(s.betraege)) {
        if (!FUNKTIONEN.includes(funktion)) melde(datei, `${wo}: unbekannte Funktion „${funktion}“.`);
        if (!cent(betrag, MAX_PAUSCHALE)) melde(datei, `${wo}: ${funktion} ist kein Betrag in ganzen Cent zwischen 0 und ${MAX_PAUSCHALE}.`);
      }
    }
    if (s.wettbewerbe !== undefined && !(Array.isArray(s.wettbewerbe) && s.wettbewerbe.length > 0 && s.wettbewerbe.every((w) => WETTBEWERBE.includes(w)))) {
      melde(datei, `${wo}: unbekannte Spielart.`);
    }
    if (s.hoechstKm !== undefined) {
      if (!objekt(s.hoechstKm)) melde(datei, `${wo}: „hoechstKm“ ist kein Objekt.`);
      else
        for (const [funktion, km] of Object.entries(s.hoechstKm)) {
          if (!FUNKTIONEN.includes(funktion)) melde(datei, `${wo}: unbekannte Funktion „${funktion}“ bei den Höchst-Kilometern.`);
          if (!(Number.isInteger(km) && km >= 1 && km <= 2000)) melde(datei, `${wo}: Höchst-Kilometer ${funktion} sind keine ganze Zahl zwischen 1 und 2000.`);
        }
    }
    if (s.hoechstsatz !== undefined && typeof s.hoechstsatz !== 'boolean') melde(datei, `${wo}: „hoechstsatz“ ist kein Wahrheitswert.`);
    if (s.nachDauer !== undefined) pruefeDauerregel(datei, wo, s);
  }
  if (!objekt(o.fahrtkosten) || !objekt(o.fahrtkosten.jeKm)) melde(datei, '„fahrtkosten.jeKm“ fehlt.');
  else {
    for (const [mittel, betrag] of Object.entries(o.fahrtkosten.jeKm)) {
      if (!VERKEHRSMITTEL.includes(mittel)) melde(datei, `unbekanntes Verkehrsmittel „${mittel}“.`);
      if (!cent(betrag, MAX_JE_KM)) melde(datei, `Kilometersatz ${mittel} ist kein Betrag in ganzen Cent zwischen 0 und ${MAX_JE_KM}.`);
    }
    if (o.fahrtkosten.jeKmMitGespann !== undefined) {
      if (!objekt(o.fahrtkosten.jeKmMitGespann)) melde(datei, '„fahrtkosten.jeKmMitGespann“ ist kein Objekt.');
      else
        for (const [mittel, betrag] of Object.entries(o.fahrtkosten.jeKmMitGespann)) {
          if (!VERKEHRSMITTEL.includes(mittel)) melde(datei, `unbekanntes Verkehrsmittel „${mittel}“ beim Satz für das Gespann.`);
          if (!cent(betrag, MAX_JE_KM)) melde(datei, `Satz für das Gespann ${mittel} ist kein Betrag in ganzen Cent zwischen 0 und ${MAX_JE_KM}.`);
        }
    }
  }
  // Wer eine Regel verwendet, nennt sie in „braucht“; sonst rechnete eine ältere App still falsch.
  const braucht = o.braucht ?? [];
  if (!Array.isArray(braucht) || braucht.some((m) => !MERKMALE.includes(m))) melde(datei, `„braucht“ nennt unbekannte Merkmale (bekannt: ${MERKMALE.join(', ')}).`);
  else {
    if (objekt(o.fahrtkosten) && o.fahrtkosten.jeKmMitGespann !== undefined && !braucht.includes('jeKmMitGespann')) melde(datei, 'Satz für das Gespann ohne „jeKmMitGespann“ in „braucht“.');
    if (Array.isArray(o.saetze) && o.saetze.some((s) => objekt(s) && s.hoechstKm !== undefined) && !braucht.includes('hoechstKm')) melde(datei, 'Höchst-Kilometer ohne „hoechstKm“ in „braucht“.');
    if (Array.isArray(o.saetze) && o.saetze.some((s) => objekt(s) && s.nachDauer !== undefined) && !braucht.includes('nachDauer')) melde(datei, 'Satz nach Dauer ohne „nachDauer“ in „braucht“.');
  }
  // Die Kennung beginnt mit dem Kürzel des Verbands; daran erkennt die App, zu welchem Verband sie gehört.
  if (typeof o.id === 'string' && !o.id.startsWith(`${eintrag.verband}-`)) melde(datei, `Kennung „${o.id}“ beginnt nicht mit „${eintrag.verband}-“.`);
  if (o.regeln !== undefined) {
    if (!objekt(o.regeln)) melde(datei, '„regeln“ ist kein Objekt.');
    else {
      const p = o.regeln.spielausfallProzent;
      if (p !== undefined && !(Number.isInteger(p) && p >= 0 && p <= 100)) melde(datei, 'Spielausfall muss zwischen 0 und 100 Prozent liegen.');
      if (o.regeln.vierterWie !== undefined && !FUNKTIONEN.includes(o.regeln.vierterWie)) melde(datei, 'unbekannte Funktion bei „vierterWie“.');
    }
  }
  // Maßgeblich für die Spielklassen: die jüngste Ordnung des Verbands in ihrer höchsten Fassung.
  const bisher = saetzeJeVerband.get(eintrag.verband);
  const neuer = !bisher || o.gueltigAb > bisher.gueltigAb || (o.gueltigAb === bisher.gueltigAb && eintrag.fassung > bisher.fassung);
  if (neuer) saetzeJeVerband.set(eintrag.verband, { gueltigAb: o.gueltigAb, fassung: eintrag.fassung, ids, ordnung: eintrag.datei });
}

function pruefeOrdnungen() {
  const datei = 'ordnungen/verzeichnis.json';
  const v = lies(datei);
  if (v === undefined) return;
  if (!objekt(v) || v.format !== 1 || !Array.isArray(v.ordnungen) || v.ordnungen.length === 0) return melde(datei, 'erwartet: { "format": 1, "ordnungen": [ … ] }.');
  const genannt = new Set(['verzeichnis.json']);
  const ids = new Set();
  for (const e of v.ordnungen) {
    const gut =
      objekt(e) && typeof e.verband === 'string' && KUERZEL.test(e.verband) && text(e.verbandName, 60) && typeof e.id === 'string' && KENNUNG.test(e.id) &&
      text(e.name, 100) && DATUM.test(e.gueltigAb ?? '') && (e.gueltigBis === undefined || DATUM.test(e.gueltigBis)) && fassungGut(e.fassung) &&
      e.datei === dateiname(e.id, e.fassung);
    if (!gut) {
      melde(datei, `ungültiger Eintrag ${JSON.stringify(objekt(e) ? e.id : e)} (Fassung ab 1; die Datei heißt wie die Kennung, ab Fassung 2 mit -f2, -f3 …).`);
      continue;
    }
    if (ids.has(e.datei)) melde(datei, `Ordnung „${e.id}“ steht in Fassung ${e.fassung} doppelt im Verzeichnis.`);
    ids.add(e.datei);
    genannt.add(e.datei);
    const o = lies(`ordnungen/${e.datei}`);
    if (o !== undefined) pruefeOrdnung(`ordnungen/${e.datei}`, o, e);
  }
  for (const name of readdirSync('ordnungen')) if (!genannt.has(name)) melde(`ordnungen/${name}`, 'steht nicht im Verzeichnis.');
}

// ——— Spielklassen ———

function pruefeListe(datei, l, eintrag) {
  if (!objekt(l)) return melde(datei, 'keine Spielklassenliste.');
  if (l.format !== 1) melde(datei, `unbekanntes Format ${JSON.stringify(l.format)}.`);
  if (!text(l.id, 40)) melde(datei, 'Kennung fehlt.');
  if (l.kuerzel !== eintrag.kuerzel) melde(datei, `Kürzel „${l.kuerzel}“ passt nicht zum Verzeichnis („${eintrag.kuerzel}“).`);
  if (!text(l.verband, 60) || !text(l.herausgeber, 120)) melde(datei, 'Verband oder Herausgeber fehlen.');
  if (l.stand !== eintrag.stand || !DATUM.test(l.stand ?? '')) melde(datei, 'Stand fehlt oder passt nicht zum Verzeichnis.');
  if (!Array.isArray(l.quellen) || l.quellen.length === 0 || l.quellen.length > 20) melde(datei, 'Quellen fehlen.');
  else l.quellen.forEach((q) => pruefeQuelle(datei, q));

  if (!Array.isArray(l.klassen) || l.klassen.length === 0 || l.klassen.length > 500) return melde(datei, 'keine oder zu viele Spielklassen.');
  const saetze = saetzeJeVerband.get(eintrag.kuerzel);
  const ids = new Set();
  const paare = new Set();
  for (const k of l.klassen) {
    const wo = `Spielklasse „${objekt(k) ? String(k.id) : '?'}“`;
    if (!objekt(k) || typeof k.id !== 'string' || !/^[a-z0-9-]{3,64}$/.test(k.id) || k.id.startsWith('eigen-')) {
      melde(datei, `${wo}: ungültige Kennung.`);
      continue;
    }
    if (ids.has(k.id)) melde(datei, `${wo}: Kennung doppelt.`);
    ids.add(k.id);
    if (!k.id.startsWith(`${eintrag.kuerzel}-`)) melde(datei, `${wo}: Die Kennung beginnt nicht mit „${eintrag.kuerzel}-“.`);
    if (!text(k.name, 60)) melde(datei, `${wo}: Name fehlt oder ist zu lang.`);
    if (k.mannschaftsart !== undefined && !MANNSCHAFTSARTEN.includes(k.mannschaftsart)) melde(datei, `${wo}: unbekannte Mannschaftsart.`);
    if (k.wettbewerb !== undefined && !WETTBEWERBE.includes(k.wettbewerb)) melde(datei, `${wo}: unbekannte Spielart.`);
    if (k.auch !== undefined && !(Array.isArray(k.auch) && k.auch.length > 0 && k.auch.length <= 10 && k.auch.every((a) => text(a, 60)))) melde(datei, `${wo}: ungültige Schreibweisen.`);
    if (k.angepasst !== undefined) melde(datei, `${wo}: „angepasst“ gehört nicht in eine veröffentlichte Liste.`);
    const paar = `${String(k.name).toLowerCase()}|${k.mannschaftsart ?? ''}`;
    if (paare.has(paar)) melde(datei, `${wo}: Name „${k.name}“ gibt es für diese Mannschaftsart schon.`);
    paare.add(paar);
    if (k.satzId !== undefined) {
      if (typeof k.satzId !== 'string' || !KENNUNG.test(k.satzId)) melde(datei, `${wo}: ungültige Satz-Kennung.`);
      else if (!saetze) melde(datei, `${wo}: Für den Verband „${eintrag.kuerzel}“ gibt es keine Spesenordnung.`);
      else if (!saetze.ids.has(k.satzId)) melde(datei, `${wo}: Die Ordnung „${saetze.ordnung}“ kennt den Satz „${k.satzId}“ nicht.`);
    }
  }
}

function pruefeSpielklassen() {
  const datei = 'spielklassen/verzeichnis.json';
  const v = lies(datei);
  if (v === undefined) return;
  if (!objekt(v) || v.format !== 1 || !Array.isArray(v.listen) || v.listen.length === 0) return melde(datei, 'erwartet: { "format": 1, "listen": [ … ] }.');
  const genannt = new Set(['verzeichnis.json']);
  for (const e of v.listen) {
    const gut =
      objekt(e) && typeof e.kuerzel === 'string' && KUERZEL.test(e.kuerzel) && text(e.verband, 60) && DATUM.test(e.stand ?? '') && fassungGut(e.fassung) &&
      e.datei === dateiname(e.kuerzel, e.fassung);
    if (!gut) {
      melde(datei, `ungültiger Eintrag ${JSON.stringify(objekt(e) ? e.kuerzel : e)} (Fassung ab 1; die Datei heißt wie das Kürzel, ab Fassung 2 mit -f2, -f3 …).`);
      continue;
    }
    if (genannt.has(e.datei)) melde(datei, `Verband „${e.kuerzel}“ steht in Fassung ${e.fassung} doppelt im Verzeichnis.`);
    genannt.add(e.datei);
    const l = lies(`spielklassen/${e.datei}`);
    if (l !== undefined) pruefeListe(`spielklassen/${e.datei}`, l, e);
  }
  for (const name of readdirSync('spielklassen')) if (!genannt.has(name)) melde(`spielklassen/${name}`, 'steht nicht im Verzeichnis.');
}

// Erst die Ordnungen: Die Spielklassen verweisen auf ihre Sätze.
pruefeOrdnungen();
pruefeSpielklassen();

if (fehler.length > 0) {
  console.error(`${fehler.length} Fehler:\n` + fehler.map((f) => `  - ${f}`).join('\n'));
  process.exit(1);
}
console.log('Alle Dateien sind in Ordnung.');
