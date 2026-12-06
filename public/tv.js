// Partyquiz – TV-side (storskjerm).
// Spiller Spotify (Web Playback SDK) og YouTube (IFrame API), avslører bilder og viser svar/poeng.

// To adresser for samme side:
//  - http://localhost:PORT/tv  – selve storskjermen. YouTube blokkerer mange videoer på IP-adresser, men godtar "localhost".
//  - http://127.0.0.1:PORT/tv  – brukes bare til Spotify-innlogging (Spotify krever 127.0.0.1 som redirect).
// Innloggingen lagres på den lokale serveren, så localhost-siden kan hente den.
const PORT_PART = location.port ? ':' + location.port : '';
const LOGIN_ORIGIN = `http://127.0.0.1${PORT_PART}`;
const TV_URL = `http://localhost${PORT_PART}/tv`;
const REDIRECT_URI = `${LOGIN_ORIGIN}/tv`;
const LOGIN_MODE = location.hostname === '127.0.0.1';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const SCOPES = 'streaming user-read-email user-read-private user-modify-playback-state user-read-playback-state playlist-read-private playlist-read-collaborative';
const VOLUME = 0.8;
const LETTERS = 'ABCDEFGHIJKL'.split('');

// I innloggingsmodus skal siden ikke registrere seg som TV hos serveren
const socket = LOGIN_MODE ? { on() {}, emit() {} } : io({ query: { role: 'tv' } });
let S = null;                 // siste tilstand fra server
let clockOffset = 0;          // serverNow - Date.now()
let resolved = {};            // qIndex -> spotify-treff
let spotifyTracks = [];
let player = null, deviceId = null, useSpotify = true;
let started = false;

