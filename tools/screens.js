// Automatiske skjermbilder: spiller et kort autopilot-spill med testboter og tar bilder av TV-en (1920×1080)
// og en mobil (375×812) første gang hver fase/svartype dukker opp. Bruker Edge i bakgrunnen (headless) via
// DevTools-protokollen – ingen ekstra pakker. played.json røres ikke (playtest bruker egen datamappe).
//
//   node tools/screens.js                         – 3 lag + mobilen, 3 kategorier à 2 spørsmål
//   node tools/screens.js --game bloff --per 2
//   node tools/screens.js --cats geografi,film --speed 0.5
//
// Bilder: tools/out/screens/<tid>/NN-fase-tv.png og NN-fase-mobil.png (mappa er i .gitignore)
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const PORT = Number(arg('port', 8091)), CDP = Number(arg('cdp', 9339));
const EDGE = [process.env.EDGE_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/microsoft-edge', '/usr/bin/google-chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'].find(p => p && fs.existsSync(p));
const pause = (ms) => new Promise(r => setTimeout(r, ms));
const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
const OUT = path.join(__dirname, 'out', 'screens', stamp);

// Liten DevTools-klient for én fane
async function page(url, metrics) {
  const t = await fetch(`http://127.0.0.1:${CDP}/json/new?${encodeURI(url)}`, { method: 'PUT' }).then(r => r.json());
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const wait = {};
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && wait[m.id]) { wait[m.id](m); delete wait[m.id]; } };
  const send = (method, params = {}) => new Promise(res => { const i = ++id; wait[i] = res; ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Emulation.setDeviceMetricsOverride', metrics);
  await send('Page.enable');
  return {
    eval: async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true })).result?.result?.value,
    shot: async (file) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(file, Buffer.from(r.result.data, 'base64')); },
    reload: () => send('Page.reload'),
    close: () => ws.close(),
  };
}

(async () => {
  if (!EDGE) { console.error('Fant ikke Edge/Chrome. Sett EDGE_PATH.'); process.exit(1); }
  fs.mkdirSync(OUT, { recursive: true });
  const game = arg('game', 'auto');
  const pt = spawn(process.execPath, [path.join(__dirname, 'playtest.js'), '--watch', '--port', String(PORT), '--wait', '10', '--teams', arg('teams', '3'),
    '--speed', arg('speed', '0.6'), '--cats', arg('cats', '3'), '--per', arg('per', '2'), '--seed', arg('seed', '3'), '--game', game], { stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((res, rej) => {
    pt.stdout.on('data', d => { if (/TV:/.test(String(d))) res(); });
    pt.on('exit', () => rej(new Error('playtest stoppet før spillet startet')));
  });
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'partyquiz-edge-'));
  const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--mute-audio', '--autoplay-policy=no-user-gesture-required', `--remote-debugging-port=${CDP}`,
    `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  // Stopp hele prosesstreet (Edge og playtest starter egne underprosesser)
  const killTree = (p) => { try { process.platform === 'win32' ? require('child_process').execSync(`taskkill /pid ${p.pid} /T /F`, { stdio: 'ignore' }) : p.kill(); } catch {} };
  // Edge starter sine egne prosesser løsrevet fra oss: stopp alt som bruker den midlertidige profilen
  const killProfile = () => {
    if (process.platform !== 'win32') return;
    const ps = "Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'msedge.exe' -and $_.CommandLine -like '*" + path.basename(profile) + "*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }";
    try { require('child_process').execFileSync('powershell', ['-NoProfile', '-Command', ps], { stdio: 'ignore' }); } catch {}
  };
  const stop = () => { killTree(pt); killTree(edge); killProfile(); };
  process.on('exit', stop);
  try {
    for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${CDP}/json/version`); break; } catch { await pause(200); } }
    const base = `http://127.0.0.1:${PORT}`;
    const tv = await page(`${base}/tv`, { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    const mob = await page(`${base}/play`, { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
    await pause(1500);
    await tv.eval(`document.getElementById('noSpotify')?.click()`);   // testoppsettet har ikke Spotify
    await pause(500);
    await tv.eval(`document.getElementById('startBtn')?.click()`);
    await mob.reload(); await pause(1200);   // last på nytt med mobilmål
    await mob.eval(`document.getElementById('name').value = 'Kritikerne'; document.getElementById('joinBtn').click()`);
    let ptDone = false; pt.on('exit', () => { ptDone = true; });
    const seen = new Set();
    let n = 0;
    const deadline = Date.now() + 20 * 60 * 1000;
    while (Date.now() < deadline && !ptDone) {
      const s = await tv.eval(`JSON.stringify(typeof S === 'undefined' || !S ? null : { p: S.phase, m: S.question?.mode, st: S.question?.bluff?.stage, r: S.question?.round, ch: !!S.challenge, w: !!S.question?.wager })`);
      const st = s ? JSON.parse(s) : null;
      if (st) {
        const key = [st.p, ['question', 'reveal'].includes(st.p) ? st.m : '', st.st || '', st.r === 'Lynrunde' ? 'lyn' : '', st.ch ? 'utfordring' : '', st.w ? 'satsing' : ''].filter(Boolean).join('-');
        if (!seen.has(key)) {
          seen.add(key);
          if (st.p === 'roundIntro' && st.w) { await pause(400); await mob.eval(`document.querySelector('[data-wager="0.5"]')?.click()`); await pause(300); }
          await pause(st.p === 'end' ? 2500 : st.p === 'roundIntro' ? 2000 : st.p === 'reveal' && st.m === 'bluff' ? 1000 : 700);   // rundeintroen har innglidende rader   // la animasjonene bli ferdige
          const name = `${String(++n).padStart(2, '0')}-${key}`;
          await tv.shot(path.join(OUT, `${name}-tv.png`));
          await mob.shot(path.join(OUT, `${name}-mobil.png`));
          console.log('  📸 ' + name);
          // Bløff-fasiten avsløres én løgn om gangen: ett bilde midt i, ett når sannheten er kommet
          if (st.p === 'reveal' && st.m === 'bluff') { await pause(4000); await tv.shot(path.join(OUT, `${name}-ferdig-tv.png`)); await mob.shot(path.join(OUT, `${name}-ferdig-mobil.png`)); }
        }
        if (st.p === 'end') break;
        // Mobilen svarer på flervalg, så den får poeng og egne fasitskjermer
        if (st.p === 'question') await mob.eval(`(() => { const b = [...document.querySelectorAll('button.pchoice:not([disabled])')]; if (b.length && !window.__answered) { window.__answered = 1; b[Math.floor(Math.random() * b.length)].click(); } })()`);
        else await mob.eval(`window.__answered = 0`);
      }
      await pause(300);
    }
    console.log(`${n} faser → ${path.relative(process.cwd(), OUT)}`);
    tv.close(); mob.close();
  } finally { stop(); }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
