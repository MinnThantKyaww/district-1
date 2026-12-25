// npm run check: build the app, open it in headless Chrome, visit views in
// each light, save screenshots and fail on console errors.
// Uses the Chrome already installed on the Mac (no extra packages).
//   npm run check
//   npm run check -- --views=opera,drone --lights=day --wait=6
// Output: tmp/check/<view>-<light>.png and tmp/check/report.json
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback;
const VIEWS = arg('views', 'drone,postcard,street,river,bridge,opera,stage,park,temple,expo,meadow').split(',');
const LIGHTS = arg('lights', 'day,sunset,night').split(',');
const PORT = Number(arg('port', 5175));
const SETTLE = Number(arg('wait', 4)) * 1000; // after each change of view or light
const MIN_FPS = Number(arg('minfps', 0)); // headless Chrome is slower than a real window: off by default
const OUT = 'tmp/check';
const WIN = process.platform === 'win32', LINUX = process.platform === 'linux';
// Linux is the cloud container: Playwright's Chromium, no GPU (software WebGL), running as root (no sandbox)
const CHROME_DEFAULT = WIN
  ? ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync)
  : LINUX ? '/opt/pw-browsers/chromium' : '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const CHROME = arg('chrome', CHROME_DEFAULT);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const problems = [];

// ---- 1. build ----
console.log('build…');
const build = spawnSync('npx', ['vite', 'build', '--outDir', join(OUT, 'build'), '--emptyOutDir'], { encoding: 'utf8', shell: WIN });
if (build.status !== 0) {
  console.error(build.stdout + build.stderr);
  console.error('✗ build failed');
  process.exit(1);
}
rmSync(join(OUT, 'build'), { recursive: true, force: true });
console.log('✓ build');

// ---- 2. dev server: use the running one, or start one ----
const base = `http://localhost:${PORT}`;
const up = () => fetch(base).then((r) => r.ok, () => false);
let server = null;
if (!(await up())) {
  server = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', shell: WIN });
  for (let i = 0; i < 60 && !(await up()); i++) await sleep(500);
  if (!(await up())) throw new Error(`dev server did not start on ${base}`);
}

// ---- 3. headless Chrome over the DevTools protocol ----
if (!existsSync(CHROME)) throw new Error(`Chrome not found at ${CHROME} (pass --chrome=path)`);
mkdirSync(OUT, { recursive: true });
const profile = join(OUT, 'chrome-profile');
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9339', `--user-data-dir=${profile}`, '--window-size=1280,800',
  '--ignore-gpu-blocklist', '--enable-gpu', ...(WIN ? [] : LINUX ? ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=metal']), '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
let pageWs;
for (let i = 0; i < 40 && !pageWs; i++) {
  await sleep(250);
  const list = await fetch('http://127.0.0.1:9339/json/list').then((r) => r.json(), () => []);
  pageWs = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl;
}
if (!pageWs) throw new Error('could not connect to headless Chrome');

const ws = new WebSocket(pageWs);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
const waiting = new Map();
let current = 'load';
ws.addEventListener('message', ({ data }) => {
  const m = JSON.parse(data);
  if (m.id && waiting.has(m.id)) {
    waiting.get(m.id)(m);
    waiting.delete(m.id);
  } else if (m.method === 'Runtime.exceptionThrown') {
    problems.push({ where: current, kind: 'exception', text: m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text });
  } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    problems.push({ where: current, kind: 'console', text: m.params.args.map((a) => a.value ?? a.description).join(' ') });
  } else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon\.ico/.test(m.params.entry.url ?? '')) {
    problems.push({ where: current, kind: 'log', text: `${m.params.entry.text} ${m.params.entry.url ?? ''}`.trim() });
  }
});
const send = (method, params = {}) => new Promise((resolve) => {
  waiting.set(++id, resolve);
  ws.send(JSON.stringify({ id, method, params }));
});
const run = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? 'evaluate failed');
  return r.result?.result?.value;
};

await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `${base}/?view=${VIEWS[0]}&light=${LIGHTS[0]}` });
const started = Date.now();
while (!(await run('!!(window.__w && window.__w.view)').catch(() => false))) {
  if (Date.now() - started > 90000) { for (const q of problems) console.error(`  ${q.kind}: ${q.text}`); chrome.kill(); server?.kill(); throw new Error('scene did not load in 90 s (window.__w missing)'); }
  await sleep(500);
}
await sleep(10000); // models, textures and plants arrive after the scene object
// the first view used to be measured while the city was still being put together (0-1 fps for a sound view): wait until 3 s pass with no stall over 1 s
for (let i = 0, calm = 0; i < 25 && calm < 3; i++) {
  const stall = await run(`new Promise((done) => { let last = performance.now(), worst = 0; const t0 = last; const tick = () => { const t = performance.now(); worst = Math.max(worst, t - last); last = t; t - t0 < 1000 ? requestAnimationFrame(tick) : done(worst); }; requestAnimationFrame(tick); })`);
  calm = stall < 1000 ? calm + 1 : 0;
}
await run(`document.head.insertAdjacentHTML('beforeend', '<style>body>*:not(canvas){display:none!important}</style>')`);
const known = await run('window.__w.views');
const report = { date: new Date().toISOString(), shots: [], problems };

// ---- 4. every view in every light ----
for (const light of LIGHTS) {
  await run(`window.__w.light(${JSON.stringify(light)})`);
  for (const view of VIEWS) {
    current = `${view}/${light}`;
    if (!known.includes(view)) {
      problems.push({ where: current, kind: 'setup', text: `no view called "${view}" (known: ${known.join(', ')})` });
      continue;
    }
    await run(`window.__w.view(${JSON.stringify(view)})`);
    await sleep(SETTLE);
    const stats = await run(`new Promise((done) => {
      // count over every pass of every frame, then share it out per frame
      const info = window.__w.renderer.info;
      info.autoReset = false;
      info.reset();
      let n = 0; const t0 = performance.now();
      const tick = () => {
        if (++n, performance.now() - t0 < 2000) return requestAnimationFrame(tick);
        const r = { fps: Math.round(n / ((performance.now() - t0) / 1000)), calls: Math.round(info.render.calls / n), triangles: Math.round(info.render.triangles / n) };
        info.autoReset = true;
        done(r);
      };
      requestAnimationFrame(tick);
    })`);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const file = join(OUT, `${view}-${light}.png`);
    writeFileSync(file, Buffer.from(shot.result.data, 'base64'));
    if (MIN_FPS && stats.fps < MIN_FPS) problems.push({ where: current, kind: 'fps', text: `${stats.fps} fps, below ${MIN_FPS}` });
    report.shots.push({ view, light, file, ...stats });
    console.log(`  ${current.padEnd(18)} ${String(stats.fps).padStart(3)} fps  ${String(stats.calls).padStart(5)} draws  ${(stats.triangles / 1e6).toFixed(2)}M tris`);
  }
}

// ---- 5. report ----
writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 2));
ws.close();
chrome.kill();
server?.kill();
await new Promise((r) => (chrome.exitCode !== null ? r() : chrome.once('exit', r)));
await sleep(300);
rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
if (problems.length) {
  console.error(`\n✗ ${problems.length} problem(s):`);
  for (const p of problems.slice(0, 30)) console.error(`  [${p.where}] ${p.kind}: ${String(p.text).slice(0, 300)}`);
  process.exit(1);
}
console.log(`\n✓ no console errors · ${report.shots.length} screenshots in ${OUT}/ · report in ${OUT}/report.json`);
console.log('  (fps here is headless Chrome, slower than a real window)');
