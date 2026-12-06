// Testbot: spiller et helt autopilot-spill med falske lag og måler flyt, tempo og spenning.
// Starter en egen server med midlertidig datamappe (played.json og Spotify-innloggingen røres ikke),
// og kjører tidtakerne raskere med QUIZ_SPEED. Tider i rapporten er omregnet til ekte sekunder.
//
//   node tools/playtest.js                      – 4 lag, 5 tilfeldige kategorier à 5 spørsmål
//   node tools/playtest.js --runs 3             – tre spill, med samlet oversikt
//   node tools/playtest.js --runs 20 --even     – 20 spill med jevne lag (4 om gangen; --parallel N)
//   node tools/playtest.js --game bloff --teams 6 --cats 3 --per 4 --speed 0.05 --seed 7
//   node tools/playtest.js --cats geografi,film  – bestemte kategorier (id)
//   node tools/playtest.js --watch --port 8090 --wait 30 --teams 3
//        – ekte tempo på fast port, venter 30 s så du kan åpne TV-en og bli med som ekstra lag (skjermbilder)
//
// Rapport: tools/out/playtest/<tid>.md og .json (mappa er i .gitignore)
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const net = require('net');
const path = require('path');
const { io } = require('socket.io-client');

const ROOT = path.join(__dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const OPT = {
  game: arg('game', 'auto'),
  teams: Number(arg('teams', 4)),
  cats: arg('cats', '5'),
  per: Number(arg('per', 5)),
  watch: process.argv.includes('--watch'),
  port: Number(arg('port', 0)),
  wait: Number(arg('wait', 0)),
  speed: Number(arg('speed', process.argv.includes('--watch') ? 1 : 0.1)),
  runs: Number(arg('runs', 1)),
  parallel: Number(arg('parallel', 4)),
  even: process.argv.includes('--even'),
  seed: Number(arg('seed', Date.now() % 100000)),
};

// Enkel, seedet tilfeldighet så et spill kan gjentas
let seed = OPT.seed;
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());

// Lagene: ferdighet (sannsynlighet for riktig / hvor nær) og tempo (1 = normalt)
const PERSONAS = [
  { name: 'Quizkongene', skill: 0.8, pace: 0.8 },
  { name: 'Sofagjengen', skill: 0.55, pace: 1.0 },
  { name: 'Bløffmakerne', skill: 0.5, pace: 1.2 },
  { name: 'Sisteplass FK', skill: 0.3, pace: 1.0 },
  { name: 'Nattugla', skill: 0.6, pace: 1.5 },
  { name: 'Turboteamet', skill: 0.45, pace: 0.6 },
  { name: 'Besteforeldrene', skill: 0.65, pace: 1.8 },
  { name: 'Tilfeldigheten', skill: 0.2, pace: 0.9 },
];
// --even: lag med nesten lik ferdighet
const EVEN = [0.6, 0.55, 0.5, 0.45, 0.58, 0.52, 0.48, 0.42];
// Typisk betenkningstid i ekte sekunder per svartype
const THINK = { choice: 7, text: 12, number: 11, map: 20, order: 18, bluffWrite: 32, bluffVote: 10 };

const freePort = () => new Promise((res) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });
const pause = (ms) => new Promise(r => setTimeout(r, ms));
const call = (s, ev, ...a) => new Promise((res) => { const t = setTimeout(() => res({ error: 'ingen ack' }), 3000); s.emit(ev, ...a, (r) => { clearTimeout(t); res(r); }); });

function startServer(port, data) {
  const args = ['server.js'];
  if (OPT.game === 'auto') args.push('--auto');
  if (OPT.game === 'bloff') args.push('--bloff');
  const child = spawn(process.execPath, args, {
    cwd: ROOT, env: { ...process.env, PORT: String(port), QUIZ_DATA_DIR: data, QUIZ_SPEED: String(OPT.speed), ...(process.argv.includes('--no-finale') ? { QUIZ_FINALE: '0' } : {}), ...(process.argv.includes('--no-hurry') ? { QUIZ_HURRY: '0' } : {}), ...(process.argv.includes('--no-catchup') ? { QUIZ_CATCHUP: '0' } : {}), ...(process.argv.includes('--no-mix') ? { QUIZ_MIX: '0' } : {}), ...(process.argv.includes('--no-dynreveal') ? { QUIZ_DYNREVEAL: '0' } : {}), ...(process.argv.includes('--no-lightning') ? { QUIZ_LIGHTNING: '0' } : {}), ...(process.argv.includes('--no-challenge') ? { QUIZ_CHALLENGE: '0' } : {}), ...(process.argv.includes('--no-wager') ? { QUIZ_WAGER: '0' } : {}), PUBLIC_HOST: '', QUIZ_IP: '' },
  });
  let out = '';
  child.stdout.on('data', d => { out += d; });
  child.stderr.on('data', d => { out += d; });
  child.output = () => out;
  child.ready = new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('serveren startet ikke:\n' + out)), 20000);
    child.stdout.on('data', () => { if (out.includes('Deltakere')) { clearTimeout(t); res(); } });
    child.on('exit', (c) => { clearTimeout(t); rej(new Error(`serveren avsluttet (${c}):\n${out}`)); });
  });
  return child;
}

