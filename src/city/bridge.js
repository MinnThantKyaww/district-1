// Cầu Ba Son: curved A-shaped tower, two cable planes, red steel girders.
import { glowAtNight, MOOD } from './paint.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, rng, box, cyl, rod, merge, mesh, solid, instances, beams, distToLine, canvasTexture, speckle, paint } from './kit.js';
import { soft, orb, profile } from './shape3d.js';
import { ROAD } from './layout.js';
import { grainGround, grain3d } from './textures.js';
import { lightPools } from './glow.js';
import { roadSurface, wornPaint } from './roadwear.js';

const DECK_H = 12;
const PYLON = [73, 50];
const smooth = THREE.MathUtils.smoothstep;

const M = {};
function materials() {
  const random = rng(7);
  const pave = canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = '#b9b5ab';
    g.fillRect(0, 0, w, h);
    speckle(g, 0, 0, w, h, 900, ['#c4c0b6', '#aaa69c'], 3, random);
    g.strokeStyle = '#98948a';
    for (let i = 0; i <= w; i += 32) { g.strokeRect(i, 0, 32, 64); g.strokeRect(i + 16, 64, 32, 64); }
  });
  const concrete = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#d8d1c0';
    g.fillRect(0, 0, w, h);
    speckle(g, 0, 0, w, h, 2600, ['#d2cbb9', '#ded8c8', '#cbc3b1'], 4, random);
    g.fillStyle = 'rgba(120,108,90,0.35)';
    for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 2);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(110,100,80,${random() * 0.09})`;
      g.fillRect(random() * w, random() * h, 2 + random() * 5, 30 + random() * 90);
    }
  });
  const std = (o) => new THREE.MeshStandardMaterial(o);
  Object.assign(M, {
    // The ramp has its own painted strips; the main road map contains
    // additional baked markings that would be compressed onto this lane.
    // both decks are the street asphalt colour (a lighter grey made grainGround read them as paving slabs), worn like
    // the streets (roadwear.js): wheel tracks in every lane, repairs, sealed cracks; no trenches or centre joint on a deck.
    // The lane lines are their own worn paint (roadWorks), no longer baked into a picture.
    rampSurface: roadSurface(grainGround(std({ color: 0x55565a, roughness: 0.92 })), { mode: 'metres', total: 8.2, gutter: 0, seed: 23, lanes: [0], trench: false, joint: false, patches: false }),
    asphalt: roadSurface(grainGround(std({ color: 0x55565a, roughness: 0.82 })), { mode: 'metres', total: 24.8, gutter: 0, seed: 21, lanes: [2.1, 5.95, 9.55], trench: false, joint: false, patches: false }),   // a new deck (opened 2022): no repair patches
    pave: grainGround(std({ map: pave, roughness: 0.9 })),
    concrete: grain3d(std({ map: concrete, roughness: 0.78 }), 'mossy_rock', 5, 0.1),   // (0.28 laid a green mossy marbling on the ramp soffit panels; real Ba Son concrete is grey)
    fascia: grain3d(std({ color: 0xe4ded0, roughness: 0.7 }), 'mossy_rock', 6, 0.25),
    median: grain3d(std({ color: 0xd9d6cc, roughness: 0.8 }), 'mossy_rock', 3, 0.08),
    red: grain3d(std({ color: 0xb23a2b, roughness: 0.55, metalness: 0.15 }), 'mossy_rock', 8, 0.14),
    rail: std({ color: 0x7f8f9c, roughness: 0.42, metalness: 0.6 }),
    joint: std({ color: 0x55585e, roughness: 0.5, metalness: 0.6 }),
    reflect: std({ color: 0xffa21e, emissive: 0x7a4300, roughness: 0.3 }),
    cable: gradientGlow(std({ color: 0xf2eee2, roughness: 0.45 }), 1.05, true),
    led: glowAtNight(std({ color: 0xeef4ff, roughness: 0.4 }), 0xd6e6ff, 1.6),
    sleeve: std({ color: 0x9aa0a6, roughness: 0.4, metalness: 0.6 }),
    lamp: std({ color: 0xffffff, emissive: 0xf4f8ff, emissiveIntensity: 1.6 }),
  });
}

// at night the tower wears a colour gradient from its foot to its head and the cables carry it out over the river, as on the photo the user
// sent (ice blue at the top, pink in the middle, orange at the foot, violet cables). Slowly, each gradient dissolves into the next.
// [head, middle, foot, cables at the deck]
const SHOW = [
  [0x8fb8ff, 0xff2f9c, 0xff4a12, 0x5a3cff],   // the photo
  [0xff5cc0, 0x7d38ff, 0x1f55ff, 0xff38a4],   // pink over blue
  [0xffbe5a, 0xff4a4a, 0xc820c0, 0x6a45ff],   // sunset
  [0x7fdcff, 0x2f6cff, 0x8c30ff, 0x2a66ff],   // river blue to violet
].map((s) => s.map((c) => new THREE.Color(c)));
const HOLD = 16, FADE = 9;
const washes = [];          // soft coloured light on the water under the bridge
const lit = [];             // lights of one colour along the deck
const G = { gHead: { value: new THREE.Color() }, gMid: { value: new THREE.Color() }, gFoot: { value: new THREE.Color() }, gDeck: { value: new THREE.Color() } };
const tint = new THREE.Color();
export function tintBridge(t) {
  const slot = HOLD + FADE, i = Math.floor(t / slot) % SHOW.length, k = Math.min(1, Math.max(0, ((t % slot) - HOLD) / FADE));
  const ease = k * k * (3 - 2 * k), a = SHOW[i], b = SHOW[(i + 1) % SHOW.length];
  [G.gHead, G.gMid, G.gFoot, G.gDeck].forEach((u, n) => u.value.copy(a[n]).lerp(b[n], ease));
  for (const material of lit) material.emissive.copy(G.gDeck.value);
  tint.copy(G.gFoot.value).lerp(G.gMid.value, 0.45);
  for (const w of washes) w.color.copy(tint).multiplyScalar(w.strength * MOOD.uNight.value);
}
// the gradient by height above the river: `cable` starts from the deck colour instead of the foot colour
function gradientGlow(material, strength, cable = false) {
  glowAtNight(material, 0xffffff, strength);
  const before = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    Object.assign(shader.uniforms, G);
    shader.vertexShader = 'varying float vHigh;\n' + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 hp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        hp = instanceMatrix * hp;
      #endif
        vHigh = (modelMatrix * hp).y; }`);
    shader.fragmentShader = 'varying float vHigh;\nuniform vec3 gHead, gMid, gFoot, gDeck;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float h = clamp((vHigh - 8.0) / 102.0, 0.0, 1.0);
        vec3 low = ${cable ? 'gDeck' : 'gFoot'};
        totalEmissiveRadiance *= h < 0.5 ? mix(low, gMid, smoothstep(0.0, 1.0, h * 2.0)) : mix(gMid, gHead, smoothstep(0.0, 1.0, h * 2.0 - 1.0)); }`);
  };
  material.customProgramCacheKey = () => key + '|bridgeGradient' + (cable ? 'C' : 'T');
  return material;
}

// the deck's real outline (centre line and ramps: x, z, width w, deck top y), filled in by buildBridge, for anything placed later
// that must stay clear of it (tallposts.js); layout.js underBridge is a straight-line guess that drifts off the curved ends
export const DECK = { lines: [] };
export function nearDeck(x, z, margin = 0) {
  for (const line of DECK.lines) for (const c of line) if (Math.abs(c.x - x) < 40 && Math.abs(c.z - z) < 40 && Math.hypot(c.x - x, c.z - z) < c.w / 2 + margin) return c;
  return null;
}
export function buildBridge(map) {
  materials();
  lit.length = 0; washes.length = 0;
  lit.push(M.led);
  const group = new THREE.Group();
  const way = (id) => map.bridge.find((b) => b.id === id).pts;
  const sideA = way(321564423);
  const sideB = [...way(1531738346), ...way(321564421).slice(1)].reverse();

  // ---- centre line ----
  const centre = resample(sideA, 4).map((p) => {
    const q = nearestOnLine(p, sideB);
    const sep = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return { x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, w: THREE.MathUtils.clamp(sep + 18, 24, 28) };
  });
  let total = 0;
  centre.forEach((c, i) => {
    if (i) total += Math.hypot(c.x - centre[i - 1].x, c.z - centre[i - 1].z);
    c.s = total;
  });
  const base = centre.reduce((a, b) => (Math.hypot(b.x - PYLON[0], b.z - PYLON[1]) < Math.hypot(a.x - PYLON[0], a.z - PYLON[1]) ? b : a));
  for (const c of centre) {
    c.y = 0.7 + DECK_H * smooth(c.s, 0, 260) * smooth(total - c.s, 0, 210);
    c.w += 15 * Math.exp(-(((c.s - base.s) / 13) ** 2)); // the deck swells around the tower legs
  }
  frames(centre);
  // where each side ramp turns into the main bridge the barrier is opened, so traffic can flow across
  const merges = [];
  for (const b of map.bridge.filter((b) => b.link && b.id !== 945317490)) {
    const pts = resample(b.pts, 4).filter(([x, z]) => centre.reduce((m, c) => Math.min(m, Math.hypot(c.x - x, c.z - z) - c.w / 2), 1e9) > -6);
    if (pts.length < 2) continue;
    const dm = ([x, z]) => centre.reduce((m, c) => Math.min(m, Math.hypot(c.x - x, c.z - z)), 1e9);
    const e = dm(pts[0]) < dm(pts.at(-1)) ? pts[0] : pts.at(-1);
    merges.push({ x: e[0], z: e[1], pts });
  }
  group.userData.merges = merges;
  const D = 1.5, DM = 3.2;   // metres: the ramp edge opens only where it touches the main deck edge (no drop), the main deck edge only along the ramp deck itself
  // main deck: its edge is open only right beside the ramp's own lanes, on the side that faces the ramp
  const mainOpen = (pm, pq) => merges.some((m) => { const d = (p) => m.pts.reduce((a, [x, z]) => Math.min(a, Math.hypot(x - p.x, z - p.z)), 1e9); return d(pm) < DM && d(pm) < d(pq); });
  group.add(deck(centre, { sidewalks: true, lamps: true, towerS: base.s, openAt: mainOpen }));
  // the water glows in the bridge colour: a big pool round the pylon and a soft strip under the deck
  const glowMap = canvasTexture(128, 128, (c) => {
    const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.35, 'rgba(255,255,255,0.45)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = grad; c.fillRect(0, 0, 128, 128);
  }, { repeat: false });
  const wash = (x, z, w, d, ry, strength) => {
    const material = new THREE.MeshBasicMaterial({ map: glowMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    material.strength = strength;
    washes.push(material);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), material);
    m.position.set(x, -2.2, z); m.rotation.y = ry; m.renderOrder = 5;
    group.add(m);
  };
  wash(base.x, base.z, 90, 90, 0, 0.2);
  wash(base.x, base.z, 330, 60, Math.atan2(-base.tz, base.tx), 0.22);

  // ---- side ramps to the District 1 riverside ----
  const ramps = [];
  // the north branch N2 (OSM 945317490) is left out: on the Maps satellite the park by Cửa 2 sits right against the main carriageways
  for (const b of map.bridge.filter((b) => b.link && b.id !== 945317490)) {
    // the end that meets the main deck stops at its edge (half width plus the barrier), so the branch no longer lies across the lanes
    const pts = resample(b.pts, 4).filter(([x, z]) => centre.reduce((m, c) => Math.min(m, Math.hypot(c.x - x, c.z - z) - c.w / 2), 1e9) > -6);
    const near = ([x, z]) => centre.reduce((m, c) => (Math.hypot(c.x - x, c.z - z) < m.d ? { d: Math.hypot(c.x - x, c.z - z), y: c.y } : m), { d: 1e9, y: 0 });
    const first = near(pts[0]), last = near(pts.at(-1));
    const atStart = first.d < last.d;
    const top = atStart ? first.y : last.y;
    const line = pts.map((p, i) => {
      const t = atStart ? 1 - i / (pts.length - 1) : i / (pts.length - 1);
      return { x: p[0], z: p[1], w: 9, y: 0.30 + (top - 0.30) * smooth(t, 0, 1), s: i * 4 };   // the low end lands level with the ground road (0.31) so the two run together
    });
    frames(line);
    ramps.push(line);
    const insideMain = (p) => centre.some((c) => Math.hypot(c.x - p.x, c.z - p.z) < c.w / 2 - 0.3);
    group.add(deck(line, { sidewalks: false, lamps: false, inside: insideMain, openAt: (pm, pq) => { const e = (p) => centre.reduce((a, c) => Math.min(a, Math.hypot(c.x - p.x, c.z - p.z) - c.w / 2), 1e9); return e(pm) < D && e(pm) < e(pq); } }));
    // painted lanes so nothing drives on the fence: solid white edge lines, dashed lines between the bike lanes and the car lanes
    {
      const paint = wornPaint(new THREE.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { wear: 0.7, seed: 31 });
      const stripe = (o, i) => strip([line[i], line[i + 1]], (c) => at(c, o - 0.07, 0.03), (c) => at(c, o + 0.07, 0.03), paint, () => [0, 1, 0]);
      for (let i = 0; i < line.length - 1; i++) {
        if (insideMain(line[i]) || insideMain(line[i + 1])) continue;
        for (const o of [-3.55, 3.55]) group.add(stripe(o, i));
        if (i % 2 === 0) for (const o of [-1.95, 1.95]) group.add(stripe(o, i));
      }
    }
  }

  group.add(tower(centre, base));
  DECK.lines = [centre, ...ramps];
  return { group, centre, ramps, length: total, towerS: base.s };
}

function frames(line) {
  line.forEach((c, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    c.tx = (b.x - a.x) / len;
    c.tz = (b.z - a.z) / len;
  });
}
const at = (c, across, dy = 0) => v3(c.x - c.tz * across, c.y + dy, c.z + c.tx * across);

// a surface between two rails of points; faces up when `a` is on the smaller offset
function strip(line, a, b, material, uv = (c) => [0, 1, c.s / 12]) {
  const pos = [], uvs = [];
  for (let i = 0; i < line.length - 1; i++) {
    const c = line[i], d = line[i + 1];
    const p = [a(c), b(c), b(d), a(c), b(d), a(d)];
    const [u0, u1, v0] = uv(c), [w0, w1, v1] = uv(d);
    const t = [[u0, v0], [u1, v0], [w1, v1], [u0, v0], [w1, v1], [w0, v1]];
    p.forEach((q) => pos.push(q.x, q.y, q.z));
    t.forEach((q) => uvs.push(...q));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return mesh(g, material);
}

// the pier cap line: warm, low (about a third of the deck LED), so the underside reads without competing with the cable show
const PIER_LED = glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffe6c0, roughness: 0.5 }), 0xffc27a, 0.9);

function deck(line, { sidewalks, lamps, towerS, inside, openAt }) {
  const g = new THREE.Group();
  const half = (c) => c.w / 2;
  const road = (c) => (sidewalks ? Math.min(12.4, half(c) - 1.2) : half(c) - 0.4);

  // opening where a ramp joins: the edge facing the junction has no barrier, kerb, footpath or edge beam; the road simply runs flush across it
  const flagGap = (i, s) => {
    if (!openAt) return false;
    const c = line[i], pm = at(c, s * (half(c) - 0.2)), pq = at(c, -s * (half(c) - 0.2));
    return openAt(pm, pq);
  };
  const runsOf = (flags, want) => { const out = []; let st = -1; for (let i = 0; i <= flags.length; i++) { if (i < flags.length && flags[i] === want) { if (st < 0) st = i; } else if (st >= 0) { out.push(line.slice(st, i + 1)); st = -1; } } return out; };
  const deckSurface = sidewalks ? M.asphalt : M.rampSurface;
  g.add(strip(line, (c) => at(c, -road(c)), (c) => at(c, road(c)), deckSurface, (c) => [-road(c), road(c), c.s]));
  const gapFlags = { '-1': line.slice(0, -1).map((_, i) => flagGap(i, -1)), '1': line.slice(0, -1).map((_, i) => flagGap(i, 1)) };
  if (sidewalks && openAt) {   // main deck: its rear fence stops 1 block sooner at one end of the opening, where it meets the ramp's fence
    for (const k of ['-1', '1']) { const f = gapFlags[k], first = f.indexOf(true), last = f.lastIndexOf(true); if (first < 0) continue;
      for (let i = Math.max(0, first - 1); i < first; i++) f[i] = true; }
  }
  if (!sidewalks && openAt) {   // ramp: its own fence gets one block back at the open end
    for (const k of ['-1', '1']) { const f = gapFlags[k], first = f.indexOf(true), last = f.lastIndexOf(true); if (first < 0 || last - first < 2) continue;
      if (last === f.length - 1) f[first] = false; else if (first === 0) f[last] = false; }
  }
  for (const s of [-1, 1]) {
    const lo = (c) => (s < 0 ? -half(c) : road(c)), hi = (c) => (s < 0 ? -road(c) : half(c));
    const fl = gapFlags[s];
    for (const part of runsOf(fl, false)) {
      g.add(strip(part, (c) => at(c, lo(c), 0.2), (c) => at(c, hi(c), 0.2), M.pave, (c) => [0, (half(c) - road(c)) / 3, c.s / 3]));
      // white edge beam
      const top = (c) => at(c, s * half(c), 0.22), bottom = (c) => at(c, s * half(c), -0.75);
      g.add(s > 0 ? strip(part, top, bottom, M.fascia) : strip(part, bottom, top, M.fascia));
    }
    for (const part of runsOf(fl, true)) g.add(strip(part, (c) => at(c, lo(c), 0.012), (c) => at(c, hi(c), 0.012), deckSurface, () => [0, 0, -100]));
  }
  g.add(strip(line, (c) => at(c, half(c), -0.55), (c) => at(c, -half(c), -0.55), M.fascia));

  if (sidewalks) {
    // the concrete median: wide foot, sloped waist, narrow top
    const shape = [[-0.36, 0.01], [-0.34, 0.08], [-0.17, 0.3], [-0.11, 0.86], [0.11, 0.86], [0.17, 0.3], [0.34, 0.08], [0.36, 0.01]];
    for (let k = 0; k < shape.length - 1; k++) g.add(strip(line, (c) => at(c, shape[k][0], shape[k][1]), (c) => at(c, shape[k + 1][0], shape[k + 1][1]), M.median));
    g.add(roadWorks(line, towerS, gapFlags));
  }

  const rails = [], girders = [], posts = [], kerbs = [], pipes = [], fins = [], leds = [], walls = [], plinths = [];
  const span = (list, i, across, dy, w, h = w) => list.push({ a: at(line[i], across(line[i]), dy), b: at(line[i + 1], across(line[i + 1]), dy), w, h });
  for (let i = 0; i < line.length - 1; i++) {
    const c = line[i];
    for (const s of [-1, 1]) {
      const edge = (p) => s * (half(p) - 0.2);
      // a ramp edge lying on the main carriageway has no rails of its own; they stop exactly where the main deck's own barrier starts
      if (inside && inside(at(c, edge(c))) && inside(at(line[i + 1], edge(line[i + 1])))) continue;
      if (c.y < 1.0) continue;                         // the low end has no fence or kerb: it opens straight onto the road
      // the opening where a ramp joins the main bridge: the edge facing the junction has no barrier within 17 m
      if (gapFlags[s][i]) {
        // the open end gets a stout terminal post and a short pale end block, so the rail stops cleanly instead of in mid-air
        const prev = gapFlags[s][i - 1] === false, next = gapFlags[s][i + 1] === false;
        if (prev || next) {
          const e = prev ? i : i + 1, ce = line[e], p = at(ce, edge(ce), 0.2);
          posts.push({ x: p.x, y: p.y + 0.72, z: p.z, ry: Math.atan2(ce.tx, ce.tz), sx: 3.2, sy: 1.3, sz: 8 });
        }
        continue;
      }
      span(rails, i, edge, 1.36, 0.17, 0.09);
      span(rails, i, edge, 1.17, 0.05);
      span(rails, i, edge, 0.34, 0.06);
      span(kerbs, i, edge, 0.26, 0.3, 0.16);
      span(leds, i, (p) => edge(p) - s * 0.02, 0.5, 0.07, 0.05);
      span(leds, i, (p) => edge(p) - s * 0.35, -0.95, 0.1, 0.07); // and a second line under the deck edge // the white light line along each deck edge, as in the night photos
      span(kerbs, i, (p) => s * (road(p) + 0.18), 0.21, 0.36, 0.64);   // its foot goes 0.11 m into the deck: it used to stop 3 cm above, a bright slit with the river showing through
      const ry = Math.atan2(c.tx, c.tz);
      for (let k = 0; k < 20; k++) {
        const p = at(c, edge(c), 0.2).lerp(at(line[i + 1], edge(line[i + 1]), 0.2), k / 20);
        const stout = k % 10 === 0;
        posts.push({ x: p.x, y: p.y + (stout ? 0.62 : 0.57), z: p.z, ry, sx: stout ? 1.7 : 1, sy: stout ? 1.1 : 1, sz: stout ? 4 : 1 });
      }
    }
    if (c.y > 5) {
      const offs = sidewalks ? [-11, -3.7, 3.7, 11] : [-2.6, 2.6];
      for (const o of offs) {
        span(girders, i, () => o, -1.5, 0.55, 1.9);
        span(girders, i, () => o, -2.45, 1.1, 0.14);
      }
      girders.push({ a: at(c, -half(c) + 0.7, -1.05), b: at(c, half(c) - 0.7, -1.05), w: 0.4, h: 1.0 });
      if (sidewalks) for (const s of [-1, 1]) fins.push({ a: at(c, s * (half(c) - 0.25), -0.7), b: at(c, s * (half(c) - 3.2), -2.5), w: 0.45, h: 0.45 }, { a: at(c, s * (half(c) - 0.25), -0.7), b: at(c, s * (half(c) - 0.25), -1.5), w: 0.42, h: 0.42 });
      for (const o of sidewalks ? [-7.5, 7.5] : [0]) span(pipes, i, () => o, -2.2, 0.35);
    } else if (c.y > 0.9) {
      // low end: solid ramp down to the ground
      for (const s of [-1, 1]) {
        // 0.65 in (was 0.4): the block's outer face lay on the white edge beam's plane and the red flickered through it
        const a = at(c, s * (half(c) - 0.65)), b = at(line[i + 1], s * (half(line[i + 1]) - 0.65));
        const hgt = (c.y + line[i + 1].y) / 2;
        // a cast concrete retaining wall (it was a flat red sheet, like a steel girder): panels between shallow pilasters and a pale stone foot
        const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, ex = (b.x - a.x) / L, ez = (b.z - a.z) / L, top = hgt - 0.4, foot = Math.min(0.75, top);
        const run = (list, d0, d1, y, w, h) => list.push({ a: v3(a.x + ex * d0, y, a.z + ez * d0), b: v3(a.x + ex * d1, y, a.z + ez * d1), w, h });
        run(walls, 0, L, hgt / 2 - 0.4, 0.8, hgt);
        if (top > 0.5) run(plinths, 0, L, foot / 2, 1.04, foot);
        if (top > 1.1) run(walls, 0, 0.36, top / 2, 0.98, top);
      }
    }
  }
  g.add(beams(leds, M.led), beams(rails, M.rail), beams(kerbs, M.fascia), ...(fins.length ? [beams(fins, M.fascia)] : []), beams(girders, M.red), ...(walls.length ? [beams(walls, M.concrete)] : []), ...(plinths.length ? [beams(plinths, M.median)] : []), beams(pipes, M.sleeve, { round: true }));
  g.add(instances(new THREE.BoxGeometry(0.075, 1.15, 0.026), M.rail, posts, false));

  // piers
  let next = 70;
  for (const c of line) {
    if (c.s < next) continue;
    next += sidewalks ? 48 : 32;
    if (c.y < 5.2 || (towerS !== undefined && Math.abs(c.s - towerS) < 95) || distToLine(ROAD, c.x, c.z) < 9) continue;
    const top = c.y - 2.4, wide = sidewalks ? 8 : 0;
    const parts = [];
    for (const o of wide ? [-wide, wide] : [0]) {
      parts.push(soft(3, top + 4, 2.4, 0.55, 0xcfc8b8, o, (top - 4) / 2, 0));
      parts.push(profile([[-1.2, top - 2.6], [1.2, top - 2.6], [1.5, top - 1.4], [-1.5, top - 1.4]], 3.9, 0xd5cebd, 0.12).translate(o, 0, 0));
      for (const s of [-1, 1]) parts.push(box(0.12, top - 1, 0.12, 0xbbb3a2, o + s * 0.45, (top - 1) / 2 - 1, 1.2), box(0.12, top - 1, 0.12, 0xbbb3a2, o + s * 0.45, (top - 1) / 2 - 1, -1.2));
    }
    parts.push(soft(wide ? 25 : 8.6, 1.4, 3, 0.2, 0xd9d2c2, 0, top - 0.7, 0));
    for (const o of wide ? [-11, -3.7, 3.7, 11] : [-2.6, 2.6]) parts.push(box(1, 0.22, 1.1, 0x33363a, o, top + 0.1, 0), box(1.3, 0.2, 1.4, 0xc7c0b0, o, top - 0.05, 0));
    parts.push(soft(wide ? 21 : 6, 1.2, 4.6, 0.3, 0x9d978a, 0, -2.3, 0));
    if (!wide && c.x < -150) for (let k = 0; k < 6; k++) parts.push(box(3.16, 0.2, 2.56, k % 2 ? 0x2a2d31 : 0xe0ab1c, 0, 0.75 + k * 0.2, 0));   // hazard bands: these legs stand between traffic lanes on Tôn Đức Thắng
    const pier = mesh(merge(parts));
    pier.position.set(c.x, 0, c.z);
    pier.rotation.y = Math.atan2(c.tx, c.tz);
    g.add(pier);
    // a quiet warm line under each side of the pier cap beam: it outlines the dark underside after dark without lighting the road
    const capW = wide ? 24 : 8, strips = [-1, 1].map((k) => box(capW, 0.05, 0.07, 0xffe6c0, 0, top - 1.42, k * 1.42));
    const capLed = new THREE.Mesh(merge(strips), PIER_LED);
    capLed.position.copy(pier.position);
    capLed.rotation.y = pier.rotation.y;
    g.add(capLed);
  }

  if (lamps) {
    const parts = [cyl(0.09, 0.16, 10.5, 0xaeb4ba, 0, 5.25, 0)];
    parts.push(cyl(0.3, 0.34, 0.5, 0x8d939a, 0, 0.35, 0, 12), cyl(0.12, 0.12, 0.2, 0x8d939a, 0, 10.5, 0, 10), orb(0.1, 0.14, 0.1, 0xaeb4ba, 0, 10.68, 0, 10));
    for (const s of [-1, 1]) {
      const arm = new THREE.CatmullRomCurve3([v3(0, 8.9, 0), v3(s * 0.25, 10.2, 0), v3(s * 0.9, 10.95, 0), v3(s * 1.7, 11.22, 0), v3(s * 2.35, 11.2, 0)]);
      parts.push(paint(new THREE.TubeGeometry(arm, 24, 0.055, 8), 0xaeb4ba));
      parts.push(soft(0.82, 0.15, 0.34, 0.07, 0x7f868d, s * 2.62, 11.17, 0, 0, 0, s * 0.06));
      parts.push(rod(v3(0, 9.9, 0), v3(s * 0.85, 10.9, 0), 0.022, 0.022, 0xaeb4ba, 6));
    }
    // the deck's height along the line (its points are 4 m apart), for bending each lamp's pool to the road's slope and curve
    const yAt = (s) => {
      const k = THREE.MathUtils.clamp(line.findIndex((c) => c.s >= s), 1, line.length - 1), a = line[k - 1], b = line[k];
      return THREE.MathUtils.lerp(a.y, b.y, THREE.MathUtils.clamp((s - a.s) / (b.s - a.s || 1), 0, 1));
    };
    const BEND = 13;   // metres either side: slope and curvature over the pool's bright part
    const spots = line.filter((c, i) => i % 8 === 4 && Math.abs(c.s - towerS) > 12)
      .map((c) => {
        const lo = yAt(c.s - BEND), mid = yAt(c.s), hi = yAt(c.s + BEND);
        return { x: c.x, y: c.y + 0.7, z: c.z, ry: Math.atan2(c.tx, c.tz), bend: [(hi - lo) / (2 * BEND), (hi - 2 * mid + lo) / (BEND * BEND)] };
      });
    g.add(instances(merge(parts), solid, spots));
    const glow = new THREE.BoxGeometry(0.6, 0.08, 0.26);
    const heads = merge([-2.62, 2.62].map((x) => glow.clone().translate(x, 11.07, 0)));
    g.add(instances(heads, M.lamp, spots, false));
    // warm light on the lanes under each of the two heads (2.62 m out over the lanes, lamps about 32 m apart), with the
    // heads' glint on the asphalt toward the viewer (glow.js sheen)
    const under = spots.flatMap((p) => [-2.62, 2.62].map((o) => ({ x: p.x + Math.cos(p.ry) * o, y: p.y - 0.62, z: p.z - Math.sin(p.ry) * o, r: 44, halo: 0.9, hy: p.y + 10.37, ry: p.ry, bend: p.bend })));
    // 22 m across each way with a long soft fade, so the pools of lamps 32 m apart run into each other like real road
    // lighting: brighter under each lamp, never dark between. (At 13 m with the fade in the last 6 m, there was a dark gap
    // between lamps and each pool ended in what looked like a hard line from a rider's low eye.)
    g.add(lightPools(under, { power: 0.42, color: 0xfff1de, falloff: 1.8, sheen: 0.5, fade: 0.12 }));
  }
  return g;
}

// lane paint as flat quads in one mesh: items [{ i, o, w }] = segment i..i+1, offset across (m), width (m)
function paintQuads(line, items, material) {
  if (!items.length) return new THREE.Group();
  const pos = [];
  for (const { i, o, w } of items) {
    const c = line[i], d = line[i + 1];
    const a = at(c, o - w / 2, 0.016), b = at(c, o + w / 2, 0.016), e = at(d, o + w / 2, 0.016), f = at(d, o - w / 2, 0.016);
    for (const q of [a, b, e, a, e, f]) pos.push(q.x, q.y, q.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  // the quads are wound for a downward normal when the across offset grows to the left; make them face up
  if (g.attributes.normal.getY(0) < 0) { const n = g.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k)); }
  const m = mesh(g, material);
  m.receiveShadow = true; m.castShadow = false;
  return m;
}

// joints across the deck, drain grates, studs, lane arrows and name boards
function roadWorks(line, towerS, gapFlags) {
  const g = new THREE.Group();
  const spot = (c, across, dy) => {
    const p = at(c, across, dy);
    return { x: p.x, y: p.y, z: p.z, ry: Math.atan2(c.tx, c.tz) };
  };
  const teeth = [], grates = [], studs = [], arrows = [];
  line.forEach((c, i) => {
    const half = Math.min(12.4, c.w / 2 - 1.2);
    if (i % 12 === 6 && c.y > 4) {
      for (let a = -half + 0.2; a < half; a += 0.4) {
        teeth.push({ ...spot(c, a, 0.012), sx: 0.38, sy: 0.014, sz: 0.34 });
        teeth.push({ ...spot(c, a + 0.2, 0.016), sx: 0.1, sy: 0.016, sz: 0.62 });
      }
    }
    if (i % 3 === 0) for (const s of [-1, 1]) grates.push({ ...spot(c, s * (half - 0.3), 0.012), sx: 0.4, sy: 0.012, sz: 0.7 });
    for (const s of [-1, 1]) studs.push({ ...spot(c, s * 0.37, 0.12), sx: 0.03, sy: 0.09, sz: 0.12 }, { ...spot(c, s * 0.95, 0.02), sx: 0.12, sy: 0.025, sz: 0.12 });
    if (i % 15 === 9) {
      for (const s of [-1, 1]) {
        for (const lane of [2.5, 5.95, 9.55]) {
          const p = spot(c, s * lane, 0.025);
          arrows.push({ ...p, ry: p.ry + (s > 0 ? 0 : Math.PI) });
        }
      }
    }
  });
  // lane lines, worn like the streets (QCVN 41: lane dashes 0.15 m, edge lines 0.2 m): dashed lane lines 4 m on, 8 m off,
  // solid edge lines a metre in from the kerb, broken where a ramp joins; the centre is under the median
  const lines = [], cats = [], nosing = [];
  line.slice(0, -1).forEach((c, i) => {
    const half = Math.min(12.4, c.w / 2 - 1.2);
    for (const s of [-1, 1]) {
      if (i % 3 === 0) for (const o of [4.2, 7.7]) lines.push({ i, o: s * o, w: 0.15 });
      const open = gapFlags?.[s]?.[i];
      if (!open || i % 2 === 0) lines.push({ i, o: s * (half - 1.0), w: 0.2 });
      // raised retroreflective road studs: white in the gaps of the lane lines, amber on the edge line
      if (i % 3 === 1) for (const o of [4.2, 7.7]) cats.push({ ...spot(c, s * o, 0.012), sx: 0.1, sy: 0.022, sz: 0.1, color: 0xf2f0e8 });
      if (i % 3 === 2 && !open) cats.push({ ...spot(c, s * (half - 1.0), 0.012), sx: 0.1, sy: 0.022, sz: 0.1, color: 0xffb02e });
    }
    // expansion joints: a pale concrete nosing either side of the steel teeth, across the carriageway
    if (i % 12 === 6 && c.y > 4) {
      for (const d of [-0.62, 0.62]) {
        const p = spot(c, 0, 0.006);
        nosing.push({ ...p, x: p.x + c.tx * d, z: p.z + c.tz * d, sx: half * 2 - 0.1, sy: 0.012, sz: 0.5 });
      }
    }
  });
  const lineMat = wornPaint(new THREE.MeshStandardMaterial({ color: 0xe9e7df, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { wear: 0.85, seed: 17 });
  g.add(paintQuads(line, lines, lineMat));
  const unit = new THREE.BoxGeometry(1, 1, 1);
  // a road stud: a low rounded body with its reflector faces; it shines back a little at night
  const stud = new THREE.CylinderGeometry(0.42, 0.5, 1, 10).translate(0, 0.5, 0);
  const catMat = glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.1 }), 0xfff0d0, 0.55);
  const nosingMat = grain3d(new THREE.MeshStandardMaterial({ color: 0x9c988e, roughness: 0.9 }), 'mossy_rock', 3, 0.06);
  g.add(instances(unit, M.joint, teeth, false), instances(unit, M.joint, grates, false), instances(unit, M.reflect, studs, false));
  g.add(instances(stud, catMat, cats, false), instances(unit, nosingMat, nosing, false));
  const paintMap = canvasTexture(64, 256, (c) => {
    c.fillStyle = '#e9e7df';
    c.beginPath();
    c.moveTo(32, 4);
    c.lineTo(60, 92);
    c.lineTo(41, 92);
    c.lineTo(41, 252);
    c.lineTo(23, 252);
    c.lineTo(23, 92);
    c.lineTo(4, 92);
    c.closePath();
    c.fill();
  }, { repeat: false });
  // the tip of the picture points to the plane's -z, so turn it to face forward
  const arrow = new THREE.PlaneGeometry(0.95, 3.8).rotateX(-Math.PI / 2).rotateY(Math.PI);
  g.add(instances(arrow, wornPaint(new THREE.MeshStandardMaterial({ map: paintMap, transparent: true, alphaTest: 0.4, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -3 }), { wear: 0.8, seed: 19 }), arrows, false));

  return g;
}

// ---- tower ----
// rectangle with cut corners swept along a curve; `along` and `across` may taper
function loft(curve, axis, side, size, material, steps = 60) {
  const pos = [], uv = [], idx = [];
  const ring = [[-1, -0.7], [-0.7, -1], [0.7, -1], [1, -0.7], [1, 0.7], [0.7, 1], [-0.7, 1], [-1, 0.7], [-1, -0.7]];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, p = curve.getPoint(t);
    const [a, b] = size(t);
    const sd = typeof side === 'function' ? side(t, curve.getTangent(t)) : side;
    ring.forEach(([u, w], k) => {
      // corners are doubled so the faces stay crisp
      const q = p.clone().addScaledVector(axis, (u * a) / 2).addScaledVector(sd, (w * b) / 2);
      pos.push(q.x, q.y, q.z);
      uv.push(k / 3, (t * curve.getLength()) / 16);
    });
  }
  const n = ring.length;
  for (let i = 0; i < steps; i++) {
    for (let k = 0; k < n - 1; k++) {
      const a = i * n + k;
      idx.push(a, a + 1, a + n + 1, a, a + n + 1, a + n);
    }
  }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g = g.toNonIndexed();
  g.computeVertexNormals();
  return mesh(g, material);
}

function tower(centre, base) {
  const g = new THREE.Group();
  const axis = v3(base.tx, 0, base.tz);
  const side = v3(-base.tz, 0, base.tx);
  const p = (along, y, across) => v3(base.x, y, base.z).addScaledVector(axis, along).addScaledVector(side, across);
  const concrete = M.concrete.clone();
  concrete.side = THREE.DoubleSide;
  gradientGlow(concrete, 0.72);
  const edge = gradientGlow(M.fascia.clone(), 1.5);   // the raised ribs carry the light lines up the legs

  const legs = [1, -1].map((s) => new THREE.CatmullRomCurve3([
    p(-3, -4, s * 19.6), p(-0.5, 13, s * 18.8), p(7, 45, s * 14.2), p(17.5, 80, s * 7.4), p(27.6, 107, s * 3.5),
  ]));
  for (const curve of legs) g.add(loft(curve, axis, side, (t) => [9 - t * 4.2, 4.6 - t * 1.9], concrete));
  // raised ribs down both faces, the pour joints, and a door at deck level
  const ribs = [], joints = [];
  legs.forEach((curve) => {
    const size = (t) => [9 - t * 4.2, 4.6 - t * 1.9];
    const point = (t, u, w) => {
      const [a, b] = size(t);
      return curve.getPoint(t).addScaledVector(axis, (u * a) / 2).addScaledVector(side, (w * b) / 2);
    };
    for (const u of [-1.012, 1.012]) {
      for (const w of [-0.34, 0.34]) ribs.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => point(i / 39, u, w))), 80, 0.13, 6));
    }
    const loop = [[-1, -0.7], [-0.7, -1], [0.7, -1], [1, -0.7], [1, 0.7], [0.7, 1], [-0.7, 1], [-1, 0.7]];
    for (let t = 0.16; t < 0.97; t += 0.036) {
      loop.forEach(([u, w], i) => {
        const [x, z] = loop[(i + 1) % loop.length];
        joints.push({ a: point(t, u * 1.006, w * 1.006), b: point(t, x * 1.006, z * 1.006), w: 0.07 });
      });
    }
  });
  g.add(mesh(mergeGeometries(ribs), edge), beams(joints, M.sleeve, { cast: false }));

  // the two legs close into one pointed head
  const headPts = [];
  for (let k = 0; k <= 24; k++) { const th = (k / 24) * Math.PI, up = Math.sin(th) * 6.2; headPts.push(p(27.6 + up * 0.38, 107 + up, Math.cos(th) * 3.5)); }
  const head = new THREE.CatmullRomCurve3([p(27.2, 106, 3.5), ...headPts, p(27.2, 106, -3.5)]);
  const inPlane = (t, tan) => new THREE.Vector3().crossVectors(tan, axis).normalize();
  g.add(loft(head, axis, inPlane, () => [4.85, 2.7], concrete, 48));

  // footing in the river
  const works = [
    soft(15, 4.5, 48, 1.4, 0xbdb5a3, 0, -1.3, 0), soft(17, 1.2, 50, 0.5, 0x8f887a, 0, -3.1, 0),
    box(15.06, 0.5, 47.5, 0x7d786a, 0, -2.2, 0), // the stain at the water line
  ];
  const pile = (x, z) => {
    works.push(cyl(0.45, 0.45, 5.4, 0xd9b52c, x, -1.9, z, 12), cyl(0.5, 0.5, 0.2, 0x2a2c30, x, 0.86, z, 12));
    for (const y of [-1.7, -0.9, -0.1]) works.push(paint(new THREE.TorusGeometry(0.52, 0.16, 8, 18).rotateX(Math.PI / 2).translate(x, y, z), 0x1c1d20));
  };
  for (let z = -21; z <= 21; z += 7) for (const x of [-8.7, 8.7]) pile(x, z);
  for (const x of [-4.5, 0, 4.5]) for (const z of [-25.4, 25.4]) pile(x, z);
  for (const z of [-23, 23]) {
    for (const x of [-6, 6]) works.push(cyl(0.07, 0.07, 1.3, 0x8d939a, x, 1.6, z, 8), orb(0.2, 0.22, 0.2, x < 0 ? 0xe03126 : 0x2fbf5a, x, 2.35, z, 10));
    for (let x = -6; x <= 6; x += 1.5) works.push(cyl(0.04, 0.04, 1, 0x9aa2a8, x, 1.45, z, 6));
    works.push(box(12, 0.07, 0.07, 0x9aa2a8, 0, 1.95, z));
  }
  const cap = mesh(merge(works));
  cap.position.set(base.x, 0, base.z);
  cap.rotation.y = Math.atan2(base.tx, base.tz);
  cap.position.addScaledVector(axis, -2.5);
  g.add(cap);

  const wires = [], sleeves = [], anchors = [];
  const onDeck = (s) => centre.reduce((a, b) => (Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a));
  legs.forEach((curve, k) => {
    const sign = k === 0 ? 1 : -1;
    const fan = (count, from, gap, dir) => {
      for (let n = 0; n < count; n++) {
        const top = curve.getPoint(0.6 + (n / (count - 1)) * 0.37);
        const c = onDeck(base.s + dir * (from + n * gap));
        const end = at(c, sign * 13.1, 0.35);
        wires.push({ a: end, b: top, w: 0.3 });
        const d = top.clone().sub(end).normalize();
        sleeves.push({ a: end, b: end.clone().addScaledVector(d, 2.4), w: 0.55 });
        anchors.push({ x: end.x, y: end.y, z: end.z, ry: Math.atan2(c.tx, c.tz) });
        for (const k of [2.4, 3.1]) sleeves.push({ a: end.clone().addScaledVector(d, k), b: end.clone().addScaledVector(d, k + 0.22), w: 0.72 });
        sleeves.push({ a: top.clone().addScaledVector(d, -5.2), b: top.clone().addScaledVector(d, -0.8), w: 0.62 });
      }
    };
    fan(18, 26, 10.6, -1); // long fan over the river toward District 1
    fan(10, 28, 8, 1);     // short fan toward Thủ Thiêm
  });
  g.add(beams(wires, M.cable, { round: true }), beams(sleeves, M.sleeve, { round: true, seg: 18 }));
  g.add(instances(new THREE.BoxGeometry(0.9, 0.7, 1.8), M.fascia, anchors));

  // red aircraft light on the tip
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), new THREE.MeshStandardMaterial({ color: 0xff3a2a, emissive: 0xff2a1a, emissiveIntensity: 2 }));
  tip.position.copy(p(27.6 + 7.6 * 0.38, 107 + 7.6, 0));
  g.add(tip);
  return g;
}

function resample(pts, step) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / step));
    for (let k = 1; k <= n; k++) out.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  return out;
}

function nearestOnLine([px, pz], line) {
  let best = null, bd = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i];
    const dx = bx - ax, dz = bz - az;
    const t = THREE.MathUtils.clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    const x = ax + dx * t, z = az + dz * t, d = (px - x) ** 2 + (pz - z) ** 2;
    if (d < bd) { bd = d; best = [x, z]; }
  }
  return best;
}
