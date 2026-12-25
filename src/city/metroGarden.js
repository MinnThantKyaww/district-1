// The lawn between The METT, The Crest and the street behind The Galleria: it was plain grass with trees grown into each other.
// My own design (no photo of this ground found): a round court with a lotus bowl and benches, stone paths to both towers' pavements,
// flower beds and shade trees set apart from each other. World coordinates.
import * as THREE from 'three';
import { merge, mesh, paint, rng, inside } from './kit.js';
import { surfaced } from './textures.js';
import { lightPools } from './glow.js';
import { glowAtNight } from './paint.js';
import { turf, coping, beds, bench, slabPath, lotusBowl, CORAL, WHITE, GOLD } from './underBridge.js';
import { shadeTree, plant } from './plants.js';
import { lookFor, childLook } from './people.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o });
export const METRO_LAWN = [[482, 131.5], [496, 135], [493.5, 147], [487, 157], [482, 167], [478, 171], [465.5, 164], [469, 155], [475, 143]];
const O = [480, 152.5], Y = 0.06, PATHS = [[[485.6, 147.4], [489.5, 142], [496, 136.5], [503, 130.8]], [[482.6, 159.6], [484.4, 162.4], [488.4, 163.4]]];
const near = (x, z) => Math.min(Math.hypot(x - O[0], z - O[1]) - 6.6, ...PATHS.map((p) => { let d = 99; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, e] = p[i], t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2))); d = Math.min(d, Math.hypot(x - a - (c - a) * t, z - b - (e - b) * t)); } return d - 1; }));
export const inMetroGarden = (x, z, pad = 0.6) => inside(METRO_LAWN, x, z) || near(x, z) < pad;
// for carpet.js: where blades may stand
export const metroLawn = (x, z) => (x < 462 || x > 506 || z < 126 || z > 174 ? null : near(x, z) < 0.4 ? false : inside(METRO_LAWN, x, z) ? Y + 0.01 : null);

// one paving stone of a ring: a wedge with a thin joint all round
function wedge(e, t, n, r, i) {
  let a = 0.011, o = Math.max(1, Math.round((r - n) / 0.07)), s = [];
  for (let e = 0; e <= o; e++) { let i = n + a / t + (r - n - 2 * a / t) * e / o; s.push(new THREE.Vector2(O[0] + Math.cos(i) * t, -O[1] - Math.sin(i) * t)); }
  for (let t = o; t >= 0; t--) { let i = n + a / e + (r - n - 2 * a / e) * t / o; s.push(new THREE.Vector2(O[0] + Math.cos(i) * e, -O[1] - Math.sin(i) * e)); }
  return paint(new THREE.ExtrudeGeometry(new THREE.Shape(s), { depth: 0.05, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, 0.1, 0), i);
}
// two friends and a third on the benches, someone on the phone, a child by the lotus bowl
export function metroGardenPeople(e) {
  let t = 19300, n = { hat: null, backpack: false }, r = (n, r, i, a, o) => {
    let s = new THREE.Matrix4().makeRotationY(a).setPosition(r, o, i), c = t++;
    e.add(n, () => ({ matrix: s, phase: c }));
  };
  for (let [e, i] of [[2.2, 0.45], [2.2, -0.45], [4.6, 0.1]]) r(lookFor(t, { pose: 'sit', ...n }), O[0] + Math.cos(e) * 5.42 - Math.sin(e) * i, O[1] + Math.sin(e) * 5.42 + Math.cos(e) * i, Math.atan2(-Math.cos(e), -Math.sin(e)), 0.19);
  r(lookFor(t, { pose: 'phone', ...n }), O[0] + 2.9, O[1] + 1.6, -2.1, 0.15);
  r(childLook(t), O[0] + 0.9, O[1] + 2.75, Math.PI - 0.3, 0.15);
}
export function metroGarden() {
  let e = new THREE.Group(), t = [], n = [], r = [], i = rng(515);
  e.name = 'metroGarden';
  e.add(turf(METRO_LAWN, Y), beds(METRO_LAWN, 0.08, { seed: 516, free: (e, t) => near(e, t) > 0.7, colours: [CORAL, WHITE, GOLD], belt: 1.7, drift: 0.14 }));
  coping(METRO_LAWN, -0.04, t, { w: 0.24 });
  t.push(paint(new THREE.CylinderGeometry(6.72, 6.72, 0.08, 72).translate(O[0], 0.08, O[1]), 0x978d7b));
  let a = [0xe2d9c8, 0xd9cfbc, 0xd2c7b3, 0xdcd4c6], o = [0xd8cdb9, 0xcdc1ac, 0xc6baa5, 0xd3c9b8], s = [0x8f5a48, 0x9b6450, 0x86513f], c = [0x8d8678, 0x9c9484, 0x7f7a6e];
  for (let [e, n, r, l, u] of [
    [1.22, 1.58, 22, c, 0],
    [1.6, 1.96, 28, c, 0.5],
    [1.98, 2.36, 34, c, 0],
    [2.4, 3.9, 20, a, 0],
    [3.94, 4.4, 44, s, 0],
    [4.44, 5.5, 32, o, 0],
    [5.53, 6.4, 32, a, 0.5],
    [6.43, 6.68, 60, c, 0]
  ]) for (let a = 0; a < r; a++) t.push(wedge(e, n, (a + u) / r * Math.PI * 2, (a + 1 + u) / r * Math.PI * 2, i.pick(l)));
  e.add(lotusBowl(O[0], 0.12, O[1], 1.9));
  for (let e of [2.2, 3.4, 4.6]) bench(O[0] + Math.cos(e) * 5.5, 0.15, O[1] + Math.sin(e) * 5.5, Math.PI - e, n, r);
  PATHS.forEach((e, n) => slabPath(e, 0.11, t, { w: 1.7, seed: 517 + n }));
  e.add(plant(shadeTree(98, [0x4a9a22, 0x6aa828]), [[470.8, 161.5], [471.5, 152.3], [478.5, 142.2], [486, 135.5], [491.5, 150], [476.6, 167.2]].map(([e, t]) => ({ x: e, z: t, ry: i() * 6, s: i.range(0.85, 1) })), false));
  // low lamps beside the two paths and round the court: after dark the garden was a dark patch
  const lamps = [[487.0, 144.2], [490.6, 143.6], [494.2, 136.4], [498.6, 136.0], [482.9, 162.6], [486.2, 161.8]].concat([0.6, 1.5, 2.8, 4.0, 5.2].map((q) => [O[0] + Math.cos(q) * 6.95, O[1] + Math.sin(q) * 6.95])), light = [];
  for (const [x, z] of lamps) { r.push(paint(new THREE.CylinderGeometry(0.05, 0.06, 0.62, 14).translate(x, 0.4, z), 0x34383c), paint(new THREE.CylinderGeometry(0.1, 0.085, 0.05, 18).translate(x, 0.82, z), 0x34383c)); light.push(paint(new THREE.CylinderGeometry(0.06, 0.06, 0.09, 14).translate(x, 0.75, z), 0xffe6bd)); }
  e.add(mesh(merge(light), glowAtNight(std({ roughness: 0.4 }), 0xffd79a, 2), false), lightPools(lamps.map(([x, z]) => ({ x, y: 0.17, z, r: 3, halo: 0.25 })), { power: 0.6, color: 0xffd9a0 }));
  e.add(mesh(merge(t), surfaced(std())), mesh(merge(n), std({ roughness: 0.65 })), mesh(merge(r), std({ roughness: 0.45, metalness: 0.4 })), lightPools([{ x: O[0], y: 0.18, z: O[1], r: 8, halo: 0 }]));
  return e;
}
