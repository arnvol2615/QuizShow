// Partyquiz – server
// Holder spilltilstanden (lag, poeng, svar, buzzer, gjeldende spørsmål) og videresender
// kommandoer fra quizmasteren til TV-siden, som spiller Spotify/YouTube og viser bilder.

const express = require('express');
const http = require('http');
const os = require('os');
const net = require('net');
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');
const { Server } = require('socket.io');

// 8080: Windows-brannmuren på denne PC-en slipper allerede Node.js gjennom på 8080–8082 (private nettverk)
const PORT = Number(process.env.PORT) || 8080;
// Modus:
//   node server.js            – spørsmålsbanken (bank/*.json). Spillvarianten velges på landingssiden (http://localhost:8080/)
//   node server.js --auto     – samme, men starter med «Quiz uten quizmaster» valgt
//   node server.js --bloff    – samme, men starter med «Bløff» valgt
//   node server.js quiz.json  – fast quizfil (som før, uten landingsside)
const ARGS = process.argv.slice(2);
const FILE_ARG = ARGS.find(a => a.endsWith('.json')) || process.env.QUIZ || null;
const BANK_MODE = !FILE_ARG;
const AUTO_FLAG = ARGS.includes('--auto');
const QUIZ_FILE = FILE_ARG ? path.resolve(__dirname, FILE_ARG) : null;
const bank = require('./bank');

// ---------- Spillvarianter (velges på landingssiden) ----------
// bank = hvilke kategorier i bank/*.json som hører til varianten ("game"-feltet, standard "quiz")
const GAMES = [
  { id: 'host', name: 'Quiz med quizmaster', icon: '🎤', auto: false, bank: 'quiz', title: 'Partyquiz',
    desc: 'En quizmaster styrer fra mobil eller PC: spiller klipp, avslører hint og deler ut poeng. Lagene buzzer og svarer på mobilen.' },
  { id: 'auto', name: 'Quiz uten quizmaster', icon: '🤖', auto: true, bank: 'quiz', title: 'Partyquiz', unit: 'kategori',
    tagline: 'Ingen quizmaster – alle svarer på mobilen. Raske riktige svar gir mest poeng!',
    desc: 'Alt går av seg selv. Svar på mobilen – jo raskere riktig svar, jo flere poeng. Alle spiller.' },
  { id: 'bloff', name: 'Bløff', icon: '🤥', auto: true, bank: 'bloff', title: 'Bløff', unit: 'tema',
    tagline: 'Skriv en troverdig løgn på mobilen – og finn sannheten blant de andres!',
    desc: 'Skriv en troverdig løgn på mobilen, og finn sannheten blant de andres løgner. Poeng for å finne sannheten – og for hvert lag dere lurer.' },
];
let gameId = ARGS.includes('--bloff') ? 'bloff' : AUTO_FLAG ? 'auto' : 'host';
const game = () => GAMES.find(g => g.id === gameId) || GAMES[0];

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public'), { index: false }));   // / = landingssiden (route under)
// Leaflet (kart) serveres lokalt fra node_modules
app.use('/leaflet', express.static(path.join(__dirname, 'node_modules', 'leaflet', 'dist')));

// ---------- Spotify-innlogging (deles mellom 127.0.0.1 og localhost) ----------
// Spotify krever redirect til 127.0.0.1, mens YouTube blokkerer mange videoer på IP-adresser
// og bare godtar "localhost". TV-siden kjører derfor på localhost og henter innloggingen her.
// Kun tilgjengelig fra PC-en selv (ikke fra andre enheter på nettet).
const TOKEN_FILE = path.join(__dirname, 'spotify-token.json');
let spotifyAuth = null;
try { spotifyAuth = JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf8')); } catch { /* ingen lagret innlogging */ }
const isLoopback = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
app.get('/api/spotify', (req, res) => {
  if (!isLoopback(req)) return res.status(403).end();
  res.json(spotifyAuth || {});
});
app.post('/api/spotify', express.json(), (req, res) => {
  if (!isLoopback(req)) return res.status(403).end();
  const { clientId, access, refresh, expiresAt } = req.body || {};
  spotifyAuth = { clientId, access, refresh, expiresAt };
  try { fs.writeFileSync(TOKEN_FILE, JSON.stringify(spotifyAuth)); } catch { /* ok */ }
  res.json({ ok: true });
  expandPlaylists();   // ny innlogging: lag spilleliste-runder
});

let refreshing = null;
async function spotifyToken() {
  if (!spotifyAuth?.access) throw new Error('Spotify er ikke innlogget – logg inn på TV-siden');
  if (Date.now() < (spotifyAuth.expiresAt || 0)) return spotifyAuth.access;
  refreshing ||= (async () => {
    try {
      const r = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ client_id: spotifyAuth.clientId, grant_type: 'refresh_token', refresh_token: spotifyAuth.refresh }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error('Spotify-innloggingen er utløpt – logg inn på nytt på TV-siden');
      spotifyAuth = { ...spotifyAuth, access: j.access_token, refresh: j.refresh_token || spotifyAuth.refresh, expiresAt: Date.now() + (j.expires_in - 60) * 1000 };
      try { fs.writeFileSync(TOKEN_FILE, JSON.stringify(spotifyAuth)); } catch { /* ok */ }
    } finally { refreshing = null; }
  })();
  await refreshing;
  return spotifyAuth.access;
}
async function spApi(p) {
  const r = await fetch('https://api.spotify.com/v1' + p, { headers: { Authorization: 'Bearer ' + await spotifyToken() } });
  if (!r.ok) { const e = new Error('Spotify svarte ' + r.status); e.status = r.status; throw e; }
  return r.json();
}
// Gyldig access token for TV-siden. Bare serveren fornyer tokenet: Spotify bytter refresh-token
// ved hver fornyelse, så hvis både TV og server fornyet hver for seg ville den ene miste tilgangen.
app.get('/api/spotify/token', async (req, res) => {
  if (!isLoopback(req)) return res.status(403).end();
  try { const access = await spotifyToken(); res.json({ access, expiresAt: spotifyAuth.expiresAt }); }
  catch (e) { res.status(401).json({ error: e.message }); }
});
app.delete('/api/spotify', (req, res) => {
  if (!isLoopback(req)) return res.status(403).end();
  spotifyAuth = null;
  try { fs.unlinkSync(TOKEN_FILE); } catch { /* ok */ }
  res.json({ ok: true });
});
// Landingssiden: velg spillvariant (bare med spørsmålsbanken – en fast quizfil går rett til quizmasteren)
app.get('/', (req, res) => BANK_MODE ? res.sendFile(path.join(__dirname, 'public', 'index.html')) : res.redirect('/host'));
app.get('/api/games', (req, res) => res.json({ games: GAMES.map(({ id, name, icon, desc }) => ({ id, name, icon, desc })), current: gameId, busy: !['lobby', 'end'].includes(state.phase), port: PORT, hostUrl: publicUrl('/host'),
  ip: { current: joinHost(), detected: detectedIp, saved: savedIp, fromArg: !!publicHost, ipv6, chromebook } }));
// Lagre adressen mobilene skal bruke (tom = finn selv). Brukes fra startsiden, f.eks. på Chromebook.
app.post('/api/ip', express.json(), async (req, res) => {
  const ip = String(req.body?.ip || '').trim();
  if (ip && !validIp(ip)) return res.json({ error: 'Skriv en IP-adresse som 192.168.1.50' });
  savedIp = unbracket(ip) || null; savedNew = !!savedIp;
  try { if (savedIp) fs.writeFileSync(IP_FILE, JSON.stringify({ ip: savedIp, v: 2 })); else fs.rmSync(IP_FILE, { force: true }); } catch { /* ok */ }
  await updateJoin();
  broadcast();
  res.json({ ok: true, current: joinHost() });
});
app.post('/api/game', express.json(), (req, res) => {
  const r = switchGame(String(req.body?.id || ''), !!req.body?.force);
  res.status(r.ok ? 200 : 409).json(r);
});
for (const p of ['tv', 'host', 'play']) {
  app.get('/' + p, (req, res) => res.sendFile(path.join(__dirname, 'public', p + '.html')));
}

