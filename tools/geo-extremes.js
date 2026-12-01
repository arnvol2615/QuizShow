// Lager «finurlig geografi»-spørsmål av typen «hvilket lands nordligste punkt ligger lengst sør?»
// Data: tools/out/countries.json (hovedsteder) og tools/out/extents.json (ytterpunkter fra build-outlines.js).
// Fast frø, så spørsmålene ikke endrer seg hver gang banken bygges.

// Land der Natural Earth tar med fjerne territorier (Svalbard, Kanariøyene, Galápagos …),
// krysser datolinja eller har omstridte grenser – her blir «ytterpunktet» et diskusjonstema, ikke et quizsvar.
const SKIP_EXTENTS = new Set(['Norway', 'the United States', 'France', 'the Netherlands', 'Portugal', 'Spain', 'Ecuador', 'Chile', 'Colombia',
  'New Zealand', 'Russia', 'India', 'Pakistan', "the People's Republic of China", 'Morocco', 'Serbia', 'Ukraine', 'the United Kingdom', 'Denmark',
  'South Africa', 'Australia', 'Japan', 'Venezuela']);   // fjerne småøyer (Prince Edward, Macquarie, Okinotorishima, Isla de Aves)

function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }

const fmtLat = (v) => Math.abs(v) < 0.05 ? 'ved ekvator' : `${Math.abs(v).toFixed(1).replace('.', ',')}° ${v >= 0 ? 'N' : 'S'}`;
const fmtLon = (v) => `${Math.abs(v).toFixed(1).replace('.', ',')}° ${v >= 0 ? 'Ø' : 'V'}`;

// Spørsmålstyper: hvilket tall som avgjør, om høyest eller lavest vinner, hvor stor margin som kreves (grader),
// og win = alle alternativene ligger innenfor så mange grader av hverandre – da blir det finurlig, ikke opplagt
const TYPES = [
  { text: 'Hvilket av disse landene strekker seg lengst nord?', of: 'land', v: (e) => e.n, best: 'max', fmt: fmtLat, margin: 1, win: 12 },
  { text: 'Hvilket av disse landenes nordligste punkt ligger lengst sør?', of: 'land', v: (e) => e.n, best: 'min', fmt: fmtLat, margin: 1, win: 12 },
  { text: 'Hvilket av disse landene strekker seg lengst sør?', of: 'land', v: (e) => e.s, best: 'min', fmt: fmtLat, margin: 1, win: 12 },
  { text: 'Hvilket av disse landenes sørligste punkt ligger lengst nord?', of: 'land', v: (e) => e.s, best: 'max', fmt: fmtLat, margin: 1, win: 12 },
  { text: 'Hvilket av disse landene strekker seg lengst øst?', of: 'land', v: (e) => e.e, best: 'max', fmt: fmtLon, margin: 1, win: 15 },
  { text: 'Hvilket av disse landene strekker seg lengst vest?', of: 'land', v: (e) => e.w, best: 'min', fmt: fmtLon, margin: 1, win: 15 },
  { text: 'Hvilken av disse hovedstedene ligger lengst nord?', of: 'hovedstad', v: (c) => c.lat, best: 'max', fmt: fmtLat, margin: 0.4, win: 7 },
  { text: 'Hvilken av disse hovedstedene ligger lengst sør?', of: 'hovedstad', v: (c) => c.lat, best: 'min', fmt: fmtLat, margin: 0.4, win: 7 },
  { text: 'Hvilken av disse hovedstedene ligger lengst øst?', of: 'hovedstad', v: (c) => c.lon, best: 'max', fmt: fmtLon, margin: 0.4, win: 10 },
  { text: 'Hvilken av disse hovedstedene ligger lengst vest?', of: 'hovedstad', v: (c) => c.lon, best: 'min', fmt: fmtLon, margin: 0.4, win: 10 },
];

function geoExtremes(countries, extents, perType = 10) {
  const rand = rng(20261201);
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const out = [];
  for (const T of TYPES) {
    // Kandidater: land med pålitelige ytterpunkter, eller hovedsteder med koordinater
    const pool = countries.filter(c => T.of === 'land' ? extents[c.en] && !SKIP_EXTENTS.has(c.en) : c.lat != null)
      .map(c => ({ c, label: T.of === 'land' ? c.name : c.capital, val: T.v(T.of === 'land' ? extents[c.en] : c) }));
    const seen = new Set();
    for (let tries = 0; out.filter(q => q._type === T.text).length < perType && tries < 400; tries++) {
      // Et tilfeldig utgangspunkt, og tre andre som ligger nær det (fra hele verden) – f.eks. Roma mot New York
      const anchor = pool[Math.floor(rand() * pool.length)];
      const cands = [anchor, ...shuffle(pool.filter(p => p !== anchor && Math.abs(p.val - anchor.val) <= T.win)).slice(0, 3)];
      if (cands.length < 4) continue;
      const sorted = [...cands].sort((a, b) => T.best === 'max' ? b.val - a.val : a.val - b.val);
      if (Math.abs(sorted[0].val - sorted[1].val) < T.margin) continue;   // for jevnt – kunne blitt omstridt
      const key = cands.map(p => p.label).sort().join('|');
      if (seen.has(key)) continue;
      seen.add(key);
      const choices = cands.map(p => p.label);
      out.push({
        _type: T.text, text: T.text, choices, correct: choices.indexOf(sorted[0].label),
        answer: `${sorted[0].label} (${T.fmt(sorted[0].val)})\nSå følger ${sorted.slice(1).map(p => `${p.label} ${T.fmt(p.val)}`).join(' · ')}`,   // linje 2 vises med liten skrift
      });
    }
  }
  return out.map(({ _type, ...q }) => q);
}
module.exports = { geoExtremes };
