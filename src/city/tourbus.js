// Ho Chi Minh City's red open-top sightseeing bus, rebuilt 2026-12-26 from photos (KKday: side view; mia.vn: front three-quarter; vietbalotour.com;
// a night picture of the city tour): curved shell with real openings, a raked clear screen on the top deck with a red pillar behind it, an open slot
// under the red rail, one long black window band below, LED board, slanted lamps, yellow plate; warm light below and violet light above at night.
// Guesses: the inside of the lower deck, the stair and the rear lamps. Metres; +z is the front, the ground at y 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { v3, box, cyl, rod, paint, solid } from './kit.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { gloss, metal, headlight, taillight } from './cars.js';
import { glowAtNight, boostAtNight } from './paint.js';
import { ART, SIGNS, livery, signs } from './tourbusArt.js';

// a box with one soft bevel: cheap enough for sixty seats
const soft = (w, h, d, r, color, x = 0, y = 0, z = 0, rx = 0) => { const g = new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)); g.rotateX(rx); return paint(g.translate(x, y, z), color); };

export const DECK_FLOOR = 2.75;
export const DECK_SEATS = [];
for (let z = -4.6; z <= 2.6; z += 1.03) for (const x of [-0.76, -0.3, 0.3, 0.76]) DECK_SEATS.push([x, z]);
export const GUIDE_SPOT = [0.45, 3.85]; // standing at the front of the top deck

const AXLES = [3.65, -2.75], R = 0.5, BACK = -5.9;
const RED = 0xe3241a, DARK = 0x111316, CHROME = 0xd5dae0, SEAT = 0xc92a24;
const lerp = (list, x) => { let i = 1; while (i < list.length - 1 && x > list[i][0]) i++; const [a, b] = list[i - 1], [c, d] = list[i]; return b + (d - b) * Math.min(1.2, Math.max(-0.2, (x - a) / (c - a))); };
// ---- the shell as a surface: half width and the nose and tail lines, by height ----
const half = (y) => 1.25 - (y < 0.75 ? 0.06 * ((0.75 - y) / 0.35) ** 2 : 0) - (y > 2.3 ? 0.05 * ((y - 2.3) / 1.4) ** 1.5 : 0);
const NOSE = [[0.36, 5.74], [0.5, 5.83], [0.66, 5.88], [0.9, 5.9], [1.2, 5.895], [1.6, 5.86], [2.0, 5.81], [2.45, 5.73], [2.75, 5.65], [2.98, 5.55], [3.42, 5.09], [3.9, 4.6]];
const TAIL = [[0.36, 5.8], [0.6, 5.88], [1.2, 5.9], [2.6, 5.88], [3.72, 5.8]];
// the plan of an end: a softly bowed face running round into the sides (a superellipse), by length along it: t 0 the middle, 1 where the side begins
const planOf = (D, n) => {
  const p = []; let L = 0;
  for (let i = 0; i <= 240; i++) { const a = (i / 240) * Math.PI / 2, x = Math.sin(a) ** (2 / n), d = 1 - Math.cos(a) ** (2 / n); if (i) L += Math.hypot((x - p[i - 1][1]) * 1.25, (d - p[i - 1][2]) * D); p.push([L, x, d]); }
  return (t) => { const s = Math.sign(t) || 1, u = Math.abs(t) * L; if (u >= L) return [s, 1 + (u - L) / D]; let a = 0, b = 240; while (b - a > 1) { const m = (a + b) >> 1; p[m][0] < u ? (a = m) : (b = m); } const k = (u - p[a][0]) / (p[b][0] - p[a][0] || 1); return [s * (p[a][1] + (p[b][1] - p[a][1]) * k), p[a][2] + (p[b][2] - p[a][2]) * k]; };
};
const ENDS = { 1: { D: 0.52, plan: planOf(0.52, 3.3), line: NOSE }, [-1]: { D: 0.24, plan: planOf(0.24, 3.6), line: TAIL } };
const skin = (end, t, y) => { const { D, plan, line } = ENDS[end], [x, d] = plan(t); return v3(x * half(y), y, end * (lerp(line, y) - D * d)); };
const edge = (end, y) => end * (lerp(ENDS[end].line, y) - ENDS[end].D);   // z where the side wall starts

