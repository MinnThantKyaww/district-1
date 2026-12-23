// The ground under the Ba Son bridge approach on the District 1 side: a traffic island and a long verge that were bare, patchy grass.
// Seen in photos: Ton Duc Thang under the ramp (Bing Images, "Duong Ton Duc Thang sau 6 nam"), the raised, kerbed lily bed under the
// Chua Boc flyover in Hanoi, and flyovers with flowers massed along them. No photo of this very island turned up: the bowl, the seats and
// the beds are a design, made for shade. World coordinates.
import * as THREE from 'three';
import { box, cyl, merge, mesh, instances, farCopy, rng, inside, distToLine, paint } from './kit.js';
import { marinaEdges, lily } from './marinaRoad.js';
import { grainGround } from './textures.js';
import { MAT } from './materials.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { shrub, flowerClump, leafMaterial } from './plants.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o });
export const CORAL = 0xf2735c, WHITE = 0xe6e0d0, MAGENTA = 0xd83a86, GOLD = 0xf0b93a;
const Y = 0.42;

// ---- small garden kit, shared with lemeridien.js ----
export function turf(poly, y, color = 0x5f9038) {
  const geo = new THREE.ShapeGeometry(new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, y, 0);
  return mesh(paint(geo, color), grainGround(std({ roughness: 1 })), false);
}
const ringOf = (poly) => [...poly, poly[0]];
export const edgeDist = (poly, x, z) => distToLine(ringOf(poly), x, z);
// a low granite edging with a paler coping, inside the outline
export function coping(poly, y, out, { w = 0.3, foot = 0 } = {}) {
  ringOf(poly).forEach(([X, Z], i, a) => {
    if (!i) return;
    const [x, z] = a[i - 1], L = Math.hypot(X - x, Z - z), ry = Math.atan2(X - x, Z - z), top = y + 0.14;
    if (L < 0.05) return;
    out.push(box(w, top - foot, L + w * 0.6, 0xaaa395, (x + X) / 2, (top + foot) / 2, (z + Z) / 2, ry), box(w + 0.08, 0.05, L + w * 0.6, 0xd2cabb, (x + X) / 2, top + 0.02, (z + Z) / 2, ry));
  });
}
// flowers along the edge in long runs of one colour, strap-leaved lilies behind them, loose drifts of both further in
export function beds(poly, y, { seed = 1, free = () => true, colours = [CORAL, WHITE, MAGENTA], rim = 0.95, belt = 2.3, drift = 0.3, step = 0.56, run = 11 } = {}) {
  const r = rng(seed), g = new THREE.Group(), lilies = [], shrubs = [], blooms = colours.map(() => []);
  const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
  for (let x = Math.min(...xs); x < Math.max(...xs); x += step) for (let z = Math.min(...zs); z < Math.max(...zs); z += step) {
    const px = x + r.range(-0.2, 0.2), pz = z + r.range(-0.2, 0.2);
    if (!inside(poly, px, pz) || !free(px, pz)) continue;
    const d = edgeDist(poly, px, pz), wave = Math.sin(px * 0.33 + seed) * Math.cos(pz * 0.29 - seed) + 0.35 * Math.sin((px + pz) * 0.71);
    if (d < 0.45) continue;
    const at = { x: px, y: y - 0.02, z: pz, ry: r() * 6.3, s: r.range(0.75, 1) };
    if (d < 0.45 + rim) blooms[Math.floor(((px + pz) / run % 1 + 1) % 1 * colours.length)].push({ ...at, s: at.s * 0.72 });
    else if (d < 0.45 + rim + belt * (0.75 + 0.35 * wave)) { if (r() < 0.62) lilies.push({ ...at, s: at.s * 1.15 }); }
    else if (wave > 1 - drift * 2) { if (r() < 0.5) (r() < 0.55 ? shrubs : lilies).push(at); }
  }
  if (lilies.length) g.add(farCopy(instances(lily(seed + 900), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), lilies, false)));
  if (shrubs.length) g.add(farCopy(instances(shrub(seed + 41, [0x2f6f2a, 0x3f8a32, 0x5a9f3c]), leafMaterial, shrubs, false)));
  blooms.forEach((b, i) => { if (b.length) g.add(farCopy(instances(flowerClump(seed + 60 + i, colours[i]), leafMaterial, b, false))); });
  return g;
}
// granite slabs laid along a curve with grass joints; returns the centre line
export function slabPath(points, y, out, { w = 1.5, gap = 0.16, deep = 0.62, seed = 5 } = {}) {
  const r = rng(seed), curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), n = Math.floor(curve.getLength() / (deep + gap));
  for (let i = 0; i <= n; i++) { const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n); out.push(box(w + r.range(-0.12, 0.12), 0.1, deep, [0xc9c1b1, 0xbab2a3, 0xd4ccbc][i % 3], p.x, y + 0.01, p.z, Math.atan2(t.x, t.z))); }
  return curve.getPoints(40).map((p) => [p.x, p.z]);
}
// a slatted hardwood bench on cast legs, its back to -x before turning
export function bench(x, y, z, ry, wood, metal, L = 2.2) {
  const c = Math.cos(ry), s = Math.sin(ry), put = (list, w, h, d, col, ox, oy, oz, rz = 0) => list.push(box(w, h, d, col, 0, 0, 0, 0, 0, rz).translate(ox, oy, oz).rotateY(ry).translate(x, y, z));
  for (let k = 0; k < 5; k++) put(wood, 0.085, 0.045, L, k % 2 ? 0xa87545 : 0x9a6a3c, -0.2 + k * 0.1, 0.46, 0);
  for (let k = 0; k < 3; k++) put(wood, 0.04, 0.1, L, 0xa06f40, -0.29 - k * 0.035, 0.6 + k * 0.14, 0, 0.22);
  for (const o of [-L / 2 + 0.2, L / 2 - 0.2]) { put(metal, 0.06, 0.46, 0.07, 0x34383c, 0.18, 0.23, o); put(metal, 0.06, 0.98, 0.07, 0x34383c, -0.3, 0.46, o, 0.14); put(metal, 0.52, 0.05, 0.07, 0x34383c, -0.04, 0.42, o); }
  return [c, s];
}
const petal = (len, wide, lift, turn, color) => {   // one cupped, pointed lotus petal
  const pos = [], idx = [], n = 5;
  for (let i = 0; i <= n; i++) { const t = i / n, w = wide * Math.sin(Math.PI * Math.min(0.97, 0.16 + t * 0.84)) , a = lift * (0.3 + 0.7 * t), y = len * t * Math.sin(a), d = 0.03 + len * t * Math.cos(a); for (const k of [-1, 0, 1]) pos.push(d + (k ? 0 : 0.03), y + (k ? 0.03 : 0), k * w); }
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.setIndex(idx); g.rotateY(turn); g.computeVertexNormals(); return paint(g, color);
};
// a round granite bowl of still water with lotus: the middle of the island court
export function lotusBowl(x, y, z, R = 1.9) {
  const g = new THREE.Group(), r = rng(77), leaf = [], glow = [];
  g.position.set(x, y, z);
  const prof = [[0, 0], [R * 0.6, 0], [R * 0.66, 0.1], [R * 0.95, 0.5], [R, 0.68], [R, 0.76], [R - 0.05, 0.8], [R - 0.2, 0.8], [R - 0.24, 0.76], [R - 0.26, 0.5]].map(([a, b]) => new THREE.Vector2(a, b));
  g.add(mesh(paint(new THREE.LatheGeometry(prof, 56), 0xb8b0a1), MAT.stone({ side: THREE.DoubleSide })));
  const water = new THREE.Mesh(new THREE.CircleGeometry(R - 0.22, 48).rotateX(-Math.PI / 2).translate(0, 0.68, 0), new THREE.MeshStandardMaterial({ color: 0x1d5a58, roughness: 0.06, metalness: 0.35 })); water.receiveShadow = true; g.add(water);
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4, d = (R - 0.55) * Math.sqrt((i + 0.5) / 17), s = r.range(0.2, 0.34), up = i % 3 === 0 ? r.range(0.12, 0.34) : 0.012;
    leaf.push(paint(new THREE.CircleGeometry(s, 18, 0.2, 5.9).rotateX(-Math.PI / 2 + (up > 0.1 ? 0.16 : 0)).rotateY(r() * 6).translate(Math.cos(a) * d, 0.69 + up, Math.sin(a) * d), [0x4d8f3f, 0x5da046, 0x3f7d3c][i % 3]));
    if (up > 0.1) leaf.push(cyl(0.012, 0.016, up, 0x5b8a3a, Math.cos(a) * d, 0.69 + up / 2, Math.sin(a) * d, 5));
  }
  for (const [a, d, h] of [[0.4, 0.5, 0.52], [2.5, 0.75, 0.42], [4.4, 0.35, 0.62], [5.4, 1.0, 0.3]]) {
    const cx = Math.cos(a) * d, cz = Math.sin(a) * d; leaf.push(cyl(0.014, 0.018, h, 0x5b8a3a, cx, 0.68 + h / 2, cz, 5), cyl(0.05, 0.03, 0.07, 0xe8c64a, cx, 0.7 + h, cz, 10));
    for (const [n, L, lift, o, c] of [[8, 0.26, 0.55, 0, 0xf3a9c0], [7, 0.23, 0.95, 0.3, 0xf7c3d2], [5, 0.18, 1.25, 0.1, 0xfbdfe6]]) for (let k = 0; k < n; k++) leaf.push(petal(L, L * 0.32, lift, o + k / n * Math.PI * 2, c).translate(cx, 0.67 + h, cz));
  }
  const flat = leaf.map((q) => (q.index ? q.toNonIndexed() : q)); flat.forEach((q) => { for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k); });
  g.add(mesh(merge(flat), std({ roughness: 0.6, side: THREE.DoubleSide })));
  glow.push(paint(new THREE.TorusGeometry(R * 0.72, 0.035, 6, 64).rotateX(Math.PI / 2).translate(0, 0.09, 0), 0xffe2b4));
  g.add(mesh(merge(glow), glowAtNight(std(), 0xffd9a0, 3), false));
  return g;
}

