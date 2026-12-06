// Retting av svar: tekstsammenligning med toleranse for skrivefeil, avstand på kart og sortering.
// Rene funksjoner uten tilstand, slik at de kan testes for seg (test/answer.test.js).

// Gjør tekst sammenlignbar: små bokstaver, uten aksenter (é → e, å → a), uten «the/a/an» foran og uten tegnsetting
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/^(the|a|an)\s+/, '').replace(/[^a-z0-9æøå]+/g, ' ').trim();

// Redigeringsavstand der ombytte av to nabobokstaver («Olso») teller som én feil
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}

// Fyllord som kan stå foran svaret uten at det blir feil («det er Oslo», «byen Bergen»)
const FILLER = new Set(['det', 'er', 'den', 'de', 'en', 'et', 'ei', 'vi', 'jeg', 'tror', 'kanskje', 'svaret', 'byen', 'landet', 'mr', 'the', 'a', 'an', 'it', 'is']);

// Lengste svar som sammenlignes – lev() bruker minne ~ lengde², så et langt innlegg skal ikke kunne stoppe serveren
const MAX_ANSWER = 80;

// Hvor mange skrivefeil et fasitsvar tåler: ingen hvis det har tall, ellers etter lengde
const tolerance = (t) => /[0-9]/.test(t) ? 0 : t.length >= 12 ? 3 : t.length >= 8 ? 2 : t.length >= 4 ? 1 : 0;

// Skrivesvar: { answer, accept: [], deny: [] }. deny = andre gyldige svar som ligner (Irland når fasit er Island).
function autoCorrectText(q, value) {
  const raw = norm(String(value ?? '').slice(0, MAX_ANSWER * 2)).slice(0, MAX_ANSWER);
  if (!raw) return false;
  const targets = [q.answer, ...(q.accept || [])].map(norm).filter(Boolean);
  const words = new Set(targets.flatMap(t => t.split(' ')));
  const v = raw.split(' ').filter(w => !FILLER.has(w) || words.has(w)).join(' ') || raw;
  const deny = (q.deny || []).map(norm).filter(d => d && !targets.includes(d));
  if (deny.includes(v)) return false;
  const near = Math.min(Infinity, ...deny.map(d => lev(v, d)));
  return targets.some(t => {
    if (v === t || v.replace(/ /g, '') === t.replace(/ /g, '')) return true;
    const dist = lev(v, t);
    return dist <= tolerance(t) && dist < near;
  });
}

// Til TV-fasiten: 'exact' (helt likt), 'typo' (godtatt med skrivefeil), 'near' (feil, men nesten) eller null
function textVerdict(q, value) {
  const raw = norm(String(value ?? '').slice(0, MAX_ANSWER * 2)).slice(0, MAX_ANSWER);
  if (!raw) return null;
  const targets = [q.answer, ...(q.accept || [])].map(norm).filter(Boolean);
  if (!targets.length) return null;
  const words = new Set(targets.flatMap(t => t.split(' ')));
  const v = raw.split(' ').filter(w => !FILLER.has(w) || words.has(w)).join(' ') || raw;
  const same = (t) => v === t || v.replace(/ /g, '') === t.replace(/ /g, '');
  if (autoCorrectText(q, value)) return targets.some(same) ? 'exact' : 'typo';
  // «Nesten»: noen få bokstaver unna fasiten (men ikke et helt annet kort ord)
  return targets.some(t => t.length >= 4 && lev(v, t) <= Math.max(2, tolerance(t) + 1)) ? 'near' : null;
}

// Avstand mellom to punkter på jorda i km
function haversine([la1, lo1], [la2, lo2]) {
  const r = Math.PI / 180;
  const a = Math.sin((la2 - la1) * r / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin((lo2 - lo1) * r / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}

// Sortering: gyldig svar = hver indeks 0..n-1 nøyaktig én gang
const validOrder = (value, n) => Array.isArray(value) && value.length === n
  && value.every(x => Number.isInteger(Number(x)) && Number(x) >= 0 && Number(x) < n)
  && new Set(value.map(Number)).size === n;

// Sortering: andel par som står i riktig innbyrdes rekkefølge (1 = helt riktig). Ugyldig svar gir 0.
function orderFrac(q, value) {
  if (!q.items || !validOrder(value, q.items.length)) return 0;
  let ok = 0, tot = 0;
  for (let i = 0; i < value.length; i++) for (let j = i + 1; j < value.length; j++) {
    tot++; if (q.items[value[i]].value < q.items[value[j]].value) ok++;
  }
  return tot ? ok / tot : 0;
}

module.exports = { norm, lev, FILLER, MAX_ANSWER, tolerance, autoCorrectText, textVerdict, haversine, validOrder, orderFrac };