// Fjern et lag helt (quizmaster ✕ eller 👑 på mobilen). Mobilen til laget får beskjed og kan bli med på nytt.
function dropTeam(teamId) {
  const id = String(teamId);
  delete state.teams[id]; delete state.answers[id];
  if (state.buzz === id) state.buzz = null;
  for (const s of io.of('/').sockets.values()) if (s.data.teamId === id) s.data.teamId = null;
}

// ---------- Nettverk / QR ----------
function lanAddress() {
  const c = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) c.push({ name, address: a.address });
  }
  const real = c.filter(x => !/vEthernet|VirtualBox|VMware|WSL|Hyper-V/i.test(x.name));
  const pick = real.find(x => /^192\.168\./.test(x.address)) || real.find(x => /^(10\.|172\.)/.test(x.address)) || real[0] || c[0];
  return pick ? pick.address : '127.0.0.1';
}
// Første globale IPv6-adresse (2000::/3 – ikke intern, ikke fe80::). Foretrekker den faste (…ff:fe…) framfor midlertidige.
function globalIPv6() {
  const c = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) if ((a.family === 'IPv6' || a.family === 6) && !a.internal && /^[23]/i.test(a.address)) c.push(a.address);
  }
  return c.find(a => /ff:fe/i.test(a)) || c[0] || null;
}
// Adressen mobilene skal bruke. Kan overstyres – nødvendig på Chromebook, der Linux kjører i en egen virtuell maskin
// med intern adresse (100.115.92.x) som mobilene ikke når, og der viderekobling av IPv4-porter ofte svikter.
// Rekkefølge: PUBLIC_HOST / --ip / QUIZ_IP → lagret på startsiden → (Chromebook: global IPv6) → IPv4 funnet selv.
// (ip.json fra før IPv6-støtten – uten v: 2 – brukes bare når det ikke finnes noen IPv6-adresse.)
const IP_FILE = path.join(__dirname, 'ip.json');
const unbracket = (s) => String(s || '').trim().replace(/^\[(.*)\]$/, '$1');
const validIp = (s) => net.isIP(unbracket(s)) !== 0;
const ipArg = (() => { const i = ARGS.indexOf('--ip'); const v = i >= 0 ? ARGS[i + 1] : ARGS.find(a => a.startsWith('--ip='))?.slice(5); return v || process.env.QUIZ_IP || null; })();
if (ipArg && !validIp(ipArg)) console.log(`  ⚠ Ugyldig IP-adresse «${ipArg}» – bruker den som blir funnet automatisk`);
const publicHost = unbracket(process.env.PUBLIC_HOST) || (validIp(ipArg) ? unbracket(ipArg) : null);   // PUBLIC_HOST kan også være et vertsnavn
let savedIp = null, savedNew = false;
try { const j = JSON.parse(fs.readFileSync(IP_FILE, 'utf8')); if (validIp(j.ip)) { savedIp = unbracket(j.ip); savedNew = j.v === 2; } } catch { /* ingen lagret adresse */ }
const detectedIp = lanAddress();
const chromebook = /^100\.115\.92\./.test(detectedIp);   // Linux på ChromeOS (Crostini)
const ipv6 = chromebook ? globalIPv6() : null;
const joinHost = () => publicHost || (savedNew && savedIp) || ipv6 || savedIp || detectedIp;
// Felles: den offentlige adressen til en side (IPv6 i hakeparenteser).
const publicUrl = (page) => { const h = joinHost(); return `http://${net.isIPv6(h) ? `[${h}]` : h}:${PORT}${page}`; };
let JOIN_URL = '', joinQr = '';
function updateJoin() {
  JOIN_URL = publicUrl('/play');
  return QRCode.toDataURL(JOIN_URL, { margin: 1, width: 360 }).then(d => { joinQr = d; });
}
updateJoin();

// ---------- Quiz ----------
const asArray = (p, fallback) => Array.isArray(p) ? p.map(Number) : (p != null ? [Number(p)] : fallback);

function normalizeQuestion(q, round, roundIndex, firstInRound, auto) {
  const media = { kind: 'none', ...(q.media || {}) };
  let steps = [];
  const autoFree = auto && ['text', 'number', 'map', 'order', 'bluff'].includes(q.mode || (q.items ? 'order' : ''));   // fritt svar i autopilot
  const autoTimer = auto ? (Number(q.timer) || (q.mode === 'bluff' ? 60 : autoFree ? Math.max(30, auto.timer) : auto.timer)) : 0;
  if (media.kind === 'spotify') steps = asArray(media.steps, [auto ? autoTimer : 10]);
  else if (media.kind === 'youtube') {
    const len = media.end ? Math.max(1, media.end - (media.start || 0)) : 15;
    steps = asArray(media.steps, [len]);
  } else if (media.kind === 'image') {
    const reveal = media.reveal || 'none';
    const n = reveal === 'none' || reveal === 'silhouette' ? 1 : (Number(media.levels) || 5);
    steps = Array.from({ length: n }, (_, i) => i + 1);
  } else if (media.kind === 'audio') {
    // Lydfil (f.eks. nasjonalsang eller historisk opptak fra Wikimedia Commons)
    steps = asArray(media.steps, [auto ? autoTimer : 15]);
  } else if (media.kind === 'multi') {
    // Flere hint etter hverandre (Tidsmaskinen): [{kind:'spotify'|'audio'|'image'|'text'|'satellite', ...}, ...]
    media.parts = (media.parts || []).map(p => ({ start: 0, ...p }));
    steps = media.parts.map((_, i) => i + 1);
  } else if (media.kind === 'satellite') {
    // Satellittbilde som zoomer ut steg for steg: { lat, lon, zoomFrom, zoomTo, levels }
    media.zoomFrom = Number(media.zoomFrom) || 18;
    media.zoomTo = Number(media.zoomTo) || 11;
    const n = Math.max(1, Number(media.levels) || 5);
    steps = Array.from({ length: n }, (_, i) => i + 1);
  }
  // Fasit-sted for kartspørsmål: "location": [lat, lon] (satellitt-spørsmål bruker bildets sted)
  const location = Array.isArray(q.location) ? q.location.map(Number)
    : media.kind === 'satellite' && media.lat != null ? [Number(media.lat), Number(media.lon)] : null;
  // Autopilot: flervalg med fartspoeng, eller fritt svar (tall/kartnål) med poeng etter plassering
  const mode = auto ? (autoFree ? (q.mode || 'order') : 'choice')
    : (q.mode || (q.items ? 'order' : q.choices ? 'choice' : media.kind === 'spotify' || media.kind === 'satellite' ? 'buzz' : 'oral'));
  const nPts = Math.min(steps.length, 5);   // buzz med steg: f.eks. 3/2/1 eller 5/4/3/2/1
  return {
    roundIndex, round: round.name, roundInfo: round.info || '', hideScores: !!round.hideScores, firstInRound,
    text: q.text || '',
    media: { start: 0, ...media },
    steps,
    mode,                               // buzz | choice | text | number | oral
    choices: q.choices || null,
    correct: q.correct ?? null,         // indeks for flervalg
    answer: q.answer ?? '',             // fasit (tekst / tall / "auto:year")
    accept: q.accept || [],
    deny: q.deny || [],                 // skrivesvar: andre gyldige svar som ligner (Island ≠ Irland)
    unit: q.unit || '',
    points: auto ? [auto.maxPoints] : asArray(q.points, mode === 'buzz' && steps.length > 1 ? Array.from({ length: nPts }, (_, i) => nPts - i) : mode === 'order' ? [3] : [2]),
    speedBonus: q.speedBonus ?? (mode === 'choice'),
    timer: auto ? autoTimer : (Number(q.timer) || (mode === 'choice' ? 20 : mode === 'text' || mode === 'number' || mode === 'order' ? 40 : mode === 'map' ? 45 : mode === 'bluff' ? 60 : 0)),
    voteTimer: Number(q.voteTimer) || 25,   // bløff: tid til å stemme
    fakes: q.fakes || [],                   // bløff: husets egne løgner, fyller opp når det er få lag
    location,                           // [lat, lon] for kartspørsmål
    mapView: q.mapView || null,         // startvisning på mobilkartet: { center: [lat, lon], zoom }
    mapTiles: q.mapTiles || null,       // kartbakgrunn på mobilen: 'osm' (standard) eller 'blank' (uten stedsnavn)
    hint: q.hint || '',
    items: q.items || null,             // sortering: [{ text, value }]
    answerText: q.answerText || '',     // fasit-tekst for tall (f.eks. «1989 – Berlinmuren faller»)
    variant: q.variant || '',
  };
}