// Lager et svar fra et lag ut fra fasit (som testbotten ser via quizmaster-tilstanden) og ferdigheten
// Hvert lag er sterkere i noen kategorier enn andre (±0.25), så det ikke bare er botten som avgjør
function skillFor(t, round) {
  t.form = t.form || {};
  if (t.form[round] == null) t.form[round] = (rnd() - 0.5) * 0.5;
  return Math.max(0.05, Math.min(0.95, t.skill + t.form[round]));
}
function makeAnswer(q, team, st) {
  const skill = skillFor(team, q.roundIndex);
  const good = rnd() < skill;
  const miss = 1 - skill;
  switch (q.mode) {
    case 'choice': {
      if (good) return q.correct;
      const wrong = q.choices.map((_, i) => i).filter(i => i !== q.correct);
      return pick(wrong);
    }
    case 'text': return good ? String(q.answer) : pick(['vet ikke', 'Oslo', 'Elvis', 'ingen anelse']);
    case 'number': {
      let a = Number(q.answer);
      if (!Number.isFinite(a)) a = Number(st.current?.display?.match(/\d{4}/)?.[0]) || 2000;
      if (a >= 1000 && a <= 2100 && Number.isInteger(a)) return Math.round(a + gauss() * (2 + 40 * miss));   // årstall
      const v = a * Math.exp(gauss() * (0.05 + 0.9 * miss));
      return Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 10) / 10;
    }
    case 'map': {
      const [lat, lon] = q.location || [60, 10];
      const km = Math.abs(gauss()) * (30 + 2500 * miss), dir = rnd() * 2 * Math.PI;
      const dLat = km * Math.cos(dir) / 111, dLon = km * Math.sin(dir) / (111 * Math.max(0.2, Math.cos(lat * Math.PI / 180)));
      return { lat: Math.max(-85, Math.min(85, lat + dLat)), lon: lon + dLon };
    }
    case 'order': {
      const idx = q.items.map((_, i) => i).sort((a, b) => q.items[a].value - q.items[b].value);
      const swaps = Math.round(miss * idx.length * (0.5 + rnd()));
      for (let k = 0; k < swaps; k++) { const i = Math.floor(rnd() * (idx.length - 1)); [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; }
      return idx;
    }
  }
  return null;
}