// =====================================================================
// Spotify-innlogging (PKCE – ingen hemmelighet trengs)
// =====================================================================
let auth = null;   // { clientId, access, refresh, expiresAt } – lagret på den lokale serveren
async function loadAuth() {
  try { const r = await fetch('/api/spotify'); auth = await r.json(); } catch { auth = null; }
  if (!auth || !auth.clientId) auth = null;
}
async function saveAuth(a) {
  auth = a;
  await fetch('/api/spotify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(a) });
}
async function clearAuth() { auth = null; await fetch('/api/spotify', { method: 'DELETE' }).catch(() => {}); }

const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// Kjører på 127.0.0.1: sender brukeren til Spotify
async function startLogin(clientId) {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(64)));
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  sessionStorage.setItem('pq_verifier', verifier);
  sessionStorage.setItem('pq_client', clientId);
  location.href = 'https://accounts.spotify.com/authorize?' + new URLSearchParams({
    client_id: clientId, response_type: 'code', redirect_uri: REDIRECT_URI,
    scope: SCOPES, code_challenge_method: 'S256', code_challenge: challenge,
  });
}
async function tokenRequest(clientId, params) {
  const r = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, ...params }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error_description || j.error || 'Innlogging feilet');
  return { access: j.access_token, refresh: j.refresh_token, expiresAt: Date.now() + (j.expires_in - 60) * 1000 };
}
// Kjører på 127.0.0.1: starter innlogging, tar imot svaret fra Spotify og sender brukeren videre til localhost
async function handleLoginMode() {
  const p = new URLSearchParams(location.search);
  document.body.innerHTML = '<div class="setup panel"><h1>Spotify-innlogging …</h1></div>';
  try {
    if (p.get('login')) return startLogin(p.get('login'));
    if (p.get('error')) alert('Spotify sa nei: ' + p.get('error'));
    if (p.get('code')) {
      const clientId = sessionStorage.getItem('pq_client');
      const t = await tokenRequest(clientId, { grant_type: 'authorization_code', code: p.get('code'), redirect_uri: REDIRECT_URI, code_verifier: sessionStorage.getItem('pq_verifier') });
      await saveAuth({ clientId, ...t });
    }
  } catch (e) { alert('Innlogging feilet: ' + e.message); }
  location.replace(TV_URL);
}
// Fornyelse skjer på serveren (den bruker også Spotify til spilleliste-runder, og Spotify bytter
// refresh-token ved hver fornyelse – to steder som fornyet hver for seg ville slått hverandre ut).
async function accessToken() {
  if (!auth?.access) throw new Error('Ikke logget inn');
  if (Date.now() > auth.expiresAt) {
    const r = await fetch('/api/spotify/token');
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access) throw new Error(j.error || 'Kunne ikke fornye Spotify-innloggingen');
    auth = { ...auth, access: j.access, expiresAt: j.expiresAt };
  }
  return auth.access;
}
async function api(method, pathname, body) {
  const r = await fetch('https://api.spotify.com/v1' + pathname, {
    method, headers: { Authorization: 'Bearer ' + await accessToken(), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (r.status === 204) return null;
  const text = await r.text();
  const j = text ? JSON.parse(text) : null;
  if (!r.ok) throw new Error(j?.error?.message || ('Spotify-feil ' + r.status));
  return j;
}

let lastStatus = null;
function status(msg, ready = true) {
  $('status').textContent = msg;
  lastStatus = { ready, message: msg };
  socket.emit('tvStatus', lastStatus);
}
// Send status på nytt hvis serveren har startet på nytt
socket.on('connect', () => {
  if (lastStatus) socket.emit('tvStatus', lastStatus);
  if (spotifyTracks.length) resolveTracks();
});

// =====================================================================
// Spotify-avspiller
// =====================================================================
let playerReady;
function initSpotify() {
  return new Promise((created) => {
    let ready; playerReady = new Promise(r => { ready = r; });
    window.onSpotifyWebPlaybackSDKReady = () => {
      player = new Spotify.Player({
        name: 'Partyquiz TV',
        getOAuthToken: (cb) => accessToken().then(cb).catch(e => status('Token-feil: ' + e.message, false)),
        volume: VOLUME,
      });
      player.addListener('ready', async ({ device_id }) => {
        deviceId = device_id;
        try { await api('PUT', '/me/player', { device_ids: [device_id], play: false }); } catch { /* ok */ }
        status('Spotify klar ✓');
        ready();
      });
      player.addListener('not_ready', () => status('Spotify mistet forbindelsen', false));
      player.addListener('initialization_error', ({ message }) => { status('Spotify init-feil: ' + message, false); ready(); });
      player.addListener('authentication_error', ({ message }) => { status('Spotify-innloggingsfeil: ' + message + ' – logg inn på nytt', false); clearAuth(); ready(); });
      player.addListener('account_error', () => { status('Spotify Premium kreves', false); ready(); });
      player.addListener('playback_error', ({ message }) => {
        if (/not allowed/i.test(message)) { console.warn('Spotify:', message); return; } // ufarlig (pause når ingenting spiller)
        // Spotify har sluppet låta (f.eks. etter lang pause) – last den på nytt neste gang
        if (/no list was loaded/i.test(message)) { console.warn('Spotify:', message); spPrepared = null; return; }
        status('Spotify-avspillingsfeil: ' + message);
      });
      player.addListener('player_state_changed', (s) => {
        spPlaying = !!s && !s.paused;
        // Vakt: låta skal bare forberedes – hvis Spotify starter den for sent (etter at vi ga opp å vente), pause den
        if (spPlaying && spSilent && !spPreparing) player.pause().catch(() => {});
        reportPlaying();
        if (spPlaying) {
          // Bare vekk ventere som venter på akkurat denne låta (eller hvilken som helst låt)
          const t = s.track_window?.current_track;
          const uris = [t?.uri, t?.linked_from?.uri].filter(Boolean);
          for (let k = spWaiters.length - 1; k >= 0; k--) {
            const w = spWaiters[k];
            if (!w.uri || uris.includes(w.uri)) { spWaiters.splice(k, 1); w.fn(s); }
          }
        }
      });
      created();
    };
    const sc = document.createElement('script');
    sc.src = 'https://sdk.scdn.co/spotify-player.js';
    document.head.appendChild(sc);
  });
}

let spPlaying = false, spPrepared = null, spTimer = null;
// spSilent: ingen låt skal høres nå (bare forberedelse). spPreparing: spPrepare venter selv på at låta starter.
let spSilent = false, spPreparing = false;
const spWaiters = [];
const spWaitPlaying = (ms = 4000, uri = null) => new Promise((res) => {
  const w = { uri, fn: (s) => { clearTimeout(t); res(s); } };
  const t = setTimeout(() => { const k = spWaiters.indexOf(w); if (k >= 0) spWaiters.splice(k, 1); res(null); }, ms);
  spWaiters.push(w);
});
let spBusy = Promise.resolve();
const spQueue = (fn) => (spBusy = spBusy.then(fn).catch(e => status('Spotify: ' + e.message)));
const spOk = () => player && deviceId;

// Laster låta i forkant (stille), så klippet starter raskt når quizmasteren trykker
async function spPrepare(uri, startSec) {
  if (!spOk()) return;
  if (!uri) { status('Fant ikke låta i Spotify – sjekk quiz.json'); return; }
  clearTimeout(spTimer);
  spPrepared = null;
  spSilent = true;
  await player.setVolume(0);                      // stille mens låta lastes
  if (spPlaying) await player.pause().catch(() => {});   // stopp forrige låt (den spiller videre etter fasit)
  // Vent til akkurat den nye låta spiller – ikke bare "noe" spiller
  const started = spWaitPlaying(8000, uri);
  spPreparing = true;
  try {
    await api('PUT', `/me/player/play?device_id=${deviceId}`, { uris: [uri], position_ms: Math.round(startSec * 1000) });
    if (!(await started)) {
      // Kom ikke i gang i tide (typisk første låt på en «kald» spiller). Pause uansett og la volumet stå av –
      // vakta i player_state_changed pauser låta hvis den starter senere, og spPlay skrur opp lyden.
      await player.pause().catch(() => {});
      status('Spotify brukte lang tid – låta lastes på nytt når klippet starter');
      return;
    }
  } finally { spPreparing = false; }
  await player.pause();
  await player.seek(Math.round(startSec * 1000));
  await sleep(250);
  const st = await player.getCurrentState();
  if (st && !st.paused) await player.pause();     // sikkerhetsnett
  spPrepared = uri;                               // volumet skrus opp først når klippet spilles (spPlay/spResume)
}
async function spPlay(uri, startSec, duration) {
  if (!spOk() || !uri) return;
  // Sjekk at låta faktisk fortsatt er lastet i spilleren – Spotify kan ha sluppet den
  // Låta kan ligge klar i spilleren selv om forberedelsen ga opp (Spotify startet den for sent og vakta pauset den)
  if (!(await spHasTrack(uri))) await spPrepare(uri, startSec);
  else spPrepared = uri;
  if (spPrepared !== uri) return;   // klarte ikke å laste låta
  clearTimeout(spTimer);
  await player.seek(Math.round(startSec * 1000));
  spSilent = false;
  await player.setVolume(VOLUME);
  const playing = spWaitPlaying(2500);
  await player.resume();
  await playing;                               // tidtaking starter når lyden faktisk spiller
  socket.emit('clipStarted');
  if (duration) spTimer = setTimeout(() => { if (spPlaying) player.pause().catch(() => {}); }, duration * 1000);
}
async function spHasTrack(uri) {
  const st = await player.getCurrentState().catch(() => null);
  const t = st?.track_window?.current_track;
  return !!t && [t.uri, t.linked_from?.uri].includes(uri);
}
// Spotify gir "The operation is not allowed" hvis man pauser noe som ikke spiller
// eller fortsetter uten at en låt er lastet – derfor sjekker vi først.
function spPause() { clearTimeout(spTimer); if (spOk() && spPlaying) player.pause().catch(() => {}); }
function spResume() {
  clearTimeout(spTimer);
  if (!spOk() || !spPrepared || spPlaying) return;
  const uri = spPrepared;
  spQueue(async () => {
    if (await spHasTrack(uri)) { spSilent = false; await player.setVolume(VOLUME); await player.resume().catch(() => {}); }
    else await spPlay(uri, S?.question?.media?.start || 0, null);   // låta var sluppet – last og spill på nytt
  });
}

async function resolveTracks() {
  if (!spOk() || !spotifyTracks.length) return;
  const out = {};
  for (const { i, track } of spotifyTracks) {
    try {
      let t;
      if (/^spotify:track:/.test(track)) t = await api('GET', '/tracks/' + track.split(':')[2]);
      else if (/open\.spotify\.com\/track\//.test(track)) t = await api('GET', '/tracks/' + track.split('/track/')[1].split('?')[0]);
      else t = (await api('GET', '/search?' + new URLSearchParams({ q: track, type: 'track', limit: '1' }))).tracks?.items?.[0];
      out[i] = t ? { uri: t.uri, name: t.name, artist: t.artists.map(a => a.name).join(', '), image: t.album?.images?.[0]?.url || '', year: (t.album?.release_date || '').slice(0, 4) }
        : { uri: null, name: '(ikke funnet)', artist: track };
    } catch (e) { out[i] = { uri: null, name: '(feil: ' + e.message + ')', artist: track }; }
  }
  resolved = out;
  socket.emit('resolved', out);
  status(`Spotify klar ✓ – ${Object.values(out).filter(x => x.uri).length}/${spotifyTracks.length} låter funnet`);
  if (S?.question?.mediaKind === 'spotify') setupMedia();
}

// =====================================================================
// YouTube-avspiller
// =====================================================================
let yt = null, ytReady = false, ytPlaying = false, ytTimer = null, ytPendingDur = null, ytHasPlayed = false;
function initYouTube() {
  window.onYouTubeIframeAPIReady = () => {
    yt = new YT.Player('yt', {
      width: '100%', height: '100%',
      playerVars: { controls: 0, disablekb: 1, rel: 0, iv_load_policy: 3, playsinline: 1, fs: 0, modestbranding: 1, cc_load_policy: 0 },
      events: {
        onReady: () => { ytReady = true; if (S?.question?.mediaKind === 'youtube') setupMedia(); },
        onStateChange: (e) => {
          ytPlaying = e.data === YT.PlayerState.PLAYING;
          if (ytPlaying) {
            ytHasPlayed = true;
            // YouTube slår på undertekster automatisk for dempet video – de avslører svaret
            hideCaptions();
            const m = S?.question?.media;
            if (m?.rate && m.rate !== 1) yt.setPlaybackRate(m.rate);
            if (ytPendingDur) {
              clearTimeout(ytTimer);
              const d = ytPendingDur; ytPendingDur = null;
              socket.emit('clipStarted');
              ytTimer = setTimeout(() => yt.pauseVideo(), d * 1000 / (m?.rate || 1));
            }
          }
          reportPlaying();
          render();
        },
        onApiChange: () => hideCaptions(),
        onError: (e) => status('YouTube-feil ' + e.data + (e.data === 101 || e.data === 150 ? ' (videoen tillater ikke innebygging)' : '')),
      },
    });
  };
  const sc = document.createElement('script');
  sc.src = 'https://www.youtube.com/iframe_api';
  document.head.appendChild(sc);
}
// Sjekker på forhånd at hver YouTube-video i quizen faktisk kan spilles her
// (eiere kan blokkere innebygging – feil 101/150). Resultatet vises i quizmasterpanelet.
let youtubeIds = [], ytCheckRunning = false;
async function checkYouTube() {
  if (ytCheckRunning || !started) return;
  for (let k = 0; k < 50 && !window.YT?.Player; k++) await sleep(200);
  if (!window.YT?.Player || !youtubeIds.length) return;
  ytCheckRunning = true;
  const out = {};
  for (const id of [...new Set(youtubeIds.map(x => x.id))]) {
    out[id] = await new Promise((resolve) => {
      const holder = document.createElement('div');
      holder.style.cssText = 'position:fixed;left:-9999px;top:0;width:200px;height:120px';
      const inner = document.createElement('div'); holder.appendChild(inner); document.body.appendChild(holder);
      let done = false, p;
      const fin = (v) => { if (done) return; done = true; try { p.destroy(); } catch { /* ok */ } holder.remove(); resolve(v); };
      p = new YT.Player(inner, {
        width: 200, height: 120, videoId: id,
        playerVars: { mute: 1, autoplay: 1, controls: 0, playsinline: 1 },
        events: { onStateChange: (e) => { if (e.data === YT.PlayerState.PLAYING) fin('ok'); }, onError: (e) => fin('feil ' + e.data) },
      });
      setTimeout(() => fin('ukjent'), 8000);
    });
  }
  ytCheckRunning = false;
  socket.emit('ytChecked', out);
  const bad = Object.values(out).filter(v => v.startsWith('feil')).length;
  if (bad) status(`⚠ ${bad} YouTube-video(er) kan ikke spilles her – se quizmasterpanelet`);
}
socket.on('youtubeIds', (ids) => { youtubeIds = ids; checkYouTube(); });

function hideCaptions() {
  try { yt.setOption('captions', 'track', {}); } catch { /* ok */ }
  try { yt.unloadModule('captions'); } catch { /* ok */ }
}
function ytPlay(startSec, duration) {
  if (!ytReady) return;
  clearTimeout(ytTimer);
  ytPendingDur = duration || null;
  yt.seekTo(startSec, true);
  yt.playVideo();
}
function ytPause() { clearTimeout(ytTimer); ytPendingDur = null; if (ytReady) yt.pauseVideo(); }

function reportPlaying() { socket.emit('playback', { playing: spPlaying || ytPlaying || audPlaying }); }

// =====================================================================
// Lydfiler (nasjonalsanger, historiske opptak, lyder) – vanlig <audio>
// =====================================================================
let audPlaying = false, audTimer = null, audRepeats = 0;
const aud = () => $('aud');
function audLoad(src) { const a = aud(); if (a.dataset.src !== src) { a.src = src; a.dataset.src = src; a.load(); } }
function audPlay(src, start = 0, dur = null) {
  const a = aud();
  audLoad(src);
  clearTimeout(audTimer);
  audRepeats = 0;
  const seek = () => { try { a.currentTime = start || 0; } catch { /* ok */ } };
  if (a.readyState >= 1) seek(); else a.addEventListener('loadedmetadata', seek, { once: true });
  a.addEventListener('playing', () => {
    socket.emit('clipStarted');
    if (dur) audTimer = setTimeout(() => a.pause(), dur * 1000);
  }, { once: true });
  a.play()?.catch(e => status('Lyd kunne ikke spilles: ' + e.message));
}
function audPause() { clearTimeout(audTimer); if (!aud().paused) aud().pause(); }
function audResume() { clearTimeout(audTimer); if (aud().src && aud().paused) aud().play()?.catch(() => {}); }
window.addEventListener('DOMContentLoaded', () => {
  const a = aud();
  a.addEventListener('play', () => { audPlaying = true; reportPlaying(); render(); });
  a.addEventListener('pause', () => { audPlaying = false; reportPlaying(); render(); });
  a.addEventListener('ended', () => {
    audPlaying = false; reportPlaying(); render();
    // Korte opptak (f.eks. «Pojekhali!») spilles et par ganger til mens lagene svarer
    if (S?.phase === 'question' && a.duration < 8 && audRepeats < 3) { audRepeats++; setTimeout(() => { if (S?.phase === 'question') { a.currentTime = 0; a.play()?.catch(() => {}); } }, 1500); }
  });
  a.addEventListener('error', () => status('Kunne ikke laste lydfila'));
});

// =====================================================================
// Bilder (zoom / pikselering / uskarphet / ruter / silhuett)
// =====================================================================
const imgCache = {};
function getImage(src) {
  if (!imgCache[src]) {
    const img = new Image();
    img.onload = () => render();
    img.onerror = () => status('Kunne ikke laste bilde: ' + src);
    img.src = src;
    imgCache[src] = img;
  }
  return imgCache[src];
}
function rng(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

// Tegn bildet på nytt når scenen endrer størrelse (f.eks. når fasiten dukker opp) – ellers strekkes det
let lastImageArgs = null;
new ResizeObserver(() => { if (lastImageArgs && !$('imgCanvas').classList.contains('hidden')) drawImageStage(...lastImageArgs); }).observe(document.getElementById('stage'));
function drawImageStage(media, level, total, full) {
  lastImageArgs = [media, level, total, full];
  const cv = $('imgCanvas');
  const img = getImage(media.src);
  const box = $('stage').getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  cv.width = Math.max(1, box.width * dpr); cv.height = Math.max(1, box.height * dpr);
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);
  if (!img.complete || !img.naturalWidth) return;

  // Plasser bildet så stort som mulig i scenen
  // bg: bildet får et lyst kort bak seg (logoer med gjennomsiktig bakgrunn forsvinner ellers mot den mørke TV-en)
  const fit = media.bg ? 0.7 : 1;
  const r = Math.min(cv.width / img.naturalWidth, cv.height / img.naturalHeight) * fit;
  const w = img.naturalWidth * r, h = img.naturalHeight * r;
  const x = (cv.width - w) / 2, y = (cv.height - h) / 2;
  const mode = full ? 'none' : (media.reveal || 'none');
  const t = total > 1 ? level / (total - 1) : 1;  // 0 = mest skjult, 1 = siste nivå før fasit

  if (media.bg) {
    const pad = Math.min(cv.width, cv.height) * 0.06;
    ctx.fillStyle = media.bg;
    ctx.beginPath(); ctx.roundRect(x - pad, y - pad, w + 2 * pad, h + 2 * pad, pad * 0.6); ctx.fill();
  }
  ctx.save();
  if (mode === 'zoom') {
    const Z = media.zoom || 8;
    const scale = Math.pow(Z, 1 - t * 0.85);
    const [fx, fy] = media.focus || [0.5, 0.5];
    const sw = img.naturalWidth / scale, sh = img.naturalHeight / scale;
    const sx = Math.min(Math.max(fx * img.naturalWidth - sw / 2, 0), img.naturalWidth - sw);
    const sy = Math.min(Math.max(fy * img.naturalHeight - sh / 2, 0), img.naturalHeight - sh);
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  } else if (mode === 'pixelate') {
    const cells = Math.round(6 * Math.pow(2, level));
    const pw = Math.max(1, cells), ph = Math.max(1, Math.round(cells * h / w));
    const off = document.createElement('canvas'); off.width = pw; off.height = ph;
    off.getContext('2d').drawImage(img, 0, 0, pw, ph);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, 0, 0, pw, ph, x, y, w, h);
  } else if (mode === 'blur') {
    ctx.filter = `blur(${Math.round((1 - t * 0.9) * 40 * dpr)}px)`;
    ctx.drawImage(img, x, y, w, h);
  } else if (mode === 'blocks') {
    ctx.drawImage(img, x, y, w, h);
    const cols = 6, rows = 4, n = cols * rows;
    const order = [...Array(n).keys()];
    const rand = rng((S?.qIndex || 0) + 7);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const visible = Math.round(n * (level + 1) / (total + 1));
    ctx.fillStyle = '#24274a'; ctx.strokeStyle = '#0f1020'; ctx.lineWidth = 3 * dpr;
    for (const k of order.slice(visible)) {
      const cx = x + (k % cols) * w / cols, cy = y + Math.floor(k / cols) * h / rows;
      ctx.fillRect(cx, cy, w / cols + 1, h / rows + 1); ctx.strokeRect(cx, cy, w / cols, h / rows);
    }
  } else if (mode === 'silhouette') {
    ctx.filter = 'brightness(0)';
    ctx.drawImage(img, x, y, w, h);
  } else {
    ctx.drawImage(img, x, y, w, h);
  }
  ctx.restore();
}
window.addEventListener('resize', () => { satMap?.invalidateSize(); resMap?.invalidateSize(); render(); });

// =====================================================================
// Kart: satellitt som zoomer ut, og resultatkart med lagenes nåler
// =====================================================================
let satMap = null, satKey = '';
// Begge retninger virker: zoomFrom > zoomTo = zoom ut (tett på → oversikt),
// zoomFrom < zoomTo = zoom inn (oversikt → landemerket).
function satZoom(m, level, total, reveal) {
  if (reveal) return m.zoomTo > m.zoomFrom ? m.zoomTo : Math.max(2, m.zoomTo - 2);   // fasit: landemerket / litt mer oversikt
  return total > 1 ? m.zoomFrom - (m.zoomFrom - m.zoomTo) * level / (total - 1) : m.zoomFrom;
}
function renderSatellite(q, show, reveal) {
  $('satMap').classList.toggle('hidden', !show);
  if (!show) return;
  const m = q.media;
  if (!satMap) satMap = makeMap('satMap', 'sat', false);
  const z = satZoom(m, Math.max(0, S.step), q.steps.length, reveal);
  const key = S.qIndex + ':' + z;
  if (key === satKey) return;
  const first = !satKey.startsWith(S.qIndex + ':');
  satKey = key;
  satMap.invalidateSize();
  if (first) satMap.setView([m.lat, m.lon], z, { animate: false });
  else satMap.flyTo([m.lat, m.lon], z, { duration: 2.5 });
}

let resMap = null, resLayer = null, resKey = '';
function renderResults(q, show) {
  $('resMap').classList.toggle('hidden', !show);
  if (!show) return;
  if (!resMap) { resMap = makeMap('resMap', 'osm', false); resLayer = L.layerGroup().addTo(resMap); }
  const key = JSON.stringify([S.qIndex, S.phase, q.answers, q.location]);
  if (key === resKey) return;
  resKey = key;
  resMap.invalidateSize();
  resLayer.clearLayers();
  const truth = q.location, pts = [];
  S.teams.forEach((t, i) => {
    const a = q.answers?.[t.id];
    if (!a || !Array.isArray(a.value)) return;
    const color = TEAM_COLORS[i % TEAM_COLORS.length];
    pts.push(a.value);
    if (truth) L.polyline([a.value, truth], { color, weight: 3, dashArray: '6 8', opacity: 0.9 }).addTo(resLayer);
    const win = (q.winners || []).includes(t.id);
    L.marker(a.value, { icon: pinIcon(esc(t.name) + (a.dist != null ? ' · ' + fmtKm(a.dist) : ''), color, win ? 'win' : '') }).addTo(resLayer);
  });
  if (truth) {
    pts.push(truth);
    L.marker(truth, { icon: pinIcon('⭐ ' + esc(q.answer || 'Fasit'), '#fff', 'truth'), zIndexOffset: 1000 }).addTo(resLayer);
  }
  // Tilpass utsnittet etter at scenen har fått endelig størrelse (bunnteksten endres i samme runde)
  const fit = () => {
    resMap.invalidateSize();
    if (pts.length > 1) resMap.fitBounds(pts, { padding: [60, 60], maxZoom: 13 });
    else if (pts.length) resMap.setView(pts[0], 6);
    else resMap.setView([30, 10], 2);
  };
  fit();
  setTimeout(fit, 120);
}

// =====================================================================
// Medier for gjeldende spørsmål
// =====================================================================
let lastQ = -1, needSetup = false;
function setupMedia() {
  const q = S?.question;
  if (!q) return;
  const m = q.media || {};
  clearTimeout(ytTimer); ytPendingDur = null; ytHasPlayed = false;
  if (m.kind !== 'spotify') status(spOk() ? 'Spotify klar ✓' : useSpotify ? 'Spotify ikke tilkoblet' : 'Klar (uten Spotify) ✓', spOk() || !useSpotify);
  const spPart = m.kind === 'multi' ? (m.parts || []).find(p => p.kind === 'spotify') : null;
  if (m.kind !== 'spotify' && !spPart) spPause();
  if (m.kind !== 'youtube' && ytReady) yt.stopVideo();
  audPause();
  multiKey = '';
  if (m.kind === 'audio') audLoad(m.src);
  if (m.kind === 'multi') for (const p of m.parts || []) { if (p.kind === 'image') getImage(p.src); if (p.kind === 'audio') audLoad(p.src); }
  if (m.kind === 'spotify' || spPart) {
    const uri = resolved[S.qIndex]?.uri;
    if (uri) spQueue(() => spPrepare(uri, (spPart || m).start || 0));
    else if (!spOk()) status(useSpotify ? 'Spotify er ikke klar' : 'Dette spørsmålet trenger Spotify (kjører uten)');
  }
  if (m.kind === 'youtube' && ytReady) {
    yt.cueVideoById({ videoId: m.id, startSeconds: m.start || 0 });
    m.mute ? yt.mute() : yt.unMute();
    yt.setVolume(100);
  }
  if (m.kind === 'image') getImage(m.src);
}

function doStep(k) {
  const q = S?.question; if (!q) return;
  const m = q.media || {};
  if (m.kind === 'spotify') spQueue(() => spPlay(resolved[S.qIndex]?.uri, m.start || 0, q.steps[k]));
  if (m.kind === 'youtube') ytPlay(m.start || 0, q.steps[k]);
  if (m.kind === 'audio') audPlay(m.src, m.start || 0, q.steps[k]);
  // bilder og flerstegs-hint tegnes/spilles ut fra tilstanden (se multiStep)
}
// Tidsmaskinen o.l.: når et nytt hint blir synlig, spilles lyden i det
let multiKey = '';
function multiStep() {
  const q = S?.question;
  if (!started || q?.mediaKind !== 'multi' || S.step < 0 || !['question', 'closed'].includes(S.phase)) return;
  const key = S.qIndex + ':' + S.step;
  if (key === multiKey) return;
  multiKey = key;
  const p = q.media.parts?.[S.step];
  if (p?.kind === 'spotify') spQueue(() => spPlay(resolved[S.qIndex]?.uri, p.start || 0, p.clip || null));
  if (p?.kind === 'audio') audPlay(p.src, p.start || 0, p.clip || null);
}
function doReveal() {
  const m = S?.question?.media || {};
  if (m.kind === 'audio') audResume();
  if (m.kind === 'multi') {
    const sp = (m.parts || []).find(p => p.kind === 'spotify');
    if (sp) spQueue(async () => { if (spPrepared) spResume(); else await spPlay(resolved[S.qIndex]?.uri, sp.start || 0, null); });
    else if ((m.parts || []).some(p => p.kind === 'audio')) audResume();
  }
  if (m.kind === 'spotify') spQueue(async () => { if (spPrepared) spResume(); else await spPlay(resolved[S.qIndex]?.uri, m.start || 0, null); });
  if (m.kind === 'youtube' && ytReady) {
    if (m.mute && m.unmuteOnReveal !== false) yt.unMute();
    clearTimeout(ytTimer);
    if (!ytHasPlayed) yt.seekTo(m.start || 0, true);
    yt.playVideo();
  }
}

socket.on('cmd', (c) => {
  if (!started) return;
  const m = S?.question?.media || {};
  if (c.type === 'load') needSetup = true;
  if (c.type === 'step') doStep(c.step);
  if (c.type === 'reveal') setTimeout(doReveal, 50);
  if (c.type === 'pause') { spPause(); ytPause(); audPause(); }
  if (c.type === 'resume') { if (m.kind === 'spotify' || m.kind === 'multi') spResume(); if (m.kind === 'youtube' && ytReady) yt.playVideo(); if (m.kind === 'audio' || m.kind === 'multi') audResume(); }
  if (c.type === 'playFull') {
    if (m.kind === 'spotify') spQueue(() => spPlay(resolved[S.qIndex]?.uri, m.start || 0, null));
    if (m.kind === 'youtube') ytPlay(m.start || 0, null);
    if (m.kind === 'audio') audPlay(m.src, m.start || 0, null);
  }
});
socket.on('state', (s) => {
  S = s; clockOffset = s.serverNow - Date.now();
  if (started) { phaseSfx(s); bgmUpdate(); }
  if (started && (needSetup || s.qIndex !== lastQ)) { lastQ = s.qIndex; needSetup = false; setupMedia(); }
  multiStep();
  render();
});
socket.on('spotifyTracks', (t) => { spotifyTracks = t; resolveTracks(); });
socket.on('buzzSound', () => beep(440, 880));

// =====================================================================
// Lydeffekter
// =====================================================================
let actx = null;
function beep(f1 = 440, f2 = 880, dur = 0.45) {
  try {
    actx ||= new AudioContext();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'square'; o.frequency.value = f1;
    o.frequency.setValueAtTime(f2, actx.currentTime + 0.12);
    g.gain.setValueAtTime(0.2, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + dur + 0.05);
  } catch { /* ingen lyd */ }
}

// Små syntetiserte effekter i overgangene (ingen lydfiler). Av/på med M-tasten – huskes i nettleseren.
let sfxOn = localStorage.getItem('sfx') !== 'off';
function tone(freq, at, dur, { type = 'triangle', vol = 0.12, glide = 0 } = {}) {
  const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (glide) o.frequency.exponentialRampToValueAtTime(freq * glide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);           // myk start – ingen klikk
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.05);
}
const SFX = {
  // Rundeintro: stigende tre-tone-«swoosh»
  round: () => { [523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.35, { vol: 0.1 })); tone(1047, 0.27, 0.6, { vol: 0.08, type: 'sine' }); },
  // Sluttresultat: trommevirvel og fanfare (C-dur, «messing» av sagtann)
  fanfare: () => {
    for (let i = 0; i < 18; i++) tone(90 + (i % 2) * 6, i * 0.055, 0.05, { type: 'square', vol: 0.03 + i * 0.002 });
    const s = 1.05, brass = { type: 'sawtooth', vol: 0.05 };
    [[523, 0, 0.14], [523, 0.16, 0.14], [523, 0.32, 0.14], [659, 0.48, 0.42], [587, 0.95, 0.14], [659, 1.12, 0.14]]
      .forEach(([f, at, d]) => tone(f, s + at, d, brass));
    [523, 659, 784, 1047].forEach(f => tone(f, s + 1.3, 1.6, { ...brass, vol: 0.035 }));
    tone(2093, s + 1.3, 1.4, { type: 'sine', vol: 0.03 });
  },
  // De siste 5 sekundene: tørt tikk (lysere på det siste)
  tick: (last) => { tone(last ? 1760 : 1320, 0, 0.06, { type: 'square', vol: 0.025 }); },
  // Fasit: kort trommevirvel og en lys «ding»
  reveal: () => {
    for (let i = 0; i < 9; i++) tone(95 + (i % 2) * 7, i * 0.045, 0.04, { type: 'square', vol: 0.02 + i * 0.002 });
    [1047, 1319].forEach((f, i) => tone(f, 0.45 + i * 0.07, 0.5, { type: 'sine', vol: 0.07 }));
  },
  // Bløff: et lite «plopp» per løgn som avsløres, og en akkord når sannheten kommer
  bluff: (n, step) => {
    for (let k = 0; k < n - 1; k++) tone(330 - k * 18, k * step + 0.1, 0.18, { vol: 0.07, glide: 0.6 });
    const t = (n - 1) * step + 0.1;
    [523, 659, 784].forEach((f, i) => tone(f, t + i * 0.05, 0.7, { type: 'sine', vol: 0.06 }));
  },
  // Ny leder: to raske stigende toner
  lead: () => { [784, 1175].forEach((f, i) => tone(f, i * 0.12, 0.25, { type: 'triangle', vol: 0.08 })); },
};
function sfx(name, ...args) {
  if (!sfxOn) return;
  try { actx ||= new AudioContext(); SFX[name](...args); } catch { /* ingen lyd */ }
}
let sfxPrev = null;
function phaseSfx(s) {
  const key = s.phase + ':' + s.qIndex, prev = sfxPrev;
  sfxPrev = key;
  if (!prev || key === prev) return;                         // første tilstand etter lasting: ingen lyd
  if (s.phase === 'roundIntro') sfx(s.question?.finale ? 'fanfare' : 'round');   // ny runde (finalen får fanfare)
  else if (s.phase === 'end') sfx('fanfare');                // sluttsummene avsløres
  else if (s.phase === 'reveal') {
    const n = s.question?.bluff?.options?.length;
    if (s.question?.mode === 'bluff' && n) sfx('bluff', n, BLUFF_STEP); else sfx('reveal');
    // Ny leder etter dette spørsmålet: et lite signal når poengtavla har stokket seg
    if (s.leader && sfxLeader && s.leader !== sfxLeader && !s.scoresHidden) setTimeout(() => sfx('lead'), (s.question?.mode === 'bluff' ? n * BLUFF_STEP : 1.2) * 1000);
  }
  if (s.phase === 'reveal' || s.phase === 'roundIntro') sfxLeader = s.leader;
}
let sfxLeader = null, sfxTick = null;

// Valgfri bakgrunnsmelodi under spørsmål uten egen lyd: rolig, syntetisert loop (C – Am – F – G), lavt volum.
let bgOn = localStorage.getItem('bgm') === 'on';
const bgm = { gain: null, timer: null, next: 0, step: 0 };
const BGM_CHORDS = [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]];
const BGM_STEP = 0.32;   // sekunder per åttendedel (~94 bpm)
function bgmNote(freq, t, dur, type, vol) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bgm.gain); o.start(t); o.stop(t + dur + 0.05);
}
function bgmTick() {
  while (bgm.next < actx.currentTime + 0.6) {          // planlegg litt fram i tid, så takten holder seg jevn
    const bar = Math.floor(bgm.step / 8) % BGM_CHORDS.length, i = bgm.step % 8, ch = BGM_CHORDS[bar];
    const arp = [0, 1, 2, 1, 0, 2, 1, 2][i];
    bgmNote(ch[arp] * 2, bgm.next, BGM_STEP * 1.6, 'triangle', 0.5);
    if (i === 0 || i === 4) bgmNote(ch[0] / 2, bgm.next, BGM_STEP * 3.5, 'sine', 0.9);
    bgm.next += BGM_STEP; bgm.step++;
  }
}
function bgmStart() {
  if (bgm.timer) return;
  try {
    actx ||= new AudioContext();
    bgm.gain = actx.createGain(); bgm.gain.connect(actx.destination);
    bgm.gain.gain.setValueAtTime(0.0001, actx.currentTime); bgm.gain.gain.exponentialRampToValueAtTime(0.05, actx.currentTime + 1.5);
    bgm.next = actx.currentTime + 0.05; bgm.step = 0;
    bgmTick(); bgm.timer = setInterval(bgmTick, 200);
  } catch { /* ingen lyd */ }
}
function bgmStop() {
  if (!bgm.timer) return;
  clearInterval(bgm.timer); bgm.timer = null;
  const g = bgm.gain, t = actx.currentTime;
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
  setTimeout(() => g.disconnect(), 1200);
}
const hasSound = (q) => !!q && (['spotify', 'audio', 'youtube'].includes(q.mediaKind)
  || (q.mediaKind === 'multi' && (q.media?.parts || []).some(p => ['spotify', 'audio', 'youtube'].includes(p.kind))));
