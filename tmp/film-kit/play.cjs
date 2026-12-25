// play.cjs <light> <out> <seconds> [preview]: one real delivery, played with the game's own keys, the whole screen (phone, map, dial) in the picture
const L = require('./lib.cjs'), fs = require('fs'), [,, light, out, secs, pre] = process.argv; const DPR = +(process.env.DPR || 0.5);
const FPS = 24, dt = 1000 / FPS;
(async () => {
  const { p } = await L.open(1280, 720, light, DPR); await L.setLight(p, light);
  for (let i = 0; i < 40; i++) { const s = await p.evaluate(() => [...document.querySelectorAll('body *')].filter(e => !e.children.length && /Loading people/.test(e.textContent)).map(e => e.textContent + '|' + getComputedStyle(e).opacity).join()); if (!s || /\|0$/.test(s)) break; await p.waitForTimeout(3000); }
  await p.evaluate(() => { localStorage.setItem('district1.coached', '1');
    // page animations follow the film's clock too
    const mine = new WeakMap(); window.__anim = (ms) => { for (const a of document.getAnimations()) { let t = mine.get(a); if (t === undefined) { a.pause(); t = 0; } t += ms; mine.set(a, t); const e = a.effect?.getComputedTiming(); if (e && t >= e.endTime) { try { a.finish(); } catch { a.cancel(); } } else a.currentTime = t; } }; });
  // get on the bike first (the game reads every shape once), then drop the page's copy of the shapes far from the ride
  const t1 = Date.now(); await p.evaluate(() => __w.view('bike')); console.log('on the bike', Date.now() - t1);
  console.log('freed', await p.evaluate(() => { let n = 0, kept = 0; const T = __w.THREE, spots = [[86, 404, 120], [66, 331, 130], [60, 430, 70], [105, 280, 110], [-300, 470, 90], [100, 240, 110], [-10, 8, 60], [-65, -20, 60], [-130, -50, 70], [-325, 522, 130], [-390, 540, 90]], keep = new Set(), all = new Set(), s = new T.Sphere();
    __w.scene.updateMatrixWorld(true);
    __w.scene.traverse(o => { const g = o.geometry; if (!g) return; all.add(g); if (o.isSkinnedMesh || o.isPoints) return keep.add(g); if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox(); if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); s.copy(o.boundingSphere); } else s.copy(g.boundingSphere); s.applyMatrix4(o.matrixWorld); if (!(s.radius >= 0) || spots.some(([x, z, r]) => Math.hypot(s.center.x - x, s.center.z - z) < s.radius + r)) keep.add(g); });
    for (const g of all) for (const a of [...Object.values(g.attributes), g.index]) { if (!a || a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute || a.usage !== 35044 || a.version > 1 || !__up.has(a.array) || a.array.byteLength < 4096) continue; if (keep.has(g)) { kept += a.array.byteLength; continue; } n += a.array.byteLength; a.array = new a.array.constructor(0); }
    return [Math.round(n / 1e6), Math.round(kept / 1e6)]; }));
  await p.evaluate(() => { const c = __w.effects.composer; __w._render = c.render.bind(c); });
  console.log('READY'); fs.mkdirSync('playjobs', { recursive: true });
  // jobs: {out, secs, w, h, every, script | eval}: every > 1 draws only each n-th frame (a quick test)
  for (;;) { const j = fs.readdirSync('playjobs').filter(f => f.endsWith('.json')).sort()[0]; if (!j && process.env.ONCE) { console.log('ALL DONE'); process.exit(0); } if (!j) { await new Promise(r => setTimeout(r, 700)); continue; } const J = JSON.parse(fs.readFileSync('playjobs/' + j));
    try { if (J.eval) console.log('EVAL', JSON.stringify(await p.evaluate(J.eval))); else await run(p, J); } catch (e) { console.log('ERR', e.message.slice(0, 600)); }
    fs.renameSync('playjobs/' + j, 'playjobs/' + j + '.done'); console.log('JOBDONE', j); }
})().catch(e => { console.log('FAIL', e.message.slice(0, 400)); process.exit(1); });
async function run(p, J) {
  const every = J.every || 1, c = {}, track = [], save = () => fs.writeFileSync(J.out + '-track.json', JSON.stringify(track)); for (const x of 'ABC') { c[x] = 0; fs.mkdirSync(J.out + x, { recursive: true }); }
  await p.setViewportSize({ width: J.w || 1280, height: J.h || 720 }); await p.waitForTimeout(400);
  await p.evaluate(`window.__opt = ${JSON.stringify(J.opt || {})}`); await p.evaluate(fs.readFileSync(J.script || 'play-drive.js', 'utf8'));
  const n = Math.round(J.secs * FPS), T0 = Date.now(); let k = 0;
  for (let i = 0; i < n; i++) {
    const shot = i % every === 0, t0 = Date.now(), r = await p.evaluate(([ms, shot]) => { const s = __drive(ms); __w.effects.composer.render = shot && !s.skip ? __w._render : () => {}; __v.step(ms); __anim(ms); if (!Number.isFinite(__w.camera.position.x)) s.nan = 1; return s; }, [dt, shot]); if (r.nan) { console.log('NAN', i, JSON.stringify(r)); process.exit(1); } r.took = Date.now() - t0;
    if (r.end) { console.log('END', i, JSON.stringify(r)); break; }
    if (!r.skip) { const z = r.scene <= 1 ? 'A' : r.scene <= 3 ? 'B' : 'C', f = `${J.out}${z}/${String(c[z]++).padStart(4, '0')}.jpg`; track.push({ z, i: c[z] - 1, ...r }); if (shot) { await p.screenshot({ path: f, type: 'jpeg', quality: 95, animations: 'allow', caret: 'hide' }); k++; if ((J.w || 1280) * DPR > 1500 && fs.statSync(f).size < 90000) { console.log('BLACK', f); process.exit(1); } } if (track.length % 48 === 0) save(); }
    if (i % 24 === 0 || r.note) console.log(i, k, JSON.stringify(r));
  }
  save(); await p.evaluate(() => { __w.effects.composer.render = __w._render; }); console.log('DONE', k, ((Date.now() - T0) / 1000).toFixed(0) + 's');
}
