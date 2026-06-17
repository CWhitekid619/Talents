'use strict';

/* ════════════════════════════════════════════════════════════
   MEIN BUDGET — Finanzguru-XLSX-Tracker
   Kontostand-Modell:
   - Beim ersten Import: Benutzer gibt Startkontostand manuell ein
   - Kontostand = Startkontostand + alle Buchungen aus Importen NACH dem Ankerzeitpunkt
   - "Kontostand korrigieren"-Button setzt den Anker neu
   ════════════════════════════════════════════════════════════ */

// ──────────────────────────────────────────────
// BUDGET-GRUPPEN
// ──────────────────────────────────────────────
const GRUPPEN = {
  ausgehen:         { label: 'Ausgehen',            icon: '🍽️', color: '#fbbf24', limit: 300,  hint: 'Restaurant, Lieferservice, Bar' },
  unterhaltung:     { label: 'Unterhaltung & Hobbys', icon: '🎮', color: '#a78bfa', limit: 250, hint: 'Sport, Gaming, Musik/Streaming, Bücher, Kino, Hobbys' },
  ausfluege:        { label: 'Ausflüge',            icon: '🎡', color: '#fb7185', limit: 150,  hint: 'Ausflüge, Urlaub' },
  persoenliches:    { label: 'Persönliches',        icon: '👗', color: '#ec4899', limit: null, hint: 'Friseur, Drogerie, Pflege, Supplements' },
  geschenkeSpenden: { label: 'Geschenke & Spenden', icon: '🎁', color: '#22d3ee', limit: null },
  fixkosten:        { label: 'Fixkosten',           icon: '🏠', color: '#5b8cff', limit: null, hint: 'Verträge & wiederkehrend' },
  lebenshaltung:    { label: 'Lebenshaltung',       icon: '🛒', color: '#38bdf8', limit: null, hint: 'notwendig, variabel' },
  unregelmaessiges: { label: 'Unregelmäßiges',      icon: '🔧', color: '#f97316', limit: null, hint: 'selten & ungeplant' },
  sparen:           { label: 'Sparen & Investieren', icon: '💰', color: '#34d399', limit: null },
  einnahmen:        { label: 'Einnahmen',           icon: '📈', color: '#4ade80', limit: null },
  unklar:           { label: 'Nicht zugeordnet',    icon: '⚠️', color: '#94a3b8', limit: null },
};
const LIMIT_GRUPPEN = ['ausgehen', 'unterhaltung', 'ausfluege'];
// Tracking-Gruppen: kein Limit, aber Monatssumme + Unterkategorien auf der Budget-Seite
const TRACKING_GRUPPEN = ['fixkosten', 'lebenshaltung', 'unregelmaessiges', 'persoenliches', 'geschenkeSpenden', 'sparen'];
// Alle Ausgaben-Gruppen für Charts & Rankings
const AUSGABEN_GRUPPEN = ['fixkosten', 'lebenshaltung', 'unregelmaessiges', 'persoenliches', ...LIMIT_GRUPPEN, 'geschenkeSpenden', 'unklar'];

// ──────────────────────────────────────────────
// KATEGORIE-MAPPING
// ──────────────────────────────────────────────
const KATEGORIE_MAPPING = {
  // 🍽️ AUSGEHEN — Restaurant, Lieferservice, Bar
  'Freizeit|Restaurant/ Lieferservice/ Bar': 'ausgehen',
  'Essen & Trinken|Restaurants': 'ausgehen',
  'Essen & Trinken|Lieferservice': 'ausgehen',

  // 🎮 UNTERHALTUNG & HOBBYS — Sport, Gaming, Musik/Streaming, Bücher, Kino, Hobbys
  'Freizeit|Sport': 'unterhaltung',
  'Freizeit|Gaming': 'unterhaltung',
  'Freizeit|Musik/ Streaming': 'unterhaltung',
  'Freizeit|Buecher & Zeitungen': 'unterhaltung',
  'Freizeit|Kino': 'unterhaltung',
  'Freizeit|Serien & Filme': 'unterhaltung',
  'Freizeit|Spass': 'unterhaltung',
  'Freizeit|Veranstaltungen': 'unterhaltung',
  'Freizeit|Hobby/ Elektro/ Basteln': 'unterhaltung',
  'Freizeit|Sonstige Freizeitausgaben': 'unterhaltung',

  // 🎡 AUSFLÜGE — Ausflüge (Urlaub ist ein Ziel/Sinking-Fund, kein Monatsbudget → siehe Ziele)
  'Freizeit|Freizeit/ Ausfluege': 'ausfluege',
  'Freizeit|Urlaub': 'unregelmaessiges',

  // 👗 PERSÖNLICHES — Tracking (Bekleidung wandert zu Lebenshaltung)
  'Lifestyle|Friseur': 'persoenliches',
  'Lifestyle|Sonstiger Lifestyle': 'persoenliches',
  'Drogerie|Drogerie': 'persoenliches',
  'Gesundheit|Medikamente/ Nahrungsergaenzungsmittel': 'persoenliches',
  'Gesundheit|Pflege': 'persoenliches',

  'Freizeit|Geschenke': 'geschenkeSpenden',
  'Lifestyle|Geschenke': 'geschenkeSpenden',
  'Finanzen|Spende': 'geschenkeSpenden',

  // 🏠 FIXKOSTEN — Verträge & wiederkehrend
  'Wohnen|Miete': 'fixkosten',
  'Wohnen|Strom': 'fixkosten',
  'Wohnen|Internet & Telefon': 'fixkosten',
  'Wohnen|Internet/ Telefon': 'fixkosten',
  'Wohnen|GEZ/ Rundfunkgebuehren': 'fixkosten',
  'Wohnen|Handy (Corey)': 'fixkosten',
  'Wohnen|Handy (Ilona)': 'fixkosten',
  'Wohnen|Nebenkosten': 'fixkosten',
  'Versicherungen|Brillenversicherung': 'fixkosten',
  'Versicherungen|Haftpflichtversicherung': 'fixkosten',
  'Versicherungen|Hausratversicherung': 'fixkosten',
  'Versicherungen|KFZ-Versicherung': 'fixkosten',
  'Versicherungen|Lebensversicherung': 'fixkosten',
  'Versicherungen|Reisekrankenversicherung': 'fixkosten',
  'Versicherungen|Sonstige Sachversicherung': 'fixkosten',
  'Versicherungen|Zusatzversicherung (Kranken-, Zahn- ...)': 'fixkosten',
  'Finanzen|Bankgebuehren': 'fixkosten',
  'Finanzen|Steuern': 'fixkosten',
  'Finanzen|Kredit': 'fixkosten',
  'Finanzen|Schulden': 'fixkosten',
  'Lifestyle|Mobilfunk': 'fixkosten',
  'Kinder|Kinderbetreuung': 'fixkosten',
  'Kinder|Schule & Foerderung': 'fixkosten',
  'Freizeit|Mitgliedschaft': 'fixkosten',
  'Freizeit|Cloud/ Bilder': 'fixkosten',
  'Freizeit|In-App-Kaeufe': 'fixkosten',

  // 🛒 LEBENSHALTUNG — notwendig, variabel
  'Lifestyle|Bekleidung': 'lebenshaltung',
  'Lifestyle|Kleidung': 'lebenshaltung',
  'Essen & Trinken|Lebensmittel': 'lebenshaltung',
  'Essen & Trinken|Lebensmittel Zuhause': 'lebenshaltung',
  'Wohnen|Haushalt': 'lebenshaltung',
  'Mobilitaet|Auto': 'lebenshaltung',
  'Mobilitaet|Bus & Bahn': 'lebenshaltung',
  'Mobilitaet|Fahrrad': 'lebenshaltung',
  'Mobilitaet|Mietwagen': 'lebenshaltung',
  'Mobilitaet|Oeffentliche Verkehrsmittel': 'lebenshaltung',
  'Mobilitaet|Sharing / Gemietet': 'lebenshaltung',
  'Mobilitaet|Tanken': 'lebenshaltung',
  'Mobilitaet|Taxi': 'lebenshaltung',
  'Gesundheit|Aerztliche Behandlung': 'lebenshaltung',
  'Gesundheit|Arztkosten': 'lebenshaltung',
  'Gesundheit|Apotheke': 'lebenshaltung',
  'Gesundheit|Sonstige Gesundheitsausgaben': 'lebenshaltung',
  'Kinder|Sonstige Kinderausgaben': 'lebenshaltung',
  'Kinder|Spielzeug': 'lebenshaltung',
  'Haustiere|Futter & Tierbedarf': 'lebenshaltung',

  // 🔧 UNREGELMÄSSIGES — selten & ungeplant
  'Wohnen|Anschaffung/ Deko': 'unregelmaessiges',
  'Wohnen|Einrichtung': 'unregelmaessiges',
  'Wohnen|Sonstiges Wohnen': 'unregelmaessiges',
  'Wohnen|Bauen / Renovieren': 'unregelmaessiges',
  'Wohnen|Brief/ Porto': 'unregelmaessiges',
  'Finanzen|Sonstige Finanzausgaben': 'unregelmaessiges',
  'Lifestyle|Elektrohandel': 'unregelmaessiges',
  'Lifestyle|Bildung': 'unregelmaessiges',

  'Sparen|Sparen': 'sparen',
  'Sparen|Kapitalanlage': 'sparen',
  'Sparen|Sparen/ ETF': 'sparen',

  'Einnahmen|Lohn / Gehalt': 'einnahmen',
  'Einnahmen|Kindergeld': 'einnahmen',
  'Einnahmen|Elterngeld': 'einnahmen',
  'Einnahmen|Mieteinnahmen': 'einnahmen',
  'Einnahmen|Rente/Pension': 'einnahmen',
  'Einnahmen|Sonstige Einnahmen': 'einnahmen',

  'Sonstiges|Bargeld': 'unklar',
  'Sonstiges|Kreditkartenabrechnung': 'unklar',
  'Sonstiges|Sonstige Ausgaben': 'unklar',
  'Lifestyle|Shopping': 'unklar',
};

const HAUPTKATEGORIE_FALLBACK = {
  'Wohnen': 'fixkosten',
  'Versicherungen': 'fixkosten',
  'Mobilitaet': 'lebenshaltung',
  'Kinder': 'lebenshaltung',
  'Gesundheit': 'lebenshaltung',
  'Haustiere': 'lebenshaltung',
  'Einnahmen': 'einnahmen',
  'Sparen': 'sparen',
  'Freizeit': 'unterhaltung',
  'Drogerie': 'persoenliches',
};

function ordneGruppeZu(hk, uk) {
  const key = `${hk}|${uk}`;
  // Manuelle Zuordnung (vom User über das Buchungs-Modal gesetzt) hat Vorrang
  const override = DATEN?.einstellungen?.mappingOverrides?.[key];
  if (override && GRUPPEN[override]) return override;
  if (KATEGORIE_MAPPING[key]) return KATEGORIE_MAPPING[key];
  if (HAUPTKATEGORIE_FALLBACK[hk]) return HAUPTKATEGORIE_FALLBACK[hk];
  return 'unklar';
}

// Finanzguru liefert Kategorien in ASCII-Transliteration (ae/oe/ue, ss).
// Für die Anzeige (NICHT fürs Matching!) hübschen wir bekannte Begriffe mit echten Umlauten auf.
const KAT_UMLAUTE = [
  ['Nahrungsergaenzungsmittel', 'Nahrungsergänzungsmittel'],
  ['Rundfunkgebuehren', 'Rundfunkgebühren'],
  ['Oeffentliche', 'Öffentliche'],
  ['Aerztliche', 'Ärztliche'],
  ['Buecher', 'Bücher'],
  ['Gebuehren', 'Gebühren'],
  ['Foerderung', 'Förderung'],
  ['Ausfluege', 'Ausflüge'],
  ['Kaeufe', 'Käufe'],
  ['Mobilitaet', 'Mobilität'],
  ['Spass', 'Spaß'],
];
function prettyKat(s) {
  let out = String(s ?? '');
  for (const [from, to] of KAT_UMLAUTE) out = out.split(from).join(to);
  return out;
}

// Baut <optgroup>-Optionen: erst Obergruppe (Hauptkategorie) alphabetisch, dann Unterkategorie alphabetisch.
// eintraege: [{ hk, uk, value }]  ·  Obergruppe erscheint als nicht-auswählbares <optgroup>-Label.
function katOptgroupHtml(eintraege, selected) {
  const byHk = {};
  for (const e of eintraege) (byHk[e.hk] ||= []).push(e);
  return Object.keys(byHk).sort((a, b) => prettyKat(a).localeCompare(prettyKat(b), 'de'))
    .map(hk => `<optgroup label="${esc(prettyKat(hk))}">` +
      byHk[hk].sort((a, b) => prettyKat(a.uk).localeCompare(prettyKat(b.uk), 'de'))
        .map(e => `<option value="${esc(e.value)}" ${e.value === selected ? 'selected' : ''}>${esc(prettyKat(e.uk))}</option>`).join('') +
      `</optgroup>`).join('');
}

// Alle in den Buchungen vorkommenden Kategorien als [{hk, uk, value:'HK|UK'}], optional gefiltert
function alleKategorien(filterFn) {
  const seen = new Set();
  const res = [];
  for (const t of DATEN.transaktionen) {
    if (filterFn && !filterFn(t)) continue;
    const key = `${t.hauptkategorie}|${t.unterkategorie}`;
    if (seen.has(key)) continue;
    seen.add(key);
    res.push({ hk: t.hauptkategorie, uk: t.unterkategorie, value: key });
  }
  return res;
}

// ──────────────────────────────────────────────
// KONTO-LOGIK
// ──────────────────────────────────────────────
function kontoTyp(referenzkonto, name) {
  if (String(referenzkonto).includes('@')) return 'paypal';
  if (/barclays|kreditkarte|visa|credit/i.test(String(name))) return 'kreditkarte';
  return 'giro';
}
function kontoAnzeigename(referenzkonto, name) {
  if (String(referenzkonto).includes('@')) return 'PayPal';
  return String(name || referenzkonto).trim();
}

// Kontostand-Berechnung: Startkontostand + Buchungen aus Importen NACH dem Anker
// ankerImportSeq: alle Txs mit importSeq > ankerImportSeq werden gezählt
// Damit wird der Startkontostand beim ersten Import (Anker=seq) korrekt gesetzt:
// Alle Txs des ersten Imports haben importSeq=seq, Bedingung seq > seq ist false → 0 Txs
// Beim nächsten Import (seq+1): neue Txs haben importSeq=seq+1 > ankerImportSeq=seq → werden gezählt
function kontoStand(k) {
  if (k.typ === 'paypal') return null;
  if (!k.manuelGesetzt) return null;
  const sum = DATEN.transaktionen
    .filter(t => {
      const matchRef = t.referenzkonto !== undefined
        ? t.referenzkonto === k.referenzkonto
        : t.konto === k.name;
      return matchRef && ((t.importSeq || 0) > (k.ankerImportSeq || 0));
    })
    .reduce((s, t) => s + t.betrag, 0);
  return Math.round((k.startstand + sum) * 100) / 100;
}

function girokonten()   { return Object.values(DATEN.kontostaende).filter(k => k.typ === 'giro'); }
function kreditkarten() { return Object.values(DATEN.kontostaende).filter(k => k.typ === 'kreditkarte'); }
function gesamtvermoegen()      { return girokonten().reduce((s, k)   => s + (kontoStand(k) ?? 0), 0); }
function kreditkartenSchulden() { return kreditkarten().reduce((s, k) => s + (kontoStand(k) ?? 0), 0); }

// ──────────────────────────────────────────────
// DATEN-STATE & PERSISTENZ
// ──────────────────────────────────────────────
const STORAGE_KEY = 'meinBudget_v3';
const IDB = { name: 'meinBudgetBackup', store: 'backup', key: 'state' };

let DATEN = {
  demo: true,
  transaktionen: [],
  kontostaende: {},
  importe: [],
  ziele: [],
  naechsteImportSeq: 1,
  // verschiebungen: { '2026-06': { ausgehen: -50, unterhaltung: +50 }, … } — Budget-Umschichtung pro Monat
  // customBudgets: { 'Hauptkat|Unterkat': { limit } } — vom User angelegte Kategorie-Budgets
  // mappingOverrides: { 'Hauptkat|Unterkat': gruppe } — manuelle Zuordnung „nicht zugeordnet“-Buchungen
  einstellungen: { verschiebungen: {}, customBudgets: {}, mappingOverrides: {} },
};

function serialisiere() {
  return {
    version: 3,
    transaktionen: DATEN.transaktionen,
    kontostaende: DATEN.kontostaende,
    importe: DATEN.importe,
    ziele: DATEN.ziele || [],
    naechsteImportSeq: DATEN.naechsteImportSeq || 1,
    einstellungen: {
      ...DATEN.einstellungen,
      verschiebungen: DATEN.einstellungen.verschiebungen || {},
      customBudgets: DATEN.einstellungen.customBudgets || {},
      mappingOverrides: DATEN.einstellungen.mappingOverrides || {},
      katOverrides: DATEN.einstellungen.katOverrides || {},
      limits: Object.fromEntries(LIMIT_GRUPPEN.map(g => [g, GRUPPEN[g].limit])),
    },
  };
}

