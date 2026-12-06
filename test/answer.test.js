// Retting av svar: skrivefeil, fyllord, lignende svar (deny), tall, sortering og kartavstand
const test = require('node:test');
const assert = require('node:assert/strict');
const { norm, lev, autoCorrectText, textVerdict, tolerance, haversine, validOrder, orderFrac, MAX_ANSWER } = require('../lib/answer');

const Q = (answer, accept = [], deny = []) => ({ answer, accept, deny });
const ok = (q, v) => assert.equal(autoCorrectText(q, v), true, `«${v}» skal godtas for «${q.answer}»`);
const no = (q, v) => assert.equal(autoCorrectText(q, v), false, `«${v}» skal IKKE godtas for «${q.answer}»`);

test('norm: små bokstaver, uten aksenter og tegnsetting, æ/ø beholdes', () => {
  assert.equal(norm('  Zürich!! '), 'zurich');
  assert.equal(norm('The Beatles'), 'beatles');
  assert.equal(norm('Tromsø'), 'tromsø');
  assert.equal(norm('Ærø'), 'ærø');
  assert.equal(norm('Å'), 'a');                 // å blir a (NFKD) – derfor ingen svar på bare «Å»
  assert.equal(norm(null), '');
  assert.equal(norm(42), '42');
});

test('lev: ombytte av nabobokstaver teller som én feil', () => {
  assert.equal(lev('oslo', 'oslo'), 0);
  assert.equal(lev('olso', 'oslo'), 1);
  assert.equal(lev('osl', 'oslo'), 1);
  assert.equal(lev('', 'abc'), 3);
  assert.equal(lev('kitten', 'sitting'), 3);
});

test('tolerance: tall må være eksakte, lengre ord tåler flere feil', () => {
  assert.equal(tolerance('1905'), 0);
  assert.equal(tolerance('ole'), 0);
  assert.equal(tolerance('oslo'), 1);
  assert.equal(tolerance('trondheim'), 2);
  assert.equal(tolerance('liechtenstein'), 3);
});

test('skrivesvar: riktig, små skrivefeil og fyllord godtas', () => {
  const q = Q('Norge', ['Noreg']);
  ok(q, 'Norge'); ok(q, 'norge'); ok(q, 'Norg'); ok(q, 'Noreg'); ok(q, 'det er Norge'); ok(q, 'jeg tror norge');
  no(q, 'Sverige'); no(q, ''); no(q, '   '); no(q, null); no(q, undefined);
});

test('skrivesvar: mellomrom spiller ingen rolle', () => {
  ok(Q('New York'), 'newyork');
  ok(Q('Kuala Lumpur'), 'kualalumpur');
});

test('skrivesvar: et annet gyldig svar som ligner (deny) godtas ikke', () => {
  const island = Q('Island', [], ['Irland']);
  ok(island, 'Island'); ok(island, 'Islnad');
  no(island, 'Irland');
  // Like nær et annet svar som fasit → ikke godkjent
  no(Q('Mali', [], ['Bali']), 'Hali');
});

test('skrivesvar: deny som er lik fasit ignoreres', () => {
  ok(Q('Oslo', [], ['Oslo']), 'Oslo');
});

test('skrivesvar: tall må være helt riktige', () => {
  const q = Q('1905');
  ok(q, '1905'); ok(q, 'i 1905'.replace('i ', ''));
  no(q, '1906'); no(q, '1950');
});

test('skrivesvar: fyllord som er en del av svaret beholdes', () => {
  ok(Q('Det Norske Teatret'), 'Det Norske Teatret');
});

test('skrivesvar: kort fasit tåler ingen skrivefeil', () => {
  no(Q('Ole'), 'Ola');
  ok(Q('Ole'), 'ole');
});

test('skrivesvar: svært lange innlegg avkortes og stopper ikke serveren', () => {
  const huge = 'a'.repeat(1_000_000);
  const t = Date.now();
  assert.equal(autoCorrectText(Q('Norge'), huge), false);
  assert.ok(Date.now() - t < 500, 'skal være raskt');
  assert.ok(MAX_ANSWER <= 200);
});

test('skrivesvar: rare datatyper godtas ikke og krasjer ikke', () => {
  const q = Q('Oslo');
  for (const v of [{}, [], 123, true, () => 'Oslo', { toString: () => 'Oslo' }]) assert.doesNotThrow(() => autoCorrectText(q, v));
  ok(q, { toString: () => 'Oslo' });   // String() brukes – det er greit
  assert.equal(autoCorrectText({ answer: 'Oslo' }, 'Oslo'), true, 'accept/deny kan mangle');
});

test('haversine: Oslo–Bergen er ca. 305 km, samme punkt er 0', () => {
  const d = haversine([59.9139, 10.7522], [60.3913, 5.3221]);
  assert.ok(d > 295 && d < 315, String(d));
  assert.equal(haversine([10, 20], [10, 20]), 0);
});

test('validOrder: hver indeks nøyaktig én gang', () => {
  assert.equal(validOrder([2, 0, 1], 3), true);
  assert.equal(validOrder(['2', '0', '1'], 3), true);
  assert.equal(validOrder([0, 0, 1], 3), false);
  assert.equal(validOrder([0, 1], 3), false);
  assert.equal(validOrder([0, 1, 3], 3), false);
  assert.equal(validOrder([0.5, 1, 2], 3), false, 'desimaltall');
  assert.equal(validOrder([-1, 0, 1], 3), false);
  assert.equal(validOrder('012', 3), false);
  assert.equal(validOrder(null, 3), false);
});

test('orderFrac: andel par i riktig rekkefølge, ugyldig svar gir 0 i stedet for krasj', () => {
  const q = { items: [{ value: 30 }, { value: 10 }, { value: 20 }] };
  assert.equal(orderFrac(q, [1, 2, 0]), 1);
  assert.equal(orderFrac(q, [0, 2, 1]), 0);
  assert.equal(Math.round(orderFrac(q, [1, 0, 2]) * 3), 2);
  assert.equal(orderFrac(q, [0.5, 1, 2]), 0);
  assert.equal(orderFrac(q, [7, 8, 9]), 0);
  assert.equal(orderFrac({}, [0]), 0);
});

test('textVerdict: helt likt, godtatt skrivefeil og «så nære» til TV-fasiten', () => {
  const q = Q('Island', [], ['Irland']);
  assert.equal(textVerdict(q, 'island'), 'exact');
  assert.equal(textVerdict(q, 'Isand'), 'typo');
  assert.equal(textVerdict(q, 'Irland'), 'near');
  assert.equal(textVerdict(q, 'Norge'), null);
  assert.equal(textVerdict(q, ''), null);
  assert.equal(textVerdict(Q('Beyoncé'), 'Bejonse'), 'near');
});
