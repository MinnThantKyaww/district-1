// The T-shaped jetty off the river walk, between Lotte and The Nexus. The satellite view shows its outline: a long narrow deck with a cross-head.
// Everything standing on it is a design, after photos of public river landings (Bing Images): a boarded deck between pale stone edges, piles with
// crossheads, a steel rail, twin bell lamps like those of Ben Bach Dang park, flower planters, and a light shelter with benches facing the water.
// Local frame: t runs out from the bank, o across (o < 0 toward the bridge).
import * as THREE from 'three';
import { box, cyl, rod, v3, merge, mesh, instances, farCopy, rng } from './kit.js';
import { MAT } from './materials.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { flowerClump, leafMaterial } from './plants.js';
import { bench, CORAL, WHITE, MAGENTA } from './underBridge.js';

const O = [-188.5, 86], A = Math.atan2(0.985, 0.17), ux = Math.sin(A), uz = Math.cos(A), nx = -uz, nz = ux;
const LEN = 46, HALF = 1.75, HEAD = [43, 49.4], WIDE = 11, TOP = 0.44;
const STEEL = 0x7d8f95, GREEN = 0x2e4a3a, STONE = 0xcfc8ba;
const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
const at = (t, o) => [O[0] + ux * t + nx * o, O[1] + uz * t + nz * o];

