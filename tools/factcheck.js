// Faktasjekk: trekker tilfeldige spørsmål per kategori til en Markdown-liste for gjennomgang.
// Historikken (played.json) røres ikke – spørsmålene trekkes med en midlertidig datamappe.
//
//   node tools/factcheck.js                 – 20 spørsmål fra hver kategori (quiz og Bløff)
//   node tools/factcheck.js --n 10 --cats kunst,sport
//
// Rapport: tools/out/faktasjekk-<tid>.md (mappa er i .gitignore). Kryss av [x] for det som er sjekket,
// og skriv rettelser rett i lista.
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.QUIZ_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'partyquiz-fakta-'));
const bank = require('../bank');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const N = Number(arg('n', 20));
const only = arg('cats', '') ? arg('cats').split(',') : null;

const answerOf = (q) => {
  if (q.choices) return q.choices[q.correct];
  if (q.items) return [...q.items].sort((a, b) => a.value - b.value).map(x => `${x.text} (${x.value})`).join(' → ');
  if (q.mode === 'map') return q.answer || q.location?.join(', ');
  return q.answerText || q.answer;
};
const mediaOf = (q) => !q.media ? '' : typeof q.media === 'string' ? q.media : q.media.src || q.media.id || q.media.uri || q.media.kind || '';

(async () => {
  const cats = ['quiz', 'bloff'].flatMap(g => bank.categoryList(g)).filter(c => !only || only.includes(c.id));
  const out = [`# Faktasjekk ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`, '',
    `${N} tilfeldige spørsmål per kategori. Sjekk fasit (og «Visste du?») mot en kilde, kryss av, og skriv rettelser i innholdsfilene under tools/content/.`, ''];
  for (const c of cats) {
    const { rounds, notes } = await bank.makeRounds({ cats: [c.id], perRound: N }, { auto: true, spotifyOk: false, mix: false, lightning: false });
    const qs = rounds.flatMap(r => r.questions);
    out.push(`## ${c.icon || ''} ${c.name} (${qs.length})`, '');
    if (notes.length) out.push(`> ${notes.join(' · ')}`, '');
    for (const q of qs) {
      const alts = q.choices ? ` — alternativer: ${q.choices.join(' / ')}` : '';
      out.push(`- [ ] **${String(q.text).replace(/\n/g, ' ')}** → ${answerOf(q)}${alts}${q.fact ? ` — 💡 ${q.fact}` : ''}${mediaOf(q) ? ` — media: ${mediaOf(q)}` : ''}`);
    }
    out.push('');
  }
  const dir = path.join(__dirname, 'out');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `faktasjekk-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.md`);
  fs.writeFileSync(file, out.join('\n'));
  console.log(`${cats.length} kategorier → ${path.relative(process.cwd(), file)}`);
})();
