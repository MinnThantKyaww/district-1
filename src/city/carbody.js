// Vehicle bodies built like the real thing: a side wall that runs all the way round the plan outline (so bumper, wing and door are one
// skin), a crowned bonnet and boot, a separate glasshouse, and lamps, grilles and door gaps laid into the skin instead of stuck on it.
// Shapes are judged from street photos of common Saigon saloons, compact electric SUVs and city buses; no maker's badge is copied.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './kit.js';

const V2 = (a) => new THREE.Vector2(...a);
export const ease = (points, z) => {                                       // smooth value through [z, value] pairs (z rising)
  if (z <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) if (z <= points[i][0]) {
    const [z0, a] = points[i - 1], [z1, b] = points[i], h = z1 - z0, t = (z - z0) / h;
    const sl = (k) => (k <= 0 || k >= points.length - 1 ? (points[Math.min(k + 1, points.length - 1)][1] - points[Math.max(k - 1, 0)][1]) / (points[Math.min(k + 1, points.length - 1)][0] - points[Math.max(k - 1, 0)][0]) : ((points[k + 1][1] - points[k - 1][1]) / (points[k + 1][0] - points[k - 1][0])));
    const m0 = sl(i - 1) * h, m1 = sl(i) * h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b + (t3 - t2) * m1;
  }
  return points.at(-1)[1];
};

