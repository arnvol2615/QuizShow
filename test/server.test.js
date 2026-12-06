// Integrasjonstest: starter en ekte server med en liten testquiz og spiller den med quizmaster og mobiler (Socket.IO).
// Bruker en midlertidig datamappe, så played.json, ip.json og Spotify-innloggingen ikke røres.
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const net = require('net');
const path = require('path');
const { io } = require('socket.io-client');

const ROOT = path.join(__dirname, '..');
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'partyquiz-server-'));
const QUIZ = path.join(DATA, 'testquiz.json');
fs.writeFileSync(QUIZ, JSON.stringify({
  title: 'Testquiz',
  rounds: [{
    name: 'Runde 1',
    questions: [
      { text: 'Hovedstaden i Norge?', mode: 'text', answer: 'Oslo', deny: ['Oslofjorden'] },
      { text: 'Hva er 2 + 2?', choices: ['3', '4', '5'], correct: 1 },
      { text: 'Gjett tallet', mode: 'number', answer: 100 },
      { text: 'Sorter etter verdi', items: [{ text: 'A', value: 3 }, { text: 'B', value: 1 }, { text: 'C', value: 2 }] },
    ],
  }],
}));

const freePort = () => new Promise((res) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });

function startServer(port, extraEnv = {}, args = [QUIZ]) {
  const child = spawn(process.execPath, ['server.js', ...args], {
    cwd: ROOT, env: { ...process.env, PORT: String(port), QUIZ_DATA_DIR: DATA, PUBLIC_HOST: '', QUIZ_IP: '', ...extraEnv },
  });
  let out = '';
  child.stdout.on('data', d => { out += d; });
  child.stderr.on('data', d => { out += d; });
  child.output = () => out;
  child.ready = new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('serveren startet ikke:\n' + out)), 15000);
    child.stdout.on('data', () => { if (out.includes('Deltakere')) { clearTimeout(t); res(); } });
    child.on('exit', (code) => { clearTimeout(t); rej(new Error(`serveren avsluttet (${code}):\n${out}`)); });
  });
  return child;
}

let port, server, url;
const sockets = [];
function connect(role) {
  const s = io(url, { query: { role }, transports: ['websocket'], forceNew: true, reconnection: false });
  s.last = null;
  s.on(role === 'host' ? 'hostState' : 'state', (st) => { s.last = st; });
  sockets.push(s);
  return new Promise((res, rej) => { s.once('connect', () => res(s)); s.once('connect_error', rej); });
}
// Sender og venter på svar (ack) fra serveren
const call = (s, ev, ...args) => new Promise((res, rej) => {
  const t = setTimeout(() => rej(new Error(`ingen svar på «${ev}»`)), 3000);
  s.emit(ev, ...args, (r) => { clearTimeout(t); res(r); });
});
// Venter til siste tilstand oppfyller et krav
const until = (s, pred, what = 'tilstand') => new Promise((res, rej) => {
  if (s.last && pred(s.last)) return res(s.last);
  const t = setTimeout(() => rej(new Error(`ventet forgjeves på ${what}: ${JSON.stringify(s.last && { phase: s.last.phase, qIndex: s.last.qIndex, teams: s.last.teams })}`)), 3000);
  const on = (st) => { if (pred(st)) { clearTimeout(t); s.off('state', on); s.off('hostState', on); res(st); } };
  s.on('state', on); s.on('hostState', on);
});
const pause = (ms) => new Promise(r => setTimeout(r, ms));
const team = (st, name) => st.teams.find(t => t.name === name);
// Serveren lever og svarer fortsatt
async function alive() {
  const r = await fetch(url + '/api/games').then(r => r.json());
  assert.equal(r.port, port);
  assert.equal(server.exitCode, null, 'serveren har stoppet');
}

test.before(async () => {
  port = await freePort();
  url = `http://127.0.0.1:${port}`;
  server = startServer(port);
  await server.ready;
});
test.after(() => {
  for (const s of sockets) s.close();
  server?.kill();
  fs.rmSync(DATA, { recursive: true, force: true });
});

test('mobil blir med som lag og vises i lista', async () => {
  const p = await connect('player');
  const r = await call(p, 'join', { name: '  Løvene  ' });
  assert.equal(r.name, 'Løvene');
  assert.ok(r.teamId);
  const st = await until(p, s => team(s, 'Løvene'), 'laget i lista');
  assert.equal(team(st, 'Løvene').connected, true);
  p.close();
});

