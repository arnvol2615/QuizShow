// Spørsmålsbank: kategorier (bank/*.json) med varianter. Hver runde = én kategori, der spørsmålene
// blandes på tvers av kategoriens varianter. Historikk (played.json) sørger for at de spørsmålene som
// er spilt sist, havner bakerst i køen – så det tar lang tid før noe gjentar seg.
//
// Variant-typer ("gen"):
//   static  – ferdige spørsmål i "questions"
//   choice  – flervalg laget fra en tabell: fasit = rad[answer], gale alternativer fra andre rader (helst samme "group")
//   number  – gjett tallet (f.eks. årstall) fra en tabell
//   map     – kartnål: rad.lat/rad.lon er fasit
//   text    – skriv svaret: fasit = rad[answer], godtatt også rad.alt; andre raders svar (deny) regnes som feil selv om de ligner
//   order   – sett 4 rader i riktig rekkefølge etter rad[value] (f.eks. årstall)
//   spotify – låter fra Spotify-søk/spilleliste med automatiske alternativer (gjøres av serveren)
// Tekst og media i en variant er maler: "{felt}" byttes ut med radens verdi.
const fs = require('fs');
const path = require('path');

const BANK_DIR = path.join(__dirname, 'bank');
const HISTORY_FILE = path.join(process.env.QUIZ_DATA_DIR || __dirname, 'played.json');   // testene bruker egen mappe

function loadBank() {
  const cats = [];
  if (!fs.existsSync(BANK_DIR)) return cats;
  for (const f of fs.readdirSync(BANK_DIR).filter(f => f.endsWith('.json')).sort()) {
    try { const c = JSON.parse(fs.readFileSync(path.join(BANK_DIR, f), 'utf8')); c.file = f; cats.push(c); }
    catch (e) { console.error(`  Feil i bank/${f}: ${e.message}`); }
  }
  return cats.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

let history = {};
try { history = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8')); } catch { /* ingen historikk ennå */ }
const saveHistory = () => { try { fs.writeFileSync(HISTORY_FILE, JSON.stringify(history)); } catch { /* ok */ } };

// Vanskelighetsgrad lært fra ekte spill: hvor stor andel av lagene som klarte hvert spørsmål (difficulty.json)
const DIFF_FILE = path.join(process.env.QUIZ_DATA_DIR || __dirname, 'difficulty.json');
let difficulty = {};
try { difficulty = JSON.parse(fs.readFileSync(DIFF_FILE, 'utf8')); } catch { /* ingen data ennå */ }
const DIFF_MIN = 4;   // minst så mange lagsvar før tallet brukes
function recordResult(key, hits, n) {
  if (!key || !n) return;
  const d = difficulty[key] ||= { n: 0, hit: 0 };
  d.n += n; d.hit += hits;
  try { fs.writeFileSync(DIFF_FILE, JSON.stringify(difficulty)); } catch { /* ok */ }
}
const hitRate = (key) => { const d = difficulty[key]; return d && d.n >= DIFF_MIN ? d.hit / d.n : null; };

const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const normKey = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9æøå]+/g, ' ').trim();
// Minst nylig spilt først; aldri spilt aller først; tilfeldig blant like
const freshFirst = (items, keyOf) => items.map(x => ({ x, t: history[keyOf(x)] || 0, r: Math.random() }))
  .sort((a, b) => a.t - b.t || a.r - b.r).map(o => o.x);

// Fyll ut mal med verdier fra en rad. "{felt}" alene beholder verdiens type (tall forblir tall).
class Missing extends Error {}
function fill(tpl, row) {
  if (typeof tpl === 'string') {
    const m = tpl.match(/^\{(\w+)\}$/);
    if (m) { const v = row[m[1]]; if (v == null || v === '') throw new Missing(m[1]); return v; }
    return tpl.replace(/\{(\w+)\}/g, (_, k) => { if (row[k] == null || row[k] === '') throw new Missing(k); return row[k]; });
  }
  if (Array.isArray(tpl)) return tpl.map(t => fill(t, row));
  if (tpl && typeof tpl === 'object') return Object.fromEntries(Object.entries(tpl).map(([k, v]) => [k, fill(v, row)]));
  return tpl;
}
const tryFill = (tpl, row) => { try { return fill(tpl, row); } catch (e) { if (e instanceof Missing) return undefined; throw e; } };