function bgmUpdate() {
  const want = started && bgOn && S && ['question', 'closed', 'answers', 'reveal'].includes(S.phase) && !hasSound(S.question);
  want ? bgmStart() : bgmStop();
}

// Av/på: knapper nederst i hjørnet, eller tastene M (effekter) og B (bakgrunnsmelodi). Valget huskes.
function soundNote(text) {
  const n = document.createElement('div');
  n.className = 'sfx-note'; n.textContent = text;
  document.body.append(n); setTimeout(() => n.remove(), 1800);
}
function toggleSfx() {
  sfxOn = !sfxOn; localStorage.setItem('sfx', sfxOn ? 'on' : 'off');
  soundNote(sfxOn ? '🔊 Lydeffekter på' : '🔇 Lydeffekter av'); soundButtons();
  if (sfxOn) sfx('round');
}
function toggleBgm() {
  bgOn = !bgOn; localStorage.setItem('bgm', bgOn ? 'on' : 'off');
  soundNote(bgOn ? '🎶 Bakgrunnsmelodi på (spørsmål uten lyd)' : '🎶 Bakgrunnsmelodi av'); soundButtons();
  bgmUpdate();
}
function soundButtons() {
  let box = document.getElementById('soundToggles');
  if (!box) {
    box = document.createElement('div'); box.id = 'soundToggles'; box.className = 'sound-toggles';
    box.innerHTML = '<button data-s="sfx"></button><button data-s="bgm"></button>';
    box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) (b.dataset.s === 'sfx' ? toggleSfx : toggleBgm)(); });
    document.body.append(box);
  }
  const [a, b] = box.children;
  a.textContent = sfxOn ? '🔊' : '🔇'; a.title = 'Lydeffekter (M)'; a.classList.toggle('off', !sfxOn);
  b.textContent = '🎶'; b.title = 'Bakgrunnsmelodi (B)'; b.classList.toggle('off', !bgOn);
}
addEventListener('keydown', (e) => {
  if (/input|textarea|select/i.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'm' || e.key === 'M') toggleSfx();
  if (e.key === 'b' || e.key === 'B') toggleBgm();
});

