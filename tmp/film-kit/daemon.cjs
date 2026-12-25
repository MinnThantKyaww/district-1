// node daemon.cjs <light>: keeps one page open, renders the jobs in jobs/<light>/*.json one by one into out/<name>/0000.jpg
const L = require('./lib.cjs'), fs = require('fs'); const light = process.argv[2], dir = `jobs/${process.argv[3] || light}`; fs.mkdirSync(dir, { recursive: true });
const cr = (a, b, c, d, t) => a.map((_, i) => 0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t * t * t));
// keys: [[pos, target, fov], ...] evenly spaced; ease: how much of the ends is softened (0 straight .. 1 full smoothstep)
const at = (keys, u, ease) => { const e = u * u * (3 - 2 * u); u = u + (e - u) * ease; const n = keys.length - 1, x = Math.min(u * n, n - 1e-6), i = Math.floor(x), t = x - i, K = (j) => keys[Math.max(0, Math.min(n, j))].flat(), first = K(i), v = cr(i ? K(i - 1) : first.map((q, k) => 2 * q - K(1)[k]), first, K(i + 1), i + 2 > n ? K(n).map((q, k) => 2 * q - K(n - 1)[k]) : K(i + 2), t); return [v.slice(0, 3), v.slice(3, 6), v[6]]; };
// ramp: [start, end] how much faster the camera runs at the ends (a speed ramp into and out of a whip)
const ramp = (J, u) => { if (!J.ramp) return u; const [a, b] = J.ramp, w = 0.09, F = (x) => x + a * w * (1 - Math.exp(-x / w)) + b * w * (Math.exp(-(1 - x) / w) - Math.exp(-1 / w)); return F(u) / F(1); };
// up: [frames, frames] the camera comes down out of the sky at the start / looks up into it at the end
const tilt = (J, i, c) => { if (!J.up) return c; const [a, b] = J.up, N = J.frames, S = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }; let k = 0; if (a && i < a) k = 1 - S(i / a); if (b && i > N - 1 - b) k = Math.max(k, S((i - (N - 1 - b)) / b)); if (!k) return c;
  const [p, t, f] = c, d = [t[0] - p[0], t[1] - p[1], t[2] - p[2]], h = Math.hypot(d[0], d[2]), L = Math.hypot(h, d[1]), g = Math.atan2(d[1], h), g2 = g + (1.02 - g) * k; return [p, [p[0] + d[0] / h * Math.cos(g2) * L, p[1] + Math.sin(g2) * L, p[2] + d[2] / h * Math.cos(g2) * L], f]; };
// follow: the job's eval sets window.__follow(u) -> [pos, target, fov], for a camera that goes along with something that moves
// melts: [[frame, light], ...] more than one light change; quick: [from, to, times] the clock runs faster there (a time-lapse), with soft ends
const pace = (J, i) => { if (!J.quick) return 1; const [a, b, k] = J.quick, S = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }; return 1 + (k - 1) * S((i - a) / 12) * S((b - i) / 12); };
(async () => { const { p } = await L.open(640, 360, light); await L.setLight(p, light);
for (let i = 0; i < 40; i++) { const s = await p.evaluate(() => [...document.querySelectorAll('body *')].filter(e => !e.children.length && /Loading people/.test(e.textContent)).map(e => e.textContent + '|' + getComputedStyle(e).opacity).join()); if (!s || /\|0$/.test(s)) break; await p.waitForTimeout(3000); }
await p.evaluate(() => Object.defineProperty(__quality, 'smallLimit', { get: () => 0.0012 }));
console.log('freed MB', await L.free(p));
console.log('READY'); let size = '', fresh = true, cur = light;
for (;;) { const j = fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()[0]; if (!j && process.env.ONCE) { console.log('ALL DONE'); process.exit(0); } if (!j) { await new Promise(r => setTimeout(r, 1000)); continue; }
  try { const J = JSON.parse(fs.readFileSync(`${dir}/${j}`)), out = `out/${J.name}`; fs.mkdirSync(out, { recursive: true }); const W = J.w || 640, H = J.h || 360, N = J.frames, dt = 1000 / (J.fps || 24), t0 = Date.now();
    if (size !== W + 'x' + H) { await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(300); size = W + 'x' + H; }
    await p.evaluate(() => __w.scene.traverse(m => m.isMesh && m.layers.enable(0)));
    if (J.light && J.light !== cur) { await L.setLight(p, J.light); cur = J.light; }
    if (J.pointer) await p.evaluate(`(() => { const c = __w.renderer.domElement, W = innerWidth, H = innerHeight; __v._s ??= __v.step; let n = -${J.warm ?? 3}; const f = ${J.pointer}; __v.step = function (ms) { const [x, y] = f(n++ / 24); c.dispatchEvent(new PointerEvent('pointermove', { clientX: x * W, clientY: y * H, bubbles: true })); return __v._s.call(this, ms); }; })()`);
    if (J.eval) console.log(J.name, JSON.stringify(await p.evaluate(J.eval)));
    const all = J.only || [...Array(N).keys()], cam = (i) => J.follow ? p.evaluate((u) => __follow(u), i / (N - 1)) : J.keys ? tilt(J, i, at(J.keys, ramp(J, N > 1 ? i / (N - 1) : 0), J.ease ?? 0.35)) : null;
    let from = 0; while (!J.only && from < N && fs.existsSync(`${out}/${String(from).padStart(4, '0')}.jpg`)) from++; if (from < N) from = 0; /* a half-made shot starts again: people and cars would jump */ const list = all.slice(from); if (!list.length) { if (p.isClosed()) { console.log('PAGE CLOSED'); process.exit(1); } fs.renameSync(`${dir}/${j}`, `${dir}/${j}.done`); continue; }
    if (J.T) console.log('clock', JSON.stringify(await L.jump(p, J.T + (list[0] - (J.warm ?? 3)) * dt / 1000)));
    for (let k = 0; k < (J.warm ?? 3); k++) await L.grab(p, null, dt, await cam(list[0]));
    for (const i of list) { for (const [f, l] of J.melts || []) if (f === i) await p.evaluate((l) => document.querySelector(`[data-light="${l}"]`).click(), cur = l); if (J.melt && i === J.melt[0]) await p.evaluate((l) => document.querySelector(`[data-light="${l}"]`).click(), cur = J.melt[1]); await L.grab(p, `${out}/${String(i).padStart(4, '0')}.jpg`, J.only ? (J.gap ?? dt) : dt * pace(J, i), await cam(i)); if (W > 1000 && fs.statSync(`${out}/${String(i).padStart(4, '0')}.jpg`).size < 60000) { fs.renameSync(`${out}/${String(i).padStart(4, '0')}.jpg`, `black-${i}.jpg`); console.log('BLACK', J.name, i); process.exit(1); } if (i % 20 === 0) console.log(J.name, i, ((Date.now() - t0) / 1000).toFixed(0)); }
    if (J.pointer) await p.evaluate(() => { __v.step = __v._s; });
    if (J.after) console.log(JSON.stringify(await p.evaluate(J.after)));
    console.log('JOB', J.name, list.length, ((Date.now() - t0) / 1000).toFixed(0)); } catch (e) { console.log('ERR', j, e.message.slice(0, 200)); }
  if (p.isClosed()) { console.log('PAGE CLOSED'); process.exit(1); } fs.renameSync(`${dir}/${j}`, `${dir}/${j}.done`); }
})().catch(e => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
