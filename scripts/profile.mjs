// npm run profile -- --view=drone : which meshes cost the most triangles in a view.
// Writes tmp/check/profile-<view>.json and prints the top offenders.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
const arg = (n, f) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1] ?? f;
const VIEW = arg('view', 'drone'), TOP = Number(arg('top', 40));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync('tmp/check', { recursive: true });
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=9340', '--user-data-dir=tmp/check/prof-profile', '--window-size=1280,800', '--ignore-gpu-blocklist', '--use-angle=metal', 'about:blank'], { stdio: 'ignore' });
let wsUrl;
for (let i = 0; i < 40 && !wsUrl; i++) { await sleep(250); wsUrl = (await fetch('http://127.0.0.1:9340/json/list').then((r) => r.json(), () => [])).find((t) => t.type === 'page')?.webSocketDebuggerUrl; }
const ws = new WebSocket(wsUrl); await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const wait = new Map();
ws.addEventListener('message', ({ data }) => { const m = JSON.parse(data); if (m.id) wait.get(m.id)?.(m); });
const send = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const run = async (e) => (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value;
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `http://localhost:${arg('port', 5175)}/?view=${VIEW}` });
for (let i = 0; !(await run('!!(window.__w && window.__w.THREE)').catch(() => false)); i++) { if (i > 180) { console.error('scene did not load in 90 s'); chrome.kill(); process.exit(1); } await sleep(500); }
await sleep(12000);
const result = await run(`(() => {
  const { THREE, scene, camera } = window.__w;
  camera.updateMatrixWorld();
  const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const sphere = new THREE.Sphere(), rows = [];
  const seen = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  scene.updateMatrixWorld(true);
  scene.traverse((m) => {
    if (!(m.isMesh || m.isPoints || m.isLine) || !seen(m)) return;
    const g = m.geometry; if (!g?.attributes?.position) return;
    let n = g.index ? g.index.count : g.attributes.position.count;
    if (Number.isFinite(g.drawRange.count)) n = Math.min(n, g.drawRange.count);
    const tris = Math.round(n / 3) * (m.isInstancedMesh ? m.count : 1) * (g.isInstancedBufferGeometry ? (g.instanceCount === Infinity ? 1 : g.instanceCount) : 1);
    if (m.isInstancedMesh) { if (!m.boundingSphere) m.computeBoundingSphere(); sphere.copy(m.boundingSphere).applyMatrix4(m.matrixWorld); }
    else { if (!g.boundingSphere) g.computeBoundingSphere(); sphere.copy(g.boundingSphere).applyMatrix4(m.matrixWorld); }
    const inView = !m.frustumCulled || fr.intersectsSphere(sphere);
    const path = []; for (let p = m; p && p !== scene; p = p.parent) path.unshift(p.name || p.type);
    rows.push({ path: path.slice(0, 4).join('/'), name: m.name, mat: (Array.isArray(m.material) ? m.material[0] : m.material)?.type, inst: m.isInstancedMesh ? m.count : 0, perCopy: Math.round(n / 3), tris, inView, cast: m.castShadow, at: sphere.center.toArray().map(Math.round), r: Math.round(sphere.radius) });
  });
  const sum = (f) => rows.filter(f).reduce((s, r) => s + r.tris, 0);
  return { total: sum(() => true), inView: sum((r) => r.inView), casters: sum((r) => r.cast), meshes: rows.length, top: rows.filter((r) => r.inView).sort((a, b) => b.tris - a.tris).slice(0, ${TOP}) };
})()`);
writeFileSync(`tmp/check/profile-${VIEW}.json`, JSON.stringify(result, null, 2));
console.log(`${VIEW}: ${result.meshes} meshes · ${(result.total / 1e6).toFixed(2)}M tris in scene · ${(result.inView / 1e6).toFixed(2)}M in view · ${(result.casters / 1e6).toFixed(2)}M shadow casters`);
for (const r of result.top) console.log(`${(r.tris / 1e6).toFixed(2).padStart(6)}M ${r.cast ? 'S' : ' '} ${String(r.inst || '').padStart(6)}x${String(r.perCopy).padEnd(6)} r${String(r.r).padEnd(5)} @${r.at.join(',').padEnd(16)} ${r.path} ${r.name} ${r.mat}`);
ws.close(); chrome.kill(); await new Promise((r) => chrome.once('exit', r)); rmSync('tmp/check/prof-profile', { recursive: true, force: true, maxRetries: 5 });
