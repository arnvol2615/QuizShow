// Hvor mange ganger kan hver kategori spilles før et spørsmål kommer igjen? Spiller kategorien runde for runde
// (5 spørsmål, autopilot, uten Spotify) med tom historikk i en egen mappe – played.json røres ikke.
//   node tools/repeats.js [--per 5] [--max 200]
//   node tools/repeats.js --games 40 [--cats 6] [--real]   – hele spill (tilfeldige kategorier), andel spørsmål som er sett før;
//        --real starter fra en KOPI av played.json (selve fila røres ikke), --bloff spiller Bløff-kategoriene
const fs = require('fs'), os = require('os'), path = require('path');
process.env.QUIZ_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'partyquiz-repeats-'));
if (process.argv.includes('--real')) {   // start fra en kopi av den ekte historikken
  const src = require('path').join(__dirname, '..', 'played.json');
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(process.env.QUIZ_DATA_DIR, 'played.json'));
}
const bank = require('../bank');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const PER = arg('per', 5), MAX = arg('max', 200);
// Nøkkel: raden spørsmålet er laget fra (statKey), så samme person/merke med andre gale alternativer regnes som gjentakelse.
// Sorteringsspørsmål bruker flere rader – der er settet av elementer nøkkelen. Faste spørsmål uten rad: tekst + media.
const keyOf = (q) => q.mode === 'order' ? JSON.stringify((q.items || []).map(i => i.text).sort()) : q.statKey || JSON.stringify([q.text, q.media || null]);
async function games(n) {
  const all = bank.loadBank().filter(c => process.argv.includes('--bloff') ? c.game === 'bloff' : c.game !== 'bloff');
  const k = Math.min(all.length, arg('cats', 6));
  const seen = new Set(), perGame = [];
  for (let g = 0; g < n; g++) {
    const cats = [...all].sort(() => Math.random() - 0.5).slice(0, k).map(c => c.id);
    const { rounds } = await bank.makeRounds({ cats, perRound: PER }, { auto: true, spotifyOk: false, mix: false, lightning: false });
    let qs = 0, rep = 0;
    for (const r of rounds) for (const q of r.questions) { const key = r.name + '|' + keyOf(q); if (seen.has(key)) rep++; seen.add(key); qs++; }
    perGame.push([qs, rep]);
    await new Promise(r => setTimeout(r, 2));
  }
  const win = (a, b) => { const x = perGame.slice(a, b); const q = x.reduce((s, y) => s + y[0], 0), r = x.reduce((s, y) => s + y[1], 0); return `${(100 * r / Math.max(1, q)).toFixed(1)} % (${r}/${q})`; };
  for (let a = 0; a < n; a += 10) console.log(`Spill ${a + 1}–${Math.min(n, a + 10)}: gjentatte spørsmål ${win(a, a + 10)}`);
  console.log(`Totalt ${n} spill: ${win(0, n)}`);
}

(async () => {
  if (arg('games', 0)) { await games(arg('games', 0)); fs.rmSync(process.env.QUIZ_DATA_DIR, { recursive: true, force: true }); return; }
  const rows = [];
  for (const cat of bank.loadBank()) {
    const seen = new Set(); let plays = 0, firstRepeat = null, qs = 0;
    for (; plays < MAX && firstRepeat == null; plays++) {
      const { rounds } = await bank.makeRounds({ cats: [cat.id], perRound: PER }, { auto: true, spotifyOk: false, mix: false, lightning: false });
      const list = rounds[0]?.questions || [];
      if (!list.length) break;
      for (const q of list) { const k = keyOf(q); if (seen.has(k) && firstRepeat == null) firstRepeat = plays + 1; seen.add(k); qs++; }
      await new Promise(r => setTimeout(r, 2));   // ulike tidsstempler i historikken
    }
    rows.push([cat.name + (cat.game === 'bloff' ? ' (Bløff)' : ''), seen.size, firstRepeat ?? `>${MAX}`]);
  }
  rows.sort((a, b) => (parseInt(a[2]) || 1e9) - (parseInt(b[2]) || 1e9));
  console.log('Kategori'.padEnd(26), 'Unike'.padStart(6), ' Første gjentakelse i runde nr.');
  for (const [n, u, f] of rows) console.log(n.padEnd(26), String(u).padStart(6), ' ', f);
  fs.rmSync(process.env.QUIZ_DATA_DIR, { recursive: true, force: true });
})();