export function riverJetty() {
  const g = new THREE.Group(); g.name = 'riverJetty';
  const stone = [], wood = [], steel = [], metal = [], lamp = [], pools = [], soil = [], blooms = [[], [], []], r = rng(518);
  const put = (list, across, h, along, color, t, o, y) => { const [x, z] = at(t, o); list.push(box(across, h, along, color, x, y, z, A)); };
  const post = (list, r0, r1, h, color, t, o, y, seg = 12) => { const [x, z] = at(t, o); list.push(cyl(r0, r1, h, color, x, y, z, seg)); };

  // ---- deck: a slab with pale stone edges, boards across the arm and along the head ----
  put(stone, HALF * 2 - 0.2, 0.42, HEAD[0], 0xa9a498, HEAD[0] / 2, 0, 0.14);
  put(stone, WIDE * 2 - 0.2, 0.42, HEAD[1] - HEAD[0] - 0.2, 0xa9a498, (HEAD[0] + HEAD[1]) / 2, 0, 0.14);
  for (const s of [-1, 1]) put(stone, 0.3, 0.52, HEAD[0], STONE, HEAD[0] / 2, s * (HALF - 0.15), 0.2);
  for (const s of [-1, 1]) { put(stone, 0.34, 0.52, HEAD[1] - HEAD[0], STONE, (HEAD[0] + HEAD[1]) / 2, s * (WIDE - 0.17), 0.2); put(stone, WIDE - HALF, 0.52, 0.34, STONE, HEAD[0] + 0.17, s * (WIDE + HALF) / 2, 0.2); }
  put(stone, WIDE * 2, 0.52, 0.34, STONE, HEAD[1] - 0.17, 0, 0.2);
  const tone = () => [0xa9794a, 0xb58453, 0x9d6e42, 0xae7f50][Math.floor(r() * 4)];
  put(stone, HALF * 2 - 0.02, 0.5, 1.3, STONE, 0.15, 0, 0.21);   // the threshold over the wall
  for (let t = 0.9; t < HEAD[0] + 0.3; t += 0.2) put(wood, HALF * 2 - 0.62, 0.05, 0.18, tone(), t, 0, TOP - 0.025);
  for (let o = -WIDE + 0.45; o < WIDE - 0.35; o += 0.2) put(wood, 0.18, 0.05, HEAD[1] - HEAD[0] - 0.7, tone(), (HEAD[0] + HEAD[1]) / 2, o, TOP - 0.02);

  // ---- piles with crossheads, dark at the water line ----
  const pile = (t, o) => { post(stone, 0.34, 0.34, 3.6, 0xb1aca0, t, o, -1.75, 14); post(stone, 0.35, 0.35, 0.5, 0x5e5d50, t, o, -2.35, 14); };
  for (let t = 5; t < HEAD[0] - 2; t += 7.4) { put(stone, HALF * 2 + 0.2, 0.4, 0.8, 0xb8b2a5, t, 0, -0.22); for (const s of [-1, 1]) pile(t, s * 1.15); }
  for (const o of [-9, -4.5, 0, 4.5, 9]) { put(stone, 0.8, 0.4, HEAD[1] - HEAD[0] - 0.3, 0xb8b2a5, (HEAD[0] + HEAD[1]) / 2, o, -0.22); for (const t of [HEAD[0] + 1.2, HEAD[1] - 1.2]) pile(t, o); }
  for (const o of [-9.6, -6.4, -3.2, 3.2, 6.4, 9.6]) { const [x, z] = at(HEAD[1] + 0.12, o); metal.push(box(0.34, 1.7, 0.24, 0x23272a, x, -0.75, z, A)); }   // rubber fenders

  // ---- rail: flat posts, a rounded top rail, four thin bars ----
  const rail = (t0, o0, t1, o1) => {
    const L = Math.hypot(t1 - t0, o1 - o0), n = Math.max(1, Math.round(L / 1.6)), P = (k, y) => { const [x, z] = at(t0 + (t1 - t0) * k, o0 + (o1 - o0) * k); return v3(x, y, z); };
    for (let i = 0; i <= n; i++) { const p = P(i / n, 0); steel.push(box(0.05, 1.0, 0.09, STEEL, p.x, TOP + 0.52, p.z, A)); }
    steel.push(rod(P(0, TOP + 1.05), P(1, TOP + 1.05), 0.04, 0.04, 0x8fa0a6, 8));
    for (let k = 0; k < 4; k++) steel.push(rod(P(0, TOP + 0.2 + k * 0.2), P(1, TOP + 0.2 + k * 0.2), 0.012, 0.012, 0xaab6ba, 5));
  };
  for (const s of [-1, 1]) { rail(0.9, s * (HALF - 0.15), HEAD[0] + 0.17, s * (HALF - 0.15)); rail(HEAD[0] + 0.17, s * (HALF - 0.15), HEAD[0] + 0.17, s * (WIDE - 0.17)); rail(HEAD[0] + 0.17, s * (WIDE - 0.17), HEAD[1] - 0.17, s * (WIDE - 0.17)); rail(HEAD[1] - 0.17, s * (WIDE - 0.17), HEAD[1] - 0.17, s * 1.6); }

  // ---- gateway on the bank: two stone piers with lit caps ----
  for (const s of [-1, 1]) { put(stone, 0.46, 1.5, 0.46, STONE, 0.6, s * (HALF + 0.12), TOP + 0.72); put(stone, 0.6, 0.1, 0.6, 0xe0d9cb, 0.6, s * (HALF + 0.12), TOP + 1.52); put(lamp, 0.3, 0.2, 0.3, 0xffe9c4, 0.6, s * (HALF + 0.12), TOP + 1.67); put(metal, 0.4, 0.05, 0.4, GREEN, 0.6, s * (HALF + 0.12), TOP + 1.8); }

  // ---- twin bell lamps ----
  const twin = (t, o) => {
    post(metal, 0.13, 0.17, 0.5, GREEN, t, o, TOP + 0.25); post(metal, 0.05, 0.075, 3.6, GREEN, t, o, TOP + 2.2); post(metal, 0.09, 0.09, 0.08, GREEN, t, o, TOP + 3.3); post(metal, 0.01, 0.05, 0.3, GREEN, t, o, TOP + 4.1);
    const [x, z] = at(t, o);
    for (const s of [-1, 1]) { const [a, b] = at(t + s * 0.52, o); metal.push(rod(v3(x, TOP + 3.5, z), v3(a, TOP + 3.82, b), 0.025, 0.025, GREEN, 6), cyl(0.05, 0.27, 0.24, GREEN, a, TOP + 3.66, b, 16), cyl(0.03, 0.03, 0.1, GREEN, a, TOP + 3.82, b, 8)); lamp.push(cyl(0.2, 0.13, 0.16, 0xfff0d2, a, TOP + 3.48, b, 14)); }
    pools.push({ x, y: TOP + 0.04, z, r: 5.2, halo: 0.55, hy: 3.2 });
  };
  for (const t of [9, 19, 29, 39]) twin(t, -HALF + 0.42);
  for (const s of [-1, 1]) twin(46.2, s * (WIDE - 0.7));

  // ---- planters: stone troughs, one colour each ----
  const trough = (t, o, along, across, k) => {
    put(stone, across, 0.5, along, 0xc3bcae, t, o, TOP + 0.25); put(stone, across + 0.08, 0.06, along + 0.08, 0xddd6c8, t, o, TOP + 0.5); put(soil, across - 0.16, 0.05, along - 0.16, 0x4a3a28, t, o, TOP + 0.52);
    for (let a = -along / 2 + 0.25; a <= along / 2 - 0.2; a += 0.36) for (let b = -across / 2 + 0.22; b <= across / 2 - 0.2; b += 0.34) { const [x, z] = at(t + a, o + b); blooms[k].push({ x, y: TOP + 0.5, z, ry: r() * 6.3, s: r.range(0.72, 0.95) }); }
  };
  [14, 24, 34].forEach((t, i) => trough(t, HALF - 0.62, 3.2, 0.6, [0, 2, 0][i]));
  for (const s of [-1, 1]) { trough(HEAD[0] + 0.85, s * 6.4, 0.7, 7, s < 0 ? 0 : 2); trough(HEAD[1] - 0.85, s * 9.2, 0.7, 2, 1); }

  // ---- shelter: four slim steel portals, a white roof edge and a boarded ceiling ----
  const RT = 46.6, H = TOP + 3.1;
  for (const s of [-1, 1]) for (const o of [s * 3, s * 6.6]) { for (const t of [RT - 1.1, RT + 1.1]) put(steel, 0.1, 3.1, 0.1, 0xe8ebea, t, o, TOP + 1.55); put(steel, 0.1, 0.16, 3.1, 0xe8ebea, RT, o, H - 0.02); }
  for (const s of [-1, 1]) {
    const o = s * 4.8;
    put(stone, 5, 0.12, 3.5, 0xf1efe8, RT, o, H + 0.2); for (const e of [-1, 1]) { put(stone, 5.06, 0.22, 0.08, 0xf7f5ef, RT + e * 1.75, o, H + 0.17); put(stone, 0.08, 0.22, 3.5, 0xf7f5ef, RT, o + e * 2.5, H + 0.17); }
    for (let k = -11; k <= 11; k++) put(wood, 0.16, 0.05, 3.3, tone(), RT, o + k * 0.21, H + 0.1);
    for (const e of [-1, 1]) put(lamp, 4.6, 0.04, 0.05, 0xffe2b4, RT + e * 1.62, o, H + 0.07);
    for (const k of [-1.4, 0, 1.4]) { post(lamp, 0.13, 0.13, 0.04, 0xffe6bd, RT, o + k, H + 0.06, 14); }
    const [px, pz] = at(RT, o); pools.push({ x: px, y: TOP + 0.04, z: pz, r: 5.2, halo: 0.5, hy: 2.6 });
    for (const k of [-1.25, 1.25]) { const [x, z] = at(RT - 0.35, o + k); bench(x, TOP, z, Math.atan2(-uz, ux), wood, metal, 2.1); }
  }

  // ---- working end: mooring bollards, a life ring ----
  for (const o of [-8, -5, -2.4, 2.4, 5, 8]) { post(metal, 0.13, 0.17, 0.42, 0x2f3438, HEAD[1] - 0.45, o, TOP + 0.21); post(metal, 0.2, 0.2, 0.08, 0x3a4045, HEAD[1] - 0.45, o, TOP + 0.44, 14); }
  const [lx, lz] = at(HEAD[0] + 0.45, 2.3); metal.push(box(0.08, 1.5, 0.08, 0xe8ebea, lx, TOP + 0.75, lz, A));
  const ring = (arc, start, color) => { const q = new THREE.TorusGeometry(0.29, 0.065, 8, 10, arc).rotateZ(start).rotateY(A).translate(lx + ux * 0.1, TOP + 1.2, lz + uz * 0.1); return [q, color]; };
  const float = [0, 1, 2, 3].flatMap((k) => [ring(Math.PI / 3, k * Math.PI / 2, 0xe8552f), ring(Math.PI / 6, k * Math.PI / 2 + Math.PI / 3, 0xf4f1ea)]);
  for (const [q, color] of float) { const c = new THREE.Color(color), a = new Float32Array(q.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); const m = mesh(q, std({ roughness: 0.6 }), false); g.add(m); }

  // a thin warm line under the edge, seen on the water at night
  for (const s of [-1, 1]) put(lamp, 0.03, 0.05, HEAD[0] - 1.5, 0xffdca6, HEAD[0] / 2 + 0.5, s * (HALF + 0.01), 0.02);
  put(lamp, WIDE * 2 - 0.6, 0.05, 0.03, 0xffdca6, HEAD[1] + 0.01, 0, 0.02);

  g.add(mesh(merge(stone), MAT.stone()), mesh(merge(wood), std({ roughness: 0.75 })), mesh(merge(steel), std({ roughness: 0.35, metalness: 0.55 })), mesh(merge(metal), std({ roughness: 0.5, metalness: 0.35 })), mesh(merge(soil), std({ roughness: 1 }), false));
  g.add(mesh(merge(lamp), glowAtNight(std({ roughness: 0.4 }), 0xffc98a, 1.3), false), lightPools(pools, { power: 1, color: 0xffd9a0 }));
  [CORAL, WHITE, MAGENTA].forEach((c, i) => { if (blooms[i].length) g.add(farCopy(instances(flowerClump(710 + i, c), leafMaterial, blooms[i], false))); });
  return g;
}
