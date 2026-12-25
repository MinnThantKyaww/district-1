let pw; for (const n of ['playwright-core', 'playwright']) { try { pw = require(n); break; } catch {} } if (!pw) { console.log('FAIL playwright-core is missing: run  npm install  in this folder'); process.exit(3); }
const { chromium } = pw, fs = require('fs'), PORT = process.env.PORT || 5190;
// CARD: a real graphics card (Mac, Windows). Without one (cloud) the pictures are drawn by the processor and the glass takes the soft sky picture
const CARD = process.env.CARD ? process.env.CARD === '1' : process.platform !== 'linux';
// K4: 3840 x 2160. Lights drawn as points, and the glow, keep the size they have in Full HD; the river's mirror gets twice the detail
const K4 = process.env.K4 === '1';
exports.open = async (W, H, light, dpr = 1) => {
  const b = await chromium.launch(CARD ? { channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' && !fs.existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe') ? 'msedge' : 'chrome'), args: ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--js-flags=--max-old-space-size=6000'] } : { args: ['--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--max-old-space-size=6000'] });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dpr }); p.setDefaultTimeout(900000);
  p.on('pageerror', e => console.log('PE', e.message)); p.on('crash', () => { console.log('CRASH'); process.exit(4); });
  await p.addInitScript(() => {
    localStorage.setItem('district1-graphics', 'full'); localStorage.setItem('saigon-light-cycle', 'off');
    const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return g.call(this, t, /webgl/.test(t) ? { ...o, preserveDrawingBuffer: true } : o); };
    const up = window.__up = new WeakSet(), bd = WebGL2RenderingContext.prototype.bufferData; WebGL2RenderingContext.prototype.bufferData = function (a, d, ...r) { if (d && d.buffer) up.add(d); return bd.call(this, a, d, ...r); };
    // a clock of our own: after __v.start() the page's time moves only when a frame is asked for
    const pn = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), dn = Date.now; let q = [], id = 1e6;
    const V = window.__v = { on: false, now: 0, d0: 0, start() { this.now = pn(); this.d0 = dn() - this.now; this.on = true; }, step(ms) { this.now += ms; const c = q; q = []; for (const [, f] of c) f(this.now); }, pending: () => q.length };
    performance.now = () => V.on ? V.now : pn(); Date.now = () => V.on ? Math.round(V.d0 + V.now) : dn();
    window.requestAnimationFrame = (f) => { if (!V.on) return raf((t) => V.on ? q.push([0, f]) : f(t)); q.push([++id, f]); return id; };
    const caf = window.cancelAnimationFrame.bind(window); window.cancelAnimationFrame = (i) => { q = q.filter(([k]) => k !== i); caf(i); };
  });
  if (K4) await p.addInitScript(() => { const s = WebGL2RenderingContext.prototype.shaderSource; WebGL2RenderingContext.prototype.shaderSource = function (o, t) { return s.call(this, o, t.replace('* 540.0 / d; gl_PointSize = clamp(px, 1.6, 34.0)', '* 1080.0 / d; gl_PointSize = clamp(px, 3.2, 68.0)').replace('clamp(3.2 * 120.0 / max(dist, 1.0), 1.5, 9.0)', 'clamp(6.4 * 120.0 / max(dist, 1.0), 3.0, 18.0)').replace('clamp(px, 1.7, 220.0)', 'clamp(px, 3.4, 440.0)').replace('gl_PointSize = min(260.0,', 'gl_PointSize = min(520.0,')); }; });
  const t0 = Date.now();
  await p.goto(`http://localhost:${PORT}/?view=drone&light=${light}`);
  await p.waitForFunction(() => window.__w && !document.getElementById('loading'), null, { timeout: 900000, polling: 1000 });
  console.log('loaded', ((Date.now() - t0) / 1000).toFixed(0));
  console.log('CARD', await p.evaluate(() => { const g = __w.renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; }));
  if (K4) console.log('4K', JSON.stringify(await p.evaluate((dpr) => {
    const R = __w.renderer, E = __w.effects, sp = R.setPixelRatio.bind(R), er = E.resize.bind(E); if (dpr > 1.5) { R.setPixelRatio = () => sp(dpr); E.resize = (w, h) => er(w, h, dpr); }
    const b = E.composer.passes.find(x => x.threshold !== undefined && x.strength !== undefined), bs = b.setSize.bind(b); b.setSize = (w, h) => bs(w / 2, h / 2);
    let m = 0; __w.scene.traverse(o => { const t = o.getRenderTarget?.(); if (t?.width && t.width <= 2048) { t.setSize(t.width * 2, t.height * 2); m++; } });
    dispatchEvent(new Event('resize')); return { mirrors: m, max: R.capabilities.maxTextureSize }; }, dpr)));
  await p.evaluate(() => __v.start());
  // glass takes the soft sky picture in every frame (the mirror pictures come out black without a graphics card), also while the light changes
  if (!CARD) await p.evaluate(() => { const L = new Set(); __w.scene.traverse(o => { for (const m of [].concat(o.material ?? [])) if (m.envMap && !m.isMeshBasicMaterial) L.add(m); }); const S = __w.scene, was = S.onBeforeRender; S.onBeforeRender = function (...a) { for (const m of L) if (m.envMap !== S.environment) { m.envMap = S.environment; m.needsUpdate = true; } return was.apply(this, a); }; console.log('glass', L.size); });
  await p.waitForTimeout(3000);
  return { b, p };
};
exports.setLight = (p, l) => CARD ? p.evaluate((l) => __w.light(l), l) : p.evaluate((l) => { __w.light(l); __w.scene.traverse(o => { for (const m of [].concat(o.material ?? [])) if (m.envMap && !m.isMeshBasicMaterial) { m.envMap = __w.scene.environment; m.needsUpdate = true; } }); }, l);
exports.grab = async (p, file, ms, cam) => { const u = await p.evaluate(([ms, c]) => { if (c) __w.look(...c); __v.step(ms); return __w.renderer.domElement.toDataURL('image/jpeg', 0.96); }, [ms, cam]); if (file) fs.writeFileSync(file, Buffer.from(u.split(',')[1], 'base64')); return u.length; };

// the graphics side has its own copy of every shape: drop the page's copy (still shapes only)
exports.free = (p) => p.evaluate(() => { let n = 0; const seen = new Set(); __w.scene.traverse(o => { const g = o.geometry; if (!g || seen.has(g) || o.isSkinnedMesh || o.isPoints) return; seen.add(g); if (!g.boundingSphere) g.computeBoundingSphere(); for (const a of [...Object.values(g.attributes), g.index]) { if (!a || a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute || a.usage !== 35044 || a.version > 1 || !__up.has(a.array) || a.array.byteLength < 4096) continue; n += a.array.byteLength; const T = a.array.constructor; a.array = new T(0); } }); return Math.round(n / 1e6); });
const findT = () => { if (!window.__wt) __w.scene.traverse(o => { if (o.isReflector && o.material?.uniforms?.uTime) window.__wt = o.material.uniforms.uTime; }); return __wt.value; };
// jump the game's clock to t seconds (forward only)
exports.jump = (p, t) => p.evaluate(`(() => { const f = ${findT}; __v.step(1); const now = f(); if (${t} > now) __v.now += (${t} - now) * 1000; return [now, ${t}]; })()`);
