// Finner logoer UTEN merkenavnet (bare symbolet) for logo-spørsmålene: «Hvilket merke er dette?» blir for lett
// når navnet står i logoen. For hvert merke i content/brands.js samles kandidater fra Wikipedia-artikkelen og
// Commons-kategorien «<merke> logos» (bare frie filer), småbilder lastes ned, og Windows-OCR leser hvor mye tekst hver kandidat har.
//
//   node tools/build-symbols.js            – slår opp merker som mangler i tools/out/symbols.json
//   node tools/build-symbols.js --ocr      – kjører bare OCR på nytt
//   node tools/build-symbols.js --current  – tar med logoene build-logos.js allerede fant (ingen API-kall, bare nedlasting)
//   node tools/build-symbols.js --guesses  – prøver kjente filnavn fra content/symbol-guesses.js (få, samlede API-kall)
//   node tools/build-symbols.js --sheet    – lager tools/out/symbols.html (kontaktark for øyekontroll)
//
// Resultatet velges for hånd i content/brands.js (symbols: { merke: 'File:…' }) etter øyekontroll –
// OCR finner ikke all stilisert tekst, så ingen fil tas i bruk uten at et menneske har sett den.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { api, fileInfo, sleep } = require('./wiki');
const { brands } = require('./content/brands');

const OUT = path.join(__dirname, 'out', 'symbols.json');
const IMG = path.join(__dirname, 'out', 'symbols');
const UA = 'PartyquizBankBuilder/1.0 (private home quiz)';
const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const slug = (s) => norm(s) || 'x';

// Tekst i filnavnet som tyder på at fila ER navnet (ordmerke) – eller ikke er en logo i det hele tatt
const WORDY = /wordmark|logotype|text|word|lettering|typeface|font|signature|slogan|banner/i;
const JUNK = /commons-logo|wiki|edit-|ambox|disambig|question_book|crystal|nuvola|folder|padlock|portal|flag_of|map|chart|stock|locator|\.jpe?g$|\.gif$|\.tiff?$|\.pdf$|\.webp$/i;
const SYMBOLY = /emblem|symbol|icon|badge|mark|star|carlogo|roundel|crest|swoosh|bird|shell|apple|logo_?\(?symbol|monogram|glyph|bug|isotype|picto/i;
const OLD = /\bold\b|former|history|historic|vintage|\b1[89]\d\d\b|\b20[01]\d\b/i;

// Commons-søk er sterkt begrenset (rundt 30 s per kall), så vi bruker bare vanlige oppslag:
// bildene i Wikipedia-artikkelen (50 artikler per kall) og Commons-kategorien «<merke> logos».
async function articleImages(list) {
  const out = {};
  for (const lang of ['en', 'no']) {
    const mine = list.filter(b => b.wiki.startsWith('no:') === (lang === 'no'));
    for (let i = 0; i < mine.length; i += 50) {
      const part = mine.slice(i, i + 50), titles = part.map(b => lang === 'no' ? b.wiki.slice(3) : b.wiki);
      const j = await api(`${lang}.wikipedia.org`, { action: 'query', prop: 'images', imlimit: '500', redirects: '1', titles: titles.join('|') });
      const back = {};
      for (const n of j.query.normalized || []) back[n.to] = n.from;
      for (const r of j.query.redirects || []) back[r.to] = back[r.from] || r.from;
      for (const pg of j.query.pages || []) { const t = back[pg.title] || pg.title; const b = part[titles.indexOf(t)]; if (b) out[b.name] = (pg.images || []).map(x => x.title); }
      await sleep(200);
    }
  }
  return out;
}

async function candidates(b, artImgs) {
  const n = norm(b.name);
  const has = (f) => norm(f.replace(/^File:/, '')).includes(n);
  const set = new Map();
  const add = (f, src) => { if (!JUNK.test(f) && !WORDY.test(f) && /.(svg|png)$/i.test(f) && !set.has(f)) set.set(f, src); };
  for (const f of artImgs || []) if (has(f) && /logo|emblem|symbol|icon|badge|mark|star|crest/i.test(f)) add(f, 'artikkel');
  for (const cat of [`Category:${b.name} logos`, `Category:Logos of ${b.name}`]) {
    const j = await api('commons.wikimedia.org', { action: 'query', list: 'categorymembers', cmtitle: cat, cmtype: 'file', cmlimit: '200' });
    for (const m of j.query?.categorymembers || []) if (has(m.title) || SYMBOLY.test(m.title)) add(m.title, 'kategori');
    await sleep(100);
  }
  const score = (f) => (SYMBOLY.test(f) ? 3 : 0) + (/.svg$/i.test(f) ? 1 : 0) - (OLD.test(f) ? 3 : 0) + (set.get(f) === 'artikkel' ? 1 : 0) + (has(f) ? 1 : 0);
  const ranked = [...set.keys()].sort((a, c) => score(c) - score(a)).slice(0, 9);
  if (!ranked.length) return [];
  const info = await fileInfo(ranked, 250);
  return ranked.filter(f => info[f]).map(f => ({ file: f, url: info[f].url, thumb: info[f].thumb }));
}

async function download(url, file) {
  for (let a = 0; a < 5; a++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA } });
    if (r.ok) { fs.writeFileSync(file, Buffer.from(await r.arrayBuffer())); return true; }
    await sleep(2000 * (a + 1));
  }
  return false;
}