test('tomt lagnavn avvises', async () => {
  const p = await connect('player');
  assert.ok((await call(p, 'join', { name: '   ' })).error);
  p.close();
});

test('samme lagnavn (store/små bokstaver) gir samme lag', async () => {
  const a = await connect('player'), b = await connect('player');
  const ra = await call(a, 'join', { name: 'Tigrene' });
  const rb = await call(b, 'join', { name: 'TIGRENE' });
  assert.equal(ra.teamId, rb.teamId);
  a.close(); b.close();
});

test('rare meldinger fra en mobil stopper ikke serveren', async () => {
  const p = await connect('player');
  p.emit('join', null);
  p.emit('join');
  p.emit('join', 'tekst', 'ikke en funksjon');
  p.emit('join', { name: { toString: null } });
  p.emit('answer', { a: 1 }, 42);
  p.emit('answer');
  p.emit('joker', 'x');
  p.emit('removeTeam', { evil: true });
  p.emit('setup', null);
  p.emit('giveLeader', undefined);
  p.emit('leave', 1, 2, 3);
  p.emit('finnes-ikke', 1);
  await pause(300);
  await alive();
  const r = await call(p, 'join', { name: 'Etter kaoset' });
  assert.equal(r.name, 'Etter kaoset');
  p.close();
});

test('husket lag-ID med et annet navn (etter omstart) gir ikke et annet lag', async () => {
  const a = await connect('player'), b = await connect('player');
  const ra = await call(a, 'join', { name: 'Haiene' });
  const rb = await call(b, 'join', { name: 'Gamle laget', teamId: ra.teamId });
  assert.notEqual(rb.teamId, ra.teamId);
  assert.equal(rb.name, 'Gamle laget');
  const rc = await call(b, 'join', { name: 'haiene', teamId: ra.teamId });   // samme navn: samme lag
  assert.equal(rc.teamId, ra.teamId);
  a.close(); b.close();
});

test('svar før man har blitt med avvises', async () => {
  const p = await connect('player');
  assert.ok((await call(p, 'answer', 'Oslo')).error);
  p.close();
});

test('«Bytt lag» fjerner laget – men ikke hvis en annen mobil fortsatt er med', async () => {
  const a = await connect('player'), b = await connect('player');
  await call(a, 'join', { name: 'Ørnene' });
  a.emit('leave');
  await until(a, s => !team(s, 'Ørnene'), 'at Ørnene forsvant');

  await call(a, 'join', { name: 'Ulvene' });
  await call(b, 'join', { name: 'Ulvene' });
  a.emit('leave');
  await pause(200);
  assert.ok(team(b.last, 'Ulvene'), 'Ulvene skal finnes så lenge b er med');
  b.emit('leave');
  await until(b, s => !team(s, 'Ulvene'), 'at Ulvene forsvant');
  a.close(); b.close();
});

