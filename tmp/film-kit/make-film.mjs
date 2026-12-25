// node make-film.mjs [check | test | places | game | cut | all]   run it inside <project>/tmp/film-kit
import { spawn, spawnSync } from 'node:child_process'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
const KIT = import.meta.dirname, ROOT = path.resolve(KIT, '../..'), what = process.argv[2] || 'all', PORT = +(process.env.PORT || 5190); process.chdir(KIT);
const say = (...a) => console.log('»', ...a), stop = (m) => { console.error('\n✗ ' + m); process.exit(1); };
const K4 = process.env.K4 === '1';   // K4=1: film and join in 4K (3840 x 2160)
const PY = ['python3', 'python'].find(p => spawnSync(p, ['-c', 'import numpy, PIL']).status === 0);
function check() {
  const bad = [];
  if (!fs.existsSync(ROOT + '/src/city/main.js')) stop('Put this folder at <project>/tmp/film-kit (the project is not two folders up).');
  if (!fs.existsSync(ROOT + '/node_modules/vite')) bad.push('project packages:  (in the project folder)  npm install');
  if (!fs.existsSync('node_modules/playwright-core') && spawnSync('node', ['-e', "require('playwright')"]).status) bad.push('the recorder:  (in this folder)  npm install');
  if (spawnSync('ffmpeg', ['-version']).status !== 0) bad.push('ffmpeg:  ' + (process.platform === 'win32' ? 'winget install Gyan.FFmpeg   (then open a new terminal)' : 'brew install ffmpeg'));
  if (!PY) bad.push('Python with two packages:  ' + (process.platform === 'win32' ? 'winget install Python.Python.3.13, then  python' : 'python3') + ' -m pip install numpy pillow');
  if (process.platform === 'darwin' && !fs.existsSync('/Applications/Google Chrome.app')) bad.push('Google Chrome');
  if (bad.length) stop('Still needed:\n  - ' + bad.join('\n  - '));
  say('everything needed is here');
}
function build() { say('building the game'); const r = spawnSync('node', [ROOT + '/node_modules/vite/bin/vite.js', 'build', '--outDir', KIT + '/site', '--emptyOutDir'], { cwd: ROOT, encoding: 'utf8' }); if (r.status !== 0) stop('the game does not build:\n' + r.stdout + r.stderr); }
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', wasm: 'application/wasm', m4a: 'audio/mp4', glb: 'model/gltf-binary' };
const serve = () => new Promise((ok) => { const s = http.createServer((q, r) => { const f = path.join(KIT, 'site', path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/[\\/]$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f).slice(1)] || 'application/octet-stream', 'content-length': d.length }); r.end(d); }); }); s.on('error', () => stop(`port ${PORT} is busy: run with PORT=5199`)); s.listen(PORT, '127.0.0.1', () => ok(s)); });
const run = (cmd, args, env = {}, log) => new Promise((ok) => { const c = spawn(cmd, args, { env: { ...process.env, PORT, PYTHONUTF8: '1', ...(process.platform === 'linux' ? { SWIFTSHADER_THREADS: '4', SWIFTSHADER_SUSTAINED_THREADS: '4' } : {}), ...env } }); let out = ''; const f = log && fs.createWriteStream(log, { flags: 'a' }); for (const s of [c.stdout, c.stderr]) s.on('data', d => { out += d; process.stdout.write(d); f?.write(d); }); c.on('close', code => ok({ code, out })); });
const waiting = (d) => fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith('.json')) : [];
// one page works through a queue; if it dies it starts again and goes on with what is left
async function queue(dir, args, env, log) { for (let i = 0; waiting(dir).length; i++) { if (i > 5) stop(`the recorder stopped 6 times; look at ${log}`); const r = await run('node', args, { ONCE: '1', ...env }, log); if (r.code === 3) process.exit(1); if (/SwiftShader|llvmpipe/i.test(r.out) && process.platform !== 'linux') stop('Chrome is not using the graphics card, so this would take many hours. Turn on "Use graphics acceleration when available" in Chrome.'); } }
const py = async (...a) => { const r = await run(PY, a); if (r.code) stop(a.join(' ') + ' failed'); };
const count = (s) => fs.existsSync('out/final/' + s) ? fs.readdirSync('out/final/' + s).length : 0;
const need = () => Object.entries(JSON.parse(spawnSync(PY, ['-c', "import json; exec(open('shots3.py').read()); d={k:v[1] for k,v in S3.items()}; d['10bike']=112; print(json.dumps(d))"], { encoding: 'utf8', env: { ...process.env, PYTHONUTF8: '1' } }).stdout));
async function test() { fs.mkdirSync('jobs/cine', { recursive: true }); for (const f of waiting('jobs/cine')) fs.renameSync('jobs/cine/' + f, 'jobs/cine/' + f + '.later'); await py('sub3.py', 'preview', '08statue', '24marina'); await queue('jobs/cine', ['daemon.cjs', 'day', 'cine'], {}, 'places.log'); await py('sh.py', 'test-pictures.png', '08statue', '24marina'); for (const f of fs.readdirSync('jobs/cine')) if (f.endsWith('.later')) fs.renameSync('jobs/cine/' + f, 'jobs/cine/' + f.slice(0, -6)); say('look at test-pictures.png: sharp, no black buildings?'); }
async function places() {
  fs.mkdirSync('jobs/cine', { recursive: true }); const N = need(), left = N.filter(([s, n]) => count(s) < n && !(process.env.SKIP || '').split(',').includes(s)).map(([s]) => s); fs.writeFileSync('need.json', JSON.stringify(Object.fromEntries(N))); say(`${N.length - left.length} of ${N.length} places are recorded`);
  const shots = left.filter(s => s !== '10bike'); if (shots.length) await py('sub3.py', 'final', ...shots); if (left.includes('10bike')) { const j = JSON.parse(fs.readFileSync('extra/10bike.json')); j.name = 'final/10bike'; j.light = 'sunset'; fs.writeFileSync('jobs/cine/b14x10bike.json', JSON.stringify(j)); }
  await queue('jobs/cine', ['daemon.cjs', 'day', 'cine'], {}, 'places.log'); await py('scan3.py'); }