// =====================================================================
// Visning
// =====================================================================
const teamName = (id) => { const t = S.teams.find(x => x.id === id); return t ? (t.avatar ? t.avatar + ' ' : '') + t.name : '?'; };
function fmtAnswer(q, v) {
  if (v == null) return '–';
  if (q.mode === 'choice') return `${LETTERS[v]}: ${q.choices?.[v] ?? ''}`;
  if (q.mode === 'number') return `${Number(v).toLocaleString('nb-NO')}${q.unit ? ' ' + q.unit : ''}`;
  return v;
}

function render() {
  if (!S || $('screen').classList.contains('hidden')) return;
  const q = S.question;
  const phase = S.phase;
  const head = $('head'), dyn = $('dyn'), foot = $('foot');
  const kind = q?.mediaKind || 'none';
  const inQuestion = q && !['lobby', 'roundIntro', 'end'].includes(phase);
  const showAnswerGrid = ['answers', 'reveal'].includes(phase) && q && ['choice', 'text', 'number'].includes(q.mode);
  // Flerstegs-hint: siste synlige bilde og overskrift
  const parts = kind === 'multi' ? (q.media?.parts || []).slice(0, Math.max(0, phase === 'reveal' ? q.media.parts.length : S.step + 1)) : [];
  const multiImg = [...parts].reverse().find(p => p.kind === 'image');
  const multiSat = [...parts].reverse().find(p => p.kind === 'satellite');

  // Kartsvar: resultatkartet tar over scenen når svarene vises / ved fasit
  const mapResults = inQuestion && q.mode === 'map' && ['answers', 'reveal'].includes(phase);

  // Media-elementer (persistente, så videoen ikke lastes på nytt)
  const showYt = inQuestion && kind === 'youtube' && !(phase === 'answers') && !mapResults;
  $('ytWrap').classList.toggle('hidden', !showYt);
  $('ytMask').classList.toggle('hidden', phase === 'reveal');
  $('ytCurtain').classList.toggle('hidden', ytPlaying || ytHasPlayed || phase === 'reveal');
  const showImg = inQuestion && (kind === 'image' || (kind === 'multi' && multiImg && !multiSat)) && phase !== 'answers' && !mapResults;
  $('imgCanvas').classList.toggle('hidden', !showImg);
  if (showImg) kind === 'multi' ? drawImageStage({ ...multiImg, reveal: 'none' }, 0, 1, true) : drawImageStage(q.media, Math.max(0, S.step), q.steps.length, phase === 'reveal');
  if (kind === 'multi') renderSatellite({ media: { zoomFrom: 15, zoomTo: 15, ...multiSat }, steps: [1] }, inQuestion && !!multiSat && phase !== 'answers' && !mapResults, false);
  else renderSatellite(q, inQuestion && kind === 'satellite' && phase !== 'answers' && !mapResults, phase === 'reveal');
  $('ytCurtain').textContent = q?.media?.audioOnly ? '🔊' : '▶';
  if (q?.media?.audioOnly && phase !== 'reveal' && kind === 'youtube') $('ytCurtain').classList.remove('hidden');
  renderResults(q, mapResults);
  const noVisual = kind === 'none' || kind === 'spotify' || kind === 'audio' || (kind === 'multi' && !multiImg && !multiSat);
  $('screen').dataset.phase = phase;
  $('stage').classList.toggle('compact', inQuestion && noVisual && !showAnswerGrid && !mapResults && q?.mode !== 'order' && !(q?.mode === 'bluff' && q.bluff?.stage === 'vote'));

  // Bygg innholdet i midlertidige strenger og bytt bare ut det som faktisk endres
  // (ellers starter animasjoner på nytt ved hver oppdatering)
  const out = { head: '', dyn: '', foot: '' };
  const H = { set innerHTML(v) { out.head = v; } }, D = { set innerHTML(v) { out.dyn = v; } }, F = { set innerHTML(v) { out.foot = v; } };
  renderContent(q, phase, kind, showAnswerGrid, H, D, F, parts);
  for (const [k, el] of [['head', head], ['dyn', dyn], ['foot', foot]]) if (el.dataset.html !== out[k]) { el.innerHTML = out[k]; el.dataset.html = out[k]; }

  renderBoardEtc(q, phase, inQuestion);
}