// Råinnholdet i quizfila + spørsmål laget automatisk fra Spotify (spilleliste-/søkerunder)
let quizRaw = null;
let playlistGen = {};   // runde-indeks i fila -> genererte spørsmål
function loadQuiz() {
  if (BANK_MODE) {
    quizRaw = { title: game().title, autopilot: game().auto || null, rounds: [] };   // rundene lages når spillet startes
    categoriesCache = bank.categoryList(game().auto, game().bank);
  } else {
    quizRaw = JSON.parse(fs.readFileSync(QUIZ_FILE, 'utf8'));
    if (AUTO_FLAG && !quizRaw.autopilot) quizRaw.autopilot = true;
  }
  return buildQuiz();
}
let categoriesCache = [];
function buildQuiz() {
  const raw = quizRaw;
  // "autopilot": true (eller { intro, reveal, timer, maxPoints }) = quiz uten quizmaster
  const a = raw.autopilot;
  const auto = a ? { intro: 8, reveal: 8, timer: 20, maxPoints: 100, ...(typeof a === 'object' ? a : {}) } : null;
  // Runder uten spørsmål (f.eks. spilleliste som ikke er hentet ennå) hoppes over
  const src = (raw.rounds || []).map((r, i) => ({ r, qs: isAutoRound(r) ? (playlistGen[i] || []) : (r.questions || []) }))
    .filter(x => x.qs.length);
  const rounds = src.map(({ r }, i) => ({ name: r.name, info: r.info || '', icon: r.icon || '', hideScores: !!r.hideScores, index: i }));
  const questions = [];
  src.forEach(({ r, qs }, ri) => qs.forEach((q, qi) => questions.push(normalizeQuestion(q, r, ri, qi === 0, auto))));
  return { title: raw.title || 'Quiz', rounds, questions, auto };
}
const isAutoRound = (r) => !!(r.playlist || r.search);
let quiz = loadQuiz();

// ---------- Tilstand ----------
const state = {
  teams: {},          // id -> { id, name, score, connected, jokerRound }
  qIndex: -1,
  phase: 'lobby',     // lobby | roundIntro | question | closed | answers | reveal | end
  step: -1,           // siste avspilte/viste steg
  playing: false,
  buzz: null,
  lockedOut: [],
  answers: {},        // teamId -> { value, at, override }
  awarded: {},        // teamId -> poeng gitt på dette spørsmålet
  openedAt: 0,
  deadline: 0,
  tv: { connected: false, ready: false, message: 'TV-siden er ikke åpnet' },
  resolved: {},       // qIndex -> { uri, name, artist, image, year }
  ytCheck: {},        // YouTube-id -> 'ok' | 'feil 150' | ...
  autoNextAt: 0,      // autopilot: når neste skjerm kommer (for nedtelling)
  waitingMedia: false,
  playlistInfo: '',   // status for spilleliste-/søkerunder
  setup: { cats: null, perRound: 5, total: null },
  leader: null,        // autopilot: laget (👑) som kan velge kategorier og starte fra mobilen – i tillegg til TV-en   // startskjerm: valgte kategorier, spørsmål per runde – eller totalt (fordeles jevnt)
  building: false,
  bluff: null,        // bløff: { stage: 'write'|'vote', lies: {teamId: tekst}, options: [{ text, truth, by: [teamId], house }] }
};
const cur = () => quiz.questions[state.qIndex];
const youtubeIds = () => quiz.questions.map((q, i) => q.media.kind === 'youtube' ? { i, id: q.media.id } : null).filter(Boolean);

