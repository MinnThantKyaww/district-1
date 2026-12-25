// The ground under the Ba Son bridge on the Thu Thiem side: it was one bare sheet of gravel. Now a sports yard between the piers:
// a blue basketball court, bold diagonal colour that runs across the floor and up the piers, long timber benches, table tennis,
// exercise bars, chess tables, and kerbed beds along both sides. After photos of courts built under viaducts (Bing Images: the
// Caulfield to Dandenong rail viaduct courts on aptasiapacific.com.au, Underpass Park in Toronto). No photo of this spot showed a
// court: the layout, the pattern and the murals are my own design.
// Local frame: +x along the deck away from the river, +z toward the D-Joy square; the origin is midway between the two rows of piers.
import * as THREE from 'three';
import { v3, box, cyl, rod, ball, merge, mesh, instances, paint, canvasTexture, rng, inside } from './kit.js';
import { MAT } from './materials.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { turf, coping, beds, CORAL, WHITE, MAGENTA, GOLD } from './underBridge.js';
import { SEATS } from './riverPark.js';
import { inLot, inPads, inDjoy, inCrescent, TENTS, CASTLE, SUNDAY } from './layout.js';
import { lookFor, childLook } from './people.js';
import { surfaced } from './textures.js';
import { scooter, stepBike } from './streetbikes.js';
import { parkedBikes } from './parking.js';

const X0 = 207.75, Z0 = 125.4, RY = -0.5187, C = Math.cos(RY), S = Math.sin(RY), PIER = 24.5, LEG = 8;
const toWorld = (x, z) => [X0 + x * C + z * S, Z0 - x * S + z * C];
const toLocal = (X, Z) => { const a = X - X0, b = Z - Z0; return [a * C - b * S, a * S + b * C]; };
const FLOOR = { x0: -37, x1: 50, z0: -10.6, z1: 10.6 }, FY = 0.125, CY = 0.15, BED = 0.13;
const PLOTS = [
  [[-37, 13], [-13, 13], [-13, 23.5], [-24, 26], [-37, 23]],
  [[-5, 13], [28, 13], [28, 18.4], [-5, 18.4]],
  [[32, 13], [56, 13], [56, 26], [32, 28]],
  [[60, 13], [84, 13], [84, 24], [60, 26]],
];
const NORTH = [[-33, -14.6], [46, -14.6], [46, -11.6], [-33, -11.6]];
const inBeds = (x, z, pad = 0) => PLOTS.some((p) => inside(p, x, z) && (!pad || [[pad, 0], [-pad, 0], [0, pad], [0, -pad]].every(([a, b]) => inside(p, x + a, z + b))));
// for the tree belt in bank.js: loose flowers and bushes on the square's side of the deck may only grow inside a kerbed bed
export const plantable = (X, Z) => { const [x, z] = toLocal(X, Z); return z < 0 || x < -40 || x > 88 || inBeds(x, z, 0.5); };
export const needsPit = (X, Z) => { const [x, z] = toLocal(X, Z); return z > 0 && x > -40 && x < 88 && !inBeds(x, z, 0.3); };
// no loose stones, leaves or weeds on the painted floor or in the beds (sandwork.js)
export const onDeckYard = (X, Z) => { const [x, z] = toLocal(X, Z); return x > -41 && x < 90 && Math.abs(z) < 13.2 || inBeds(x, z); };
// for carpet.js: lawn height in the beds, false on the painted floor, null elsewhere
export function deckLawn(X, Z) {
  const [x, z] = toLocal(X, Z);
  if (x < -40 || x > 90 || z < -16 || z > 30) return null;
  if (x > -40 && x < 90 && z > -11.4 && z < 13) return false;
  return inBeds(x, z, 0.3) ? BED : null;
}

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, ...o });
const flat = (l) => merge(l.map((q) => { const g = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; }));
const NAVY = '#22315f', BLUE = '#2f74c0', SKY = '#58a9dc', ORANGE = '#e8743c', RED = '#cc4531', SUN = '#f3b941', TEAL = '#1f7f7c', CREAM = '#f4ead6';

// ---- the floor: slanted bands of colour over a warm grey, with small plus and dot marks ----
function floor() {
  const P = 24, W = (FLOOR.x1 - FLOOR.x0) * P, H = (FLOOR.z1 - FLOOR.z0) * P, r = rng(8801);
  const map = canvasTexture(W, H, (c) => {
    c.setTransform(P, 0, 0, P, -FLOOR.x0 * P, -FLOOR.z0 * P);
    c.fillStyle = '#b9b2a6'; c.fillRect(FLOOR.x0, FLOOR.z0, 90, 22);
    const band = (a, b, lean, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(a - lean, FLOOR.z0); c.lineTo(b - lean, FLOOR.z0); c.lineTo(b + lean, FLOOR.z1); c.lineTo(a + lean, FLOOR.z1); c.closePath(); c.fill(); };
    for (const [a, b, l, col] of [[-44, -39, 5, SKY], [-39, -35, 5, RED], [-35, -30, 5, TEAL], [-30, -26, 5, SUN], [-26, -20.5, 5, ORANGE], [-20.5, -17, 4, NAVY], [-17, 17, 0, SKY], [16, 21, -5, NAVY], [21, 27, -5, RED], [27, 31, -5, SUN], [31, 40, -4, TEAL], [40, 43, -4, CREAM], [43, 46, -4, ORANGE], [46, 50, -4, NAVY], [50, 56, -4, SKY]]) band(a, b, l, col);
    c.lineWidth = 0.09; c.lineCap = 'round';
    for (let i = 0; i < 90; i++) { const x = r.range(FLOOR.x0, FLOOR.x1), z = r.range(FLOOR.z0, FLOOR.z1); c.strokeStyle = c.fillStyle = r.pick([CREAM, SUN, NAVY, SKY]); if (r() < 0.5) { c.beginPath(); c.moveTo(x - 0.22, z); c.lineTo(x + 0.22, z); c.moveTo(x, z - 0.22); c.lineTo(x, z + 0.22); c.stroke(); } else { c.beginPath(); c.arc(x, z, 0.16, 0, 7); c.fill(); } }
    c.strokeStyle = CREAM; c.lineWidth = 0.14; c.strokeRect(FLOOR.x0 + 0.1, FLOOR.z0 + 0.1, FLOOR.x1 - FLOOR.x0 - 0.2, FLOOR.z1 - FLOOR.z0 - 0.2);
    for (let i = 0; i < 30000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(20,25,35,0.1)'; c.fillRect(r.range(FLOOR.x0, FLOOR.x1), r.range(FLOOR.z0, FLOOR.z1), 0.06, 0.06); }
  }, { repeat: false });
  map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(FLOOR.x1 - FLOOR.x0, FLOOR.z1 - FLOOR.z0).rotateX(-Math.PI / 2).translate((FLOOR.x0 + FLOOR.x1) / 2, FY, 0), new THREE.MeshStandardMaterial({ map, roughness: 0.9 }));
  m.receiveShadow = true; return m;
}
function court() {
  const P = 56, HX = 13, HZ = 7, r = rng(8802);
  const map = canvasTexture(HX * 2 * P, HZ * 2 * P, (c) => {
    c.setTransform(P, 0, 0, P, HX * P, HZ * P);
    c.fillStyle = NAVY; c.fillRect(-HX, -HZ, 2 * HX, 2 * HZ); c.fillStyle = BLUE; c.fillRect(-12, -6.2, 24, 12.4);
    c.save(); c.beginPath(); c.rect(-12, -6.2, 24, 12.4); c.clip(); c.fillStyle = 'rgba(88,169,220,0.55)';
    for (const o of [-9, -1, 7]) { c.beginPath(); c.moveTo(o - 3, -6.2); c.lineTo(o + 0.4, -6.2); c.lineTo(o + 5, 6.2); c.lineTo(o + 1.6, 6.2); c.closePath(); c.fill(); } c.restore();
    c.lineWidth = 0.07; c.strokeStyle = CREAM;
    c.fillStyle = ORANGE; c.beginPath(); c.arc(0, 0, 1.6, 0, 7); c.fill(); c.stroke();
    for (const s of [-1, 1]) {
      c.fillStyle = NAVY; c.beginPath(); c.arc(s * 7.4, 0, 1.6, 0, 7); c.fill(); c.stroke(); c.fillStyle = ORANGE; c.fillRect(s > 0 ? 7.4 : -12, -2.1, 4.6, 4.2); c.strokeRect(s > 0 ? 7.4 : -12, -2.1, 4.6, 4.2);
      c.beginPath(); c.moveTo(s * 12, -5.6); c.lineTo(s * 10.4, -5.6); c.arc(s * 10.4, 0, 5.6, -Math.PI / 2, Math.PI / 2, s > 0); c.lineTo(s * 12, 5.6); c.stroke();
    }
    c.beginPath(); c.moveTo(0, -6.2); c.lineTo(0, 6.2); c.stroke(); c.strokeRect(-12, -6.2, 24, 12.4);
    for (let i = 0; i < 26000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(15,20,40,0.1)'; c.fillRect(r.range(-HX, HX), r.range(-HZ, HZ), 0.03, 0.03); }
  }, { repeat: false });
  map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2).rotateX(-Math.PI / 2).translate(0, CY, 0), new THREE.MeshStandardMaterial({ map, roughness: 0.85 }));
  m.receiveShadow = true; return m;
}