// Startskjerm: kategorier og antall spørsmål. I autopilot kan de velges her med musa (og av 👑-laget på mobilen).
const tvSelected = () => S.setup?.cats || (S.categories || []).map(c => c.id);
// 🎲 Fem tilfeldige kategorier (bare når det finnes flere enn fem å velge mellom)
const RANDOM_CATS = 5;
const randomCats = () => (S.categories || []).filter(c => !c.needsSpotify).map(c => [Math.random(), c.id]).sort((a, b) => a[0] - b[0]).slice(0, RANDOM_CATS).map(x => x[1]);
const canRandom = () => (S.categories || []).length > RANDOM_CATS;
function tvSetup(again = false) {
  const leader = S.teams.find(t => t.id === S.leader);
  const who = leader ? ` – eller 👑 ${esc(leader.name)} på mobilen` : '';
  if (!S.bankMode || !S.categories) {
    if (!S.autopilot) return '';
    return `<button class="tv-start" data-tvstart>${again ? '↻ Spill igjen' : '▶ Start quiz'}</button>
      <div class="auto-note">${S.teams.length ? `Klikk når alle lag er med${who}` : (S.game?.tagline || 'Ingen quizmaster – alle svarer på mobilen. Raske riktige svar gir mest poeng!')}</div>`;
  }
  const sel = tvSelected(), edit = S.autopilot;
  const chips = `<div class="cat-chips ${edit ? 'edit' : ''}">${S.categories.map(c => `<span class="${sel.includes(c.id) ? 'on' : ''}" ${edit ? `data-tvcat="${c.id}"` : ''}>${c.icon} ${esc(c.name)}</span>`).join('')}</div>`;
  const count = S.setup.total ? `${S.setup.total} spørsmål fordelt på kategoriene` : `${S.setup.perRound} spørsmål per kategori`;
  if (!edit) return chips + `<div class="muted" style="font-size:1.2vw">${S.building ? '⏳ Lager quiz …' : count + ' · velg kategorier hos quizmaster'}</div>`;
  const btn = (attr, n, on) => `<button ${attr}="${n}" class="${on ? 'on' : ''}">${n}</button>`;
  return chips + `
    <div class="tv-counts">
      <span class="muted">Per ${S.game?.unit || 'kategori'}:</span>${[3, 5, 8].map(n => btn('data-tvper', n, !S.setup.total && S.setup.perRound === n)).join('')}
      <span class="muted" style="margin-left:1.5vw">Totalt:</span>${[15, 20, 30, 40].map(n => btn('data-tvtotal', n, S.setup.total === n)).join('')}
      ${canRandom() ? '<button data-tvrandom style="margin-left:1.5vw">🎲 Tilfeldige 5</button>' : ''}
    </div>
    <button class="tv-start" data-tvstart ${S.building || !sel.length ? 'disabled' : ''}>${S.building ? '⏳ Lager quiz …' : again ? '↻ Spill igjen' : '▶ Start quiz'}</button>
    <div class="auto-note">${S.teams.length ? `Velg og start her med musa${who}` : (S.game?.tagline || 'Ingen quizmaster – alle svarer på mobilen. Raske riktige svar gir mest poeng!')}</div>`;
}
// Klikk på startskjermen (innholdet tegnes på nytt ofte, så vi lytter på dokumentet)
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-tvcat],[data-tvper],[data-tvtotal],[data-tvstart],[data-tvrandom]');
  if (!el || el.disabled || !S?.autopilot) return;
  if (el.dataset.tvcat) {
    const set = new Set(tvSelected());
    set.has(el.dataset.tvcat) ? set.delete(el.dataset.tvcat) : set.add(el.dataset.tvcat);
    socket.emit('setup', { cats: S.categories.map(c => c.id).filter(id => set.has(id)) });
  } else if (el.hasAttribute('data-tvrandom')) socket.emit('setup', { cats: randomCats() });
  else if (el.dataset.tvper) socket.emit('setup', { perRound: Number(el.dataset.tvper) });
  else if (el.dataset.tvtotal) socket.emit('setup', { total: Number(el.dataset.tvtotal) });
  else if (el.hasAttribute('data-tvstart')) {
    if (S.phase === 'end' ? confirm('Starte quizen på nytt? Poengene nullstilles.') : (S.teams.length > 1 || confirm(S.teams.length ? 'Bare ett lag er med. Starte likevel?' : 'Ingen lag er med ennå. Starte likevel?'))) socket.emit('autoStart');
  }
});

