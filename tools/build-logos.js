// Finner en fri logo (Wikimedia Commons) for hvert merke i content/brands.js -> tools/out/logos.json
// Kjør: node tools/build-logos.js   (bare merker som mangler i logos.json slås opp; slett fila for å starte på nytt)
// Logoer som bare finnes som «non-free» på engelsk Wikipedia hoppes over – de kan ikke hentes fra Commons.
const fs = require('fs');
const path = require('path');
const { api, fileInfo, searchFiles, sleep } = require('./wiki');
const { brands } = require('./content/brands');

const OUT = path.join(__dirname, 'out', 'logos.json');
const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

(async () => {
  const cache = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
  // Filnavnet må inneholde merkenavnet – ellers får vi andre merkers logoer eller generiske ikoner fra artikkelen
  const hasName = (b, f) => norm(f.replace(/^File:/, '')).includes(norm(b.name));
  for (const b of brands) {
    if (b.wiki in cache && (cache[b.wiki] === null ? !process.argv.includes('--retry') : hasName(b, cache[b.wiki].file))) continue;
    const [lang, title] = b.wiki.startsWith('no:') ? ['no', b.wiki.slice(3)] : ['en', b.wiki];
    const j = await api(`${lang}.wikipedia.org`, { action: 'query', prop: 'images|pageimages', piprop: 'name', imlimit: '200', redirects: '1', titles: title });
    const page = j.query.pages?.[0] || {};
    const files = (page.images || []).map(i => i.title);
    const n = norm(b.name);
    // Rangering: logo-fil med merkenavnet > annen logo-fil > artikkelens hovedbilde hvis det er en logo
    const score = (f) => {
      const k = norm(f);
      if (!/logo|wordmark|emblem|badge/i.test(f) || !hasName(b, f) || /^File:Emblem-/i.test(f)) return 0;
      if (/commons-logo|wiki|edit|icon|flag|portal|symbol_support|question_book|ambox|disambig|crystal|nuvola|folder|padlock|lock-|text_document|stock|chart|map/i.test(f)) return 0;
      let s = 1;
      if (k.includes(n)) s += 2;
      if (page.pageimage && f.endsWith(page.pageimage.replace(/_/g, ' '))) s += 1;
      if (/\.svg$/i.test(f)) s += 1;
      if (/old|former|19\d\d|20[01]\d|history|historic|vintage/i.test(f)) s -= 1;
      return s;
    };
    const ranked = files.map(f => [f, score(f)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).map(x => x[0]);
    let found = null;
    if (ranked.length) {
      const info = await fileInfo(ranked.slice(0, 8), 640);   // bare filer som ligger på Commons (frie) får svar
      const f = ranked.find(x => info[x]);
      if (f) found = { file: f, url: info[f].thumb || info[f].url };
    }
    // Reserve: søk på Commons etter «<merke> logo»
    if (!found) {
      const hits = (await searchFiles(`${b.name} logo`, 15)).filter(f => hasName(b, f) && /logo|wordmark/i.test(f) && !/old|former|history|vintage|\b1[89]\d\d\b/i.test(f));
      if (hits.length) {
        const info = await fileInfo(hits.slice(0, 5), 640);
        const f = hits.find(x => info[x]);
        if (f) found = { file: f, url: info[f].thumb || info[f].url, search: true };
      }
    }
    cache[b.wiki] = found;
    console.log(`${found ? '✓' : '–'} ${b.name.padEnd(16)} ${found ? found.file : '(ingen fri logo)'}`);
    fs.writeFileSync(OUT, JSON.stringify(cache, null, 1));
    await sleep(150);
  }
  const ok = brands.filter(b => cache[b.wiki]).length;
  console.log(`\n${ok} av ${brands.length} merker har fri logo`);
})();