// ---- the piers, painted to 3.6 m with the same slanted bands ----
function painted() {
  const map = canvasTexture(1024, 384, (c, W, H) => {
    const cols = [NAVY, ORANGE, SKY, RED, SUN, BLUE, NAVY, TEAL]; c.fillStyle = NAVY; c.fillRect(0, 0, W, H);
    cols.forEach((col, i) => { const w = W / cols.length; for (const o of [-W, 0, W]) { c.fillStyle = col; c.beginPath(); c.moveTo(o + i * w, 0); c.lineTo(o + (i + 1) * w + 1, 0); c.lineTo(o + (i + 1) * w + 170 * (i % 2 ? 1 : 0.6), H); c.lineTo(o + i * w + 170 * (i % 2 ? 0.6 : 1), H); c.closePath(); c.fill(); } });
    c.fillStyle = CREAM; c.fillRect(0, 0, W, 9);
  });
  const geos = [], hx = 1.3, hz = 1.57, k = 0.5, ring = [];
  for (const [cx, cz, a0] of [[hx - k, hz - k, 0], [-hx + k, hz - k, 1], [-hx + k, -hz + k, 2], [hx - k, -hz + k, 3]]) for (let i = 0; i <= 6; i++) { const a = (a0 + i / 6) * Math.PI / 2; ring.push([cx + Math.cos(a) * k, cz + Math.sin(a) * k]); }
  ring.push(ring[0]);
  let P = 0; const run = ring.map((p, i) => (i ? P += Math.hypot(p[0] - ring[i - 1][0], p[1] - ring[i - 1][1]) : 0));
  for (const px of [-PIER, PIER]) for (const pz of [-LEG, LEG]) {
    const pos = [], uv = [], idx = [], n = ring.length;
    ring.forEach(([x, z], i) => { pos.push(px + x, 0.05, pz + z, px + x, 3.6, pz + z); uv.push(run[i] / P, 0, run[i] / P, 1); if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); geos.push(g);
  }
  const m = new THREE.Mesh(merge(geos), new THREE.MeshStandardMaterial({ map, roughness: 0.75, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; return m;
}

// ---- the furniture ----
const tube = (pts, r, col, n = 26) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => v3(...p))), n, r, 8), col);
function hoop(s, steel, white, red) {
  const X = (d) => s * d, DARK = 0x23272e;                                      // d: distance from the middle of the court
  for (const o of [-1, 1]) steel.push(tube([[X(14.3), CY, o * 1.25], [X(14.35), 1.7, o * 1.1], [X(13.7), 3.1, o * 0.75], [X(12.3), 3.75, o * 0.42], [X(11.05), 3.62, o * 0.36]], 0.07, DARK), cyl(0.17, 0.19, 0.05, DARK, X(14.3), CY + 0.03, o * 1.25, 14));
  for (const [x, y, z] of [[14.36, 1.2, 1.16], [14.1, 2.5, 0.92], [13.0, 3.5, 0.58]]) steel.push(rod(v3(X(x), y, -z), v3(X(x), y, z), 0.035, 0.035, DARK, 8));
  white.push(box(0.05, 1.05, 1.8, 0xf6f5f0, X(10.95), 3.45, 0));
  for (const [y, z, h, w] of [[3.96, 0, 0.06, 1.86], [2.94, 0, 0.06, 1.86], [3.45, 0.9, 1.05, 0.06], [3.45, -0.9, 1.05, 0.06], [3.5, 0.29, 0.45, 0.045], [3.5, -0.29, 0.45, 0.045], [3.72, 0, 0.045, 0.62], [3.28, 0, 0.045, 0.62]]) red.push(box(0.075, h, w, 0xd84a2f, X(10.94), y, z));
  red.push(paint(new THREE.TorusGeometry(0.23, 0.018, 8, 28).rotateX(Math.PI / 2).translate(X(10.6), 3.05, 0), 0xe8602c), box(0.14, 0.05, 0.1, 0xe8602c, X(10.86), 3.05, 0));
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, b = a + Math.PI / 6, c2 = b + Math.PI / 6; for (const e of [1, -1]) white.push(rod(v3(X(10.6) + Math.cos(a * e) * 0.22, 3.04, Math.sin(a * e) * 0.22), v3(X(10.6) + Math.cos(b * e) * 0.16, 2.82, Math.sin(b * e) * 0.16), 0.007, 0.007, 0xf4f1e8, 4), rod(v3(X(10.6) + Math.cos(b * e) * 0.16, 2.82, Math.sin(b * e) * 0.16), v3(X(10.6) + Math.cos(c2 * e) * 0.12, 2.6, Math.sin(c2 * e) * 0.12), 0.007, 0.007, 0xf4f1e8, 4)); }
}
function longBench(x, z, L, face, wood, steel) {                                 // slatted seat and back, one leg frame every 2 m
  for (let k = 0; k < 5; k++) wood.push(box(L, 0.05, 0.085, k % 2 ? 0xb47a45 : 0xa66d3b, x, 0.58, z + (k - 2) * 0.1));
  for (let k = 0; k < 3; k++) wood.push(box(L, 0.1, 0.04, 0xad7341, x, 0.74 + k * 0.13, z - face * (0.27 + k * 0.03)));
  for (let o = -L / 2 + 0.3; o <= L / 2 - 0.2; o += (L - 0.6) / Math.round((L - 0.6) / 2)) steel.push(box(0.06, 0.44, 0.07, 0x2c3036, x + o, 0.34, z + face * 0.17), box(0.06, 0.95, 0.07, 0x2c3036, x + o, 0.6, z - face * 0.3), box(0.06, 0.05, 0.54, 0x2c3036, x + o, 0.53, z - face * 0.04));
}
function pingPong(x, z, steel, white, blue) {                                   // long side along x
  blue.push(box(2.74, 0.06, 1.52, 0x2262a8, x, 0.86, z)); white.push(box(2.74, 0.006, 0.03, 0xffffff, x, 0.894, z), ...[-0.745, 0.745].map((o) => box(2.74, 0.006, 0.03, 0xffffff, x, 0.894, z + o)), ...[-1.355, 1.355].map((o) => box(0.03, 0.006, 1.52, 0xffffff, x + o, 0.894, z)));
  steel.push(box(0.03, 0.15, 1.72, 0x2b2f36, x, 0.97, z)); white.push(box(0.035, 0.02, 1.74, 0xffffff, x, 1.05, z));
  for (const o of [-0.9, 0.9]) steel.push(box(0.12, 0.7, 1.0, 0x8d9299, x + o, 0.48, z), box(0.5, 0.04, 1.1, 0x7a7f86, x + o, 0.15, z));
}