function rowsFor(cat, v) {
  const rows = (typeof v.table === 'string' ? cat.tables?.[v.table] : v.rows) || [];
  // Bare rader som har alt varianten trenger
  return rows.filter(r => (v.requires || []).every(k => r[k] != null && r[k] !== '')
    && Object.entries(v.where || {}).every(([k, val]) => r[k] === val)
    && tryFill(v.text ?? '', r) !== undefined && (v.media == null || tryFill(v.media, r) !== undefined));
}
const rowKey = (cat, v, r) => `${cat.id}/${v.table || v.id}/${r.key ?? r.name ?? JSON.stringify(r)}`;

// «Visste du?» på fasitskjermen: en ekstra opplysning fra samme rad, når den sier noe spørsmålet og fasiten ikke allerede sier
const FACTS = {
  land: 'Hovedstaden i {name} er {capital}.',
  hovedsteder: 'Hovedstaden i {name} er {capital}.',
  malerier: 'Malt i {year}.',
  hendelser: 'Det skjedde i {place}.',
  merker: '{name} ble grunnlagt i {country} i {year}.',
  klubber: '{name} spiller hjemmekampene på {stadium} i {city}.',
  landemerker: '{name} ligger i {city}.',
  byer: '{name} ligger i {country}.',
  taler: '{who}, {year}: {what}.',
  oversatt: '«{title}» av {artist} er fra {decade}-tallet.',
  handling: '«{title}» av {artist} er fra {decade}-tallet.',
  folk: '{name} har omtrent {mill} millioner innbyggere.',
  sjangre: '«{title}» av {artist} – sjanger: {genre}.',
};
function attachFact(q) {
  const r = q._row, tpl = typeof q._table === 'string' ? FACTS[q._table] : null;
  delete q._row; delete q._table;
  if (!r || !tpl) return q;
  const fields = [...tpl.matchAll(/\{(\w+)\}/g)].map(m => m[1]);
  if (fields.some(f => r[f] == null || r[f] === '')) return q;
  const show = (f) => typeof r[f] === 'number' && !Number.isInteger(r[f]) ? r[f].toLocaleString('nb-NO') : String(r[f]);
  const known = normKey([q.text, q.answer, q.answerText, q.choices?.[q.correct], ...(q.items || []).map(x => x.text)].filter(x => x != null).join(' '));
  if (fields.every(f => known.includes(normKey(show(f))))) return q;   // sier ikke noe nytt
  q.fact = tpl.replace(/\{(\w+)\}/g, (_, f) => show(f));
  return q;
}