function uebernehmeGeladen(s) {
  DATEN.demo = false;
  DATEN.transaktionen = s.transaktionen || [];
  DATEN.kontostaende = s.kontostaende || {};
  DATEN.importe = s.importe || [];
  DATEN.ziele = s.ziele || [];
  DATEN.naechsteImportSeq = s.naechsteImportSeq || 1;
  DATEN.einstellungen = { verschiebungen: {}, customBudgets: {}, mappingOverrides: {}, katOverrides: {}, ...(s.einstellungen || {}) };
  if (!DATEN.einstellungen.verschiebungen) DATEN.einstellungen.verschiebungen = {};
  if (!DATEN.einstellungen.customBudgets) DATEN.einstellungen.customBudgets = {};
  if (!DATEN.einstellungen.mappingOverrides) DATEN.einstellungen.mappingOverrides = {};
  if (!DATEN.einstellungen.katOverrides) DATEN.einstellungen.katOverrides = {};
  const lim = s.einstellungen?.limits || {};
  LIMIT_GRUPPEN.forEach(g => {
    if (lim[g] != null) GRUPPEN[g].limit = lim[g];
  });
  // Migration: altes Format hatte k.stand statt k.startstand
  for (const k of Object.values(DATEN.kontostaende)) {
    if (k.startstand === undefined) {
      // Altes Format — Startkontostand muss neu gesetzt werden
      k.startstand = 0;
      k.ankerImportSeq = 0;
      k.manuelGesetzt = false;
    }
  }
  // Kategorie-Overrides anwenden + Gruppen aus dem aktuellen Mapping neu ableiten
  reapplyKategorienUndGruppen();
}

// Wendet manuelle Kategorie-Änderungen (pro Buchung) an und leitet danach die Budget-Gruppen neu ab.
// So greifen sowohl Kategorie-Overrides als auch Mapping-Änderungen für bereits importierte Buchungen.
function reapplyKategorienUndGruppen() {
  const ov = DATEN.einstellungen?.katOverrides || {};
  for (const t of DATEN.transaktionen) {
    const o = ov[t.id];
    if (o && o.zu) {
      const [hk, uk] = o.zu.split('|');
      t.hauptkategorie = hk;
      t.unterkategorie = uk;
    }
    t.gruppe = ordneGruppeZu(t.hauptkategorie, t.unterkategorie);
  }
}

function speichern() {
  if (DATEN.demo) return;
  const s = serialisiere();
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (e) { console.error('localStorage:', e); }
  spiegleBackup(s);
}

function oeffneIDB() {
  return new Promise((res, rej) => {
    const req = indexedDB.open(IDB.name, 1);
    req.onupgradeneeded = e => e.target.result.createObjectStore(IDB.store);
    req.onsuccess = e => res(e.target.result);
    req.onerror = e => rej(e.target.error);
  });
}
async function spiegleBackup(s) {
  try {
    const db = await oeffneIDB();
    const t = db.transaction(IDB.store, 'readwrite');
    t.objectStore(IDB.store).put(s, IDB.key);
    await new Promise((res, rej) => { t.oncomplete = res; t.onerror = () => rej(t.error); });
    db.close();
  } catch (e) { console.error('IndexedDB-Backup:', e); }
}
async function ladeBackup() {
  try {
    const db = await oeffneIDB();
    return await new Promise(res => {
      const req = db.transaction(IDB.store, 'readonly').objectStore(IDB.store).get(IDB.key);
      req.onsuccess = e => { db.close(); res(e.target.result || null); };
      req.onerror = () => { db.close(); res(null); };
    });
  } catch { return null; }
}

// ──────────────────────────────────────────────
// XLSX-IMPORT — zweistufig: parsen → Dialog → anwenden
// ──────────────────────────────────────────────
function exelSerialZuIso(v) {
  if (typeof v === 'number') {
    return new Date(Math.round((v - 25569) * 86400000)).toISOString().slice(0, 10);
  }
  const s = String(v || '').trim();
  const m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return s.slice(0, 10);
}

// Stufe 1: Datei parsen, Transaktionen lesen — DATEN wird NICHT verändert
function parsiereDatei(buffer, dateiname) {
  const wb = XLSX.read(buffer, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
  if (!rows.length) throw new Error('Die Datei enthält keine Daten.');

  const noetig = ['Buchungstag', 'Betrag', 'Kontostand', 'Referenzkonto', 'Buchungs-ID', 'Analyse-Umbuchung'];
  const fehlend = noetig.filter(c => rows[0][c] === undefined);
  if (fehlend.length) throw new Error('Kein Finanzguru-Export — fehlende Spalten: ' + fehlend.join(', '));

  // Konten erkennen + letzten Datei-Kontostand als Hinweis merken
  const erkannteKonten = {};
  const hinweisStaende = {};
  for (const r of rows) {
    const ref = String(r['Referenzkonto']).trim();
    if (!ref) continue;
    erkannteKonten[ref] = {
      referenzkonto: ref,
      name: kontoAnzeigename(ref, r['Name Referenzkonto']),
      typ: kontoTyp(ref, r['Name Referenzkonto']),
    };
    const ks = typeof r['Kontostand'] === 'number' ? r['Kontostand'] : parseFloat(r['Kontostand']) || 0;
    hinweisStaende[ref] = Math.round(ks * 100) / 100;
  }

  // Transaktionen parsen
  const vorhanden = new Set(DATEN.demo ? [] : DATEN.transaktionen.map(t => t.id));
  const neueTxs = [];
  let umbuchungen = 0, duplikate = 0, unklarAnzahl = 0;

  for (const r of rows) {
    if (String(r['Analyse-Umbuchung']).toLowerCase().trim() === 'ja') { umbuchungen++; continue; }
    const id = String(r['Buchungs-ID']).trim();
    if (!id || vorhanden.has(id)) { duplikate++; continue; }
    vorhanden.add(id);

    const ref = String(r['Referenzkonto']).trim();
    const hk = String(r['Analyse-Hauptkategorie']).trim();
    const uk = String(r['Analyse-Unterkategorie']).trim();
    const gruppe = ordneGruppeZu(hk, uk);
    if (gruppe === 'unklar') unklarAnzahl++;

    const datum = exelSerialZuIso(r['Buchungstag']);
    let monat = String(r['Analyse-Monat']).trim();
    if (!/^\d{4}-\d{2}$/.test(monat)) monat = datum.slice(0, 7);

    neueTxs.push({
      id,
      datum,
      monat,
      name: String(r['Beguenstigter/Auftraggeber']).trim() || String(r['Verwendungszweck']).trim().slice(0, 40) || '–',
      betrag: typeof r['Betrag'] === 'number' ? r['Betrag'] : parseFloat(r['Betrag']) || 0,
      hauptkategorie: hk,
      unterkategorie: uk,
      gruppe,
      referenzkonto: ref,
      konto: kontoAnzeigename(ref, r['Name Referenzkonto']),
      zweck: String(r['Verwendungszweck']).trim(),
      iban: String(r['IBAN Beguenstigter/Auftraggeber'] || '').trim(),
      notiz: String(r['Notiz'] || '').trim(),
    });
  }

  return { erkannteKonten, hinweisStaende, neueTxs, umbuchungen, duplikate, unklarAnzahl, dateiname, zeilen: rows.length };
}

// Stufe 2: Geparste Daten anwenden, Kontostände setzen — jetzt wird DATEN verändert
function wendeImportAn(parsed, startstaende) {
  // startstaende: { [ref]: number } — nur für neue Konten ohne gesetzten Startkontostand

  const seq = DATEN.naechsteImportSeq || 1;

  if (DATEN.demo) {
    DATEN = {
      demo: false,
      transaktionen: [],
      kontostaende: {},
      importe: [],
      ziele: [],
      naechsteImportSeq: seq + 1,
      einstellungen: { verschiebungen: {}, customBudgets: {}, mappingOverrides: {}, katOverrides: {} },
    };
  } else {
    DATEN.naechsteImportSeq = seq + 1;
  }

  // Kontostaende aktualisieren
  for (const [ref, k] of Object.entries(parsed.erkannteKonten)) {
    if (!DATEN.kontostaende[ref]) {
      const istPaypal = k.typ === 'paypal';
      const hatStartstand = istPaypal || startstaende[ref] !== undefined;
      DATEN.kontostaende[ref] = {
        referenzkonto: ref,
        name: k.name,
        typ: k.typ,
        startstand: startstaende[ref] ?? 0,
        ankerImportSeq: hatStartstand ? seq : 0,
        manuelGesetzt: hatStartstand,
      };
    } else {
      DATEN.kontostaende[ref].name = k.name;
      DATEN.kontostaende[ref].typ = k.typ;
      // Falls bisher nicht gesetzt und jetzt startstand übergeben
      if (!DATEN.kontostaende[ref].manuelGesetzt && startstaende[ref] !== undefined) {
        DATEN.kontostaende[ref].startstand = startstaende[ref];
        DATEN.kontostaende[ref].ankerImportSeq = seq;
        DATEN.kontostaende[ref].manuelGesetzt = true;
      }
    }
  }

  // Importsequenz auf neue Txs stempeln und einfügen
  for (const tx of parsed.neueTxs) tx.importSeq = seq;
  DATEN.transaktionen.push(...parsed.neueTxs);
  DATEN.transaktionen.sort((a, b) => a.datum.localeCompare(b.datum));
  // Manuelle Kategorie-Overrides erneut anwenden (gilt auch für re-importierte Buchungen per ID)
  reapplyKategorienUndGruppen();

  const zusammenfassung = {
    ts: new Date().toISOString(),
    datei: parsed.dateiname,
    zeilen: parsed.zeilen,
    neu: parsed.neueTxs.length,
    duplikate: parsed.duplikate,
    umbuchungen: parsed.umbuchungen,
    unklar: parsed.unklarAnzahl,
  };
  DATEN.importe.push(zusammenfassung);
  speichern();
  return zusammenfassung;
}

// UI-Flow: Datei lesen → ggf. Dialog → anwenden
function importiereDatei(file) {
  const status = $('import-status');
  status.innerHTML = '<div class="import-progress"><div class="spinner"></div>Lese Datei…</div>';
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const parsed = parsiereDatei(new Uint8Array(e.target.result), file.name);

      // Welche Konten brauchen noch einen manuellen Startkontostand?
      const brauchen = Object.values(parsed.erkannteKonten).filter(k =>
        k.typ !== 'paypal' && !DATEN.kontostaende[k.referenzkonto]?.manuelGesetzt
      );

      const doImport = (startstaende) => {
        const z = wendeImportAn(parsed, startstaende);
        const monate = datenMonate();
        if (monate.length) {
          state.monat = monate[monate.length - 1];
          state.jahr = parseInt(state.monat.slice(0, 4), 10);
        }
        status.innerHTML = importZusammenfassungHtml(z);
        toast(`✅ ${z.neu} Transaktionen importiert`);
        renderMonatsStrip();
        renderRightbar();
        renderAktiveSeite();
      };

      if (brauchen.length) {
        status.innerHTML = '';
        zeigeStartstandDialog(brauchen, parsed.hinweisStaende, doImport);
      } else {
        doImport({});
      }
    } catch (err) {
      console.error(err);
      status.innerHTML = `<div class="import-result fehler">❌ ${esc(err.message)}</div>`;
    }
  };
  reader.readAsArrayBuffer(file);
}

// Dialog: Startkontostand für neue Konten abfragen
function zeigeStartstandDialog(konten, hinweise, callback) {
  const overlay = $('startstand-overlay');
  const body = $('startstand-body');

  body.innerHTML = `
    <p class="settings-note" style="margin-bottom:1.4rem">
      Gib deinen aktuellen Kontostand ein — so wie er jetzt in deiner Banking-App steht.
      Neue Buchungen aus zukünftigen Importen werden automatisch aufaddiert.
      Der <em>Finanzguru-Stand</em> ist der Wert aus der letzten Datei-Zeile (Hinweis).
    </p>
    ${konten.map(k => {
      const hint = hinweise[k.referenzkonto];
      const hintFormatted = hint !== undefined ? fmtEur(hint) : null;
      return `<div class="ss-row">
        <label class="ss-label">
          ${k.typ === 'kreditkarte' ? '💳' : '🏦'} <strong>${esc(k.name)}</strong>
          <span class="ss-iban">${esc(k.referenzkonto)}</span>
        </label>
        <div class="ss-input-wrap">
          <input type="number" class="ss-input" data-ref="${esc(k.referenzkonto)}"
            step="0.01" placeholder="0,00"
            value="${hint !== undefined ? hint : ''}">
          <span class="ss-eur">€</span>
        </div>
        ${hintFormatted ? `<div class="ss-hint">Finanzguru-Stand (letzter Wert in Datei): ${hintFormatted}</div>` : ''}
      </div>`;
    }).join('')}`;

  overlay.classList.remove('hidden');
  // Erstes Input fokussieren
  const ersteInput = overlay.querySelector('.ss-input');
  if (ersteInput) setTimeout(() => ersteInput.focus(), 80);

  $('startstand-bestaetigen').onclick = () => {
    const startstaende = {};
    let alleFilled = true;
    overlay.querySelectorAll('.ss-input').forEach(inp => {
      const val = parseFloat(String(inp.value).replace(',', '.'));
      if (isNaN(val)) {
        inp.classList.add('error');
        alleFilled = false;
      } else {
        inp.classList.remove('error');
        startstaende[inp.dataset.ref] = Math.round(val * 100) / 100;
      }
    });
    if (!alleFilled) { toast('Bitte alle Kontostände eingeben'); return; }
    overlay.classList.add('hidden');
    callback(startstaende);
  };

  $('startstand-abbrechen').onclick = () => {
    overlay.classList.add('hidden');
    toast('Import abgebrochen');
  };
}

// Kontostand manuell korrigieren (Anker neu setzen)
function korrigiereKontostand(ref) {
  const k = DATEN.kontostaende[ref];
  if (!k || k.typ === 'paypal') return;

  const aktuell = kontoStand(k);
  const input = prompt(
    `Kontostand korrigieren: ${k.name}\n\nAktuell berechneter Stand: ${aktuell !== null ? fmtEur(aktuell) : '(noch nicht gesetzt)'}\n\nNeuen Kontostand eingeben (€) — entspricht dem heutigen Bankstand.\nAlle zukünftigen Importe werden darauf aufgerechnet.`,
    aktuell !== null ? String(aktuell).replace('.', ',') : ''
  );
  if (input === null) return;

  const val = parseFloat(String(input).replace(',', '.'));
  if (isNaN(val)) { toast('❌ Ungültige Eingabe'); return; }

  // Anker auf "jetzt" setzen — bestehende Txs zählen nicht mehr, nur zukünftige
  const currentMaxSeq = (DATEN.naechsteImportSeq || 1) - 1;
  k.startstand = Math.round(val * 100) / 100;
  k.ankerImportSeq = currentMaxSeq;
  k.manuelGesetzt = true;
  speichern();

  renderRightbar();
  renderAktiveSeite();
  toast(`✅ ${k.name}: Kontostand auf ${fmtEur(k.startstand)} gesetzt`);
}

function importZusammenfassungHtml(z) {
  const kontoZeilen = Object.values(DATEN.kontostaende).map(k => {
    if (k.typ === 'paypal') return `· ${esc(k.name)}: <em>Kontostand wird ignoriert</em>`;
    const stand = kontoStand(k);
    if (stand === null) return `· ${esc(k.name)}: <em style="color:var(--orange)">Startkontostand nicht gesetzt</em>`;
    const farbe = stand < 0 ? 'var(--red)' : 'var(--green)';
    const zusatz = k.typ === 'kreditkarte' ? ' (Schulden — nicht im Vermögen)' : '';
    return `· ${esc(k.name)}: <strong style="color:${farbe}">${fmtEur(stand)}</strong>${zusatz}`;
  }).join('<br>');
  return `<div class="import-result ok">
    <strong>✅ Import abgeschlossen</strong> — ${esc(z.datei)}<br>
    ${z.zeilen} Zeilen · <strong>${z.neu} neu</strong> ·
    ${z.umbuchungen} Umbuchungen · ${z.duplikate} Duplikate · ${z.unklar} nicht zugeordnet<br><br>
    <strong>Kontostände (Startstand + Buchungen ab diesem Import):</strong><br>${kontoZeilen}<br><br>
    Gesamtvermögen: <strong style="color:var(--green)">${fmtEur(gesamtvermoegen())}</strong> ·
    Kreditkarten-Schulden: <strong style="color:var(--red)">${fmtEur(kreditkartenSchulden())}</strong>
  </div>`;
}

window.__budgetTest = {
  parsiereDatei,
  wendeImportAn,
  get daten() { return DATEN; },
  kontoStand,
  gesamtvermoegen,
  kreditkartenSchulden,
};

// ──────────────────────────────────────────────
// DEMO-DATEN
// ──────────────────────────────────────────────
const MONATE_LABELS = ['JANUAR','FEBRUAR','MÄRZ','APRIL','MAI','JUNI','JULI','AUGUST','SEPTEMBER','OKTOBER','NOVEMBER','DEZEMBER'];
const DEMO_MONATE = ['2026-01','2026-02','2026-03','2026-04','2026-05','2026-06'];

function vary(base, mIdx, salt) {
  const jitter = ((mIdx * 31 + salt * 17) % 23) - 11;
  return Math.round((base + jitter) * 100) / 100;
}

let _txId = 0;
function dtx(monat, tag, name, betrag, hk, uk, konto, zweck) {
  return {
    id: 'demo' + (++_txId),
    datum: `${monat}-${String(tag).padStart(2, '0')}`,
    monat, name,
    betrag: Math.round(betrag * 100) / 100,
    hauptkategorie: hk, unterkategorie: uk,
    gruppe: ordneGruppeZu(hk, uk),
    referenzkonto: 'demo-dkb',
    konto: konto || 'Familienkonto DKB',
    zweck: zweck || '',
    iban: 'DE89 3704 0044 0532 0130 00',
    notiz: '',
    importSeq: 0,
  };
}