async function playOnce(run) {
  const port = OPT.port || await freePort();
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'partyquiz-playtest-'));
  const server = startServer(port, data);
  const url = `http://127.0.0.1:${port}`;
  const sockets = [];
  const t0 = Date.now();
  const realS = (ms) => ms / 1000 / OPT.speed;   // serverens tid omregnet til ekte sekunder
  const log = { errors: [], questions: [], timeline: [], stuck: false };
  try {
    await server.ready;
    const sock = (role) => { const s = io(url, { query: { role }, transports: ['websocket'], forceNew: true, reconnection: false }); sockets.push(s); return s; };

    // TV: melder at klippet spiller (ellers venter autopiloten 6 s på hvert lydspørsmål)
    const tv = sock('tv');
    tv.on('cmd', (c) => { if (c.type === 'step') setTimeout(() => tv.emit('clipStarted'), 800 * OPT.speed); });

    // Quizmaster-visning brukes bare til å se fasit og tilstand – testbotten styrer ingenting herfra
    let lastKey = '', lastChange = Date.now(), cur = null, prevScores = null, teams = [];
    const host = sock('host');
    let H = null;
    const waiters = [];
    host.on('hostState', (s) => { H = s; for (const w of [...waiters]) if (w.pred(s)) { waiters.splice(waiters.indexOf(w), 1); w.res(s); } onState(s); });
    const until = (pred, ms = 60000) => new Promise((res, rej) => {
      if (H && pred(H)) return res(H);
      const w = { pred, res }; waiters.push(w);
      setTimeout(() => { const i = waiters.indexOf(w); if (i >= 0) { waiters.splice(i, 1); rej(new Error('tidsavbrudd')); } }, ms);
    });

    // Lagene
    for (let i = 0; i < OPT.teams; i++) {
      const p = { ...PERSONAS[i % PERSONAS.length] };
      if (OPT.even) p.skill = EVEN[i % EVEN.length];   // jevne lag: spenningen skal komme fra spillet, ikke fra botten
      const s = sock('player');
      await new Promise(r => s.once('connect', r));
      const r = await call(s, 'join', { name: p.name + (i >= PERSONAS.length ? ' ' + (i + 1) : '') });
      teams.push({ ...p, id: r.teamId, s });
    }
    await until(s => s.teams.length === OPT.teams);

    // Spilleder (første lag) velger kategorier og starter
    const cats = H.categories.map(c => c.id);
    let chosen;
    if (/^\d+$/.test(OPT.cats)) { const pool = [...cats]; chosen = []; while (chosen.length < Math.min(Number(OPT.cats), pool.length)) chosen.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]); }
    else chosen = OPT.cats.split(',').filter(c => cats.includes(c));
    if (OPT.watch || OPT.wait) {
      console.log(`
  TV: ${url}/tv   Mobil: ${url}/play   (starter om ${OPT.wait} s)`);
      await pause(OPT.wait * 1000);
    }
    teams[0].s.emit('setup', { cats: chosen, perRound: OPT.per });
    await pause(100);
    teams[0].s.emit('autoStart');

    // Følg spillet: hver gang en ny svarfase åpner, svarer lagene etter sin betenkningstid
    function onState(s) {
      const q = s.current;
      const stage = q?.mode === 'bluff' ? s.bluffHost?.stage : '';
      const key = `${s.qIndex}|${s.phase}|${stage}|${s.deadline}|${s.hurry ? 1 : 0}`;   // ny frist (kortet ned) = planlegg på nytt
      if (key === lastKey || !teams.length) return;
      lastKey = key; lastChange = Date.now();
      log.timeline.push({ t: Date.now() - t0, q: s.qIndex, phase: s.phase, stage, open: !!s.deadline });

      if (s.phase === 'roundIntro' || (s.phase === 'question' && (!cur || cur.i !== s.qIndex))) {
        if (!cur || cur.i !== s.qIndex) {
          cur = { i: s.qIndex, round: q.round, roundIndex: q.roundIndex, mode: q.mode, variant: q.variant, media: q.media.kind, timer: q.timer,
            tLoad: Date.now(), tOpen: null, tVote: null, tReveal: null, tNext: null, answered: {}, done: new Set(), ackErrors: [], intro: s.phase === 'roundIntro' };
          const prev = log.questions[log.questions.length - 1];
          if (prev && !prev.tNext) prev.tNext = Date.now();
          log.questions.push(cur);
        }
      }
      // 🎲 Satsing: lederen satser forsiktig, de bak satser mer jo lenger bak de ligger
      if (s.phase === 'roundIntro' && s.question?.wager?.open) {
        const top = Math.max(...s.teams.map(x => x.score));
        for (const t of teams) {
          const me = s.teams.find(x => x.name === t.name);
          if (!me || s.question.wager.placed[me.id]) continue;
          const gap = top > 0 ? (top - me.score) / top : 0;
          const frac = gap === 0 ? pick([0, 0.25]) : gap > 0.3 ? pick([0.75, 1]) : pick([0.25, 0.5, 0.75]);
          setTimeout(() => t.s.emit('wager', frac), (1 + 4 * rnd()) * 1000 * OPT.speed);
        }
      }
      if (s.phase === 'question' && s.deadline && q) {
        if (!cur.tOpen) cur.tOpen = Date.now();
        const voting = q.mode === 'bluff' && stage === 'vote';
        if (voting && !cur.tVote) cur.tVote = Date.now();
        const kind = q.mode === 'bluff' ? (voting ? 'bluffVote' : 'bluffWrite') : q.mode;
        const deadline = s.deadline - s.serverNow + Date.now();
        const stageKey = voting ? ':stem' : '', stageStart = voting ? cur.tVote : cur.tOpen, c = cur;
        for (const t of teams) {
          const id = t.name + stageKey;
          if (c.done.has(id)) continue;
          // Planlagt svartid. Kortes tiden ned (fristen flyttes), skynder laget seg som et menneske ville gjort.
          const now = Date.now(), plan = s.qIndex + stageKey;
          const at = t.planStage === plan ? Math.min(t.planAt, now + (deadline - now) * (0.3 + 0.6 * rnd()))
            : now + THINK[kind] * t.pace * (0.5 + rnd()) * 1000 * OPT.speed;
          const token = t.token = (t.token || 0) + 1;
          t.planAt = at; t.planStage = plan;
          const think = Math.round(realS(at - stageStart) * 10) / 10;
          if (at > deadline - 50) { c.answered[id] = null; continue; }   // rakk det ikke
          setTimeout(async () => {
            if (t.token !== token) return;   // planen ble endret
            let v;
            if (q.mode === 'bluff' && !voting) v = `${pick(['Faktisk', 'Egentlig', 'Visstnok'])} ${t.name.toLowerCase()} nr. ${s.qIndex}`;
            else if (voting) {
              const opts = H.bluffHost?.options || [];
              const truth = opts.findIndex(o => o.truth);
              const allowed = opts.map((o, i) => i).filter(i => !opts[i].by.includes(t.id));
              v = rnd() < skillFor(t, q.roundIndex) && allowed.includes(truth) ? truth : pick(allowed);
            } else v = makeAnswer(q, t, H);
            c.done.add(id);   // merk som sendt før svaret kommer – ellers kan en ny frist planlegge og sende én gang til
            const r = await call(t.s, 'answer', v);
            if (r?.error) { c.done.delete(id); c.ackErrors.push(`${t.name}: ${r.error}`); }
            else c.answered[id] = think;
          }, at - now);
        }
      }
      if (s.phase === 'reveal' && !cur.tReveal) {
        cur.tReveal = Date.now();
        cur.allAnswered = !!(cur.tOpen && Object.values(cur.answered).every(x => x != null) && Object.keys(cur.answered).length >= teams.length);
        cur.scores = Object.fromEntries(s.teams.map(x => [x.name, x.score]));
        cur.gain = Object.fromEntries(s.teams.map(x => [x.name, x.score - (prevScores?.[x.name] || 0)]));
        prevScores = cur.scores;
      }
      if (s.phase === 'end' && cur && !cur.tNext) cur.tNext = Date.now();
    }

    // Vent på slutten – men meld fra hvis ingenting skjer på lenge (låst spill)
    const stuckMs = 120 * 1000 * OPT.speed + 5000;
    await new Promise((res) => {
      const iv = setInterval(() => {
        if (H?.phase === 'end') { clearInterval(iv); res(); }
        else if (Date.now() - lastChange > stuckMs) { log.stuck = `ingen endring på ${Math.round(realS(Date.now() - lastChange))} s (spm ${H?.qIndex}, fase ${H?.phase})`; clearInterval(iv); res(); }
      }, 200);
    });
    if (OPT.watch && H?.phase === 'end') await pause(10000);   // la sluttskjermen stå litt for den som ser på
    log.final = H.teams.map(t => ({ name: t.name, score: t.score }));
    log.rounds = H.rounds?.map(r => r.name) || [];
    log.chosen = chosen;
  } catch (e) {
    log.errors.push(String(e.message || e));
  } finally {
    for (const s of sockets) s.close();
    server.kill();
    await pause(200);
    log.serverErrors = server.output().split('\n').filter(l => /⚠|Error|TypeError|Unhandled|Kunne ikke/.test(l)).slice(0, 30);
    log.serverNotes = server.output().split('\n').filter(l => /Merknader|Nytt spill/.test(l)).map(l => l.trim());
    fs.rmSync(data, { recursive: true, force: true });
  }
  return analyse(log, realS, run);
}