// faces of a point grid, shaded as one surface, then dealt out by kind(i, j) into separate geometries (null = no face)
function deal(R, C, at, kind, colors) {
  const pos = [], idx = [], tag = [];
  for (let i = 0; i <= R; i++) for (let j = 0; j <= C; j++) pos.push(...at(i, j));
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { const k = kind(i, j); if (!k) continue; const a = i * (C + 1) + j, b = a + C + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); tag.push(k, k); }
  return { pos, idx, tag, colors };
}
// several grids welded together before the normals are worked out, so there is no seam between bonnet and wing
function weld(grids) {
  const pos = [], idx = [], tag = [];
  for (const g of grids) { const o = pos.length / 3; for (const p of g.pos) pos.push(p); for (const i of g.idx) idx.push(i + o); tag.push(...g.tag); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const w = mergeVertices(g, 1e-4), P = w.attributes.position, I = w.index.array;
  w.computeVertexNormals(); const N = w.attributes.normal, out = {};
  for (const k of new Set(tag)) {
    const map = new Map(), p = [], n = [], ix = [];
    for (let f = 0; f < tag.length; f++) if (tag[f] === k) { const a = I[f * 3], b = I[f * 3 + 1], c = I[f * 3 + 2]; if (a === b || b === c || a === c) continue;
      for (const v of [a, b, c]) { if (!map.has(v)) { map.set(v, p.length / 3); p.push(P.getX(v), P.getY(v), P.getZ(v)); n.push(N.getX(v), N.getY(v), N.getZ(v)); } ix.push(map.get(v)); } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); q.setIndex(ix); out[k] = q;
  }
  return out;
}

// The skin. outline: half plan [x, z] from the middle of the nose round to the middle of the tail. rows(z) gives the heights of the rows at z,
// inset(y, z, front) how far the skin steps in. arches: [{ z, y, r }].
export function skin({ outline, rows, inset, arches = [], crown = 0.05, sill, kind = () => 'paint', across = 14, topKind = () => 'paint', cols = [] }) {
  const fine = new THREE.CatmullRomCurve3(outline.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal').getSpacedPoints(400);
  const len = [0]; for (let i = 1; i < fine.length; i++) len.push(len[i - 1] + fine[i].distanceTo(fine[i - 1]));
  const L = len.at(-1);
  const plan = (s) => {
    const q = THREE.MathUtils.clamp(s / L, 0, 1) * 400, i = Math.min(399, Math.floor(q)), t = q - i, a = fine[i], b = fine[i + 1];
    const e = fine[Math.max(0, i - 3)], f = fine[Math.min(400, i + 4)], dx = f.x - e.x, dz = f.z - e.z, l = Math.hypot(dx, dz);
    const n = s < 0.01 ? [0, 1] : s > L - 0.01 ? [0, -1] : [-dz / l, dx / l];
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, nx: n[0], nz: n[1] };
  };
  const sAt = (z) => { let lo = 0, hi = L; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; plan(m).z > z ? (lo = m) : (hi = m); } return lo; };   // where the outline passes z
  const bottom = (z, x) => { let y = sill; if (x > 0.5) for (const a of arches) { const d = Math.abs(z - a.z); if (d < a.r) y = Math.max(y, a.y + Math.sqrt(a.r * a.r - d * d)); } return y; };
  // a point on the skin at distance s round the outline and height y, lifted off it by `off`
  const at = (s, y, side = 1, off = 0) => { const p = plan(s), d = off - inset(y, p.z, p.nz); return [side * (p.x + p.nx * d), y, p.z + p.nz * d]; };
  // columns: even steps, and tight ones round every wheel arch so its edge is a true curve
  let S = []; for (let i = 0; i <= 44; i++) S.push((i / 44) * L);
  for (const a of arches) { const lo = sAt(a.z + a.r), hi = sAt(a.z - a.r); S = S.filter((s) => s < lo - 0.02 || s > hi + 0.02); for (let k = 0; k <= 18; k++) S.push(sAt(a.z + a.r * 0.9999 * Math.cos((k / 18) * Math.PI))); }
  S.push(...cols.map((c) => (Array.isArray(c) ? sAt(c[0]) : c))); S = [...new Set(S)].sort((a, b) => a - b).filter((s, i, l) => !i || s - l[i - 1] > 1e-4);
  const M = S.length - 1, NR = rows(0).length - 1, grids = [], P = S.map((s) => { const p = plan(s), r = rows(p.z), b = bottom(p.z, p.x); return r.map((y) => { const yy = Math.max(y, Math.min(b, r.at(-1))); return at(s, yy); }); });
  const mid = (i) => plan((S[i] + S[i + 1]) / 2);
  for (const side of [-1, 1]) {
    const g = deal(M, NR, (i, j) => { const q = P[i][j]; return [side * q[0], q[1], q[2]]; }, (i, j) => { const m = mid(i); return kind(m.z, (P[i][j][1] + P[i][j + 1][1] + P[i + 1][j][1] + P[i + 1][j + 1][1]) / 4, m.nz, (S[i] + S[i + 1]) / 2, j); });
    if (side > 0) for (let k = 0; k < g.idx.length; k += 3) [g.idx[k], g.idx[k + 1]] = [g.idx[k + 1], g.idx[k]];
    grids.push(g);
  }
  // the lid: strips from one top edge across to the other, gently crowned
  const lid = (x, xe, y) => y + (typeof crown === 'function' ? crown : () => crown)(0) * (1 - Math.pow(Math.min(1, Math.abs(x) / Math.max(0.02, xe)), 2.6)) * Math.min(1, xe / 0.5);
  grids.push(deal(M, across, (i, j) => { const e = P[i].at(-1), f = -Math.cos((j / across) * Math.PI), x = f * e[0]; return [x, j === 0 || j === across ? e[1] : lid(x, e[0], e[1]), e[2]]; }, (i, j) => topKind(mid(i).z)));
  const geos = weld(grids);
  // the height of the lid at (x, z)
  const top = (x, z) => { const e = at(sAt(z), rows(z).at(-1)); return lid(x, e[0], e[1]); };
  // a patch laid on the skin: s from s0 to s1, between the heights lo(t) and hi(t), t 0 to 1
  const patch = (s0, s1, lo, hi, off, side, color, n = 10, m = 3) => {
    const f = (h) => (typeof h === 'function' ? h : () => h), a = f(lo), b = f(hi);
    const g = deal(n, m, (i, j) => { const t = i / n, y = a(t) + (b(t) - a(t)) * (j / m); return at(s0 + (s1 - s0) * t, y, side, off); }, () => 'x');
    if (side > 0) for (let k = 0; k < g.idx.length; k += 3) [g.idx[k], g.idx[k + 1]] = [g.idx[k + 1], g.idx[k]];
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3)); q.setIndex(g.idx); q.computeVertexNormals(); return paint(q, color);
  };
  // a band round a wheel arch, from radius r0 to r1, lying on the skin
  const flare = (a, r0, r1, off, side, color, n = 22) => {
    const g = deal(n, 2, (i, j) => { const q = (i / n) * Math.PI, d = r0 + (r1 - r0) * (j / 2); return at(sAt(a.z + Math.cos(q) * d), Math.max(sill, a.y + Math.sin(q) * d), side, j === 1 ? off : off * 0.5); }, () => 'x');
    if (side > 0) for (let k = 0; k < g.idx.length; k += 3) [g.idx[k], g.idx[k + 1]] = [g.idx[k + 1], g.idx[k]];
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3)); q.setIndex(g.idx); q.computeVertexNormals(); return paint(q, color);
  };
  return { geos, at, flare, sAt, plan, L, top, patch, bottom };
}