function renderContent(q, phase, kind, showAnswerGrid, head, dyn, foot, parts = []) {

  if (phase === 'lobby' || !q) {
    dyn.innerHTML = `
      <h1 class="tv-title">${S.game ? S.game.icon + ' ' : ''}${esc(S.title)}</h1>
      ${S.game ? `<div class="game-line">${S.game.name !== S.title ? esc(S.game.name) + ' · ' : ''}<a href="/">⇄ Bytt spill</a></div>` : ''}
      <img class="qr" src="${S.joinQr}" alt="QR-kode">
      <div class="join-url">${esc(S.joinUrl)}</div>
      <p class="muted" style="font-size:1.4vw">Skann koden og skriv lagnavn – én mobil per lag</p>
      ${tvSetup()}
      ${S.bankMode && !S.autopilot ? `<div class="auto-note">🎤 Quizmaster: åpne <b>${esc(S.hostUrl)}</b> på mobil eller PC</div>` : ''}
      ${S.playlistInfo ? `<div class="playlist-info">${esc(S.playlistInfo)}</div>` : ''}`;
  } else if (phase === 'roundIntro' && q.wager?.open) {
    // 🎲 Satsing før siste spørsmål: vis hvem som har bestemt seg (beløpene kommer når spørsmålet starter)
    const placed = q.wager.placed || {};
    dyn.innerHTML = `
      <div class="tv-qnum">Siste spørsmål</div>
      <h1 class="tv-title">🎲 Sats poengene!</h1>
      <div class="tv-roundinfo">Velg på mobilen hvor mye dere satser: 0–100 % av poengene. <b>Riktig</b> svar vinner innsatsen, <b>feil</b> taper den (aldri mer enn halvparten).</div>
      <div class="mid-standing wager-standing"><div class="ms-title">Stillingen nå</div>${S.teams.slice(0, 6).map((t, i) => `
        <div class="ms-row" style="animation-delay:${0.2 + i * 0.15}s"><span>${['🥇', '🥈', '🥉'][i] || (i + 1) + '.'}</span><span>${t.avatar ? t.avatar + ' ' : ''}${esc(t.name)}</span><b>${t.score}</b><small>${placed[t.id] ? '✅ satset' : '⏳ tenker …'}</small></div>`).join('')}</div>
      ${S.autoNextAt ? `<div class="auto-count">Spørsmålet starter om <span data-countdown></span> s</div>` : ''}`;
  } else if (phase === 'roundIntro') {
    const jokers = S.teams.filter(t => t.jokerRound === q.roundIndex);
    dyn.innerHTML = `
      <div class="tv-qnum">Runde ${q.roundNo} av ${q.roundCount}</div>
      <h1 class="tv-title">${q.roundIcon ? q.roundIcon + ' ' : ''}${esc(q.round)}</h1>
      ${q.roundInfo ? `<div class="tv-roundinfo">${esc(q.roundInfo)}</div>` : ''}
      ${q.finale ? `<div class="finale-call">🏆 FINALE – <b>dobbel poeng</b> på ${q.finaleTail ? `de ${q.finaleTail} siste spørsmålene` : 'alle spørsmål'}!<small>${q.finaleLeader ? `👑 ${esc(teamName(q.finaleLeader))} leder klart${leadBy(q.finaleLeader)} og spiller for vanlige poeng – alle andre får dobbelt!` : 'Alt kan fortsatt skje'}</small></div>`
        : q.lightning ? `<div class="joker-call">⚡ Jokeren kan ikke brukes i lynrunden – spar den til en vanlig runde</div>`
        : `<div class="joker-call">🃏 ${q.jokerLast ? '<b>Siste sjanse</b> for jokeren – den kan ikke brukes i finalen!' : 'Vil dere doble poengene i denne runden? Bruk jokeren på mobilen <b>nå</b>!'}</div>`}
      ${S.challengeMsg ? `<div class="challenge-call">${esc(S.challengeMsg)}</div>` : S.challenge ? `<div class="challenge-call">🎯 <b>${esc(teamName(S.challenge.team))}</b> ligger sist og får velge neste kategori på mobilen!</div>` : ''}
      ${q.roundIndex > 0 && q.firstInRound && S.teams.length > 1 && !S.scoresHidden ? midStanding() : ''}
      ${jokers.length ? `<div class="joker-list">${jokers.map(t => `<span>🃏 ${esc(t.name)}</span>`).join('')}</div>` : ''}
      ${S.autoNextAt ? `<div class="auto-count">Starter om <span data-countdown></span> s</div>` : ''}`;
  } else if (phase === 'end') {
    const top = S.teams.slice(0, 3);
    const order = [top[1], top[0], top[2]];
    dyn.innerHTML = `
      <h1 class="tv-title">Resultat</h1>
      <div class="podium">${order.map((t, i) => t ? `
        <div class="pod p${[2, 1, 3][i]}"><div class="pname">${t.photo ? `<img class="pphoto" src="/photo/${t.id}?v=${t.photo}" alt="">` : t.avatar ? `<span class="pav">${t.avatar}</span>` : ''}${esc(t.name)}</div><div class="pscore">${t.score} p</div>
        <div class="pblock">${[2, 1, 3][i]}</div></div>` : '<div></div>').join('')}</div>
      ${S.awards?.length ? `<div class="honors"><div class="honors-title">Kveldens kåringer</div>${S.awards.map(a => `<div class="honor"><span class="aicon">${a.icon}</span><div><small>${esc(a.title)}</small><b>${esc(a.team)}</b><span>${esc(a.what)}</span></div></div>`).join('')}</div>` : ''}
      ${S.roundVotes?.some(r => r.up || r.down) ? `<div class="votes">Rundenes dom: ${S.roundVotes.filter(r => r.up || r.down).map(r => `<span>${r.icon ? r.icon + ' ' : ''}${esc(r.name)} <b>👍${r.up}</b> <b>👎${r.down}</b></span>`).join('')}</div>` : ''}
      ${S.autopilot ? tvSetup(true) : ''}`;
  } else {
    // ---------- Spørsmål ----------
    head.innerHTML = `
      <div class="tv-round">${q.roundIcon ? q.roundIcon + ' ' : ''}${esc(q.round)}${q.variant && q.variant !== q.round ? ' · ' + esc(q.variant) : ''}${q.finale ? ' <span class="finale-tag">🏆 FINALE ×2</span>' : ''}</div>
      <div class="tv-qnum">Spørsmål ${S.qIndex + 1} av ${S.qCount}</div>
      ${q.wager && phase !== 'reveal' ? wagerStrip(q) : ''}
      ${q.text ? `<div class="tv-qtext ${kind === 'none' && !q.choices ? ([...q.text].length <= 12 ? 'huge' : 'large') : onlyEmoji(q.text) ? 'emoji' : ''}">${esc(q.text)}</div>` : ''}`;

    const visual = kind === 'image' || kind === 'youtube' || kind === 'satellite' || kind === 'multi';
    if (showAnswerGrid && !(phase === 'reveal' && visual)) {
      dyn.innerHTML = answerGrid(q);
    } else if (q.mode === 'order') {
      dyn.innerHTML = orderView(q, phase);
    } else if (q.mode === 'bluff') {
      dyn.innerHTML = bluffView(q, phase);
    } else if (kind === 'multi' && phase !== 'reveal') {
      const text = [...parts].reverse().find(p => p.kind === 'text');
      const hasVisual = parts.some(p => p.kind === 'image' || p.kind === 'satellite');
      dyn.innerHTML = `<div class="multi-wrap ${hasVisual ? 'over' : ''}"><div class="hints">${(q.media.parts || []).map((p, i) => `<span class="${i <= S.step ? 'on' : ''}">${{ spotify: '🎵', audio: '🔊', image: '🖼️', text: '📰', satellite: '🛰️' }[p.kind] || '•'}</span>`).join('')}</div>
        ${!hasVisual && !text ? `<div class="eq ${spPlaying || audPlaying ? 'on' : ''}">${'<span></span>'.repeat(7)}</div>` : ''}
        ${text ? `<div class="headline">${esc(text.text)}</div>` : ''}</div>`;
    } else if ((kind === 'spotify' || kind === 'audio') && phase !== 'reveal') {
      dyn.innerHTML = `<div class="eq ${spPlaying || audPlaying ? 'on' : ''}">${'<span></span>'.repeat(7)}</div>`;
    } else if (kind === 'spotify' && phase !== 'reveal') {
      dyn.innerHTML = `<div class="eq ${spPlaying ? 'on' : ''}">${'<span></span>'.repeat(7)}</div>`;
    }

    if (phase === 'reveal') {
      const r = q.resolved;
      const cover = kind === 'spotify' && r?.image ? `<img class="cover" src="${esc(r.image)}" alt="">` : '';
      if (!showAnswerGrid && q.mode !== 'order' && q.mode !== 'bluff' && kind !== 'youtube' && kind !== 'image') dyn.innerHTML = cover;
      // Fasit: første linje stort, resten (etter linjeskift) som liten forklaring
      const [ansMain, ...ansNote] = String(q.answer ?? '').split(String.fromCharCode(10));
      const late = q.mode === 'bluff' ? ` class="late" style="--d:${(((q.bluff?.options?.length || 1) - 1) * BLUFF_STEP + 0.3).toFixed(1)}s"` : '';
      // Bløff: sannheten er allerede merket «SANT» i lista – ingen stor fasitlinje (lista kan bli høy med stemmene)
      foot.innerHTML = `<div${late}>${q.mode === 'bluff' ? '' : `<div class="answer">${q.mode === 'order' ? 'Riktig rekkefølge' : esc(ansMain)}</div>`}
        ${ansNote.length ? `<div class="answer-note">${esc(ansNote.join(' '))}</div>` : q.fact ? `<div class="answer-note fact">💡 <b>Visste du?</b> ${esc(q.fact)}</div>` : ''}
        ${q.pastRate != null && (q.pastRate <= 0.35 || q.pastRate >= 0.9) ? `<div class="past-rate">📊 ${q.pastRate <= 0.35 ? `Bare ${Math.round(q.pastRate * 100)} % av lagene har klart denne før` : `${Math.round(q.pastRate * 100)} % av lagene har klart denne før – den var lett!`}</div>` : ''}
        ${kind === 'spotify' && r && q.mode !== 'number' ? `<div class="muted" style="font-size:1.4vw">${esc(r.artist)} – ${esc(r.name)} (${esc(r.year)})</div>` : ''}
        ${q.mode === 'order' ? orderChips(q) : (showAnswerGrid && visual) || q.mode === 'map' ? resultChips(q) : showAnswerGrid ? '' : awardLine(q)}
        </div>${S.autoNextAt ? `<div class="auto-count">${S.qIndex + 1 < S.qCount ? 'Neste spørsmål' : 'Resultat'} om <span data-countdown></span> s</div>` : ''}`;
    } else if (q.mode === 'buzz') {
      const levels = kind === 'image' || kind === 'satellite';
      foot.innerHTML = kind === 'spotify' || kind === 'youtube' || (levels && q.steps.length > 1) ? `<div class="steps">${q.steps.map((sec, i) => `
        <div class="step ${i <= S.step ? 'done' : ''}"><div><b>${levels ? i + 1 : sec + 's'}</b>${q.points[i] ?? q.points.at(-1)} p</div></div>`).join('')}</div>`
        : `<div class="muted" style="font-size:1.6vw">Buzz når dere vet svaret!</div>`;
    } else if (q.mode === 'choice' && phase !== 'answers') {
      foot.innerHTML = `<div class="choices">${q.choices.map((c, i) => `<div class="choice c${i}"><b>${LETTERS[i]}</b> ${esc(c)}</div>`).join('')}</div>
        <div class="answered">${S.answeredBy.length} av ${S.teams.length} lag har svart</div>`;
    } else if (q.mode === 'bluff') {
      const b = q.bluff || {};
      foot.innerHTML = `<div class="answered">${b.stage === 'write'
        ? `✍️ Skriv et troverdig – men falskt – svar på mobilen · ${(b.written || []).length} av ${S.teams.length} lag har levert${S.hurry ? ' · ⏱ <b>Venter på siste lag!</b>' : ''}<div class="written-list">${S.teams.filter(t => t.connected).map(t => `<span class="${(b.written || []).includes(t.id) ? 'done' : ''}">${(b.written || []).includes(t.id) ? '✓' : '✍️'} ${esc(t.name)}</span>`).join('')}</div>`
        : `${phase === 'closed' ? '🔒 Stemmene er låst' : '🗳️ Hva er sant? Stem på mobilen'} · ${S.answeredBy.length} av ${S.teams.length} lag har stemt`}</div>`;
    } else if (q.mode === 'order' && phase !== 'answers') {
      foot.innerHTML = `<div class="answered">${phase === 'closed' ? '🔒 Svarene er låst' : '📱 Trykk i riktig rekkefølge på mobilen'} · ${S.answeredBy.length} av ${S.teams.length} lag har svart</div>`;
    } else if (q.mode === 'text' || q.mode === 'number' || q.mode === 'map') {
      foot.innerHTML = phase === 'answers' ? '' : `<div class="answered">${phase === 'closed' ? '🔒 Svarene er låst' : q.mode === 'map' ? '📍 Sett en nål på kartet på mobilen' : '📱 Svar på mobilen'} · ${S.answeredBy.length} av ${S.teams.length} lag har svart</div>`;
    } else if (q.mode === 'oral') {
      foot.innerHTML = `<div class="muted" style="font-size:1.6vw">Svar muntlig eller på papir</div>`;
    }
  }

}