const raw = (pos, nor, extra, name, size) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute(name, new THREE.Float32BufferAttribute(extra, size)); return g; };
const artUV = (s, y, z) => { const u = (z - ART.z0) / 12; return [s > 0 ? 1 - u : u, (y - ART.y0) / (ART.y1 - ART.y0)]; };
// a piece of the front or back face. y0, y1: heights, or functions of t. `look`: a colour, 'art' (the side's picture carried round), or a strip of SIGNS
function face(end, y0, y1, t0, t1, look, { out = 0, ny = 6, nt = 14 } = {}) {
  if (t1 < t0) [t0, t1] = [t1, t0];
  const at = (f, t) => (typeof f === 'function' ? f(t) : f), c = typeof look === 'number' && new THREE.Color(look), pos = [], nor = [], ex = [], grid = [];
  for (let i = 0; i <= ny; i++) for (let j = 0; j <= nt; j++) {
    const t = t0 + (t1 - t0) * j / nt, a = at(y0, t), y = a + (at(y1, t) - a) * i / ny, e = 0.004;
    const n = skin(end, t + e, y).sub(skin(end, t - e, y)).cross(skin(end, t, y + e).sub(skin(end, t, y - e))).normalize(), p = skin(end, t, y);
    if (n.x * p.x + n.z * end < 0) n.negate();
    p.addScaledVector(n, out);
    const s = Math.sign(t0 + t1) || 1;
    grid.push([p, n, c ? [c.r, c.g, c.b] : look === 'art' ? artUV(s, y, p.z) : [end > 0 ? j / nt : 1 - j / nt, 1 - (look[1] + (look[0] - look[1]) * i / ny)]]);
  }
  const put = (k) => { const [p, n, q] = grid[k]; pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); ex.push(...q); };
  for (let i = 0; i < ny; i++) for (let j = 0; j < nt; j++) { const a = i * (nt + 1) + j, b = a + nt + 1, q = [a, a + 1, b, a + 1, b + 1, b]; for (const k of end > 0 ? q : q.reverse()) put(k); }
  return raw(pos, nor, ex, c ? 'color' : 'uv', c ? 3 : 2);
}
// a flat drawing in (z, y), with holes, laid on the curved side wall
const tess = new TessellateModifier(0.4, 6);
function side(points, s, look, { out = 0, holes = [] } = {}) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y))); shape.holes = holes.map((h) => new THREE.Path(h.map(([z, y]) => new THREE.Vector2(z, y))));
  let g = new THREE.ShapeGeometry(shape).toNonIndexed(); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = tess.modify(g);
  const p = g.attributes.position, pos = [], nor = [], ex = [], c = typeof look === 'number' && new THREE.Color(look);
  for (let i = 0; i < p.count; i += 3) for (const k of s > 0 ? [i, i + 2, i + 1] : [i, i + 1, i + 2]) {
    const z = p.getX(k), y = p.getY(k), slope = (half(y + 0.01) - half(y - 0.01)) / 0.02, l = Math.hypot(1, slope);
    pos.push(s * (half(y) + out), y, z); nor.push(s / l, -slope / l, 0); ex.push(...(c ? [c.r, c.g, c.b] : artUV(s, y, z)));
  }
  return raw(pos, nor, ex, c ? 'color' : 'uv', c ? 3 : 2);
}
// the thickness of the wall round an opening
function reveal(points, s, depth, color) {
  const c = new THREE.Color(color), pos = [], n = points.length;
  points.forEach(([z, y], i) => { const [Z, Y] = points[(i + 1) % n], a = [s * half(y), y, z], b = [s * half(Y), Y, Z], d = [a[0] - s * depth, y, z], e = [b[0] - s * depth, Y, Z]; pos.push(...a, ...b, ...d, ...b, ...e, ...d); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(pos.map((_, i) => [c.r, c.g, c.b][i % 3]), 3)); return g;
}
const round = (pts, r = 0.08, n = 5) => pts.flatMap((p, i) => {
  const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], to = (q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(r, l / 2) / l; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }, u = to(a), v = to(b);
  return Array.from({ length: n + 1 }, (_, j) => { const t = j / n; return [0, 1].map((k) => (1 - t) ** 2 * u[k] + 2 * t * (1 - t) * p[k] + t * t * v[k]); });
});
const tube = (pts, r, color, seg = 60) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), seg, r, 8), color);