function ladeDemoDaten() {
  _txId = 0;
  const alle = [];
  DEMO_MONATE.forEach((m, i) => {
    alle.push(dtx(m, 1,  'ACME Media GmbH', 3248.50, 'Einnahmen', 'Lohn / Gehalt', 'Familienkonto DKB', 'Gehalt'));
    alle.push(dtx(m, 10, 'Familienkasse NRW', 255.00, 'Einnahmen', 'Kindergeld'));
    if (i < 4) alle.push(dtx(m, 15, 'Bezirksregierung Münster', 870.00, 'Einnahmen', 'Elterngeld'));
    alle.push(dtx(m, 1, 'Wohnbau Schmitz GmbH', -1250.00, 'Wohnen', 'Miete'));
    alle.push(dtx(m, 2, 'e-regio GmbH & Co. KG', -98.00, 'Wohnen', 'Strom'));
    alle.push(dtx(m, 3, 'Vodafone GmbH', -39.99, 'Wohnen', 'Internet & Telefon'));
    alle.push(dtx(m, 4, 'HUK-Coburg', -42.50, 'Versicherungen', 'KFZ-Versicherung'));
    alle.push(dtx(m, 12, 'Aral Tankstelle', -vary(68, i, 1), 'Mobilitaet', 'Tanken', 'Barclays Kreditkarte'));
    [['REWE', 6, 84], ['Lidl', 11, 52], ['Edeka', 18, 73], ['REWE', 25, 91]].forEach(([laden, tag2, basis], j) =>
      alle.push(dtx(m, tag2, laden, -vary(basis, i, j + 2), 'Essen & Trinken', 'Lebensmittel')));
    alle.push(dtx(m, 1, 'Trade Republic', -400.00, 'Sparen', 'Sparen/ ETF'));
    alle.push(dtx(m, 6, 'Netflix', -13.99, 'Freizeit', 'Musik/ Streaming', 'Barclays Kreditkarte'));
    alle.push(dtx(m, 7, 'Spotify', -10.99, 'Freizeit', 'Musik/ Streaming', 'Barclays Kreditkarte'));
    alle.push(dtx(m, 8, 'Urban Sports Club', -59.00, 'Freizeit', 'Sport'));
    [["L'Osteria", 7, 48], ['Lieferando', 14, 31], ['Eiscafé Venezia', 21, 14]].forEach(([wo, tag2, basis], j) =>
      alle.push(dtx(m, tag2, wo, -vary(basis, i, j + 7), 'Freizeit', 'Restaurant/ Lieferservice/ Bar', 'PayPal')));
    alle.push(dtx(m, 9, 'dm-drogerie markt', -vary(33, i, 11), 'Drogerie', 'Drogerie'));
    alle.push(dtx(m, 2, 'WWF Deutschland', -15.00, 'Finanzen', 'Spende'));
    if (i % 2 === 1) alle.push(dtx(m, 24, 'Geldautomat Sparkasse', -100.00, 'Sonstiges', 'Bargeld'));
  });

  DATEN = {
    demo: true,
    transaktionen: alle,
    kontostaende: {
      // Demo: ankerImportSeq=0, alle Demo-Txs haben importSeq=0 → 0 > 0 = false → Txs nicht gezählt
      // Kontostand = startstand (die Werte hier)
      'demo-dkb':      { referenzkonto: 'demo-dkb',      name: 'Familienkonto DKB',    typ: 'giro',        startstand: 3555.71, ankerImportSeq: 0, manuelGesetzt: true },
      'demo-privat':   { referenzkonto: 'demo-privat',   name: 'Privatkonto',          typ: 'giro',        startstand: 1240.00, ankerImportSeq: 0, manuelGesetzt: true },
      'demo-barclays': { referenzkonto: 'demo-barclays', name: 'Barclays Kreditkarte', typ: 'kreditkarte', startstand: -571.29, ankerImportSeq: 0, manuelGesetzt: true },
      'demo-paypal':   { referenzkonto: 'demo-paypal',   name: 'PayPal',               typ: 'paypal',      startstand: 0,       ankerImportSeq: 0, manuelGesetzt: false },
    },
    importe: [],
    ziele: [
      { id: 'demo-z1', name: 'Sommerurlaub Italien', icon: '🏖️', typ: 'fest', zielbetrag: 2400, zieldatum: '2026-08', stand: 900 },
      { id: 'demo-z2', name: 'Neue Waschmaschine', icon: '🧺', typ: 'fest', zielbetrag: 650, zieldatum: '2026-10', stand: 150 },
      { id: 'demo-z3', name: 'Notgroschen', icon: '🐷', typ: 'spartopf', rate: 50, stand: 320, startdatum: '2026-01', letzteRate: aktuellerKalenderMonat(), historie: [
        { monat: '2026-01', betrag: 50, art: 'auto' },
        { monat: '2026-02', betrag: 50, art: 'auto' },
        { monat: '2026-03', betrag: 50, art: 'auto' },
        { monat: '2026-04', betrag: 50, art: 'auto' },
        { monat: '2026-05', betrag: 50, art: 'auto' },
        { monat: '2026-05', betrag: 70, art: 'einzahlung' },
      ] },
    ],
    naechsteImportSeq: 1,
    einstellungen: { verschiebungen: {}, customBudgets: {}, mappingOverrides: {}, katOverrides: {} },
  };
}

// ──────────────────────────────────────────────
// UI-STATE & HELFER
// ──────────────────────────────────────────────
const TX_PRO_SEITE = 100;
const state = {
  jahr: 2026,
  monat: '2026-06',
  periode: 'monat',
  txSeite: 1,
  analyseFilter: { monat: '', gruppe: '', kategorie: '', konto: '', suche: '' },
  filter: { monat: '', gruppe: '', konto: '', suche: '', preset: '', von: '', bis: '' },
  charts: {},
};

const $ = id => document.getElementById(id);

function fmtEur(n, vorzeichen = false) {
  const f = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: Math.abs(n) % 1 > 0.004 ? 2 : 0 }).format(Math.abs(n));
  if (n < 0) return '−' + f;
  if (vorzeichen && n > 0) return '+' + f;
  return f;
}
function fmtDatum(s) { const [y, m, d] = s.split('-'); return `${d}.${m}.${y}`; }
function monatsLabel(m) { return MONATE_LABELS[parseInt(m.split('-')[1], 10) - 1]; }
function monatsLabelSchoen(m) {
  const l = monatsLabel(m);
  return l.charAt(0) + l.slice(1).toLowerCase() + ' ' + m.slice(0, 4);
}
function esc(s) { return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

function datenMonate() {
  return [...new Set(DATEN.transaktionen.map(t => t.monat))].filter(m => /^\d{4}-\d{2}$/.test(m)).sort();
}
function verfuegbareJahre() {
  return [...new Set(datenMonate().map(m => parseInt(m.slice(0, 4), 10)))].sort((a, b) => a - b);
}

// Aus einem Spartopf bezahlte Buchungen sind aus dem Monatsbudget ausgenommen
// (das Geld wurde bereits angespart) — sie zählen sonst doppelt. Kontostände bleiben
// unberührt, weil das Geld real vom Konto abging (siehe kontoStand).
function txImMonat(m) { return DATEN.transaktionen.filter(t => t.monat === m && !t.ausPot); }

function spartoepfe() { return (DATEN.ziele || []).filter(z => z.typ === 'spartopf'); }

// Letzter Tag eines Monats als 'YYYY-MM-DD'
function monatsEnde(m) {
  const [y, mo] = m.split('-').map(Number);
  return `${m}-${String(new Date(y, mo, 0).getDate()).padStart(2, '0')}`;
}

// Zeitraum-Preset → konkreter Datumsbereich. Anker ist der letzte Monat mit Daten.
function aufloeseZeitraum(preset) {
  const anker = datenMonate().slice(-1)[0];
  if (!anker) return { von: '', bis: '' };
  const bis = monatsEnde(anker);
  if (preset === '3m') return { von: verschiebeMonat(anker, -2) + '-01', bis };
  if (preset === '6m') return { von: verschiebeMonat(anker, -5) + '-01', bis };
  if (preset === 'ytd') return { von: anker.slice(0, 4) + '-01-01', bis };
  return { von: '', bis: '' };
}
function summe(txs) { return txs.reduce((s, t) => s + t.betrag, 0); }
function einnahmen(txs) { return Math.max(0, summe(txs.filter(t => t.gruppe === 'einnahmen'))); }
function ausgaben(txs) { return -summe(txs.filter(t => t.gruppe !== 'einnahmen' && t.gruppe !== 'sparen')); }
function gespart(txs) { return -summe(txs.filter(t => t.gruppe === 'sparen')); }
function gruppenAusgaben(txs, g) { return -summe(txs.filter(t => t.gruppe === g)); }

function nachUnterkategorie(txs, gruppe) {
  const map = {};
  txs.filter(t => t.gruppe === gruppe).forEach(t => {
    map[t.unterkategorie] = (map[t.unterkategorie] || 0) - t.betrag;
  });
  return Object.entries(map).filter(([, v]) => v > 0.005).sort((a, b) => b[1] - a[1]);
}

function toast(msg, dauer = 2600) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), dauer);
}

function zerstoereChart(key) {
  if (state.charts[key]) { state.charts[key].destroy(); delete state.charts[key]; }
}
function chartFarben() {
  const light = document.documentElement.getAttribute('data-theme') === 'light';
  return {
    grid: light ? 'rgba(70, 86, 180, .1)' : 'rgba(120, 134, 255, .08)',
    tick: light ? '#4d5784' : '#9aa5d6',
    legend: light ? '#161d45' : '#e9edff',
  };
}

// ──────────────────────────────────────────────
// BUDGET-LIMITS, VERSCHIEBUNG & ÜBERTRAG (YNAB-Option-A)
// ──────────────────────────────────────────────
function monateZwischen(von, bisExkl) {
  const res = [];
  let [y, m] = von.split('-').map(Number);
  let key = von;
  while (key < bisExkl && res.length < 600) {
    res.push(key);
    m++; if (m > 12) { m = 1; y++; }
    key = `${y}-${String(m).padStart(2, '0')}`;
  }
  return res;
}

function verschiebeMonat(m, delta) {
  let [y, mo] = m.split('-').map(Number);
  mo += delta;
  while (mo > 12) { mo -= 12; y++; }
  while (mo < 1)  { mo += 12; y--; }
  return `${y}-${String(mo).padStart(2, '0')}`;
}

// Budget & Rollover gelten erst ab diesem Monat — nie rückwirkend.
const BUDGET_START = '2026-01';

// Effektives Limit eines Topfs in einem Monat = Basis-Limit + Verschiebung dieses Monats
function monatsLimit(g, m) {
  const basis = GRUPPEN[g].limit || 0;
  const delta = DATEN.einstellungen.verschiebungen?.[m]?.[g] || 0;
  return Math.round((basis + delta) * 100) / 100;
}

// Alle Budget-Töpfe: die 3 Standard-Limit-Gruppen + vom User angelegte Kategorie-Budgets
function customBudgets() { return DATEN.einstellungen.customBudgets || {}; }
function budgetToepfe() {
  return [
    ...LIMIT_GRUPPEN.map(g => ({
      typ: 'gruppe', key: g, label: GRUPPEN[g].label, icon: GRUPPEN[g].icon,
      color: GRUPPEN[g].color, hint: GRUPPEN[g].hint,
    })),
    ...Object.keys(customBudgets()).map(k => {
      const [hk, uk] = k.split('|');
      return {
        typ: 'kat', key: k, label: prettyKat(uk || hk), icon: '🎯',
        color: '#60a5fa', hint: prettyKat(hk),
      };
    }),
  ];
}
function topfLimit(t, m) {
  if (t.typ === 'gruppe') return monatsLimit(t.key, m);
  return Math.round((customBudgets()[t.key]?.limit || 0) * 100) / 100;
}
function topfTxs(t, txs) {
  if (t.typ === 'gruppe') return txs.filter(x => x.gruppe === t.key);
  return txs.filter(x => `${x.hauptkategorie}|${x.unterkategorie}` === t.key);
}
function topfAusgaben(t, txs) { return Math.max(0, -summe(topfTxs(t, txs))); }

// Übertrag aus dem Vormonat: Summe aller Topf-Überziehungen des Vormonats (positiver Betrag = Abzug).
// Töpfe starten jeden Monat frisch — keine Rückrollung in den Topf, nur einmaliger Abzug vom verfügbaren Geld.
// Greift erst ab BUDGET_START (Januar 2026) — nie rückwirkend.
function uebertragVormonat(m) {
  if (m <= BUDGET_START) return 0;
  const vm = verschiebeMonat(m, -1);
  if (!datenMonate().includes(vm)) return 0;
  const vmTxs = txImMonat(vm);
  const ueber = budgetToepfe().reduce((s, t) => {
    const aus = topfAusgaben(t, vmTxs);
    return s + Math.max(0, aus - topfLimit(t, vm));
  }, 0);
  return Math.round(ueber * 100) / 100;
}

// ──────────────────────────────────────────────
// NAVIGATION
// ──────────────────────────────────────────────
function renderJahresNav() {
  const jahre = verfuegbareJahre();
  $('jahr-label').textContent = state.jahr;
  $('jahr-prev').disabled = !jahre.length || state.jahr <= jahre[0];
  $('jahr-next').disabled = !jahre.length || state.jahr >= jahre[jahre.length - 1];
}

function renderMonatsStrip() {
  renderJahresNav();
  const mitDaten = new Set(datenMonate());
  const strip = $('month-strip');
  strip.innerHTML = MONATE_LABELS.map((label, i) => {
    const m = `${state.jahr}-${String(i + 1).padStart(2, '0')}`;
    const cls = ['month-btn'];
    if (m === state.monat) cls.push('active');
    if (mitDaten.has(m)) cls.push('has-data');
    return `<button class="${cls.join(' ')}" data-monat="${m}">${label}</button>`;
  }).join('');
  strip.querySelectorAll('.month-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.monat = btn.dataset.monat;
      renderMonatsStrip();
      renderAktiveSeite();
      renderRightbar();
    });
  });
  const aktiv = strip.querySelector('.active');
  if (aktiv) aktiv.scrollIntoView({ inline: 'center', block: 'nearest' });
}

function wechsleJahr(delta) {
  const jahre = verfuegbareJahre();
  if (!jahre.length) return;
  const idx = jahre.indexOf(state.jahr);
  const neu = jahre[idx + delta];
  if (neu === undefined) return;
  state.jahr = neu;
  state.monat = `${neu}-${state.monat.slice(5)}`;
  renderMonatsStrip();
  renderAktiveSeite();
  renderRightbar();
}

// ──────────────────────────────────────────────
// RECHTE SIDEBAR
// ──────────────────────────────────────────────
function renderRightbar() {
  const txs = txImMonat(state.monat);
  const ein = einnahmen(txs);
  const aus = ausgaben(txs);
  const spar = gespart(txs);
  const toepfe = budgetToepfe();
  const limitGesamt = toepfe.reduce((s, t) => s + topfLimit(t, state.monat), 0);
  const verbraucht = toepfe.reduce((s, t) => s + topfAusgaben(t, txs), 0);
  const uebertrag = uebertragVormonat(state.monat);

  // Nettovermögen = alle Girokonten + Kreditkarten (Schulden sind negativ)
  const netto = gesamtvermoegen() + kreditkartenSchulden();
  $('rb-balance').textContent = fmtEur(netto);
  $('rb-balance').style.color = netto < 0 ? 'var(--red)' : 'var(--green)';
  $('rb-balance-label').textContent = 'Nettovermögen';

  // Budget verfügbar = Limits − Verbrauch − Übertrag aus Vormonat (YNAB-Option-A)
  const budgetRest = limitGesamt - verbraucht - uebertrag;
  const stats = [
    { icon: '💰', label: 'Budget verfügbar', wert: fmtEur(budgetRest), farbe: budgetRest < 0 ? 'var(--red)' : '', bg: 'rgba(139,92,246,.18)', glow: 'rgba(139,92,246,.5)' },
    ...(uebertrag > 0 ? [{ icon: '↩️', label: 'Übertrag Vormonat', wert: '−' + fmtEur(uebertrag), farbe: 'var(--red)', bg: 'rgba(251,92,126,.14)', glow: 'rgba(251,92,126,.4)' }] : []),
    { icon: '📈', label: 'Einnahmen',        wert: fmtEur(ein),  bg: 'rgba(52,211,153,.15)',  glow: 'rgba(52,211,153,.45)' },
    { icon: '📉', label: 'Ausgaben',         wert: fmtEur(-aus), bg: 'rgba(251,92,126,.14)',  glow: 'rgba(251,92,126,.4)' },
    { icon: '🏦', label: 'Gespart',          wert: fmtEur(spar), bg: 'rgba(34,211,238,.14)',  glow: 'rgba(34,211,238,.45)' },
  ];
  $('quick-stats').innerHTML = stats.map(s => `
    <div class="qs-item">
      <div class="qs-icon" style="background:${s.bg};box-shadow:0 0 14px ${s.glow}">${s.icon}</div>
      <div class="qs-main">
        <div class="qs-label">${s.label}</div>
        <div class="qs-value"${s.farbe ? ` style="color:${s.farbe}"` : ''}>${s.wert}</div>
      </div>
    </div>`).join('');

  $('konten-list').innerHTML = Object.values(DATEN.kontostaende).map(k => {
    const stand = kontoStand(k);
    let wert;
    if (k.typ === 'paypal') {
      wert = '<span style="color:var(--muted)">—</span>';
    } else if (stand === null) {
      wert = '<span style="color:var(--orange);font-size:.75rem">Nicht gesetzt</span>';
    } else {
      wert = `<span class="wert ${stand < 0 ? 'neg' : 'pos'}">${fmtEur(stand)}</span>`;
    }
    const editBtn = k.typ !== 'paypal'
      ? `<button class="konto-edit-btn" data-ref="${esc(k.referenzkonto)}" title="Kontostand korrigieren">✏️</button>`
      : '';
    return `<div class="konto-item"><span class="name">${esc(k.name)}</span>${wert}${editBtn}</div>`;
  }).join('');

  $('konten-list').querySelectorAll('.konto-edit-btn').forEach(btn =>
    btn.addEventListener('click', () => korrigiereKontostand(btn.dataset.ref)));
}

