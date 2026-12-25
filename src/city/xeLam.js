// The bánh mì truck of the riverside market: a "xe lam", the old Lambro three-wheeler that was Saigon's shared taxi, turned into a food stall.
// Form after photos of restored ones (vietnamnet.vn, xebabanh.net) and three-wheel catering vans with lift-up sides (innovsb.com, vsveicolispeciali.com),
// seen through Bing Images: a round nose over one front wheel in a hooded guard, pod lamps, an upright cab, a low bed on two small wheels.
// My own design: the teal and cream paint, the two lifted wings, the kitchen and the big bánh mì on the roof. No maker's name.
// Local +z is the nose, +x the customers' side.
import * as THREE from 'three';
import { v3, box, cyl, rod, merge, mesh, paint, canvasTexture, solid } from './kit.js';
import { soft, orb } from './shape3d.js';
import { gloss } from './cars.js';
import { boostAtNight, washAtNight, MIRRORS } from './paint.js';
import { lightPools } from './glow.js';
import { loaf, lamplit, bulbMaterial, bambooLamp, drawSandwich } from './foodStreet.js';

const TEAL = 0x15756e, CREAM = 0xfff3dc, CORAL = 0xee6148, GOLD = 0xd9a441, CHROME = 0xd3d8dc, DARK = 0x1d1f23, OAK = 0xb9803f, OAK2 = 0xa36c31;
const ZB = 0.52;                                               // back of the cab
// the cab as a stack of rounded outlines: [height, half width, how far the nose reaches]
const SHELL = new THREE.CatmullRomCurve3([[0.4, 0.68, 1.4], [0.47, 0.73, 1.56], [0.7, 0.775, 1.75], [0.95, 0.785, 1.8], [1.16, 0.77, 1.75], [1.32, 0.75, 1.64], [1.6, 0.715, 1.5], [1.88, 0.675, 1.34], [2.02, 0.63, 1.2], [2.11, 0.5, 0.98], [2.14, 0.22, 0.72]].map(([y, w, z]) => v3(w, y, z)), false, 'centripetal');
const ROWS = SHELL.getPoints(240);
const level = (y) => { let i = 0; while (i < 239 && ROWS[i + 1].y < y) i++; const a = ROWS[i], b = ROWS[i + 1], t = Math.min(1, Math.max(0, (y - a.y) / (b.y - a.y || 1))); return a.clone().lerp(b, t); };
const bend = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.76);
const ring = (r, a) => v3(r.x * bend(Math.cos(a)), r.y, ZB + (r.z - ZB) * Math.abs(bend(Math.sin(a))));
const at = (a, y, out = 0) => {                                  // a point of the shell, pushed out along its normal
  const p = ring(level(y), a); if (!out) return p;
  const du = ring(level(y), a + 0.02).sub(ring(level(y), a - 0.02)), dv = ring(level(y + 0.01), a).sub(ring(level(y - 0.01), a));
  return p.addScaledVector(dv.cross(du).normalize(), out);
};
const grid = (rows, cols, f, color) => {
  const pos = [], idx = [];
  for (let i = 0; i <= rows; i++) for (let k = 0; k <= cols; k++) pos.push(...f(i / rows, k / cols).toArray());
  for (let i = 0; i < rows; i++) for (let k = 0; k < cols; k++) { const a = i * (cols + 1) + k, b = a + cols + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.setIndex(idx); g.computeVertexNormals();
  return paint(g, color);
};
const shellBand = (y0, y1, color, rows) => { const a = ROWS.findIndex((r) => r.y >= y0), b = y1 > 2.13 ? 240 : ROWS.findIndex((r) => r.y >= y1); return grid(rows, 72, (i, k) => ring(ROWS[Math.round(a + (b - a) * i)], k * Math.PI), color); };
const tube = (pts, r, color, closed = false) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), pts.length * 2, r, 6, closed), color);
// a window with round corners lying on the shell
const pane = (a, ha, y, hy) => {
  const edge = (t) => [Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), 0.42), Math.sign(Math.sin(t)) * Math.pow(Math.abs(Math.sin(t)), 0.42)];
  const f = (r, t) => { const [u, v] = edge(t * Math.PI * 2); return at(a + u * ha * r, y + v * hy * r, 0.024); };
  return { glass: grid(16, 72, (r, t) => f(r, 1 - t), 0xffffff), rim: Array.from({ length: 40 }, (_, k) => f(1, k / 40)) };
};
// a small wheel with a white-walled tyre and a painted hub
const smallWheel = (x, z, R = 0.27, w = 0.13) => {
  const out = [paint(new THREE.TorusGeometry(R - w * 0.42, w * 0.44, 12, 30).rotateY(Math.PI / 2).translate(x, R, z), DARK), cyl(R - 0.06, R - 0.06, w * 0.7, DARK, x, R, z, 28, 0, Math.PI / 2)];
  for (const s of [-1, 1]) out.push(paint(new THREE.TorusGeometry(R - 0.085, 0.02, 6, 30).scale(1, 1, 0.5).rotateY(Math.PI / 2).translate(x + s * w * 0.42, R, z), 0xf6f2e6), cyl(R - 0.1, R - 0.1, 0.012, CREAM, x + s * w * 0.4, R, z, 24, 0, Math.PI / 2), orb(0.02, 0.055, 0.055, CHROME, x + s * w * 0.44, R, z, 12), ...[0, 1, 2, 3, 4].map((k) => orb(0.008, 0.011, 0.011, 0x8a8f94, x + s * w * 0.46, R + Math.cos(k * 1.2566) * 0.095, z + Math.sin(k * 1.2566) * 0.095, 6)));
  return out;
};
const dome = (rx, ry, rz, color, x, y, z, cut = 0.5) => paint(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI * cut).scale(rx, ry, rz).translate(x, y, z), color);

