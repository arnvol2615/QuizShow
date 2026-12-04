// Lager omriss av land som SVG (public/outlines/*.svg) til «Omriss av land».
// Kilde: Natural Earth 1:50m (offentlig eiendom), lastes ned én gang til tools/out/.
// Kjør: node tools/build-outlines.js (etter build-countries.js), deretter node tools/build-bank.js
const fs = require('fs');
const path = require('path');

const SRC = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson';
const CACHE = path.join(__dirname, 'out', 'ne_50m_countries.geojson');
const OUT = path.join(__dirname, '..', 'public', 'outlines');
const countries = JSON.parse(fs.readFileSync(path.join(__dirname, 'out', 'countries.json'), 'utf8'));

// Navn i countries.json (engelsk fra Wikidata) → navn i Natural Earth der de er ulike
const ALIAS = {
  'the People\'s Republic of China': 'China', 'the United States': 'United States of America', 'the United Kingdom': 'United Kingdom',
  'the Czech Republic': 'Czechia', 'Serbia': 'Republic of Serbia', 'Côte d\'Ivoire': 'Ivory Coast', 'Tanzania': 'United Republic of Tanzania', 'the Republic of China': 'Taiwan',
};
// For små til å bli et gjenkjennelig omriss i 1:50m
const SKIP = new Set(['Monaco', 'Malta', 'Singapore']);
const strip = (s) => s.replace(/^the /, '');
const slug = (s) => strip(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Ring-areal (grader², grovt – bare til å sammenligne biter av samme land)
const ringArea = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(a / 2); };
const bbox = (r) => r.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);

// Hoveddelen av landet + øyer i nærheten. Fjerne biter (Alaska, Svalbard, Fransk Guyana …) tas bort.
function mainland(feature) {
  const g = feature.geometry;
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  const main = polys.reduce((a, p) => ringArea(p[0]) > ringArea(a[0]) ? p : a);
  const mb = bbox(main[0]);
  const padX = Math.max(2, (mb[2] - mb[0]) * 0.25), padY = Math.max(2, (mb[3] - mb[1]) * 0.25);
  const near = (b) => b[2] >= mb[0] - padX && b[0] <= mb[2] + padX && b[3] >= mb[1] - padY && b[1] <= mb[3] + padY;
  return polys.filter(p => near(bbox(p[0])));
}
function outline(feature) {
  const keep = mainland(feature);
  // Enkel projeksjon: lengdegrader krympes med cos(midtbredde), så formen ikke strekkes
  const all = keep.flatMap(p => p[0]);
  const b = bbox(all);
  const k = Math.cos(((b[1] + b[3]) / 2) * Math.PI / 180);
  const w = (b[2] - b[0]) * k, h = b[3] - b[1];
  const S = 1000 / Math.max(w, h), pad = 20;
  const W = Math.round(w * S + pad * 2), H = Math.round(h * S + pad * 2);
  const pt = ([x, y]) => `${((x - b[0]) * k * S + pad).toFixed(1)},${((b[3] - y) * S + pad).toFixed(1)}`;
  const d = keep.map(p => p.map(r => 'M' + r.map(pt).join('L') + 'Z').join('')).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><path d="${d}" fill="#f2f5fa" stroke="#9fb3cc" stroke-width="2" fill-rule="evenodd" stroke-linejoin="round"/></svg>\n`;
}

(async () => {
  if (!fs.existsSync(CACHE)) {
    console.log('Laster ned Natural Earth …');
    const r = await fetch(SRC);
    if (!r.ok) throw new Error('Nedlasting feilet: ' + r.status);
    fs.writeFileSync(CACHE, Buffer.from(await r.arrayBuffer()));
  }
  const geo = JSON.parse(fs.readFileSync(CACHE, 'utf8'));
  const byName = new Map();
  // ADMIN først – ellers kan f.eks. «US Minor Outlying Islands» (SOVEREIGNT = USA) ta plassen til USA
  for (const key of ['ADMIN', 'NAME', 'NAME_EN']) for (const f of geo.features) { const n = f.properties[key]; if (n && !byName.has(n)) byName.set(n, f); }
  fs.mkdirSync(OUT, { recursive: true });
  const index = {}, extents = {}, missing = [];
  for (const c of countries) {
    const f = byName.get(ALIAS[c.en] || strip(c.en));
    if (!f) { missing.push(c.en); continue; }
    // Ytterpunkter (grader) for «finurlig geografi» – hele landet slik Natural Earth har det.
    // Land med fjerne territorier (Svalbard, Kanariøyene …) holdes utenfor spørsmålene i build-bank.js.
    const g = f.geometry, polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    const [w, s, e, n] = bbox(polys.flatMap(p => p[0]));
    extents[c.en] = { n: +n.toFixed(2), s: +s.toFixed(2), e: +e.toFixed(2), w: +w.toFixed(2) };
    if (SKIP.has(c.en)) continue;
    const file = slug(c.en) + '.svg';
    fs.writeFileSync(path.join(OUT, file), outline(f));
    index[c.en] = '/outlines/' + file;
  }
  fs.writeFileSync(path.join(__dirname, 'out', 'outlines.json'), JSON.stringify(index, null, 1));
  fs.writeFileSync(path.join(__dirname, 'out', 'extents.json'), JSON.stringify(extents, null, 1));
  console.log(`Omriss: ${Object.keys(index).length} land${missing.length ? ' – mangler: ' + missing.join(', ') : ''}`);
})().catch(e => { console.error(e.message); process.exit(1); });