// ──────────────────────────────────────────────
// SEITE 1: DASHBOARD
// ──────────────────────────────────────────────
function renderDashboard() {
  const txs = txImMonat(state.monat);
  const ein = einnahmen(txs);
  const aus = ausgaben(txs);
  $('dash-sub').innerHTML = DATEN.demo
    ? `Übersicht für ${monatsLabelSchoen(state.monat)} · <span class="demo-chip">DEMO-DATEN</span>`
    : `Übersicht für ${monatsLabelSchoen(state.monat)}`;

  const limitGesamt = LIMIT_GRUPPEN.reduce((s, g) => s + monatsLimit(g, state.monat), 0);
  const segmente = LIMIT_GRUPPEN.map(g => Math.max(0, gruppenAusgaben(txs, g)));
  const verbraucht = segmente.reduce((s, v) => s + v, 0);
  const frei = Math.max(0, limitGesamt - verbraucht);
  const pct = limitGesamt ? Math.round((verbraucht / limitGesamt) * 100) : 0;
  $('donut-pct').textContent = pct + '%';

  zerstoereChart('donut');
  state.charts.donut = new Chart($('chart-donut'), {
    type: 'doughnut',
    data: {
      labels: [...LIMIT_GRUPPEN.map(g => GRUPPEN[g].label), 'Frei'],
      datasets: [{
        data: [...segmente, frei],
        backgroundColor: [...LIMIT_GRUPPEN.map(g => GRUPPEN[g].color), 'rgba(120,134,255,.08)'],
        borderWidth: 0, hoverOffset: 5,
      }],
    },
    options: {
      cutout: '76%', maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: c => ' ' + fmtEur(c.parsed) } },
      },
    },
  });
  $('donut-legend').innerHTML = LIMIT_GRUPPEN.map(g =>
    `<span class="leg"><span class="dot" style="background:${GRUPPEN[g].color};color:${GRUPPEN[g].color}"></span>${GRUPPEN[g].label}</span>`
  ).join('');

  const FIX_EINNAHMEN = ['Lohn / Gehalt', 'Kindergeld', 'Elterngeld', 'Mieteinnahmen', 'Rente/Pension'];
  const fixEin = Math.max(0, summe(txs.filter(t => t.gruppe === 'einnahmen' && FIX_EINNAHMEN.includes(t.unterkategorie))));
  const sonstEin = Math.max(0, ein - fixEin);
  // Ausgaben pro Budget-Gruppe aufschlüsseln — Fixkosten/Lebenshaltung/Unregelmäßiges + alle Budget-Gruppen
  const BREAKDOWN_GRUPPEN = ['fixkosten', 'lebenshaltung', 'unregelmaessiges', 'persoenliches', 'ausgehen', 'unterhaltung', 'ausfluege', 'geschenkeSpenden'];
  const ausgRows = BREAKDOWN_GRUPPEN.map(g => ({
    label: GRUPPEN[g].label,
    wert: Math.max(0, gruppenAusgaben(txs, g)),
    farbe: GRUPPEN[g].color,
  }));
  const sonst = Math.max(0, aus - ausgRows.reduce((s, r) => s + r.wert, 0));
  const gesamt = ein + Math.max(0, aus) || 1;

  const reihe = (label, wert, anteil, farbe) => `
    <div class="bd-row">
      <span>${label}</span>
      <span><span class="val">${fmtEur(wert)}</span><span class="pct">${anteil}%</span></span>
    </div>
    <div class="bd-bar"><i style="width:${Math.min(100, anteil * 2)}%;background:${farbe};box-shadow:0 0 8px ${farbe}"></i></div>`;

  // Aufklappbarer Block (Einnahmen ODER Ausgaben-Gruppe): Klick → Unterkategorien → Klick → einzelne Buchungen
  const bdBlock = (g, { einnahme = false, kopf = false, farbe = '' } = {}) => {
    const grp = GRUPPEN[g];
    const grpTxs = txs.filter(t => t.gruppe === g);
    const wert = einnahme ? Math.max(0, summe(grpTxs)) : Math.max(0, -summe(grpTxs));
    const anteil = Math.round(wert / gesamt * 100);
    // vorzeichen-bewusste Unterkategorien
    const map = {};
    grpTxs.forEach(t => { const v = einnahme ? t.betrag : -t.betrag; if (v > 0) map[t.unterkategorie] = (map[t.unterkategorie] || 0) + v; });
    const subs = Object.entries(map).filter(([, v]) => v > 0.005).sort((a, b) => b[1] - a[1]);
    const zeile = kopf
      ? `<div class="bd-head clickable"><span class="label" style="color:${farbe}"><span class="bd-caret">▸</span>${grp.label}</span>
           <span><span class="val">${fmtEur(wert)}</span><span class="pct">${anteil}%</span></span></div>`
      : `<div class="bd-row clickable"><span><span class="bd-caret">▸</span>${grp.icon} ${grp.label}</span>
           <span><span class="val">${fmtEur(wert)}</span><span class="pct">${anteil}%</span></span></div>`;
    const balken = kopf ? '' : `<div class="bd-bar"><i style="width:${Math.min(100, anteil * 2)}%;background:${grp.color};box-shadow:0 0 8px ${grp.color}"></i></div>`;
    return `<div class="bd-block" data-hassubs="${subs.length ? 1 : 0}">
      ${zeile}
      ${balken}
      <div class="bd-detail">
        ${subs.map(([uk, v]) => `<div class="sub-row"><span>${esc(prettyKat(uk))}</span><span class="v">${fmtEur(v)}</span></div>`).join('') || '<div class="sub-row"><span>Keine Buchungen</span></div>'}
        ${subs.length ? '<div class="bgroup-hint2">Nochmal klicken → einzelne Buchungen</div>' : ''}
      </div>
      <div class="bd-txliste">${txListeHtml(grpTxs, 'Keine Buchungen in diesem Monat.')}</div>
    </div>`;
  };

  $('breakdown').innerHTML = `
    ${bdBlock('einnahmen', { einnahme: true, kopf: true, farbe: 'var(--green)' })}
    <div class="bd-head"><span class="label" style="color:var(--red)">Ausgaben</span>
      <span><span class="val">${fmtEur(Math.max(0, aus))}</span><span class="pct">${Math.round(Math.max(0, aus) / gesamt * 100)}%</span></span></div>
    ${BREAKDOWN_GRUPPEN.map(g => bdBlock(g)).join('')}
    ${sonst > 0.005 ? reihe('Sonstiges', sonst, Math.round(sonst / gesamt * 100), '#94a3b8') : ''}`;

  // Tri-State-Klick wie bei den Budget-Karten
  $('breakdown').querySelectorAll('.bd-block').forEach(block => {
    block.querySelector('.clickable').addEventListener('click', () => {
      const hatSubs = block.dataset.hassubs === '1';
      if (block.classList.contains('s2')) block.classList.remove('s1', 's2');
      else if (block.classList.contains('s1')) { block.classList.remove('s1'); block.classList.add('s2'); }
      else block.classList.add(hatSubs ? 's1' : 's2');
    });
    bindTxKlicks(block);
  });
  bindAlleToggle('dash-expand-toggle', () => [...$('breakdown').querySelectorAll('.bd-block')]);

  const cf = chartFarben();
  const mitDaten = new Set(datenMonate());
  // Rollierend: die letzten 12 Monate bis zum aktuell gewählten Monat (nicht nur das Kalenderjahr)
  const roll12 = Array.from({ length: 12 }, (_, i) => verschiebeMonat(state.monat, -(11 - i)));
  const labels = roll12.map(m => monatsLabel(m).slice(0, 3) + (m.slice(5) === '01' ? " '" + m.slice(2, 4) : ''));
  const einJahr = roll12.map(m => mitDaten.has(m) ? Math.round(einnahmen(txImMonat(m))) : null);
  const ausJahr = roll12.map(m => mitDaten.has(m) ? Math.round(ausgaben(txImMonat(m))) : null);

  zerstoereChart('jahr');
  const ctx = $('chart-jahr').getContext('2d');
  const gradEin = ctx.createLinearGradient(0, 0, 0, 270);
  gradEin.addColorStop(0, 'rgba(52, 211, 153, .35)'); gradEin.addColorStop(1, 'rgba(52, 211, 153, 0)');
  const gradAus = ctx.createLinearGradient(0, 0, 0, 270);
  gradAus.addColorStop(0, 'rgba(139, 92, 246, .4)'); gradAus.addColorStop(1, 'rgba(139, 92, 246, 0)');

  state.charts.jahr = new Chart($('chart-jahr'), {
    type: 'line',
    data: {
      labels,
      datasets: [
        { label: 'Einnahmen', data: einJahr, borderColor: '#34d399', backgroundColor: gradEin, fill: true, tension: .4, pointRadius: 3, pointBackgroundColor: '#34d399', borderWidth: 2.5 },
        { label: 'Ausgaben',  data: ausJahr, borderColor: '#a78bfa', backgroundColor: gradAus, fill: true, tension: .4, pointRadius: 3, pointBackgroundColor: '#a78bfa', borderWidth: 2.5 },
      ],
    },
    options: {
      maintainAspectRatio: false,
      scales: {
        x: { ticks: { color: cf.tick, font: { size: 10 } }, grid: { display: false } },
        y: { ticks: { color: cf.tick, callback: v => '€' + v }, grid: { color: cf.grid } },
      },
      plugins: {
        legend: { labels: { color: cf.legend, font: { size: 11 }, usePointStyle: true, pointStyle: 'circle' } },
        tooltip: { callbacks: { label: c => ` ${c.dataset.label}: ${fmtEur(c.parsed.y)}` } },
      },
    },
  });

  const letzte = [...txs].sort((a, b) => b.datum.localeCompare(a.datum));
  $('dash-recent').innerHTML = letzte.map(t => txMiniHtml(t)).join('') ||
    '<p class="settings-note">Keine Buchungen in diesem Monat.</p>';
  $('dash-recent').querySelectorAll('[data-tx]').forEach(el =>
    el.addEventListener('click', () => oeffneTxModal(el.dataset.tx)));
}

// Scrollbare, kompakte Transaktionsliste — wiederverwendet in Budget-Karten, Such-Analyse, Dashboard
function txListeHtml(txs, leer = 'Keine Buchungen.') {
  const sorted = [...txs].sort((a, b) => b.datum.localeCompare(a.datum));
  if (!sorted.length) return `<p class="settings-note" style="padding:.4rem .2rem">${leer}</p>`;
  return `<div class="txliste">${sorted.map(txMiniHtml).join('')}</div>`;
}
function bindTxKlicks(root) {
  root.querySelectorAll('[data-tx]').forEach(el =>
    el.addEventListener('click', e => { e.stopPropagation(); oeffneTxModal(el.dataset.tx); }));
  root.querySelectorAll('[data-pot-remove]').forEach(b =>
    b.addEventListener('click', e => { e.stopPropagation(); txAusPotEntfernen(b.dataset.potRemove); }));
}

// Toggle „Alle aufklappen / Alle zuklappen“ — blocksFn liefert die aufklappbaren Elemente (mit data-hassubs)
function bindAlleToggle(btnId, blocksFn) {
  const btn = $(btnId);
  if (!btn) return;
  const setLabel = (offen) => { btn.textContent = offen ? '⊖ Alle zuklappen' : '⊕ Alle aufklappen'; };
  const istOffen = () => blocksFn().some(b => b.classList.contains('s1') || b.classList.contains('s2'));
  setLabel(istOffen());
  btn.onclick = () => {
    const blocks = blocksFn();
    const offen = blocks.some(b => b.classList.contains('s1') || b.classList.contains('s2'));
    blocks.forEach(b => {
      b.classList.remove('s1', 's2');
      if (!offen) b.classList.add(b.dataset.hassubs === '1' ? 's1' : 's2');
    });
    setLabel(!offen);
  };
}

function txMiniHtml(t) {
  const g = GRUPPEN[t.gruppe];
  return `<div class="tx-mini-item" data-tx="${t.id}">
    <div class="tx-ico" style="background:${g.color}22;box-shadow:0 0 12px ${g.color}33">${g.icon}</div>
    <div class="tx-mini-main">
      <div class="tx-mini-name">${esc(t.name)} ${potBadgeHtml(t)}</div>
      <div class="tx-mini-sub">${fmtDatum(t.datum)} · ${g.label}</div>
    </div>
    <span class="tx-betrag ${t.betrag > 0 ? 'pos' : 'neg'}">${fmtEur(t.betrag, true)}</span>
  </div>`;
}

// Badge „Bezahlt aus: <Spartopf>“ — klickbar zum Entfernen der Zuordnung.
function potBadgeHtml(t) {
  if (!t.ausPot) return '';
  const z = (DATEN.ziele || []).find(x => x.id === t.ausPot);
  const name = z ? z.name : (t.ausPotName || 'Spartopf');
  return `<span class="pot-badge" data-pot-remove="${t.id}" title="Aus Spartopf bezahlt — klicken zum Entfernen">🐷 Aus: ${esc(name)}</span>`;
}

// ──────────────────────────────────────────────
// SEITE 2: BUDGET
// ──────────────────────────────────────────────
function renderBudget() {
  const txs = txImMonat(state.monat);
  $('budget-sub').innerHTML = `Budget-Töpfe für ${monatsLabelSchoen(state.monat)} · <span class="gilt-ab">Budget &amp; Rollover gelten ab ${monatsLabelSchoen(BUDGET_START)}</span>`;

  // Übertrag aus Vormonat (einmaliger Abzug)
  const uebertrag = uebertragVormonat(state.monat);
  $('budget-uebertrag').innerHTML = uebertrag > 0
    ? `<span class="ut-ico">↩️</span> Übertrag aus Vormonat: <strong class="neg">−${fmtEur(uebertrag)}</strong>
       <span class="ut-note">— Überziehungen aus ${monatsLabelSchoen(verschiebeMonat(state.monat, -1))} werden einmalig vom verfügbaren Geld abgezogen.</span>`
    : '';
  $('budget-uebertrag').style.display = uebertrag > 0 ? '' : 'none';

  const toepfe = budgetToepfe();
  $('budget-groups').innerHTML = toepfe.map((t, idx) => {
    const verfuegbar = topfLimit(t, state.monat);
    const verschoben = t.typ === 'gruppe' ? (DATEN.einstellungen.verschiebungen?.[state.monat]?.[t.key] || 0) : 0;
    const tTxs = topfTxs(t, txs);
    const ausg = Math.max(0, -summe(tTxs));
    const pct = verfuegbar > 0 ? (ausg / verfuegbar) * 100 : (ausg > 0 ? 100 : 0);
    const pctGerundet = Math.round(pct);
    const status = pct > 100 ? 'over' : pct > 90 ? 'warn' : pct > 70 ? 'warn' : 'ok';
    const rest = verfuegbar - ausg;
    // Bei Gruppen-Töpfen: Unterkategorien-Ebene. Bei Kategorie-Töpfen direkt zur Buchungsliste.
    const subs = t.typ === 'gruppe' ? nachUnterkategorie(txs, t.key) : [];
    const entfernBtn = t.typ === 'kat'
      ? `<button class="bgroup-edit" data-remove="${esc(t.key)}" title="Budget entfernen">🗑️</button>` : '';

    return `<div class="bgroup" data-topf="${idx}" data-hassubs="${subs.length ? 1 : 0}">
      <div class="bgroup-head">
        <span class="bgroup-icon" style="${t.typ === 'kat' ? `color:${t.color}` : ''}">${t.icon}</span>
        <span class="bgroup-name">${esc(t.label)}${t.hint ? `<span class="bgroup-hint">${esc(t.hint)}</span>` : ''}</span>
        <span class="bgroup-amount">${fmtEur(ausg)} <span class="von">von ${fmtEur(verfuegbar)}</span></span>
        <button class="bgroup-edit" data-edit-topf="${idx}" title="Limit bearbeiten">✏️</button>
        ${entfernBtn}
      </div>
      <div class="pbar"><div class="pbar-fill ${status}" style="width:${Math.min(100, Math.max(0, pct))}%"></div></div>
      <div class="bgroup-foot">
        <span class="verbraucht-chip ${pctGerundet > 100 ? 'neg' : ''}">${pctGerundet}% verbraucht</span>
        ${verschoben ? `<span class="verschoben-chip ${verschoben < 0 ? 'neg' : ''}" title="Budget für diesen Monat verschoben">${verschoben > 0 ? '+' : ''}${fmtEur(verschoben)} verschoben</span>` : ''}
        <span>Noch verfügbar: <strong style="color:${rest < 0 ? 'var(--red)' : 'var(--green)'}">${fmtEur(rest)}</strong></span>
      </div>
      <div class="bgroup-detail">
        ${subs.map(([uk, v]) => `<div class="sub-row"><span>${esc(prettyKat(uk))}</span><span class="v">${fmtEur(v)}</span></div>`).join('') || '<div class="sub-row"><span>Keine Buchungen</span></div>'}
        <div class="bgroup-hint2">Nochmal klicken → einzelne Buchungen</div>
      </div>
      <div class="bgroup-txliste">${txListeHtml(tTxs, 'Keine Buchungen in diesem Monat.')}</div>
    </div>`;
  }).join('') +
    `<button class="bgroup-add" id="bgroup-add"><span class="plus">+</span> Kategorie als Budget hinzufügen</button>`;

  // Tri-State-Klick: zu → Unterkategorien → Buchungen → zu
  // Kategorie-Töpfe (ohne Unterkategorie-Ebene) springen direkt zur Buchungsliste.
  $('budget-groups').querySelectorAll('.bgroup').forEach(card => {
    card.addEventListener('click', e => {
      if (e.target.closest('.bgroup-edit') || e.target.closest('[data-tx]')) return;
      const hatSubs = card.dataset.hassubs === '1';
      if (card.classList.contains('s2')) { card.classList.remove('s1', 's2'); }
      else if (card.classList.contains('s1')) { card.classList.remove('s1'); card.classList.add('s2'); }
      else { card.classList.add(hatSubs ? 's1' : 's2'); }
    });
    bindTxKlicks(card);
  });
  $('budget-groups').querySelectorAll('[data-edit-topf]').forEach(btn => {
    btn.addEventListener('click', e => { e.stopPropagation(); topfLimitBearbeiten(toepfe[+btn.dataset.editTopf]); });
  });
  $('budget-groups').querySelectorAll('[data-remove]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const key = btn.dataset.remove;
      delete DATEN.einstellungen.customBudgets[key];
      speichern(); renderBudget(); renderRightbar();
      toast('Budget entfernt');
    });
  });
  $('bgroup-add').addEventListener('click', zeigeKategorieBudgetDialog);
  bindAlleToggle('budget-expand-toggle', () => [...$('budget-groups').querySelectorAll('.bgroup')]);

  // Tracking-Gruppen: Monatssumme + Unterkategorie-Balken, kein Limit
  $('tracking-cards').innerHTML = TRACKING_GRUPPEN.map(g => {
    const grp = GRUPPEN[g];
    const subs = nachUnterkategorie(txs, g);
    const max = subs.length ? subs[0][1] : 1;
    const total = Math.max(0, gruppenAusgaben(txs, g));
    const valueCls = g === 'sparen' ? ' glow-text-green' : '';
    return `<div class="card">
      <div class="card-title">${grp.icon} ${esc(grp.label)}</div>
      ${grp.hint ? `<p class="bgroup-hint" style="margin:-.2rem 0 .2rem">${esc(grp.hint)}</p>` : ''}
      <div class="big-value${valueCls}" style="margin:.4rem 0 1rem">${fmtEur(total)}</div>
      <div class="subcat-bars">
        ${subs.map(([uk, v]) => `
        <div class="scb">
          <span class="n" title="${esc(prettyKat(uk))}">${esc(prettyKat(uk))}</span>
          <div class="bar"><i style="width:${(v / max) * 100}%;background:linear-gradient(90deg,${grp.color}88,${grp.color});box-shadow:0 0 10px ${grp.color}66"></i></div>
          <span class="v">${fmtEur(v)}</span>
        </div>`).join('') || '<p class="settings-note">Keine Buchungen in diesem Monat.</p>'}
      </div>
    </div>`;
  }).join('');
}