// ---------- Fasit / retting ----------
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/^(the|a|an)\s+/, '').replace(/[^a-z0-9æøå]+/g, ' ').trim();
// Redigeringsavstand der ombytte av to nabobokstaver («Olso») teller som én feil
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
// Fyllord som kan stå foran svaret uten at det blir feil («det er Oslo», «byen Bergen»)
const FILLER = new Set(['det', 'er', 'den', 'de', 'en', 'et', 'ei', 'vi', 'jeg', 'tror', 'kanskje', 'svaret', 'byen', 'landet', 'mr', 'the', 'a', 'an', 'it', 'is']);
function targetValue(q, i = state.qIndex) {
  if (q.answer === 'auto:year') return Number(state.resolved[i]?.year) || null;
  return q.answer;
}
function displayAnswer(q, i = state.qIndex) {
  if (q.mode === 'choice' && q.choices) {
    // Utvidet fasit (f.eks. «Estland (59,6° N) – så Latvia …» eller «Hound Dog – Elvis Presley») når den inneholder riktig svar
    const right = q.choices[q.correct] ?? '';
    return typeof q.answer === 'string' && q.answer.length > right.length && norm(q.answer).includes(norm(right)) ? q.answer : right;
  }
  if (q.mode === 'order' && q.items) return [...q.items].sort((a, b) => a.value - b.value).map(x => `${x.text} (${x.value.toLocaleString('nb-NO')})`).join(' → ');
  if ((q.mode === 'number' || q.mode === 'text') && q.answerText) return q.answerText;
  if (q.mode === 'map') return q.answer || (q.location ? q.location.map(x => x.toFixed(3)).join(', ') : '?');
  const v = targetValue(q, i);
  const r = state.resolved[i];
  if (q.answer === 'auto:year') return `${v ?? '?'}${r ? ` – ${r.artist}: ${r.name}` : ''}`;
  return `${Number.isFinite(Number(v)) && v !== '' ? Number(v).toLocaleString('nb-NO') : v}${q.unit ? ' ' + q.unit : ''}`;
}
function autoCorrectText(q, value) {
  const raw = norm(value);
  if (!raw) return false;
  const targets = [q.answer, ...q.accept].map(norm).filter(Boolean);
  const words = new Set(targets.flatMap(t => t.split(' ')));
  const v = raw.split(' ').filter(w => !FILLER.has(w) || words.has(w)).join(' ') || raw;
  const deny = (q.deny || []).map(norm).filter(d => d && !targets.includes(d));
  if (deny.includes(v)) return false;   // et annet gyldig svar (Irland når fasit er Island)
  const near = Math.min(Infinity, ...deny.map(d => lev(v, d)));
  return targets.some(t => {
    if (v === t || v.replace(/ /g, '') === t.replace(/ /g, '')) return true;
    const tol = /[0-9]/.test(t) ? 0 : t.length >= 12 ? 3 : t.length >= 8 ? 2 : t.length >= 4 ? 1 : 0;   // tåler små skrivefeil – men tall må være riktige
    const dist = lev(v, t);
    return dist <= tol && dist < near;
  });
}
function isCorrect(q, a) {
  if (!a) return false;
  if (a.override != null) return a.override;
  if (q.mode === 'choice') return a.value === q.correct;
  if (q.mode === 'text') return autoCorrectText(q, a.value);
  return null;
}
// Avstand mellom to punkter på jorda i km
function haversine([la1, lo1], [la2, lo2]) {
  const r = Math.PI / 180;
  const a = Math.sin((la2 - la1) * r / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin((lo2 - lo1) * r / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}
// Hvor langt et svar bommer: tallforskjell (tall) eller km (kart). NaN hvis det ikke kan måles.
function distanceOf(q, value, i = state.qIndex) {
  if (q.mode === 'map') return q.location && Array.isArray(value) ? haversine(value, q.location) : NaN;
  const target = Number(targetValue(q, i)), v = Number(value);
  return Number.isFinite(target) && Number.isFinite(v) ? Math.abs(v - target) : NaN;
}
function numberWinners(q) {
  let best = Infinity, ids = [];
  for (const [id, a] of Object.entries(state.answers)) {
    const diff = distanceOf(q, a.value);
    if (!Number.isFinite(diff)) continue;
    if (diff < best) { best = diff; ids = [id]; } else if (diff === best) ids.push(id);
  }
  return ids;
}
const isMeasured = (q) => q.mode === 'number' || q.mode === 'map';
// Sortering: andel par som står i riktig innbyrdes rekkefølge (1 = helt riktig)
function orderFrac(q, value) {
  if (!Array.isArray(value) || !q.items) return 0;
  let ok = 0, tot = 0;
  for (let i = 0; i < value.length; i++) for (let j = i + 1; j < value.length; j++) {
    tot++; if (q.items[value[i]].value < q.items[value[j]].value) ok++;
  }
  return tot ? ok / tot : 0;
}

function award(teamId, pts) {
  const t = state.teams[teamId]; const q = cur();
  if (!t || !q) return;
  if (pts > 0 && t.jokerRound === q.roundIndex) pts *= 2;   // joker dobler
  t.score += pts;
  state.awarded[teamId] = (state.awarded[teamId] || 0) + pts;
}

function scoreQuestion() {
  const q = cur();
  if (!q) return;
  const base = q.points[0] ?? 1;
  if (q.mode === 'bluff') {
    // Fant sannheten: fullt. Hvert lag dere lurte med løgnen deres: halvparten.
    const opts = state.bluff?.options || [];
    const fool = quiz.auto ? Math.round(base / 2) : 1;
    for (const [id, a] of Object.entries(state.answers)) {
      const o = opts[a.value];
      if (!o) continue;
      if (o.truth) award(id, base);
      else for (const owner of o.by) if (owner !== id) award(owner, fool);
    }
    return;
  }
  if (quiz.auto && (q.mode === 'choice' || q.mode === 'text')) {
    // Fartspoeng: fullt ved øyeblikkelig svar, halvparten når tiden er nesten ute
    const T = (q.timer || 20) * 1000;
    for (const [id, a] of Object.entries(state.answers)) {
      if (!isCorrect(q, a)) continue;
      const t = Math.min(1, Math.max(0, (a.at - state.openedAt) / T));
      award(id, Math.round(base * (1 - t / 2)));
    }
    return;
  }
  if (q.mode === 'order') {
    // Poeng etter hvor mange par som står riktig – nesten riktig gir også uttelling
    for (const [id, a] of Object.entries(state.answers)) { const p = Math.round(base * orderFrac(q, a.value)); if (p > 0) award(id, p); }
    return;
  }
  if (quiz.auto && isMeasured(q)) {
    // Gjetting (tall eller kartnål) etter rangering: nærmeste får mest, nest nærmeste litt mindre osv.
    // Poeng = maks × (antall lag − plass) / antall lag, f.eks. 4 lag: 100 / 75 / 50 / 25.
    // Like langt unna = samme plass. Helt eksakt tall gir 20 % bonus.
    const list = Object.entries(state.answers)
      .map(([id, a]) => ({ id, diff: distanceOf(q, a.value) }))
      .filter(x => Number.isFinite(x.diff))
      .map(x => q.mode === 'map' ? { ...x, diff: Math.round(x.diff) } : x)   // kart: like på hele km
      .sort((x, y) => x.diff - y.diff);
    const n = Math.max(list.length, Object.values(state.teams).filter(t => t.connected).length);
    list.forEach((x, i) => {
      const place = list.findIndex(y => y.diff === x.diff);   // delt plass ved likt avvik
      const pts = Math.round(base * (n - place) / n) + (x.diff === 0 && q.mode === 'number' ? Math.round(base * 0.2) : 0);
      if (pts > 0) award(x.id, pts);
    });
    return;
  }
  if (q.mode === 'choice' || q.mode === 'text') {
    const correct = Object.entries(state.answers).filter(([, a]) => isCorrect(q, a)).sort((x, y) => x[1].at - y[1].at);
    correct.forEach(([id], i) => award(id, base + (q.speedBonus && i === 0 ? 1 : 0)));
  } else if (isMeasured(q)) {
    // Nærmeste vinner; eksakt tall gir +1
    for (const id of numberWinners(q)) award(id, base + (q.mode === 'number' && distanceOf(q, state.answers[id].value) === 0 ? 1 : 0));
  }
}

// ---------- Spilleder (autopilot) ----------
// Første tilkoblede lag er spilleder. Er det borte i mer enn LEADER_GRACE (mobilen sover, siden lastes på nytt),
// går rollen til neste lag (i rekkefølgen de ble med).
const LEADER_GRACE = 15000;
function leaderId() {
  const t = state.teams[state.leader];
  if (t && (t.connected || Date.now() - (t.leftAt || 0) < LEADER_GRACE)) return t.id;
  const next = Object.values(state.teams).filter(x => x.connected).sort((a, b) => Number(a.id) - Number(b.id))[0];
  state.leader = next?.id || null;
  return state.leader;
}

// ---------- Offentlig tilstand ----------
function teamList(hide) {
  return Object.values(state.teams)
    .map(t => ({ id: t.id, name: t.name, connected: t.connected, joker: t.jokerRound != null, jokerRound: t.jokerRound, score: hide ? null : t.score }))
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || a.name.localeCompare(b.name));
}

function publicState(forTv) {
  const q = cur();
  const hide = !!q?.hideScores && state.phase !== 'end';
  const showAnswers = ['answers', 'reveal'].includes(state.phase);
  const s = {
    title: quiz.title, joinUrl: JOIN_URL, joinQr,
    serverNow: Date.now(),
    teams: teamList(hide), scoresHidden: hide,
    qIndex: state.qIndex, qCount: quiz.questions.length,
    phase: state.phase, step: state.step, playing: state.playing,
    buzz: state.buzz, lockedOut: state.lockedOut,
    deadline: state.deadline,
    answeredBy: Object.keys(state.answers),
    tv: state.tv,
    autopilot: !!quiz.auto, autoNextAt: state.autoNextAt, waitingMedia: state.waitingMedia, playlistInfo: state.playlistInfo,
    bankMode: BANK_MODE, categories: BANK_MODE ? categoriesCache : null,
    game: BANK_MODE ? { id: game().id, name: game().name, icon: game().icon, tagline: game().tagline || '', unit: game().unit || 'kategori' } : null,
    hostUrl: publicUrl('/host'), setup: state.setup, building: state.building,
    leader: quiz.auto ? leaderId() : null,
    question: null,
  };
  if (q) {
    s.question = {
      roundIndex: q.roundIndex, round: q.round, roundInfo: q.roundInfo, firstInRound: q.firstInRound,
      roundNo: q.roundIndex + 1, roundCount: quiz.rounds.length,
      text: q.text, mode: q.mode, choices: q.choices, steps: q.steps, points: q.points, unit: q.unit, timer: q.timer,
      mediaKind: q.media.kind,
      mapView: q.mode === 'map' ? q.mapView : null,
      mapTiles: q.mode === 'map' ? q.mapTiles : null,
      variant: q.variant, roundIcon: quiz.rounds[q.roundIndex]?.icon || '',
      items: q.items ? q.items.map(x => ({ text: x.text, value: state.phase === 'reveal' ? x.value : null })) : null,
      location: state.phase === 'reveal' ? q.location : null,
      answer: state.phase === 'reveal' ? displayAnswer(q) : null,
      correct: state.phase === 'reveal' ? q.correct : null,
      answers: showAnswers ? Object.fromEntries(Object.entries(state.answers).map(([id, a]) => [id, {
        value: a.value, correct: state.phase === 'reveal' ? isCorrect(q, a) : null,
        dist: state.phase === 'reveal' && isMeasured(q) ? distanceOf(q, a.value) : null,
        frac: state.phase === 'reveal' && q.mode === 'order' ? orderFrac(q, a.value) : null,
      }])) : null,
      winners: state.phase === 'reveal' && isMeasured(q) ? numberWinners(q) : null,
      awarded: state.phase === 'reveal' ? state.awarded : null,
      bluff: q.mode === 'bluff' && state.bluff ? {
        stage: state.bluff.stage,
        written: Object.keys(state.bluff.lies),
        // Hvem som skrev hva og hvem som stemte hva vises først ved fasit
        options: (state.bluff.options || []).map((o, i) => ({
          text: o.text,
          ...(state.phase === 'reveal' ? { truth: o.truth, by: o.by, house: o.house, voters: Object.keys(state.answers).filter(id => state.answers[id].value === i) } : {}),
        })),
      } : null,
    };
    if (q.mode === 'bluff' && state.bluff?.stage === 'vote') s.question.timer = q.voteTimer;
    if (forTv) {
      s.question.media = q.media;
      s.question.resolved = state.resolved[state.qIndex] || null;
    }
  }
  return s;
}
function hostState() {
  const q = cur();
  return {
    ...publicState(true),
    teams: teamList(false),
    rounds: quiz.rounds,
    questions: quiz.questions.map((x, i) => ({ ...x, display: displayAnswer(x, i), resolved: state.resolved[i] || null, ytCheck: x.media.kind === 'youtube' ? (state.ytCheck[x.media.id] || null) : null })),
    current: q ? { ...q, display: displayAnswer(q), resolved: state.resolved[state.qIndex] || null, ytCheck: q.media.kind === 'youtube' ? (state.ytCheck[q.media.id] || null) : null } : null,
    bluffHost: state.bluff,   // quizmasteren ser løgnene mens de kommer inn
    hostAnswers: Object.fromEntries(Object.entries(state.answers).map(([id, a]) => [id, {
      value: a.value, at: a.at - state.openedAt, override: a.override ?? null, auto: q ? isCorrect(q, { ...a, override: null }) : null,
      dist: q && isMeasured(q) ? distanceOf(q, a.value) : null,
    }])),
    numberWinners: q && isMeasured(q) ? numberWinners(q) : [],
  };
}
function broadcast() {
  io.to('players').emit('state', publicState(false));
  io.to('tv').emit('state', publicState(true));
  io.to('host').emit('hostState', hostState());
}
const tvCmd = (cmd) => io.to('tv').emit('cmd', cmd);
const spotifyTrackList = () => quiz.questions.map((q, i) => {
  const track = q.media.kind === 'spotify' ? q.media.track : q.media.kind === 'multi' ? q.media.parts?.find(p => p.kind === 'spotify')?.track : null;
  return track ? { i, track } : null;
}).filter(Boolean);

// ---------- Spilleliste-/søkerunder: spørsmål med automatiske alternativer ----------
// I quizfila: { "name": "...", "playlist": "<lenke>" } eller { "name": "...", "search": "year:1980-1989" },
// pluss valgfritt "count" (antall spørsmål, 5), "ask" ("title" | "artist" | "year" | "mix"),
// "start" (sekunder inn i låta, 30) og "clip" (klipplengde i sekunder).
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Fjerner «- Remastered 2011», «(Radio Edit)» o.l., som ellers avslører hvilket alternativ som er ekte
const JUNK = /remaster|radio edit|single version|album version|mono|stereo|live|edit\b|version|mix\b|feat\.|with\b|from\b.*soundtrack/i;
function cleanTitle(s) {
  return String(s).replace(/\s*[\(\[]([^\)\]]*)[\)\]]/g, (m, inner) => JUNK.test(inner) ? '' : m)
    .replace(/\s+-\s+.*$/, (m) => JUNK.test(m) ? '' : m).trim();
}
function simplifyTrack(t) {
  if (!t || t.type !== 'track' || t.is_local || !t.uri?.startsWith('spotify:track:')) return null;
  return {
    uri: t.uri, name: cleanTitle(t.name), artist: t.artists?.[0]?.name || '?',
    year: (t.album?.release_date || '').slice(0, 4), dur: (t.duration_ms || 0) / 1000,
  };
}
async function fetchPlaylistTracks(link) {
  const id = (String(link).match(/playlist[\/:]([A-Za-z0-9]+)/) || [])[1] || String(link).trim();
  const out = [];
  try {
    for (let offset = 0; offset < 500; offset += 100) {
      const j = await spApi(`/playlists/${id}/tracks?limit=100&offset=${offset}`);
      out.push(...(j.items || []).map(it => simplifyTrack(it.track || it.item)).filter(Boolean));
      if (!j.next) break;
    }
  } catch (e) {
    if (e.status === 404 || e.status === 403) throw new Error('fant ikke spillelista. Spotifys egne spillelister (f.eks. «All Out 80s») er sperret for nye apper – lag en egen kopi i Spotify-appen, og sjekk at den er offentlig');
    throw e;
  }
  return out;
}
async function searchTracks(q) {
  const out = [];
  for (let offset = 0; offset < 50; offset += 10) {   // små sider – virker også der Spotify begrenser «limit»
    const j = await spApi('/search?' + new URLSearchParams({ q, type: 'track', limit: '10', offset: String(offset) }));
    const items = j.tracks?.items || [];
    out.push(...items.map(simplifyTrack).filter(Boolean));
    if (items.length < 10) break;
  }
  return out;
}
function generateRound(r, tracks) {
  // Fjern duplikater (samme låt i flere versjoner) og bland
  const seen = new Set();
  const pool = (r.keepOrder ? tracks : shuffle(tracks)).filter(t => { const k = norm(t.name) + '|' + norm(t.artist); if (seen.has(k) || !t.name) return false; seen.add(k); return true; });
  if (pool.length < 4) throw new Error(`for få låter (${pool.length}) – trenger minst 4`);
  const asks = !r.ask || r.ask === 'mix' ? ['title', 'artist', 'year'] : [r.ask];
  const thisYear = new Date().getFullYear();
  const picks = pool.slice(0, Math.min(Number(r.count) || 5, pool.length));
  const distinct = (vals, not) => { const s = new Set([norm(not)]); return shuffle(vals).filter(v => { const k = norm(v); if (!k || s.has(k)) return false; s.add(k); return true; }); };
  return picks.map((t, i) => {
    let ask = asks[i % asks.length], correct = null, wrong = [];
    if (ask === 'artist') { wrong = distinct(pool.map(x => x.artist), t.artist).slice(0, 3); correct = t.artist; }
    if (ask === 'year') {
      const y = Number(t.year);
      if (y) { wrong = shuffle([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]).map(o => y + o).filter(v => v <= thisYear).slice(0, 3).map(String); correct = String(y); }
    }
    if (wrong.length < 3) { ask = 'title'; wrong = distinct(pool.map(x => x.name), t.name).slice(0, 3); correct = t.name; }
    let choices = shuffle([correct, ...wrong]);
    if (ask === 'year') choices = choices.sort();   // årstall i stigende rekkefølge
    const clip = Number(r.clip) || 0;
    const start = t.dur ? Math.max(0, Math.min(Number(r.start ?? 30), t.dur - (clip || 20) - 5)) : Number(r.start ?? 30);
    return {
      text: { title: 'Hvilken låt er dette?', artist: 'Hvem er artisten?', year: 'Hvilket år kom denne?' }[ask],
      media: { kind: 'spotify', track: t.uri, start: Math.round(start), ...(clip ? { steps: [clip] } : {}) },
      choices, correct: choices.indexOf(correct),
      answer: `${t.artist} – ${t.name}${ask === 'year' ? ` (${t.year})` : ''}`,
    };
  });
}
// ---------- Spill fra spørsmålsbanken ----------
// Musikkvarianter: låter fra Spotify-søk/spilleliste, minst nylig spilt først
async function spotifyQuestions(v, n) {
  if (!spotifyAuth?.access) throw new Error('Spotify er ikke innlogget');
  const search = Array.isArray(v.search) ? v.search[Math.floor(Math.random() * v.search.length)] : v.search;
  const tracks = v.playlist ? await fetchPlaylistTracks(v.playlist) : await searchTracks(search);
  const fresh = tracks.map(t => ({ t, h: bank.history['sp:' + t.uri] || 0, r: Math.random() })).sort((a, b) => a.h - b.h || a.r - b.r).map(o => o.t);
  return generateRound({ ...v, count: n, keepOrder: true }, fresh).map(q => {
    const out = { ...q, _keys: ['sp:' + q.media.track] };
    if (v.mode === 'buzz') {   // f.eks. «Intro 1–3–5» med quizmaster: buzz uten alternativer
      delete out.choices; delete out.correct;
      out.mode = 'buzz'; out.media = { ...out.media, steps: v.steps || [1, 3, 5] }; out.points = v.points || [3, 2, 1];
      out.text = v.text || out.text;
    }
    return out;
  });
}
async function buildGame() {
  if (state.building) return false;
  state.building = true; broadcast();
  try {
    const setup = { ...state.setup, cats: state.setup.cats || categoriesCache.map(c => c.id) };
    const { rounds, notes } = await bank.makeRounds(setup, { auto: !!quiz.auto, spotifyQuestions, spotifyOk: !!spotifyAuth?.access });
    quizRaw.rounds = rounds;
    quiz = buildQuiz();
    state.resolved = {}; state.ytCheck = {};
    state.playlistInfo = notes.length ? '⚠ ' + notes.join(' · ') : '';
    if (notes.length) console.log('  Merknader: ' + notes.join(' · '));
    console.log(`  Nytt spill: ${quiz.rounds.length} runder, ${quiz.questions.length} spørsmål`);
    io.to('tv').emit('spotifyTracks', spotifyTrackList());
    io.to('tv').emit('youtubeIds', youtubeIds());
  } catch (e) {
    console.error('  Kunne ikke lage spill:', e);
    state.playlistInfo = '⚠ Kunne ikke lage spill: ' + e.message;
  } finally { state.building = false; }
  broadcast();
  return quiz.questions.length > 0;
}
function applySetup(s) {
  if (!BANK_MODE || !['lobby', 'end'].includes(state.phase) || !s) return;
  const ids = new Set(categoriesCache.map(c => c.id));
  if (Array.isArray(s.cats)) state.setup.cats = s.cats.filter(id => ids.has(id));
  if (s.perRound != null) { state.setup.perRound = Math.max(3, Math.min(10, Number(s.perRound) || 5)); state.setup.total = null; }
  if (s.total != null) state.setup.total = Math.max(5, Math.min(100, Number(s.total) || 20));
  broadcast();
}
// Bytt spillvariant (fra landingssiden). Bare mellom spill – med force avbrytes et spill som pågår.
function switchGame(id, force) {
  if (!BANK_MODE) return { ok: false, error: 'Kjører med fast quizfil' };
  if (!GAMES.some(g => g.id === id)) return { ok: false, error: 'Ukjent spill' };
  if (!force && !['lobby', 'end'].includes(state.phase)) return { ok: false, busy: true, error: 'Et spill pågår' };
  clearAuto(); clearDeadline();
  gameId = id;
  quiz = loadQuiz();
  Object.assign(state, { qIndex: -1, phase: 'lobby', step: -1, buzz: null, lockedOut: [], answers: {}, awarded: {}, bluff: null, playlistInfo: '', resolved: {} });
  state.setup = { cats: null, perRound: 5, total: null };
  for (const t of Object.values(state.teams)) { t.score = 0; t.jokerRound = null; }
  tvCmd({ type: 'pause' });
  io.to('tv').emit('youtubeIds', youtubeIds());
  io.to('tv').emit('spotifyTracks', spotifyTrackList());
  broadcast();
  console.log(`  Spill valgt: ${game().name}`);
  return { ok: true };
}