// ---- the lines of the side wall, [z, y], from the side photo ----
const DOORLINE = [[4.95, 1.14], [4.36, 2.45]];                                              // the back edge of the driver's window
const BAND = round([[4.28, 1.36], [3.86, 2.34], [-1.34, 2.34], [-1.34, 1.36]], 0.1);         // the lower deck's window band
const SLOT = round([[3.02, 3.13], [2.78, 3.42], [-4.42, 3.42], [-4.02, 3.13]], 0.05);        // the open slot under the rail
const TOP = [[4.72, 2.98], [4.3, 3.42], [3.88, 3.85], [3.74, 3.88], [3.6, 3.84], [3.36, 3.66], [3.18, 3.58], [2.95, 3.55], [-4.2, 3.55], [-4.45, 3.58], [-4.72, 3.68], [-4.95, 3.72]];
function wall(door) {
  const out = [], arch = (z) => { const r = 0.63, a0 = Math.asin((0.42 - R) / r); for (let i = 0; i <= 26; i++) { const a = a0 + (Math.PI - 2 * a0) * i / 26; out.push([z + Math.cos(a) * r, R + Math.sin(a) * r]); } };
  for (let y = 0.42; y < 1.14; y += 0.09) out.unshift([edge(1, y), y]);
  arch(AXLES[0]); arch(AXLES[1]);
  for (let y = 0.42; y < 3.72; y += 0.22) out.push([edge(-1, y), y]);
  out.push([edge(-1, 3.72), 3.72], ...[...TOP].reverse());
  for (let y = 2.98; y > 2.45; y -= 0.1) out.push([edge(1, y), y]);
  if (door) return [...out.slice(5), [edge(1, 2.45), 2.45], [4.42, 2.42], [4.42, 0.5], [edge(1, 0.5), 0.5], [edge(1, 0.42), 0.42]];
  return [...out, [edge(1, 2.45), 2.45], DOORLINE[1], DOORLINE[0], [edge(1, 1.14), 1.14]];
}
// a steel coach wheel: deep dish, hand holes, a ring of nuts, the hub in front
function coachWheel(x, z) {
  const s = Math.sign(x), out = [], turn = (pts, seg, col) => paint(new THREE.LatheGeometry(pts.map(([r, d]) => new THREE.Vector2(r * R, d)), seg).rotateZ(-s * Math.PI / 2).translate(x, R, z), col), STEEL = 0xc3c8cd;
  out.push(turn([[0.6, -0.15], [0.9, -0.155], [0.985, -0.12], [1, -0.07], [1, 0.07], [0.985, 0.12], [0.93, 0.15], [0.7, 0.155], [0.64, 0.14]], 40, 0x17181a), turn([[0.66, 0.145], [0.635, 0.155], [0.605, 0.14], [0.59, 0.05], [0.56, 0.02], [0.4, 0.075], [0.3, 0.085], [0.24, 0.085]], 40, STEEL));
  out.push(turn([[0.25, 0.08], [0.23, 0.15], [0.17, 0.175], [0, 0.18]], 20, 0x9da3a9));
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, at = (r, d) => [x + s * d, R + Math.cos(a) * r * R, z + Math.sin(a) * r * R]; const hole = new THREE.CylinderGeometry(0.036, 0.036, 0.012, 12).rotateZ(Math.PI / 2); hole.translate(...at(0.475, 0.054)); out.push(paint(hole, 0x202225)); const nut = new THREE.CylinderGeometry(0.013, 0.015, 0.035, 6).rotateZ(Math.PI / 2); nut.translate(...at(0.33, 0.095)); out.push(paint(nut, 0x7d8388)); }
  return out;
}