// The glasshouse: a ring of posts, each [base x, base z, roof x, roof z, what stands between it and the next one], from the middle of the
// windscreen round to the middle of the rear window. `floor(x, z)` is the body's height there, roofY(z) the roof edge.
export function glasshouse({ posts, floor, roofY, crown = 0.05, bulge = 0.03, steps = {} }) {
  const cols = [], kinds = [];
  posts.forEach((p, i) => { if (i === posts.length - 1) return cols.push(p.slice(0, 4)); const q = posts[i + 1], n = steps[p[4]] ?? 3; for (let k = 0; k < n; k++) { const t = k / n; cols.push([0, 1, 2, 3].map((c) => p[c] + (q[c] - p[c]) * t)); kinds.push(p[4]); } });
  // round the plan a little so the screens bow outwards and the corners are soft
  const V = [0, 0.035, 0.18, 0.36, 0.54, 0.72, 0.87, 0.94, 1], C = cols.length - 1, R = V.length - 1;
  const pt = (c, v) => { const [bx, bz, rx, rz] = cols[c], a = [bx, floor(bx, bz) - 0.015, bz], b = [rx, roofY(rz), rz], o = Math.sin(v * Math.PI) * bulge; const dz = bz - rz, dx = bx - rx, l = Math.hypot(dx, dz) || 1; return [a[0] + (b[0] - a[0]) * v + (dx / l) * o, a[1] + (b[1] - a[1]) * v, a[2] + (b[2] - a[2]) * v + (dz / l) * o]; };
  const kind = (c, r) => { const k = kinds[c], v = (V[r] + V[r + 1]) / 2; if (k === 'screen') return v < 0.95 ? 'glass' : 'paint'; if (k === 'side') return v < 0.03 ? 'trim' : v < 0.88 ? 'glass' : v < 0.93 ? 'trim' : 'paint'; if (k === 'post') return v < 0.93 ? 'trim' : 'paint'; return 'paint'; };
  const grids = [];
  for (const side of [-1, 1]) { const g = deal(C, R, (i, j) => { const p = pt(i, V[j]); return [side * p[0], p[1], p[2]]; }, kind); if (side > 0) for (let k = 0; k < g.idx.length; k += 3) [g.idx[k], g.idx[k + 1]] = [g.idx[k + 1], g.idx[k]]; grids.push(g); }
  const A = 12; const roof = deal(C, A, (i, j) => { const [, , rx, rz] = cols[i], x = -Math.cos((j / A) * Math.PI) * rx, y = roofY(rz); return [x, j === 0 || j === A ? y : y + crown * (1 - Math.pow(Math.abs(x) / Math.max(rx, 0.02), 2.4)) * Math.min(1, rx / 0.4) * 1, rz]; }, () => 'paint');
  grids.push(roof);
  return { geos: weld(grids), pt, cols };
}
export const tone = (geo, color) => paint(geo, color);
export { mergeGeometries };