// Lager en «kilde» som gir ett spørsmål om gangen for en variant
async function makeSource(cat, v, ctx) {
  const base = (r) => ({ _row: r, _table: v.table, text: fill(v.text ?? '', r), ...(v.media ? { media: fill(v.media, r) } : {}), ...(v.timer ? { timer: v.timer } : {}) });

  if (v.gen === 'static') {
    const ok = (v.questions || []).filter(q => !ctx.auto || q.choices || ['text', 'number', 'map', 'order', 'bluff'].includes(q.mode));
    const key = (q) => `${cat.id}/${v.id}/${q.id ?? normKey((q.text || '') + '|' + (q.answer ?? q.choices?.[q.correct] ?? ''))}`;
    const list = freshFirst(ok, key);
    return { size: list.length, next: () => { const q = list.shift(); return q ? { ...structuredClone(q), _keys: [key(q)] } : null; } };
  }

  if (v.gen === 'spotify') {
    const qs = await ctx.spotifyQuestions(v, ctx.perRound);   // serveren henter låter og lager spørsmål
    return { size: qs.length, next: () => qs.shift() || null };
  }

  const rows = rowsFor(cat, v);
  const key = (r) => rowKey(cat, v, r);
  const list = freshFirst(rows, key);

  if (v.gen === 'choice') {
    const ansOf = (r) => String(r[v.answer]);
    return {
      size: list.length,
      next: () => {
        while (list.length) {
          const r = list.shift();
          const ans = ansOf(r);
          let wrong;
          if (v.yearChoices) {
            const y = Number(r[v.answer]), now = new Date().getFullYear();
            wrong = shuffle([-12, -9, -7, -5, -4, -3, -2, 2, 3, 4, 5, 7, 9, 12].map(o => y + o).filter(x => x <= now)).slice(0, 3).map(String);
          } else {
            let others = rows.filter(x => normKey(ansOf(x)) !== normKey(ans));
            // «same»: feltene som MÅ være like (f.eks. kjønn på «Hvem er dette?») – faller tilbake til alle om det er for få
            if (v.same) { const pool = others.filter(x => v.same.every(f => x[f] === r[f])); if (pool.length >= 3) others = pool; }
            // Lure alternativer: først rader i samme gruppe (f.eks. flagg som ligner), så neste gruppe (f.eks. region)
            const groups = v.groups || (v.group ? [v.group] : []);
            const same = groups.flatMap(g => r[g] != null ? shuffle(others.filter(x => x[g] === r[g])) : []);
            const seen = new Set([normKey(ans)]);
            wrong = [];
            for (const x of [...same, ...shuffle(others)]) { const a = ansOf(x), k = normKey(a); if (!seen.has(k)) { seen.add(k); wrong.push(a); } if (wrong.length === 3) break; }
          }
          if (wrong.length < 3) continue;
          let choices = shuffle([ans, ...wrong]);
          if (v.sortChoices || v.yearChoices) choices = choices.sort((a, b) => (Number(a) - Number(b)) || a.localeCompare(b));
          return { ...base(r), choices, correct: choices.indexOf(ans), answer: v.answerText ? fill(v.answerText, r) : ans, _keys: [key(r)] };
        }
        return null;
      },
    };
  }

  if (v.gen === 'text') {
    // Andre gyldige svar i tabellen: «Irland» skal ikke godtas som skrivefeil for «Island»
    const all = [...new Set(rows.flatMap(x => [x[v.answer], ...(x.alt || [])].map(String)))];
    return {
      size: list.length,
      next: () => {
        const r = list.shift(); if (!r) return null;
        const answer = String(r[v.answer]), accept = (r.alt || []).map(String);
        const mine = new Set([answer, ...accept].map(normKey));
        return { ...base(r), mode: 'text', answer, accept, deny: all.filter(a => !mine.has(normKey(a))),
          ...(v.answerText ? { answerText: fill(v.answerText, r) } : {}), _keys: [key(r)] };
      },
    };
  }

  if (v.gen === 'number') {
    return {
      size: list.length,
      next: () => { const r = list.shift(); return r ? { ...base(r), mode: 'number', answer: Number(r[v.answer]), unit: v.unit ? fill(v.unit, r) : '', ...(v.answerText ? { answerText: fill(v.answerText, r) } : {}), _keys: [key(r)] } : null; },
    };
  }

  if (v.gen === 'map') {
    return {
      size: list.length,
      next: () => {
        const r = list.shift(); if (!r) return null;
        return { ...base(r), mode: 'map', location: [Number(r.lat), Number(r.lon)], answer: fill(v.answerText || '{name}', r), ...(v.mapView ? { mapView: v.mapView } : {}), ...(v.mapTiles ? { mapTiles: v.mapTiles } : {}), _keys: [key(r)] };
      },
    };
  }

  if (v.gen === 'order') {
    const n = v.count || 4;
    return {
      size: Math.floor(list.length / n),
      next: () => {
        // Plukk n rader med ulike verdier, så rekkefølgen er entydig
        // minRatio: verdiene må skille seg tydelig (f.eks. 1.5 = minst 50 % forskjell) når tallene er omtrentlige
        const pick = [], vals = [];
        const farEnough = (val) => vals.every(x => x !== val && (!v.minRatio || Math.max(x, val) / Math.min(x, val) >= v.minRatio));
        for (let i = 0; i < list.length && pick.length < n; i++) {
          const val = Number(list[i][v.value]);
          if (farEnough(val)) { vals.push(val); pick.push(list[i]); }
        }
        if (pick.length < n) return null;
        for (const p of pick) list.splice(list.indexOf(p), 1);
        const items = shuffle(pick).map(r => ({ text: fill(v.label, r), value: Number(r[v.value]) }));
        return { text: v.text, mode: 'order', items, unit: v.unit || '', _keys: pick.map(key), ...(v.timer ? { timer: v.timer } : {}) };
      },
    };
  }
  throw new Error('ukjent variant-type ' + v.gen);
}