export function doubleDecker() {
  const art = { 1: [], [-1]: [] }, red = [], trim = [], shine = [], lamps = [], tails = [], board = [], inside = [], warm = [], violet = [], tint = [], clear = [];
  const driver = [[edge(1, 1.14) + 0.02, 1.14], DOORLINE[0], DOORLINE[1], ...[2.45, 2.1, 1.75, 1.4].map((y) => [edge(1, y) + 0.02, y])];
  // the picture sheets end where the wall ends, so nothing shows a seam
  for (const s of [1, -1]) {
    art[s].push(side(wall(s < 0), s, 'art', { holes: [BAND, SLOT] }), face(1, 0.42, 1.08, 0, s, 'art', { ny: 9 }), face(-1, 0.42, 3.72, 0, s, 'art', { ny: 14, nt: 10 }));
    // ---- lower deck: black band with five panes and slim frames, the driver's window, the door on the kerb side ----
    const panes = []; for (let i = 0; i < 5; i++) { const w = 1.02, z = -1.26 + i * 1.045; panes.push(round(i < 4 ? [[z + w, 1.44], [z + w, 2.26], [z, 2.26], [z, 1.44]] : [[z + 0.98, 1.44], [z + 0.67, 2.26], [z, 2.26], [z, 1.44]], 0.05, 3)); }
    trim.push(reveal(BAND, s, 0.05, DARK), side(BAND, s, DARK, { out: -0.018, holes: panes }), reveal(SLOT, s, 0.09, 0x9d1a12));
    tint.push(side(BAND, s, 0x1c262c, { out: -0.03 }));
    for (let i = 0; i < 4; i++) trim.push(box(0.012, 0.03, 0.96, 0x2a2e33, s * 1.236, 2.02, -0.75 + i * 1.045));   // the sliding top lights
    const post = (a, b, w) => { const [z, y] = a, [Z, Y] = b; return side([[z, y], [z - w, y], [Z - w, Y], [Z, Y]], s, DARK, { out: 0.003 }); };
    if (s > 0) tint.push(side(driver, s, 0x1c262c, { out: -0.012 }));
    if (s > 0) trim.push(post([DOORLINE[0][0] + 0.06, 1.14], [DOORLINE[1][0] + 0.06, 2.45], 0.07), side([[edge(1, 1.2), 1.2], [4.92, 1.2], [4.95, 1.12], [edge(1, 1.12), 1.12]], s, DARK, { out: 0.003 }), side([[edge(1, 2.45), 2.45], [4.36, 2.45], [4.4, 2.37], [edge(1, 2.37), 2.37]], s, DARK, { out: 0.003 }));
    if (s < 0) {   // two leaves with a rubber edge between, a step light under them
      const leaf = round([[5.24, 0.5], [5.24, 2.38], [4.44, 2.38], [4.46, 0.5]], 0.05, 3), glassy = [round([[5.18, 0.6], [5.18, 2.28], [4.88, 2.28], [4.88, 0.6]], 0.05, 3), round([[4.82, 0.6], [4.82, 2.28], [4.52, 2.28], [4.52, 0.6]], 0.05, 3)];
      const jamb = [[5.2, 0.5], ...[0.5, 0.8, 1.1, 1.5, 1.9, 2.2, 2.45].map((y) => [edge(1, y) + 0.05, y]), [5.2, 2.45]];
      trim.push(side(leaf, s, DARK, { out: 0.012, holes: glassy }), side(jamb, s, DARK, { out: 0.004 }), side([[4.4, 2.36], [5.26, 2.36], [5.22, 2.47], [4.4, 2.47]], s, DARK, { out: 0.004 })); tint.push(...glassy.map((q) => side(q, s, 0x1c262c, { out: 0.006 }))); inside.push(box(0.5, 0.16, 0.8, 0x6b7077, -0.95, 0.56, 4.84), box(0.3, 0.3, 0.8, 0x565b62, -0.62, 0.78, 4.84)); for (const z of [4.94, 4.76]) shine.push(rod(v3(-1.285, 1.0, z), v3(-1.285, 1.75, z), 0.014, 0.014, CHROME, 8));
    }
    // ---- the top deck: side glass before the pillar, posts and panes in the slot, the red rail over it ----
    const wedge = [[edge(1, 2.98), 2.98], [4.72, 2.98], [4.3, 3.42], [3.9, 3.84], [edge(1, 3.84), 3.84], [edge(1, 3.42), 3.42]];
    clear.push(side(wedge, s, 0xffffff, { out: -0.01 }), side(SLOT, s, 0xffffff, { out: -0.05 }));
    trim.push(tube([v3(s * half(2.98), 2.98, 4.73), v3(s * half(3.42), 3.42, 4.31), v3(s * half(3.86), 3.86, 3.88)], 0.022, DARK, 12), tube([2.98, 3.2, 3.42, 3.64, 3.86].map((y) => v3(s * half(y), y, edge(1, y))), 0.028, DARK, 14), tube([v3(s * half(3.86), 3.86, edge(1, 3.86)), v3(s * half(3.86), 3.87, 3.86)], 0.028, DARK, 4));
    for (let z = 2.4; z > -4.1; z -= 1.08) trim.push(box(0.05, 0.31, 0.06, 0x1b1d20, s * 1.17, 3.275, z));
    red.push(tube(TOP.slice(3).map(([z, y]) => v3(s * (half(y) - 0.005), y, z)).concat(v3(s * half(3.72), 3.72, edge(-1, 3.72))), 0.05, RED, 90));
    shine.push(rod(v3(s * 1.09, 3.5, 2.7), v3(s * 1.09, 3.5, -4.3), 0.018, 0.018, CHROME, 8));
    // the inner linings
    red.push(side([[4.95, 2.78], [4.72, 2.98], [4.3, 3.42], [3.9, 3.82], [3.74, 3.85], [3.36, 3.64], [3.0, 3.5], [3.0, 2.78]], s, RED, { out: -0.03 }));
    inside.push(side(s > 0 ? [[5.02, 1.1], [4.42, 2.5], [3.8, 2.5], [4.36, 1.1]] : [[4.4, 0.6], [4.4, 2.5], [3.82, 2.5], [4.24, 1.36], [4.24, 0.6]], s, 0x4a4f55, { out: -0.06 }));
    inside.push(box(0.03, 0.4, 7.2, 0x5b5f66, s * 1.17, 2.93, -0.55), box(0.03, 0.9, 1.5, 0x5b5f66, s * 1.16, 3.18, -4.95), box(0.03, 0.72, 4.2, 0x54585f, s * 1.18, 1.0, 0.8), box(0.03, 0.2, 1.3, 0x54585f, s * 1.18, 1.26, 3.55), box(0.03, 0.3, 5.4, 0xcfd2d4, s * 1.17, 2.5, 1.4));
    violet.push(box(0.035, 0.035, 6.9, 0xffffff, s * 1.17, 3.4, -0.75), box(0.02, 0.03, 7.0, 0xffffff, s * 1.14, 2.79, -0.6)); warm.push(box(0.12, 0.02, 5.0, 0xffffff, s * 0.62, 2.575, 1.3));
    // ---- wheels in dark wells, a rubber lip round each arch ----
    for (const z of AXLES) {
      trim.push(...coachWheel(s * 1.05, z), paint(new THREE.TorusGeometry(0.635, 0.018, 6, 40, Math.PI).rotateY(Math.PI / 2).translate(s * 1.247, R, z), DARK), paint(new THREE.CylinderGeometry(0.62, 0.62, 0.5, 20, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).translate(s * 0.96, R, z), 0x08090a));
      if (z < 0) trim.push(paint(new THREE.CylinderGeometry(R, R, 0.26, 28).rotateZ(Math.PI / 2).translate(s * 0.72, R, z), 0x17181a));
    }
    shine.push(side([[3.0, 0.5], [3.0, 0.53], [-2.1, 0.53], [-2.1, 0.5]], s, CHROME, { out: 0.006 }));
    for (const z of [4.62, 1.9, 0.4, -1.4, -4.6]) lamps.push(new THREE.SphereGeometry(1, 10, 6).scale(0.012, 0.022, 0.05).translate(s * 1.23, 0.62, z));   // side markers
    // ---- the nose: slanted lamp clusters, black corners with a light line, fog lamps ----
    const t = (a) => s * a, lo = (u) => 0.86 + 0.13 * ((Math.abs(u) - 0.5) / 0.36), hi = (u) => 1.0 + 0.17 * ((Math.abs(u) - 0.5) / 0.36);
    trim.push(face(1, (u) => lo(u) - 0.025, (u) => hi(u) + 0.025, t(0.46), t(0.88), DARK, { out: 0.008, ny: 3 }), face(1, 0.46, (u) => 0.5 + 0.24 * Math.min(1, (Math.abs(u) - 0.5) / 0.2), t(0.5), t(0.96), DARK, { out: 0.01, ny: 3 }));
    clear.push(face(1, lo, hi, t(0.48), t(0.86), 0xffffff, { out: 0.035, ny: 3 }));
    for (const [u, r] of [[0.58, 0.062], [0.7, 0.07]]) { const p = skin(1, t(u), (lo(u) + hi(u)) / 2 + 0.005); lamps.push(new THREE.SphereGeometry(r, 18, 12).scale(1, 1, 0.45).translate(p.x, p.y, p.z + 0.008)); shine.push(paint(new THREE.TorusGeometry(r + 0.008, 0.007, 6, 24).translate(p.x, p.y, p.z + 0.015), CHROME)); }
    const lamp = (g) => { g.deleteAttribute('color'); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
    lamps.push(lamp(face(1, (u) => lo(u) + 0.004, (u) => lo(u) + 0.026, t(0.49), t(0.86), 0xffffff, { out: 0.03, ny: 1 })), lamp(face(1, 0.585, 0.61, t(0.62), t(0.93), 0xffffff, { out: 0.018, ny: 1 })));
    // the black surround of the windscreen
    trim.push(face(1, 1.08, 1.2, 0, s, DARK, { out: 0.004, ny: 2 }), face(1, 2.36, 2.45, 0, s, DARK, { out: 0.004, ny: 2 }), face(1, 1.18, 2.38, t(0.87), s, DARK, { out: 0.004 }), face(1, 2.96, 3.02, 0, s, DARK, { out: 0.006, ny: 1 }));
    tint.push(face(1, 1.18, 2.38, 0, t(0.88), 0x1c262c, { ny: 8 })); clear.push(face(1, 3.0, 3.86, 0, s, 0xffffff, { ny: 6 }));
    // ---- the drooping mirrors: arm, housing, glass ----
    trim.push(tube([v3(s * 1.16, 2.52, 5.35), v3(s * 1.36, 2.6, 5.72), v3(s * 1.47, 2.5, 6.0), v3(s * 1.48, 2.28, 6.05)], 0.028, DARK, 24), soft(0.22, 0.5, 0.13, 0.06, DARK, s * 1.48, 2.06, 6.05), soft(0.2, 0.18, 0.12, 0.05, DARK, s * 1.47, 1.7, 6.03), rod(v3(s * 1.2, 1.75, 5.5), v3(s * 1.45, 1.72, 6.0), 0.016, 0.016, DARK, 8));
    shine.push(box(0.17, 0.42, 0.006, 0xbfd2e2, s * 1.48, 2.06, 5.982), box(0.16, 0.13, 0.006, 0xbfd2e2, s * 1.47, 1.7, 5.968));
    // ---- the back: tall lamp clusters ----
    trim.push(face(-1, 0.92, 1.62, t(0.72), t(0.93), DARK, { out: 0.008, nt: 5 }));
    for (const y of [1.06, 1.26, 1.46]) { const p = skin(-1, t(0.825), y); (y > 1.4 ? lamps : tails).push(new THREE.SphereGeometry(0.075, 16, 10).scale(1, 1, 0.35).translate(p.x, y, p.z - 0.01)); }
    tails.push(new THREE.BoxGeometry(0.34, 0.035, 0.02).translate(s * 0.5, 3.56, -5.84));
  }
  // ---- across the front: name band, LED board, grille, plate, wipers ----
  board.push(face(1, 2.45, 2.98, -1, 1, SIGNS.band, { ny: 5, nt: 36 }), face(-1, 2.55, 3.1, -0.78, 0.78, SIGNS.rear, { out: 0.004, nt: 16 }));
  { const g = new THREE.PlaneGeometry(1.5, 0.17), uv = g.attributes.uv, at = (g, [a, b]) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - (b + (a - b) * u.getY(i))); return g.toNonIndexed(); };
    board.push(at(g.rotateX(-0.12).translate(0, 2.25, 5.7), SIGNS.led), at(new THREE.PlaneGeometry(0.44, 0.13).translate(0, 0.6, 5.93), SIGNS.plate), at(new THREE.PlaneGeometry(0.44, 0.13).rotateY(Math.PI).translate(0, 0.78, -5.93), SIGNS.plate)); }
  trim.push(box(0.5, 0.18, 0.02, DARK, 0, 0.6, 5.912), box(0.5, 0.18, 0.02, DARK, 0, 0.78, -5.912), box(1.62, 0.24, 0.05, DARK, 0, 2.24, 5.66));
  trim.push(face(1, (u) => 0.8 + 0.03 * Math.abs(u), (u) => 0.98 - 0.05 * Math.abs(u), -0.42, 0.42, DARK, { out: 0.01, ny: 3 }));
  for (const y of [0.845, 0.89, 0.935]) { const pts = [-0.38, -0.2, 0, 0.2, 0.38].map((t) => skin(1, t, y).add(v3(0, 0, 0.02))); shine.push(tube(pts, y === 0.89 ? 0.013 : 0.006, CHROME, 16)); }
  shine.push(paint(new THREE.TorusGeometry(0.052, 0.011, 8, 28).scale(1.35, 1, 1).translate(0, 0.89, 5.93), CHROME));
  trim.push(tube([-1, -0.8, -0.5, 0, 0.5, 0.8, 1].map((t) => skin(1, t, 3.86)), 0.032, DARK, 50));   // the top bar of the upper screen
  for (const x of [-0.78, 0.12]) { const a = skin(1, x * 0.75, 1.16), b = v3(x + 0.72, 1.62, lerp(NOSE, 1.62) - 0.02); a.z += 0.035; b.z += 0.03; trim.push(rod(a, b, 0.014, 0.01, DARK, 6), rod(v3(b.x - 0.42, b.y - 0.34, b.z + 0.035), v3(b.x + 0.12, b.y + 0.26, b.z - 0.01), 0.008, 0.008, 0x050607, 6)); }
  // ---- across the back: window, engine louvres, bumper ----
  trim.push(face(-1, 1.68, 2.42, -0.7, 0.7, DARK, { out: 0.006 })); tint.push(face(-1, 1.74, 2.36, -0.66, 0.66, 0x1c262c, { out: 0.012 })); trim.push(face(-1, 0.42, 0.64, -1, 1, DARK, { out: 0.014, ny: 2 }), face(-1, 0.94, 1.56, -0.6, 0.6, 0x1a1c1f, { out: 0.006 }));
  for (let i = 0; i < 7; i++) trim.push(box(1.42, 0.03, 0.03, 0x34383d, 0, 1.0 + i * 0.083, -5.925, 0, 0.5));
  red.push(tube([-1, -0.75, -0.4, 0, 0.4, 0.75, 1].map((t) => skin(-1, t, 3.72)), 0.05, RED, 40));
  // ---- the decks: floors, the lit ceiling, the front dash, the stair ----
  inside.push(box(2.36, 0.06, 10.75, 0x4d5259, 0, DECK_FLOOR - 0.03, -0.35), box(2.3, 0.03, 6.6, 0xe6e4de, 0, 2.6, 2.05), box(2.3, 0.05, 10.6, 0x2f3338, 0, 0.62, -0.3), box(2.34, 1.96, 0.05, 0x3a3f45, 0, 1.63, -1.42), box(2.3, 0.94, 0.03, 0x5b5f66, 0, 3.2, -5.68));
  trim.push(box(2.3, 0.1, 10.9, DARK, 0, 0.45, -0.1)); for (let z = -5.4; z < 3; z += 0.3) inside.push(box(0.5, 0.008, 0.02, 0x7a8088, 0, DECK_FLOOR + 0.003, z));
  inside.push(soft(2.0, 0.3, 0.42, 0.1, 0x25292e, 0, 1.12, 5.22), soft(0.52, 0.12, 0.5, 0.05, 0x30343a, 0.56, 1.02, 4.5), soft(0.5, 0.72, 0.12, 0.05, 0x30343a, 0.56, 1.42, 4.24, -0.1), paint(new THREE.TorusGeometry(0.22, 0.02, 8, 28).rotateX(-1.0).translate(0.56, 1.38, 4.98), 0x15171a), rod(v3(0.56, 1.36, 4.98), v3(0.56, 1.1, 5.16), 0.03, 0.03, 0x15171a, 8));
  for (let z = -0.95; z < 3.7; z += 0.86) for (const x of [-0.9, -0.45, 0.45, 0.9]) inside.push(soft(0.4, 0.1, 0.4, 0.04, 0x3a62a0, x, 1.08, z), soft(0.4, 0.62, 0.09, 0.04, 0x3a62a0, x, 1.42, z - 0.22, -0.1), box(0.3, 0.1, 0.02, 0xe7e2d6, x, 1.66, z - 0.275, 0, -0.1));
  for (const [x, z] of [[-0.24, 0.3], [0.24, 0.3], [-0.24, 2.3], [0.24, 2.3], [0.1, 3.9]]) shine.push(cyl(0.017, 0.017, 1.95, 0xf0b52a, x, 1.62, z, 8));   // yellow grab poles
  inside.push(soft(2.2, 0.24, 0.16, 0.06, 0x3a3f46, 0, 2.87, 4.72));
  shine.push(rod(v3(-0.9, 3.25, 4.86), v3(0.9, 3.25, 4.86), 0.018, 0.018, CHROME, 8), ...[-0.9, 0, 0.9].map((x) => rod(v3(x, 3.05, 4.9), v3(x, 3.25, 4.86), 0.014, 0.014, CHROME, 8)));
  { const sheet = (y, z, c, k) => { const line = Array.from({ length: 41 }, (_, i) => skin(1, i / 20 - 1, y)), sh = new THREE.Shape([...line.map((p) => new THREE.Vector2(p.x * k, -p.z + (1 - k))), new THREE.Vector2(1.2, -z), new THREE.Vector2(-1.2, -z)]); return paint(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2).translate(0, y, 0), c); };
    inside.push(sheet(2.975, 4.7, 0x33383e, 0.992), sheet(1.1, 5.0, 0x1b1e22, 0.98)); }   // the shelf under the upper screen and the top of the dash, both cut to the nose
  // the stair well: a dark opening with lit step edges, a rail on three sides
  inside.push(box(0.66, 0.012, 1.2, 0x0c0d0f, -0.8, DECK_FLOOR + 0.004, 3.72)); for (let i = 0; i < 4; i++) warm.push(box(0.6, 0.006, 0.025, 0xffffff, -0.8, DECK_FLOOR + 0.013, 3.25 + i * 0.28));
  for (const y of [0.45, 0.88]) shine.push(tube([v3(-0.44, DECK_FLOOR + y, 4.34), v3(-0.44, DECK_FLOOR + y, 3.8), v3(-0.44, DECK_FLOOR + y, 3.16), v3(-0.5, DECK_FLOOR + y, 3.1), v3(-1.1, DECK_FLOOR + y, 3.1)], 0.018, CHROME, 30));
  for (const [x, z] of [[-0.44, 4.34], [-0.44, 3.72], [-0.45, 3.13], [-1.08, 3.1]]) shine.push(cyl(0.018, 0.018, 0.9, CHROME, x, DECK_FLOOR + 0.45, z, 8));
  // ---- top-deck seats: moulded shells with a head bolster and a grab bar for the row behind ----
  const upper = [];
  for (const [x, z] of DECK_SEATS) {
    upper.push(soft(0.42, 0.1, 0.42, 0.045, SEAT, x, DECK_FLOOR + 0.385, z), soft(0.42, 0.56, 0.075, 0.035, SEAT, x, DECK_FLOOR + 0.67, z - 0.25, -0.1), soft(0.3, 0.13, 0.05, 0.022, 0xf0c33a, x, DECK_FLOOR + 0.83, z - 0.23, -0.1));
    trim.push(soft(0.4, 0.5, 0.03, 0.014, 0x23262a, x, DECK_FLOOR + 0.66, z - 0.298, -0.1), box(0.05, 0.34, 0.3, 0x2b2f34, x, DECK_FLOOR + 0.17, z - 0.02));
    shine.push(rod(v3(x - 0.16, DECK_FLOOR + 0.98, z - 0.3), v3(x + 0.16, DECK_FLOOR + 0.98, z - 0.3), 0.014, 0.014, CHROME, 6));
  }
  // lamplight inside shows each thing in its own colour, not one flat glow
  const lit = (m, color, k) => { glowAtNight(m, color, k); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;'); }; m.customProgramCacheKey = () => 'busLit'; return m; };
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), shapeOnly = (list) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));
  const paintwork = (map, glowMap, base, extra) => boostAtNight(new THREE.MeshPhysicalMaterial({ map, emissive: 0xffffff, emissiveMap: glowMap, roughness: 0.32, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide }), base, extra);
  return [
    { geo: mergeGeometries(red), mat: gloss },
    { geo: mergeGeometries(trim), mat: solid },
    { geo: mergeGeometries(shine), mat: metal },
    { geo: shapeOnly(lamps), mat: headlight },
    { geo: shapeOnly(tails), mat: taillight },
    // the paint lights itself a little, so it stays bright on the shaded side
    ...[1, -1].map((s) => { const map = livery(s > 0); return { geo: mergeGeometries(art[s]), mat: paintwork(map, map, 0.22, 0.02) }; }),
    { geo: shapeOnly(board), mat: paintwork(signs(false), signs(true), 1.3, 1.7) },
    { geo: mergeGeometries(inside), mat: lit(std({ roughness: 0.7, side: THREE.DoubleSide }), 0xffcf96, 1.5) },
    { geo: mergeGeometries(upper), mat: glowAtNight(std({ roughness: 0.55 }), 0x7a3cff, 0.11) },
    { geo: mergeGeometries(warm), mat: glowAtNight(std({ roughness: 0.5 }), 0xffe2b4, 1.7) },
    { geo: mergeGeometries(violet), mat: glowAtNight(std({ roughness: 0.5 }), 0x8a5cff, 3) },
    { geo: mergeGeometries(tint), mat: std({ roughness: 0.05, metalness: 0.5, envMapIntensity: 1.6, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }) },
    { geo: mergeGeometries(clear), mat: std({ color: 0xcfe8f5, roughness: 0.03, metalness: 0.4, envMapIntensity: 1.8, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }) },
  ];
}
