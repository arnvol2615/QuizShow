// Partyquiz – quizmasterpanel
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const MODE_NAME = { buzz: 'buzzer', choice: 'flervalg', text: 'fritekst', number: 'tall', map: 'kartnål', order: 'sortering', bluff: 'bløff', oral: 'muntlig/papir' };
const MEDIA_ICON = { spotify: '🎵', youtube: '🎬', image: '🖼️', satellite: '🛰️', audio: '🔊', multi: '⏳', none: '❓' };
const socket = io({ query: { role: 'host' } });
let S = null, clockOffset = 0;
const send = (ev, arg) => socket.emit(ev, arg);

socket.on('hostState', (s) => { S = s; clockOffset = s.serverNow - Date.now(); render(); });
socket.on('toast', (msg) => {
  $('toast').textContent = msg; $('toast').classList.remove('hidden');
  setTimeout(() => $('toast').classList.add('hidden'), 3000);
});

$('right').onclick = () => send('judge', true);
$('wrong').onclick = () => send('judge', false);
$('clearBuzz').onclick = () => send('clearBuzz');
$('lobby').onclick = () => send('lobby');
$('end').onclick = () => { if (confirm('Avslutte og vise resultatet?')) send('end'); };
$('reload').onclick = () => send('reloadQuiz');
$('resetGame').onclick = () => { if (confirm('Nullstille poeng og jokere og gå til lobbyen? Lagene beholdes.')) send('resetGame'); };

// ----- Kategorivalg (spørsmålsbanken) -----
// 🎲 Fem tilfeldige kategorier (bare når det finnes flere enn fem å velge mellom)
const RANDOM_CATS = 5;
const randomCats = () => (S.categories || []).filter(c => !c.needsSpotify).map(c => [Math.random(), c.id]).sort((a, b) => a[0] - b[0]).slice(0, RANDOM_CATS).map(x => x[1]);
const canRandom = () => (S.categories || []).length > RANDOM_CATS;

const selectedCats = () => S.setup.cats || S.categories.map(c => c.id);
function categoryPicker() {
  const sel = selectedCats();
  return `<div class="cat-picker">${S.categories.map(c => `
      <label class="${sel.includes(c.id) ? '' : 'off'}" title="${esc(c.variants.join(', '))}">
        <input type="checkbox" data-cat="${c.id}" ${sel.includes(c.id) ? 'checked' : ''}> ${c.icon} ${esc(c.name)}
        <small class="muted">${c.variants.length} varianter${c.needsSpotify ? ' · Spotify' : ''}</small></label>`).join('')}</div>
    <div class="row" style="margin-top:.5rem;gap:.4rem">
      <button data-all="1">Alle</button><button data-all="0">Ingen</button>${canRandom() ? '<button data-random>🎲 Tilfeldige 5</button>' : ''}
      <span class="muted" style="margin-left:.6rem">Spørsmål per kategori:</span>
      ${[3, 5, 8, 10].map(n => `<button data-per="${n}" class="${!S.setup.total && S.setup.perRound === n ? 'primary' : ''}">${n}</button>`).join('')}
    </div>
    <div class="row" style="margin-top:.4rem;gap:.4rem">
      <span class="muted">…eller totalt:</span>
      ${[15, 20, 30, 40, 50].map(n => `<button data-total="${n}" class="${S.setup.total === n ? 'primary' : ''}">${n}</button>`).join('')}
      <span class="muted" style="margin-left:.4rem">${setupSummary(sel.length)}</span>
    </div>`;
}
// «20 spørsmål · 4–5 per kategori»
function setupSummary(n) {
  if (!n) return 'Velg minst én kategori';
  if (!S.setup.total) return `${n * S.setup.perRound} spørsmål totalt`;
  const lo = Math.floor(S.setup.total / n), hi = Math.ceil(S.setup.total / n);
  return `${S.setup.total} spørsmål · ${lo === hi ? lo : `${lo}–${hi}`} per kategori`;
}
function bindPicker() {
  document.querySelectorAll('[data-cat]').forEach(cb => cb.onchange = () => {
    const sel = new Set(selectedCats());
    cb.checked ? sel.add(cb.dataset.cat) : sel.delete(cb.dataset.cat);
    send('setup', { cats: S.categories.map(c => c.id).filter(id => sel.has(id)) });
  });
  document.querySelectorAll('[data-all]').forEach(b => b.onclick = () => send('setup', { cats: b.dataset.all === '1' ? S.categories.map(c => c.id) : [] }));
  document.querySelectorAll('[data-random]').forEach(b => b.onclick = () => send('setup', { cats: randomCats() }));
  document.querySelectorAll('[data-per]').forEach(b => b.onclick = () => send('setup', { perRound: Number(b.dataset.per) }));
  document.querySelectorAll('[data-total]').forEach(b => b.onclick = () => send('setup', { total: Number(b.dataset.total) }));
}