function sideSign() {   // drawn once for both sides: the name between two sandwiches, gold lines on teal
  return canvasTexture(1536, 288, (c, W, H) => {
    c.fillStyle = '#12665f'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#e3b04b'; c.lineWidth = 7; c.strokeRect(16, 16, W - 32, H - 32); c.lineWidth = 2.5; c.strokeRect(30, 30, W - 60, H - 60);
    drawSandwich(c, 215, 140, 270); drawSandwich(c, W - 215, 140, 270, 0.22);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff1d2'; c.font = 'italic 700 158px Georgia, serif'; c.fillText('Bánh Mì', W / 2, 122, 700);
    c.fillStyle = '#e3b04b'; c.font = '600 40px Georgia, serif'; c.fillText('S À I   G Ò N', W / 2, 232); for (const s of [-1, 1]) c.fillRect(W / 2 + (s > 0 ? 170 : -330), 230, 160, 4);
  }, { repeat: false });
}
function noseSign() {
  return canvasTexture(768, 176, (c, W, H) => {
    c.fillStyle = '#ee6148'; c.fillRect(0, 0, W, H); c.strokeStyle = '#fff1d2'; c.lineWidth = 7; c.strokeRect(13, 13, W - 26, H - 26);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff6e0'; c.font = '800 118px "Helvetica Neue", Arial, sans-serif'; c.fillText('BÁNH MÌ', W / 2, H / 2 + 8, W - 90);
  }, { repeat: false });
}
function menuBoard() {
  return canvasTexture(256, 384, (c, W, H) => {
    c.fillStyle = '#22302c'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.fillStyle = '#f7ead0'; c.font = 'italic 700 40px Georgia, serif'; c.fillText('Hôm nay', W / 2, 56);
    c.fillStyle = '#e3b04b'; c.fillRect(48, 74, W - 96, 3); c.fillStyle = '#f7ead0'; c.font = '600 27px Georgia, serif';
    ['Bánh mì thịt', 'Bánh mì trứng', 'Bánh mì chả cá', 'Bánh mì chay', 'Cà phê sữa đá'].forEach((t, i) => c.fillText(t, W / 2, 118 + i * 42, W - 30)); drawSandwich(c, W / 2, 338, 130);
  }, { repeat: false });
}