// ---- outlines, taken from the kerbs of the drawn roads ----
let cache = null;
function plots() {
  if (cache) return cache;
  const e = marinaEdges(0.5), east = e.city.filter(([, z]) => z < -73 && z > -114.5), west = e.south.filter(([, z]) => z > -101 && z < -73).reverse();
  const island = [...east.filter((_, i) => i % 2 === 0), [-190, -115.4], [-201.6, -102.4], ...west.reverse().filter((_, i) => i % 2 === 0)];
  const north = e.north.filter(([x, z]) => z < -125.5 && z > -173.5).filter((_, i) => i % 3 === 0);
  const verge = [[-209.4, -109.2], [-203.6, -111.4], [-198.8, -117.2], [-197, -123.6], ...north, [-251, -174.4], [-280.6, -174.6], [-256, -152.2], [-234, -131.8], [-220.2, -118.7]];
  return (cache = { island, verge });
}
const COURT = [-180.9, -87.4, 3.6], COURT2 = [-238.5, -147.5, 3.6];
const WALKS = [[[-177, -76], [-178, -80], [-179.3, -83.7]], [[-182.9, -90.5], [-187.4, -95.6], [-188.6, -101.5], [-192, -110.2]], [[-203.5, -115.4], [-212, -121], [-222, -128.5], [-231, -139], [-236, -144.8]], [[-241.4, -150], [-248, -158], [-258, -164], [-268, -170.5]]];
// pier legs [x, z, turn, standing in planting?]; positions as bridge.js puts them
const LEGS = [[-188.5, -99.7, 0.896], [-224.3, -130.3, 0.82], [-259.5, -163.2, 0.82]].flatMap(([x, z, ry], i) => [-8, 8].map((o) => [x + Math.cos(ry) * o, z - Math.sin(ry) * o, ry, o > 0]));
const legDist = (x, z) => Math.min(...LEGS.map(([a, b]) => Math.hypot(a - x, b - z)));
const clear = (x, z, pad = 0) => legDist(x, z) > 2 + pad && [COURT, COURT2].every((c) => Math.hypot(x - c[0], z - c[1]) > c[2] + 0.35 + pad) && WALKS.every((l) => distToLine(l, x, z) > 1.05 + pad);
// for carpet.js: turf height, false on paving, null elsewhere
export function underBridgeLawn(x, z) {
  if (x < -281 || x > -172 || z < -175 || z > -72) return null;
  const p = plots(), hit = [p.island, p.verge].find((q) => inside(q, x, z));
  return hit ? (clear(x, z) && edgeDist(hit, x, z) > 0.4 ? Y + 0.02 : false) : null;
}