test('en hel runde med quizmaster: skrivesvar, flervalg, tall og sortering gir riktige poeng', async () => {
  const host = await connect('host');
  await until(host, s => s.questions?.length === 4, 'hostState');
  // Rydd bort lag fra tidligere tester
  for (const t of host.last.teams) host.emit('removeTeam', t.id);
  await until(host, s => s.teams.length === 0, 'tom lagliste');

  const p1 = await connect('player'), p2 = await connect('player');
  await call(p1, 'join', { name: 'Lag 1' });
  await call(p2, 'join', { name: 'Lag 2' });

  // Spørsmål 1: skrivesvar (rundens første → rundeintro først)
  host.emit('load', 0);
  await until(host, s => s.phase === 'roundIntro' && s.qIndex === 0, 'rundeintro');
  host.emit('startRound');
  await until(host, s => s.phase === 'question', 'spørsmål 1');
  assert.deepEqual(await call(p1, 'answer', 'Olso'), { ok: true });            // skrivefeil – godtas
  assert.deepEqual(await call(p2, 'answer', 'Oslofjorden'), { ok: true });     // feil (deny)
  assert.ok((await call(p2, 'answer', '   ')).error, 'tomt svar avvises');
  host.emit('closeAnswers');
  host.emit('reveal');
  let st = await until(host, s => s.phase === 'reveal', 'fasit 1');
  assert.equal(team(st, 'Lag 1').score, 2);
  assert.equal(team(st, 'Lag 2').score, 0);

  // Spørsmål 2: flervalg – ugyldig indeks ignoreres, riktig gir poeng + fartsbonus til den første
  host.emit('next');
  await until(host, s => s.phase === 'question' && s.qIndex === 1, 'spørsmål 2');
  p1.emit('answer', 99);
  p1.emit('answer', -1);
  await pause(100);
  assert.equal(host.last.answeredBy.length, 0, 'ugyldige flervalg skal ikke registreres');
  await call(p1, 'answer', 1);
  await pause(20);
  await call(p2, 'answer', 1);
  host.emit('reveal');
  st = await until(host, s => s.phase === 'reveal' && s.qIndex === 1, 'fasit 2');
  assert.equal(team(st, 'Lag 1').score, 2 + 3);   // 2 + fartsbonus
  assert.equal(team(st, 'Lag 2').score, 2);

  // Spørsmål 3: tall – nærmest vinner, tomt og tekst avvises
  host.emit('next');
  await until(host, s => s.phase === 'question' && s.qIndex === 2, 'spørsmål 3');
  assert.ok((await call(p1, 'answer', '')).error, 'tomt tall avvises');
  assert.ok((await call(p1, 'answer', 'hundre')).error, 'tekst avvises');
  await call(p1, 'answer', '1 00');     // mellomrom fjernes → 100 (eksakt: +1)
  await call(p2, 'answer', '90,5');
  host.emit('reveal');
  st = await until(host, s => s.phase === 'reveal' && s.qIndex === 2, 'fasit 3');
  assert.equal(team(st, 'Lag 1').score, 5 + 3);
  assert.equal(team(st, 'Lag 2').score, 2);

  // Spørsmål 4: sortering – desimaltall og duplikater avvises (krasjet tidligere poengberegningen)
  host.emit('next');
  await until(host, s => s.phase === 'question' && s.qIndex === 3, 'spørsmål 4');
  assert.ok((await call(p1, 'answer', [0.5, 1, 2])).error);
  assert.ok((await call(p1, 'answer', [0, 0, 1])).error);
  assert.ok((await call(p1, 'answer', [0, 1])).error);
  assert.deepEqual(await call(p1, 'answer', [1, 2, 0]), { ok: true });   // B(1) C(2) A(3) – helt riktig
  assert.deepEqual(await call(p2, 'answer', ['0', '2', '1']), { ok: true }); // helt feil
  host.emit('reveal');
  st = await until(host, s => s.phase === 'reveal' && s.qIndex === 3, 'fasit 4');
  assert.equal(team(st, 'Lag 1').score, 8 + 3);
  assert.equal(team(st, 'Lag 2').score, 2);

  // Etter siste spørsmål: slutt
  host.emit('next');
  await until(host, s => s.phase === 'end', 'slutt');
  await alive();
  p1.close(); p2.close(); host.close();
});

test('rare kommandoer fra quizmaster ødelegger ikke tilstanden', async () => {
  const host = await connect('host');
  await until(host, s => s.questions, 'hostState');
  const before = host.last.qIndex;
  host.emit('load', 'abc');
  host.emit('load', 999.5);
  host.emit('load', -3);
  host.emit('load', null);
  host.emit('score', null);
  host.emit('score', { teamId: 'finnes-ikke', delta: 5 });
  host.emit('override', null);
  host.emit('playStep', 'x');
  host.emit('judge');
  await pause(300);
  await alive();
  const st = await until(host, s => s, 'hostState');
  assert.equal(st.qIndex, before, 'qIndex skal ikke endres av ugyldig load');
  assert.ok(Number.isInteger(st.qIndex));

  // Poeng: uendelig og tekst ignoreres
  const p = await connect('player');
  const { teamId } = await call(p, 'join', { name: 'Poenglaget' });
  host.emit('score', { teamId, delta: 'Infinity' });
  host.emit('score', { teamId, delta: 'mye' });
  host.emit('score', { teamId, delta: 3 });
  const s2 = await until(host, s => team(s, 'Poenglaget')?.score === 3, 'poeng 3');
  assert.ok(Number.isFinite(team(s2, 'Poenglaget').score));
  p.close(); host.close();
});

test('svært langt skrivesvar avkortes og serveren svarer fortsatt', async () => {
  const host = await connect('host');
  await until(host, s => s.questions, 'hostState');
  const p = await connect('player');
  await call(p, 'join', { name: 'Langt svar' });
  host.emit('load', 0);
  host.emit('startRound');
  await until(host, s => s.qIndex === 0 && s.phase === 'question', 'spørsmål 1');
  const t = Date.now();
  assert.deepEqual(await call(p, 'answer', 'x'.repeat(500_000)), { ok: true });
  assert.ok(Date.now() - t < 2000);
  const st = await until(host, s => Object.values(s.hostAnswers || {}).length, 'svaret');
  const v = Object.values(st.hostAnswers)[0].value;
  assert.ok(v.length <= 80, `lagret ${v.length} tegn`);
  await alive();
  p.close(); host.close();
});

