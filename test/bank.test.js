// Spørsmålsbanken: alle kategorier kan lages, og hvert spørsmål er gyldig (fasit finnes, alternativer gir mening,
// skrivesvar godtar sin egen fasit, bilder finnes). Historikk skrives til en midlertidig mappe – ikke played.json.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.QUIZ_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'partyquiz-bank-'));
const bank = require('../bank');
const { norm, autoCorrectText, validOrder } = require('../lib/answer');

const PUBLIC = path.join(__dirname, '..', 'public');
const cats = bank.loadBank();
const offline = (c) => !(c.variants || []).every(v => v.gen === 'spotify' || v.spotify);

test('alle filer i bank/ er gyldig JSON med id, navn og varianter', () => {
  const files = fs.readdirSync(path.join(__dirname, '..', 'bank')).filter(f => f.endsWith('.json'));
  assert.equal(cats.length, files.length, 'en fil kunne ikke leses');
  const ids = new Set();
  for (const c of cats) {
    assert.ok(c.id && c.name, `${c.file}: mangler id/navn`);
    assert.ok(!ids.has(c.id), `${c.file}: id «${c.id}» brukes to ganger`); ids.add(c.id);
    assert.ok(Array.isArray(c.variants) && c.variants.length, `${c.file}: ingen varianter`);
  }
});

test('categoryList: alle spillvarianter har kategorier', () => {
  for (const [auto, game] of [[false, 'quiz'], [true, 'quiz'], [true, 'bloff']]) {
    const list = bank.categoryList(auto, game);
    assert.ok(list.length > 0, `${game} (auto=${auto})`);
    for (const c of list) assert.ok(c.variants.length, c.id);
  }
});

// Lokale bilder (/img/…) må finnes – ellers blir det et tomt bilde på TV-en
function checkMedia(where, media) {
  for (const m of [media, ...(media?.parts || [])]) {
    const src = m?.src;
    if (typeof src === 'string' && src.startsWith('/')) {
      assert.ok(fs.existsSync(path.join(PUBLIC, decodeURIComponent(src.split('?')[0]))), `${where}: mangler fil ${src}`);
    }
  }
}

function checkQuestion(where, q, auto) {
  assert.ok(q.text || q.media, `${where}: verken tekst eller media`);
  checkMedia(where, q.media);
  const mode = q.mode || (q.items ? 'order' : q.choices ? 'choice' : 'other');
  if (q.choices) {
    assert.ok(Array.isArray(q.choices) && q.choices.length >= 2, `${where}: for få alternativer`);
    assert.ok(Number.isInteger(q.correct) && q.correct >= 0 && q.correct < q.choices.length, `${where}: correct utenfor alternativene`);
    const keys = q.choices.map(c => norm(c));
    assert.equal(new Set(keys).size, keys.length, `${where}: like alternativer ${JSON.stringify(q.choices)}`);
  }
  if (mode === 'text') {
    const a = norm(q.answer);
    assert.ok(a.length >= 2 || /^[0-9]$/.test(a), `${where}: fasit «${q.answer}» er én bokstav (å blir a)`);
    assert.ok(autoCorrectText(q, q.answer), `${where}: fasit «${q.answer}» godtas ikke av seg selv (deny: ${JSON.stringify(q.deny)})`);
    for (const alt of q.accept || []) if (norm(alt)) assert.ok(autoCorrectText(q, alt), `${where}: alternativ «${alt}» for «${q.answer}» godtas ikke`);
  }
  if (mode === 'number') assert.ok(Number.isFinite(Number(q.answer)), `${where}: tallfasit «${q.answer}»`);
  if (mode === 'map') assert.ok(Array.isArray(q.location) && q.location.length === 2 && q.location.every(Number.isFinite), `${where}: mangler sted`);
  if (mode === 'order') {
    assert.ok(Array.isArray(q.items) && q.items.length >= 2, `${where}: for få elementer`);
    assert.ok(q.items.every(x => x.text && Number.isFinite(x.value)), `${where}: element uten tekst/verdi`);
    assert.ok(validOrder(q.items.map((_, i) => i), q.items.length));
  }
  if (mode === 'bluff') assert.ok(q.answer, `${where}: bløff uten sannhet`);
  if (auto && q.mode === 'choice') assert.ok(q.choices, `${where}: autopilot trenger alternativer`);
}

