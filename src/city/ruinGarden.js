// The broken-down building between the north road and the Glass House. The satellite view shows a real roofless ruin on this plot
// (brick lines and debris in the trees); here it is shown on its best day, as a ruin garden: old brick walls with stepped, broken tops
// and arches, patches of Saigon-yellow plaster, two rooms still laid with "gạch bông" cement tiles, flowers and ferns at the wall
// feet, bougainvillea over the tops, and a paved way through from the footpath to the dome. (After ruin-garden photos on Bing Images
// and photos of old Saigon cement-tile floors, cementtile.vn.) The room plan and the planting are my own design.
import * as THREE from 'three';
import { box, cyl, merge, mesh, instances, canvasTexture, rng, farCopy } from './kit.js';
import { RUIN } from './layout.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { lotusBowl, bench } from './underBridge.js';
import { shrub, flowerClump, leafMaterial, shadeTree, plant } from './plants.js';

const X0 = (RUIN.x0 + RUIN.x1) / 2, Z0 = (RUIN.z0 + RUIN.z1) / 2, HX = 15.6, HZ = 13, Y = 0.1;
const TILED = [[-14.9, -12.3, -5.2, -1.2], [5.2, 1.2, 14.9, 12.3]];           // x0, z0, x1, z1 of the two tiled rooms
const HUB = 4.1, WAY = 1.55, SOUTH = 32, NORTH = -20.5;
const inRect = ([a, b, c, d], x, z, p = 0) => x > a - p && x < c + p && z > b - p && z < d + p;
const paved = (x, z, p = 0) => Math.hypot(x, z) < HUB + p || (Math.abs(x) < WAY + p && z > NORTH - p && z < SOUTH + p) || (Math.abs(z) < 1.05 + p && Math.abs(x) < 9.6 + p) || TILED.some((t) => inRect(t, x, z, p));
// for carpet.js: lawn height inside the walls, false on paving, null when it is not this garden
export function ruinLawn(x, z) {
  const a = x - X0, b = z - Z0;
  if (paved(a, b, 0.15) && Math.abs(a) < 17 && b > NORTH && b < SOUTH) return false;
  return Math.abs(a) < HX + 0.6 && Math.abs(b) < HZ + 0.6 ? 0.1 : null;
}
// for the loose planting outside the walls: keep off the way in
export const onRuinWay = (x, z, p = 0.4) => Math.abs(x - X0) < WAY + p && z - Z0 > HZ && z - Z0 < SOUTH || Math.abs(x - X0) < WAY + p && z - Z0 < -HZ && z - Z0 > NORTH;

