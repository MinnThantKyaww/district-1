// The Thủ Thiêm riverside park opposite the D-Joy courts, after an aerial photo of the real park (tausaigon.com.vn): a pale winding
// path through the lawn and a round plaza with a great sunflower laid in coloured tile round a raised red disc.
// Also here: the round tree seats that break up the big paved lot, and the red plastic tables of the food street (after a YouTube
// still of the Thủ Thiêm food street at night). Where the plaza and the tree seats stand is my own choice.
import * as THREE from 'three';
import { box, cyl, rod, v3, merge, mesh, instances, walkLine, inside, canvasTexture, distToLine, rng, farCopy } from './kit.js';
import { FOOTWAY, ZONE } from './layout.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { parasol } from './parasol.js';
import { flowerClump, shrub, leafMaterial, shadeTree, plant } from './plants.js';

const SUN = { x: 79, z: 238, r: 4.3 };
export const SEATS = [[-150.5, -5], [-133, -28], [-104, -27], [-178, -31], [-165, 62]].map(([x, z]) => { const c = Math.cos(-0.35), n = Math.sin(-0.35); return [320 + x * c + z * n, 279 - x * n + z * c]; });
// two more on the empty paving between the lotus beds and LĀR; the Riverstage paving is 0.27 m higher
const STAGE_SEATS = [[141.4, 393.6, 0.27], [132.3, 409.7, 0.27]];
const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, ...o });
// for carpet.js: no blades through the plaza's paving
export const riverParkPaved = (x, z, pad = 0) => Math.hypot(x - SUN.x, z - SUN.z) < SUN.r + 1.1 + pad || distToLine(FOOTWAY, x, z) < 2.35 + pad * 0.2;