for (const cat of cats.filter(offline)) {
  for (const auto of [false, true]) {
    if (!(cat.variants || []).some(v => auto ? v.auto !== false : v.host !== false)) continue;
    test(`${cat.id} (${auto ? 'uten' : 'med'} quizmaster): spørsmålene er gyldige`, async () => {
      // Flere omganger, så historikken skyver fram nye spørsmål hver gang og vi ser mesteparten av banken
      let seen = 0;
      for (let round = 0; round < 4; round++) {
        const { rounds } = await bank.makeRounds({ cats: [cat.id], total: 200 }, { auto, spotifyOk: false });
        for (const r of rounds) for (const q of r.questions) { checkQuestion(`${cat.id}/${q.variant || '?'} «${String(q.text).slice(0, 50)}»`, q, auto); seen++; }
      }
      assert.ok(seen > 0, 'ingen spørsmål ble laget');
    });
  }
}

test('makeRounds: perRound og total respekteres, ingen duplikater i ett spill', async () => {
  const ids = cats.filter(offline).filter(c => (c.game || 'quiz') === 'quiz').slice(0, 3).map(c => c.id);
  const per = await bank.makeRounds({ cats: ids, perRound: 4 }, { auto: true, spotifyOk: false });
  assert.equal(per.rounds.length, ids.length);
  for (const r of per.rounds) assert.ok(r.questions.length <= 4);
  const tot = await bank.makeRounds({ cats: ids, total: 9 }, { auto: true, spotifyOk: false });
  const all = tot.rounds.flatMap(r => r.questions);
  assert.equal(all.length, 9);
  const keys = all.map(q => q.text + '|' + JSON.stringify(q.media || null) + '|' + q.answer + '|' + JSON.stringify(q.choices));
  assert.equal(new Set(keys).size, keys.length, 'samme spørsmål to ganger');
});

test('makeRounds: ukjente kategorier og rare tall krasjer ikke', async () => {
  const r = await bank.makeRounds({ cats: ['finnes-ikke'], perRound: 'mange' }, { auto: true, spotifyOk: false });
  assert.deepEqual(r.rounds, []);
  const r2 = await bank.makeRounds({ cats: [cats.find(offline).id], perRound: -5 }, { auto: false, spotifyOk: false });
  assert.ok(r2.rounds[0].questions.length >= 1);
});

test('«Hvem er dette?» og «Hvem er artisten?»: alle alternativene har samme kjønn som fasiten', async () => {
  const kjonn = {};
  for (const c of bank.loadBank()) for (const t of Object.values(c.tables || {})) for (const r of t) {
    if (r.kjonn && r.name) kjonn[r.name] = r.kjonn;
    if (r.kjonn && r.artist) kjonn[r.artist] = r.kjonn;
  }
  let n = 0;
  for (let i = 0; i < 5; i++) {
    const r = await bank.makeRounds({ cats: ['ansikter', 'musikkvideo'], perRound: 15 }, { auto: true, spotifyOk: false });
    for (const q of r.rounds.flatMap(x => x.questions)) {
      if (!q.choices || !/^Hvem er (dette|artisten)\?/.test(q.text)) continue;
      const g = kjonn[q.choices[q.correct]];
      if (!g) continue;
      n++;
      assert.deepEqual(q.choices.map(c => kjonn[c]), q.choices.map(() => g), `blandet kjønn: ${q.choices.join(' / ')}`);
    }
  }
  assert.ok(n >= 10, `for få spørsmål å sjekke (${n})`);
});