// each wall: from, to, heights along it, openings { at, w, sill, spring } (a half-round arch over the spring line)
const door = (at, w = 2.6) => ({ at, w, sill: 0, spring: 2.1 }), win = (at, w = 1.5) => ({ at, w, sill: 0.95, spring: 2.0 });
const WALLS = [
  { a: [-HX, HZ], b: [HX, HZ], h: [0.6, 1.5, 2.6, 3.9, 4.3, 4.5, 4.1, 2.9, 3.5, 1.7, 0.8], o: [win(9.2), door(15.6), win(22)] },
  { a: [-HX, -HZ], b: [HX, -HZ], h: [3.4, 3.7, 2.2, 1.1, 2.4, 4.3, 3.0, 0.9, 0.5, 1.2, 0.6], o: [win(3.6), door(15.6)] },
  { a: [-HX, -HZ], b: [-HX, HZ], h: [3.5, 3.8, 3.2, 1.6, 0.7, 0.5, 0.9, 0.6], o: [win(5.2)] },
  { a: [HX, -HZ], b: [HX, HZ], h: [0.6, 0.5, 1.0, 0.8, 2.0, 3.7, 3.9, 1.4], o: [win(19)] },
  { a: [-HX, 0], b: [-4.9, 0], h: [1.3, 2.3, 1.2, 0.6], o: [] },
  { a: [4.9, 0], b: [HX, 0], h: [0.6, 1.4, 2.6, 1.6], o: [] },
];
function brickwork() {
  const r = rng(6107);
  return canvasTexture(512, 512, (c, W, H) => {             // 2 m x 2 m: 8 bricks long, 26 courses
    c.fillStyle = '#b9ab95'; c.fillRect(0, 0, W, H);
    const n = 26, h = H / n, w = W / 8, tones = ['#a9573b', '#9c4e36', '#b5654a', '#a35f45', '#8c4630', '#bd7455'];
    for (let j = 0; j < n; j++) for (let i = -1; i < 9; i++) {
      const x = i * w + (j % 2) * w / 2, tone = tones[Math.floor(r() * tones.length)];
      for (const X of [x]) { c.fillStyle = tone; c.fillRect(X + 1.5, j * h + 1.5, w - 3, h - 3); c.fillStyle = `rgba(${r() < 0.5 ? '255,226,190' : '40,20,14'},${r() * 0.16})`; c.fillRect(X + 1.5, j * h + 1.5, w - 3, h - 3); c.fillStyle = 'rgba(255,240,215,0.16)'; c.fillRect(X + 1.5, j * h + 1.5, w - 3, 1.6); }
    }
    for (let i = 0; i < 2600; i++) { c.fillStyle = r() < 0.5 ? 'rgba(60,34,24,0.16)' : 'rgba(240,220,190,0.14)'; c.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); }
  });
}
function tilework() {
  return canvasTexture(256, 256, (c) => {                                    // four 20 cm cement tiles: a star in a ring of petals
    const S = 128;
    for (const [ox, oy] of [[0, 0], [S, 0], [0, S], [S, S]]) {
      c.save(); c.translate(ox + S / 2, oy + S / 2); c.fillStyle = '#e9dfc8'; c.fillRect(-S / 2, -S / 2, S, S);
      c.fillStyle = '#2f6f73'; for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(-S / 2, -S / 2); c.arc(-S / 2, -S / 2, S * 0.36, 0, Math.PI / 2); c.fill(); }
      c.fillStyle = '#e9dfc8'; for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(-S / 2, -S / 2); c.arc(-S / 2, -S / 2, S * 0.24, 0, Math.PI / 2); c.fill(); }
      for (let k = 0; k < 8; k++) { c.rotate(Math.PI / 4); c.fillStyle = k % 2 ? '#c9853a' : '#a8442f'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(S * 0.15, -S * 0.14, 0, -S * 0.4); c.quadraticCurveTo(-S * 0.15, -S * 0.14, 0, 0); c.fill(); }
      c.fillStyle = '#f0b93a'; c.beginPath(); c.arc(0, 0, S * 0.075, 0, 7); c.fill();
      c.strokeStyle = 'rgba(70,60,48,0.55)'; c.lineWidth = 1.5; c.strokeRect(-S / 2, -S / 2, S, S); c.restore();
    }
  });
}
// a merged mesh whose texture is laid in metres over the faces, so the courses run on from piece to piece
function metreUV(geo, size) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new THREE.BufferAttribute(new Float32Array(p.count * 2), 2);
  for (let i = 0; i < p.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i)); if (ny > nx && ny > nz) uv.setXY(i, p.getX(i) / size, p.getZ(i) / size); else uv.setXY(i, (nx > nz ? p.getZ(i) : p.getX(i)) / size, p.getY(i) / size); }
  geo.setAttribute('uv', uv); return geo;
}