// Budget zwischen den 3 Limit-Töpfen verschieben — nur für den aktuell angezeigten Monat
function zeigeVerschiebenDialog() {
  const overlay = $('verschieben-overlay');
  const body = $('verschieben-body');
  const m = state.monat;
  const hatVerschiebung = Object.values(DATEN.einstellungen.verschiebungen?.[m] || {}).some(v => Math.abs(v) > 0.005);

  const optionen = (sel) => LIMIT_GRUPPEN.map(g =>
    `<option value="${g}" ${g === sel ? 'selected' : ''}>${GRUPPEN[g].icon} ${GRUPPEN[g].label} (${fmtEur(monatsLimit(g, m))})</option>`).join('');

  body.innerHTML = `
    <p class="settings-note" style="margin-bottom:1.2rem">
      Verschiebt Budget nur für <strong>${monatsLabelSchoen(m)}</strong> — andere Monate bleiben unberührt.
    </p>
    <div class="vs-row">
      <label class="vs-label">Von Topf</label>
      <select class="vs-select" id="vs-von">${optionen(LIMIT_GRUPPEN[0])}</select>
    </div>
    <div class="vs-row">
      <label class="vs-label">Zu Topf</label>
      <select class="vs-select" id="vs-zu">${optionen(LIMIT_GRUPPEN[1])}</select>
    </div>
    <div class="vs-row">
      <label class="vs-label">Betrag</label>
      <div class="ss-input-wrap">
        <input type="number" class="ss-input" id="vs-betrag" step="1" min="0" placeholder="0">
        <span class="ss-eur">€</span>
      </div>
    </div>
    ${hatVerschiebung ? `<button class="link-reset" id="vs-reset">↺ Verschiebungen für ${monatsLabelSchoen(m)} zurücksetzen</button>` : ''}`;

  overlay.classList.remove('hidden');
  setTimeout(() => $('vs-betrag').focus(), 80);

  if (hatVerschiebung) {
    $('vs-reset').onclick = () => {
      delete DATEN.einstellungen.verschiebungen[m];
      speichern();
      overlay.classList.add('hidden');
      renderBudget();
      renderRightbar();
      toast(`↺ Verschiebungen für ${monatsLabelSchoen(m)} zurückgesetzt`);
    };
  }

  $('verschieben-bestaetigen').onclick = () => {
    const von = $('vs-von').value;
    const zu = $('vs-zu').value;
    const betrag = Math.round((parseFloat(String($('vs-betrag').value).replace(',', '.')) || 0) * 100) / 100;
    if (von === zu) { toast('Von- und Zu-Topf müssen verschieden sein'); return; }
    if (!(betrag > 0)) { toast('Bitte einen Betrag größer 0 eingeben'); return; }

    // Warnung, wenn das Quell-Limit dadurch unter die bereits getätigten Ausgaben rutscht — aber erlauben
    const txsM = txImMonat(m);
    const ausgVon = Math.max(0, gruppenAusgaben(txsM, von));
    const neuesLimitVon = monatsLimit(von, m) - betrag;
    if (neuesLimitVon < ausgVon) {
      const ok = confirm(
        `Achtung: ${GRUPPEN[von].label} hat in ${monatsLabelSchoen(m)} schon ${fmtEur(ausgVon)} ausgegeben.\n` +
        `Das neue Limit von ${fmtEur(neuesLimitVon)} liegt darunter → der Topf wäre überzogen.\n\nTrotzdem verschieben?`);
      if (!ok) return;
    }

    const vs = DATEN.einstellungen.verschiebungen;
    if (!vs[m]) vs[m] = {};
    vs[m][von] = Math.round(((vs[m][von] || 0) - betrag) * 100) / 100;
    vs[m][zu]  = Math.round(((vs[m][zu]  || 0) + betrag) * 100) / 100;
    speichern();

    overlay.classList.add('hidden');
    renderBudget();
    renderRightbar();
    toast(`✅ ${fmtEur(betrag)} von ${GRUPPEN[von].label} → ${GRUPPEN[zu].label}`);
  };
}

// Limit eines Topfs bearbeiten (Gruppen-Basislimit oder Kategorie-Budget)
function topfLimitBearbeiten(t) {
  const aktuell = t.typ === 'gruppe' ? (GRUPPEN[t.key].limit || 0) : (customBudgets()[t.key]?.limit || 0);
  const input = prompt(`Monatslimit für ${t.label} (€):`, String(aktuell).replace('.', ','));
  if (input === null) return;
  const val = parseFloat(String(input).replace(',', '.'));
  if (isNaN(val) || val < 0) { toast('❌ Ungültiger Betrag'); return; }
  if (t.typ === 'gruppe') GRUPPEN[t.key].limit = Math.round(val * 100) / 100;
  else customBudgets()[t.key].limit = Math.round(val * 100) / 100;
  speichern();
  renderBudget();
  renderRightbar();
  toast(`✅ Limit für ${t.label}: ${fmtEur(val)}`);
}

// Dialog: eine Finanzguru-Kategorie als eigenes Budget anlegen
function zeigeKategorieBudgetDialog() {
  const overlay = $('katbudget-overlay');
  const body = $('katbudget-body');
  const vorhandene = new Set(Object.keys(customBudgets()));
  // Alle Ausgaben-Kategorien, die noch kein eigenes Budget haben — gruppiert & sortiert
  const eintraege = alleKategorien(t => t.betrag < 0 && !vorhandene.has(`${t.hauptkategorie}|${t.unterkategorie}`));
  const optionen = katOptgroupHtml(eintraege);

  body.innerHTML = `
    <p class="settings-note" style="margin-bottom:1.2rem">
      Wähle eine Finanzguru-Kategorie und ein Monatslimit. Sie wird dann als eigener Budget-Topf getrackt.
    </p>
    <div class="vs-row">
      <label class="vs-label">Kategorie</label>
      <select class="vs-select" id="kb-kat">${optionen || '<option value="">Keine Kategorie verfügbar</option>'}</select>
    </div>
    <div class="vs-row">
      <label class="vs-label">Limit</label>
      <div class="ss-input-wrap">
        <input type="number" class="ss-input" id="kb-limit" step="1" min="0" placeholder="z. B. 50">
        <span class="ss-eur">€</span>
      </div>
    </div>`;

  overlay.classList.remove('hidden');
  setTimeout(() => $('kb-limit').focus(), 80);

  $('katbudget-bestaetigen').onclick = () => {
    const key = $('kb-kat').value;
    const val = parseFloat(String($('kb-limit').value).replace(',', '.'));
    if (!key) { toast('Keine Kategorie wählbar'); return; }
    if (isNaN(val) || val <= 0) { toast('Bitte ein Limit größer 0 eingeben'); return; }
    customBudgets()[key] = { limit: Math.round(val * 100) / 100 };
    speichern();
    overlay.classList.add('hidden');
    renderBudget();
    renderRightbar();
    toast(`✅ Budget angelegt: ${prettyKat(key.split('|')[1])}`);
  };
}

// ──────────────────────────────────────────────
// SEITE 3: ANALYSE
// ──────────────────────────────────────────────
function analyseMonate() {
  const alle = datenMonate();
  if (state.periode === 'monat') return [state.monat];
  if (state.periode === 'jahr') return alle.filter(m => m.startsWith(String(state.jahr)));
  const bis = alle.filter(m => m <= state.monat);
  return bis.slice(-state.periode);
}

function analyseZeitraumLabel(monate) {
  if (state.periode === 'monat') return monatsLabelSchoen(state.monat);
  if (state.periode === 'jahr') return `Jahr ${state.jahr}`;
  if (!monate.length) return '';
  return `${monatsLabelSchoen(monate[0])} – ${monatsLabelSchoen(monate[monate.length - 1])}`;
}

function echteInsights(monate) {
  const insights = [];
  const alle = datenMonate();
  const aktuell = state.monat;
  const idx = alle.indexOf(aktuell);

  if (idx >= 1) {
    const vorher = alle.slice(Math.max(0, idx - 3), idx);
    let top = null;
    for (const g of LIMIT_GRUPPEN) {
      const jetzt = Math.max(0, gruppenAusgaben(txImMonat(aktuell), g));
      const schnitt = vorher.reduce((s, m) => s + Math.max(0, gruppenAusgaben(txImMonat(m), g)), 0) / vorher.length;
      if (schnitt > 10 && jetzt > schnitt * 1.2) {
        const plus = Math.round((jetzt / schnitt - 1) * 100);
        if (!top || plus > top.plus) top = { g, plus };
      }
    }
    if (top) insights.push({ cls: 'rot', ico: '🔴', html: `<strong>${GRUPPEN[top.g].label}:</strong> +${top.plus}% gegenüber deinem 3-Monats-Durchschnitt` });
  }

  if (idx >= 2) {
    for (const g of LIMIT_GRUPPEN) {
      const drei = alle.slice(idx - 2, idx + 1);
      if (drei.every(m => Math.max(0, gruppenAusgaben(txImMonat(m), g)) <= (GRUPPEN[g].limit || 0))) {
        insights.push({ cls: 'gruen', ico: '✅', html: `<strong>${GRUPPEN[g].label}:</strong> 3 Monate in Folge unter Budget` });
        break;
      }
    }
  }

  if (monate.length > 1) {
    let teuer = monate[0], max = -Infinity;
    for (const m of monate) {
      const a = ausgaben(txImMonat(m));
      if (a > max) { max = a; teuer = m; }
    }
    const topGruppe = AUSGABEN_GRUPPEN
      .map(g => [g, Math.max(0, gruppenAusgaben(txImMonat(teuer), g))])
      .sort((a, b) => b[1] - a[1])[0];
    insights.push({ cls: 'lila', ico: '💡', html: `Teuerster Monat: <strong>${monatsLabelSchoen(teuer)}</strong> (${fmtEur(max)}) — größter Block: ${GRUPPEN[topGruppe[0]].label}` });
  }

  const e = einnahmen(txImMonat(aktuell));
  if (e > 0) {
    const quote = Math.round(((e - ausgaben(txImMonat(aktuell))) / e) * 100);
    insights.push(quote >= 20
      ? { cls: 'gruen', ico: '🎯', html: `Sparquote ${monatsLabelSchoen(aktuell)}: <strong>${quote}%</strong> — Ziel von 20% erreicht` }
      : { cls: 'blau', ico: '📊', html: `Sparquote ${monatsLabelSchoen(aktuell)}: <strong>${quote}%</strong> — Ziel: 20%` });
  }
  return insights.slice(0, 4);
}

function renderAnalyse() {
  const monate = analyseMonate();
  const cf = chartFarben();
  $('analyse-sub').textContent = `Zeitraum: ${analyseZeitraumLabel(monate)}`;

  const insights = DATEN.demo
    ? [
        { cls: 'rot',   ico: '🔴', html: '<strong>Restaurants:</strong> +40% gegenüber deinem 3-Monats-Durchschnitt' },
        { cls: 'blau',  ico: '📈', html: '<strong>Lebensmittel</strong> werden teurer: +15% vs. vor 6 Monaten' },
        { cls: 'gruen', ico: '✅', html: '<strong>Freizeit:</strong> 3 Monate in Folge unter Budget' },
        { cls: 'lila',  ico: '💡', html: 'Teuerster Monat: <strong>Mai</strong> — hauptsächlich Urlaubs-Anzahlung' },
      ]
    : echteInsights(monate);
  $('insights').innerHTML = insights.map(i => `<div class="insight ${i.cls}"><span class="ico">${i.ico}</span><span>${i.html}</span></div>`).join('')
    || '<div class="insight blau"><span class="ico">ℹ️</span><span>Noch nicht genug Daten für Insights.</span></div>';

  const ausgGruppen = AUSGABEN_GRUPPEN;
  zerstoereChart('stacked');
  state.charts.stacked = new Chart($('chart-stacked'), {
    type: 'bar',
    data: {
      labels: monate.map(m => monate.length > 12 ? m : monatsLabel(m).slice(0, 3)),
      datasets: ausgGruppen.map(g => ({
        label: GRUPPEN[g].label,
        data: monate.map(m => Math.max(0, gruppenAusgaben(txImMonat(m), g))),
        backgroundColor: GRUPPEN[g].color + 'cc',
        borderRadius: 5, stack: 'aus',
      })),
    },
    options: {
      maintainAspectRatio: false,
      scales: {
        x: { stacked: true, ticks: { color: cf.tick, font: { size: 10 } }, grid: { display: false } },
        y: { stacked: true, ticks: { color: cf.tick, callback: v => '€' + v }, grid: { color: cf.grid } },
      },
      plugins: {
        legend: { labels: { color: cf.legend, font: { size: 10 }, usePointStyle: true, pointStyle: 'circle', boxHeight: 6 } },
        tooltip: { callbacks: { label: c => ` ${c.dataset.label}: ${fmtEur(c.parsed.y)}` } },
      },
    },
  });

  const quoten = monate.map(m => {
    const txs = txImMonat(m);
    const e = einnahmen(txs);
    if (!e) return 0;
    return Math.round(((e - ausgaben(txs)) / e) * 100);
  });
  zerstoereChart('sparquote');
  state.charts.sparquote = new Chart($('chart-sparquote'), {
    type: 'line',
    data: {
      labels: monate.map(m => monate.length > 12 ? m : monatsLabel(m).slice(0, 3)),
      datasets: [
        {
          label: 'Sparquote', data: quoten,
          borderColor: '#22d3ee', backgroundColor: 'rgba(34, 211, 238, .12)',
          fill: true, tension: .4, pointRadius: 4, pointBackgroundColor: '#22d3ee', borderWidth: 2.5,
        },
        {
          label: 'Ziel 20%', data: monate.map(() => 20),
          borderColor: 'rgba(167, 139, 250, .6)', borderDash: [6, 6], pointRadius: 0, borderWidth: 1.5,
        },
      ],
    },
    options: {
      maintainAspectRatio: false,
      scales: {
        x: { ticks: { color: cf.tick, font: { size: 10 } }, grid: { display: false } },
        y: { ticks: { color: cf.tick, callback: v => v + '%' }, grid: { color: cf.grid }, suggestedMax: 50 },
      },
      plugins: {
        legend: { labels: { color: cf.legend, font: { size: 10 }, usePointStyle: true, pointStyle: 'circle' } },
        tooltip: { callbacks: { label: c => ` ${c.dataset.label}: ${c.parsed.y}%` } },
      },
    },
  });

  const alleTxs = monate.flatMap(m => txImMonat(m));
  const sektion = (titel, gruppen, farbe) => {
    const map = {};
    alleTxs.filter(t => gruppen.includes(t.gruppe)).forEach(t => {
      map[t.unterkategorie] = (map[t.unterkategorie] || 0) - t.betrag;
    });
    const rows = Object.entries(map).filter(([, v]) => v > 0.005).sort((a, b) => b[1] - a[1]);
    if (!rows.length) return '';
    const max = rows[0][1];
    const gesamtSum = rows.reduce((s, [, v]) => s + v, 0);
    return `<div class="rank-section">
      <div class="rank-title">${titel} <span class="sum">${fmtEur(gesamtSum)}</span></div>
      ${rows.map(([uk, v]) => `
        <div class="rank-row">
          <span class="n" title="${esc(prettyKat(uk))}">${esc(prettyKat(uk))}</span>
          <div class="bar"><i style="width:${(v / max) * 100}%;background:linear-gradient(90deg,${farbe}88,${farbe});box-shadow:0 0 10px ${farbe}66"></i></div>
          <span class="v">${fmtEur(v)}</span>
        </div>`).join('')}
    </div>`;
  };

  $('ranking').innerHTML =
    sektion('🏠 Fixkosten', ['fixkosten'], '#5b8cff') +
    sektion('🛒 Lebenshaltung', ['lebenshaltung'], '#38bdf8') +
    sektion('🔧 Unregelmäßiges', ['unregelmaessiges'], '#f97316') +
    sektion('👗 Persönliches', ['persoenliches'], '#ec4899') +
    sektion('✨ Budget-Töpfe (Ausgehen, Unterhaltung, Ausflüge)', LIMIT_GRUPPEN, '#a78bfa') +
    sektion('🎁 Geschenke & Spenden', ['geschenkeSpenden'], '#22d3ee') +
    sektion('⚠️ Sonstiges / Unklar', ['unklar'], '#94a3b8');

  renderAnalyseFilter();
  renderSuchAnalyse();
  renderAbos();
}

