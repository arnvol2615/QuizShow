// Henter flagg (PNG-utgave av Commons-SVG) og nasjonalsang (lydfil fra Wikipedia-artikkelen) for hvert land.
// Kjør: node tools/build-countries.js  -> skriver tools/out/countries.json
const fs = require('fs');
const path = require('path');
const countries = require('./countries');
const { fileInfo, pageAudio, sleep } = require('./wiki');

(async () => {
  const flagFiles = countries.map(c => `File:Flag of ${c.en}.svg`);
  const flags = await fileInfo(flagFiles, 640);
  const out = [];
  let prev = {}; try { for (const p of JSON.parse(fs.readFileSync(path.join(__dirname, 'out', 'countries.json'), 'utf8'))) prev[p.name] = p; } catch {}
  for (const c of countries) {
    if (prev[c.name]?.anthem && prev[c.name]?.flag) { out.push({ ...c, ...prev[c.name], ...c }); continue; }
    const f = flags[`File:Flag of ${c.en}.svg`];
    let anthem = null, anthemFile = null;
    try {
      const { page, files } = await pageAudio(`National anthem of ${c.en.replace(/^the /, '')}`);
      // Foretrekk instrumentale innspillinger (US Navy Band o.l.) i nettleservennlige formater
      const score = (t) => (/navy|band|instrumental|military|orchestra/i.test(t) ? 4 : 0) + (/\.(ogg|oga|mp3|opus)$/i.test(t) ? 2 : 0) - (/vocal|choir|sung|lyrics/i.test(t) ? 1 : 0) - (/former|old|1[89]\d\d/i.test(t) ? 3 : 0);
      const best = files.sort((a, b) => score(b) - score(a))[0];
      if (best) {
        const info = (await fileInfo([best]))[best];
        if (info && /audio|ogg/.test(info.mime)) { anthem = info.url; anthemFile = best; }
      }
      c.anthemPage = page;
    } catch (e) { console.error(c.name, e.message); }
    out.push({ ...c, flag: f?.thumb || null, anthem, anthemFile });
    console.log(`${c.name.padEnd(16)} flagg:${f ? '✓' : '✗'}  sang:${anthem ? '✓ ' + anthemFile : '✗'}`);
    await sleep(1200);
  }
  fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, 'out', 'countries.json'), JSON.stringify(out, null, 1));
})();