// Autopilot: start (eller spill igjen) – fra TV-en eller spilleder-mobilen
async function autoStartGame() {
  if (!quiz.auto || !['lobby', 'end'].includes(state.phase)) return;
  if (BANK_MODE) return startBankGame();   // nytt, tilfeldig sett med spørsmål hver gang
  if (state.phase === 'end') {
    for (const x of Object.values(state.teams)) { x.score = 0; x.jokerRound = null; }
    await expandPlaylists();   // nye tilfeldige låter i spilleliste-rundene
  } else await expanding;     // vent hvis rundene fortsatt lages
  if (!['lobby', 'end'].includes(state.phase)) return;
  loadQuestion(0);
}
async function startBankGame() {
  if (!['lobby', 'end'].includes(state.phase)) return;
  for (const x of Object.values(state.teams)) { x.score = 0; x.jokerRound = null; }
  state.qIndex = -1;
  if (await buildGame()) loadQuestion(0);
}

// Lager (nye, tilfeldige) spørsmål for alle spilleliste-/søkerunder. Bare mellom spill – aldri midt i et.
let expanding = null;
function expandPlaylists() {
  if (expanding) return expanding;
  expanding = (async () => {
    const list = (quizRaw.rounds || []).map((r, i) => [r, i]).filter(([r]) => isAutoRound(r));
    if (!list.length) return;
    if (!['lobby', 'end'].includes(state.phase)) return;
    if (!spotifyAuth?.access) { state.playlistInfo = '🎵 Spilleliste-rundene lages når Spotify er innlogget på TV-siden'; broadcast(); return; }
    const info = [];
    for (const [r, i] of list) {
      try {
        const tracks = r.playlist ? await fetchPlaylistTracks(r.playlist) : await searchTracks(r.search);
        playlistGen[i] = generateRound(r, tracks);
        info.push(`✓ ${r.name}: ${playlistGen[i].length} spørsmål`);
      } catch (e) { playlistGen[i] = []; info.push(`⚠ ${r.name}: ${e.message}`); }
    }
    if (!['lobby', 'end'].includes(state.phase)) return;   // spillet startet mens vi hentet
    quiz = buildQuiz();
    state.resolved = {};
    state.playlistInfo = info.join(' · ');
    console.log('  Spilleliste-runder: ' + state.playlistInfo);
    io.to('tv').emit('spotifyTracks', spotifyTrackList());
    io.to('host').emit('toast', state.playlistInfo);
    broadcast();
  })().finally(() => { expanding = null; });
  return expanding;
}