// Windows.Media.Ocr på alle småbildene i én PowerShell-kjøring -> { 'merke/0.png': 'tekst' }
function ocrAll() {
  const ps = path.join(__dirname, 'ocr.ps1');
  const out = execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps, IMG], { encoding: 'utf8', maxBuffer: 64 << 20 });
  const res = {};
  for (const line of out.split(/\r?\n/)) { const [k, ...t] = line.split('\t'); if (k) res[k] = t.join('\t').trim(); }
  return res;
}

function sheet(cache) {
  const cell = (b, c, i) => `<figure class="${c.letters > 1 ? 'txt' : 'ok'}"><img src="symbols/${slug(b)}/${i}.png"><figcaption>${b} #${i}<br><small>${(c.ocr || '').slice(0, 30)}</small></figcaption></figure>`;
  const rows = Object.entries(cache).filter(([, v]) => v?.length).map(([b, v]) => `<section><h3>${b}</h3>${v.map((c, i) => cell(b, c, i)).join('')}</section>`);
  fs.writeFileSync(path.join(__dirname, 'out', 'symbols.html'), `<!doctype html><meta charset="utf-8"><style>
body{font:12px sans-serif;margin:8px;background:#ddd}section{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin:0 0 6px}
h3{width:110px;margin:0;font-size:12px}figure{margin:0;background:#fff;width:110px;text-align:center;border:3px solid #6c6}
figure.txt{border-color:#d55}img{width:100px;height:70px;object-fit:contain}figcaption{font-size:10px}</style>${rows.join('')}`);
}

(async () => {
  const cache = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
  if (process.argv.includes('--current')) {
    // Commons-API-et strupes hardt (opptil et minutt per kall): bruk logoene vi allerede har, og hent bare bildene
    const logos = JSON.parse(fs.readFileSync(path.join(__dirname, 'out', 'logos.json'), 'utf8'));
    for (const b of brands) {
      const l = logos[b.wiki];
      if (!l) continue;
      const list = cache[b.name] ||= [];
      if (list.some(c => c.file === l.file)) continue;
      const i = list.length;
      fs.mkdirSync(path.join(IMG, slug(b.name)), { recursive: true });
      list.push({ file: l.file, url: l.url, thumb: l.url, current: true, ok: await download(l.url, path.join(IMG, slug(b.name), `${i}.png`)) });
      await sleep(50);
    }
    fs.writeFileSync(OUT, JSON.stringify(cache, null, 1));
  } else if (process.argv.includes('--guesses')) {
    const guesses = require('./content/symbol-guesses');
    const all = Object.values(guesses).flat();
    const info = await fileInfo(all, 250);   // 40 filer per kall – filer som ikke finnes får ikke svar
    for (const [name, files] of Object.entries(guesses)) {
      const list = cache[name] ||= [];
      for (const f of files) {
        if (!info[f] || list.some(c => c.file === f)) continue;
        const i = list.length;
        fs.mkdirSync(path.join(IMG, slug(name)), { recursive: true });
        list.push({ file: f, url: info[f].url, thumb: info[f].thumb, guess: true, ok: await download(info[f].thumb || info[f].url, path.join(IMG, slug(name), `${i}.png`)) });
        console.log('✓', name, f);
        await sleep(50);
      }
    }
    fs.writeFileSync(OUT, JSON.stringify(cache, null, 1));
  } else if (!process.argv.includes('--ocr') && !process.argv.includes('--sheet')) {
    const todo = brands.filter(b => !(b.name in cache));
    const imgs = await articleImages(todo);
    for (const b of todo) {
      try {
        const list = await candidates(b, imgs[b.name]);
        fs.mkdirSync(path.join(IMG, slug(b.name)), { recursive: true });
        for (const [i, c] of list.entries()) { c.ok = await download(c.thumb || c.url, path.join(IMG, slug(b.name), `${i}.png`)); await sleep(100); }
        cache[b.name] = list;
        console.log(`${list.length ? '✓' : '–'} ${b.name.padEnd(18)} ${list.length} kandidater`);
      } catch (e) { console.log(`! ${b.name}: ${e.message}`); }
      fs.writeFileSync(OUT, JSON.stringify(cache, null, 1));
    }
  }
  if (!process.argv.includes('--sheet')) {
    const ocr = ocrAll();
    for (const [b, list] of Object.entries(cache)) (list || []).forEach((c, i) => {
      c.ocr = ocr[`${slug(b)}/${i}.png`] ?? null;
      c.letters = (c.ocr || '').replace(/[^\p{L}]/gu, '').length;
    });
    fs.writeFileSync(OUT, JSON.stringify(cache, null, 1));
  }
  sheet(cache);
  const clean = Object.values(cache).filter(v => v?.some(c => c.ok && c.letters <= 1)).length;
  console.log(`\n${clean} av ${Object.keys(cache).length} merker har minst én kandidat uten lesbar tekst`);
})();
