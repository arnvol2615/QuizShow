// Partyquiz – mobil (lagets buzzer og svarskjerm)
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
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
$('name').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('joinBtn').click(); });
$('leave').onclick = () => {
  if (!confirm('Forlate laget på denne mobilen?')) return;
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
const selectedCats = () => S.setup?.cats || (S.categories || []).map(c => c.id);
function categoryPicker(editable) {
  const sel = selectedCats();
  return `<div class="pcats">${(S.categories || []).map(c => `
      <label class="${sel.includes(c.id) ? '' : 'off'}"><input type="checkbox" data-cat="${c.id}" ${sel.includes(c.id) ? 'checked' : ''} ${editable ? '' : 'disabled'}>${c.icon} ${esc(c.name)}</label>`).join('')}</div>
    ${editable ? `<div class="perround"><span class="muted">Spørsmål per kategori:</span>${[3, 5, 8].map(n => `<button data-per="${n}" class="${!S.setup.total && S.setup.perRound === n ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="perround"><span class="muted">…eller totalt:</span>${[15, 20, 30, 40].map(n => `<button data-total="${n}" class="${S.setup.total === n ? 'on' : ''}">${n}</button>`).join('')}</div>` : ''}`;
}
function bindPicker() {
  document.querySelectorAll('[data-cat]').forEach(cb => cb.onchange = () => {
    const set = new Set(selectedCats());
    cb.checked ? set.add(cb.dataset.cat) : set.delete(cb.dataset.cat);
    socket.emit('setup', { cats: S.categories.map(c => c.id).filter(id => set.has(id)) });
  });
  document.querySelectorAll('[data-per]').forEach(b => b.onclick = () => socket.emit('setup', { perRound: Number(b.dataset.per) }));
  document.querySelectorAll('[data-total]').forEach(b => b.onclick = () => socket.emit('setup', { total: Number(b.dataset.total) }));
}

// 👑 Spilleder kan gi rollen til et annet lag
function leaderBox() {
  const others = S.teams.filter(t => t.id !== me.teamId && t.connected !== false);
  if (!others.length) return '';
  return `<div class="give-leader"><span class="muted">Gi 👑 til:</span>${others.map(t => `<button data-give="${t.id}">${esc(t.name)}</button>`).join('')}</div>`;
}
function waitLeader(again = false) {
  const l = S.teams.find(t => t.id === S.leader);
  const count = !S.bankMode ? '' : S.setup.total ? `${S.setup.total} spørsmål totalt · ` : `${S.setup.perRound} spørsmål per kategori · `;
  return `<p class="muted" style="text-align:center">${count}${again ? 'Ny runde startes' : 'Quizen startes'} på TV-en${l ? ` eller av 👑 ${esc(l.name)}` : ''}</p>`;
}
document.addEventListener('click', (e) => {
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

function render() {
  if (!S || !me) return;
  const team = S.teams.find(t => t.id === me.teamId);
  const q = S.question;
  $('score').textContent = S.scoresHidden ? '? p' : (team?.score ?? 0) + ' p';
  $('jokerBadge').textContent = team?.jokerRound != null ? (q && team.jokerRound === q.roundIndex ? '🃏 aktiv' : '🃏 brukt') : '🃏';

  // Nedtelling
  const tm = $('timer');
  if (S.deadline && S.phase === 'question') {
    tm.classList.remove('hidden');
    tm.textContent = Math.max(0, Math.ceil((S.deadline - (Date.now() + clockOffset)) / 1000)) + ' s';
  } else tm.classList.add('hidden');

  const phase = S.phase, mode = q?.mode;
  const lead = !!S.autopilot && S.leader === me.teamId;   // 👑 spilleder: kan velge og starte fra mobilen
  $('teamName').textContent = (lead ? '👑 ' : '') + me.name;
  const key = [S.qIndex, phase, mode, S.buzz, S.lockedOut.join(), S.step < 0, myAnswer, team?.jokerRound, S.teams.length, S.autopilot, S.waitingMedia, S.setup, S.building, S.playlistInfo, S.leader, ['lobby', 'end'].includes(phase) ? S.teams.map(t => t.id + t.name + t.connected).join() : ''].map(x => typeof x === 'object' ? JSON.stringify(x) : x).join('|');
  if (key === viewKey) return;     // ikke tegn på nytt (bevarer tekst man skriver)
  viewKey = key;

  const area = $('area');
  let msg = '';
  if (pmap) { pmap.remove(); pmap = null; }
  area.innerHTML = '';

  if ((phase === 'lobby' || !q) && S.bankMode) {
    // Startskjerm: kategorier fra spørsmålsbanken (velges her i autopilot, hos quizmaster ellers)
    area.innerHTML = categoryPicker(lead) + (lead ? `
      <button class="primary start-btn" id="autoStart" ${S.building || !selectedCats().length ? 'disabled' : ''}>${S.building ? '⏳ Lager quiz …' : '▶ Start quiz'}</button>
      <p class="muted" style="text-align:center;margin:0">${S.teams.length} lag med nå</p>${leaderBox()}` : S.autopilot ? waitLeader() : '');
    msg = lead ? '👑 Dere er spilleder – velg kategorier og start' : S.autopilot ? 'Kategoriene velges på TV-en' : 'Quizmasteren velger kategorier og starter';
    if (lead) bindPicker();
    $('autoStart')?.addEventListener('click', () => {
      if (S.teams.length > 1 || confirm('Bare ett lag er med. Starte likevel?')) socket.emit('autoStart');
    });
  } else if (phase === 'lobby' || !q) {
    area.innerHTML = `<div class="big-note">⏳</div>${lead ? `<button class="primary start-btn" id="autoStart">▶ Start quiz</button>
      <p class="muted">Trykk når alle lag er med (${S.teams.length} lag nå)</p>${leaderBox()}` : S.autopilot ? waitLeader() : ''}`;
    msg = S.autopilot ? 'Raske riktige svar gir mest poeng' : 'Venter på at quizen starter';
    $('autoStart')?.addEventListener('click', () => {
      if (S.teams.length > 1 || confirm('Bare ett lag er med. Starte likevel?')) socket.emit('autoStart');
    });
  } else if (phase === 'roundIntro') {
    area.innerHTML = `<div class="round-card"><div class="muted">Runde ${q.roundNo} av ${q.roundCount}</div><h2>${esc(q.round)}</h2>
      ${q.roundInfo ? `<p class="muted">${esc(q.roundInfo)}</p>` : ''}</div>
      ${team?.jokerRound == null ? `<button class="gold joker-btn" id="joker">🃏 Bruk joker – dobbel poeng denne runden</button>`
        : team.jokerRound === q.roundIndex ? `<div class="big-note">🃏<br><small>Joker aktiv!</small></div>` : `<p class="muted">Jokeren er brukt.</p>`}`;
    $('joker')?.addEventListener('click', () => {
      if (confirm('Bruke jokeren på denne runden? Den kan bare brukes én gang.')) socket.emit('joker', (r) => { if (r?.error) alert(r.error); });
    });
  } else if (phase === 'end') {
    const place = S.teams.findIndex(t => t.id === me.teamId) + 1;
    area.innerHTML = `<div class="big-note">${place === 1 ? '🏆' : place <= 3 ? '🥈' : '🎉'}<br><small>Plass ${place} av ${S.teams.length}</small></div>
      ${S.autopilot && S.bankMode ? categoryPicker(lead) : ''}
      ${lead ? `<button class="primary start-btn" id="autoStart" ${S.building ? 'disabled' : ''}>${S.building ? '⏳ Lager quiz …' : '↻ Spill igjen'}</button>${leaderBox()}` : S.autopilot ? waitLeader(true) : ''}`;
    msg = lead && S.bankMode ? 'Nye spørsmål hver gang – velg kategorier og spill igjen' : 'Takk for i kveld!';
    if (lead) bindPicker();
    $('autoStart')?.addEventListener('click', () => { if (confirm('Starte quizen på nytt? Poengene nullstilles.')) socket.emit('autoStart'); });
  } else if (phase === 'reveal') {
    const aw = q.awarded?.[me.teamId] || 0;
    let verdict = aw > 0 ? '✅' : (myAnswer != null || mode === 'buzz') ? '❌' : '🤷';
    if (mode === 'oral') verdict = '👀';
    const dist = q.answers?.[me.teamId]?.dist;
    area.innerHTML = `<div class="big-note">${verdict}<br><small>${aw > 0 ? '+' + aw + ' poeng' : ''}</small></div>
      <div class="reveal-answer">${esc(q.answer)}</div>
      ${mode === 'order' && q.answers?.[me.teamId]?.frac != null ? `<p class="muted" style="text-align:center">${Math.round(q.answers[me.teamId].frac * 100)} % av parene stod riktig</p>` : ''}
      ${mode === 'map' && dist != null ? `<p class="muted" style="text-align:center">Dere bommet med ${fmtKm(dist)}</p>` : ''}`;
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
    if (mode === 'choice') {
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
      pmap = makeMap('pmap', 'osm', true);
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
      area.insertAdjacentHTML('beforeend', `
        <input id="ans" ${isNum ? 'inputmode="decimal"' : ''} autocomplete="off" maxlength="80"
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