// ---------- Flyt ----------
let deadlineTimer = null;
function clearDeadline() { clearTimeout(deadlineTimer); state.deadline = 0; }

// ---------- Autopilot (uten quizmaster) ----------
// lobby -> (en mobil trykker Start) -> rundeintro (auto) -> spørsmål: media starter, nedtelling,
// stenger når alle har svart eller tiden er ute -> fasit (auto) -> neste spørsmål ...
let autoTimers = [];
function clearAuto() { autoTimers.forEach(clearTimeout); autoTimers = []; state.autoNextAt = 0; state.waitingMedia = false; }
function after(secs, fn) { autoTimers.push(setTimeout(fn, secs * 1000)); }
function startDeadline() {
  const q = cur();
  if (!q || state.phase !== 'question' || state.deadline) return;
  state.waitingMedia = false;
  const voting = q.mode === 'bluff' && state.bluff?.stage === 'vote';
  const secs = voting ? q.voteTimer : (q.timer || 20);
  state.openedAt = Date.now();
  state.deadline = state.openedAt + secs * 1000;
  clearTimeout(deadlineTimer);
  // Bløff: skrivetiden ute -> avstemning; ellers -> fasit
  deadlineTimer = setTimeout(() => { state.deadline = 0; q.mode === 'bluff' && !voting ? bluffVote() : reveal(); }, secs * 1000);
  // Bilder avsløres gradvis mens tiden går
  if (['image', 'satellite', 'multi'].includes(q.media.kind) && q.steps.length > 1) {
    for (let k = 1; k < q.steps.length; k++) after(secs * k / q.steps.length, () => {
      if (state.phase === 'question') { state.step = k; broadcast(); }
    });
  }
  broadcast();
}
function autoBeginQuestion() {
  const q = cur();
  if (!quiz.auto || !q || state.phase !== 'question' || state.deadline || state.waitingMedia) return;
  if (q.media.kind === 'multi') { state.step = 0; startDeadline(); return; }   // hintene kommer etter hvert
  if (['spotify', 'youtube', 'audio'].includes(q.media.kind)) {
    state.step = 0;
    tvCmd({ type: 'step', step: 0 });
    // Nedtellingen starter når TV-en melder at lyden/videoen spiller (maks 6 s venting)
    state.waitingMedia = true;
    after(6, startDeadline);
    broadcast();
  } else startDeadline();
}
function autoAfterLoad() {
  if (!quiz.auto) return;
  if (state.phase === 'roundIntro') {
    state.autoNextAt = Date.now() + quiz.auto.intro * 1000;
    after(quiz.auto.intro, startRound);
    broadcast();
  } else after(1.5, autoBeginQuestion);   // gi TV-en et øyeblikk til å laste låta
}
function autoMaybeAllAnswered() {
  if (!quiz.auto || state.phase !== 'question') return;
  const active = Object.values(state.teams).filter(t => t.connected);
  if (!active.length) return;
  if (cur()?.mode === 'bluff' && state.bluff?.stage === 'write') {
    if (active.every(t => state.bluff.lies[t.id])) after(1, bluffVote);
    return;
  }
  if (active.every(t => state.answers[t.id])) after(1, reveal);
}