export function underBridge() {
  const g = new THREE.Group(); g.name = 'underBridge';
  const { island, verge } = plots(), stone = [], wood = [], metal = [], lamp = [], pools = [], dark = [], r = rng(311);
  for (const p of [island, verge]) { g.add(turf(p, Y)); coping(p, Y, stone); }
  g.add(beds(island, Y, { seed: 3, free: clear, colours: [CORAL, WHITE, CORAL, MAGENTA], belt: 2.6, drift: 0.42 }), beds(verge, Y, { seed: 8, free: clear, colours: [MAGENTA, WHITE, GOLD, CORAL], belt: 2, drift: 0.3, run: 15 }));
  WALKS.forEach((w, i) => slabPath(w, Y, stone, { seed: i + 4 }));

  // two round courts: rings of granite in two tones with open joints
  for (const [cx, cz, R] of [COURT, COURT2]) {
    stone.push(cyl(R + 0.12, R + 0.12, 0.1, 0x8f8778, cx, Y - 0.01, cz, 56));
    const rows = Math.round(R / 0.72);
    for (let k = 1; k <= rows; k++) { const a = (k - 1) / rows * R + 0.03, b = k / rows * R - 0.03, n = Math.max(6, Math.round(k * 7)); for (let i = 0; i < n; i++) { const t = Math.PI * 2 / n; stone.push(paint(new THREE.RingGeometry(a, b, 4, 1, i * t + 0.02 / k, t - 0.045 / k).rotateX(-Math.PI / 2).translate(cx, Y + 0.05, cz).toNonIndexed(), k === rows ? 0x9d9486 : [0xd3cbbb, 0xc8c0b0, 0xddd5c6][(i * 7 + k * 3) % 3])); } }
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.95, d = R - 0.75; bench(cx + Math.cos(a) * d, Y + 0.05, cz + Math.sin(a) * d, Math.PI - a, wood, metal, 1.9); }
    pools.push({ x: cx, y: Y + 0.08, z: cz, r: R + 3.5, halo: 0.3, hy: 1.2 });
  }
  g.add(lotusBowl(COURT[0], Y + 0.05, COURT[1], 1.7), lotusBowl(COURT2[0], Y + 0.05, COURT2[1], 1.25));

  // low bollard lights along the walks
  for (const w of WALKS) for (let i = 1; i < w.length; i++) {
    const [ax, az] = w[i - 1], [bx, bz] = w[i], L = Math.hypot(bx - ax, bz - az), x = (ax + bx) / 2 - (bz - az) / L * 1.15, z = (az + bz) / 2 + (bx - ax) / L * 1.15;
    metal.push(cyl(0.07, 0.08, 0.72, 0x3a3e42, x, Y + 0.36, z, 12), cyl(0.12, 0.12, 0.05, 0x3a3e42, x, Y + 0.9, z, 14)); lamp.push(cyl(0.065, 0.065, 0.15, 0xffe9c4, x, Y + 0.8, z, 12)); pools.push({ x, y: Y + 0.05, z, r: 3.4, halo: 0.25, hy: 0.8 });
  }

  // the piers: climbing green on the legs that stand in planting, a granite foot and uplights; hazard bands on the legs that stand by traffic
  const fig = [], mats = [];
  for (const [x, z, ry, green] of LEGS) {
    const c = Math.cos(ry), s = Math.sin(ry), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    if (!green) { for (let k = 0; k < 6; k++) dark.push(box(3.2, 0.2, 2.6, k % 2 ? 0x23262a : 0xe9b51e, x, 0.75 + k * 0.2, z, ry)); continue; }
    stone.push(box(3.4, 0.2, 2.8, 0x9d9586, x, Y + 0.02, z, ry));
    // creeping fig, as on the ivy-clad flyover piers in the photos: a dense coat of small flat leaves over a dark mat, ragged at the top
    const wrap = (u, off) => { const hw = 1.5 + off, hd = 1.2 + off, k = 0.55 + off, a = 2 * (hw - k), b = 2 * (hd - k), q = Math.PI / 2 * k, P = 2 * (a + b) + 4 * q; let t = ((u % 1 + 1) % 1) * P;
      for (const [L, sx, sz, dx, dz, cx, cz, a0] of [[a, -hw + k, hd, 1, 0, hw - k, hd - k, Math.PI / 2], [b, hw, hd - k, 0, -1, hw - k, -hd + k, 0], [a, hw - k, -hd, -1, 0, -hw + k, -hd + k, -Math.PI / 2], [b, -hw, -hd + k, 0, 1, -hw + k, hd - k, Math.PI]]) {
        if (t < L) return [sx + dx * t, sz + dz * t, a0]; t -= L; if (t < q) { const n = a0 - t / k; return [cx + Math.cos(n) * k, cz + Math.sin(n) * k, n]; } t -= q; } return [-hw + k, hd, Math.PI / 2]; };
    const tall = (u) => 3.5 + 1.3 * Math.sin(u * 12.57 + x) + 0.8 * Math.sin(u * 31.4 + z) + 0.45 * Math.sin(u * 75.4);
    { const pos = [], idx = [], N = 150; for (let i = 0; i <= N; i++) { const u = i / N, [a, b] = wrap(u, 0.035), [wx, wz] = at(a, b); pos.push(wx, Y, wz, wx, Y + tall(u) - 0.12 - 0.3 * r(), wz); if (i < N) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
      const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); m.setIndex(idx); m.computeVertexNormals(); mats.push(paint(m, 0x2c5423)); }
    for (let k = 0; k < 6400; k++) {
      const u = r(), stray = k % 16 === 0, h = stray ? tall(Math.round(u * 26) / 26) + 1.6 * r() * r() : tall(u) * r(), [a, b, n] = wrap(stray ? Math.round(u * 26) / 26 + r.range(-0.004, 0.004) : u, r.range(0.05, 0.13)), [wx, wz] = at(a, b);
      fig.push({ x: wx, y: Y + h, z: wz, ry: ry + Math.PI / 2 - n + r.range(-0.5, 0.5), rx: r.range(-0.65, 0.1), rz: r.range(-0.7, 0.7), s: r.range(0.75, 1.3), color: [0x3f7d2c, 0x4d8f33, 0x376f2a, 0x629f3e, 0x7bb04a][Math.floor(r() * r() * 5)] });
    }
    for (let face = 0; face < 4; face++) {
      const [ux, uz] = [[0, 1.95], [2.25, 0], [0, -1.95], [-2.25, 0]][face], [wx, wz] = at(ux, uz); if (!inside(island, wx, wz) && !inside(verge, wx, wz)) continue;   // none on the carriageway
      metal.push(cyl(0.11, 0.13, 0.12, 0x2f3337, wx, Y + 0.06, wz, 12)); lamp.push(cyl(0.085, 0.085, 0.03, 0xfff0d2, wx, Y + 0.13, wz, 12));
    }
    pools.push({ x, y: Y + 0.06, z, r: 5, halo: 0.5, hy: 2.2 });
  }
  { const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.09, 0, -0.065, 0.02, 0.018, 0, -0.1, 0.03, 0.065, 0.02, 0.018], 3)); l.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0], 2)); l.setIndex([0, 1, 2, 0, 2, 3]); l.computeVertexNormals();
    const im = instances(paint(l, 0xffffff), std({ roughness: 0.62, side: THREE.DoubleSide }), fig, false), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), V = new THREE.Vector3();
    fig.forEach((o, i) => im.setMatrixAt(i, M.compose(P.set(o.x, o.y, o.z), Q.setFromEuler(e.set(o.rx, o.ry, o.rz)), V.setScalar(o.s))));
    g.add(im, mesh(merge(mats), std({ roughness: 1, side: THREE.DoubleSide }), false)); }
  g.add(mesh(merge(stone.map((q) => (q.index ? q.toNonIndexed() : q))), MAT.stone()), mesh(merge(wood), MAT.agedWood()), mesh(merge(metal), std({ roughness: 0.45, metalness: 0.6 })), mesh(merge(dark), std({ roughness: 0.6 })), mesh(merge(lamp), glowAtNight(std({ roughness: 0.4 }), 0xffe0a8, 3), false));
  g.add(lightPools(pools, { power: 0.6, color: 0xffd9a0 }));
  return g;
}