// Rekkefølge av varianter for en runde: blandet, med vekt, og helst ikke samme variant to ganger på rad
function variantSequence(sources, n) {
  const seq = [];
  let last = -1;
  if (!sources.length) return seq;
  while (seq.length < n * 3) {
    let bag = shuffle(sources.flatMap((s, i) => Array(Math.max(1, s.v.weight ?? 1)).fill(i)));
    if (bag.length > 1 && bag[0] === last) bag.push(bag.shift());
    seq.push(...bag);
    last = seq[seq.length - 1];
  }
  return seq;
}

// Fordeler totalt antall spørsmål jevnt på n kategorier; resten går til tilfeldige kategorier
function spread(total, n) {
  const base = Math.floor(total / n), extra = new Set(shuffle([...Array(n).keys()]).slice(0, total % n));
  return [...Array(n).keys()].map(i => base + (extra.has(i) ? 1 : 0));
}

// Lager rundene for et spill. setup = { cats: [id…], perRound, total? }, ctx = { auto, spotifyQuestions }
// Med total fordeles spørsmålene jevnt på de valgte kategoriene. Går en kategori tom, får de andre resten.
async function makeRounds(setup, ctx) {
  const bank = loadBank();
  const cats = setup.cats.map(id => bank.find(c => c.id === id)).filter(Boolean);
  const total = setup.total ? Math.max(1, Math.min(200, Number(setup.total))) : 0;
  const perRound = Math.max(1, Math.min(15, Number(setup.perRound) || 5));
  // Spotify-varianter henter låter på forhånd: nok til den største runden vi kan få
  ctx = { ...ctx, perRound: total ? Math.min(30, Math.ceil(total / Math.max(1, cats.length)) + 2) : perRound };
  const notes = [], usedKeys = new Set();

  // 1. Kilder per kategori
  const live = [];
  for (const cat of cats) {
    const sources = [];
    let needSpotify = false;
    for (const v of cat.variants || []) {
      if (ctx.auto && v.auto === false) continue;
      if (!ctx.auto && v.host === false) continue;
      if ((v.gen === 'spotify' || v.spotify) && ctx.spotifyOk === false) { needSpotify = true; continue; }
      try { const src = await makeSource(cat, v, ctx); if (src.size > 0) sources.push({ v, src }); }
      catch (e) { notes.push(`${cat.name} – ${v.name || v.id}: ${e.message}`); }
    }
    if (!sources.length) { notes.push(`${cat.name} hoppet over${needSpotify ? ' (trenger Spotify)' : ''}`); continue; }
    live.push({ cat, sources, dead: new Set(), seq: [], questions: [], empty: false });
  }

  // Henter k spørsmål til fra en kategori, blandet på tvers av variantene. Returnerer hvor mange den fikk.
  const take = (c, k) => {
    let got = 0;
    while (got < k && c.dead.size < c.sources.length) {
      if (!c.seq.length) c.seq = variantSequence(c.sources, 1);
      const i = c.seq.shift();
      if (c.dead.has(i)) continue;
      // Samme person/hendelse/land skal ikke komme to ganger i ett spill (selv om to varianter bruker samme tabell)
      let q = c.sources[i].src.next();
      while (q && (q._keys || []).some(key => usedKeys.has(key))) q = c.sources[i].src.next();
      if (!q) { c.dead.add(i); continue; }
      for (const key of q._keys || []) usedKeys.add(key);
      q.variant = c.sources[i].v.name || '';
      c.questions.push(q);
      got++;
    }
    if (got < k) c.empty = true;
    return got;
  };

  // 2. Fyll rundene
  if (total) {
    const targets = spread(total, Math.max(1, live.length));
    let missing = 0;
    live.forEach((c, i) => { missing += targets[i] - take(c, targets[i]); });
    // Kategorier som gikk tomme: fordel det som mangler på de andre, så totalen stemmer
    while (missing > 0) {
      const open = live.filter(c => !c.empty);
      if (!open.length) break;
      const add = spread(missing, open.length);
      missing = 0;
      open.forEach((c, i) => { if (add[i]) missing += add[i] - take(c, add[i]); });
    }
    if (missing > 0) notes.push(`Fant bare ${total - missing} av ${total} spørsmål`);
  } else {
    for (const c of live) take(c, perRound);
  }

  const rounds = [];
  const now = Date.now();
  for (const { cat, questions, empty } of live) {
    // Færre spørsmål totalt enn kategorier: noen kategorier får 0 – det er ikke en feil
    if (!questions.length) { if (empty) notes.push(`${cat.name}: fant ingen spørsmål`); continue; }
    for (const q of questions) {
      for (const k of q._keys || []) history[k] = now;
      q.statKey = q._keys?.[0] || null;
      const hr = hitRate(q.statKey);
      if (hr != null) q.hitRate = hr;
      delete q._keys; attachFact(q);
    }
    // Kjent vanskelighetsgrad: lett først, vanskeligst sist i runden (ukjente regnes som middels)
    if (questions.filter(q => q.hitRate != null).length >= 2) {
      const est = (q) => q.hitRate ?? 0.55;
      questions.sort((a, b) => est(b) - est(a));
    }
    rounds.push({ name: cat.name, info: cat.info || '', icon: cat.icon || '', questions });
  }
  if (ctx.auto && ctx.mix !== false) mixAnswerTypes(rounds);
  // ⚡ Lynrunde: korte flervalg fra alle kategoriene, 10 s hver (autopilot med minst 3 runder)
  if (ctx.auto && ctx.lightning !== false && rounds.length >= 3) {
    const flash = [], usedV = new Set();   // høyst ett spørsmål per variant (ikke to «Hvilken idrett er X kjent for?»)
    for (let pass = 0; pass < 4 && flash.length < LIGHTNING_COUNT; pass++) {
      for (const c of shuffle([...live])) {
        if (flash.length >= LIGHTNING_COUNT) break;
        for (let tries = 0; tries < 6; tries++) {
          const s = c.sources[Math.floor(Math.random() * c.sources.length)];
          if (usedV.has(s)) continue;
          const q = s.src.next();
          if (!q) continue;
          if (!isChoice(q) || q.media || needsChoices(q.text) || (q._keys || []).some(k => usedKeys.has(k)) || String(q.text).length > 90) continue;
          for (const k of q._keys || []) { usedKeys.add(k); history[k] = now; }
          delete q._keys; attachFact(q);
          usedV.add(s);
          flash.push(Object.assign(q, { timer: LIGHTNING_TIMER, variant: c.cat.name, lightning: true }));
          break;
        }
      }
    }
    // Midt i spillet (etter to runder) og for halv poeng: et temposkifte, ikke noe som avgjør kvelden.
    // (Rett før finalen med fulle poeng ga raske lag et forsprang: avgjort i siste fjerdedel 9/24 mot 14/24 uten.)
    if (flash.length >= 5) {
      const at = Math.min(2, rounds.length - 1);
      rounds.splice(at, 0, { name: 'Lynrunde', icon: '⚡', lightning: true,
        info: `${LIGHTNING_TIMER} sekunder per spørsmål og halv poeng – stol på magefølelsen!`, questions: flash });
      // Lynrunden er bare flervalg: la nabospørsmålene være noe annet der det går (skriv svaret / tall), så det ikke blir 8–9 flervalg på rad
      if (ctx.mix !== false) {
        const before = rounds[at - 1]?.questions, after = rounds[at + 1]?.questions;
        if (before?.length) toFreeAnswer(before[before.length - 1]);
        if (after?.length) toFreeAnswer(after[0]);
      }
    }
  }
  saveHistory();
  return { rounds, notes };
}