// ---------- Målinger ----------
function analyse(log, realS, run) {
  const qs = log.questions.filter(q => q.tReveal);
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const avg = (a) => a.length ? sum(a) / a.length : 0;
  const r1 = (x) => Math.round(x * 10) / 10;
  const per = qs.map(q => ({
    nr: q.i + 1, runde: q.round, type: q.mode + (q.variant ? '/' + q.variant : ''), media: q.media, timer: q.timer,
    vent: r1(realS((q.tOpen || q.tLoad) - q.tLoad)),          // intro + lasting før svar åpner
    svartid: r1(realS(q.tReveal - (q.tOpen || q.tLoad))),     // fra åpent til fasit
    fasit: r1(realS((q.tNext || q.tReveal) - q.tReveal)),     // fasitskjerm
    alleSvarte: q.allAnswered, rakkIkke: Object.entries(q.answered).filter(([, v]) => v == null).map(([k]) => k),
    gevinst: q.gain, stilling: q.scores, ackFeil: q.ackErrors,
  }));
  const total = sum(per.map(p => p.vent + p.svartid + p.fasit));
  const answering = sum(per.map(p => p.svartid));
  // Ledelsesbytter og når vinneren var avgjort
  let leader = null, changes = 0, lastChange = 0;
  per.forEach((p, k) => {
    const top = Object.entries(p.stilling || {}).sort((a, b) => b[1] - a[1]);
    if (top.length && top[0][1] > 0 && top[0][0] !== leader && (top.length < 2 || top[0][1] > top[1][1])) { if (leader) changes++; leader = top[0][0]; lastChange = k + 1; }
  });
  const final = [...(log.final || [])].sort((a, b) => b.score - a.score);
  // Før siste runde: hvem ledet, og med hvor mye? Snudde siste runde (finalen) resultatet?
  const lastRound = per.length ? per[per.length - 1].runde : null;
  const before = [...per].reverse().find(p => p.runde !== lastRound);
  const topBefore = Object.entries(before?.stilling || {}).sort((a, b) => b[1] - a[1]);
  const marginBefore = topBefore.length > 1 ? topBefore[0][1] - topBefore[1][1] : 0;
  const flipped = !!(topBefore.length && final.length && topBefore[0][0] !== final[0].name);
  const maxQ = Math.max(1, ...per.map(p => Math.max(0, ...Object.values(p.gevinst || {}))));
  // Venting for de raske: tid fra eget svar til fasit, i snitt (kjedsomhetssignal)
  const idle = [];
  for (const q of qs) for (const [k, v] of Object.entries(q.answered)) {
    if (v == null) continue;
    // Bløff har to steg: venting etter løgnen = til avstemningen starter; etter stemmen = til fasit
    const span = k.endsWith(':stem') ? q.tReveal - q.tVote : (q.tVote || q.tReveal) - q.tOpen;
    idle.push(Math.max(0, realS(span) - v));
  }
  const modes = per.map(p => p.type.split('/')[0]);
  let run_ = 1, longest = 1;
  for (let k = 1; k < modes.length; k++) { run_ = modes[k] === modes[k - 1] ? run_ + 1 : 1; longest = Math.max(longest, run_); }
  return {
    run, seed: OPT.seed, game: OPT.game, teams: OPT.teams, kategorier: log.chosen, runder: log.rounds,
    sporsmal: per.length, minutter: r1(total / 60),
    andelSvartid: Math.round(100 * answering / Math.max(1, total)),
    snittVentEtterSvar: r1(avg(idle)),
    tidsfristUte: per.filter(p => p.rakkIkke.length).length,
    ledelsesbytter: changes, avgjortVedSporsmal: lastChange, marginForSisteRunde: marginBefore, sisteRundeSnudde: flipped,
    vinnerMargin: final.length > 1 ? final[0].score - final[1].score : 0,
    spredning: final.length ? final[0].score - final[final.length - 1].score : 0,
    margInnenEttSporsmal: final.length > 1 && final[0].score - final[1].score <= maxQ,
    lengsteLikeType: longest, typer: Object.fromEntries([...new Set(modes)].map(m => [m, modes.filter(x => x === m).length])),
    slutt: final, laast: log.stuck, feil: [...log.errors, ...log.serverErrors], ackFeil: per.flatMap(p => p.ackFeil), merknader: log.serverNotes,
    perSporsmal: per,
  };
}