// ---- the motorbike park where the deck comes down low: a painted floor with lanes and arrows, a mural along both side walls, lamps and beams
// under the deck, a timber screen with a flower bed at the end, and an attendant's kiosk. Rebuilt from the published site on 2026-12-24. ----
// deckY(x): the underside of the deck
const deckY = (e) => 4.5 - 0.078 * (e - 60);
const SIDES = [[1, (e) => 11.37 - 0.0132 * (e - 64)], [-1, (e) => -13.22 - 0.0164 * (e - 64)]];
function bayFloor() {
  let e = -11.6, t = 10.4, n = rng(8811), r = canvasTexture(1240, 880, (r) => {
    r.setTransform(40, 0, 0, 40, -2e3, 464);
    r.fillStyle = '#b9b2a6';
    r.fillRect(50, e, 31, 22);
    for (let [e, t] of [[-6.4, TEAL], [-1, NAVY], [5.6, ORANGE]]) { r.fillStyle = t; r.fillRect(53.6, e - 1.15, 17.8, 2.3); }
    for (let [e, t] of [[-3.7, 1], [2.3, -1]]) {
      r.strokeStyle = CREAM;
      r.lineWidth = 0.09;
      r.setLineDash([1.2, 0.8]);
      r.beginPath();
      r.moveTo(51, e);
      r.lineTo(73, e);
      r.stroke();
      r.setLineDash([]);
      r.fillStyle = CREAM;
      for (let n of [55, 62, 69]) {
        r.beginPath();
        r.moveTo(n + t * 0.9, e);
        r.lineTo(n, e - 0.55);
        r.lineTo(n, e - 0.18);
        r.lineTo(n - t * 1.1, e - 0.18);
        r.lineTo(n - t * 1.1, e + 0.18);
        r.lineTo(n, e + 0.18);
        r.lineTo(n, e + 0.55);
        r.closePath();
        r.fill();
      }
    }
    for (let [n, i, a] of [[74, 76, SUN], [76, 78.4, SKY], [78.4, 81, NAVY]]) {
      r.fillStyle = a;
      r.beginPath();
      r.moveTo(n - 1, e);
      r.lineTo(i - 1, e);
      r.lineTo(i + 1, t);
      r.lineTo(n + 1, t);
      r.closePath();
      r.fill();
    }
    for (let i = 0; i < 24e3; i++) {
      r.fillStyle = n() < 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(20,25,35,0.1)';
      r.fillRect(n.range(50, 81), n.range(e, t), 0.05, 0.05);
    }
  }, { repeat: false });
  r.anisotropy = 8;
  let i = new THREE.Mesh(new THREE.PlaneGeometry(31, 22).rotateX(-Math.PI / 2).translate(65.5, 0.112, -0.6), new THREE.MeshStandardMaterial({
    map: r,
    roughness: 0.88
  }));
  i.receiveShadow = true;
  return i;
}
function mural() {
  let e = 0.82, t = canvasTexture(2048, 384, (e, t, n) => {
    let r = rng(8812), i = e.createLinearGradient(0, 0, 0, n);
    i.addColorStop(0, '#f6c66a');
    i.addColorStop(1, '#ef8f5b');
    e.fillStyle = i;
    e.fillRect(0, 0, t, n);
    e.fillStyle = CREAM;
    e.beginPath();
    e.arc(t * 0.3, n * 0.5, 74, 0, 7);
    e.fill();
    [[0.42, 26, SKY], [0.54, 30, BLUE], [0.66, 24, TEAL], [0.78, 20, NAVY]].forEach(([r, i, a], o) => {
      let s = (e) => n * r + Math.sin(e / (120 + o * 34) + o * 1.7) * i + Math.sin(e / 57 + o) * i * 0.35;
      e.fillStyle = a;
      e.beginPath();
      e.moveTo(0, n);
      for (let n = 0; n <= t; n += 8) e.lineTo(n, s(n));
      e.lineTo(t, n);
      e.fill();
      e.strokeStyle = 'rgba(244,234,214,0.75)';
      e.lineWidth = 4;
      e.beginPath();
      for (let n = 0; n <= t; n += 8) e.lineTo(n, s(n) + 12);
      e.stroke();
    });
    for (let t = 0; t < 9; t++) {
      let i = 90 + t * 225 + r() * 60, a = n * (0.84 + r() * 0.06);
      for (let t of [-1.05, -0.55, 0, 0.55, 1.05]) {
        e.save();
        e.translate(i, a);
        e.rotate(t);
        e.fillStyle = Math.abs(t) > 0.8 ? '#e98aa8' : '#f7c3d2';
        e.beginPath();
        e.ellipse(0, -20, 8, 22, 0, 0, 7);
        e.fill();
        e.restore();
      }
    }
  }, { repeat: false }), n = new THREE.Mesh(merge(SIDES.map(([, t]) => {
    let n = [], r = [], i = [];
    for (let a = 0; a <= 10; a++) {
      let o = 64.2 + 19.8 * a / 10, s = deckY(o) - 0.32;
      n.push(o, e, t(o), o, s, t(o));
      r.push(a / 10, 0, a / 10, (s - e) / 3.4);
      if (a < 10) { i.push(a * 2, a * 2 + 1, a * 2 + 2, a * 2 + 1, a * 2 + 3, a * 2 + 2); }
    }
    let a = new THREE.BufferGeometry();
    a.setAttribute('position', new THREE.Float32BufferAttribute(n, 3));
    a.setAttribute('uv', new THREE.Float32BufferAttribute(r, 2));
    a.setIndex(i);
    a.computeVertexNormals();
    return a;
  })), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, side: 2 }));
  n.receiveShadow = true;
  return n;
}
const END_BED = [[82, -11.4], [84.2, -11.4], [84.2, 10.1], [82, 10.1]];
function bikePark(e, { steel: t, wood: n, white: r, red: i, blue: a, stone: o }) {
  let s = [], c = [];
  e.add(bayFloor(), mural());
  for (let e = 65; e < 84; e += 3) {
    let n = deckY(e);
    t.push(box(0.3, 0.22, 24, 0xe9e0cd, e, n - 0.12, -0.95));
    for (let t of [-9.4, -3.7, 2.3, 7.6]) s.push(box(0.09, 0.03, 2.2, 0xfff3dc, e, n - 0.245, t));
  }
  for (let [e, t] of SIDES) {
    let n = -e * 0.03;
    for (let [e, i] of [[64.2, 74.1], [74.1, 84]]) {
      let a = (e + i) / 2, o = i - e + 0.05, s = Math.atan2(t(e) - t(i), i - e);
      r.push(box(o, 0.08, 0.08, 0xf4ead6, a, 0.82, t(a) + n, s), box(o, 0.08, 0.08, 0xf4ead6, a, deckY(a) - 0.32, t(a) + n, s, 0, -0.078));
    }
    r.push(box(0.08, deckY(64.2) - 1.1, 0.08, 0xf4ead6, 64.2, (deckY(64.2) + 0.5) / 2, t(64.2) + n));
  }
  e.add(turf(END_BED, 0.3), beds(END_BED, 0.3, { seed: 46, colours: [WHITE, CORAL], belt: 1.2, rim: 0.5 }));
  coping(END_BED, 0.3, o);
  let l = deckY(84.6) - 0.1;
  for (let e = -13.2; e < 10.9; e += 0.24) n.push(box(0.05, l - 0.1, 0.13, Math.round(e * 100) % 3 ? 0xa66d3b : 0xb47a45, 84.6, (l + 0.1) / 2, e));
  for (let e of [0.5, 1.9]) t.push(box(0.06, 0.08, 24.1, 0x2c3036, 84.67, e, -1.15));
  s.push(box(0.06, 0.04, 20, 0xfff3dc, 84.36, 0.46, -0.65));
  let u = 51.7, d = -9.1;
  t.push(box(2.3, 0.12, 2, 0x2c3036, u, 0.17, d), box(2.5, 0.1, 2.2, 0x22315f, u, 2.72, d));
  c.push(box(1.5, 1, 0.04, 0xb08a5c, u, 1.65, -8.24));
  for (let e = 0; e < 13; e++) {
    let t = 0.3 + e * 0.19;
    if (e < 5 || e > 10) n.push(box(2, 0.17, 0.06, e % 2 ? 0xb47a45 : 0xa66d3b, u, t, -8.25));
    else for (let r of [-1, 1]) n.push(box(0.25, 0.17, 0.06, e % 2 ? 0xb47a45 : 0xa66d3b, u + r * 0.875, t, -8.25));
    for (let r of [-1, 1]) n.push(box(0.06, 0.17, 1.7, e % 2 ? 0xb47a45 : 0xa66d3b, u + r * 1, t, d));
    n.push(box(2, 0.17, 0.06, e % 2 ? 0xb47a45 : 0xa66d3b, u, t, -9.95));
  }
  n.push(box(1.8, 0.06, 0.4, 0x8a5a30, u, 1.14, -8.08));
  for (let e = 0; e < 8; e++) (e % 2 ? r : i).push(box(0.275, 0.03, 0.85, e % 2 ? 0xf4ead6 : 0xe8743c, 50.74 + e * 0.275, 2.42, -7.86, 0, 0.32));
  s.push(box(1.4, 0.04, 0.06, 0xfff3dc, u, 2.2, -8.2));
  for (let e of [-1, 1]) t.push(box(0.04, 1, 0.05, 0xd9dde1, u + e * 0.25, 1.65, -8.21));
  [0xe8743c, 0xf3b941, 0x2f74c0, 0xcc4531, 0x1f7f7c, 0xf4ead6].forEach((e, n) => t.push(box(0.13, 0.17, 0.02, e, 51.12 + n * 0.232, 1.32, -8.21)));
  a.push(box(0.5, 0.5, 0.05, 0x1f5fae, u, 3.05, -8.2));
  r.push(box(0.06, 0.32, 0.02, 0xffffff, 51.61, 3.05, -8.165), box(0.17, 0.05, 0.02, 0xffffff, u, 3.18, -8.165), box(0.17, 0.05, 0.02, 0xffffff, u, 3.05, -8.165), box(0.05, 0.17, 0.02, 0xffffff, 51.78, 3.115, -8.165));
  e.add(mesh(flat(s), glowAtNight(std({ roughness: 0.4 }), 0xffe3b4, 0.9), false), mesh(flat(c), glowAtNight(std({ roughness: 0.5 }), 0xffc27a, 0.6), false));
}
export function deckYard() {
  const g = new THREE.Group(), steel = [], wood = [], white = [], red = [], blue = [], lampGlow = [], stone = [], pools = [];
  g.name = 'deckYard'; g.position.set(X0, 0, Z0); g.rotation.y = RY;
  g.add(floor(), court(), painted());
  for (const s of [-1, 1]) { hoop(s, steel, white, red); longBench(0, s * 8.7, 15, -s, wood, steel); }
  pingPong(-31.5, -4.2, steel, white, blue); pingPong(-31.5, 4.2, steel, white, blue);
  // exercise bars: three heights, a pair of rings, parallel bars
  for (const [x, h] of [[30, 2.5], [32, 2.2], [34, 1.8], [36, 1.8]]) steel.push(cyl(0.055, 0.055, h, 0xe8a43a, x, FY + h / 2, -6, 14), cyl(0.12, 0.12, 0.04, 0x2c3036, x, FY + 0.03, -6, 14));
  for (const [a, b, h] of [[30, 32, 2.12], [32, 34, 1.74], [34, 36, 1.74]]) steel.push(rod(v3(a, FY + h, -6), v3(b, FY + h, -6), 0.024, 0.024, 0xd9dde1, 10));
  for (const x of [30.7, 31.3]) { steel.push(rod(v3(x, FY + 2.12, -6), v3(x, 1.75, -6), 0.012, 0.012, 0x2c3036, 5)); red.push(paint(new THREE.TorusGeometry(0.11, 0.016, 8, 22).translate(x, 1.64, -6), 0xf3b941)); }
  for (const z of [-3.2, -2.6]) { for (const x of [31, 33]) steel.push(cyl(0.045, 0.045, 1.25, 0xe8a43a, x, FY + 0.62, z, 12)); steel.push(rod(v3(30.8, FY + 1.25, z), v3(33.2, FY + 1.25, z), 0.026, 0.026, 0xd9dde1, 10)); }
  // chess tables with four round stools each
  for (const [x, z] of [[30.5, 5], [35.2, 6.4], [40, 5]]) {
    stone.push(cyl(0.16, 0.24, 0.68, 0xb9b2a4, x, FY + 0.34, z, 20), cyl(0.55, 0.55, 0.07, 0xd8d1c2, x, FY + 0.72, z, 36));
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) (((i + j) % 2) ? white : steel).push(box(0.08, 0.006, 0.08, (i + j) % 2 ? 0xf4ead6 : 0x33302c, x + (i - 3.5) * 0.08, FY + 0.76, z + (j - 3.5) * 0.08));
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; stone.push(cyl(0.2, 0.16, 0.44, k % 2 ? 0xe8743c : 0x2f74c0, x + Math.cos(a) * 1.0, FY + 0.22, z + Math.sin(a) * 1.0, 20)); }
  }
  yardThings(steel, wood, white, red, blue, stone);
  // slim lamp posts at the corners of the court and the ends of the yard
  for (const [x, z, s] of [[-15.4, -9.4, 1], [15.4, -9.4, 1], [-15.4, 9.4, -1], [15.4, 9.4, -1], [-34.5, 9.2, -1], [34, -9.2, 1], [45, 8.8, -1]]) {
    steel.push(cyl(0.06, 0.085, 5.2, 0x2c3036, x, FY + 2.6, z, 14), cyl(0.18, 0.2, 0.1, 0x2c3036, x, FY + 0.05, z, 16), box(0.07, 0.07, 1.5, 0x2c3036, x, 5.32, z + s * 0.65), box(0.3, 0.07, 0.7, 0x2c3036, x, 5.3, z + s * 1.25));
    lampGlow.push(box(0.24, 0.02, 0.6, 0xfff3dc, x, 5.255, z + s * 1.25)); pools.push({ x, y: CY + 0.03, z: z + s * 3, r: 8.5, hy: 5, halo: 0.25 });
  }
  // paving round the painted floor, and a motorbike park where the deck comes down low: bays in white, a yellow kerb, a sign
  const pave = [[-40, 60, 10.4, 13.1], [-40, -36.9, -11.5, 10.5], [-37, 50, -11.6, -10.4], [81, 90, -11.6, 10.4], [62, 90, -13.3, -11.6], [60, 90, 10.4, 11.3]].map(([a, b, c, d]) => paint(new THREE.PlaneGeometry(b - a, d - c).rotateX(-Math.PI / 2).translate((a + b) / 2, 0.112, (c + d) / 2), 0xcdbfa9));
  g.add(mesh(merge(pave), surfaced(std({ roughness: 0.86 }), 'paver'), false));
  bikePark(g, { steel, wood, white, red, blue, stone });
  const spots = [], r = rng(8803);
  for (const [z, f] of [[-6.4, 0], [-1.0, Math.PI], [5.6, 0]]) {
    for (let k = 0; k <= 20; k++) { white.push(box(0.06, 0.008, 1.9, 0xf4f1e8, 54 + k * 0.85, 0.122, z)); if (k < 20 && r() < 0.62) spots.push({ x: 54.42 + k * 0.85, y: 0.115, z, ry: f }); }
    white.push(box(17.06, 0.008, 0.06, 0xf4f1e8, 62.5, 0.122, z + (f ? 0.95 : -0.95)));
  }
  g.add(parkedBikes([scooter(), stepBike()], spots, [0xb3202a, 0x23262b, 0xe9e7e0, 0x2f5f9e, 0x5c6670, 0x8a2f2a, 0x2e7d62], r));
  steel.push(cyl(0.045, 0.045, 2.6, 0x8d9299, 53, 1.4, 9.4, 12)); blue.push(box(0.75, 0.95, 0.05, 0x1f5fae, 53, 2.4, 9.44)); white.push(box(0.09, 0.55, 0.02, 0xffffff, 52.85, 2.4, 9.475), box(0.28, 0.09, 0.02, 0xffffff, 52.98, 2.63, 9.475), box(0.28, 0.09, 0.02, 0xffffff, 52.98, 2.38, 9.475), box(0.09, 0.3, 0.02, 0xffffff, 53.13, 2.5, 9.475));
  // floodlights clipped under the deck girders wash the court, the tables and the bikes after dark
  for (const [x, z, R] of [[-8, -3, 9], [0, 3, 9], [8, -3, 9], [-8, 4, 8], [8, 4, 8], [-31, 0, 9], [31, 1, 8], [40, 2, 8], [57, 2, 8], [67, 0, 8], [75, 2, 7]]) pools.push({ x, y: CY + 0.03, z, r: R, hy: 5, halo: 0.01 });
  // two balls left by the benches
  const b0 = gameBall(); g.add(b0); const game = rally(); g.add(game); g.userData.move = () => { b0.userData.move(); game.userData.move(); };
  for (const [x, z] of [[-3.2, 7.6]]) red.push(ball(0.12, 0xe07a34, x, CY + 0.12, z, 2));
  // kerbed beds: low lawn under the tree belt on the square's side, a flower strip along the far side
  PLOTS.forEach((p, i) => { g.add(turf(p, BED), beds(p, BED, { seed: 31 + i, colours: [[CORAL, WHITE, GOLD], [WHITE, MAGENTA, WHITE], [GOLD, CORAL, WHITE], [MAGENTA, WHITE, CORAL]][i], belt: 0.9, drift: 0.12, rim: 0.7 })); coping(p, BED, stone); });
  g.add(turf(NORTH, 0.3), beds(NORTH, 0.3, { seed: 44, colours: [CORAL, WHITE, MAGENTA, GOLD], belt: 1.1, rim: 0.6 })); coping(NORTH, 0.3, stone);
  g.add(mesh(flat(steel), std({ roughness: 0.42, metalness: 0.5 })), mesh(flat(wood), MAT.agedWood()), mesh(flat(white), std({ roughness: 0.6 })), mesh(flat(red), std({ roughness: 0.5 })), mesh(flat(blue), std({ roughness: 0.35 })), mesh(flat(stone), std({ roughness: 0.85 })),
    mesh(flat(lampGlow), glowAtNight(std({ roughness: 0.4 }), 0xffe3b4, 3), false), lightPools(pools, { power: 1.25, color: 0xffdcae }));
  return g;
}