async function game() { if (['51pick', '52ride', '53leap', '54give'].every(count)) return say('the gameplay is recorded'); fs.mkdirSync('playjobs', { recursive: true }); if (!waiting('playjobs').length) for (const f of fs.readdirSync('extra/play')) fs.copyFileSync('extra/play/' + f, 'playjobs/' + f); else for (const f of ['01warm.json', '02a.json']) fs.copyFileSync('extra/play/' + f, 'playjobs/' + f);
  await queue('playjobs', ['play.cjs', process.env.GAME_LIGHT || 'day', 'x', '0'], { DPR: K4 ? '3' : '1.5' }, 'play.log'); await py('finishgame.py'); }
async function cut() { if (/\('(05leap|14ride)',\d/.test(fs.readFileSync('cut.py', 'utf8'))) await py('teasers.py'); await py('cut.py', K4 ? 'saigon-film-4k.mp4' : 'saigon-film.mp4'); if (K4 && (await run('ffmpeg', ['-v', 'error', '-y', '-i', 'saigon-film-4k.mp4', '-vf', 'scale=1920:1080:flags=lanczos', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-maxrate', '16M', '-bufsize', '32M', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', 'saigon-film.mp4'])).code) stop('the Full HD copy failed'); const r = await run('ffmpeg', ['-v', 'error', '-y', '-i', 'saigon-film.mp4', '-vf', 'scale=1280:-2', '-c:v', 'libx264', '-crf', '24', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', 'saigon-film-small.mp4']); if (r.code) stop('the small copy failed'); say(`finished: ${KIT}/saigon-film.mp4 and saigon-film-small.mp4`); }
if (!['check', 'test', 'places', 'game', 'cut', 'all'].includes(what)) stop('use: node make-film.mjs check | test | places | game | cut | all');
check(); if (what === 'check') process.exit(0);
let s; if (what !== 'cut') { build(); s = await serve(); }
if (what === 'test') await test(); if (what === 'places' || what === 'all') await places(); if (what === 'game' || what === 'all') await game(); if (what === 'cut' || what === 'all') await cut(); s?.closeAllConnections?.(); s?.close();