function path() {
  const g = new THREE.Group(), r = rng(5101), pts = walkLine(FOOTWAY, 0.6).filter((p) => p.z > 276 || inside(ZONE, p.x, p.z)), HALF = 2.15;
  const map = canvasTexture(256, 512, (c, W, H) => {          // 4.3 m across, 8.6 m along: warm slabs in three widths between two granite bands
    c.fillStyle = '#8f8676'; c.fillRect(0, 0, W, H);
    const tone = ['#d8cdb8', '#cfc3ad', '#dfd5c2', '#c9bda8'];
    for (let y = 0, k = 0; y < H; y += 32, k++) { let x = 22; const cut = k % 2 ? [70, 70, 72] : [36, 70, 70, 36]; for (const w of cut) { c.fillStyle = tone[Math.floor(r() * 4)]; c.fillRect(x + 1, y + 1, w - 2, 30); x += w; } }
    for (let y = 0; y < H; y += 48) for (const x of [0, 234]) { c.fillStyle = r() < 0.5 ? '#76716a' : '#827c74'; c.fillRect(x + 1, y + 1, 20, 46); }
    for (let i = 0; i < 1500; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,250,240,0.12)' : 'rgba(70,60,48,0.1)'; c.fillRect(r() * W, r() * H, 1.6, 1.6); }
  });
  const ribbon = (h, y, m) => {
    const pos = [], uv = [], idx = []; let run = 0;
    pts.forEach((p, i) => {
      if (i) run += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);
      for (const s of [-1, 1]) { pos.push(p.x + p.nx * s * h, y, p.z + p.nz * s * h); uv.push((s + 1) / 2, run / 8.6); }
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    if (geo.attributes.normal.getY(0) < 0) { geo.index.array.reverse(); geo.computeVertexNormals(); }
    const q = new THREE.Mesh(geo, m); q.receiveShadow = true; return q;
  };
  g.add(ribbon(HALF, 0.115, new THREE.MeshStandardMaterial({ map, roughness: 0.85 })));
  const kerb = [];
  for (let i = 1; i < pts.length; i += 2) for (const s of [-1, 1]) { const p = pts[i]; kerb.push({ x: p.x + p.nx * s * (HALF + 0.07), y: 0.09, z: p.z + p.nz * s * (HALF + 0.07), ry: Math.atan2(p.dx, p.dz) }); }
  g.add(instances(box(0.14, 0.12, 1.22, 0xb5ac9c), std(), kerb, false));
  return g;
}

function sunflower() {
  const g = new THREE.Group(); g.position.set(SUN.x, 0, SUN.z);
  const R = SUN.r, flat = [], stone = [], r = rng(5103), disc = (rad, y, c) => flat.push(cyl(rad, rad, 0.02, c, 0, y, 0, 64));
  stone.push(cyl(R + 0.95, R + 1, 0.14, 0x9d9586, 0, 0.09, 0, 72));
  for (let i = 0; i < 44; i++) { const a = (i + 0.5) / 44 * Math.PI * 2, m = R + 0.48; stone.push(box(0.86, 0.03, m * Math.PI * 2 / 44 - 0.03, i % 2 ? 0xddd3c1 : 0xcfc4b0, Math.cos(a) * m, 0.17, Math.sin(a) * m, -a)); }
  disc(R, 0.17, 0x2f9fc4);
  // rings of petals, each a flat pointed leaf shape in tile, the inner ones over the outer
  const petal = (n, r0, r1, w, y, c, turn = 0) => {
    for (let k = 0; k < n; k++) {
      const s = new THREE.Shape(); s.moveTo(r0, 0); s.quadraticCurveTo(r0 + (r1 - r0) * 0.45, w, r1, 0); s.quadraticCurveTo(r0 + (r1 - r0) * 0.45, -w, r0, 0);
      const geo = new THREE.ShapeGeometry(s, 8).rotateX(-Math.PI / 2).rotateY((k + turn) / n * Math.PI * 2).translate(0, y, 0), q = geo.toNonIndexed(), col = new THREE.Color(c), a = new Float32Array(q.attributes.position.count * 3); q.deleteAttribute('uv');
      for (let i = 0; i < a.length; i += 3) a.set([col.r, col.g, col.b], i); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); flat.push(q);
    }
  };
  petal(16, 2.2, 4.2, 0.62, 0.186, 0x7fd0de, 0.5); petal(16, 1.6, 3.85, 0.62, 0.192, 0x1f7f5c); petal(16, 1.2, 3.5, 0.72, 0.198, 0xf2b51e, 0.5); petal(16, 1.1, 2.9, 0.5, 0.204, 0xf9d650, 0); petal(12, 0.9, 2.1, 0.42, 0.21, 0xe8862a, 0.5);
  stone.push(cyl(1.18, 1.26, 0.42, 0xc2492e, 0, 0.36, 0, 48), cyl(1.3, 1.3, 0.05, 0xe9e0cf, 0, 0.59, 0, 48));
  flat.push(cyl(1.16, 1.16, 0.03, 0xd9572f, 0, 0.62, 0, 48));
  for (let i = 0; i < 90; i++) { const a = i * 2.39996, d = 1.05 * Math.sqrt((i + 0.5) / 90); flat.push(cyl(0.045, 0.05, 0.03, i % 3 ? 0xf6c84a : 0x7a3a1e, Math.cos(a) * d, 0.645, Math.sin(a) * d, 6)); }
  g.add(mesh(merge(flat.map((q) => (q.index ? q.toNonIndexed() : q)).map((q) => { q.deleteAttribute('uv'); return q; })), std({ roughness: 0.42 }), false), mesh(merge(stone), std()));
  // a low ring of flowers outside the paving, open towards the path
  const bloom = [[], []], green = [];
  for (let i = 0; i < 150; i++) { const a = i / 150 * Math.PI * 2; if (Math.cos(a) < -0.62) continue; const d = R + 1.5 + (i % 3) * 0.42; (i % 3 === 2 ? green : bloom[Math.floor(i / 25) % 2]).push({ x: Math.cos(a) * d, y: 0.06, z: Math.sin(a) * d, ry: r() * 6, s: 0.62 + r() * 0.2 }); }
  g.add(farCopy(instances(flowerClump(5105, 0xf2b51e), leafMaterial, bloom[0], false)), farCopy(instances(flowerClump(5106, 0xe8553c), leafMaterial, bloom[1], false)), farCopy(instances(shrub(5107, [0x2f6f2a, 0x3f8a32, 0x5a9f3c]), leafMaterial, green, false)));
  const lamp = []; for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2; lamp.push(box(0.12, 0.05, 0.34, 0xfff0d2, Math.cos(a) * (R + 0.04), 0.2, Math.sin(a) * (R + 0.04), -a)); }
  const l = mesh(merge(lamp), glowAtNight(std(), 0xffc878, 2)); l.castShadow = false; g.add(l);
  return g;
}