// five children run a loop round the right-hand half and pass the ball ahead to one another; every fifth throw is a shot at the hoop
const RUN = { n: 5, t: 0, a: 4.1, b: 2.9, x: 4.4, speed: 0.7, beat: 1.4 };
const TILT = new THREE.Matrix4().makeRotationX(0.13);
function runner(k, t) {
  const w = t * RUN.speed + (k / RUN.n) * Math.PI * 2, r = 1 + 0.08 * Math.sin(t * 0.7 + k * 2);
  const x = RUN.x + Math.cos(w) * RUN.a * r, z = Math.sin(w) * RUN.b * r, dx = -Math.sin(w) * RUN.a, dz = Math.cos(w) * RUN.b;
  return [x, z, Math.atan2(dx, dz), t * RUN.speed * 3.5];
}
export function gameBall() {
  const m = mesh(ball(0.12, 0xe07a34, 0, 0, 0, 3), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }));
  const hand = (k, t) => { const [x, z, f] = runner(k % RUN.n, t); return [x + Math.sin(f) * 0.38, z + Math.cos(f) * 0.38]; };
  m.frustumCulled = false;
  m.userData.move = () => {
    const t = RUN.t, i = Math.floor(t / RUN.beat), u = t / RUN.beat - i, shot = i % 5 === 4, from = hand(i, t), to = hand(i + 1, t);
    let x, y, z;
    if (u < 0.45) { [x, z] = from; y = CY + 0.14 + Math.abs(Math.cos(u / 0.45 * Math.PI * 1.5)) * 0.8; }                       // dribble
    else if (!shot) { const p = (u - 0.45) / 0.55; x = from[0] + (to[0] - from[0]) * p; z = from[1] + (to[1] - from[1]) * p; y = CY + 0.8 + Math.sin(p * Math.PI) * 0.75; }
    else if (u < 0.8) { const p = (u - 0.45) / 0.35; x = from[0] + (10.6 - from[0]) * p; z = from[1] * (1 - p); y = CY + 0.8 + (3.1 - CY - 0.8) * p + Math.sin(p * Math.PI) * 1.2; }   // the shot
    else { const p = (u - 0.8) / 0.2; x = 10.6 + (to[0] - 10.6) * p; z = to[1] * p; y = 3.1 + (CY + 0.8 - 3.1) * p * p; }                    // and the rebound
    m.position.set(x, y, z); m.rotation.set(t * 5, 0, t * 3);
  };
  return m;
}

