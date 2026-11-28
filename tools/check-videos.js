// Sjekker YouTube-id-er via oEmbed: finnes videoen, kan den bygges inn, og stemmer tittelen?
const fs = require('fs'), path = require('path');
const videos = require('./content/videos');
const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ');
(async () => {
  const out = [];
  for (const v of videos) {
    const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + v.id));
    let status = 'feil ' + r.status, title = '';
    if (r.ok) { const j = await r.json(); title = j.title; status = norm(title).includes(norm(v.title).split(' ').filter(w => w.length > 2)[0] || '') ? 'ok' : 'tittel?'; }
    out.push({ ...v, ytTitle: title, status });
    console.log(status.padEnd(8), v.id, '|', v.artist, '-', v.title, '|', title);
  }
  fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, 'out', 'videos.json'), JSON.stringify(out, null, 1));
})();
