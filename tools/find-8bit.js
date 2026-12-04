// Finner 8-bit-versjoner av kjente låter på Spotify og skriver tools/content/8bit.json.
// Låtlista hentes fra tools/content/music.js (kjente låter med artist og tiår).
// Bruker Spotify-innloggingen i spotify-token.json (start serveren og logg inn på TV-siden først hvis den er utløpt).
// Kjør: node tools/find-8bit.js, deretter node tools/build-bank.js
const fs = require('fs');
const path = require('path');
const { mangled, plots } = require('./content/music');

const token = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'spotify-token.json'), 'utf8'));
if (!token.access || Date.now() > token.expiresAt) { console.error('Spotify-tokenet er utløpt – start serveren og åpne TV-siden, så fornyes det.'); process.exit(1); }

const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const EIGHT = /8[\s-]?bit|chiptune/i;
// «Bohemian Rhapsody (8-Bit Version)» / «Hey Ya - 8 Bit Version» → «Bohemian Rhapsody»
const bare = (name) => name.replace(/\s*[\(\[][^\)\]]*[\)\]]/g, '').replace(/\s+-\s+.*$/, '').trim();

const songs = new Map();
for (const s of [...mangled, ...plots]) if (!songs.has(norm(s.title))) songs.set(norm(s.title), { title: s.title, artist: s.artist, decade: s.decade });

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function search(q) {
  for (let tries = 0; tries < 3; tries++) {
    const r = await fetch('https://api.spotify.com/v1/search?' + new URLSearchParams({ q, type: 'track', limit: '10' }), { headers: { Authorization: 'Bearer ' + token.access } });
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

(async () => {
  const found = [], missing = [];
  // Låter som allerede er funnet, gjenbrukes – da søker vi bare etter de nye (færre Spotify-kall)
  let prev = new Map(); try { prev = new Map(JSON.parse(fs.readFileSync(path.join(__dirname, 'content', '8bit.json'), 'utf8')).map(x => [x.key, x])); } catch {}
  for (const s of songs.values()) {
    if (prev.has('8bit-' + s.title)) { found.push(prev.get('8bit-' + s.title)); continue; }
    const items = await search(`${s.title} 8 bit`);
    const hit = items.find(t => EIGHT.test(`${t.name} ${t.artists.map(a => a.name).join(' ')} ${t.album?.name}`)
      && norm(bare(t.name)) === norm(s.title)
      && !t.artists.some(a => norm(a.name) === norm(s.artist)));   // ikke originalartisten
    if (hit) found.push({ uri: hit.uri, title: s.title, artist: s.artist, decade: s.decade, remix: hit.artists[0].name, key: '8bit-' + s.title });
    else missing.push(s.title);
    await sleep(400);   // skånsomt – Spotify sperrer appen ved for mange kall
  }
  fs.writeFileSync(path.join(__dirname, 'content', '8bit.json'), JSON.stringify(found, null, 1) + '\n');
  console.log(`8-bit: fant ${found.length} av ${songs.size}. Uten treff: ${missing.join(', ')}`);
})().catch(e => { console.error(e.message); process.exit(1); });