// ---------- Bløff ----------
// 1) Lagene skriver en troverdig løgn  2) alle løgnene + sannheten vises, lagene stemmer  3) fasit
function bluffVote() {
  const q = cur();
  if (!q || q.mode !== 'bluff' || state.phase !== 'question' || state.bluff?.stage !== 'write') return;
  clearDeadline(); clearAuto();
  const opts = [{ text: displayAnswer(q), truth: true, by: [], house: false }];
  const find = (t) => opts.find(o => norm(o.text) === norm(t));
  for (const [id, lie] of Object.entries(state.bluff.lies)) {
    const same = find(lie);
    if (same) { if (!same.truth) same.by.push(id); }   // to lag skrev det samme: de deler løgnen
    else opts.push({ text: lie, truth: false, by: [id], house: false });
  }
  // Få lag: fyll opp med husets løgner så det blir minst 4 alternativer
  for (const f of shuffle(q.fakes)) { if (opts.length >= 4) break; if (!find(f)) opts.push({ text: f, truth: false, by: [], house: true }); }
  state.bluff.options = shuffle(opts);
  state.bluff.stage = 'vote';
  state.answers = {};
  if (quiz.auto) startDeadline(); else broadcast();
}

function loadQuestion(i, skipIntro = false) {
  if (i < 0) return;
  // Autopilot: hopp over YouTube-videoer som TV-en har sjekket at ikke kan spilles her
  let introFromSkipped = false;
  if (quiz.auto) {
    while (quiz.questions[i]?.media.kind === 'youtube' && state.ytCheck[quiz.questions[i].media.id] && state.ytCheck[quiz.questions[i].media.id] !== 'ok') {
      if (quiz.questions[i].firstInRound && quiz.questions[i + 1]?.roundIndex === quiz.questions[i].roundIndex) introFromSkipped = true;
      i++;
    }
  }
  if (i >= quiz.questions.length) { endQuiz(); return; }
  clearDeadline();
  state.qIndex = i;
  const q = cur();
  state.phase = (q.firstInRound || introFromSkipped) && !skipIntro ? 'roundIntro' : 'question';
  state.step = ['image', 'satellite', 'none'].includes(q.media.kind) ? 0 : -1;
  state.playing = false;
  state.buzz = null;
  state.lockedOut = [];
  state.answers = {};
  state.awarded = {};
  state.bluff = q.mode === 'bluff' ? { stage: 'write', lies: {}, options: null } : null;
  state.openedAt = Date.now();
  clearAuto();
  tvCmd({ type: 'load', qIndex: i });
  broadcast();
  autoAfterLoad();
}
function startRound() {
  if (state.phase !== 'roundIntro') return;
  clearAuto();
  state.phase = 'question';
  state.openedAt = Date.now();
  broadcast();
  if (quiz.auto) after(1, autoBeginQuestion);
}
function closeAnswers() {
  if (state.phase !== 'question') return;
  if (cur()?.mode === 'bluff' && state.bluff?.stage === 'write') return bluffVote();   // skrivetiden ute -> stem
  clearDeadline();
  state.phase = cur()?.mode === 'buzz' || cur()?.mode === 'oral' ? 'question' : 'closed';
  broadcast();
}
function showAnswers() {
  if (!['question', 'closed'].includes(state.phase)) return;
  clearDeadline();
  state.phase = 'answers';
  broadcast();
}
function reveal() {
  if (!cur() || ['lobby', 'roundIntro', 'reveal', 'end'].includes(state.phase)) return;
  clearDeadline();
  if (cur().mode !== 'buzz' && cur().mode !== 'oral') scoreQuestion();
  state.phase = 'reveal';
  state.buzz = null;
  state.step = Math.max(state.step, cur().steps.length - 1);
  tvCmd({ type: 'reveal' });
  clearAuto();
  if (quiz.auto) {
    state.autoNextAt = Date.now() + quiz.auto.reveal * 1000;
    after(quiz.auto.reveal, () => loadQuestion(state.qIndex + 1));
  }
  broadcast();
}
function endQuiz() {
  clearDeadline();
  clearAuto();
  state.phase = 'end';
  state.buzz = null;
  tvCmd({ type: 'pause' });
  broadcast();
}

// ---------- Sockets ----------
let nextTeamId = 1;