// ──────────────────────────────────────────────
// SUCH-ANALYSE — gleiche Filter wie Transaktionen-Seite
// Monat · Gruppe · Kategorie · Konto · Freitextsuche (Name/Zweck)
// ──────────────────────────────────────────────
function renderAnalyseFilter() {
  const monate = datenMonate().slice().reverse();
  const f = state.analyseFilter;
  $('as-monat').innerHTML = '<option value="">Alle Monate</option>' +
    monate.map(m => `<option value="${m}" ${m === f.monat ? 'selected' : ''}>${monatsLabelSchoen(m)}</option>`).join('');
  $('as-gruppe').innerHTML = '<option value="">Alle Gruppen</option>' +
    Object.entries(GRUPPEN).map(([k, g]) => `<option value="${k}" ${k === f.gruppe ? 'selected' : ''}>${g.icon} ${g.label}</option>`).join('');
  // Kategorie-Dropdown: nur Kategorien der gewählten Gruppe (sonst alle), nach Obergruppe gruppiert.
  // Wert bleibt die Unterkategorie (Filter matcht t.unterkategorie).
  const seenUk = new Set();
  const katEintraege = [];
  DATEN.transaktionen.filter(t => (!f.gruppe || t.gruppe === f.gruppe) && t.unterkategorie).forEach(t => {
    if (seenUk.has(t.unterkategorie)) return;
    seenUk.add(t.unterkategorie);
    katEintraege.push({ hk: t.hauptkategorie, uk: t.unterkategorie, value: t.unterkategorie });
  });
  $('as-kategorie').innerHTML = '<option value="">Alle Kategorien</option>' + katOptgroupHtml(katEintraege, f.kategorie);
  const konten = [...new Set(DATEN.transaktionen.map(t => t.konto))];
  $('as-konto').innerHTML = '<option value="">Alle Konten</option>' +
    konten.map(k => `<option value="${esc(k)}" ${k === f.konto ? 'selected' : ''}>${esc(k)}</option>`).join('');
  $('analyse-suche').value = f.suche;
}

function renderSuchAnalyse() {
  const ziel = $('suche-ergebnis');
  const f = state.analyseFilter;
  const q = f.suche.trim().toLowerCase();
  const aktiv = q.length >= 2 || f.monat || f.gruppe || f.kategorie || f.konto;

  zerstoereChart('suche');
  if (!aktiv) {
    ziel.innerHTML = '';
    return;
  }

  const txs = DATEN.transaktionen.filter(t => {
    if (f.monat && t.monat !== f.monat) return false;
    if (f.gruppe && t.gruppe !== f.gruppe) return false;
    if (f.kategorie && t.unterkategorie !== f.kategorie) return false;
    if (f.konto && t.konto !== f.konto) return false;
    if (q && !t.name.toLowerCase().includes(q) && !t.zweck.toLowerCase().includes(q)) return false;
    return true;
  });

  if (!txs.length) {
    ziel.innerHTML = '<p class="settings-note" style="margin-top:.8rem">Keine Treffer für die gewählten Filter.</p>';
    return;
  }

  const sum = summe(txs);
  const monate = [...new Set(txs.map(t => t.monat))].sort();

  ziel.innerHTML = `
    <div class="suche-kpis">
      <div class="suche-kpi"><span class="k">Summe</span><span class="v ${sum < 0 ? 'neg' : 'pos'}">${fmtEur(sum, true)}</span></div>
      <div class="suche-kpi"><span class="k">Buchungen</span><span class="v">${txs.length}</span></div>
      <div class="suche-kpi"><span class="k">Ø pro Buchung</span><span class="v">${fmtEur(sum / txs.length)}</span></div>
    </div>
    ${monate.length > 1 ? '<div class="suche-chart"><canvas id="chart-suche"></canvas></div>' : ''}
    <div class="suche-liste-titel">Buchungen (${txs.length})</div>
    ${txListeHtml(txs)}`;
  bindTxKlicks(ziel);

  if (monate.length > 1) {
    const cf = chartFarben();
    const proMonat = monate.map(m => Math.round(Math.abs(summe(txs.filter(t => t.monat === m))) * 100) / 100);
    state.charts.suche = new Chart($('chart-suche'), {
      type: 'bar',
      data: {
        labels: monate.map(m => monate.length > 12 ? m : monatsLabelSchoen(m)),
        datasets: [{
          label: 'Verlauf',
          data: proMonat,
          backgroundColor: 'rgba(34, 211, 238, .55)',
          borderRadius: 5,
        }],
      },
      options: {
        maintainAspectRatio: false,
        scales: {
          x: { ticks: { color: cf.tick, font: { size: 10 } }, grid: { display: false } },
          y: { ticks: { color: cf.tick, callback: v => '€' + v }, grid: { color: cf.grid } },
        },
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: c => ' ' + fmtEur(c.parsed.y) } },
        },
      },
    });
  }
}

// ──────────────────────────────────────────────
// ABO-ERKENNUNG — anhand Kategorie-Zuordnung
// Nur echte kündbare Digital-Abos: Streaming, Cloud,
// In-App-Käufe und Mobilfunkverträge
// ──────────────────────────────────────────────
const ABO_KATEGORIEN = new Set([
  'Freizeit|Musik/ Streaming',
  'Freizeit|Cloud/ Bilder',
  'Freizeit|In-App-Kaeufe',
  'Lifestyle|Mobilfunk',
]);

// Empfänger, die in Abo-Kategorien landen, aber keine Abos sind (Einzelkäufe)
const ABO_AUSSCHLUSS = [/sony interactive/i];

function findeAbos() {
  const proName = new Map();
  for (const t of DATEN.transaktionen) {
    if (t.betrag >= 0) continue;
    if (!ABO_KATEGORIEN.has(`${t.hauptkategorie}|${t.unterkategorie}`)) continue;
    if (ABO_AUSSCHLUSS.some(rx => rx.test(t.name))) continue;
    const key = t.name.toLowerCase().replace(/\s+/g, ' ').trim();
    if (!key || key === '–') continue;
    if (!proName.has(key)) proName.set(key, []);
    proName.get(key).push(t);
  }

  const alleMonate = datenMonate();
  const letzterMonat = alleMonate[alleMonate.length - 1] || '';
  const abos = [];

  for (const list of proName.values()) {
    const monate = [...new Set(list.map(t => t.monat))].sort();
    const betraege = list.map(t => -t.betrag).sort((a, b) => a - b);
    const median = betraege[Math.floor(betraege.length / 2)];
    if (median < 1) continue;

    // Turnus: durchschnittlicher Abstand zwischen Buchungsmonaten ≥ 10 → Jahresabo.
    // Bei nur einer Buchung entscheidet die Höhe (Jahresabos wie Claude Pro kosten deutlich mehr).
    let jaehrlich;
    if (monate.length >= 2) {
      const spanne = monateZwischen(monate[0], monate[monate.length - 1]).length;
      jaehrlich = spanne / (monate.length - 1) >= 10;
    } else {
      jaehrlich = median >= 50;
    }

    const letzte = monate[monate.length - 1];
    const aktiv = monateZwischen(letzte, letzterMonat).length <= (jaehrlich ? 13 : 2);
    if (!aktiv) continue;

    abos.push({
      name: list[0].name,
      gruppe: list[0].gruppe,
      betrag: Math.round(median * 100) / 100,
      jaehrlich,
      anzahl: list.length,
      seit: monate[0],
      gesamt: Math.round(betraege.reduce((s, b) => s + b, 0) * 100) / 100,
    });
  }
  // Nach Monats-Äquivalent absteigend sortieren
  return abos.sort((a, b) => (b.jaehrlich ? b.betrag / 12 : b.betrag) - (a.jaehrlich ? a.betrag / 12 : a.betrag));
}

function renderAbos() {
  const abos = findeAbos();
  const ziel = $('abos');
  if (!abos.length) {
    ziel.innerHTML = '<p class="settings-note">Keine aktiven Abos erkannt.</p>';
    return;
  }
  const summeMonat = abos.filter(a => !a.jaehrlich).reduce((s, a) => s + a.betrag, 0);
  const summeJahr = abos.filter(a => a.jaehrlich).reduce((s, a) => s + a.betrag, 0);
  const gesamtProJahr = summeMonat * 12 + summeJahr;

  const zeile = a => {
    const g = GRUPPEN[a.gruppe];
    return `<div class="abo-row">
      <span class="abo-ico" style="background:${g.color}1d">${g.icon}</span>
      <span class="abo-name">${esc(a.name)}<span class="abo-sub">seit ${monatsLabelSchoen(a.seit)} · ${a.anzahl}× · gesamt ${fmtEur(a.gesamt)}</span></span>
      <span class="abo-kosten">${fmtEur(a.betrag)}<span class="abo-sub" style="text-align:right">${a.jaehrlich ? 'pro Jahr' : 'pro Monat'}</span></span>
    </div>`;
  };

  ziel.innerHTML = `
    <div class="abo-summe">Aktive Abos: <strong>${abos.length}</strong> · zusammen <strong style="color:var(--red)">${fmtEur(summeMonat)}/Monat</strong>${summeJahr ? ` + <strong style="color:var(--red)">${fmtEur(summeJahr)}/Jahr</strong>` : ''} (${fmtEur(gesamtProJahr)}/Jahr)</div>
    ${abos.map(zeile).join('')}`;
}

// ──────────────────────────────────────────────
// SEITE 4: TRANSAKTIONEN
// ──────────────────────────────────────────────
function renderTransaktionenFilter() {
  const monate = datenMonate().slice().reverse();
  $('f-monat').innerHTML = '<option value="">Alle Monate</option>' +
    monate.map(m => `<option value="${m}" ${m === state.filter.monat ? 'selected' : ''}>${monatsLabelSchoen(m)}</option>`).join('');
  $('f-gruppe').innerHTML = '<option value="">Alle Gruppen</option>' +
    Object.entries(GRUPPEN).map(([k, g]) => `<option value="${k}" ${k === state.filter.gruppe ? 'selected' : ''}>${g.icon} ${g.label}</option>`).join('');
  const konten = [...new Set(DATEN.transaktionen.map(t => t.konto))];
  $('f-konto').innerHTML = '<option value="">Alle Konten</option>' +
    konten.map(k => `<option value="${esc(k)}" ${k === state.filter.konto ? 'selected' : ''}>${esc(k)}</option>`).join('');
  $('f-preset').value = state.filter.preset || '';
  $('f-von').value = state.filter.von || '';
  $('f-bis').value = state.filter.bis || '';
  // Datumsfelder nur im Custom-Modus bearbeitbar; bei Presets zeigen sie den aufgelösten Bereich.
  const custom = state.filter.preset === 'custom';
  $('f-von').disabled = !custom;
  $('f-bis').disabled = !custom;
}

function gefilterteTxs() {
  const f = state.filter;
  const q = f.suche.toLowerCase();
  return DATEN.transaktionen.filter(t => {
    if (f.monat && t.monat !== f.monat) return false;
    if (f.von && t.datum < f.von) return false;
    if (f.bis && t.datum > f.bis) return false;
    if (f.gruppe && t.gruppe !== f.gruppe) return false;
    if (f.konto && t.konto !== f.konto) return false;
    if (q && !t.name.toLowerCase().includes(q) && !t.zweck.toLowerCase().includes(q)) return false;
    return true;
  }).sort((a, b) => b.datum.localeCompare(a.datum));
}

function renderTransaktionen() {
  renderTransaktionenFilter();
  const rows = gefilterteTxs();
  $('tx-count').textContent = `${rows.length.toLocaleString('de-DE')} Buchung${rows.length !== 1 ? 'en' : ''}`;

  const seiten = Math.max(1, Math.ceil(rows.length / TX_PRO_SEITE));
  if (state.txSeite > seiten) state.txSeite = seiten;
  const seite = rows.slice((state.txSeite - 1) * TX_PRO_SEITE, state.txSeite * TX_PRO_SEITE);

  $('tx-tbody').innerHTML = seite.map(t => {
    const g = GRUPPEN[t.gruppe];
    return `<tr data-tx="${t.id}">
      <td style="white-space:nowrap">${fmtDatum(t.datum)}</td>
      <td><div class="tx-name">${esc(t.name)} ${potBadgeHtml(t)}</div>${t.zweck ? `<div class="tx-zweck">${esc(t.zweck)}</div>` : ''}</td>
      <td class="kat-cell">${esc(prettyKat(t.hauptkategorie))} › ${esc(prettyKat(t.unterkategorie))}</td>
      <td><span class="gbadge" style="background:${g.color}1d;color:${g.color};box-shadow:0 0 10px ${g.color}22">${g.icon} ${g.label}</span></td>
      <td><span class="konto-chip">${esc(t.konto)}</span></td>
      <td class="r"><span class="tx-betrag ${t.betrag > 0 ? 'pos' : 'neg'}">${fmtEur(t.betrag, true)}</span></td>
    </tr>`;
  }).join('') || '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:2rem">Keine Buchungen gefunden</td></tr>';

  $('tx-pagination').innerHTML = seiten > 1 ? `
    <button id="tx-prev" ${state.txSeite <= 1 ? 'disabled' : ''}>‹</button>
    <span>Seite ${state.txSeite} von ${seiten}</span>
    <button id="tx-next" ${state.txSeite >= seiten ? 'disabled' : ''}>›</button>` : '';
  const prev = $('tx-prev'), next = $('tx-next');
  if (prev) prev.addEventListener('click', () => { state.txSeite--; renderTransaktionen(); });
  if (next) next.addEventListener('click', () => { state.txSeite++; renderTransaktionen(); });

  $('tx-tbody').querySelectorAll('tr[data-tx]').forEach(tr =>
    tr.addEventListener('click', () => oeffneTxModal(tr.dataset.tx)));
  $('tx-tbody').querySelectorAll('[data-pot-remove]').forEach(b =>
    b.addEventListener('click', e => { e.stopPropagation(); txAusPotEntfernen(b.dataset.potRemove); }));
}

// Buchung aus einem Spartopf bezahlen: Betrag vom Topf abbuchen, Buchung markieren
// und aus dem Monatsbudget ausnehmen. In der Topf-Historie als Ausgabe vermerkt.
function txAusPotBezahlen(txId, potId, still = false) {
  const t = DATEN.transaktionen.find(x => x.id === txId);
  const z = DATEN.ziele.find(x => x.id === potId && x.typ === 'spartopf');
  if (!t || !z) return;
  if (t.ausPot) txAusPotEntfernen(txId, true); // evtl. bestehende Zuordnung sauber lösen
  const betrag = Math.round(Math.abs(t.betrag) * 100) / 100;
  z.historie = z.historie || [];
  z.historie.push({ monat: t.monat, betrag: -betrag, art: 'ausgabe', txId, name: t.name });
  z.stand = Math.round(((z.stand || 0) - betrag) * 100) / 100;
  t.ausPot = potId;
  t.ausPotName = z.name;
  if (!still) {
    speichern();
    renderRightbar();
    renderAktiveSeite();
    oeffneTxModal(txId);
    toast(`🐷 ${fmtEur(betrag)} aus „${z.name}“ bezahlt — Stand: ${fmtEur(z.stand)}`);
  }
}

// Zuordnung rückgängig: Betrag dem Topf wieder gutschreiben, Historien-Eintrag entfernen.
function txAusPotEntfernen(txId, still = false) {
  const t = DATEN.transaktionen.find(x => x.id === txId);
  if (!t || !t.ausPot) return;
  const z = DATEN.ziele.find(x => x.id === t.ausPot);
  if (z) {
    z.historie = (z.historie || []).filter(h => h.txId !== txId);
    z.stand = Math.round(((z.stand || 0) + Math.abs(t.betrag)) * 100) / 100;
  }
  const name = z ? z.name : (t.ausPotName || 'Spartopf');
  delete t.ausPot;
  delete t.ausPotName;
  if (!still) {
    speichern();
    renderRightbar();
    renderAktiveSeite();
    if (!$('modal-overlay').classList.contains('hidden')) oeffneTxModal(txId);
    toast(`↺ Zuordnung entfernt — „${name}“ gutgeschrieben`);
  }
}

