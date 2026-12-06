// Partyquiz – mobil (lagets buzzer og svarskjerm)
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LETTERS = 'ABCDEFGHIJKL'.split('');
// Bløff: vår løgn og vår stemme for spørsmålet som vises nå
let bluffMine = { q: -1, lie: null, vote: null, draft: '' };
const socket = io({ query: { role: 'player' } });
let me = JSON.parse(localStorage.getItem('pq_team') || 'null');
let S = null, clockOffset = 0;
let myAnswer = null;          // eget svar på gjeldende spørsmål
let answerQ = -1;             // hvilket spørsmål myAnswer gjelder
let viewKey = '';
let pmap = null;              // Leaflet-kart for kartspørsmål
let pendingPin = null;
let orderPick = { q: -1, seq: [], editing: false };   // sortering: rekkefølgen laget har trykket        // { q, lat, lon } – nål satt, men ikke sendt

function showGame(on) {
  $('join').classList.toggle('hidden', on);
  $('game').classList.toggle('hidden', !on);
}
function join(name) {
  socket.emit('join', { name, teamId: me?.teamId }, (res) => {
    if (res.error) { $('joinMsg').textContent = res.error; me = null; return; }
    me = { teamId: res.teamId, name: res.name };
    localStorage.setItem('pq_team', JSON.stringify(me));
    if (res.answer != null && S) { myAnswer = res.answer; answerQ = S.qIndex; }
    $('teamName').textContent = me.name;
    showGame(true);
    viewKey = ''; render();
  });
}
$('joinBtn').onclick = () => { me = null; join($('name').value); };
$('avatarBtn').onclick = () => socket.emit('avatar');
// 🎲 Forslag til lagnavn: faste ordspill eller «adjektiv + dyr/ting», aldri et navn som allerede er tatt
const NAME_FIXED = ['Svaret er 42', 'Vi gjetter bare', 'Ingen anelse AS', 'Wikipedia-gjengen', 'Sist, men ikke minst', 'Faktafantomene',
  'Hjernetrusten', 'Quizkameratene', 'De allvitende', 'Halvveis riktig', 'Femti-femti', 'Sofageniene', 'Brunost og briller', 'Nesten-vinnerne'];
const NAME_ADJ = ['Lynraske', 'Rådville', 'Geniale', 'Sultne', 'Søvnige', 'Mystiske', 'Gylne', 'Glade', 'Bråkete', 'Hemmelige', 'Lune', 'Ville'];
const NAME_NOUN = ['elger', 'pingviner', 'måker', 'lamaer', 'troll', 'professorer', 'vafler', 'sjiraffer', 'brunoster', 'vikinger', 'ugler', 'pølser'];
const rndOf = (a) => a[Math.floor(Math.random() * a.length)];
function suggestName() {
  const taken = new Set((S?.teams || []).map(t => t.name.toLowerCase()));
  for (let i = 0; i < 30; i++) {
    const n = Math.random() < 0.35 ? rndOf(NAME_FIXED) : `${rndOf(NAME_ADJ)} ${rndOf(NAME_NOUN)}`;
    if (!taken.has(n.toLowerCase()) && n !== $('name').value) return n;
  }
  return `${rndOf(NAME_ADJ)} ${rndOf(NAME_NOUN)} ${Math.floor(Math.random() * 90) + 10}`;
}
$('dice').onclick = () => { $('name').value = suggestName(); $('name').focus(); };
$('name').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('joinBtn').click(); });
$('leave').onclick = () => {
  if (!confirm('Forlate laget på denne mobilen?')) return;
  socket.emit('leave');
  localStorage.removeItem('pq_team'); me = null; showGame(false);
};

socket.on('connect', () => { if (me) join(me.name); });
socket.on('state', (s) => {
  S = s; clockOffset = s.serverNow - Date.now();
  $('title').textContent = s.title;
  if (me && !s.teams.find(t => t.id === me.teamId)) {
    localStorage.removeItem('pq_team'); me = null; showGame(false);
    $('joinMsg').textContent = 'Laget ble fjernet – bli med på nytt';
  }
  if (answerQ !== s.qIndex) { myAnswer = null; answerQ = s.qIndex; }
  render();
});

// ----- Kategorivalg (spørsmålsbanken) -----
// 🎲 Fem tilfeldige kategorier (bare når det finnes flere enn fem å velge mellom)
const RANDOM_CATS = 5;
const randomCats = () => (S.categories || []).filter(c => !c.needsSpotify).map(c => [Math.random(), c.id]).sort((a, b) => a[0] - b[0]).slice(0, RANDOM_CATS).map(x => x[1]);
const canRandom = () => (S.categories || []).length > RANDOM_CATS;