// ---- table tennis: two games, each player shifts to meet the ball, bat in hand ----
const PING = [{ z: -4.2, beat: 0.78, seed: 0 }, { z: 4.2, beat: 0.94, seed: 3 }], PX = -31.5, REACH = 1.95;
const lane = (g, k) => Math.sin(k * 2.4 + g.seed) * 0.5;                          // where across the table the k-th stroke lands
function stance(g, side, t) {                                                    // side -1 left, 1 right; the left plays the even strokes
  const u = t / g.beat, k = Math.floor(u), mine = (((k % 2) + 2) % 2 === 0) === (side < 0), next = mine ? k + 2 : k + 1, last = next - 2, p = Math.min(1, Math.max(0, (u - last) / 1.7)), e = p * p * (3 - 2 * p), hit = Math.max(0, 1 - Math.abs(u - (u - last < 1 ? last : next)) * 3.2);
  return { x: PX + side * REACH, z: g.z + lane(g, last) + (lane(g, next) - lane(g, last)) * e, hit };
}
const GRIP = new THREE.Vector3(0, 0.127, 0.16), held = new THREE.Vector3();      // where the hand holds the bat
function rally() {
  const g = new THREE.Group(), bat = merge([cyl(0.083, 0.083, 0.012, 0xc23a2e, 0, 0.13, 0, 22), cyl(0.085, 0.085, 0.006, 0x1f2226, 0, 0.121, 0, 22), box(0.026, 0.02, 0.11, 0xb98556, 0, 0.127, 0.12)]), mat = std({ roughness: 0.6 }), list = [];
  for (const game of PING) { const b = mesh(ball(0.026, 0xfff6e0, 0, 0, 0, 2), std({ roughness: 0.4 })); b.frustumCulled = false; g.add(b); const bats = [-1, 1].map((side) => { const m = mesh(bat, mat); m.frustumCulled = false; g.add(m); return [m, side, game.seed && side > 0]; }); list.push([game, b, bats]); }
  g.userData.move = () => { const t = RUN.t; for (const [game, b, bats] of list) {
    for (const [m, side, small] of bats) { const s = stance(game, side, t); m.rotation.set(-0.75 + s.hit * 0.7, side * Math.PI / 2, 1.2, 'YXZ'); held.copy(GRIP).applyEuler(m.rotation); m.position.set(s.x + side * 0.08, CY + (small ? 0.5 : 0.8) + s.hit * 0.03, s.z - side * 0.25).sub(held); }
    const u = t / game.beat, k = Math.floor(u), p = u - k, from = ((k % 2) + 2) % 2 === 0 ? -1 : 1, X = (REACH - 0.42) * from, top = FY + 0.8;   // one bounce on the far half
    const z = game.z + lane(game, k) + (lane(game, k + 1) - lane(game, k)) * p, y = p < 0.68 ? 1.0 + (top - 1.0) * (p / 0.68) + Math.sin(p / 0.68 * Math.PI) * 0.3 : top + Math.sin((p - 0.68) / 0.32 * Math.PI * 0.62) * 0.24;
    b.position.set(PX + X * (1 - 2 * p), y, z);
  } };
  return g;
}
// ---- small things a used yard has: chessmen, bags and bottles by the benches, a rack of balls, a water point, bins ----
function yardThings(steel, wood, white, red, blue, stone) {
  const r = rng(8820), man = (x, z, light, tall) => { const c = light ? 0xf1e2c4 : 0x5a3522, y = FY + 0.763, h = tall ? 0.085 : 0.05; (light ? white : wood).push(cyl(0.02, 0.026, 0.014, c, x, y + 0.007, z, 10), cyl(0.009, 0.017, h, c, x, y + 0.014 + h / 2, z, 10), ball(tall ? 0.015 : 0.014, c, x, y + 0.02 + h, z, 1)); };
  for (const [x, z] of [[30.5, 5], [35.2, 6.4], [40, 5]]) for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const X = x + (i - 3.5) * 0.08; if (r() < 0.8) man(X, z + s * 0.28, s > 0, true); if (r() < 0.8) man(X, z + s * (r() < 0.5 ? 0.2 : 0.12), s > 0, false); }
  for (const [x, z, col] of [[-6.4, 7.75, 0x2f5f9e], [3.6, 7.7, 0x3b3f46], [0.4, -7.75, 0xc4553a]]) {   // a holdall with a lid flap, two straps and a bottle beside it
    const body = new THREE.CapsuleGeometry(0.15, 0.3, 5, 14).rotateZ(Math.PI / 2).scale(1, 0.9, 0.95).translate(x, CY + 0.14, z); blue.push(paint(body, col), box(0.4, 0.012, 0.02, 0xe9e4d8, x, CY + 0.275, z));
    for (const o of [-0.1, 0.1]) blue.push(paint(new THREE.TorusGeometry(0.1, 0.011, 6, 16, Math.PI).translate(x, CY + 0.25, z + o * 0.6), 0x22262c)); blue.push(cyl(0.034, 0.034, 0.19, 0x7fc4d8, x + 0.42, CY + 0.095, z + 0.05, 14), cyl(0.018, 0.02, 0.04, 0xf4f1e8, x + 0.42, CY + 0.21, z + 0.05, 12)); }
  const RX = 17.6, RZ = -7.6;                                                     // the ball rack: two sloping rails a tier
  for (const o of [-0.65, 0.65]) steel.push(rod(v3(RX, FY, RZ + o), v3(RX, 1.25, RZ + o), 0.025, 0.025, 0x2c3036, 10), rod(v3(RX - 0.25, FY + 0.02, RZ + o), v3(RX + 0.25, FY + 0.02, RZ + o), 0.022, 0.022, 0x2c3036, 8));
  for (const y of [0.42, 0.78, 1.14]) { for (const o of [-0.1, 0.1]) steel.push(rod(v3(RX + o, y, RZ - 0.68), v3(RX + o, y, RZ + 0.68), 0.014, 0.014, 0xd9dde1, 8)); for (let k = 0; k < 5; k++) if (r() < 0.82) red.push(ball(0.115, r.pick([0xe07a34, 0xe07a34, 0xf3b941, 0xf4ead6]), RX, y + 0.075, RZ - 0.5 + k * 0.25, 2)); }
  const WX = -18.6, WZ = 8.4;                                                     // the water point: a rounded post, a bowl, a bottle tap in a niche
  blue.push(paint(new THREE.CapsuleGeometry(0.2, 0.95, 6, 20).translate(WX, FY + 0.67, WZ), 0x1f7f7c), box(0.22, 0.34, 0.06, 0x12403f, WX, FY + 0.98, WZ - 0.18)); steel.push(cyl(0.22, 0.12, 0.13, 0xc9d0d4, WX + 0.3, FY + 0.86, WZ, 22), cyl(0.19, 0.19, 0.02, 0x7d878c, WX + 0.3, FY + 0.925, WZ, 22), rod(v3(WX + 0.18, FY + 0.93, WZ), v3(WX + 0.22, FY + 1.03, WZ), 0.013, 0.01, 0xd9dde1, 8), cyl(0.016, 0.016, 0.07, 0xd9dde1, WX, FY + 1.1, WZ - 0.22, 10)); stone.push(cyl(0.42, 0.46, 0.07, 0xb9b2a4, WX, FY + 0.03, WZ, 28));
  for (const [x, z] of [[-17.4, 8.6], [21.5, -8.6], [45.6, 7.2]]) for (const [o, c] of [[-0.24, 0x3f7a52], [0.24, 0xe8a43a]]) { stone.push(box(0.42, 0.06, 0.4, 0x8d867a, x + o, FY + 0.03, z)); steel.push(box(0.4, 0.78, 0.38, 0x3a4046, x + o, FY + 0.45, z), box(0.42, 0.13, 0.4, c, x + o, FY + 0.9, z), box(0.24, 0.05, 0.41, 0x15181b, x + o, FY + 0.89, z)); for (let k = -2; k <= 2; k++) wood.push(box(0.05, 0.66, 0.4, 0xa66d3b, x + o + k * 0.075, FY + 0.45, z)); }
}