// the giant loaf: a full crust with a floury bloom and deep slanting scores, browned on the ridges
function bigCrust(len, rad, flat, tilt, seed) {
  const N = 72, S = 30, pos = [], col = [], idx = [], c = new THREE.Color(), gold = new THREE.Color(0xe9a040), brown = new THREE.Color(0xb8641a), pale = new THREE.Color(0xffdf9e), flour = new THREE.Color(0xfff0cf);
  for (let i = 0; i <= N; i++) for (let k = 0; k <= S; k++) {
    const u = i / N, a = k / S * Math.PI * 2, up = Math.cos(a), sd = Math.sin(a), R0 = rad * Math.pow(Math.max(0, Math.sin(Math.PI * (0.012 + 0.976 * u))), 0.46);
    const w = ((u - 0.5) * 5.2 + sd * 0.34 + 20) % 1, cut = up > 0.2 && u > 0.1 && u < 0.9 ? Math.exp(-(((w - 0.5) / 0.12) ** 2)) * Math.min(1, (up - 0.2) * 2.4) : 0, lip = up > 0.2 && u > 0.1 && u < 0.9 ? Math.exp(-(((w - 0.7) / 0.07) ** 2)) * Math.min(1, (up - 0.2) * 2.4) : 0;
    const n = Math.sin(u * 47 + sd * 9 + seed) * Math.sin(a * 7 + u * 23 + seed), r = R0 * (1 - cut * 0.13 + lip * 0.07 + n * 0.012);
    pos.push(sd * r, Math.max(-0.35 * rad, up * r) * flat, (u - 0.5) * len);
    c.copy(gold).lerp(brown, THREE.MathUtils.clamp(0.25 + up * 0.45 + lip * 0.5 + n * 0.16 + (Math.abs(u - 0.5) > 0.44 ? 0.25 : 0), 0, 1)).lerp(pale, cut * 0.95).lerp(flour, Math.max(0, n - 0.55) * 0.5); col.push(c.r, c.g, c.b);
    if (i < N && k < S) { const p = i * (S + 1) + k, q = p + S + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.setIndex(idx); g.computeVertexNormals();
  g.deleteAttribute('uv'); return g.rotateZ(tilt).toNonIndexed();
}

export function foodTruck() {
  const g = new THREE.Group(), body = [], trim = [], food = [], glass = [], windows = [], bulbs = []; g.name = 'xeLam';
  // ---- cab ----
  body.push(shellBand(0.4, 0.98, TEAL, 16), shellBand(0.98, 2.2, CREAM, 30));
  { const s = new THREE.Shape([...ROWS.filter((_, i) => i % 6 === 0).map((r) => new THREE.Vector2(r.x, r.y)), ...ROWS.filter((_, i) => i % 6 === 0).reverse().map((r) => new THREE.Vector2(-r.x, r.y))]); body.push(paint(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }).translate(0, 0, ZB - 0.02), CREAM)); }
  const line = (y, r, color, out = 0.004) => tube(Array.from({ length: 33 }, (_, i) => at(0.02 + i / 32 * (Math.PI - 0.04), y, out)), r, color);
  trim.push(line(0.98, 0.013, CHROME), line(1.03, 0.007, CORAL), line(0.43, 0.02, CHROME, 0), line(1.955, 0.014, CREAM, 0.012));
  for (const [a, ha, y, hy] of [[Math.PI / 2, 0.96, 1.6, 0.255], [0.27, 0.215, 1.59, 0.235], [Math.PI - 0.27, 0.215, 1.59, 0.235]]) { const p = pane(a, ha, y, hy); windows.push(p.glass); trim.push(tube(p.rim, 0.017, DARK, true), tube(p.rim.map((q) => q.clone().multiplyScalar(1.004)), 0.007, CHROME, true)); }
  for (const s of [0, 1]) {
    const A = (a) => (s ? Math.PI - a : a), d = s ? -1 : 1;
    trim.push(tube(Array.from({ length: 14 }, (_, i) => at(A(0.56), 0.5 + i * 0.102, 0.002)), 0.006, 0x3a3f42), tube(Array.from({ length: 9 }, (_, i) => at(A(0.05 + i * 0.064), 0.5, 0.002)), 0.006, 0x3a3f42));   // door joint
    { const p = at(A(0.13), 1.15, 0.03); trim.push(soft(0.03, 0.03, 0.15, 0.012, CHROME, p.x, p.y, p.z)); }
    for (const y of [0.72, 1.2]) { const p = at(A(0.58), y, 0.006); trim.push(cyl(0.013, 0.013, 0.07, CHROME, p.x, p.y, p.z, 8)); }
    // lamp pods on the cheeks of the nose, an amber indicator above each, a round mirror on a stalk
    const L = at(A(0.98), 0.83, 0), px = L.x, pz = L.z + 0.03;
    body.push(orb(0.115, 0.115, 0.17, CREAM, px, 0.83, pz - 0.03, 20)); trim.push(paint(new THREE.TorusGeometry(0.1, 0.017, 10, 28).translate(px, 0.83, pz + 0.09), CHROME)); bulbs.push(orb(0.092, 0.092, 0.05, 0xfff3d0, px, 0.83, pz + 0.085, 18));
    { const q = at(A(0.86), 1.08, 0.012); trim.push(orb(0.05, 0.028, 0.04, 0xff8f1f, q.x, q.y, q.z, 10)); }
    const m0 = at(A(0.62), 1.42, 0), m1 = v3(m0.x + d * 0.2, 1.62, m0.z + 0.1); trim.push(rod(m0, m1, 0.009, 0.009, CHROME, 6), cyl(0.085, 0.075, 0.03, CHROME, m1.x, m1.y + 0.04, m1.z, 20, Math.PI / 2), cyl(0.074, 0.074, 0.006, 0x9fb7c4, m1.x, m1.y + 0.04, m1.z - 0.018, 20, Math.PI / 2));
    trim.push(rod(at(A(1.25), 1.36, 0.022), at(A(1.02), 1.66, 0.024), 0.006, 0.006, DARK, 5));                      // wiper
  }
  { const p = at(Math.PI / 2, 1.12, 0.012); trim.push(orb(0.085, 0.085, 0.018, GOLD, 0, p.y, p.z, 22), orb(0.066, 0.066, 0.022, CORAL, 0, p.y, p.z + 0.003, 20)); trim.push(loaf(0, p.y, p.z + 0.022, { len: 0.1, rz: 0.35 })); }
  for (let i = 0; i < 5; i++) trim.push(tube(Array.from({ length: 7 }, (_, k) => at(Math.PI / 2 - 0.27 + k * 0.09, 0.62 + i * 0.045, 0.006)), 0.007, CHROME));   // air slots
  // ---- the front wheel in its hooded guard ----
  trim.push(...smallWheel(0, 1.74)); body.push(dome(0.155, 0.23, 0.39, CREAM, 0, 0.41, 1.74)); trim.push(paint(new THREE.TorusGeometry(1, 0.03, 6, 40).rotateX(Math.PI / 2).scale(0.155, 0.4, 0.39).translate(0, 0.41, 1.74), CHROME));
  for (const s of [-1, 1]) trim.push(rod(v3(s * 0.11, 0.27, 1.74), v3(s * 0.13, 0.62, 1.55), 0.024, 0.028, 0x8d9398, 8), orb(0.02, 0.05, 0.05, CHROME, s * 0.115, 0.27, 1.74, 10));

  // ---- the bed ----
  body.push(soft(1.7, 0.5, 2.62, 0.05, TEAL, 0, 0.77, -0.84)); trim.push(box(1.1, 0.12, 2.7, DARK, 0, 0.46, -0.8), box(1.72, 0.03, 2.64, CHROME, 0, 0.545, -0.84));
  for (const s of [-1, 1]) {
    trim.push(...smallWheel(s * 0.84, -1.36), cyl(0.03, 0.03, 0.84, 0x5a6066, s * 0.42, 0.27, -1.36, 8, 0, Math.PI / 2)); body.push(dome(0.14, 0.23, 0.37, CREAM, s * 0.83, 0.4, -1.36)); trim.push(paint(new THREE.TorusGeometry(1, 0.03, 6, 40).rotateX(Math.PI / 2).scale(0.14, 0.4, 0.37).translate(s * 0.83, 0.4, -1.36), CHROME));
    for (const z of [0.4, -2.08]) body.push(cyl(0.028, 0.028, 1.16, CREAM, s * 0.8, 1.64, z, 12));
    trim.push(soft(0.05, 0.1, 0.16, 0.02, 0xd22f27, s * 0.72, 0.72, -2.16), soft(0.05, 0.06, 0.06, 0.02, 0xff9a24, s * 0.72, 0.63, -2.16));
  }
  trim.push(box(0.46, 0.14, 0.02, 0xf4f4ee, 0, 0.68, -2.165), box(1.5, 0.06, 0.07, CHROME, 0, 0.5, -2.2));
  // oak counter
  for (let i = 0; i < 9; i++) food.push(soft(0.206, 0.05, 2.66, 0.012, i % 2 ? OAK : OAK2, -0.836 + i * 0.209, 1.05, -0.84));
  // ---- roof: a low barrel of sheet metal with an oak ceiling, and a wing lifted on each side ----
  { const R = 16, up = (x) => 2.215 + 0.17 * (1 - (x / 0.98) ** 2), pts = []; for (let i = 0; i <= R; i++) { const x = -0.98 + 1.96 * i / R; pts.push(new THREE.Vector2(x, up(x))); } for (let i = R; i >= 0; i--) { const x = -0.98 + 1.96 * i / R; pts.push(new THREE.Vector2(x * 0.985, up(x) - 0.045)); } body.push(paint(new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 2.86, bevelEnabled: false }).translate(0, 0, -2.27), CREAM));
    const cap = new THREE.Shape([...Array.from({ length: R + 1 }, (_, i) => { const x = -0.95 + 1.9 * i / R; return new THREE.Vector2(x, up(x) - 0.04); }), new THREE.Vector2(0.95, 2.14), new THREE.Vector2(-0.95, 2.14)]); for (const z of [0.52, -2.25]) body.push(paint(new THREE.ExtrudeGeometry(cap, { depth: 0.04, bevelEnabled: false }).translate(0, 0, z), TEAL)); }
  for (let i = 0; i < 11; i++) food.push(box(0.15, 0.012, 2.6, i % 2 ? OAK : 0xc99250, -0.8 + i * 0.16, 2.196, -0.84));
  trim.push(box(1.9, 0.018, 0.05, GOLD, 0, 2.145, 0.555), box(1.9, 0.018, 0.05, GOLD, 0, 2.145, -2.245));
  for (const s of [-1, 1]) {
    const T = 0.27, X = 0.96, Y = 2.215, len = 0.86, p = (d, o = 0) => [s * (X + d * Math.cos(T) + o * Math.sin(T)), Y + d * Math.sin(T) - o * Math.cos(T)], [cx, cy] = p(len / 2);
    body.push(soft(len, 0.035, 2.56, 0.015, TEAL, cx, cy, -0.84, 0, 0, s * T)); trim.push(cyl(0.016, 0.016, 2.56, GOLD, s * X, Y, -0.84, 8, Math.PI / 2));
    for (let i = 0; i < 5; i++) { const [x, y] = p(0.09 + i * 0.17, 0.024); food.push(box(0.155, 0.012, 2.48, i % 2 ? OAK : 0xc99250, x, y, -0.84, 0, 0, s * T)); }
    const [ex, ey] = p(len + 0.005);
    for (let i = 0; i < 12; i++) trim.push(cyl(0.106, 0.106, 0.016, i % 2 ? CREAM : CORAL, ex, ey - 0.03, -2.0 + i * 0.212, 22, 0, Math.PI / 2)); trim.push(soft(0.035, 0.05, 2.58, 0.015, CREAM, ex, ey, -0.84));
    for (const z of [0.34, -2.02]) { const [x, y] = p(0.55, 0.02); trim.push(rod(v3(s * 0.82, 1.78, z), v3(x, y, z), 0.011, 0.016, CHROME, 8)); }
    for (let i = 0; i < 9; i++) { const [x, y] = p(len - 0.1, 0.075); bulbs.push(orb(0.03, 0.038, 0.03, 0xfff0c8, x, y, -1.92 + i * 0.27, 10)); trim.push(cyl(0.014, 0.014, 0.035, DARK, x, y + 0.05, -1.92 + i * 0.27, 6)); }
  }
  // ---- the kitchen: a glass bread case, fillings, a small grill, sauces, jars of pickles, coffee ----
  const CX = 0.42, C0 = -1.62, C1 = -0.42, cm = (C0 + C1) / 2, cl = C1 - C0;
  for (const x of [CX - 0.24, CX + 0.24]) for (const z of [C0, C1]) food.push(box(0.022, 0.46, 0.022, GOLD, x, 1.31, z)); for (const y of [1.085, 1.545]) for (const x of [CX - 0.24, CX + 0.24]) food.push(box(0.024, 0.02, cl + 0.02, GOLD, x, y, cm)); for (const z of [C0, C1]) food.push(box(0.5, 0.02, 0.024, GOLD, CX, 1.545, z));
  food.push(box(0.48, 0.012, cl, OAK, CX, 1.084, cm)); glass.push(box(0.006, 0.44, cl, 0xffffff, CX + 0.24, 1.315, cm), box(0.47, 0.44, 0.006, 0xffffff, CX, 1.315, C0), box(0.47, 0.44, 0.006, 0xffffff, CX, 1.315, C1), box(0.49, 0.006, cl, 0xffffff, CX, 1.55, cm));
  for (let k = 0; k < 27; k++) { const row = k < 12 ? 0 : k < 21 ? 1 : 2, n = [12, 9, 6][row], i = k - [0, 12, 21][row]; food.push(loaf(CX + Math.sin(k * 5.1) * 0.02, 1.14 + row * 0.08, C0 + 0.1 + (i + 0.5) / n * (cl - 0.2 - row * 0.14) + row * 0.07, { len: 0.36, ry: Math.sin(k * 7.7) * 0.13, tone: 1.12 + (k * 37 % 10) / 60 })); }
  const tray = (x, z, c, bits) => { food.push(box(0.3, 0.07, 0.17, CHROME, x, 1.11, z), box(0.275, 0.012, 0.148, c, x, 1.145, z)); for (let i = 0; i < 9; i++) food.push(orb(0.03, 0.013, 0.022, bits[i % bits.length], x + Math.sin(i * 2.4) * 0.1, 1.156, z + Math.cos(i * 3.9) * 0.048, 7)); };
  tray(0.48, -0.26, 0xb5532f, [0xc96a3f, 0xa8452a]); tray(0.48, -0.07, 0xf07a22, [0xff9a3a, 0xfff2dc]); tray(0.48, 0.12, 0x4f9c2e, [0x7cc23f, 0x3f8a2a]); tray(0.48, 0.31, 0xf3c9b4, [0xe9a891, 0xf8dccb]);
  food.push(soft(0.36, 0.16, 0.46, 0.03, 0x33373b, -0.45, 1.155, -1.66)); for (let i = 0; i < 9; i++) food.push(box(0.34, 0.01, 0.012, 0x8d9398, -0.45, 1.245, -1.85 + i * 0.048)); for (let i = 0; i < 3; i++) food.push(loaf(-0.45, 1.275, -1.8 + i * 0.14, { len: 0.27 })); bulbs.push(box(0.3, 0.012, 0.4, 0xff7a3a, -0.45, 1.238, -1.66));
  food.push(soft(0.46, 0.03, 0.62, 0.01, 0xd9a861, -0.52, 1.092, -0.86), loaf(-0.55, 1.13, -0.98, { len: 0.3, ry: 0.2 }), loaf(-0.55, 1.13, -0.74, { len: 0.3, ry: -0.1 }), box(0.22, 0.014, 0.04, 0x64ad38, -0.55, 1.15, -0.74), box(0.2, 0.014, 0.03, 0xff9130, -0.55, 1.158, -0.73), box(0.17, 0.004, 0.035, CHROME, -0.38, 1.112, -0.62, 0.5));
  for (let i = 0; i < 6; i++) { const z = -0.32 + i * 0.075, c = [0xc8372c, 0xe8b02a, 0x2f9a4a][i % 3]; food.push(cyl(0.028, 0.03, 0.17, c, -0.7, 1.16, z, 10), cyl(0.008, 0.014, 0.06, c, -0.7, 1.27, z, 6)); }
  for (let i = 0; i < 3; i++) { const z = 0.16 + i * 0.12; food.push(cyl(0.048, 0.048, 0.13, [0xff9a3a, 0xf4ecd8, 0x9cc65a][i], -0.68, 1.14, z, 14), cyl(0.05, 0.05, 0.025, GOLD, -0.68, 1.215, z, 14)); }
  for (let i = 0; i < 6; i++) food.push(cyl(0.05, 0.036, 0.05, i % 2 ? 0xffffff : 0xf0e6d2, 0.0, 1.1 + i * 0.03, 0.28, 14)); food.push(cyl(0.11, 0.11, 0.17, CHROME, -0.12, 1.16, -0.1, 20), cyl(0.115, 0.115, 0.014, 0xaab0b5, -0.12, 1.25, -0.1, 20), orb(0.02, 0.02, 0.02, DARK, -0.12, 1.27, -0.1, 8));
  // herbs and flowers in enamel cans, a string of garlic and dried chilli by the post
  for (const [x, z, c] of [[0.72, 0.36, 0xf2f0e8], [-0.72, -2.0, CORAL]]) { food.push(cyl(0.065, 0.055, 0.12, c, x, 1.135, z, 16)); for (let i = 0; i < 20; i++) food.push(orb(0.036, 0.014, 0.024, i % 3 ? 0x4e9f35 : 0x86c84a, x + Math.cos(i * 2.4) * 0.066 * Math.sqrt(i / 20), 1.215 + (i % 5) * 0.018, z + Math.sin(i * 2.4) * 0.066 * Math.sqrt(i / 20), 6)); }
  for (const [x, z] of [[0.12, -0.05], [0.12, -1.65]]) { food.push(...bambooLamp(x, 1.86, z, 2.19)); bulbs.push(orb(0.045, 0.055, 0.045, 0xfff0c8, x, 1.8, z, 12)); }
  // ---- the big bánh mì on the roof ----
  const LY = 2.6;
  for (const z of [-0.35, -1.35]) body.push(soft(0.4, 0.2, 0.07, 0.03, TEAL, 0, 2.42, z));
  food.push(bigCrust(1.95, 0.29, 0.62, 0, 1).translate(0, LY, -0.85), bigCrust(1.92, 0.285, 0.85, 0.05, 4).translate(0, LY + 0.24, -0.85));
  for (let i = 0; i < 44; i++) { const z = -1.62 + i * 0.036, s = i % 2 ? 1 : -1, w = 0.27 * Math.sqrt(Math.max(0.12, 1 - ((z + 0.85) / 0.95) ** 2)); food.push(orb(0.09, 0.022, 0.07, [0x5fae34, 0x86c84a, 0x4a9a2c][i % 3], s * (w - 0.05), LY + 0.1 + Math.sin(i * 1.9) * 0.018, z, 8)); }
  for (let i = 0; i < 16; i++) { const z = -1.5 + i * 0.087, s = i % 2 ? 1 : -1; food.push(cyl(0.09, 0.09, 0.018, i % 3 ? 0xf2b7a2 : 0xc8553c, s * 0.17, LY + 0.145, z, 14, 0, s * 0.2)); food.push(rod(v3(s * 0.08, LY + 0.17, z), v3(s * 0.29, LY + 0.175 + Math.sin(i * 3) * 0.02, z + Math.cos(i * 5) * 0.09), 0.012, 0.012, i % 4 ? 0xff8f2c : 0xfff3dd, 5)); }
  // ---- a low table with stools, and the menu on an easel ----
  const TX = 2.85, TZ = -1.25; food.push(cyl(0.44, 0.44, 0.035, OAK, TX, 0.56, TZ, 30), cyl(0.45, 0.45, 0.014, OAK2, TX, 0.54, TZ, 30)); trim.push(cyl(0.028, 0.028, 0.52, 0x34383c, TX, 0.28, TZ, 10), cyl(0.24, 0.26, 0.025, 0x34383c, TX, 0.02, TZ, 24));
  for (const [i, a] of [0.5, 2.5, 4.6].entries()) { const x = TX + Math.cos(a) * 0.78, z = TZ + Math.sin(a) * 0.78, c = i === 1 ? CREAM : CORAL; trim.push(soft(0.32, 0.05, 0.32, 0.022, c, x, 0.4, z), soft(0.27, 0.05, 0.27, 0.02, c, x, 0.36, z)); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) trim.push(rod(v3(x + u * 0.11, 0.37, z + v * 0.11), v3(x + u * 0.15, 0, z + v * 0.15), 0.02, 0.016, c, 6)); }
  for (const [x, z, a] of [[-0.16, 0.12, 0.5], [0.17, -0.12, -0.6]]) food.push(cyl(0.15, 0.11, 0.02, 0xf8f4ea, TX + x, 0.587, TZ + z, 22), loaf(TX + x, 0.625, TZ + z, { len: 0.25, ry: a }), box(0.17, 0.016, 0.04, 0x64ad38, TX + x, 0.632, TZ + z + 0.03, a)); for (const [x, z] of [[-0.2, -0.17], [0.2, 0.19]]) food.push(cyl(0.036, 0.03, 0.12, 0x7a4526, TX + x, 0.635, TZ + z, 12), cyl(0.036, 0.036, 0.035, 0xf4e6cc, TX + x, 0.7, TZ + z, 12), rod(v3(TX + x, 0.64, TZ + z), v3(TX + x + 0.03, 0.8, TZ + z), 0.005, 0.005, CORAL, 5));
  const EX = 1.62, EZ = 0.72; for (const s of [-1, 1]) food.push(rod(v3(EX + s * 0.26, 0, EZ + 0.14), v3(EX + s * 0.22, 1.12, EZ - 0.04), 0.018, 0.016, OAK2, 6)); food.push(rod(v3(EX, 0, EZ - 0.3), v3(EX, 1.08, EZ - 0.06), 0.016, 0.014, OAK2, 6), box(0.56, 0.78, 0.02, OAK2, EX, 0.68, EZ + 0.032, 0, -0.16));

  const shine = gloss.clone(); shine.metalness = 0.04;
  const paintwork = washAtNight(shine, 0xffb070, 0xffc890, 0.2, 2.4, 0.42); MIRRORS.push([paintwork, 1]);
  const dark = new THREE.MeshStandardMaterial({ color: 0x20343a, roughness: 0.06, metalness: 0.45 }); MIRRORS.push([dark, 1.5]);
  const lit = (map, day, night) => boostAtNight(new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, roughness: 0.5 }), day, night);
  g.add(mesh(merge(body), paintwork), mesh(merge(windows), dark), mesh(merge(trim), solid), mesh(merge(food), lamplit(1.0, 2.9, 0.62)), mesh(merge(bulbs), bulbMaterial(), false));
  const clear = new THREE.Mesh(merge(glass), new THREE.MeshStandardMaterial({ color: 0xcfe4e0, transparent: true, opacity: 0.05, roughness: 0.05, metalness: 0, depthWrite: false })); clear.renderOrder = 2; g.add(clear);
  const side = lit(sideSign(), 0.08, 0.75), put = (w, h, m, x, y, z, ry, rx = 0) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.rotation.set(rx, ry, 0, 'YXZ'); q.position.set(x, y, z); g.add(q); };
  for (const s of [-1, 1]) put(1.94, 0.364, side, s * 0.857, 0.815, -0.66, s * Math.PI / 2);
  { const y = 2.46, z = 0.53; g.add(mesh(merge([soft(1.36, 0.36, 0.06, 0.03, CREAM, 0, y, z - 0.035), ...[-0.45, 0.45].map((x) => box(0.05, 0.2, 0.05, GOLD, x, 2.3, z - 0.04))]), paintwork)); put(1.28, 0.293, lit(noseSign(), 0.1, 0.85), 0, y, z + 0.001, 0); }
  put(0.5, 0.72, lit(menuBoard(), 0.08, 0.5), EX, 0.68, EZ + 0.046, 0, -0.16);
  g.add(lightPools([{ x: 1.7, y: 0.05, z: -0.9, r: 6.5, hy: 2.2, halo: 0 }, { x: -1.5, y: 0.05, z: -0.9, r: 4.5, hy: 2.2, halo: 0 }], { power: 0.8, color: 0xffc27a }));
  return g;
}