// raised round beds with a shade tree and a ring bench, set in an inlaid granite rose
function treeSeats() {
  const g = new THREE.Group(), stone = [], wood = [], metal = [], trees = [], bloom = [], pools = [], lamp = [], r = rng(5109);
  [...SEATS, ...STAGE_SEATS].forEach(([X, Z, up = 0], n) => {
    for (const [r0, r1, k, tones] of [[2.1, 3.0, 24, [0xe2d9c8, 0xd2c7b3]], [3.02, 3.4, 30, [0x77716a, 0x857f77]], [3.42, 4.5, 36, [0xd8cdb9, 0xc6baa5]]]) for (let i = 0; i < k; i++) {
      const a = (i + 0.5) / k * Math.PI * 2, m = (r0 + r1) / 2; stone.push(box(r1 - r0, 0.05, m * Math.PI * 2 / k - 0.03, tones[i % 2], X + Math.cos(a) * m, up + 0.09, Z + Math.sin(a) * m, -a));
    }
    stone.push(cyl(1.42, 1.5, 0.62, 0xcfc6b5, X, up + 0.38, Z, 40), cyl(1.3, 1.3, 0.04, 0x4a3b2a, X, up + 0.7, Z, 32));
    for (let i = 0; i < 40; i++) { const a = (i + 0.5) / 40 * Math.PI * 2; wood.push(box(0.56, 0.06, 0.27, i % 2 ? 0xa87545 : 0x9a6a3c, X + Math.cos(a) * 1.82, up + 0.56, Z + Math.sin(a) * 1.82, -a)); if (i % 5 === 2) { metal.push(box(0.4, 0.44, 0.05, 0x34383c, X + Math.cos(a) * 1.8, up + 0.32, Z + Math.sin(a) * 1.8, -a)); lamp.push(box(0.05, 0.05, 0.3, 0xfff0d2, X + Math.cos(a) * 1.53, up + 0.47, Z + Math.sin(a) * 1.53, -a)); } }
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; bloom.push({ x: X + Math.cos(a) * 1.0, y: up + 0.68, z: Z + Math.sin(a) * 1.0, ry: r() * 6, s: 0.52 }); }
    trees.push({ x: X, y: up + 0.64, z: Z, s: 1.15 + r() * 0.15, ry: n * 1.3 }); pools.push({ x: X, y: up + 0.14, z: Z, r: 4.6, halo: 0, hy: 1 });
  });
  g.add(mesh(merge(stone), std()), mesh(merge(wood), std({ roughness: 0.65 })), mesh(merge(metal), std({ roughness: 0.45, metalness: 0.4 })), farCopy(instances(flowerClump(5111, 0xfbf6ea), leafMaterial, bloom, false)));
  g.add(plant(shadeTree(5113, [0x3f8a26, 0x5aa032, 0x74b03c], [0xffe08a, 0xf6c84a]), trees, false));
  const l = mesh(merge(lamp), glowAtNight(std(), 0xffc878, 1.6)); l.castShadow = false; g.add(l, lightPools(pools, { power: 0.8, color: 0xffd9a0 }));
  return g;
}

// a food-street table under its parasol: a low square plastic table with glasses, a hot pot and chopsticks, four plastic stools round it
export function foodTable(cloth, plastic = 0xd5302a) {
  const dark = new THREE.Color(plastic).multiplyScalar(0.72).getHex(), parts = [...parasol(0, 0, 0, cloth, { r: 1.9, pole: 0x8a8f94 })];
  const legs = (x, z, half, h, splay, c) => { for (const a of [-1, 1]) for (const b of [-1, 1]) parts.push(rod(v3(x + a * half * splay, 0, z + b * half * splay), v3(x + a * half, h, z + b * half), 0.022, 0.03, c, 5)); };
  parts.push(box(0.92, 0.05, 0.92, plastic, 0, 0.55, 0), box(0.86, 0.07, 0.86, dark, 0, 0.5, 0)); legs(0, 0, 0.38, 0.5, 1.08, plastic);
  for (const [x, z, turn] of [[0.86, 0.1, 0.1], [-0.84, -0.12, 0.2], [0.08, 0.88, -0.1], [-0.12, -0.86, 0.15]]) {
    parts.push(box(0.32, 0.035, 0.32, plastic, x, 0.385, z, turn), box(0.29, 0.07, 0.29, dark, x, 0.34, z, turn), box(0.3, 0.025, 0.3, plastic, x, 0.13, z, turn)); legs(x, z, 0.12, 0.34, 1.35, plastic);
  }
  parts.push(cyl(0.15, 0.12, 0.09, 0xb9bdc2, 0.18, 0.625, 0.16, 14), cyl(0.135, 0.135, 0.012, 0xc8642c, 0.18, 0.665, 0.16, 14), cyl(0.09, 0.06, 0.05, 0xf4f1ea, -0.22, 0.6, 0.2, 12), cyl(0.09, 0.06, 0.05, 0xf4f1ea, 0.2, 0.6, -0.24, 12));
  for (const [x, z, c] of [[-0.3, -0.18, 0xd9a441], [-0.12, -0.32, 0xd9a441], [0.36, -0.08, 0x7fb0a0]]) parts.push(cyl(0.035, 0.028, 0.12, c, x, 0.635, z, 8));
  parts.push(box(0.012, 0.012, 0.24, 0x7a4a2a, -0.1, 0.585, 0.22, 0.3), box(0.012, 0.012, 0.24, 0x7a4a2a, -0.075, 0.585, 0.22, 0.34));
  return merge(parts.map((q) => (q.index ? q.toNonIndexed() : q)).map((q) => { q.deleteAttribute('uv'); return q; }));
}

export function riverPark() {
  const g = new THREE.Group(); g.name = 'riverPark';
  g.add(path(), sunflower(), treeSeats());
  return g;
}