function nextStep() {
  const q = S?.current;
  if (!q || !q.steps.length || !['question', 'closed', 'answers'].includes(S.phase)) return;
  send('playStep', Math.min(S.step + 1, q.steps.length - 1));
}
const isLast = () => S && S.qIndex >= S.qCount - 1;

function btn(id, label, cls = '', disabled = false) { return `<button id="${id}" class="${cls}" ${disabled ? 'disabled' : ''}>${label}</button>`; }

function render() {
  if (!S) return;
  $('title').textContent = S.title;
  $('joinUrl').textContent = S.joinUrl;
  $('tvBadge').textContent = 'TV: ' + (S.tv.message || (S.tv.ready ? 'klar' : 'ikke klar'));
  $('tvBadge').className = 'badge ' + (S.tv.ready ? 'ok' : 'bad');

  const q = S.current, phase = S.phase;
  const cur = $('cur');

  if (S.bankMode && (phase === 'lobby' || phase === 'end')) {
    // Startskjerm: velg kategorier fra spørsmålsbanken
    cur.innerHTML = `${S.game ? `<p style="margin-top:0"><b>${S.game.icon} ${esc(S.game.name)}</b> · <a href="/" style="color:inherit">⇄ Bytt spill</a></p>` : ''}
      ${phase === 'end' ? '<p>🏆 Resultatet vises på TV-en. Velg kategorier for en ny runde:</p>' : `<p class="muted">Lobby – TV-en viser QR-koden. ${S.teams.length} lag påmeldt.</p>`}
      ${categoryPicker()}
      <div class="row" style="margin-top:.8rem">${btn('startGame', S.building ? '⏳ Lager quiz …' : '▶ Start quiz', 'primary', S.building || !selectedCats().length)}
      ${S.qIndex >= 0 && phase === 'lobby' ? btn('continueQuiz', '▶ Fortsett forrige quiz') : ''}</div>
      ${S.playlistInfo ? `<p class="muted" style="font-size:.85rem">${esc(S.playlistInfo)}</p>` : ''}`;
    bindPicker();
    $('startGame').onclick = () => send('startGame');
    if ($('continueQuiz')) $('continueQuiz').onclick = () => send('load', Math.max(0, S.qIndex));
  } else if (phase === 'lobby' || !q) {
    cur.innerHTML = `<p class="muted">Lobby – TV-en viser QR-koden. ${S.teams.length} lag påmeldt.</p>
      ${btn('startQuiz', S.qIndex < 0 ? '▶ Start quizen' : '▶ Fortsett quizen', 'primary')}`;
    $('startQuiz').onclick = () => send('load', Math.max(0, S.qIndex));
  } else if (phase === 'end') {
    cur.innerHTML = `<p>🏆 Resultatet vises på TV-en.</p>`;
  } else if (phase === 'roundIntro') {
    const jokers = S.teams.filter(t => t.jokerRound === q.roundIndex).map(t => esc(t.name));
    cur.innerHTML = `
      <div class="muted">Runde ${q.roundIndex + 1} av ${S.rounds.length}</div>
      <div class="cur-answer">${esc(q.round)}</div>
      <p class="muted">${esc(q.roundInfo)}</p>
      <p>Lagene kan bruke jokeren nå. ${jokers.length ? '🃏 ' + jokers.join(', ') : 'Ingen jokere ennå.'}
      ${q.hideScores ? '<br>🤫 Poengtavla er skjult i denne runden.' : ''}</p>
      ${btn('startRound', '▶ Start runden', 'primary')}`;
    $('startRound').onclick = () => send('startRound');
  } else {
    const r = q.resolved;
    const m = q.media;
    const mediaInfo = m.kind === 'spotify'
      ? `Spotify: ${r ? (r.uri ? `<span class="badge ok">${esc(r.artist)} – ${esc(r.name)} (${esc(r.year)})</span>` : `<span class="badge bad">${esc(r.name)}</span>`) : '<span class="badge">ikke sjekket</span>'} · start ${m.start}s`
      : m.kind === 'youtube' ? `YouTube: <span class="badge ${q.ytCheck === 'ok' ? 'ok' : q.ytCheck ? 'bad' : ''}">${esc(m.id)}${q.ytCheck && q.ytCheck !== 'ok' ? ' – kan ikke spilles (' + esc(q.ytCheck) + ')' : ''}</span> · ${m.start}s${m.end ? '–' + m.end + 's' : ''}${m.mute ? ' · uten lyd' : ''}${m.rate && m.rate !== 1 ? ' · ' + m.rate + 'x' : ''}`
      : m.kind === 'image' ? `Bilde: <span class="badge">${esc(m.reveal || 'vanlig')}</span>`
      : m.kind === 'audio' ? `Lyd: <span class="badge">${esc(decodeURIComponent(String(m.src).split('/').pop()))}</span>`
      : m.kind === 'multi' ? `Hint: ${(m.parts || []).map(p => MEDIA_ICON[p.kind] || '📰').join(' → ')}`
      : m.kind === 'satellite' ? `Satellitt: <span class="badge">zoom ${m.zoomFrom} → ${m.zoomTo}</span> · ${m.lat}, ${m.lon}` : '';
    const stepBtns = q.steps.length && !((m.kind === 'image' || m.kind === 'satellite') && q.steps.length === 1) ? `<div class="row" style="margin-top:.5rem">${q.steps.map((sec, i) => `
      <button class="${i === S.step + 1 ? 'primary' : ''}" data-step="${i}" ${phase === 'reveal' ? 'disabled' : ''}>
        ${m.kind === 'multi' ? `${MEDIA_ICON[m.parts[i]?.kind] || '📰'} Hint ${i + 1}` : m.kind === 'image' || m.kind === 'satellite' ? `Nivå ${i + 1}` : `▶ ${sec}s`}${q.mode === 'buzz' ? ` (${q.points[i] ?? q.points.at(-1)} p)` : ''}</button>`).join('')}
      </div>` : '';
    const playCtl = ['spotify', 'youtube', 'audio', 'multi'].includes(m.kind) ? `<div class="row" style="margin-top:.5rem">
      ${btn('pause', '⏸ Pause')} ${btn('resume', '⏵ Fortsett')} ${btn('full', '↺ Spill fra start')}</div>` : '';

    const answerMode = ['choice', 'text', 'number', 'map', 'order'].includes(q.mode);
    const timeLeft = S.deadline ? Math.max(0, Math.ceil((S.deadline - (Date.now() + clockOffset)) / 1000)) : 0;
    const flow = [];
    const bl = S.bluffHost;
    if (q.mode === 'bluff') {
      // Bløff: skriv løgner -> avstemning -> fasit
      if (phase === 'question') flow.push(btn('timer', S.deadline ? `⏱ ${timeLeft}s` : `⏱ Start nedtelling (${bl?.stage === 'vote' ? q.voteTimer : q.timer}s)`, 'gold', !!S.deadline));
      if (phase === 'question' && bl?.stage === 'write') flow.push(btn('vote', '🗳️ Til avstemning', 'primary'));
      if (phase === 'question' && bl?.stage === 'vote') flow.push(btn('close', '🔒 Lås stemmer'));
      if (bl?.stage === 'vote' && phase !== 'reveal') flow.push(btn('reveal', '✅ Fasit og poeng', 'primary'));
    } else if (answerMode) {
      if (phase === 'question') {
        flow.push(btn('timer', S.deadline ? `⏱ ${timeLeft}s` : `⏱ Start nedtelling (${q.timer}s)`, 'gold', !!S.deadline));
        flow.push(btn('close', '🔒 Lås svar'));
      }
      if (['question', 'closed'].includes(phase)) flow.push(btn('show', '📺 Vis svarene på TV'));
      if (phase !== 'reveal') flow.push(btn('reveal', '✅ Fasit og poeng', 'primary'));
    } else if (phase !== 'reveal') flow.push(btn('reveal', '✅ Vis fasit', 'gold'));
    if (phase === 'reveal') flow.push(btn('next', isLast() ? '🏆 Vis resultat' : 'Neste ▶', 'primary'));

    cur.innerHTML = `
      <div class="muted">${MEDIA_ICON[m.kind] || ''} ${esc(q.round)} · spørsmål ${S.qIndex + 1}/${S.qCount} · ${MODE_NAME[q.mode]}
        ${q.points.length ? ` · ${q.points.join('/')} p` : ''}${q.speedBonus && answerMode ? ' + fartsbonus' : ''}</div>
      ${q.text ? `<div style="font-size:1.1rem;margin:.3rem 0">${esc(q.text)}</div>` : ''}
      <div class="cur-answer">Fasit: ${esc(q.display)}</div>
      ${q.hint ? `<div class="muted">${esc(q.hint)}</div>` : ''}
      <div style="font-size:.9rem;margin:.3rem 0">${mediaInfo}</div>
      ${stepBtns}${playCtl}
      <div class="row" style="margin-top:.8rem">${flow.join(' ')} ${btn('prev', '◀ Forrige')} ${phase !== 'reveal' ? btn('skip', 'Hopp over ▶') : ''}</div>
      <p class="muted" style="font-size:.85rem;margin-bottom:0">${statusLine(q)}</p>`;

    cur.querySelectorAll('[data-step]').forEach(b => b.onclick = () => send('playStep', Number(b.dataset.step)));
    const on = (id, fn) => { const el = $(id); if (el) el.onclick = fn; };
    on('pause', () => send('pause')); on('resume', () => send('resume')); on('full', () => send('playFull'));
    on('timer', () => send('startTimer')); on('close', () => send('closeAnswers')); on('show', () => send('showAnswers'));
    on('vote', () => send('bluffVote'));
    on('reveal', () => send('reveal')); on('next', () => send('next')); on('prev', () => send('prev')); on('skip', () => send('next'));
  }

  // ----- Buzz -----
  const bt = S.teams.find(t => t.id === S.buzz);
  $('buzzBox').classList.toggle('hidden', !bt);
  if (bt) $('buzzName').textContent = '🔔 ' + bt.name + ' buzzet!';

  // ----- Svar -----
  renderAnswers(q);

  // ----- Spørsmålsliste (gruppert på runde) -----
  let lastRound = -1;
  $('qlist').innerHTML = S.questions.map((x, i) => {
    const head = x.roundIndex !== lastRound ? `<div class="qround">${esc(x.round)}${x.hideScores ? ' 🤫' : ''}</div>` : '';
    lastRound = x.roundIndex;
    const warn = x.media.kind === 'spotify' ? (x.resolved ? (x.resolved.uri ? '✓' : '⚠') : '')
      : x.media.kind === 'youtube' ? (x.ytCheck === 'ok' ? '✓' : x.ytCheck ? '<span title="Kan ikke spilles: ' + esc(x.ytCheck) + '">⚠</span>' : '') : '';
    return head + `<div class="qitem ${i === S.qIndex ? 'cur' : ''}" data-q="${i}">
      <span class="muted">${i + 1}</span>
      <span>${MEDIA_ICON[x.media.kind] || ''} ${esc(x.text || x.display)}<small>${MODE_NAME[x.mode]} · fasit: ${esc(x.display)}</small></span>
      <span>${warn}</span></div>`;
  }).join('');
  $('qlist').querySelectorAll('[data-q]').forEach(el => el.onclick = () => send('load', Number(el.dataset.q)));

  // ----- Lag -----
  $('teams').innerHTML = S.teams.map(t => `
    <div class="team-row">
      <span>${t.connected === false ? '⚪' : '🟢'} ${esc(t.name)} ${t.jokerRound != null ? `<span title="Joker brukt i runde ${t.jokerRound + 1}">🃏${t.jokerRound + 1}</span>` : ''}</span>
      <span class="row" style="gap:.3rem;flex-wrap:nowrap">
        <button data-t="${t.id}" data-d="-1">−</button>
        <b style="min-width:2ch;text-align:center">${t.score}</b>
        <button data-t="${t.id}" data-d="1">+</button>
        <button data-rm="${t.id}" title="Fjern lag">✕</button>
      </span>
    </div>`).join('') || '<p class="muted">Ingen lag ennå</p>';
  $('teams').querySelectorAll('[data-d]').forEach(b => b.onclick = () => send('score', { teamId: b.dataset.t, delta: Number(b.dataset.d) }));
  $('teams').querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { if (confirm('Fjerne laget?')) send('removeTeam', b.dataset.rm); });
}