function renderBoardEtc(q, phase, inQuestion) {
  // Nedtelling
  const tb = $('timerBar');
  if (S.deadline && phase === 'question') {
    tb.classList.remove('hidden');
    const left = Math.max(0, S.deadline - (Date.now() + clockOffset));
    tb.firstElementChild.style.width = Math.min(100, left / ((q?.timer || 30) * 10)) + '%';
    tb.dataset.secs = Math.ceil(left / 1000);
    const sec = Math.ceil(left / 1000), tk = S.qIndex + ':' + sec;
    if (sec >= 1 && sec <= 5 && sfxTick !== tk && S.answeredBy.length < S.teams.filter(t => t.connected).length) { sfxTick = tk; sfx('tick', sec === 1); }
  } else tb.classList.add('hidden');

  // Poengtavle
  $('boardTitle').textContent = S.scoresHidden ? 'Poeng 🤫 skjult' : 'Poeng';
  const rIdx = q?.roundIndex;
  // Ved fasit: «+poeng» og ▲▼ for plassering i forhold til før spørsmålet (rekkefølgen huskes mens spørsmålet pågår)
  // Bløff: tavla venter til TV-en har avslørt sannheten (ellers røper «+poeng» svaret)
  if (phase === 'reveal' && q?.mode === 'bluff' && bluffHoldQ !== S.qIndex) {
    bluffHoldQ = S.qIndex;
    const d = ((q.bluff?.options?.length || 1) - 1) * BLUFF_STEP + 0.3;
    bluffHoldUntil = Date.now() + d * 1000;
    setTimeout(render, d * 1000 + 50);
  }
  const hold = phase === 'reveal' && q?.mode === 'bluff' && Date.now() < bluffHoldUntil;
  const shown = hold ? S.teams.map(t => ({ ...t, score: boardBefore[t.id] ?? t.score })).sort((a, b) => b.score - a.score) : S.teams;
  const atReveal = !hold && phase === 'reveal' && q?.awarded && !S.scoresHidden;
  if (!atReveal && !hold) boardBefore = Object.fromEntries(S.teams.map(t => [t.id, t.score]));
  // Plass = delt plass ved likt. Var alle like før spørsmålet (f.eks. 0–0), sier ▲▼ ingenting
  const prev = Object.values(boardBefore), allTied = new Set(prev).size <= 1;
  const rankIn = (scores, s) => scores.filter(x => x > s).length;
  const boardHtml = shown.map((t, i) => {
    const gain = atReveal ? q.awarded[t.id] || 0 : 0, wd = atReveal ? wagerDelta(q, t.id) : 0;
    const was = atReveal && !allTied && t.id in boardBefore ? rankIn(prev, boardBefore[t.id]) : -1;
    const now = rankIn(shown.map(x => x.score), t.score);
    const move = was < 0 || was === now ? '' : was > now ? `<b class="mv up">▲${was - now}</b>` : `<b class="mv down">▼${now - was}</b>`;
    const answered = inQuestion && q.mode !== 'buzz' && q.mode !== 'oral' && phase === 'question' && S.answeredBy.includes(t.id);
    return `<li data-id="${t.id}" class="${S.lockedOut.includes(t.id) ? 'out' : ''} ${answered ? 'answered-team' : ''}">
      <span>${t.jokerRound === rIdx && rIdx != null ? '🃏 ' : ''}${S.leader === t.id && ['lobby', 'end'].includes(phase) ? '👑 ' : ''}${t.avatar ? t.avatar + ' ' : ''}${esc(t.name)}${answered ? ' ✓' : ''}${gain > 0 || wd || move ? `<small class="delta">${gain + wd ? `<em class="${gain + wd > 0 ? 'gain' : 'wloss'}">${gain + wd > 0 ? '+' : '−'}${Math.abs(gain + wd)}${wd ? ' 🎲' : ''}</em>` : ''}${move}</small>` : ''}</span>
      <span class="s">${t.streak >= 3 ? `<b class="streak${atReveal && gain > 0 ? ' new' : ''}">🔥${t.streak}</b>` : ''}${t.score ?? '?'}</span></li>`;
  }).join('') || '<li class="muted">Ingen lag ennå</li>';
  if (lastBoardHtml !== boardHtml) {   // tegn bare ved endring (ellers spilles «+poeng»-animasjonen om igjen)
    // Lagene glir til ny plass når rekkefølgen endres (FLIP: husk gammel posisjon, tegn, animer fra gammel til ny)
    const board = $('board'), old = {};
    for (const li of board.querySelectorAll('li[data-id]')) old[li.dataset.id] = li.getBoundingClientRect().top;
    board.innerHTML = lastBoardHtml = boardHtml;
    for (const li of board.querySelectorAll('li[data-id]')) {
      const dy = old[li.dataset.id] - li.getBoundingClientRect().top;
      if (dy && Math.abs(dy) > 2) li.animate([{ transform: `translateY(${dy}px)`, zIndex: 2 }, { transform: 'none', zIndex: 2 }], { duration: 900, delay: 350, easing: 'cubic-bezier(.3,.9,.3,1.1)', fill: 'backwards' });
    }
  }

  // Buzz
  const bt = S.teams.find(t => t.id === S.buzz);
  $('buzzOverlay').classList.toggle('hidden', !bt);
  if (bt) $('buzzWho').textContent = bt.name;
}

let boardBefore = {}, lastBoardHtml = '', bluffHoldQ = null, bluffHoldUntil = 0;