io.on('connection', (socket) => {
  const role = socket.handshake.query.role;

  if (role === 'tv') {
    socket.join('tv');
    state.tv = { connected: true, ready: false, message: 'TV koblet til' };
    socket.emit('state', publicState(true));
    socket.emit('spotifyTracks', spotifyTrackList());
    socket.emit('youtubeIds', youtubeIds());
    broadcast();
    socket.on('tvStatus', (s) => { state.tv = { connected: true, ...s }; broadcast(); });
    socket.on('resolved', (map) => { Object.assign(state.resolved, map); broadcast(); });
    socket.on('ytChecked', (map) => { Object.assign(state.ytCheck, map); broadcast(); });
    socket.on('clipStarted', () => { if (state.waitingMedia) startDeadline(); });
    // Autopilot: startskjermen på TV-en kan velge kategorier og starte quizen (med mus)
    socket.on('setup', (s) => { if (quiz.auto) applySetup(s); });
    socket.on('autoStart', () => { if (quiz.auto) autoStartGame(); });
    socket.on('playback', ({ playing }) => {
      if (state.playing !== !!playing) { state.playing = !!playing; broadcast(); }
    });
    socket.on('disconnect', () => {
      if (!io.sockets.adapter.rooms.get('tv')?.size) { state.tv = { connected: false, ready: false, message: 'TV-siden er lukket' }; broadcast(); }
    });
    return;
  }

  if (role === 'host') {
    socket.join('host');
    socket.emit('hostState', hostState());

    socket.on('load', (i) => loadQuestion(Number(i)));
    socket.on('next', () => loadQuestion(state.qIndex + 1));
    socket.on('prev', () => loadQuestion(state.qIndex - 1, true));
    socket.on('startRound', startRound);

    socket.on('playStep', (k) => {
      const q = cur();
      if (!q || !q.steps.length || !['question', 'closed', 'answers'].includes(state.phase)) return;
      const step = Math.max(0, Math.min(Number(k), q.steps.length - 1));
      state.step = Math.max(state.step, step);
      state.buzz = null;
      tvCmd({ type: 'step', step });
      broadcast();
    });
    socket.on('playFull', () => tvCmd({ type: 'playFull' }));
    socket.on('pause', () => tvCmd({ type: 'pause' }));
    socket.on('resume', () => tvCmd({ type: 'resume' }));

    socket.on('startTimer', () => {
      const q = cur();
      if (!q || state.phase !== 'question') return;
      const secs = q.mode === 'bluff' && state.bluff?.stage === 'vote' ? q.voteTimer : (q.timer || 30);
      clearTimeout(deadlineTimer);
      state.deadline = Date.now() + secs * 1000;
      deadlineTimer = setTimeout(() => { state.deadline = 0; closeAnswers(); }, secs * 1000);
      broadcast();
    });
    socket.on('closeAnswers', closeAnswers);
    socket.on('bluffVote', bluffVote);
    socket.on('showAnswers', showAnswers);
    socket.on('reveal', reveal);
    socket.on('override', ({ teamId, value }) => {
      const a = state.answers[teamId];
      if (a && state.phase !== 'reveal') { a.override = value; broadcast(); }
    });

    socket.on('judge', (correct) => {
      const q = cur();
      const t = state.teams[state.buzz];
      if (!t || !q) return;
      if (correct) {
        award(t.id, q.points[Math.max(0, Math.min(state.step, q.points.length - 1))] ?? 1);
        reveal();
      } else {
        state.lockedOut.push(t.id);
        state.buzz = null;
        broadcast();
      }
    });
    socket.on('clearBuzz', () => { state.buzz = null; broadcast(); });
    socket.on('score', ({ teamId, delta }) => {
      const t = state.teams[teamId];
      if (t) { t.score += Number(delta) || 0; broadcast(); }
    });
    socket.on('removeTeam', (teamId) => { dropTeam(teamId); broadcast(); });
    socket.on('lobby', () => { clearDeadline(); clearAuto(); state.phase = 'lobby'; state.buzz = null; tvCmd({ type: 'pause' }); broadcast(); });
    socket.on('end', endQuiz);
    socket.on('reloadQuiz', () => {
      try {
        clearAuto(); clearDeadline(); quiz = loadQuiz(); state.resolved = {}; state.ytCheck = {}; state.qIndex = -1; state.phase = 'lobby';
        io.to('tv').emit('youtubeIds', youtubeIds());
        io.to('tv').emit('spotifyTracks', spotifyTrackList());
        socket.emit('toast', `Quiz lastet (${quiz.questions.length} spørsmål)`);
        playlistGen = {}; expandPlaylists();
      } catch (e) { socket.emit('toast', 'Feil i quiz.json: ' + e.message); }
      broadcast();
    });
    socket.on('setup', applySetup);
    socket.on('startGame', () => { if (BANK_MODE) startBankGame(); });
    socket.on('resetGame', () => {
      for (const t of Object.values(state.teams)) { t.score = 0; t.jokerRound = null; }
      clearDeadline(); clearAuto(); state.qIndex = -1; state.phase = 'lobby'; broadcast();
      expandPlaylists();   // nye tilfeldige låter i spilleliste-rundene
    });
    return;
  }

  // ----- Spiller (mobil) -----
  socket.join('players');
  socket.emit('state', publicState(false));
  let myTeam = null;
  const mine = () => (myTeam && state.teams[myTeam.id]) || null;
  // Andre mobiler som er koblet til samme lag
  const others = (id) => [...io.of('/').sockets.values()].some(s => s !== socket && s.data.teamId === id);

  socket.on('join', ({ name, teamId }, ack) => {
    if (teamId && state.teams[teamId]) myTeam = state.teams[teamId];
    else {
      const clean = String(name || '').trim().slice(0, 24);
      if (!clean) return ack?.({ error: 'Skriv inn et lagnavn' });
      const existing = Object.values(state.teams).find(t => t.name.toLowerCase() === clean.toLowerCase());
      myTeam = existing || { id: String(nextTeamId++), name: clean, score: 0, jokerRound: null };
      state.teams[myTeam.id] = myTeam;
    }
    myTeam.connected = true;
    socket.data.teamId = myTeam.id;
    ack?.({ teamId: myTeam.id, name: myTeam.name, answer: state.answers[myTeam.id]?.value ?? null });
    broadcast();
  });

  socket.on('buzz', () => {
    const t = mine(); const q = cur();
    if (!t || !q || q.mode !== 'buzz') return;
    if (state.phase !== 'question' || state.buzz || state.step < 0 || state.lockedOut.includes(t.id)) return;
    state.buzz = t.id;   // første melding som når serveren vinner
    tvCmd({ type: 'pause' });
    io.to('tv').emit('buzzSound');
    broadcast();
  });

  socket.on('answer', (value, ack) => {
    const t = mine(); const q = cur();
    if (!t || !q || state.phase !== 'question' || !['choice', 'text', 'number', 'map', 'order', 'bluff'].includes(q.mode)) return ack?.({ error: 'Svar er stengt' });
    let v = value;
    if (q.mode === 'bluff' && state.bluff?.stage === 'write') {
      // Løgnen: ikke tom, ikke for lang – og ikke sannheten
      const lie = String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, 70);
      if (!lie) return ack?.({ error: 'Skriv en løgn først' });
      if (autoCorrectText(q, lie) || norm(lie) === norm(displayAnswer(q))) return ack?.({ error: 'Det er jo sant! 😅 Skriv en løgn i stedet' });
      if (quiz.auto && state.bluff.lies[t.id]) return ack?.({ error: 'Dere har allerede levert' });
      state.bluff.lies[t.id] = lie;
      ack?.({ ok: true });
      broadcast();
      autoMaybeAllAnswered();
      return;
    }
    if (q.mode === 'bluff') {
      // Stemme: et alternativ – men ikke deres egen løgn
      const i = Number(value), o = state.bluff?.options?.[i];
      if (!o) return ack?.({ error: 'Velg et alternativ' });
      if (o.by.includes(t.id)) return ack?.({ error: 'Dere kan ikke stemme på deres egen løgn!' });
      v = i;
    }
    if (q.mode === 'choice') { v = Number(value); if (!(v >= 0 && v < (q.choices?.length || 0))) return; }
    if (q.mode === 'text') v = String(value ?? '').trim().slice(0, 80);
    if (q.mode === 'number') { v = Number(String(value).replace(',', '.').replace(/\s/g, '')); if (!Number.isFinite(v)) return ack?.({ error: 'Skriv et tall' }); }
    if (q.mode === 'order') {
      const n = q.items?.length || 0;
      if (!Array.isArray(value) || value.length !== n || new Set(value.map(Number)).size !== n || value.some(x => !(x >= 0 && x < n))) return ack?.({ error: 'Velg alle i rekkefølge' });
      v = value.map(Number);
    }
    if (q.mode === 'map') {
      const lat = Number(value?.lat), lon = Number(value?.lon);
      if (!(Math.abs(lat) <= 90 && Number.isFinite(lon))) return ack?.({ error: 'Sett en nål på kartet' });
      const wrapped = ((lon + 180) % 360 + 360) % 360 - 180;   // kartet kan være scrollet rundt jorda
      v = [Math.round(lat * 1e5) / 1e5, Math.round(wrapped * 1e5) / 1e5];
    }
    const prev = state.answers[t.id];
    if (quiz.auto && prev) return ack?.({ error: 'Du har allerede svart' });
    if (state.waitingMedia) return ack?.({ error: 'Vent til klippet starter' });
    state.answers[t.id] = { value: v, at: Date.now(), override: null };
    if (prev && q.mode !== 'choice') state.answers[t.id].at = prev.at; // tid = første svar (for fartsbonus)
    ack?.({ ok: true });
    broadcast();
    autoMaybeAllAnswered();
  });

  // Autopilot: spilleder-laget (👑) kan velge og starte fra mobilen; de andre ser bare valgene
  const isLeader = () => quiz.auto && mine() && mine().id === leaderId();
  socket.on('setup', (s) => { if (isLeader()) applySetup(s); });
  socket.on('autoStart', () => { if (isLeader()) autoStartGame(); });
  socket.on('giveLeader', (teamId) => {
    if (isLeader() && state.teams[teamId]?.connected) { state.leader = String(teamId); broadcast(); }
  });
  // 👑 kan fjerne andre lag (ikke seg selv) i lobbyen og etter quizen
  socket.on('removeTeam', (teamId) => {
    const id = String(teamId);
    if (!isLeader() || id === mine().id || !state.teams[id] || !['lobby', 'end'].includes(state.phase)) return;
    dropTeam(id); broadcast();
  });

  socket.on('joker', (ack) => {
    const t = mine(); const q = cur();
    if (!t || !q || state.phase !== 'roundIntro' || t.jokerRound != null) return ack?.({ error: 'Joker kan bare brukes på rundens startskjerm' });
    t.jokerRound = q.roundIndex;
    ack?.({ ok: true });
    broadcast();
  });

  // «Bytt lag»: laget fjernes, med mindre en annen mobil fortsatt er med på det
  socket.on('leave', () => {
    const t = mine(); myTeam = null; socket.data.teamId = null;
    if (!t) return;
    if (others(t.id)) return broadcast();
    delete state.teams[t.id]; delete state.answers[t.id];
    if (state.buzz === t.id) state.buzz = null;
    broadcast();
  });

  socket.on('disconnect', () => {
    const t = mine(); if (!t || others(t.id)) return;
    t.connected = false; t.leftAt = Date.now(); broadcast();
    if (quiz.auto && state.leader === t.id) setTimeout(broadcast, LEADER_GRACE + 200);   // gi 👑 videre hvis laget ikke kommer tilbake
  });
});

server.listen(PORT, () => {
  expandPlaylists();
  console.log(`\n  Partyquiz kjører! (${BANK_MODE ? `spørsmålsbank – ${game().name}` : path.basename(QUIZ_FILE)}${!BANK_MODE && quiz.auto ? ' – autopilot, ingen quizmaster' : ''})\n`);
  if (BANK_MODE) console.log(`  Start her (velg spill, på PC-en):  http://localhost:${PORT}/`);
  console.log(`  TV (åpne på PC-en, koble til TV):  http://localhost:${PORT}/tv`);
  console.log(`  Quizmaster (PC eller mobil):       ${publicUrl('/host')}`);
  console.log(`  Deltakere (QR-kode vises på TV):   ${JOIN_URL}\n`);
  if (chromebook && joinHost() === detectedIp) console.log(`  ⚠ Chromebook: mobilene når ikke ${detectedIp}. Skriv inn Chromebookens wifi-adresse på startsiden,
    eller start med:  npm start -- --ip 192.168.x.x   (og slå på viderekobling av port ${PORT} under Linux-innstillingene)\n`);
});