function statusLine(q) {
  const p = S.phase;
  if (p === 'reveal') return 'Fasit vises på TV-en. Juster poeng manuelt i lagslista ved behov.';
  if (q.mode === 'buzz') {
    const locked = S.lockedOut.length ? ' Utestengt: ' + S.lockedOut.map(id => esc(S.teams.find(t => t.id === id)?.name)).join(', ') + '.' : '';
    return (S.step < 0 ? 'Ingen klipp spilt ennå – buzzerne er låst.' : `Riktig nå gir ${q.points[Math.min(S.step, q.points.length - 1)]} p.`) + locked;
  }
  if (q.mode === 'oral') return 'Muntlig/papir: vis fasit og gi poeng manuelt med + / −.';
  if (q.mode === 'bluff') return S.bluffHost?.stage === 'write'
    ? `${Object.keys(S.bluffHost.lies).length} av ${S.teams.length} lag har levert en løgn. Trykk «Til avstemning» når alle er klare.`
    : `${Object.keys(S.hostAnswers).length} av ${S.teams.length} lag har stemt. Riktig = ${q.points[0]} p, hvert lag dere lurer = 1 p.`;
  const n = Object.keys(S.hostAnswers).length;
  return `${n} av ${S.teams.length} lag har svart.` + (p === 'closed' ? ' Svarene er låst.' : p === 'answers' ? ' Svarene vises på TV-en.' : '');
}