// Emoji-rebus: teksten er bare emojier og er hele spørsmålet – vises stort
const onlyEmoji = (t) => /\p{Extended_Pictographic}/u.test(t) && /^[\p{Extended_Pictographic}\p{Emoji_Component}‍️\s]+$/u.test(t);
// «(240 poeng foran)» – viser hvorfor lederen ikke får dobbelt
// 🎲 Innsatsene under siste spørsmål, og hvordan det gikk ved fasit
function wagerStrip(q) {
  const p = q.wager.placed || {};
  const list = S.teams.filter(t => p[t.id]);
  return list.length ? `<div class="wager-strip">🎲 Innsatser: ${list.map(t => `<span>${esc(teamName(t.id))} <b>${p[t.id].amt || '🛡️ trygt'}</b></span>`).join('')}</div>` : '';
}
// Innsatsen ved fasit vises på poengtavla (🎲±) – ikke som egen rad, så fasitskjermen ikke blir full
const wagerDelta = (q, id) => q?.wager?.result?.find(r => r.id === id)?.delta || 0;
function leadBy(id) {
  const sc = S.teams.map(t => t.score).sort((a, b) => b - a), me = S.teams.find(t => t.id === id);
  return me && sc.length > 1 ? ` (${me.score - sc[1]} poeng foran)` : '';
}
// Mellomstilling på rundeintroen: hvem leder, og hvor langt bak er de andre (alle med i jakten)
function midStanding() {
  const top = S.teams[0], gap = (t) => top.score - t.score;
  const medal = ['🥇', '🥈', '🥉'];
  return `<div class="mid-standing"><div class="ms-title">Stillingen før runden</div>${S.teams.slice(0, 5).map((t, i) => `
    <div class="ms-row" style="animation-delay:${0.25 + i * 0.18}s"><span>${medal[i] || (i + 1) + '.'}</span><span>${t.avatar ? t.avatar + ' ' : ''}${esc(t.name)}</span><b>${t.score}</b><small>${i ? (gap(t) ? '−' + gap(t) : 'likt') : 'leder'}</small></div>`).join('')}</div>`;
}
// 🃏 ved poengene når laget har jokeren i denne runden (forklarer dobbel poeng)
const jokerMark = (id, q) => S.teams.find(t => t.id === id)?.jokerRound === q.roundIndex ? '🃏' : '';
function answerGrid(q) {
  const ans = q.answers || {};
  const ids = S.teams.map(t => t.id).filter(id => ans[id]);
  if (!ids.length) return '<div class="muted" style="font-size:2vw">Ingen svar kom inn 🤷</div>';
  let dist = '';
  if (q.mode === 'choice') {
    const counts = q.choices.map((_, i) => ids.filter(id => ans[id].value === i).length);
    dist = `<div class="dist">${q.choices.map((c, i) => `
      <div class="dbar c${i} ${S.phase === 'reveal' && q.correct === i ? 'right' : ''} ${S.phase === 'reveal' && q.correct !== i ? 'dim' : ''}">
        <div class="dfill" style="height:${counts[i] / ids.length * 100}%"></div><b>${LETTERS[i]}</b><span>${counts[i]}</span></div>`).join('')}</div>`;
  }
  // Lag som ikke rakk å svare, får et grått kort – så ingen forsvinner fra fasiten (og rommet kan erte dem litt)
  const silent = S.phase === 'reveal' ? S.teams.filter(t => t.connected && !ans[t.id]).map(t => t.id) : [];
  const none = silent.map(id => `<div class="acard none"><div class="aname"><span>${esc(teamName(id))}</span></div><div class="aval">💤 Ikke svart</div></div>`).join('');
  return dist + `<div class="agrid ${ids.length + silent.length >= 4 ? 'many' : ''}">${ids.map(id => {
    const a = ans[id];
    let cls = '';
    if (S.phase === 'reveal') cls = q.mode === 'number' ? ((q.winners || []).includes(id) ? 'right' : q.awarded?.[id] > 0 ? 'part' : 'wrong') : (a.correct ? 'right' : 'wrong');   // nest nærmest med poeng: ikke strøket over
    const pts = S.phase === 'reveal' && q.awarded?.[id] ? `<b class="apts">${jokerMark(id, q)}+${q.awarded[id]}</b>` : '';   // poengene står på kortet (ingen egen poenglinje under fasiten)
    // Skrivesvar: vis om skrivefeilen ble godtatt – eller hvor nære de var
    const tag = S.phase !== 'reveal' ? '' : a.verdict === 'typo' && a.correct ? '<div class="atag">✓ godtatt (skrivefeil)</div>' : a.verdict === 'near' && !a.correct ? '<div class="atag">✗ så nære!</div>' : '';
    return `<div class="acard ${cls}${tag && !a.correct ? ' near' : ''}"><div class="aname"><span>${esc(teamName(id))}</span>${pts}</div><div class="aval">${esc(fmtAnswer(q, a.value))}</div>${tag}</div>`;
  }).join('')}${none}</div>`;
}
// Bløff: alternativene (alle løgnene + sannheten). Ved fasit: hvem skrev hva, og hvem ble lurt.
function bluffView(q, phase) {
  const b = q.bluff || {};
  if (b.stage === 'write') return `<div class="bluff-write">🤥<div>Finn på et svar som får de andre til å tro det er sant!</div>
    <small>Poeng for å finne sannheten – og for hvert lag dere lurer</small></div>`;
  const rev = phase === 'reveal';
  // Fasit: én løgn om gangen – husets og de som ikke lurte noen først, så den som lurte flest, sannheten til slutt
  // (radene blir stående der de var – bare tidspunktet følger rekkefølgen)
  const rank = bluffRank(b.options || []);
  return `<ol class="bluff-opts ${rev ? 'revealed stagger' : ''}">${(b.options || []).map((o, i) => `
    <li class="${rev ? (o.truth ? 'truth' : 'lie') : ''}" style="--d:${(rank[i] * BLUFF_STEP).toFixed(1)}s"><b>${LETTERS[i]}</b><span>${esc(o.text)}</span>
      ${rev ? `<em>${o.truth ? '✅ SANT' : o.by?.length ? '🤥 ' + o.by.map(id => esc(teamName(id))).join(' + ') : '🏠 huset'}</em>
        ${o.voters?.length ? `<i>${o.voters.map(id => esc(teamName(id))).join(', ')}</i>` : ''}` : ''}</li>`).join('')}</ol>`;
}
const BLUFF_STEP = 1.3;   // sekunder mellom hver avsløring (samme som i server.js)
function bluffRank(opts) {
  const votes = (o) => o.voters?.length || 0;
  const order = opts.map((o, i) => i).sort((x, y) => (opts[x].truth - opts[y].truth) || (votes(opts[x]) - votes(opts[y])) || ((opts[y].house ? 1 : 0) - (opts[x].house ? 1 : 0)));
  const rank = [];
  order.forEach((i, k) => { rank[i] = k; });
  return rank;
}
// Sortering: liste over hendelsene (riktig rekkefølge med årstall ved fasit)
function orderView(q, phase) {
  const items = (q.items || []).map((x, i) => ({ ...x, i }));
  if (phase === 'reveal') items.sort((a, b) => a.value - b.value);
  return `<ol class="order-list ${phase === 'reveal' ? 'revealed' : ''}">${items.map(x => `
    <li><b>${LETTERS[x.i]}</b><span>${esc(x.text)}</span>${x.value != null ? `<em>${Number(x.value).toLocaleString('nb-NO')}${q.unit ? ' ' + esc(q.unit) : ''}</em>` : ''}</li>`).join('')}</ol>`;
}
function orderChips(q) {
  const ans = q.answers || {}, aw = q.awarded || {};
  const ids = S.teams.map(t => t.id).filter(id => ans[id]).sort((a, b) => (ans[b].frac ?? 0) - (ans[a].frac ?? 0));
  if (!ids.length) return '';
  return `<div class="awards">${ids.map(id => `<span class="${ans[id].frac === 1 ? 'chip-right' : 'chip-wrong'}">${esc(teamName(id))}: ${ans[id].value.map(i => LETTERS[i]).join('')}${aw[id] ? ` <b>+${aw[id]}</b>` : ''}</span>`).join('')}</div>`;
}
// Kompakt resultatlinje under bilde/video ved fasit
function resultChips(q) {
  const ans = q.answers || {}, aw = q.awarded || {};
  const ids = S.teams.map(t => t.id).filter(id => ans[id]);
  if (!ids.length) return '';
  const measured = q.mode === 'number' || q.mode === 'map';
  if (q.mode === 'map') ids.sort((x, y) => (ans[x].dist ?? Infinity) - (ans[y].dist ?? Infinity));   // nærmest først
  return `<div class="awards">${ids.map(id => {
    const ok = measured ? (q.winners || []).includes(id) : ans[id].correct;
    const val = q.mode === 'map' ? fmtKm(ans[id].dist) : fmtAnswer(q, ans[id].value);
    const part = !ok && aw[id] > 0;   // fikk poeng uten å være nærmest: ikke strøket over
    return `<span class="${ok ? 'chip-right' : part ? 'chip-part' : 'chip-wrong'}">${ok ? '✓' : part ? '' : '✗'} ${esc(teamName(id))}: ${esc(val)}${aw[id] ? ` <b>${jokerMark(id, q)}+${aw[id]}</b>` : ''}</span>`;
  }).join('')}</div>`;
}
function awardLine(q) {
  const aw = q.awarded || {};
  const list = Object.entries(aw).filter(([, p]) => p);
  if (!list.length) return '';
  return `<div class="awards">${list.map(([id, p]) => `<span>${esc(teamName(id))} <b>+${p}</b></span>`).join('')}</div>`;
}
setInterval(() => { if (S?.deadline) render(); }, 250);
// Autopilot-nedtelling (oppdaterer bare tallet, så diff-tegningen ikke starter animasjoner på nytt)
function countdown() { return Math.max(0, Math.ceil(((S?.autoNextAt || 0) - (Date.now() + clockOffset)) / 1000)); }
setInterval(() => { if (S?.autoNextAt) document.querySelectorAll('[data-countdown]').forEach(el => { el.textContent = countdown(); }); }, 250);

// =====================================================================
// Oppstart
// =====================================================================
(async function boot() {
  if (LOGIN_MODE) return handleLoginMode();

  $('redirectUri').textContent = REDIRECT_URI;
  $('saveClient').onclick = () => {
    const v = $('clientId').value.trim();
    if (v) location.href = `${LOGIN_ORIGIN}/tv?login=${encodeURIComponent(v)}`;
  };
  $('logout').onclick = async () => { await clearAuth(); localStorage.removeItem('pq_nospotify'); location.reload(); };
  $('noSpotify').onclick = () => { localStorage.setItem('pq_nospotify', '1'); location.reload(); };

  await loadAuth();
  useSpotify = !localStorage.getItem('pq_nospotify');

  if (useSpotify && !auth?.access) {
    $('clientId').value = auth?.clientId || '';
    $('setup').classList.remove('hidden');
    status('Venter på Spotify-innlogging', false);
    return;
  }
  initYouTube();
  $('startGate').classList.remove('hidden');
  if (useSpotify) {
    $('startBtn').disabled = true;
    $('gateMsg').textContent = 'Laster Spotify-avspilleren …';
    await initSpotify();
    $('startBtn').disabled = false;
  }
  $('gateMsg').textContent = useSpotify ? 'Klikk for å starte lyd og koble til avspillerne.' : 'Kjører uten Spotify.';
  $('startBtn').onclick = async () => {
    $('startBtn').disabled = true;
    beep(660, 990, 0.2);
    if (useSpotify) {
      player.activateElement?.();   // må skje direkte i klikket for at nettleseren skal tillate lyd
      $('gateMsg').textContent = 'Kobler til Spotify …';
      player.connect();
      await Promise.race([playerReady, sleep(10000)]);
      if (!deviceId) status('Spotify koblet ikke til – sjekk Premium/innlogging', false);
    } else status('Klar (uten Spotify) ✓');
    started = true; soundButtons();
    $('startGate').classList.add('hidden');
    $('screen').classList.remove('hidden');
    lastQ = S?.qIndex ?? -1; setupMedia();
    render();
    resolveTracks();
    checkYouTube();
  };
})();
