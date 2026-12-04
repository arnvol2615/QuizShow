// Slår opp låtene i tools/content/genres.js på Spotify og skriver tools/content/genres.json
// (bare spor som finnes og kan spilles på kontoen). Bruker spotify-token.json – start serveren og åpne TV-siden hvis den er utløpt.
// Kjør: node tools/find-genres.js, deretter node tools/build-bank.js
const fs = require('fs');
const path = require('path');
const { genres } = require('./content/genres');

const token = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'spotify-token.json'), 'utf8'));
if (!token.access || Date.now() > token.expiresAt) { console.error('Spotify-tokenet er utløpt – start serveren og åpne TV-siden, så fornyes det.'); process.exit(1); }

const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const bare = (name) => name.replace(/\s*[\(\[][^\)\]]*[\)\]]/g, '').replace(/\s+-\s+.*$/, '').trim();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function search(q) {
  for (let tries = 0; tries < 3; tries++) {
    const r = await fetch('https://api.spotify.com/v1/search?' + new URLSearchParams({ q, type: 'track', limit: '10', market: 'from_token' }), { headers: { Authorization: 'Bearer ' + token.access } });
    if (r.status === 429) {
      // Spotify begrenser kall per app. Kort pause er ok – ved lang pause avbryter vi (ellers blir TV-avspillingen også sperret lenger)
      const wait = Number(r.headers.get('retry-after')) || 2;
      if (wait > 30) throw new Error(`Spotify ber om pause i ${Math.round(wait / 60)} min – prøv igjen senere`);
      await sleep(wait * 1000); continue;
    }
    if (!r.ok) throw new Error('Spotify ' + r.status);
    return (await r.json()).tracks?.items || [];
  }
  return [];
}
const sameTitle = (a, b) => { const x = norm(bare(a)), y = norm(bare(b)); return x === y || x.startsWith(y) || y.startsWith(x); };

(async () => {
  const out = [], missing = [];
  // Låter som allerede er funnet, gjenbrukes – da søker vi bare etter de nye (færre Spotify-kall)
  let prev = new Map(); try { prev = new Map(JSON.parse(fs.readFileSync(path.join(__dirname, 'content', 'genres.json'), 'utf8')).map(x => [x.key, x])); } catch {}
  for (const g of genres) {
    for (const [artist, title] of g.songs) {
      const key = `${g.id}-${artist}-${title}`;
      if (prev.has(key)) { out.push(prev.get(key)); continue; }
      let items = await search(`track:"${bare(title)}" artist:"${artist}"`);
      if (!items.length) items = await search(`${title} ${artist}`);
      // Originalartisten, riktig tittel, spillbar – helst ikke live/remiks, og mest populær først
      const ok = items.filter(t => t.is_playable !== false && t.artists.some(a => norm(a.name) === norm(artist)) && sameTitle(t.name, title));
      const hit = ok.filter(t => !/live|remix|demo|instrumental|karaoke/i.test(t.name)).sort((a, b) => b.popularity - a.popularity)[0] || ok[0];
      if (hit) out.push({ uri: hit.uri, genre: g.id, title, artist, answer: `${title} – ${artist}`, key: `${g.id}-${artist}-${title}` });
      else missing.push(`${g.name}: ${artist} – ${title}`);
      await sleep(400);   // skånsomt – Spotify sperrer appen ved for mange kall
    }
  }
  fs.writeFileSync(path.join(__dirname, 'content', 'genres.json'), JSON.stringify(out, null, 1) + '\n');
  const count = {}; out.forEach(x => count[x.genre] = (count[x.genre] || 0) + 1);
  console.log('Fant:', count);
  if (missing.length) console.log('Uten treff:\n  ' + missing.join('\n  '));
})().catch(e => { console.error(e.message); process.exit(1); });