export function deckYardPeople(crowd) {
  let seed = 18400; const plain = { hat: null, backpack: false }, R = Math.PI / 2;
  const put = (look, x, z, face, y) => { const [X, Z] = toWorld(x, z), matrix = new THREE.Matrix4().makeRotationY(RY + face).setPosition(X, y, Z), phase = seed++; crowd.add(look, () => ({ matrix, phase })); };
  const one = (x, z, face, pose = 'stand', y = FY) => put(lookFor(seed, { pose, ...plain }), x, z, face, y), kid = (x, z, face, y = FY) => put(childLook(seed), x, z, face, y);
  one(-7.8, 3.4, R, 'crossed', CY); one(6.2, 7.4, Math.PI, 'stand', CY); kid(7.4, 7.5, Math.PI, CY);
  for (let k = 0; k < RUN.n; k++) { const m = new THREE.Matrix4(); crowd.add(childLook(seed++, { pose: 'walk' }), (t) => { RUN.t = t; const [x, z, face, gone] = runner(k, t), [X, Z] = toWorld(x, z); const phase = gone * 3.4 + k * 1.3;   // a jog: long quick strides, leaning in, a small bounce at every step
      return { matrix: m.makeRotationY(RY + face).multiply(TILT).setPosition(X, CY + Math.abs(Math.sin(phase)) * 0.055, Z), phase }; }); }
  PING.forEach((g, i) => [-1, 1].forEach((side) => { const m = new THREE.Matrix4(), phase = seed, look = i && side > 0 ? childLook(seed++) : lookFor(seed++, { pose: 'stand', ...plain }); crowd.add(look, (t) => { const s = stance(g, side, t), [X, Z] = toWorld(s.x + side * 0.12, s.z); return { matrix: m.makeRotationY(RY - side * R).setPosition(X, FY + s.hit * 0.03, Z), phase }; }); }));
  for (const [x, z, ks] of [[30.5, 5, [0, 2]], [40, 5, [1, 3]], [35.2, 6.4, [0, 2]]]) for (const k of ks) { const a = k * Math.PI / 2 + 0.4; one(x + Math.cos(a) * 1.02, z + Math.sin(a) * 1.02, Math.atan2(-Math.cos(a), -Math.sin(a)), 'sit', FY + 0.02); }
  for (const [x, s] of [[-4.6, 1], [-3.8, 1], [2.4, 1], [-1.6, -1], [5.2, -1]]) one(x, s * 8.62, s > 0 ? Math.PI : 0, 'sit', FY + 0.06);
  one(53.4, -7.9, -0.9, 'crossed', 0.115); one(60.6, 3.2, 0.5, 'phone', 0.115); one(66.2, -3.9, Math.PI, 'stand', 0.115);
  one(38.4, 6.3, 1.9, 'crossed'); one(31, -7.2, 0);
}