test('/api/ip: ugyldig avvises, gyldig lagres (også IPv6) og havner i QR-adressen', async () => {
  const post = (ip) => fetch(url + '/api/ip', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ip }) }).then(r => r.json());
  assert.ok((await post('999.1.1.1')).error);
  assert.ok((await post('ikke en ip')).error);
  assert.equal((await post('192.168.50.7')).current, '192.168.50.7');
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(DATA, 'ip.json'), 'utf8')), { ip: '192.168.50.7', v: 2 });
  let g = await fetch(url + '/api/games').then(r => r.json());
  assert.equal(g.hostUrl, `http://192.168.50.7:${port}/host`);

  assert.equal((await post('[2a01::5]')).current, '2a01::5');
  g = await fetch(url + '/api/games').then(r => r.json());
  assert.equal(g.hostUrl, `http://[2a01::5]:${port}/host`);

  await post('');   // «Finn selv»
  assert.equal(fs.existsSync(path.join(DATA, 'ip.json')), false);
});

test('PUBLIC_HOST styrer adressen i utskrift og QR-kode', async () => {
  const p2 = await freePort();
  const s = startServer(p2, { PUBLIC_HOST: 'quiz.local' });
  try {
    await s.ready;
    assert.match(s.output(), new RegExp(`http://quiz\\.local:${p2}/play`));
    const g = await fetch(`http://127.0.0.1:${p2}/api/games`).then(r => r.json());
    assert.equal(g.ip.current, 'quiz.local');
  } finally { s.kill(); }
});

test('opptatt port gir en forståelig melding i stedet for en lang feilmelding', { timeout: 15000 }, async () => {
  const s = startServer(port);   // samme port som hovedserveren
  s.ready.catch(() => {});        // den skal ikke starte
  const code = await Promise.race([new Promise((res) => s.on('exit', res)), pause(10000).then(() => { s.kill(); return 'startet likevel'; })]);
  assert.equal(code, 1);
  assert.match(s.output(), /Port \d+ er allerede i bruk/);
  assert.doesNotMatch(s.output(), /at Server\.setupListenHandle/);
});

test('vanlig oppstart med spørsmålsbanken: tre spillvarianter og kategorier', { timeout: 20000 }, async () => {
  const p = await freePort();
  const s = startServer(p, {}, []);
  try {
    await s.ready;
    const g = await fetch(`http://127.0.0.1:${p}/api/games`).then(r => r.json());
    assert.deepEqual(g.games.map(x => x.id), ['host', 'auto', 'bloff']);
    const tv = io(`http://127.0.0.1:${p}`, { query: { role: 'tv' }, transports: ['websocket'], forceNew: true, reconnection: false });
    sockets.push(tv);
    const st = await new Promise((res) => tv.once('state', res));
    assert.equal(st.bankMode, true);
    assert.ok(st.categories.length >= 10, `bare ${st.categories.length} kategorier`);
  } finally { s.kill(); }
});

test('autopilot: siste runde er finale med dobbel poeng, og jokeren kan ikke brukes der', { timeout: 30000 }, async () => {
  const quizFile = path.join(DATA, 'finale.json');
  const r = (n) => ({ name: 'Runde ' + n, questions: [{ text: 'Spm ' + n, choices: ['Ja', 'Nei'], correct: 0 }] });
  fs.writeFileSync(quizFile, JSON.stringify({ title: 'Finale', autopilot: { intro: 2, reveal: 1, timer: 20 }, rounds: [r(1), r(2), r(3)] }));
  const p2 = await freePort();
  const s = startServer(p2, { QUIZ_SPEED: '0.25', QUIZ_CATCHUP: '0' }, [quizFile]);   // innhentingen testes for seg
  try {
    await s.ready;
    const u = `http://127.0.0.1:${p2}`;
    const pl = io(u, { query: { role: 'player' }, transports: ['websocket'], forceNew: true, reconnection: false });
    sockets.push(pl);
    let st = null;
    pl.on('state', (x) => { st = x; });
    await new Promise((res) => pl.once('connect', res));
    await call(pl, 'join', { name: 'Finalistene' });
    pl.emit('autoStart');
    const gains = [];
    for (let round = 0; round < 3; round++) {
      // Rundeintro: jokeren avvises bare i finalen
      while (!(st?.phase === 'roundIntro' && st.question?.roundIndex === round)) await pause(20);
      assert.equal(st.question.finale, round === 2);
      if (round === 2) assert.match((await call(pl, 'joker')).error, /Finalen/);
      while (!(st?.phase === 'question' && st.deadline)) await pause(20);
      const before = team(st, 'Finalistene').score;
      assert.deepEqual(await call(pl, 'answer', 0), { ok: true });
      while (st?.phase !== 'reveal') await pause(20);
      gains.push(team(st, 'Finalistene').score - before);
    }
    assert.ok(gains[0] > 50 && gains[1] > 50, `vanlige runder: ${gains}`);
    assert.ok(gains[2] > 1.7 * Math.max(gains[0], gains[1]), `finalen skal gi dobbelt: ${gains}`);
    pl.close();
  } finally { s.kill(); }
});