function markdown(results) {
  const L = [`# Playtest ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`, '',
    `Spill: **${OPT.game}** · ${OPT.teams} lag${OPT.even ? ' (jevne)' : ''} · kategorier: ${OPT.cats} · ${OPT.per} per runde · fart ${OPT.speed} · seed ${OPT.seed}`, ''];
  // Samlet over alle spillene
  const n = results.length, mean = (f) => Math.round(10 * results.reduce((a, r) => a + f(r), 0) / Math.max(1, n)) / 10;
  const median = (f) => { const v = results.map(f).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : 0; };
  L.push('**Samlet:** ' + [
    `${n} spill`, `ledelsesbytter i snitt ${mean(r => r.ledelsesbytter)}`,
    `avgjort i siste fjerdedel: ${results.filter(r => r.avgjortVedSporsmal > 0.75 * r.sporsmal).length}/${n}`,
    `avgjort i første halvdel: ${results.filter(r => r.avgjortVedSporsmal <= 0.5 * r.sporsmal).length}/${n}`,
    `siste runde snudde resultatet: ${results.filter(r => r.sisteRundeSnudde).length}/${n}`,
    `median margin før siste runde ${median(r => r.marginForSisteRunde)} → til slutt ${median(r => r.vinnerMargin)}`,
    `svartid ${mean(r => r.andelSvartid)} %`, `venting etter svar ${mean(r => r.snittVentEtterSvar)} s`,
    `lengste like type i snitt ${mean(r => r.lengsteLikeType)}`,
    `feil ${results.reduce((a, r) => a + r.feil.length + r.ackFeil.length, 0)}, låst ${results.filter(r => r.laast).length}`,
  ].join(' · '), '');
  L.push('| Spill | Spm | Min | Svartid % | Venting etter svar (s) | Tidsfrist ute | Ledelsesbytter | Avgjort ved | Margin før siste runde | Margin | Spredning | Lengste like type | Låst | Feil |');
  L.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const r of results) L.push(`| ${r.run} | ${r.sporsmal} | ${r.minutter} | ${r.andelSvartid} | ${r.snittVentEtterSvar} | ${r.tidsfristUte} | ${r.ledelsesbytter} | ${r.avgjortVedSporsmal}/${r.sporsmal} | ${r.marginForSisteRunde}${r.sisteRundeSnudde ? ' (snudd)' : ''} | ${r.vinnerMargin} | ${r.spredning} | ${r.lengsteLikeType} | ${r.laast || 'nei'} | ${r.feil.length + r.ackFeil.length} |`);
  for (const r of results) {
    L.push('', `## Spill ${r.run}`, '', `Kategorier: ${(r.kategorier || []).join(', ')}`, `Runder: ${(r.runder || []).join(' → ')}`,
      `Sluttstilling: ${r.slutt.map(t => `${t.name} ${t.score}`).join(' · ')}`, `Typer: ${Object.entries(r.typer).map(([k, v]) => `${k} ${v}`).join(', ')}`);
    if (r.merknader.length) L.push(`Server: ${r.merknader.join(' / ')}`);
    if (r.feil.length) L.push('', '**Feil:**', ...r.feil.map(e => '- ' + e));
    if (r.ackFeil.length) L.push('', '**Avviste svar:**', ...[...new Set(r.ackFeil)].map(e => '- ' + e));
    L.push('', '| # | Runde | Type | Media | Timer | Vent | Svartid | Fasit | Rakk ikke | Mest poeng |', '|---|---|---|---|---|---|---|---|---|---|');
    for (const p of r.perSporsmal) {
      const best = Object.entries(p.gevinst || {}).sort((a, b) => b[1] - a[1])[0];
      L.push(`| ${p.nr} | ${p.runde} | ${p.type} | ${p.media} | ${p.timer} | ${p.vent} | ${p.svartid} | ${p.fasit} | ${p.rakkIkke.join(', ')} | ${best ? `${best[0]} +${best[1]}` : ''} |`);
    }
  }
  L.push('', '_Tider er omregnet til ekte sekunder. «Venting etter svar» = snitt tid et lag sitter og venter fra eget svar til fasit._');
  return L.join('\n');
}