// Variasjon i autopilot: mange kategorier er nesten bare flervalg. Kommer det mer enn MAX_CHOICE_RUN flervalg
// på rad (på tvers av runder), gjøres det neste som passer om til «skriv svaret» (eller tall når alle alternativene er tall).
const MAX_CHOICE_RUN = 3;
const LIGHTNING_COUNT = 6, LIGHTNING_TIMER = 10;
const isChoice = (q) => !q.mode && Array.isArray(q.choices) && q.correct != null;
// Svar som er greie å skrive på mobilen: kort, få ord, ingen parenteser/kolon/anførselstegn, og et navn (stor forbokstav/tall) –
// forklaringer som «modig som en helt» er umulige å gjette ordrett
const typeable = (s) => /^[\p{Lu}\p{N}]/u.test(s) && s.length >= 3 && s.length <= 24 && s.split(/\s+/).length <= 4 && /^[\p{L}\p{N} .'’&!-]+$/u.test(s);
// Spørsmål som viser til alternativene («Hvilken av disse …») kan ikke stilles uten dem
const needsChoices = (t) => /\b(av disse|av dem|alternativ|ikke\b|feil|riktig påstand|sant)/i.test(t || '');
function toFreeAnswer(q) {
  if (!isChoice(q) || needsChoices(q.text)) return false;
  const ans = String(q.choices[q.correct]);
  if (q.choices.every(c => /^-?\d+$/.test(String(c)))) {              // årstall o.l.: gjett tallet
    Object.assign(q, { mode: 'number', answer: Number(ans), unit: '', answerText: String(q.answer ?? ans) });
  } else if (typeable(ans)) {
    const accept = /^the /i.test(ans) ? [ans.replace(/^the /i, '')] : [];
    const last = ans.split(' ').pop();
    if (/^hvem\b/i.test(q.text) && ans.includes(' ') && last.length >= 4) accept.push(last);   // personer: etternavnet holder
    Object.assign(q, { mode: 'text', answerText: String(q.answer ?? ans), answer: ans, accept, deny: q.choices.filter((c, i) => i !== q.correct).map(String) });
  } else return false;
  delete q.choices; delete q.correct;
  q.variant = (q.variant || '').replace(/\s*\((flervalg|alternativer)\)/i, '');   // «Hvilket år? (flervalg)» stemmer ikke lenger
  q.variant = (q.variant ? q.variant + ' ' : '') + '✍️';   // kort merke – TV-en sier «Svar på mobilen», mobilen viser skrivefeltet
  return true;
}
function mixAnswerTypes(rounds) {
  let run = 0;
  for (const q of rounds.flatMap(r => r.questions)) {
    if (!isChoice(q)) { run = 0; continue; }
    if (run >= MAX_CHOICE_RUN && toFreeAnswer(q)) { run = 0; continue; }
    run++;
  }
}

// Kort oversikt til startskjermen. game = spillvarianten kategoriene hører til ("quiz" eller f.eks. "bloff")
function categoryList(auto, game = 'quiz') {
  return loadBank().filter(c => (c.game || 'quiz') === game).map(c => {
    const vs = (c.variants || []).filter(v => auto ? v.auto !== false : v.host !== false);
    return { id: c.id, name: c.name, icon: c.icon || '', info: c.info || '', needsSpotify: vs.length > 0 && vs.every(v => v.gen === 'spotify' || v.spotify), variants: vs.map(v => v.name || v.id) };
  }).filter(c => c.variants.length);
}

module.exports = { makeRounds, categoryList, loadBank, history, mixAnswerTypes, recordResult, hitRate };