test('autopilot: lederen når finalen starter, får vanlige poeng – de andre dobbelt', { timeout: 30000 }, async () => {
  const quizFile = path.join(DATA, 'innhenting.json');
  const r = (n) => ({ name: 'Runde ' + n, questions: [{ text: 'Spm ' + n, choices: ['Ja', 'Nei'], correct: 0 }] });
  fs.writeFileSync(quizFile, JSON.stringify({ title: 'Innhenting', autopilot: { intro: 2, reveal: 1, timer: 20 }, rounds: [r(1), r(2), r(3)] }));
  const p2 = await freePort();
  const s = startServer(p2, { QUIZ_SPEED: '0.25' }, [quizFile]);
  try {
    await s.ready;
    const u = `http://127.0.0.1:${p2}`;
    const mk = async (name) => {
      const p = io(u, { query: { role: 'player' }, transports: ['websocket'], forceNew: true, reconnection: false });
      sockets.push(p); p.st = null; p.on('state', (x) => { p.st = x; });
      await new Promise((res) => p.once('connect', res));
      p.id_ = (await call(p, 'join', { name })).teamId;
      return p;
    };
    const lead = await mk('Lederne'), chase = await mk('Jegerne');
    lead.emit('autoStart');
    const gains = { lead: [], chase: [] };
    for (let round = 0; round < 3; round++) {
      while (!(lead.st?.phase === 'question' && lead.st.deadline && lead.st.question?.roundIndex === round)) await pause(20);
      if (round === 2) assert.equal(lead.st.question.finaleLeader, lead.id_);
      const b = { l: team(lead.st, 'Lederne').score, c: team(lead.st, 'Jegerne').score };
      await call(lead, 'answer', 0);                       // lederen svarer riktig hver gang
      if (round === 2) await call(chase, 'answer', 0);     // jegerne bare i finalen
      else await call(chase, 'answer', 1);
      while (lead.st?.phase !== 'reveal') await pause(20);
      gains.lead.push(team(lead.st, 'Lederne').score - b.l);
      gains.chase.push(team(lead.st, 'Jegerne').score - b.c);
    }
    assert.ok(gains.lead[2] < 1.3 * gains.lead[0], `lederen skal ikke få dobbelt i finalen: ${gains.lead}`);
    assert.ok(gains.chase[2] > 1.5 * gains.lead[0], `jegerne skal få dobbelt: ${gains.chase}`);
    lead.close(); chase.close();
  } finally { s.kill(); }
});

test('autopilot: 🔥 på rad telles, og sluttskjermen får kveldens kåringer', { timeout: 30000 }, async () => {
  const quizFile = path.join(DATA, 'kaaringer.json');
  const qs = [1, 2, 3, 4].map(n => ({ text: 'Spm ' + n, choices: ['Ja', 'Nei'], correct: 0 }));
  fs.writeFileSync(quizFile, JSON.stringify({ title: 'Kåringer', autopilot: { intro: 2, reveal: 1, timer: 20 }, rounds: [{ name: 'R', questions: qs }] }));
  const p2 = await freePort();
  const s = startServer(p2, { QUIZ_SPEED: '0.25' }, [quizFile]);
  try {
    await s.ready;
    const u = `http://127.0.0.1:${p2}`;
    const mk = async (name) => {
      const p = io(u, { query: { role: 'player' }, transports: ['websocket'], forceNew: true, reconnection: false });
      sockets.push(p); p.st = null; p.on('state', (x) => { p.st = x; });
      await new Promise((res) => p.once('connect', res));
      await call(p, 'join', { name });
      return p;
    };
    const a = await mk('Rekka'), b = await mk('Bommerne');
    a.emit('autoStart');
    for (let i = 0; i < 4; i++) {
      while (!(a.st?.phase === 'question' && a.st.deadline && a.st.qIndex === i)) await pause(20);
      await call(a, 'answer', 0);
      await call(b, 'answer', 1);
      while (a.st?.phase !== 'reveal') await pause(20);
    }
    assert.equal(team(a.st, 'Rekka').streak, 4);
    assert.equal(team(a.st, 'Bommerne').streak, 0);
    while (a.st?.phase !== 'end') await pause(20);
    const fire = a.st.awards.find(x => x.icon === '🔥');
    assert.equal(fire?.team, 'Rekka');
    assert.ok(a.st.awards.length >= 2, JSON.stringify(a.st.awards));
    a.close(); b.close();
  } finally { s.kill(); }
});