test('mixAnswerTypes: maks 3 flervalg på rad når svarene kan skrives, og forklaringer/«av disse» forblir flervalg', () => {
  const ch = (text, choices, correct = 0) => ({ text, choices, correct, answer: choices[correct], variant: 'V' });
  const qs = [ch('A?', ['Oslo', 'Bergen', 'Molde', 'Bodø']), ch('B?', ['Rocky', 'Alien', 'Jaws', 'Up']), ch('C?', ['Roma', 'Paris', 'Wien', 'Bern']),
    ch('Hva betyr «x»?', ['modig som en helt', 'redd', 'sint', 'glad']),          // forklaring: ikke skrivbar
    ch('Hvilken av disse er ikke en by?', ['Norge', 'Oslo', 'Roma', 'Paris']),    // trenger alternativene
    ch('Hvem er dette?', ['Bruce Springsteen', 'Bob Dylan', 'Elton John', 'Prince']),
    ch('År?', ['1977', '1980', '1975', '1983'])];
  bank.mixAnswerTypes([{ questions: qs }]);
  assert.deepEqual(qs.map(q => q.mode || 'choice'), ['choice', 'choice', 'choice', 'choice', 'choice', 'text', 'choice']);
  assert.equal(qs[5].answer, 'Bruce Springsteen');
  assert.ok(qs[5].accept.includes('Springsteen'));
  assert.deepEqual(qs[5].deny, ['Bob Dylan', 'Elton John', 'Prince']);
  assert.equal(qs[5].choices, undefined);
  const yr = [ch('1?', ['A1', 'B1', 'C1', 'D1']), ch('2?', ['a b c d e f', 'x', 'y', 'z']), ch('3?', ['(x)', 'y', 'z', 'w']), ch('4?', ['ab:c', 'y', 'z', 'w']), ch('År?', ['1977', '1980', '1975', '1983'])];
  bank.mixAnswerTypes([{ questions: yr }]);
  assert.equal(yr[4].mode, 'number');
  assert.equal(yr[4].answer, 1977);
});

test('⚡ lynrunde: 6 korte flervalg uten media, 10 s, som runde 3 – og ikke med færre enn 3 runder', async () => {
  const cats = bank.categoryList('quiz').map(c => c.id).filter(id => !/musikk|spotify|lyd/.test(id));
  const { rounds } = await bank.makeRounds({ cats: cats.slice(0, 4), perRound: 3 }, { auto: true, spotifyOk: false });
  const i = rounds.findIndex(r => r.lightning);
  assert.equal(i, 2, 'lynrunden kommer etter to vanlige runder');
  const L = rounds[i];
  assert.equal(L.questions.length, 6);
  for (const q of L.questions) {
    assert.ok(Array.isArray(q.choices) && q.correct != null && !q.media && q.timer === 10 && q.lightning, q.text);
  }
  assert.equal(new Set(L.questions.map(q => q.text)).size, 6);
  const two = await bank.makeRounds({ cats: cats.slice(0, 2), perRound: 3 }, { auto: true, spotifyOk: false });
  assert.ok(!two.rounds.some(r => r.lightning));
  const off = await bank.makeRounds({ cats: cats.slice(0, 4), perRound: 3 }, { auto: true, spotifyOk: false, lightning: false });
  assert.ok(!off.rounds.some(r => r.lightning));
});

test('«Visste du?»: fakta fra samme rad, aldri uutfylte felt, og ingen interne felt lekker ut', async () => {
  const cats = bank.categoryList('quiz').map(c => c.id).filter(id => !/musikk|spotify|lyd/.test(id));
  const { rounds } = await bank.makeRounds({ cats, perRound: 6 }, { auto: true, spotifyOk: false });
  const qs = rounds.flatMap(r => r.questions);
  assert.ok(qs.some(q => q.fact), 'noen spørsmål skal ha fakta');
  for (const q of qs) {
    assert.equal(q._row, undefined); assert.equal(q._table, undefined);
    if (q.fact) assert.doesNotMatch(q.fact, /\{|\}|undefined|null/, q.fact);
  }
});

test('vanskelighetsgrad: hitRate først etter nok lagsvar, og rundene går fra lett til vanskelig', async () => {
  bank.recordResult('test/x', 1, 2);
  assert.equal(bank.hitRate('test/x'), null, 'for lite data');
  bank.recordResult('test/x', 0, 3);
  assert.equal(bank.hitRate('test/x'), 0.2);
  // Spørsmålene får en statKey, så resultatene kan knyttes til dem
  const { rounds } = await bank.makeRounds({ cats: ['kunnskap'], perRound: 6 }, { auto: false });
  const keys = rounds[0].questions.map(q => q.statKey);
  assert.ok(keys.every(Boolean), 'hvert spørsmål har en statKey');
  keys.forEach((k, i) => bank.recordResult(k, i, 5));   // 0/5, 1/5, … – stigende letthet
  // Sorteringen makeRounds bruker: høyest andel riktige først
  const est = (k) => bank.hitRate(k) ?? 0.55;
  const sorted = [...keys].sort((a, b) => est(b) - est(a));
  assert.equal(sorted[0], keys[keys.length - 1]);
});
