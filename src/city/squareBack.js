// Behind and beside the towers of Mê Linh square, after the Google satellite view (2026):
//   the Hilton's lower back wing, which fills the ground between the hotel, The Myst and Phan Văn Đạt street (narrow houses stood here before);
//   the planted ground behind Vietcombank Tower, up to Mạc Thị Bưởi street (three loose houses stood here before).
// Guesses: the wing's height (level with floor blades of the hotel's base), its windows, the roof terrace and the planting.
import * as THREE from 'three';
import { box, cyl, merge, mesh, paint, instances, rng, inside } from './kit.js';
import { MAT } from './materials.js';
import { glowAtNight } from './paint.js';
import { turf, coping, beds, bench, slabPath, lotusBowl } from './underBridge.js';
import { plant, shadeTree, shrub, leafMaterial } from './plants.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, ...o });
const clean = (p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; };
export const prism = (q, y0, h, c) => paint(new THREE.ExtrudeGeometry(new THREE.Shape(q.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0), c);
// each side of an outline as a frame: u runs 0..L along it, `put` places a box with its middle `off` metres out of the wall
export function sides(q, fn) {
  q.forEach(([ax, az], i) => {
    const [bx, bz] = q[(i + 1) % q.length], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    let nx = uz, nz = -ux; if (inside(q, (ax + bx) / 2 + nx * 0.2, (az + bz) / 2 + nz * 0.2)) { nx = -nx; nz = -nz; }
    const ry = Math.atan2(-uz, ux);
    fn({ i, L, nx, nz, ry, at: (u, off) => [ax + ux * u + nx * off, az + uz * u + nz * off], put: (list, w, h, d, c, u, y, off) => list.push(box(w, h, d, c, ax + ux * u + nx * off, y, az + uz * u + nz * off, ry)) });
  });
}

export const HILTON_BACK = [[-470, 521.4], [-424.6, 525.2], [-424.6, 546.6], [-431.4, 549], [-426, 562.4], [-447, 566], [-466, 567.4], [-484, 550], [-471, 537]];
const GARDEN = [[-488, 497.2], [-469, 478.3], [-461.8, 498]], BED_BACK = [[-461.4, 480], [-435, 452.4], [-439, 455.4], [-448, 457.8], [-456.6, 474.4]], BED_SIDE = [[-460.6, 482], [-455.4, 495.6], [-446.6, 496.2], [-453, 484]];
export const CORNER = [[-486.5, 517.5], [-474.5, 518.6], [-475.5, 536], [-486, 546]];   // the round court at the corner of Phan Văn Đạt

export function squareBack() {
  const g = new THREE.Group(); g.name = 'squareBack';
  const white = [], pane = [], lit = [], stone = [], dark = [], wood = [], iron = [], green = [], glow = [], r = rng(614);
  // ---- the hotel's back wing: a tall stone and glass ground floor, four floors with the hotel's white blades, a green roof terrace ----
  const H = 27, LINES = [9, 13.5, 18, 22.5, 27];
  stone.push(prism(HILTON_BACK, 0, H, 0x59666f));
  sides(HILTON_BACK, ({ L, put, at, i }) => {
    if (L < 3) return;
    const n = Math.max(1, Math.round(L / 3.1)), w = L / n;
    for (const y of LINES) put(white, L + 0.9, y === H ? 0.9 : 0.42, 1.0, 0xf1f3f2, L / 2, y, 0.42);
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) * w;
      for (let f = 0; f < 4; f++) {
        put(r() < 0.34 ? lit : pane, w - 0.12, 4.02, 0.1, r() < 0.5 ? 0x6c808b : 0x7d909a, u, LINES[f] + 2.24, 0.06);
        if (r() < 0.45) put(white, w * 0.42, 3.96, 0.08, r() < 0.6 ? 0xb98a5e : 0xe5e8e6, u - w * 0.22, LINES[f] + 2.24, 0.1);     // timber screens and drawn blinds
        if (f % 2 === 1 && k % 3 !== 1) { put(stone, w * 0.8, 0.42, 0.42, 0xd8d2c4, u, LINES[f] + 0.42, 0.66); for (const o of [-0.8, 0, 0.8]) { const [gx, gz] = at(u + o, 0.68); green.push({ x: gx, y: LINES[f] + 0.55, z: gz, ry: r() * 6, s: 0.62 + r() * 0.2 }); } }
      }
      put(k % 4 === 1 ? pane : lit, w - 0.5, 6.4, 0.1, 0x8fa6b0, u, 4.1, 0.08);
      put(dark, w - 0.5, 0.12, 0.16, 0x2c3439, u, 5.2, 0.1); put(dark, 0.08, 6.4, 0.16, 0x2c3439, u, 4.1, 0.1);
    }
    for (let k = 0; k <= n; k++) { put(stone, 0.62, 8.8, 0.7, 0xcfc8ba, k * w, 4.4, 0.18); put(white, 0.1, H - 9, 0.46, 0xdfe4e4, k * w, (H + 9) / 2, 0.24); }
    put(stone, L, 0.7, 0.5, 0x8d8778, L / 2, 0.35, 0.3);
    if (i === 0) {   // the side door on Phan Văn Đạt: a thin white canopy on hangers, glass doors, planters
      put(white, 11, 0.28, 3.4, 0xf6f7f5, L * 0.42, 4.5, 1.9); put(glow, 9.6, 0.05, 2.6, 0xfff0d2, L * 0.42, 4.34, 1.9);
      for (const o of [-1.1, 1.1]) { put(dark, 0.07, 2.4, 0.07, 0xcfd4d8, L * 0.42 + o, 1.2, 0.2); put(lit, 2, 2.7, 0.08, 0xd9c7a2, L * 0.42 + o * 1.05, 1.4, 0.16); }
      for (const o of [-6.4, 6.4]) put(stone, 2.6, 0.62, 0.9, 0x34393c, L * 0.42 + o, 0.31, 1.3);
    }
  });
  stone.push(prism(HILTON_BACK, H + 0.02, 0.1, 0xb7b2a6));
  // the roof: air-conditioning plant behind a louvred screen, solar panels, a terrace with green and a timber shade
  for (const [x, z, w, d] of [[-452, 553, 15, 9], [-436, 535, 9, 13]]) {
    const a = -0.76; dark.push(box(w, 2.2, d, 0x7d868b, x, H + 1.2, z, a));
    for (let k = 0; k < 7; k++) white.push(box(w + 0.4, 0.12, d + 0.4, 0xdadfde, x, H + 0.4 + k * 0.32, z, a));
    for (const o of [-1, 1]) dark.push(cyl(1.3, 1.3, 0.5, 0x4c5459, x + Math.cos(a) * w * 0.25 * o, H + 2.5, z - Math.sin(a) * w * 0.25 * o, 20));
  }
  for (let k = 0; k < 10; k++) dark.push(box(1.7, 0.08, 3.2, 0x1f3a5c, -468 + (k % 5) * 2, H + 0.75, 530 + Math.floor(k / 5) * 4.2, 0.08, 0.2));
  for (let k = 0; k < 9; k++) wood.push(box(0.14, 0.2, 6, 0x9a6a3c, -462 + k * 1.1, H + 3.1, 541, 0));
  for (const [x, z] of [[-462, 538.4], [-462, 543.6], [-453.2, 538.4], [-453.2, 543.6]]) wood.push(box(0.2, 3, 0.2, 0x8a5d34, x, H + 1.6, z));
  for (const z of [538.4, 543.6]) wood.push(box(9.2, 0.22, 0.14, 0x8a5d34, -457.6, H + 2.96, z));
  sides(HILTON_BACK.map(([x, z]) => { const dx = -453 - x, dz = 545 - z, l = Math.hypot(dx, dz); return [x + dx / l * 1.5, z + dz / l * 1.5]; }), ({ L, at }) => { for (let u = 0.6; u < L - 0.4; u += 0.95) { const [x, z] = at(u, 0); green.push({ x, y: H + 0.1, z, ry: r() * 6, s: 1.25 + r() * 0.4 }); } });

  // ---- the round court at the corner: a clipped ring of green round a lotus bowl ----
  { const x = -479.6, z = 527.4; g.add(lotusBowl(x, 0.12, z, 1.7)); stone.push(cyl(5.2, 5.2, 0.1, 0xcfc6b5, x, 0.07, z, 48), cyl(3.5, 3.5, 0.03, 0xa89f90, x, 0.13, z, 48), cyl(3.2, 3.2, 0.03, 0xd9d0c0, x, 0.14, z, 48));
    for (let k = 0; k < 30; k++) { const a = k / 30 * Math.PI * 2; if (Math.abs(Math.sin(a * 2)) > 0.25) green.push({ x: x + Math.cos(a) * 4.7, y: 0.1, z: z + Math.sin(a) * 4.7, ry: r() * 6, s: 0.78 }); } }

  // ---- the planted ground behind Vietcombank Tower ----
  const path = slabPath([[-484, 499.5], [-474.5, 491.5], [-468.8, 484], [-466, 476.5]], 0.28, stone, { w: 1.4, seed: 8 }), off = (x, z) => path.every(([px, pz]) => Math.hypot(px - x, pz - z) > 1.3);
  [GARDEN, BED_BACK, BED_SIDE].forEach((q, i) => { g.add(turf(q, 0.24, 0x55803a)); coping(q, 0.24, stone); g.add(beds(q, 0.26, { seed: 31 + i, free: i ? undefined : off, colours: [[0xffffff, 0xf2b13c, 0xe8559b], [0xef6a50, 0xffffff], [0xffffff, 0xe8559b]][i] })); });
  bench(-470.2, 0.24, 494.2, 2.5, wood, iron, 2.2); bench(-478.6, 0.24, 490, -0.75, wood, iron, 2.2);
  g.add(plant(shadeTree(95, [0x4a9a20, 0x5aa824]), [{ x: -479.5, y: 0.2, z: 495, ry: 1, s: 0.8 }, { x: -466.4, y: 0.2, z: 491.5, ry: 3, s: 0.86 }, { x: -458.6, y: 0.2, z: 490.8, ry: 5, s: 0.7 }]));

  g.add(mesh(merge(stone.map(clean)), MAT.stone()), mesh(merge(white.map(clean)), std({ roughness: 0.5 })), mesh(merge(dark.map(clean)), std({ roughness: 0.5, metalness: 0.25 })),
    mesh(merge(pane.map(clean)), std({ roughness: 0.12, metalness: 0.55, envMapIntensity: 1.5 })), mesh(merge(lit.map(clean)), glowAtNight(std({ roughness: 0.14, metalness: 0.45, envMapIntensity: 1.4 }), 0xffcf8c, 0.55)),
    mesh(merge(glow.map(clean)), glowAtNight(std(), 0xffe2b0, 1.2), false), mesh(merge(wood.map(clean)), MAT.agedWood()), mesh(merge(iron.map(clean)), std({ roughness: 0.45, metalness: 0.5 })),
    instances(shrub(615, [0x2f6d24, 0x4a8c30]), leafMaterial, green, false));
  return g;
}