// ---- square stone pits for the belt's trees that stand out on open paving ----
export function treePits(spots) {
  if (!spots.length) return new THREE.Group();
  const frame = flat([[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => box(a ? 0.2 : 2.4, 0.2, b ? 0.2 : 2.0, 0xc9c1b1, a * 1.1, 0.13, b * 1.1)).concat(box(2.04, 0.06, 2.04, 0x4a3a2a, 0, 0.13, 0)));
  return instances(frame, std(), spots.map(({ x, z }) => ({ x, y: 0, z, ry: RY })), false);
}

// ---- the big square: pale granite bands in a 9 m grid with a small diamond at every crossing ----
export function plazaBands() {
  const ry = -0.4, c = Math.cos(ry), s = Math.sin(ry), at = (a, b) => [190 + a * c + b * s, 215 - a * s + b * c], bar = [], gem = [];
  const hs = Math.sin(SUNDAY.ry), hc = Math.cos(SUNDAY.ry);
  const ok = (x, z) => { const a = x - SUNDAY.x, b = z - SUNDAY.z, lx = a * hc - b * hs, lz = a * hs + b * hc, p = x - CASTLE.x, q = z - CASTLE.z, kx = p * c - q * s, kz = p * s + q * c;
    return inLot(x, z, 2) && !inPads(x, z, 1) && !inDjoy(x, z) && !inCrescent(x, z, 1.5) && !TENTS.some((t) => Math.hypot(x - t.x, z - t.z) < t.r + 4.6) && !(lx > -19 && lx < 20 && lz > -13 && lz < 18) && !(kx > -9.5 && kx < 17.5 && kz > -8.6 && kz < 18)
      && SEATS.every(([X, Z]) => Math.hypot(x - X, z - Z) > 4.2) && !needsPitArea(x, z); };
  for (let i = -9; i <= 9; i++) for (let k = -52; k <= 52; k++) for (const turn of [0, 1]) {
    const u = i * 9, w = k * 1.5 + 0.75, [x, z] = turn ? at(u, w) : at(w, u), e = turn ? [at(u, w - 0.75), at(u, w + 0.75)] : [at(w - 0.75, u), at(w + 0.75, u)];
    if (e.every((q) => ok(...q))) bar.push({ x, y: 0.09, z, ry: ry + (turn ? 0 : Math.PI / 2), color: 0xd9d2c4 });
    if (!turn && ((w - 0.75) % 9) === 0) { const [gx, gz] = at(w - 0.75, u); if (ok(gx, gz)) gem.push({ x: gx, y: 0.096, z: gz, ry: ry + Math.PI / 4, color: 0x8c5a48 }); }
  }
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  if (bar.length) g.add(instances(new THREE.BoxGeometry(0.34, 0.03, 1.5), m, bar, false)); if (gem.length) g.add(instances(new THREE.BoxGeometry(0.95, 0.034, 0.95), m, gem, false));
  return g;
}
const needsPitArea = (X, Z) => { const [, z] = toLocal(X, Z); return z < 29 && Z < 170; };

// ---- the arcade hall's blank back and end: a pixel-art mural, in the hall's own frame ----
const ICON = {
  heart: ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'],
  star: ['...X...', '..XXX..', 'XXXXXXX', '.XXXXX.', '.XX.XX.', 'XX...XX'],
  pad: ['.XXXXXXXXX.', 'XX.XXXXX.XX', 'X...XXX.X.X', 'XX.XXXXX.XX', 'XXXXX.XXXXX', 'XXX.....XXX'],
  gem: ['.XXXXX.', 'XX.X.XX', 'XXXXXXX', '.XX.XX.', '..XXX..', '...X...'],
  cloud: ['...XXX....', '.XXXXXXX..', 'XXXXXXXXXX', 'XXXXXXXXXX'],
  bear: ['XX...XX', 'XXXXXXX', 'X.XXX.X', 'XXX.XXX', 'XX.X.XX', '.XXXXX.'],
};
export function hallMural() {
  const g = new THREE.Group(), { w, d } = SUNDAY, dark = [], glow = [];
  g.position.set(SUNDAY.x, 0, SUNDAY.z); g.rotation.y = SUNDAY.ry;
  const wall = (L, title, seed) => {
    const P = 10, H = 42, W = Math.round(L * P), r = rng(seed);
    const map = canvasTexture(W, H, (c) => {
      ['#2b2f6b', '#4a3b8c', '#8a4a9c', '#d95f8d', '#f28a5f', '#f6b95a'].forEach((col, i) => { c.fillStyle = col; c.fillRect(0, i * 7, W, 7); });
      for (let i = 0; i < W * 0.14; i++) { c.fillStyle = 'rgba(255,240,210,0.9)'; c.fillRect(Math.floor(r() * W), Math.floor(r() * 14), 1, 1); }
      c.fillStyle = '#ffe9a8'; for (let y = -9; y <= 0; y++) { const h = Math.round(Math.sqrt(81 - y * y)); c.fillRect(Math.round(W * 0.74) - h, 33 + y, h * 2, 1); }
      let x = 0; while (x < W) { const b = 5 + Math.floor(r() * 9), h = 5 + Math.floor(r() * 13); c.fillStyle = r() < 0.5 ? '#1c2350' : '#25306a'; c.fillRect(x, H - 3 - h, b, h); c.fillStyle = '#ffd77a'; for (let a = x + 1; a < x + b - 1; a += 2) for (let y = H - 2 - h; y < H - 5; y += 2) if (r() < 0.45) c.fillRect(a, y, 1, 1); x += b + (r() < 0.3 ? 2 : 0); }
      c.fillStyle = '#1f7f7c'; c.fillRect(0, H - 3, W, 3); c.fillStyle = '#58c9a0'; for (let a = 0; a < W; a += 4) c.fillRect(a, H - 3, 2, 1);
      const names = Object.keys(ICON).filter((k) => k !== 'cloud'), cols = ['#ff6f91', '#ffd84f', '#7be0d6', '#ffffff', '#ffa94d'];
      const draw = (k, a, b, col) => ICON[k].forEach((row, y) => [...row].forEach((q, i) => { if (q === 'X') { c.fillStyle = col; c.fillRect(a + i, b + y, 1, 1); } }));
      const half = title.length * 3, mid = Math.round(W * 0.4);
      for (let a = 8, i = 0; a < W - 12; a += 21, i++) { if (Math.abs(a + 4 - mid) > half + 14) draw(names[i % names.length], a, 8 + (i % 3) * 4, cols[i % cols.length]); else draw('cloud', a, 1 + (i % 2) * 2, '#c9a8e0'); }
      // lettering set small and enlarged without smoothing, so it stays in pixels
      c.font = 'bold 15px "Helvetica Neue", Arial'; c.textAlign = 'center'; c.fillStyle = '#1c2350'; c.fillText(title, mid + 1, 22); c.fillStyle = '#fff3c9'; c.fillText(title, mid, 21);
    }, { repeat: false });
    map.magFilter = THREE.NearestFilter;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, 4.2), new THREE.MeshStandardMaterial({ map, roughness: 0.7 })); m.receiveShadow = true; return m;
  };
  const back = wall(w - 1.2, 'SUNDAY GAME', 91); back.position.set(0, 2.7, -d / 2 - 0.13); back.rotation.y = Math.PI;
  const end = wall(d - 1.2, 'SUNDAY GAME', 92); end.position.set(w / 2 + 0.16, 2.7, 0); end.rotation.y = Math.PI / 2;
  g.add(back, end);
  const frame = (L, x, z, ry) => { const c = Math.cos(ry), s = Math.sin(ry), put = (list, a, b, e, col, ox, y, oz) => list.push(box(a, b, e, col, x + ox * c + oz * s, y, z - ox * s + oz * c, ry));
    for (const y of [0.56, 4.84]) put(dark, L + 0.16, 0.1, 0.1, 0x2c3034, 0, y, 0.02); for (const o of [-1, 1]) put(dark, 0.1, 4.38, 0.1, 0x2c3034, o * (L / 2 + 0.03), 2.7, 0.02);
    const n = Math.round(L / 5); for (let i = 0; i < n; i++) { const o = (i + 0.5) / n * L - L / 2; put(dark, 0.05, 0.05, 0.7, 0x2c3034, o, 5.02, 0.35); put(dark, 0.5, 0.1, 0.2, 0x2c3034, o, 4.99, 0.7); put(glow, 0.44, 0.02, 0.14, 0xfff0d0, o, 4.93, 0.7); } };
  frame(w - 1.2, 0, -d / 2 - 0.13, Math.PI); frame(d - 1.2, w / 2 + 0.16, 0, Math.PI / 2);
  g.add(mesh(flat(dark), std({ roughness: 0.5, metalness: 0.4 })), mesh(flat(glow), glowAtNight(std({ roughness: 0.4 }), 0xffe0aa, 3), false));
  g.add(lightPools([-12, -4, 4, 12].map((x) => ({ x, y: 0.16, z: -d / 2 - 1.6, r: 4, hy: 4, halo: 0.2 })).concat([-6, 0, 6].map((z) => ({ x: w / 2 + 1.6, y: 0.12, z, r: 4, hy: 4, halo: 0.2 }))), { power: 0.6, color: 0xffdcae }));
  return g;
}