function renderAnswers(q) {
  const panel = $('ansPanel');
  const show = q && ['choice', 'text', 'number', 'map', 'order', 'bluff'].includes(q.mode) && !['lobby', 'roundIntro', 'end'].includes(S.phase);
  panel.classList.toggle('hidden', !show);
  if (!show) return;
  if (q.mode === 'bluff') {
    // Løgnene (skrivefasen) eller stemmene (avstemningen)
    const bl = S.bluffHost || {}, opts = bl.options || [];
    $('answers').innerHTML = S.teams.map(t => {
      const lie = bl.lies?.[t.id], vote = S.hostAnswers[t.id];
      const o = vote ? opts[vote.value] : null;
      return `<div class="team-row"><span><b>${esc(t.name)}</b><br>${lie ? '🤥 ' + esc(lie) : '<span class="muted">ingen løgn ennå</span>'}</span>
        <span>${o ? `<span class="badge ${o.truth ? 'ok' : 'bad'}">🗳️ ${esc(o.text)}</span>` : ''}</span></div>`;
    }).join('');
    return;
  }
  const A = S.hostAnswers;
  const rows = S.teams.map(t => {
    const a = A[t.id];
    if (!a) return `<div class="team-row"><span class="muted">${esc(t.name)}</span><span class="muted">–</span></div>`;
    let val = a.value, mark = '';
    if (q.mode === 'choice') val = `${LETTERS[a.value]}: ${q.choices[a.value]}`;
    if (q.mode === 'number') { val = `${a.value}${q.unit ? ' ' + q.unit : ''}`; mark = S.numberWinners.includes(t.id) ? '<span class="badge ok">nærmest</span>' : ''; }
    if (q.mode === 'order') val = a.value.map(i => LETTERS[i] + ': ' + (q.items?.[i]?.text ?? '')).join(' → ');
    if (q.mode === 'map') { val = `📍 ${a.dist != null ? Math.round(a.dist).toLocaleString('nb-NO') + ' km unna' : a.value.join(', ')}`; mark = S.numberWinners.includes(t.id) ? '<span class="badge ok">nærmest</span>' : ''; }
    const eff = a.override ?? a.auto;
    if (q.mode === 'choice' || q.mode === 'text') mark = `<span class="badge ${eff ? 'ok' : 'bad'}">${eff ? 'riktig' : 'feil'}${a.override != null ? ' (manuelt)' : ''}</span>`;
    const toggle = q.mode === 'text' && S.phase !== 'reveal'
      ? `<button data-ov="${t.id}" data-v="${eff ? 'false' : 'true'}" style="padding:.2em .6em">${eff ? '✗' : '✓'}</button>` : '';
    return `<div class="team-row"><span><b>${esc(t.name)}</b> <span class="muted">${(a.at / 1000).toFixed(1)}s</span><br>${esc(val)}</span>
      <span class="row" style="gap:.3rem;flex-wrap:nowrap">${mark}${toggle}</span></div>`;
  }).join('');
  $('answers').innerHTML = rows + (q.mode === 'text' ? '<p class="muted" style="font-size:.85rem">Automatisk retting tåler små skrivefeil. Trykk ✓/✗ for å overstyre før fasit.</p>' : '');
  $('answers').querySelectorAll('[data-ov]').forEach(b => b.onclick = () => send('override', { teamId: b.dataset.ov, value: b.dataset.v === 'true' }));
}

setInterval(() => { if (S?.deadline && S.phase === 'question') render(); }, 500);

document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); if (S?.phase === 'roundIntro') send('startRound'); else nextStep(); }
  else if (k === 'p') send('pause');
  else if (k === 'o') send('resume');
  else if (k === 'r' && S?.buzz) send('judge', true);
  else if (k === 'f' && S?.buzz) send('judge', false);
  else if (k === 't') send('startTimer');
  else if (k === 'l') send('closeAnswers');
  else if (k === 's') send('showAnswers');
  else if (k === 'v') send('reveal');
  else if (k === 'n') send('next');
});