export function ruinGarden() {
  const g = new THREE.Group(); g.name = 'ruinGarden'; g.position.set(X0, 0, Z0);
  const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o }), r = rng(6101);
  const brick = [], plaster = [], stone = [], wood = [], metal = [], tile = [], lamp = [], pools = [];
  const foot = { coral: [], white: [], magenta: [] }, green = [], over = [], creep = [], hues = ['coral', 'white', 'magenta'];
  const D = 0.225, T = 0.46, C = 2 / 26 * 2;                                 // column width, wall thickness, two courses
  WALLS.forEach((w, wi) => {
    const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), ux = (w.b[0] - w.a[0]) / L, uz = (w.b[1] - w.a[1]) / L, along = Math.abs(ux) > 0.5, n = Math.round(L / D);
    // the arches: a ring of wedge bricks with a pale keystone, standing a little proud of the wall
    for (const o of w.o) for (let k = 0, N = o.w > 2 ? 19 : 13; k < N; k++) {
      const q = Math.PI * (k + 0.5) / N, R = o.w / 2 + 0.1, key = k === (N - 1) / 2, s = o.at - Math.cos(q) * R, y = o.spring + Math.sin(q) * R, len = Math.PI * (R + 0.14) / N - 0.012, tall = key ? 0.4 : 0.32;
      const p = box(along ? len : T + 0.1, tall, along ? T + 0.1 : len, key ? 0xe6dcc8 : [0xb0583d, 0xc06e50, 0xa24f36][k % 3], 0, 0, 0);
      if (along) p.rotateZ(Math.PI / 2 - q); else p.rotateX(q - Math.PI / 2);
      stone.push(p.translate(w.a[0] + ux * s, y, w.a[1] + uz * s));
    }
    let jag = 0;
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) * L / n, x = w.a[0] + ux * s, z = w.a[1] + uz * s, f = s / L * (w.h.length - 1), k = Math.min(w.h.length - 2, Math.floor(f));
      if (i % 3 === 0) jag = r.range(-0.42, 0.42);
      let top = Math.max(C * 2, Math.round((w.h[k] + (w.h[k + 1] - w.h[k]) * (f - k) + jag) / C) * C);
      const put = (lo, hi, t = T, list = brick, col = 0xffffff, push = 0) => { if (hi - lo > 0.04) list.push(along ? box(L / n + 0.002, hi - lo, t, col, x, (lo + hi) / 2, z + push) : box(t, hi - lo, L / n + 0.002, col, x + push, (lo + hi) / 2, z)); };
      const o = w.o.find((q) => Math.abs(s - q.at) < q.w / 2);
      const shade = [0xffffff, 0xf2e6da, 0xe9dccb][Math.floor(i / 5) % 3];
      let lower = top;
      if (o) {
        const arch = o.spring + Math.sqrt(Math.max(0, (o.w / 2) ** 2 - (s - o.at) ** 2));
        if (o.sill) { put(0, Math.min(top, o.sill), T, brick, shade); if (top > o.sill) put(o.sill, o.sill + 0.09, T + 0.14, stone, 0xd8cdb8); }
        if (top > arch + 0.15) { put(arch, top, T, brick, shade); } else top = o.sill || 0;
        lower = o.sill;
      } else put(0, top, T, brick, shade);
      if (!o || !o.sill) { if (!o) put(0, 0.32, T + 0.12, stone, 0xb9ae9b); }
      // what is left of the yellow plaster: ragged sheets on both faces
      for (const side of [-1, 1]) {
        const patch = Math.sin(s * 0.62 + wi * 2.1 + side) + 0.5 * Math.sin(s * 1.9 + wi), hi = Math.min(lower - 0.2, 1.25 + patch * 1.1 + r.range(-0.12, 0.12));
        if (patch > -0.25 && hi > 0.5) put(0.32, hi, 0.03, plaster, patch > 0.7 ? 0xe2b765 : 0xdcab58, side * (T / 2 + 0.012));
      }
      // green on the broken tops, flowers and ferns at the feet
      const px = along ? 0 : 1, pz = along ? 1 : 0;
      if (top > 0.4 && Math.sin(s * 0.8 + wi * 1.7) > 0.25) (i % 3 === 0 ? over : i % 3 === 1 ? creep : []).push({ x: x + px * r.range(-0.2, 0.2), y: top - 0.12, z: z + pz * r.range(-0.2, 0.2), ry: r() * 6.3, s: r.range(0.5, 0.8) });
      if (i % 3 === 0 && !(o && !o.sill)) for (const side of [-1, 1]) {
        const d = r.range(0.62, 0.95), a = x + px * side * d, b = z + pz * side * d;
        if (paved(a, b, 0.35)) continue;
        const at = { x: a, y: 0.08, z: b, ry: r() * 6.3, s: r.range(0.75, 1.05) };
        if (r() < 0.42) green.push(at); else foot[hues[Math.floor(s / 5 + wi + (side > 0 ? 1 : 0)) % 3]].push(at);
        if (r() < 0.6) { const e = d + 0.62, q = { x: x + px * side * e, y: 0.08, z: z + pz * side * e, ry: r() * 6.3, s: r.range(0.6, 0.8) }; if (!paved(q.x, q.z, 0.35)) foot[hues[Math.floor(s / 5 + wi + (side > 0 ? 1 : 0)) % 3]].push(q); }
      }
    }
  });

  // ---- floors ----
  const flag = (x, z, w, d, k) => stone.push(box(w - 0.03, 0.1, d - 0.03, [0xd2c8b5, 0xc4b9a5, 0xdcd3c2, 0xcabfab][k % 4], x, Y + 0.01, z));
  for (let z = NORTH + 0.35, k = 0; z < SOUTH; z += 0.7, k++) { if (Math.abs(z) < HUB - 0.2) continue; const cut = k % 2 ? [1.03, 1.03, 1.04] : [0.62, 0.93, 0.93, 0.62]; let x = -WAY; cut.forEach((w, i) => { flag(x + w / 2, z, w, 0.7, i + k * 3); x += w; }); }
  for (const s of [-1, 1]) for (let x = HUB + 0.1, k = 0; x < 9.5; x += 0.7, k++) for (const z of [-0.7, 0, 0.7]) flag(s * x, z, 0.7, 0.7, k + Math.round(z * 3) + 4);
  stone.push(cyl(HUB, HUB + 0.04, 0.12, 0x8f8778, 0, Y - 0.03, 0, 64));
  for (const [r0, r1, n, tones] of [[1.9, 2.75, 24, [0xd8cdb8, 0xc9bda8]], [2.78, 3.2, 30, [0xb5654a, 0xa9573b]], [3.23, HUB, 40, [0xe2d9c8, 0xd2c7b3]]]) for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2, m = (r0 + r1) / 2; stone.push(box(r1 - r0, 0.04, m * Math.PI * 2 / n - 0.03, tones[i % 2], Math.cos(a) * m, Y + 0.045, Math.sin(a) * m, -a)); }
  for (const [a, b, c, d] of TILED) {
    tile.push(box(c - a - 0.8, 0.06, d - b - 0.8, 0xffffff, (a + c) / 2, Y + 0.05, (b + d) / 2));
    for (const [w, l, x, z] of [[c - a, 0.4, (a + c) / 2, b + 0.2], [c - a, 0.4, (a + c) / 2, d - 0.2], [0.4, d - b - 0.8, a + 0.2, (b + d) / 2], [0.4, d - b - 0.8, c - 0.2, (b + d) / 2]]) stone.push(box(w, 0.07, l, 0x2f6a6c, x, Y + 0.05, z));
  }
  const bowl = lotusBowl(0, Y + 0.05, 0, 1.6); g.add(bowl);
  // ---- seats, a low table in each tiled room, tidy stacks of saved brick ----
  for (const [x, z, ry] of [[-13.4, -6.8, 0], [-10, -11, -Math.PI / 2], [13.4, 6.8, Math.PI], [10, 11, Math.PI / 2], [-3.4, 9, 0], [3.4, -9, Math.PI]]) { bench(x, Y + 0.08, z, ry, wood, metal); if (Math.abs(x) < 4) stone.push(box(1.4, 0.1, 2.7, 0xc9c1b1, x, Y, z, ry)); }
  for (const [x, z] of [[-10, -7], [10, 7]]) { stone.push(cyl(0.3, 0.4, 0.42, 0xa9573b, x, Y + 0.28, z, 20), cyl(0.68, 0.64, 0.07, 0xe2d9c8, x, Y + 0.52, z, 36), cyl(0.12, 0.09, 0.16, 0x2f6a6c, x, Y + 0.63, z, 16)); over.push({ x, y: Y + 0.66, z, ry: 1, s: 0.3 }); }
  for (const [x, z, ry] of [[-13.2, 11, 0.2], [13, -11.2, -0.3]]) for (let j = 0; j < 5; j++) for (let k = 0; k < 6 - (j > 3 ? 2 : 0); k++) stone.push(box(0.24, 0.085, 0.5, [0xa9573b, 0x9c4e36, 0xb5654a][(j + k) % 3], x + (k - 2.5) * 0.26 * Math.cos(ry), 0.14 + j * 0.09, z - (k - 2.5) * 0.26 * Math.sin(ry), ry + (j % 2 ? 0.05 : 0)));

  const flat = (l) => merge(l.map((q) => (q.index ? q.toNonIndexed() : q)));
  g.add(mesh(metreUV(flat(brick), 2), std({ map: brickwork() })), mesh(flat(plaster), std({ roughness: 0.95 }), false), mesh(flat(stone), std()), mesh(metreUV(flat(tile), 0.8), std({ map: tilework(), roughness: 0.45 }), false), mesh(flat(wood), std({ roughness: 0.65 })), mesh(flat(metal), std({ roughness: 0.45, metalness: 0.4 })));
  // ---- planting ----
  const put = (geo, list) => { if (list.length) g.add(farCopy(instances(geo, leafMaterial, list, false))); };
  put(flowerClump(6111, 0xf2735c), foot.coral); put(flowerClump(6112, 0xfbf6ea), foot.white); put(flowerClump(6113, 0xd83a86), foot.magenta); put(flowerClump(6114, 0xe0408f), over);
  put(shrub(6115, [0x2f6f2a, 0x3f8a32, 0x5a9f3c]), green); put(shrub(6116, [0x3f7f2e, 0x5a9a38, 0x79ad48]), creep);
  g.add(plant(shadeTree(6117, [0x3f8a26, 0x5aa032, 0x74b03c], [0xfffaf0, 0xffe08a]), [{ x: -9.4, y: 0.08, z: 7.6, s: 1.05, ry: 0.6 }, { x: 9.6, y: 0.08, z: -7.4, s: 1.0, ry: 2.4 }], false));
  g.add(plant(shadeTree(6119, [0x4a8a2a, 0x5f9f34], [0xe0408f, 0xf07ab4]), [{ x: -12.8, y: 0.08, z: 4.2, s: 0.62, ry: 1 }, { x: 12.6, y: 0.08, z: -3.6, s: 0.62, ry: 4 }], false));
  // ---- light: small uplights that wash the walls, low posts along the way in ----
  for (const [x, z] of [[-3.2, 12], [3.2, 12], [-6.4, 13.9], [6.4, 13.9], [-14.6, -11.8], [-8.4, -11.9], [-14.6, -3], [14.6, 9], [6.4, 11.9], [14.6, 3], [-2.8, -11.9], [2.8, -11.9]]) { lamp.push(box(0.2, 0.08, 0.2, 0xfff0d2, x, 0.16, z)); pools.push({ x, y: 0.2, z, r: 3.4, halo: 0.55, hy: 1.1 }); }
  const post = [];
  for (let z = 16.4; z < SOUTH - 2; z += 4.6) for (const s of [-1, 1]) { post.push(cyl(0.06, 0.08, 0.78, 0x2b2d30, s * 2, 0.45, z, 10), cyl(0.12, 0.12, 0.04, 0x2b2d30, s * 2, 0.98, z, 12)); lamp.push(cyl(0.075, 0.075, 0.12, 0xfff0d2, s * 2, 0.9, z, 10)); pools.push({ x: s * 2, y: 0.18, z, r: 3, halo: 0.3, hy: 0.9 }); }
  g.add(mesh(merge(post), std({ roughness: 0.5 })));
  const l = mesh(flat(lamp), glowAtNight(std(), 0xffc878, 2.2)); l.castShadow = false; g.add(l, lightPools(pools, { power: 0.9, color: 0xffcf92 }));
  return g;
}