function oeffneTxModal(id) {
  const t = DATEN.transaktionen.find(x => x.id === id);
  if (!t) return;
  const g = GRUPPEN[t.gruppe];
  const katKey = `${t.hauptkategorie}|${t.unterkategorie}`;
  const hatOverride = !!DATEN.einstellungen.mappingOverrides?.[katKey];
  const katOv = DATEN.einstellungen.katOverrides?.[id];
  $('modal-title').textContent = t.name;

  // Auswählbare Budget-Gruppen (Ausgaben-Gruppen + Sparen) für manuelle Zuordnung
  const wahlGruppen = ['ausgehen', 'unterhaltung', 'ausfluege', 'fixkosten', 'lebenshaltung', 'persoenliches', 'unregelmaessiges', 'geschenkeSpenden', 'sparen', 'unklar'];

  // „Aus Spartopf bezahlen“ — nur für Ausgaben (negativer Betrag) sinnvoll
  const toepfe = spartoepfe();
  const aus = Math.abs(t.betrag);
  let potBox = '';
  if (t.betrag < 0) {
    if (t.ausPot) {
      const pz = DATEN.ziele.find(x => x.id === t.ausPot);
      const pn = pz ? pz.name : (t.ausPotName || 'Spartopf');
      potBox = `<div class="zuordnen-box pot-box">
        <label class="zuordnen-label">Aus Spartopf bezahlt</label>
        <div class="pot-aktiv">🐷 <strong>${esc(pn)}</strong> — ${fmtEur(aus)} abgebucht${pz ? ` · Topf-Stand ${fmtEur(pz.stand || 0)}` : ''}</div>
        <span class="settings-note" style="display:block;margin-top:.2rem">Diese Buchung zählt nicht im Monatsbudget (doppelte Zählung vermieden).</span>
        <button class="link-reset" id="tx-pot-reset">↺ Zuordnung entfernen &amp; Topf gutschreiben</button>
      </div>`;
    } else if (toepfe.length) {
      potBox = `<div class="zuordnen-box pot-box">
        <label class="zuordnen-label">Aus Spartopf bezahlen
          <span class="settings-note" style="display:block;margin-top:.2rem">Bucht ${fmtEur(aus)} vom gewählten Topf ab. Die Buchung zählt dann nicht mehr im Monatsbudget.</span>
        </label>
        <select class="vs-select" id="tx-pot-select">
          <option value="">– Spartopf wählen –</option>
          ${toepfe.map(z => `<option value="${esc(z.id)}">${z.icon || '🐷'} ${esc(z.name)} — ${fmtEur(z.stand || 0)}</option>`).join('')}
        </select>
        <button class="btn-secondary" id="tx-pot-pay" style="margin-top:.6rem">Aus Topf bezahlen</button>
      </div>`;
    } else {
      potBox = `<div class="zuordnen-box pot-box">
        <label class="zuordnen-label">Aus Spartopf bezahlen</label>
        <span class="settings-note">Noch keine Spartöpfe — leg auf der Ziele-Seite einen an.</span>
      </div>`;
    }
  }

  $('modal-body').innerHTML = [
    ['Datum', fmtDatum(t.datum)],
    ['Betrag', `<span class="tx-betrag ${t.betrag > 0 ? 'pos' : 'neg'}">${fmtEur(t.betrag, true)}</span>`],
    ['Konto', esc(t.konto)],
    ['IBAN', esc(t.iban || '–')],
    ['Verwendungszweck', esc(t.zweck || '–')],
    ['Finanzguru-Kategorie', `${esc(prettyKat(t.hauptkategorie))} › ${esc(prettyKat(t.unterkategorie))}${katOv ? ' <span class="ov-chip">geändert</span>' : ''}`],
    ['Budget-Gruppe', `<span class="gbadge" style="background:${g.color}1d;color:${g.color}">${g.icon} ${g.label}</span>`],
    ...(t.notiz ? [['Notiz', esc(t.notiz)]] : []),
  ].map(([k, v]) => `<div class="detail-row"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('') +
    `<div class="zuordnen-box">
      <label class="zuordnen-label">Kategorie ändern
        <span class="settings-note" style="display:block;margin-top:.2rem">Gilt nur für diese eine Buchung.</span>
      </label>
      <select class="vs-select" id="tx-kategorie">
        ${katOptgroupHtml(alleKategorien(), katKey)}
      </select>
      ${katOv ? '<button class="link-reset" id="tx-kategorie-reset">↺ ursprüngliche Kategorie</button>' : ''}
    </div>
    <div class="zuordnen-box">
      <label class="zuordnen-label">Budget-Gruppe zuordnen
        <span class="settings-note" style="display:block;margin-top:.2rem">Gilt für alle Buchungen der Kategorie „${esc(prettyKat(t.unterkategorie))}“.</span>
      </label>
      <select class="vs-select" id="tx-zuordnen">
        ${wahlGruppen.map(gr => `<option value="${gr}" ${gr === t.gruppe ? 'selected' : ''}>${GRUPPEN[gr].icon} ${GRUPPEN[gr].label}</option>`).join('')}
      </select>
      ${hatOverride ? '<button class="link-reset" id="tx-zuordnen-reset">↺ manuelle Zuordnung entfernen</button>' : ''}
    </div>` + potBox;

  // Aus Spartopf bezahlen / Zuordnung entfernen
  const potPayBtn = $('tx-pot-pay');
  if (potPayBtn) potPayBtn.addEventListener('click', () => {
    const pid = $('tx-pot-select').value;
    if (!pid) { toast('Bitte einen Spartopf wählen'); return; }
    const z = DATEN.ziele.find(x => x.id === pid);
    if (z && aus > (z.stand || 0)) {
      if (!confirm(`„${z.name}“ hat nur ${fmtEur(z.stand || 0)}. Die Buchung über ${fmtEur(aus)} bucht den Topf ins Minus (${fmtEur((z.stand || 0) - aus)}).\n\nTrotzdem aus dem Topf bezahlen?`)) return;
    }
    txAusPotBezahlen(t.id, pid);
  });
  const potResetBtn = $('tx-pot-reset');
  if (potResetBtn) potResetBtn.addEventListener('click', () => txAusPotEntfernen(t.id));

  // Kategorie pro Buchung ändern → Override { von, zu } speichern
  $('tx-kategorie').addEventListener('change', e => {
    const neu = e.target.value;
    if (!neu) return;
    const von = katOv ? katOv.von : katKey;
    if (neu === von) delete DATEN.einstellungen.katOverrides[id];
    else DATEN.einstellungen.katOverrides[id] = { von, zu: neu };
    reapplyKategorienUndGruppen();
    speichern();
    renderRightbar();
    renderAktiveSeite();
    toast(`✅ Kategorie geändert: ${prettyKat(neu.split('|')[1])}`);
    oeffneTxModal(id);
  });
  const katResetBtn = $('tx-kategorie-reset');
  if (katResetBtn) katResetBtn.addEventListener('click', () => {
    // Ursprungskategorie (von) auf der Buchung wiederherstellen, dann Override entfernen
    if (katOv && katOv.von) {
      const [hk, uk] = katOv.von.split('|');
      t.hauptkategorie = hk;
      t.unterkategorie = uk;
    }
    delete DATEN.einstellungen.katOverrides[id];
    reapplyKategorienUndGruppen();
    speichern();
    renderRightbar();
    renderAktiveSeite();
    toast('↺ Kategorie zurückgesetzt');
    oeffneTxModal(id);
  });

  $('tx-zuordnen').addEventListener('change', e => {
    DATEN.einstellungen.mappingOverrides[katKey] = e.target.value;
    DATEN.transaktionen.forEach(x => { x.gruppe = ordneGruppeZu(x.hauptkategorie, x.unterkategorie); });
    speichern();
    renderRightbar();
    renderAktiveSeite();
    toast(`✅ „${prettyKat(t.unterkategorie)}“ → ${GRUPPEN[e.target.value].label}`);
    oeffneTxModal(id);
  });
  const resetBtn = $('tx-zuordnen-reset');
  if (resetBtn) resetBtn.addEventListener('click', () => {
    delete DATEN.einstellungen.mappingOverrides[katKey];
    DATEN.transaktionen.forEach(x => { x.gruppe = ordneGruppeZu(x.hauptkategorie, x.unterkategorie); });
    speichern();
    renderRightbar();
    renderAktiveSeite();
    toast('↺ Zuordnung zurückgesetzt');
    oeffneTxModal(id);
  });

  $('modal-overlay').classList.remove('hidden');
}

// ──────────────────────────────────────────────
// SEITE 5: ZIELE
// ──────────────────────────────────────────────
// Realer Kalendermonat ('YYYY-MM') — Basis für die automatische Spartopf-Rate.
function aktuellerKalenderMonat() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// Beim App-Start: jedem Spartopf für jeden vergangenen Monat seit dem letzten Lauf
// seine Rate gutschreiben. letzteRate ('YYYY-MM') verhindert doppelte Einzahlungen.
function verarbeiteSpartoepfe() {
  const jetzt = aktuellerKalenderMonat();
  let geaendert = false;
  for (const z of (DATEN.ziele || [])) {
    if (z.typ !== 'spartopf') continue;
    if (!z.historie) { z.historie = []; geaendert = true; }
    if (!z.letzteRate) { z.letzteRate = jetzt; geaendert = true; continue; }
    if (z.letzteRate >= jetzt) continue;
    const monate = monateZwischen(z.letzteRate, jetzt); // verstrichene volle Monate
    if (z.rate > 0) {
      for (const m of monate) {
        z.stand = Math.round(((z.stand || 0) + z.rate) * 100) / 100;
        z.historie.push({ monat: m, betrag: z.rate, art: 'auto' });
      }
    }
    z.letzteRate = jetzt;
    geaendert = true;
  }
  if (geaendert) speichern();
}

function zielMonatsrate(z, heute) {
  const rest = Math.max(0, z.zielbetrag - (z.stand || 0));
  if (z.zieldatum <= heute) return { rate: rest, monate: 0 };
  const monate = Math.max(1, monateZwischen(heute, z.zieldatum).length);
  return { rate: rest / monate, monate };
}

// Gewählter Typ im „Neues Ziel“-Formular — wird bei jedem Render zurückgesetzt.
let zielTypWahl = 'fest';

const HIST_ART_LABEL = { auto: 'Auto-Rate', einzahlung: 'Einzahlung', korrektur: 'Korrektur', ausgabe: 'Ausgabe' };

function renderSpartopfKarte(z) {
  const stand = z.stand || 0;
  const hist = (z.historie || []).slice().sort((a, b) =>
    b.monat.localeCompare(a.monat) || (a.art === 'auto' ? -1 : 1));
  const histHtml = hist.length ? `
      <details class="pot-hist">
        <summary>Verlauf (${hist.length} Einträge)</summary>
        <div class="pot-hist-liste">
          ${hist.map(h => `<div class="pot-hist-row">
            <span class="ph-monat">${esc(monatsLabelSchoen(h.monat))}</span>
            <span class="ph-art">${HIST_ART_LABEL[h.art] || h.art}${h.name ? ` · ${esc(h.name)}` : ''}</span>
            <span class="ph-betrag ${h.betrag < 0 ? 'neg' : 'pos'}">${fmtEur(h.betrag, true)}</span>
          </div>`).join('')}
        </div>
      </details>` : '';
  return `<div class="ziel-card spartopf" data-ziel="${esc(z.id)}">
      <div class="ziel-head">
        <span class="ziel-icon">${z.icon || '🐷'}</span>
        <div class="ziel-titel">
          <div class="ziel-name">${esc(z.name)} <span class="ziel-badge">Spartopf</span></div>
          <div class="ziel-sub">Automatisch: <strong>+${fmtEur(z.rate || 0)}/Monat</strong>${z.startdatum ? ` · seit ${monatsLabelSchoen(z.startdatum)}` : ''}</div>
        </div>
        <button class="ziel-del" data-del="${esc(z.id)}" title="Ziel löschen">🗑️</button>
      </div>
      <div class="spartopf-stand">${fmtEur(stand)}</div>
      ${histHtml}
      <div class="ziel-actions">
        <button class="btn-secondary" data-einzahlen="${esc(z.id)}">＋ Einzahlen</button>
        <button class="btn-ghost" data-rate="${esc(z.id)}">Rate ändern</button>
        <button class="btn-ghost" data-stand="${esc(z.id)}">Stand setzen</button>
      </div>
    </div>`;
}

function renderFestesZielKarte(z, heute) {
  const stand = z.stand || 0;
  const pct = z.zielbetrag > 0 ? Math.min(100, Math.round(stand / z.zielbetrag * 100)) : 0;
  const { rate, monate } = zielMonatsrate(z, heute);
  const erreicht = stand >= z.zielbetrag;
  const status = erreicht ? 'ok' : (z.zieldatum <= heute ? 'over' : 'ok');
  const rateInfo = erreicht
    ? '🎉 Ziel erreicht'
    : (monate === 0
        ? `⚠️ Zieldatum erreicht — es fehlen noch ${fmtEur(z.zielbetrag - stand)}`
        : `Monatsrate: <strong>${fmtEur(rate)}</strong> · noch ${monate} Monat${monate !== 1 ? 'e' : ''} bis ${monatsLabelSchoen(z.zieldatum)}`);

  return `<div class="ziel-card" data-ziel="${esc(z.id)}">
      <div class="ziel-head">
        <span class="ziel-icon">${z.icon || '🎯'}</span>
        <div class="ziel-titel">
          <div class="ziel-name">${esc(z.name)}</div>
          <div class="ziel-sub">${fmtEur(stand)} von ${fmtEur(z.zielbetrag)}</div>
        </div>
        <button class="ziel-del" data-del="${esc(z.id)}" title="Ziel löschen">🗑️</button>
      </div>
      <div class="pbar"><div class="pbar-fill ${status}" style="width:${pct}%"></div></div>
      <div class="ziel-foot">
        <span class="ziel-pct">${pct}%</span>
        <span class="ziel-rate">${rateInfo}</span>
      </div>
      <div class="ziel-actions">
        <button class="btn-secondary" data-einzahlen="${esc(z.id)}">＋ Einzahlen</button>
        <button class="btn-ghost" data-stand="${esc(z.id)}">Stand setzen</button>
      </div>
    </div>`;
}

function renderZiele() {
  zielTypWahl = 'fest';
  const heute = datenMonate().slice(-1)[0] || state.monat;
  const ziele = DATEN.ziele || [];

  const karten = ziele.map(z =>
    (z.typ === 'spartopf') ? renderSpartopfKarte(z) : renderFestesZielKarte(z, heute)
  ).join('');

  $('goals').innerHTML = `
    <p class="settings-note" style="margin:-.4rem 0 1.1rem">
      <strong>Festes Ziel</strong> = Sinking Fund mit Zielbetrag &amp; Datum (Urlaub, Anschaffung) — die App rechnet die
      nötige Monatsrate aus, eingezahlt wird manuell. <strong>Spartopf</strong> = wächst unbegrenzt, die festgelegte
      Rate wird jeden Monat automatisch gutgeschrieben.
    </p>
    <div class="ziele-grid">${karten || '<p class="settings-note">Noch keine Ziele — leg unten dein erstes an.</p>'}</div>

    <div class="card ziel-neu">
      <div class="card-title">➕ Neues Ziel</div>
      <div class="ziel-typ-wahl">
        <button type="button" class="ztyp-btn aktiv" data-ztyp="fest">🎯 Festes Ziel</button>
        <button type="button" class="ztyp-btn" data-ztyp="spartopf">🐷 Spartopf</button>
      </div>
      <div class="ziel-form">
        <input type="text" id="zn-name" placeholder="Name (z. B. Sommerurlaub)">
        <input type="text" id="zn-icon" maxlength="2" placeholder="🎯" class="zn-icon">
        <span class="zn-felder zn-fest-felder">
          <input type="number" id="zn-betrag" min="0" step="50" placeholder="Zielbetrag €">
          <input type="month" id="zn-datum" value="${verschiebeMonat(heute, 6)}">
        </span>
        <span class="zn-felder zn-spartopf-felder" hidden>
          <input type="number" id="zn-rate" min="0" step="10" placeholder="Monatliche Rate €">
          <input type="month" id="zn-start" value="${aktuellerKalenderMonat()}" title="Sparen seit (rückwirkende Raten)">
        </span>
        <button class="btn-primary" id="zn-add">Ziel anlegen</button>
      </div>
    </div>`;

  $('goals').querySelectorAll('[data-ztyp]').forEach(b =>
    b.addEventListener('click', () => zielTypWaehlen(b.dataset.ztyp)));
  $('goals').querySelectorAll('[data-einzahlen]').forEach(b =>
    b.addEventListener('click', () => zielEinzahlen(b.dataset.einzahlen)));
  $('goals').querySelectorAll('[data-stand]').forEach(b =>
    b.addEventListener('click', () => zielStandSetzen(b.dataset.stand)));
  $('goals').querySelectorAll('[data-rate]').forEach(b =>
    b.addEventListener('click', () => zielRateAendern(b.dataset.rate)));
  $('goals').querySelectorAll('[data-del]').forEach(b =>
    b.addEventListener('click', () => zielLoeschen(b.dataset.del)));
  $('zn-add').addEventListener('click', zielAnlegen);
}

function zielTypWaehlen(typ) {
  zielTypWahl = (typ === 'spartopf') ? 'spartopf' : 'fest';
  $('goals').querySelectorAll('[data-ztyp]').forEach(b =>
    b.classList.toggle('aktiv', b.dataset.ztyp === zielTypWahl));
  const fest = zielTypWahl === 'fest';
  $('goals').querySelector('.zn-fest-felder').hidden = !fest;
  $('goals').querySelector('.zn-spartopf-felder').hidden = fest;
  const icon = $('zn-icon');
  icon.placeholder = fest ? '🎯' : '🐷';
}

function zielAnlegen() {
  const name = $('zn-name').value.trim();
  if (!name) { toast('Bitte einen Namen eingeben'); return; }

  if (zielTypWahl === 'spartopf') {
    const rateRaw = parseFloat(String($('zn-rate').value).replace(',', '.'));
    if (isNaN(rateRaw) || rateRaw <= 0) { toast('Bitte eine Monatsrate größer 0 eingeben'); return; }
    const rate = Math.round(rateRaw * 100) / 100;
    const icon = $('zn-icon').value.trim() || '🐷';
    const jetzt = aktuellerKalenderMonat();
    const start = $('zn-start').value;
    const startMonat = /^\d{4}-\d{2}$/.test(start) && start < jetzt ? start : jetzt;

    let historie = [];
    let stand = 0;
    // Startdatum in der Vergangenheit → für jeden vollen vergangenen Monat eine Rate
    if (startMonat < jetzt) {
      const monate = monateZwischen(startMonat, jetzt); // [start … jetzt-1] = volle Monate
      const liste = monate.map(m => ({ monat: m, betrag: rate, art: 'auto' }));
      const summeRetro = Math.round(liste.length * rate * 100) / 100;
      const zeilen = liste.map(e => `  ${monatsLabelSchoen(e.monat)}: +${fmtEur(rate)}`).join('\n');
      const ok = confirm(
        `„${name}“ spart seit ${monatsLabelSchoen(startMonat)}.\n\n` +
        `${liste.length} rückwirkende Einzahlung${liste.length !== 1 ? 'en' : ''} à ${fmtEur(rate)}:\n\n${zeilen}\n\n` +
        `Gesamt: ${fmtEur(summeRetro)}\n\n` +
        `OK = rückwirkende Raten anlegen · Abbrechen = leer starten`);
      if (ok) { historie = liste; stand = summeRetro; }
    }

    DATEN.ziele.push({
      id: 'z' + Date.now(), name, icon, typ: 'spartopf',
      rate, stand, startdatum: startMonat, letzteRate: jetzt, historie,
    });
    speichern();
    renderZiele();
    toast(stand
      ? `✅ Spartopf „${name}“ angelegt — ${fmtEur(stand)} aus ${historie.length} Raten`
      : `✅ Spartopf „${name}“ angelegt — +${fmtEur(rate)}/Monat`);
    return;
  }

  const betrag = parseFloat(String($('zn-betrag').value).replace(',', '.'));
  const datum = $('zn-datum').value;
  const icon = $('zn-icon').value.trim() || '🎯';
  if (isNaN(betrag) || betrag <= 0) { toast('Bitte einen Zielbetrag größer 0 eingeben'); return; }
  if (!/^\d{4}-\d{2}$/.test(datum)) { toast('Bitte ein Zieldatum wählen'); return; }
  DATEN.ziele.push({ id: 'z' + Date.now(), name, icon, typ: 'fest', zielbetrag: Math.round(betrag * 100) / 100, zieldatum: datum, stand: 0 });
  speichern();
  renderZiele();
  toast(`✅ Ziel „${name}“ angelegt`);
}

function zielRateAendern(id) {
  const z = DATEN.ziele.find(x => x.id === id);
  if (!z) return;
  const input = prompt(`Monatliche Rate für „${z.name}“ (€):`, String(z.rate || 0).replace('.', ','));
  if (input === null) return;
  const val = parseFloat(String(input).replace(',', '.'));
  if (isNaN(val) || val < 0) { toast('❌ Ungültiger Betrag'); return; }
  z.rate = Math.round(val * 100) / 100;
  speichern();
  renderZiele();
  toast(`✅ Rate gesetzt: +${fmtEur(z.rate)}/Monat`);
}

function zielEinzahlen(id) {
  const z = DATEN.ziele.find(x => x.id === id);
  if (!z) return;
  const input = prompt(`Einzahlung auf „${z.name}“ (€):`, '');
  if (input === null) return;
  const val = parseFloat(String(input).replace(',', '.'));
  if (isNaN(val)) { toast('❌ Ungültiger Betrag'); return; }
  z.stand = Math.round(((z.stand || 0) + val) * 100) / 100;
  if (z.typ === 'spartopf') {
    z.historie = z.historie || [];
    z.historie.push({ monat: aktuellerKalenderMonat(), betrag: Math.round(val * 100) / 100, art: 'einzahlung' });
  }
  speichern();
  renderZiele();
  toast(`✅ ${fmtEur(val)} eingezahlt — Stand: ${fmtEur(z.stand)}`);
}

function zielStandSetzen(id) {
  const z = DATEN.ziele.find(x => x.id === id);
  if (!z) return;
  const input = prompt(`Aktuellen Stand für „${z.name}“ setzen (€) — z. B. der Betrag auf dem Sparkonto:`, String(z.stand || 0).replace('.', ','));
  if (input === null) return;
  const val = parseFloat(String(input).replace(',', '.'));
  if (isNaN(val) || val < 0) { toast('❌ Ungültiger Betrag'); return; }
  const neu = Math.round(val * 100) / 100;
  if (z.typ === 'spartopf') {
    const diff = Math.round((neu - (z.stand || 0)) * 100) / 100;
    if (diff !== 0) {
      z.historie = z.historie || [];
      z.historie.push({ monat: aktuellerKalenderMonat(), betrag: diff, art: 'korrektur' });
    }
  }
  z.stand = neu;
  speichern();
  renderZiele();
  toast(`✅ Stand gesetzt: ${fmtEur(z.stand)}`);
}

function zielLoeschen(id) {
  const z = DATEN.ziele.find(x => x.id === id);
  if (!z) return;
  if (!confirm(`Ziel „${z.name}“ wirklich löschen?`)) return;
  DATEN.ziele = DATEN.ziele.filter(x => x.id !== id);
  speichern();
  renderZiele();
  toast('Ziel gelöscht');
}

// ──────────────────────────────────────────────
// SEITE 6: EINSTELLUNGEN
// ──────────────────────────────────────────────
function renderEinstellungen() {
  $('budget-settings').innerHTML = `<p class="settings-note" style="margin:-.2rem 0 1rem">
      Monatslimit pro Topf. Töpfe starten jeden Monat frisch (YNAB-Prinzip) — Überziehungen werden
      nicht zurückgerollt, sondern einmalig als „Übertrag aus Vormonat\" vom verfügbaren Geld abgezogen.
    </p>` + LIMIT_GRUPPEN.map(g => {
    const grp = GRUPPEN[g];
    return `<div class="bs-row">
      <span class="bs-label"><span>${grp.icon}</span>${grp.label}</span>
      <span class="bs-ctrl">
        <input type="number" class="bs-input" value="${grp.limit}" min="0" step="10" data-limit="${g}"> €
      </span>
    </div>`;
  }).join('');

  $('budget-settings').querySelectorAll('[data-limit]').forEach(inp => {
    inp.addEventListener('change', () => {
      GRUPPEN[inp.dataset.limit].limit = parseFloat(inp.value) || 0;
      speichern();
      toast(`Limit für ${GRUPPEN[inp.dataset.limit].label} gespeichert`);
      renderRightbar();
    });
  });

  const letzter = DATEN.importe[DATEN.importe.length - 1];
  if (letzter && !$('import-status').innerHTML) {
    $('import-status').innerHTML = importZusammenfassungHtml(letzter);
  }

  const monate = datenMonate();
  $('daten-stats').textContent = DATEN.demo
    ? 'Demo-Daten aktiv — noch nichts importiert.'
    : `${DATEN.transaktionen.length.toLocaleString('de-DE')} Transaktionen · ${monate.length} Monate (${monate[0]} bis ${monate[monate.length - 1]}) · ${DATEN.importe.length} Import(e)`;

  $('mapping-tbody').innerHTML = Object.entries(KATEGORIE_MAPPING).map(([key, g]) => {
    const [hk, uk] = key.split('|');
    const grp = GRUPPEN[g];
    return `<tr>
      <td>${esc(prettyKat(hk))}</td>
      <td>${esc(prettyKat(uk))}</td>
      <td><span class="gbadge" style="background:${grp.color}1d;color:${grp.color}">${grp.icon} ${grp.label}</span></td>
    </tr>`;
  }).join('');
}

// ──────────────────────────────────────────────
// NAVIGATION & EVENTS
// ──────────────────────────────────────────────
const SEITEN_RENDERER = {
  dashboard: renderDashboard,
  budget: renderBudget,
  analyse: renderAnalyse,
  transaktionen: renderTransaktionen,
  ziele: renderZiele,
  einstellungen: renderEinstellungen,
};
let aktiveSeite = 'dashboard';

function navigiere(seite) {
  aktiveSeite = seite;
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  $(`page-${seite}`).classList.add('active');
  document.querySelectorAll('.side-btn').forEach(b => b.classList.toggle('active', b.dataset.page === seite));
  renderAktiveSeite();
  document.querySelector('.content').scrollTo(0, 0);
}
function renderAktiveSeite() { SEITEN_RENDERER[aktiveSeite](); }

function bindEvents() {
  document.querySelectorAll('[data-page]').forEach(btn =>
    btn.addEventListener('click', () => navigiere(btn.dataset.page)));

  $('theme-toggle').addEventListener('click', () => {
    const neu = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', neu);
    $('theme-toggle').textContent = neu === 'dark' ? '🌙' : '☀️';
    try { localStorage.setItem('budgetTheme', neu); } catch {}
    renderAktiveSeite();
  });

  $('jahr-prev').addEventListener('click', () => wechsleJahr(-1));
  $('jahr-next').addEventListener('click', () => wechsleJahr(1));

  $('period-tabs').addEventListener('click', e => {
    const btn = e.target.closest('.period-tab');
    if (!btn) return;
    document.querySelectorAll('.period-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const v = btn.dataset.monate;
    state.periode = (v === 'jahr' || v === 'monat') ? v : parseInt(v, 10);
    renderAnalyse();
  });

  // Such-Analyse: nur das Ergebnis neu rendern, damit der Fokus im Feld bleibt
  const syncAnalyseFilter = () => {
    state.analyseFilter.monat = $('as-monat').value;
    state.analyseFilter.gruppe = $('as-gruppe').value;
    state.analyseFilter.kategorie = $('as-kategorie').value;
    state.analyseFilter.konto = $('as-konto').value;
    state.analyseFilter.suche = $('analyse-suche').value;
    renderSuchAnalyse();
  };
  // Gruppenwechsel: Kategorie zurücksetzen und die Kategorie-Liste neu aufbauen
  $('as-gruppe').addEventListener('change', () => {
    state.analyseFilter.gruppe = $('as-gruppe').value;
    state.analyseFilter.kategorie = '';
    renderAnalyseFilter();
    syncAnalyseFilter();
  });
  ['as-monat', 'as-kategorie', 'as-konto'].forEach(id => $(id).addEventListener('change', syncAnalyseFilter));
  $('analyse-suche').addEventListener('input', syncAnalyseFilter);
  $('as-reset').addEventListener('click', () => {
    state.analyseFilter = { monat: '', gruppe: '', kategorie: '', konto: '', suche: '' };
    renderAnalyseFilter();
    renderSuchAnalyse();
  });

  const syncFilter = () => {
    state.filter.monat = $('f-monat').value;
    state.filter.gruppe = $('f-gruppe').value;
    state.filter.konto = $('f-konto').value;
    state.filter.suche = $('f-suche').value;
    state.txSeite = 1;
    renderTransaktionen();
  };
  ['f-monat', 'f-gruppe', 'f-konto'].forEach(id => $(id).addEventListener('change', syncFilter));
  $('f-suche').addEventListener('input', syncFilter);

  $('f-preset').addEventListener('change', () => {
    const p = $('f-preset').value;
    state.filter.preset = p;
    if (p === 'custom') {
      state.filter.von = $('f-von').value || '';
      state.filter.bis = $('f-bis').value || '';
    } else {
      const r = aufloeseZeitraum(p);
      state.filter.von = r.von;
      state.filter.bis = r.bis;
    }
    state.txSeite = 1;
    renderTransaktionen();
  });
  ['f-von', 'f-bis'].forEach(id => $(id).addEventListener('change', () => {
    state.filter.von = $('f-von').value;
    state.filter.bis = $('f-bis').value;
    state.txSeite = 1;
    renderTransaktionen();
  }));

  $('f-reset').addEventListener('click', () => {
    state.filter = { monat: '', gruppe: '', konto: '', suche: '', preset: '', von: '', bis: '' };
    state.txSeite = 1;
    $('f-suche').value = '';
    renderTransaktionen();
  });

  const schliesseModal = () => $('modal-overlay').classList.add('hidden');
  $('modal-close').addEventListener('click', schliesseModal);
  $('modal-ok').addEventListener('click', schliesseModal);
  $('modal-overlay').addEventListener('click', e => { if (e.target === e.currentTarget) schliesseModal(); });
  $('modal-verknuepfen').addEventListener('click', () => toast('🔗 Verknüpfen-Funktion kommt im nächsten Schritt'));

  // Budget verschieben
  const schliesseVerschieben = () => $('verschieben-overlay').classList.add('hidden');
  $('btn-verschieben').addEventListener('click', zeigeVerschiebenDialog);
  $('verschieben-close').addEventListener('click', schliesseVerschieben);
  $('verschieben-abbrechen').addEventListener('click', schliesseVerschieben);
  $('verschieben-overlay').addEventListener('click', e => { if (e.target === e.currentTarget) schliesseVerschieben(); });

  // Kategorie als Budget
  const schliesseKatBudget = () => $('katbudget-overlay').classList.add('hidden');
  $('katbudget-close').addEventListener('click', schliesseKatBudget);
  $('katbudget-abbrechen').addEventListener('click', schliesseKatBudget);
  $('katbudget-overlay').addEventListener('click', e => { if (e.target === e.currentTarget) schliesseKatBudget(); });

  // XLSX-Import
  const dz = $('drop-zone');
  const fileInput = $('import-file');
  dz.addEventListener('click', () => fileInput.click());
  dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('drag-over'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('drag-over'));
  dz.addEventListener('drop', e => {
    e.preventDefault();
    dz.classList.remove('drag-over');
    const f = e.dataTransfer.files[0];
    if (f) importiereDatei(f);
  });
  fileInput.addEventListener('change', () => {
    if (fileInput.files[0]) importiereDatei(fileInput.files[0]);
    fileInput.value = '';
  });

  // Backup
  $('backup-export').addEventListener('click', () => {
    if (DATEN.demo) { toast('Demo-Daten — erst echte Daten importieren'); return; }
    const blob = new Blob([JSON.stringify(serialisiere(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `budget-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });
  $('backup-import').addEventListener('click', () => $('backup-file').click());
  $('backup-file').addEventListener('change', () => {
    const file = $('backup-file').files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const s = JSON.parse(e.target.result);
        if (!Array.isArray(s.transaktionen)) throw new Error('Ungültiges Backup-Format');
        if (!confirm(`Backup mit ${s.transaktionen.length} Transaktionen laden? Aktuelle Daten werden ersetzt.`)) return;
        uebernehmeGeladen(s);
        speichern();
        const monate = datenMonate();
        if (monate.length) { state.monat = monate[monate.length - 1]; state.jahr = parseInt(state.monat.slice(0, 4), 10); }
        renderMonatsStrip(); renderRightbar(); renderAktiveSeite();
        toast(`✅ ${DATEN.transaktionen.length} Transaktionen aus Backup geladen`);
      } catch (err) {
        toast(`❌ ${err.message}`, 4000);
      }
      $('backup-file').value = '';
    };
    reader.readAsText(file);
  });

  $('daten-loeschen').addEventListener('click', async () => {
    if (DATEN.demo) { toast('Demo-Daten — nichts zu löschen'); return; }
    if (!confirm('Alle importierten Daten wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.')) return;
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    try {
      const db = await oeffneIDB();
      const t = db.transaction(IDB.store, 'readwrite');
      t.objectStore(IDB.store).delete(IDB.key);
      db.close();
    } catch {}
    location.reload();
  });
}

