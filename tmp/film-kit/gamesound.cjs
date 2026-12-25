// gamesound.cjs <track.json> <out.f32>: the game's own sound code, played along the recorded ride (offline, sample exact)
let pw; for (const n of ['playwright-core', 'playwright']) { try { pw = require(n); break; } catch {} }
const { chromium } = pw, fs = require('fs'), http = require('http');
const [,, tr, out] = process.argv, track = JSON.parse(fs.readFileSync(tr)), src = fs.readFileSync('../../src/city/sound.js', 'utf8');
(async () => {
  const srv = http.createServer((q, r) => { if (q.url === '/sound.js') { r.setHeader('content-type', 'text/javascript'); r.end(src.replace(/(function hiss\([^)]*\) \{)/, '$1 if (sweep) return; /* the film has no wind or whoosh: every sliding noise is left out */') + '\nexport const __ctx = () => ctx; export const __wake = wake;'); } else { r.setHeader('content-type', 'text/html'); r.end('<p>x'); } }).listen(5192);
  const b = await chromium.launch(process.platform === 'linux' ? {} : { channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' && !fs.existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe') ? 'msedge' : 'chrome') }), p = await b.newPage(); p.on('pageerror', e => console.log('PE', e.message)); p.on('console', m => console.log(m.text())); await p.goto('http://localhost:5192/');
  const b64 = await p.evaluate(async (track) => {
    const FPS = 24, D = track.length / FPS + 2, O = OfflineAudioContext;
    window.AudioContext = class { constructor() { const c = new O(2, Math.ceil(D * 48000), 48000); Object.defineProperty(c, 'state', { get: () => 'running' }); c.resume0 = c.resume.bind(c); c.resume = () => Promise.resolve(); return window.__c = c; } };
    const S = await import('/sound.js'); S.__wake(); const c = window.__c; if (!c) return 'no ctx';
    const ev = []; let prev = {}, air = false;
    track.forEach((r, i) => { const t = i / FPS, cut = r.z !== prev.z; const E = (n, ...a) => ev.push([t, n, ...a]);
      if (r.note === 'cards') E('sfx', 'cards'); if (r.note === 'shut') E('sfx', 'cardsaway');
      if (r.note === 'c4' || r.note === 'card' ) { const n = ev.filter(e => e[2] === 'santa' || e[2] === 'cyborg' || e[2] === 'avatar').length; E('sfx', ['santa', 'cyborg', 'avatar'][n]); }
      if (r.note === 'online') E('sfx', 'online'); if (r.phase === 'offer' && prev.phase === 'wait') { E('sfx', 'ring'); E('sfx', 'swoosh'); }
      if (r.phase === 'pickup' && prev.phase === 'offer') E('sfx', 'accept');
      if (r.phase === 'drop' && prev.phase === 'pickup') E('sfx', 'pickup');
      if (r.phase === 'rated' && prev.phase === 'drop') { E('sfx', 'cash'); for (let k = 0; k < 3; k++) ev.push([t + .38 + k * .17, 'sfx', 'star', k]); }
      if (!cut && r.lift > 0.05 && !(prev.lift > 0.05)) E('jumpSound', 0.75, r.kmh / 3.6); if (!cut && r.lift <= 0.05 && prev.lift > 0.05) E('landSound', 0.5);
      E('engineSound', true, r.w, r.kmh / 3.6, r.lift > 0.2); prev = r; });
    ev.sort((a, b) => a[0] - b[0]); const at = new Map(); for (const e of ev) { const k = Math.round(e[0] * 48000 / 128) * 128 / 48000; (at.get(k) ?? at.set(k, []).get(k)).push(e); }
    for (const [k, l] of at) { const run = () => l.forEach(([, f, ...a]) => S[f](...a)); if (k <= 0) run(); else c.suspend(k).then(() => { run(); c.resume0(); }); }
    const buf = await c.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1), o = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { o[2 * i] = L[i]; o[2 * i + 1] = R[i]; }
    console.log('events', ev.filter(e => e[1] !== 'engineSound').map(e => e[0].toFixed(1) + ':' + e.slice(1, 3)).join(' ')); const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s);
  }, track);
  if (b64.length < 100) throw new Error(b64); fs.writeFileSync(out, Buffer.from(b64, 'base64')); console.log('ok', fs.statSync(out).size); await b.close(); srv.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 500)); process.exit(1); });