(async () => {
  const results = [];
  // Flere spill samtidig (hver på sin egen server); med --watch/--port alltid ett om gangen
  let next = 1;
  const worker = async () => {
    while (next <= OPT.runs) {
      const k = next++;
      const r = await playOnce(k);
      console.log(`Spill ${k}/${OPT.runs}: ${r.sporsmal} spørsmål, ${r.minutter} min, ${r.ledelsesbytter} ledelsesbytter${r.laast ? ', LÅST: ' + r.laast : ''}${r.feil.length ? `, ${r.feil.length} feil` : ''}`);
      results.push(r);
    }
  };
  await Promise.all(Array.from({ length: OPT.watch || OPT.port ? 1 : Math.max(1, OPT.parallel) }, worker));
  results.sort((a, b) => a.run - b.run);
  const dir = path.join(ROOT, 'tools', 'out', 'playtest');
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const md = markdown(results);
  fs.writeFileSync(path.join(dir, stamp + '.md'), md);
  fs.writeFileSync(path.join(dir, stamp + '.json'), JSON.stringify({ opt: OPT, results }, null, 1));
  console.log('\n' + md.split('\n').slice(0, 8 + results.length).join('\n'));
  console.log(`\nRapport: tools/out/playtest/${stamp}.md`);
  process.exit(results.some(r => r.laast || r.feil.length) ? 1 : 0);
})();