// ──────────────────────────────────────────────
// INIT
// ──────────────────────────────────────────────
async function init() {
  let theme = 'dark';
  try { theme = localStorage.getItem('budgetTheme') || 'dark'; } catch {}
  document.documentElement.setAttribute('data-theme', theme);
  $('theme-toggle').textContent = theme === 'dark' ? '🌙' : '☀️';

  Chart.defaults.font.family = "'Segoe UI', sans-serif";
  Chart.defaults.borderColor = 'rgba(120, 134, 255, .08)';

  let geladen = null;
  try { geladen = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch {}
  if (!geladen?.transaktionen?.length) {
    const backup = await ladeBackup();
    if (backup?.transaktionen?.length) {
      geladen = backup;
      toast('♻️ Daten aus IndexedDB-Backup wiederhergestellt', 4000);
    }
  }
  if (geladen?.transaktionen?.length) {
    uebernehmeGeladen(geladen);
    speichern();
  } else {
    ladeDemoDaten();
  }

  verarbeiteSpartoepfe();

  const monate = datenMonate();
  if (monate.length) {
    state.monat = monate[monate.length - 1];
    state.jahr = parseInt(state.monat.slice(0, 4), 10);
  }

  renderMonatsStrip();
  renderRightbar();
  bindEvents();
  renderDashboard();
  initPWA();
}

// ──────────────────────────────────────────────
// PWA: Service Worker + Installations-Banner
// ──────────────────────────────────────────────
const PWA_DISMISS_KEY = 'pwaInstallDismissed';

function initPWA() {
  // Service Worker registrieren (offline-Fähigkeit)
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(err => console.warn('SW-Registrierung fehlgeschlagen:', err));
  }

  const banner = $('pwa-install');
  const btn = $('pwa-install-btn');
  const dismiss = $('pwa-install-dismiss');
  if (!banner || !btn || !dismiss) return;

  let deferredPrompt = null;

  const schonAbgelehnt = () => { try { return localStorage.getItem(PWA_DISMISS_KEY) === '1'; } catch { return false; } };
  const merkeAbgelehnt = () => { try { localStorage.setItem(PWA_DISMISS_KEY, '1'); } catch {} };
  const versteckeBanner = () => banner.classList.add('hidden');

  // Android/Chrome: feuert, wenn die App installierbar ist
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (!schonAbgelehnt()) banner.classList.remove('hidden');
  });

  btn.addEventListener('click', async () => {
    versteckeBanner();
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try { await deferredPrompt.userChoice; } catch {}
    deferredPrompt = null;
    merkeAbgelehnt(); // nach Interaktion nicht erneut zeigen
  });

  dismiss.addEventListener('click', () => { merkeAbgelehnt(); versteckeBanner(); });

  // Bereits installiert → Banner nie zeigen
  window.addEventListener('appinstalled', () => { merkeAbgelehnt(); versteckeBanner(); });
}

document.addEventListener('DOMContentLoaded', init);
