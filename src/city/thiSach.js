// The ground between Thi Sách street and the back of the old barracks and Kim Ngân, which was bare paving (2026-12-26).
// Google satellite view: small buildings on the street, a walled yard behind the barracks, and big shade trees over both sides of the street.
// The houses themselves are in museumBlock.js (THI). My own design: the lawn, the path, the benches and the exact tree spots. Frame: tdtrow.js.
import * as THREE from 'three';
import { box, cyl, merge, mesh, paint, rng } from './kit.js';
import { ROW } from './d1Frames.js';
import { turf, coping, beds, slabPath, bench, edgeDist } from './underBridge.js';
import { plant, shadeTree } from './plants.js';
import { lightPools } from './glow.js';
import { glowAtNight } from './paint.js';
import { fairyLights, treeSpots } from './walkLights.js';

const YARD = [[-69.3, 231], [-58.5, 231], [-58.5, 246.2], [-59.5, 246.2]];   // between the red-roofed block and the museum's drive (museumYard.js, x -57.7)
const STRIP = [[-68.6, 261.8], [-65.4, 259.6], [-56.8, 271.8], [-59.9, 274]];   // behind the street houses
const PATH = [[-59, 240], [-61, 237], [-63.6, 234.6], [-66, 231.8]], SEAT = [-62.7, 239.8];
// Thi Sách's middle line (the map); trees stand on the footways, off the houses' doors
const A = [-110, 236.4], B = [-43.9, 329.5], L = Math.hypot(B[0] - A[0], B[1] - A[1]), U = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
const beside = (t, off) => [A[0] + U[0] * t + U[1] * off, A[1] + U[1] * t - U[0] * off];   // off > 0: the river side
export function thiSach() {
  const g = new THREE.Group(); g.name = 'thiSach'; g.position.set(ROW.x, 0, ROW.z); g.rotation.y = ROW.ry;
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), stone = [], wood = [], iron = [], globes = [], pits = [];
  // the yard: a lawn in a stone edge, flower beds round it, a slab path, two benches, a garden lamp
  g.add(turf(YARD, 0.12, 0x5f9038)); coping(YARD, 0.11, stone);
  const line = slabPath(PATH, 0.13, stone, { seed: 77 }), free = (x, z) => line.every(([a, b]) => Math.hypot(x - a, z - b) > 1.15) && Math.hypot(x - SEAT[0], z - SEAT[1]) > 1.7;
  g.add(beds(YARD, 0.12, { seed: 771, free: (x, z) => free(x, z) && edgeDist(YARD, x, z) < 2.6 }));
  g.add(turf(STRIP, 0.12, 0x5f9038), beds(STRIP, 0.12, { seed: 772 })); coping(STRIP, 0.11, stone);
  bench(SEAT[0], 0.14, SEAT[1], 0.6, wood, iron);
  const lamp = (x, z, h = 3.6) => { iron.push(cyl(0.05, 0.08, h, 0x2b2f33, x, h / 2, z, 10), cyl(0.15, 0.2, 0.3, 0x2b2f33, x, 0.15, z, 12), cyl(0.2, 0.2, 0.05, 0x2b2f33, x, h + 0.42, z, 12)); globes.push(cyl(0.17, 0.12, 0.4, 0xfff1d6, x, h + 0.2, z, 14)); return { x, y: 0.2, z, r: 5, hy: h, halo: 0.02 }; };
  const pools = [lamp(-59.4, 241.6), lamp(-53, 266, 4), lamp(-53.2, 276.6, 4)];
  const yard = [[-60.6, 233], [-60.3, 243.3]].map(([x, z], i) => ({ x, y: 0.12, z, ry: i * 2.1, s: 0.98 - (i % 3) * 0.1 }));
  yard.push(...[[-65.4, 262.6], [-61.2, 268.4]].map(([x, z], i) => ({ x, y: 0.12, z, ry: 1 + i * 2.4, s: 0.84 })));
  // the street: tall trees in stone-edged pits every 9 m on the market's side; on the houses' side only south of them
  const street = [];
  const pit = ([x, z], s) => { const ry = Math.atan2(U[0], U[1]); pits.push(box(1.5, 0.03, 1.5, 0x4a4640, x, 0.33, z, ry)); for (const [w, d, ox, oz] of [[1.8, 0.14, 0, 0.82], [1.8, 0.14, 0, -0.82], [0.14, 1.6, 0.82, 0], [0.14, 1.6, -0.82, 0]]) { const b = box(w, 0.1, d, 0xb9b0a0, 0, 0, 0); b.translate(ox, 0.34, oz).rotateY(ry).translate(x, 0, z); stone.push(b); } street.push({ x, y: 0.3, z, ry: x * 3, s }); };
  for (let t = 3; t < 72; t += 9) pit(beside(t, -6.6), 0.8 + (t % 4) * 0.05);
  for (const t of [82, 92]) pit(beside(t, 7.2), 0.74);
  g.add(plant(shadeTree(83, [0x4a9a20, 0x5aa824]), [...yard, ...street]));
  { const fairy = [], q = rng(8302); [...yard, ...street].forEach((t) => treeSpots(fairy, t.x, t.z, t.s, 0, q, t.y)); g.add(fairyLights(fairy, [0xffc070, 0xffa54a])); }
  // the yard wall along the barracks' back lane, plastered cream with a stone cap; it stops at z 278 so the yard can be reached from the street, round the last house
  stone.push(paint(new THREE.BoxGeometry(0.2, 1.5, 16).translate(-52.4, 0.75, 270), 0xeadcb8), box(0.34, 0.1, 16.2, 0xd6cdb9, -52.4, 1.54, 270), ...[262, 270, 278].map((z) => box(0.42, 1.75, 0.42, 0xe2d2aa, -52.4, 0.875, z)));
  g.add(mesh(merge(stone), std({ roughness: 0.85 })), mesh(merge(pits), std({ roughness: 1 }), false), mesh(merge(wood), std({ roughness: 0.7 })), mesh(merge(iron), std({ roughness: 0.5, metalness: 0.4 })), mesh(merge(globes), glowAtNight(std({ roughness: 0.4 }), 0xffdca0, 1.5), false), lightPools(pools, { power: 0.8, color: 0xffc58a }));
  return g;
}