const selectedCats = () => S.setup?.cats || (S.categories || []).map(c => c.id);
function categoryPicker(editable) {
  const sel = selectedCats();
  // Lag som ikke velger: bare de valgte kategoriene som merker (ingen avkrysning de ikke kan bruke)
  if (!editable) {
    const chosen = (S.categories || []).filter(c => sel.includes(c.id));
    return `<div class="pchips-title muted">Valgt så langt (${chosen.length})</div>
      <div class="pchips">${chosen.map(c => `<span>${c.icon} ${esc(c.name)}</span>`).join('') || '<span class="muted">Ingen ennå</span>'}</div>`;
  }
  return `<div class="pcats">${(S.categories || []).map(c => `
      <label class="${sel.includes(c.id) ? '' : 'off'}"><input type="checkbox" data-cat="${c.id}" ${sel.includes(c.id) ? 'checked' : ''} ${editable ? '' : 'disabled'}>${c.icon} ${esc(c.name)}</label>`).join('')}</div>
    ${editable && canRandom() ? '<div class="perround"><button data-random>🎲 Tilfeldige 5</button></div>' : ''}
    ${editable ? `<div class="perround"><span class="muted">Spørsmål per ${S.game?.unit || 'kategori'}:</span>${[3, 5, 8].map(n => `<button data-per="${n}" class="${!S.setup.total && S.setup.perRound === n ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="perround"><span class="muted">…eller totalt:</span>${[15, 20, 30, 40].map(n => `<button data-total="${n}" class="${S.setup.total === n ? 'on' : ''}">${n}</button>`).join('')}</div>` : ''}`;
}
function bindPicker() {
  document.querySelectorAll('[data-cat]').forEach(cb => cb.onchange = () => {
    const set = new Set(selectedCats());
    cb.checked ? set.add(cb.dataset.cat) : set.delete(cb.dataset.cat);
    socket.emit('setup', { cats: S.categories.map(c => c.id).filter(id => set.has(id)) });
  });
  document.querySelectorAll('[data-random]').forEach(b => b.onclick = () => socket.emit('setup', { cats: randomCats() }));
  document.querySelectorAll('[data-per]').forEach(b => b.onclick = () => socket.emit('setup', { perRound: Number(b.dataset.per) }));
  document.querySelectorAll('[data-total]').forEach(b => b.onclick = () => socket.emit('setup', { total: Number(b.dataset.total) }));
}

// 👑 Spilleder kan gi rollen til et annet lag – og fjerne lag som ikke skal være med lenger
function leaderBox() {
  const rest = S.teams.filter(t => t.id !== me.teamId);
  const others = rest.filter(t => t.connected !== false);
  return (others.length ? `<div class="give-leader"><span class="muted">Gi 👑 til:</span>${others.map(t => `<button data-give="${t.id}">${esc(t.name)}</button>`).join('')}</div>` : '')
    + (rest.length ? `<div class="give-leader"><span class="muted">Fjern lag:</span>${rest.map(t => `<button data-rm="${t.id}">✕ ${esc(t.name)}${t.connected === false ? ' 💤' : ''}</button>`).join('')}</div>` : '');
}
// 📷 Lagbilde i lobbyen (valgfritt): tas med kameraet, krympes til 160×160 her på mobilen før det sendes
function photoBox() {
  const t = S.teams.find(x => x.id === me.teamId);
  return `<div class="photo-box">${t?.photo ? `<img src="/photo/${t.id}?v=${t.photo}" alt="Lagbilde">` : ''}
    <label>📷 ${t?.photo ? 'Nytt lagbilde' : 'Ta lagbilde'}<input type="file" accept="image/*" capture="user" data-photo></label>
    ${t?.photo ? '<button data-photo-rm class="link">Fjern</button>' : '<span class="muted" style="font-size:.85rem">vises på pallen</span>'}</div>`;
}
document.addEventListener('change', async (e) => {
  const input = e.target.closest('[data-photo]');
  if (!input?.files?.[0]) return;
  try {
    const img = await createImageBitmap(input.files[0]);
    const c = document.createElement('canvas'); c.width = c.height = 160;
    const s = Math.min(img.width, img.height);
    c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 160, 160);
    socket.emit('photo', c.toDataURL('image/jpeg', 0.8), (r) => { if (r?.error) alert(r.error); });
  } catch { alert('Kunne ikke lese bildet'); }
});
document.addEventListener('click', (e) => { if (e.target.closest('[data-photo-rm]')) socket.emit('photo', null); });
// 🎯 Utfordringskort: laget som ligger sist, velger neste kategori
function challengeBox() {
  const c = S.challenge;
  if (S.challengeMsg) return `<div class="challenge done">${esc(S.challengeMsg)}</div>`;
  if (!c) return '';
  if (c.team !== me.teamId) return `<div class="challenge">🎯 ${esc(S.teams.find(t => t.id === c.team)?.name || '?')} ligger sist og velger neste kategori …</div>`;
  return `<div class="challenge mine"><b>🎯 Dere ligger sist – velg neste kategori!</b>
    ${c.options.map((o, i) => `<button data-challenge="${o.round}" class="${i ? '' : 'keep'}">${o.icon ? o.icon + ' ' : ''}${esc(o.name)}${i ? '' : ' <small>(som planlagt)</small>'}</button>`).join('')}</div>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-challenge]');
  if (b) socket.emit('challenge', Number(b.dataset.challenge), (r) => { if (r?.error) alert(r.error); });
});
// 👍/👎 for en runde (forrige runde på rundeintroen, siste runde på sluttskjermen)
// 🎲 Satsing før siste spørsmål
function wagerBox(q, team) {
  const w = q.wager, mine = w.placed[me.teamId], score = Math.max(0, team?.score || 0);
  if (!score) return '<div class="wager"><b>🎲 Siste spørsmål – satsing!</b><p class="muted">Dere har ingen poeng å satse, men svar riktig for å klatre!</p></div>';
  return `<div class="wager"><b>🎲 Siste spørsmål – hvor mye satser dere?</b>
    <p class="muted">Riktig svar: dere vinner innsatsen. Feil: dere taper den – men aldri mer enn halvparten av poengene.</p>
    <div class="wager-btns">${w.fracs.map(f => `<button data-wager="${f}" class="${mine?.frac === f ? 'on' : ''}">${f ? Math.round(f * 100) + ' %' : 'Ingenting'}<small>${Math.round(f * score)} p</small></button>`).join('')}</div>
    ${mine ? `<p class="muted">Innsats: <b>${mine.amt} p</b> – dere kan ombestemme dere til spørsmålet starter</p>` : ''}</div>`;
}
function wagerNote(q) {
  const r = q.wager?.result?.find(x => x.id === me.teamId);
  return r && r.amt ? `<div class="wager-note ${r.delta > 0 ? 'win' : 'loss'}">🎲 Innsatsen: ${r.delta > 0 ? '+' : '−'}${Math.abs(r.delta)} poeng</div>` : '';
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-wager]');
  if (b) socket.emit('wager', Number(b.dataset.wager), (r) => { if (r?.error) alert(r.error); });
});
function rateBox(i, name) {
  const mine = S.feedback?.[i]?.[me.teamId];
  return `<div class="rate"><span>Hva syntes dere om «${esc(name)}»?</span>
    <button data-rate="1" class="${mine === 1 ? 'on' : ''}" aria-label="Bra runde">👍</button><button data-rate="-1" class="${mine === -1 ? 'on' : ''}" aria-label="Dårlig runde">👎</button></div>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-rate]');
  if (b) socket.emit('rate', Number(b.dataset.rate));
});
function waitLeader(again = false) {
  const l = S.teams.find(t => t.id === S.leader);
  const count = !S.bankMode ? '' : S.setup.total ? `${S.setup.total} spørsmål totalt · ` : `${S.setup.perRound} spørsmål per ${S.game?.unit || 'kategori'} · `;
  return `<p class="muted" style="text-align:center">${count}${again ? 'Ny runde startes' : 'Quizen startes'} på TV-en${l ? ` eller av 👑 ${esc(l.name)}` : ''}</p>`;
}
document.addEventListener('click', (e) => {
  const rm = e.target.closest('[data-rm]');
  if (rm) {
    const t = S.teams.find(x => x.id === rm.dataset.rm);
    if (t && confirm(`Fjerne ${t.name} fra quizen? Poengene forsvinner.`)) socket.emit('removeTeam', t.id);
    return;
  }
  const b = e.target.closest('[data-give]');
  if (!b) return;
  const t = S.teams.find(x => x.id === b.dataset.give);
  if (t && confirm(`Gi spillederrollen til ${t.name}?`)) socket.emit('giveLeader', t.id);
});

function send(value) {
  socket.emit('answer', value, (res) => {
    if (res?.error) { $('msg').textContent = res.error; return; }
    myAnswer = value; answerQ = S.qIndex;
    navigator.vibrate?.(40);
    viewKey = ''; render();
  });
}
const buzz = (e) => {
  e.preventDefault();
  if (e.currentTarget.disabled) return;
  socket.emit('buzz');
  navigator.vibrate?.(80);
};

// Plassering ved fasit: avstanden til laget foran (eller ledelsen) – laget ser mest på mobilen mellom spørsmålene
function standing() {
  if (S.scoresHidden || S.teams.length < 2) return '';
  const i = S.teams.findIndex(t => t.id === me.teamId);
  if (i < 0) return '';
  const mine = S.teams[i].score, above = S.teams[i - 1], below = S.teams[i + 1];
  const rank = (score) => S.teams.filter(t => t.score > score).length + 1;   // likt antall poeng = delt plass
  const txt = i === 0
    ? (below.score === mine ? `🤝 Delt ledelse med ${esc(below.name)}` : `👑 Dere leder med ${mine - below.score} poeng`)
    : above.score === mine ? `Delt ${rank(mine)}. plass av ${S.teams.length} · likt med ${esc(above.name)}`
      : `${rank(mine)}. plass av ${S.teams.length} · ${above.score - mine} bak ${esc(above.name)}`;
  // Minitabell: laget foran, oss og laget bak
  const row = (t) => t ? `<li class="${t.id === me.teamId ? 'me' : ''}"><span>${rank(t.score)}. ${t.id === me.teamId ? 'Dere' : esc(t.name)}</span><b>${t.score}</b></li>` : '';
  const st = S.teams[i].streak || 0;   // 🔥 riktige på rad
  const fire = st >= 3 ? `<div class="streak-note">🔥 ${st} på rad!</div>` : '';
  return `<div class="standing">${fire}${txt}<ol class="mini-board">${row(above)}${row(S.teams[i])}${row(below)}</ol></div>`;
}
// Eget svar på fasitskjermen (vises når det ikke var riktig, så laget ser hva de svarte)
function ownAnswer(q, mode) {
  const a = q.answers?.[me.teamId];
  if (!a || a.value == null || ['map', 'order', 'buzz', 'oral'].includes(mode)) return '';
  const v = mode === 'choice' ? `${LETTERS[a.value]}: ${q.choices?.[a.value] ?? ''}`
    : mode === 'number' ? Number(a.value).toLocaleString('nb-NO') + (q.unit ? ' ' + q.unit : '') : String(a.value);
  return `<p class="own-answer">Dere svarte: <b>${esc(v)}</b></p>`;
}
function render() {
  if (!S || !me) return;
  const team = S.teams.find(t => t.id === me.teamId);
  const q = S.question;
  $('leave').classList.toggle('hidden', !['lobby', 'end', 'roundIntro'].includes(S.phase));   // ikke midt i et spørsmål – lett å trykke på ved et uhell
  $('score').textContent = S.scoresHidden ? '? p' : (team?.score ?? 0) + ' p';
  $('jokerBadge').textContent = q?.finale && team?.jokerRound == null ? '' : team?.jokerRound != null ? (q && team.jokerRound === q.roundIndex ? '🃏 aktiv' : '🃏 brukt') : '🃏';

  // Nedtelling
  const tm = $('timer');
  if (S.deadline && S.phase === 'question') {
    tm.classList.remove('hidden');
    tm.textContent = Math.max(0, Math.ceil((S.deadline - (Date.now() + clockOffset)) / 1000)) + ' s';
  } else tm.classList.add('hidden');

  const phase = S.phase, mode = q?.mode;
  const lead = !!S.autopilot && S.leader === me.teamId;   // 👑 spilleder: kan velge og starte fra mobilen
  $('teamName').textContent = (lead ? '👑 ' : '') + me.name;
  $('avatarBtn').textContent = team?.avatar || '';
  $('avatarBtn').classList.toggle('hidden', !team?.avatar);
  const key = [S.qIndex, phase, mode, S.buzz, S.lockedOut.join(), S.step < 0, myAnswer, team?.jokerRound, S.teams.length, S.autopilot, S.waitingMedia, S.setup, S.building, S.playlistInfo, S.leader, S.game?.id, S.feedback, S.challenge, S.challengeMsg, q?.wager, team?.photo, q?.bluff?.stage, q?.bluff?.options?.length, bluffMine.lie != null ? (q?.bluff?.written || []).length : '', ['lobby', 'end'].includes(phase) ? S.teams.map(t => t.id + t.name + t.connected).join() : ''].map(x => typeof x === 'object' ? JSON.stringify(x) : x).join('|');
  // «Skriv nå!» oppdateres uten å tegne på nytt – ellers mister tekstfeltet fokus (og tastaturet lukkes) midt i skrivingen
  if (S.hurry && mode === 'bluff' && q?.bluff?.stage === 'write' && bluffMine.lie == null) $('msg').textContent = '⏱ Alle de andre har levert – skriv løgnen deres nå!';
  if (key === viewKey) return;     // ikke tegn på nytt (bevarer tekst man skriver)
  viewKey = key;

  const area = $('area');
  let msg = '';
  if (pmap) { pmap.remove(); pmap = null; }
  area.innerHTML = '';

  if ((phase === 'lobby' || !q) && S.bankMode) {
    // Startskjerm: kategorier fra spørsmålsbanken (velges her i autopilot, hos quizmaster ellers)
    area.innerHTML = photoBox() + categoryPicker(lead) + (lead ? `
      <button class="primary start-btn" id="autoStart" ${S.building || !selectedCats().length ? 'disabled' : ''}>${S.building ? '⏳ Lager quiz …' : '▶ Start quiz'}</button>
      <p class="muted" style="text-align:center;margin:0">${S.teams.length} lag med nå</p>${leaderBox()}` : S.autopilot ? waitLeader() : '');
    msg = lead ? '👑 Dere er spilleder – velg kategorier og start' : S.autopilot ? 'Kategoriene velges på TV-en eller av 👑 spillederen' : 'Quizmasteren velger kategorier og starter';
    if (lead) bindPicker();
    $('autoStart')?.addEventListener('click', () => {
      if (S.teams.length > 1 || confirm('Bare ett lag er med. Starte likevel?')) socket.emit('autoStart');
    });
  } else if (phase === 'lobby' || !q) {
    area.innerHTML = `<div class="big-note">⏳</div>${photoBox()}${lead ? `<button class="primary start-btn" id="autoStart">▶ Start quiz</button>
      <p class="muted">Trykk når alle lag er med (${S.teams.length} lag nå)</p>${leaderBox()}` : S.autopilot ? waitLeader() : ''}`;
    msg = S.autopilot ? (S.game?.tagline || 'Raske riktige svar gir mest poeng') : 'Venter på at quizen starter';
    $('autoStart')?.addEventListener('click', () => {
      if (S.teams.length > 1 || confirm('Bare ett lag er med. Starte likevel?')) socket.emit('autoStart');
    });
  } else if (phase === 'roundIntro' && q.wager?.open) {
    area.innerHTML = `${wagerBox(q, team)}${standing()}`;
    msg = 'Bestem dere før spørsmålet starter';
  } else if (phase === 'roundIntro') {
    area.innerHTML = `<div class="round-card"><div class="muted">Runde ${q.roundNo} av ${q.roundCount}</div><h2>${esc(q.round)}</h2>
      ${q.roundInfo ? `<p class="muted">${esc(q.roundInfo)}</p>` : ''}</div>
      ${q.finale ? `<div class="big-note">🏆<br><small>${q.finaleLeader === me.teamId ? 'Finale! Dere leder og får vanlige poeng – forsvar ledelsen!' : `Finale – dobbel poeng${q.finaleTail ? ` på de ${q.finaleTail} siste` : ''}!`}</small></div><p class="muted" style="text-align:center">Første spørsmål kommer straks – gjør dere klare!</p>${standing()}`
        : q.lightning ? (team?.jokerRound == null ? '<p class="muted" style="text-align:center">⚡ Jokeren spares til en vanlig runde.</p>' : '')
        : team?.jokerRound == null ? `<button class="gold joker-btn" id="joker">🃏 Bruk joker – dobbel poeng denne runden${q.jokerLast ? '<br><small>Siste sjanse – ikke i finalen</small>' : ''}</button>`
        : team.jokerRound === q.roundIndex ? `<div class="big-note">🃏<br><small>Joker aktiv!</small></div>` : `<p class="muted">Jokeren er brukt.</p>`}
      ${challengeBox()}
      ${S.autopilot && q.firstInRound && q.prevRound ? rateBox(q.roundIndex - 1, q.prevRound) : ''}`;
    $('joker')?.addEventListener('click', () => {
      if (confirm('Bruke jokeren på denne runden? Den kan bare brukes én gang.')) socket.emit('joker', (r) => { if (r?.error) alert(r.error); });
    });
  } else if (phase === 'end') {
    const place = S.teams.findIndex(t => t.id === me.teamId) + 1;
    area.innerHTML = `<div class="big-note">${place === 1 ? '🏆' : place <= 3 ? '🥈' : '🎉'}<br><small>Plass ${place} av ${S.teams.length}</small></div>
      ${S.autopilot && q ? rateBox(q.roundCount - 1, q.round) : ''}
      ${S.autopilot && S.bankMode ? categoryPicker(lead) : ''}
      ${lead ? `<button class="primary start-btn" id="autoStart" ${S.building ? 'disabled' : ''}>${S.building ? '⏳ Lager quiz …' : '↻ Spill igjen'}</button>${leaderBox()}` : S.autopilot ? waitLeader(true) : ''}`;
    msg = lead && S.bankMode ? 'Nye spørsmål hver gang – velg kategorier og spill igjen' : 'Takk for i kveld!';
    if (lead) bindPicker();
    $('autoStart')?.addEventListener('click', () => { if (confirm('Starte quizen på nytt? Poengene nullstilles.')) socket.emit('autoStart'); });
  } else if (phase === 'reveal' && mode === 'bluff') {
    const aw = q.awarded?.[me.teamId] || 0;
    const opts = q.bluff?.options || [];
    const found = opts.some(o => o.truth && o.voters?.includes(me.teamId));
    const fooled = opts.filter(o => o.by?.includes(me.teamId)).flatMap(o => o.voters || []).filter(id => id !== me.teamId);
    // Fasiten kommer først når TV-en har avslørt løgnene én om gangen (1,3 s hver)
    const late = ((opts.length || 1) - 1) * 1.3 + 0.3;
    area.innerHTML = `<p class="muted late-wait" style="text-align:center;--d:${late.toFixed(1)}s">🥁 Følg med på TV-en …</p><div class="late" style="--d:${late.toFixed(1)}s"><div class="big-note">${aw > 0 ? '🎉' : '🤷'}<br><small>${aw > 0 ? '+' + aw + ' poeng' : 'Ingen poeng denne gangen'}</small></div>
      <div class="reveal-answer">✅ ${esc(q.answer)}</div>
      <p class="muted" style="text-align:center">${found ? 'Dere fant sannheten! ' : opts.some(o => o.voters?.includes(me.teamId)) ? 'Dere ble lurt. ' : 'Dere stemte ikke. '}${fooled.length ? `Løgnen deres lurte ${fooled.map(id => esc(S.teams.find(t => t.id === id)?.name || '?')).join(', ')} 😈` : bluffMine.lie ? 'Ingen gikk på løgnen deres.' : ''}</p>
      ${wagerNote(q)}${standing()}</div>`;
    msg = 'Se hvem som lurte hvem på TV-en';
  } else if (phase === 'reveal') {
    const aw = q.awarded?.[me.teamId] || 0;
    let verdict = aw > 0 ? '✅' : (myAnswer != null || mode === 'buzz') ? '❌' : '🤷';
    if (mode === 'oral') verdict = '👀';
    const dist = q.answers?.[me.teamId]?.dist;
    area.innerHTML = `<div class="big-note">${verdict}<br><small>${aw > 0 ? '+' + aw + ' poeng' : ''}</small></div>
      <div class="reveal-answer">${esc(q.answer)}</div>
      ${aw > 0 && mode !== 'number' ? '' : ownAnswer(q, mode)}
      ${mode === 'order' && q.answers?.[me.teamId]?.frac != null ? `<p class="muted" style="text-align:center">${Math.round(q.answers[me.teamId].frac * 100)} % av parene stod riktig</p>` : ''}
      ${mode === 'map' && dist != null ? `<p class="muted" style="text-align:center">Dere bommet med ${fmtKm(dist)}</p>` : ''}
      ${wagerNote(q)}${mode === 'oral' || mode === 'buzz' ? '' : standing()}`;
    msg = 'Fasit vises på TV-en';
  } else if (mode === 'buzz') {
    let label = 'BUZZ!', enabled = false, cls = '';
    if (S.buzz === me.teamId) { label = 'DU VAR FØRST!'; msg = 'Rop ut svaret!'; cls = 'winner'; }
    else if (S.buzz) { label = 'Opptatt'; msg = (S.teams.find(t => t.id === S.buzz)?.name || 'Et lag') + ' svarer …'; }
    else if (S.lockedOut.includes(me.teamId)) { label = 'Utestengt'; msg = 'Feil svar – vent til neste spørsmål'; }
    else if (S.step < 0) { label = 'Klar …'; msg = 'Buzzeren åpnes når første klipp spilles'; }
    else enabled = true;
    area.innerHTML = `<button class="buzzer ${cls}" id="buzzer" ${enabled ? '' : 'disabled'}>${label}</button>`;
    $('buzzer').addEventListener('touchstart', buzz, { passive: false });
    $('buzzer').addEventListener('mousedown', buzz);
  } else if (mode === 'oral') {
    area.innerHTML = `<div class="big-note">🗣️</div>`;
    msg = 'Svar muntlig eller på papir';
  } else {
    // Autopilot: ett svar per spørsmål (fartspoeng), og ikke før lyden/videoen har startet
    const locked = S.autopilot && myAnswer != null;
    const open = phase === 'question' && !locked && !S.waitingMedia;
    if (q.text) area.insertAdjacentHTML('beforeend', `<div class="play-q">${esc(q.text)}</div>`);
    if (mode === 'bluff') {
      if (bluffMine.q !== S.qIndex) bluffMine = { q: S.qIndex, lie: null, vote: null, draft: '' };
      const b = q.bluff || {};
      if (b.stage === 'write') {
        // 1) Skriv en løgn
        const sent = bluffMine.lie != null || (b.written || []).includes(me.teamId);
        const canWrite = phase === 'question' && !(S.autopilot && sent);
        area.insertAdjacentHTML('beforeend', `
          <textarea id="lie" class="bluff-input" rows="2" maxlength="70" placeholder="Skriv et troverdig, men falskt svar" ${canWrite ? '' : 'disabled'}>${esc(bluffMine.draft || bluffMine.lie || '')}</textarea>
          <button class="primary" id="sendLie" style="font-size:1.2rem" ${canWrite ? '' : 'disabled'}>${sent ? 'Oppdater løgnen' : '🤥 Lever løgnen'}</button>`);
        $('lie').oninput = (e) => { bluffMine.draft = e.target.value; };
        $('sendLie').onclick = () => {
          const v = $('lie').value.trim();
          if (!v) return;
          socket.emit('answer', v, (res) => {
            if (res?.error) { $('msg').textContent = res.error; return; }
            bluffMine.lie = v; bluffMine.draft = ''; navigator.vibrate?.(40); viewKey = ''; render();
          });
        };
        msg = sent ? `✔ Løgn levert: «${bluffMine.lie ?? '…'}» – ${(b.written || []).length} av ${S.teams.length} lag har levert`
          : S.hurry ? '⏱ Alle de andre har levert – skriv løgnen deres nå!' : 'Lur de andre! Poeng for hvert lag som går på løgnen deres';
      } else {
        // 2) Stem på det dere tror er sant (ikke deres egen løgn)
        const open = phase === 'question' && !(S.autopilot && bluffMine.vote != null);
        const mine = (t) => bluffMine.lie != null && t.trim().toLowerCase() === bluffMine.lie.trim().toLowerCase();
        area.insertAdjacentHTML('beforeend', `<div class="bluff-choices">${(b.options || []).map((o, i) => `
          <button data-v="${i}" class="${mine(o.text) ? 'mine' : ''} ${bluffMine.vote === i ? 'picked' : ''}" ${open && !mine(o.text) ? '' : 'disabled'}>
            <b>${LETTERS[i]}</b>${esc(o.text)}${mine(o.text) ? ' <small>(deres løgn)</small>' : ''}</button>`).join('')}</div>`);
        area.querySelectorAll('[data-v]').forEach(btn => btn.onclick = () => {
          const i = Number(btn.dataset.v);
          socket.emit('answer', i, (res) => {
            if (res?.error) { $('msg').textContent = res.error; return; }
            bluffMine.vote = i; navigator.vibrate?.(40); viewKey = ''; render();
          });
        });
        msg = bluffMine.vote != null ? `✔ Stemme: ${LETTERS[bluffMine.vote]} – venter på de andre` : !open ? '🔒 Stemmene er låst' : 'Hva er sant? Velg ett svar';
      }
    } else if (mode === 'choice') {
      area.insertAdjacentHTML('beforeend', `<div class="pchoices">${q.choices.map((c, i) => `
        <button class="pchoice c${i} ${myAnswer === i ? 'sel' : ''} ${myAnswer != null && myAnswer !== i ? 'unsel' : ''}" data-i="${i}" ${open ? '' : 'disabled'}>
          <b>${LETTERS[i]}</b> ${esc(c)}</button>`).join('')}</div>`);
      area.querySelectorAll('[data-i]').forEach(b => b.onclick = () => send(Number(b.dataset.i)));
      msg = locked ? `✔ Svar sendt: ${LETTERS[myAnswer]} – venter på de andre` : S.waitingMedia ? '🎵 Gjør deg klar …' : !open ? '🔒 Svarene er låst'
        : myAnswer != null ? 'Svar sendt – du kan endre til tiden går ut' : S.autopilot ? 'Velg raskt – jo fortere, jo mer poeng!' : 'Velg et svar';
    } else if (mode === 'order') {
      // Sortering: trykk alternativene i riktig rekkefølge, så «Send»
      const n = q.items?.length || 0;
      if (orderPick.q !== S.qIndex) orderPick = { q: S.qIndex, seq: [], editing: false };
      const sent = Array.isArray(myAnswer) ? myAnswer : null;
      const editing = open && (!sent || orderPick.editing);
      const seq = editing ? orderPick.seq : (sent || orderPick.seq);
      area.insertAdjacentHTML('beforeend', `<div class="porder">${(q.items || []).map((it, i) => {
        const pos = seq.indexOf(i);
        return `<button data-o="${i}" class="${pos >= 0 ? 'picked' : ''}" ${editing && pos < 0 ? '' : 'disabled'}><span class="num">${pos >= 0 ? pos + 1 : '·'}</span>${esc(it.text)}</button>`;
      }).join('')}</div>
        <div class="row" style="gap:.5rem;justify-content:center">
          ${editing ? `<button id="oReset" ${seq.length ? '' : 'disabled'}>↺ Start på nytt</button>
            <button class="primary" id="oSend" ${seq.length === n ? '' : 'disabled'}>Send rekkefølge</button>`
            : sent && open ? '<button id="oEdit">✎ Endre</button>' : ''}
        </div>`);
      area.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { orderPick.seq.push(Number(b.dataset.o)); viewKey = ''; render(); });
      if ($('oReset')) $('oReset').onclick = () => { orderPick.seq = []; viewKey = ''; render(); };
      if ($('oEdit')) $('oEdit').onclick = () => { orderPick.seq = []; orderPick.editing = true; viewKey = ''; render(); };
      if ($('oSend')) $('oSend').onclick = () => { const v = [...orderPick.seq]; orderPick.editing = false; send(v); };
      msg = locked ? '✔ Rekkefølge sendt – venter på de andre' : !open ? '🔒 Svarene er låst'
        : editing ? (seq.length < n ? `Trykk nr. ${seq.length + 1} av ${n}` : 'Klar – send rekkefølgen!') : 'Sendt – du kan endre til tiden går ut';
    } else if (mode === 'map') {
      // Kartnål: trykk på kartet, så «Send». Kartet kan zoomes og dras.
      area.insertAdjacentHTML('beforeend', `<div id="pmap" class="pmap"></div>
        <button class="primary" id="sendPin" style="font-size:1.2rem">📍 ${myAnswer != null && !locked ? 'Flytt nålen og send på nytt' : 'Send svar'}</button>`);
      const mv = q.mapView || { center: [30, 10], zoom: 1 };
      pmap = makeMap('pmap', MAP_TILES[q.mapTiles] ? q.mapTiles : 'osm', true);
      pmap.setView(mv.center, mv.zoom);
      let marker = null;
      const place = (ll) => { if (marker) marker.setLatLng(ll); else marker = L.marker(ll, { icon: pinIcon('', '#ff4d6d') }).addTo(pmap); };
      const sent = Array.isArray(myAnswer) ? myAnswer : myAnswer?.lat != null ? [myAnswer.lat, myAnswer.lon] : null;
      const pending = pendingPin?.q === S.qIndex ? [pendingPin.lat, pendingPin.lon] : null;
      if (pending || sent) place(pending || sent);
      if (sent && !pending) pmap.setView(sent, Math.max(mv.zoom, 4));
      const btn = $('sendPin');
      btn.disabled = !open || !pending;
      if (open) pmap.on('click', (e) => {
        pendingPin = { q: S.qIndex, lat: e.latlng.lat, lon: e.latlng.lng };
        place(e.latlng); btn.disabled = false;
      });
      btn.onclick = () => { if (pendingPin?.q === S.qIndex) { const p = pendingPin; pendingPin = null; send({ lat: p.lat, lon: p.lon }); } };
      msg = locked ? '✔ Nål sendt – venter på de andre' : S.waitingMedia ? '🎵 Gjør deg klar …' : !open ? '🔒 Svarene er låst'
        : sent ? 'Nål sendt – du kan flytte den til tiden går ut' : 'Trykk på kartet der du tror det er, og send';
    } else {
      const isNum = mode === 'number';
      // Flervalg som er gjort om til skrivesvar (merket ✍️): si det tydelig, ellers leter folk etter knappene
      const converted = /✍️$/.test(q.variant || '');
      area.insertAdjacentHTML('beforeend', `${converted && open ? `<div class="type-note">✍️ Ingen alternativer denne gangen – ${isNum ? 'gjett tallet' : 'skriv svaret'}!${isNum ? '' : '<small>Små skrivefeil er lov</small>'}</div>` : ''}
        <input id="ans" ${isNum ? 'inputmode="decimal"' : 'autocapitalize="words" autocorrect="off" spellcheck="false"'} autocomplete="off" maxlength="80"
          placeholder="${isNum ? 'Skriv et tall' + (q.unit ? ' (' + esc(q.unit) + ')' : '') : 'Skriv svaret'}" ${open ? '' : 'disabled'}
          value="${myAnswer != null ? esc(myAnswer) : ''}" style="font-size:1.4rem">
        <button class="primary" id="sendAns" style="font-size:1.2rem" ${open ? '' : 'disabled'}>${myAnswer != null ? 'Oppdater svar' : 'Send svar'}</button>`);
      const submit = () => { const v = $('ans').value.trim(); if (v) send(isNum ? v.replace(',', '.') : v); };
      $('sendAns').onclick = submit;
      $('ans').addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
      msg = locked ? `✔ Sendt: «${myAnswer}» – venter på de andre` : !open ? '🔒 Svarene er låst'
        : myAnswer != null ? `Sendt: «${myAnswer}»` : S.autopilot && isNum ? 'Nærmest får mest poeng, så nest nærmest osv. – ett svar' : '';
    }
  }
  $('msg').textContent = msg;
}
setInterval(() => { if (S?.deadline && S.phase === 'question') { const tm = $('timer'); tm.textContent = Math.max(0, Math.ceil((S.deadline - (Date.now() + clockOffset)) / 1000)) + ' s'; } }, 250);