test('autopilot med to runder (Bløff): de 3 siste spørsmålene er finale, med eget banner', { timeout: 30000 }, async () => {
  const quizFile = path.join(DATA, 'finale-tail.json');
  const qs = (n, k) => Array.from({ length: k }, (_, j) => ({ text: `Spm ${n}.${j}`, choices: ['Ja', 'Nei'], correct: 0 }));
  fs.writeFileSync(quizFile, JSON.stringify({ title: 'Kort', autopilot: { intro: 1, reveal: 1, timer: 20 },
    rounds: [{ name: 'Runde 1', questions: qs(1, 2) }, { name: 'Runde 2', questions: qs(2, 5) }] }));
  const p2 = await freePort();
  const s = startServer(p2, { QUIZ_SPEED: '0.2' }, [quizFile]);
  try {
    await s.ready;
    const pl = io(`http://127.0.0.1:${p2}`, { query: { role: 'player' }, transports: ['websocket'], forceNew: true, reconnection: false });
    sockets.push(pl);
    let st = null;
    const seen = {};
    pl.on('state', (x) => { st = x; if (x.question) seen[x.qIndex + ':' + x.phase] = { finale: x.question.finale, tail: x.question.finaleTail }; });
    await new Promise((res) => pl.once('connect', res));
    await call(pl, 'join', { name: 'Bløfferne' });
    pl.emit('autoStart');
    while (!(st?.qIndex === 4 && st.phase === 'question')) {
      if (st?.phase === 'question' && st.deadline && !st.answeredBy?.length) await call(pl, 'answer', 0).catch(() => {});
      await pause(20);
    }
    assert.equal(seen['3:question']?.finale, false, 'spørsmål 2 i runde 2 er ikke finale');
    assert.deepEqual(seen['4:roundIntro'], { finale: true, tail: 3 }, 'finalen midt i runden får rundeintro med banner');
    assert.equal(seen['2:roundIntro']?.finale, false);
    pl.close();
  } finally { s.kill(); }
});

test('autopilot: 👍/👎 for forrige runde på rundeintroen og siste runde på sluttskjermen, lagret i feedback.json', { timeout: 30000 }, async () => {
  const quizFile = path.join(DATA, 'rate.json');
  const r = (n) => ({ name: 'Runde ' + n, questions: [{ text: 'Spm ' + n, choices: ['Ja', 'Nei'], correct: 0 }] });
  fs.writeFileSync(quizFile, JSON.stringify({ title: 'Dom', autopilot: { intro: 2, reveal: 1, timer: 20 }, rounds: [r(1), r(2)] }));
  const fbFile = path.join(DATA, 'feedback.json');
  fs.rmSync(fbFile, { force: true });
  const p2 = await freePort();
  const s = startServer(p2, { QUIZ_SPEED: '0.25' }, [quizFile]);
  try {
    await s.ready;
    const pl = io(`http://127.0.0.1:${p2}`, { query: { role: 'player' }, transports: ['websocket'], forceNew: true, reconnection: false });
    sockets.push(pl);
    let st = null;
    pl.on('state', (x) => { st = x; });
    await new Promise((res) => pl.once('connect', res));
    await call(pl, 'join', { name: 'Dommerne' });
    assert.match((await call(pl, 'rate', 1)).error, /Ikke nå/, 'ingen dom før en runde er spilt');
    pl.emit('autoStart');
    while (!(st?.phase === 'roundIntro' && st.question?.roundIndex === 1)) await pause(20);
    assert.equal(st.question.prevRound, 'Runde 1');
    assert.deepEqual(await call(pl, 'rate', 1), { ok: true });
    assert.match((await call(pl, 'rate', 5)).error, /Ikke nå/);
    while (st?.phase !== 'end') await pause(20);
    assert.deepEqual(await call(pl, 'rate', -1), { ok: true });
    await pause(100);
    assert.deepEqual(st.roundVotes.map(x => [x.up, x.down]), [[1, 0], [0, 1]]);
    const saved = JSON.parse(fs.readFileSync(fbFile, 'utf8'));
    assert.equal(saved.length, 1, 'én rad per spill, også når siste dom kommer etter slutt');
    assert.deepEqual(saved[0].rounds.map(x => x.name), ['Runde 1', 'Runde 2']);
    pl.close();
  } finally { s.kill(); }
});

test('autopilot: 🎯 laget som ligger alene sist, velger neste kategori på rundeintroen', { timeout: 60000 }, async () => {
  const p2 = await freePort();
  const s = startServer(p2, { QUIZ_SPEED: '0.15', QUIZ_MIX: '0' }, ['--auto']);
  try {
    await s.ready;
    const u = `http://127.0.0.1:${p2}`;
    const mk = (role) => { const x = io(u, { query: { role }, transports: ['websocket'], forceNew: true, reconnection: false }); sockets.push(x); return x; };
    const tv = mk('tv'), host = mk('host');
    let H = null;
    host.on('hostState', (x) => { H = x; });
    const pl = {}, st = {};
    for (const n of ['Ener', 'Toer', 'Sist']) {
      pl[n] = mk('player');
      pl[n].on('state', (x) => { st[n] = x; });
      await new Promise((res) => pl[n].once('connect', res));
      await call(pl[n], 'join', { name: n });
    }
    tv.emit('setup', { cats: ['kunnskap', 'sprak', 'gjett', 'skriv'], perRound: 2 });
    await pause(200);
    tv.emit('autoStart');
    const S = () => st.Sist;
    // Runde 1: Ener og Toer svarer riktig, Sist svarer ikke
    const answered = new Set();
    while (!(S()?.phase === 'roundIntro' && S().question?.roundIndex === 1)) {
      const q = H?.current;
      if (S()?.phase === 'question' && S().deadline && q && !answered.has(S().qIndex)) {
        answered.add(S().qIndex);
        const v = q.mode === 'choice' ? q.correct : q.mode === 'text' ? q.answer : q.mode === 'number' ? Number(q.answer) : q.mode === 'order' ? q.items.map((x, i) => [x.value, i]).sort((a, b) => a[0] - b[0]).map(x => x[1]) : q.location;
        for (const n of ['Ener', 'Toer']) await call(pl[n], 'answer', v);
      }
      await pause(20);
    }
    const c = S().challenge;
    assert.ok(c, 'utfordringskortet skal vises');
    assert.equal(S().teams.find(t => t.id === c.team).name, 'Sist');
    assert.equal(c.options[0].round, 1);
    assert.ok(!c.options.some(o => o.name === 'Lynrunde'), 'lynrunden kan ikke velges');
    assert.match((await call(pl.Ener, 'challenge', c.options[1].round)).error, /Ikke deres tur/);
    const want = c.options[1].name;
    assert.deepEqual(await call(pl.Sist, 'challenge', c.options[1].round), { ok: true });
    while (!(S()?.phase === 'roundIntro' && S().question?.round === want)) await pause(20);
    assert.equal(S().question.roundIndex, 1);
    assert.match(S().challengeMsg, /Sist valgte/);
    assert.equal(S().challenge, null, 'bare ett valg per runde');
    // Vanskelighetsgraden læres fra svarene (2 av 2 svar riktige i runde 1)
    const diff = JSON.parse(fs.readFileSync(path.join(DATA, 'difficulty.json'), 'utf8'));
    assert.ok(Object.values(diff).some(d => d.n === 2 && d.hit === 2), JSON.stringify(diff));
  } finally { s.kill(); }
});

test('autopilot: 🎲 satsing før siste spørsmål – treff vinner innsatsen, bom taper den', { timeout: 60000 }, async () => {
  const quizFile = path.join(DATA, 'satsing.json');
  const r = (n) => ({ name: 'Runde ' + n, questions: [1, 2, 3].map(k => ({ text: `Spm ${n}.${k}`, choices: ['Ja', 'Nei'], correct: 0 })) });
  fs.writeFileSync(quizFile, JSON.stringify({ title: 'Satsing', autopilot: { intro: 2, reveal: 1, timer: 20 }, rounds: [r(1), r(2)] }));
  const p2 = await freePort();
  const s = startServer(p2, { QUIZ_SPEED: '0.25', QUIZ_FINALE: '0' }, [quizFile]);
  try {
    await s.ready;
    const u = `http://127.0.0.1:${p2}`;
    const mk = async (name) => {
      const p = io(u, { query: { role: 'player' }, transports: ['websocket'], forceNew: true, reconnection: false });
      sockets.push(p); p.st = null; p.on('state', (x) => { p.st = x; });
      await new Promise((res) => p.once('connect', res));
      p.id_ = (await call(p, 'join', { name })).teamId;
      return p;
    };
    const a = await mk('Satserne'), b = await mk('Våghalsene');
    a.emit('autoStart');
    for (let i = 0; i < 5; i++) {
      while (!(a.st?.phase === 'question' && a.st.deadline && a.st.qIndex === i)) await pause(20);
      assert.equal(a.st.question.wager, null);
      assert.match((await call(a, 'wager', 0.5)).error, /ikke åpen/);
      await call(a, 'answer', 0); await call(b, 'answer', 0);
      while (a.st?.phase !== 'reveal') await pause(20);
    }
    // Siste spørsmål: egen intro der lagene satser
    while (!(a.st?.phase === 'roundIntro' && a.st.qIndex === 5)) await pause(20);
    assert.equal(a.st.question.wager.open, true);
    assert.match((await call(a, 'wager', 0.3)).error, /Ugyldig/);
    const sa = team(a.st, 'Satserne').score, sb = team(a.st, 'Våghalsene').score;
    assert.deepEqual(await call(a, 'wager', 0.5), { ok: true });
    assert.deepEqual(await call(b, 'wager', 1), { ok: true });
    assert.equal(a.st.question.wager.placed[b.id_].amt, sb);
    // Alle har satset: spørsmålet starter uten å vente ut hele introen
    while (!(a.st?.phase === 'question' && a.st.deadline)) await pause(20);
    await call(a, 'answer', 0); await call(b, 'answer', 1);
    while (a.st?.phase !== 'reveal') await pause(20);
    const res = a.st.question.wager.result;
    // Bom: taper innsatsen, men aldri mer enn halvparten av poengene
    assert.deepEqual(res.find(x => x.id === b.id_), { id: b.id_, amt: sb, hit: false, delta: -Math.floor(sb / 2) });
    assert.equal(team(a.st, 'Våghalsene').score, sb - Math.floor(sb / 2));
    assert.ok(team(a.st, 'Satserne').score >= sa + Math.round(sa / 2) + 1, 'treff gir poeng + innsats');
    a.close(); b.close();
  } finally { s.kill(); }
});

test('📷 lagbilde: liten JPEG lagres i minnet og vises via /photo, alt annet avvises', { timeout: 20000 }, async () => {
  const p2 = await freePort();
  const s = startServer(p2, {}, ['--auto']);
  try {
    await s.ready;
    const u = `http://127.0.0.1:${p2}`;
    const pl = io(u, { query: { role: 'player' }, transports: ['websocket'], forceNew: true, reconnection: false });
    sockets.push(pl);
    let st = null;
    pl.on('state', (x) => { st = x; });
    await new Promise((res) => pl.once('connect', res));
    const { teamId } = await call(pl, 'join', { name: 'Fotogruppa' });
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]);
    assert.match((await call(pl, 'photo', 'data:image/png;base64,AAAA')).error, /Ugyldig/);
    assert.match((await call(pl, 'photo', 'data:image/jpeg;base64,' + Buffer.from('ikke et bilde').toString('base64'))).error, /Ugyldig/);
    assert.deepEqual(await call(pl, 'photo', 'data:image/jpeg;base64,' + jpeg.toString('base64')), { ok: true });
    await pause(50);
    assert.ok(st.teams.find(t => t.id === teamId).photo > 0);
    assert.ok(st.teams.find(t => t.id === teamId).avatar, 'laget har fått et dyr');
    const r = await fetch(`${u}/photo/${teamId}`);
    assert.equal(r.headers.get('content-type'), 'image/jpeg');
    assert.deepEqual(Buffer.from(await r.arrayBuffer()), jpeg);
    await call(pl, 'photo', null);
    assert.equal((await fetch(`${u}/photo/${teamId}`)).status, 404);
  } finally { s.kill(); }
});
