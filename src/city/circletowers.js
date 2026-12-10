// Công trường Mê Linh and the towers around it, from the Street View photos at "1 Công trường Mê Linh" and "2 Tôn Đức Thắng":
//   Vietcombank Tower (5 Công trường Mê Linh, about 206 m): a tapering glass shaft that steps in as it rises, a stone podium, a crown that
//   narrows to a pyramid and a long mast; OSM puts it at world (-431, 475) and its mapped footprint is the wedge x -464..-403, z 449..500.
//   Hilton Saigon (11 Công trường Mê Linh, OSM (-414, 547)): a glass slab with stepped terraces and a pale crown.
//   The Trần Hưng Đạo statue in the oval park: a tall terracotta pedestal over a granite base inside a round pool, the figure facing the river.
// None of the brand lettering is built.  Heights are judged from the photos (the tower from its published 206 m).
import * as THREE from 'three';
import { box, cyl, ball, rod, v3, merge, mesh, instances, rng } from './kit.js';
import { shrub, shadeTree, plant, leafMaterial } from './plants.js';
import { glassMaterial } from './marina.js';
import { glowAtNight } from './paint.js';

export const VCB = { x: -438, z: 474, ry: 0.78 };
export const HILTON = { x: -415, z: 546, ry: 0.35 };
export const STATUE = { x: -349, z: 521 };
// mapped footprints those buildings replace (skip rule used by far.js)
export const inCircleTowers = (x, z) => Math.hypot(x - VCB.x, z - VCB.z) < 42 || Math.hypot(x - HILTON.x, z - HILTON.z) < 28 || Math.hypot(x - STATUE.x, z - STATUE.z) < 20;
export const inMeLinh = (x, z) => Math.hypot(x - STATUE.x, z - STATUE.z) < 15;

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
const clean = (p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; };
// a square frustum: side width `w0` at the bottom, `w1` at the top
const frustum = (w0, w1, h, color, y) => cyl((w1 * Math.SQRT1_2), (w0 * Math.SQRT1_2), h, color, 0, y + h / 2, 0, 4, 0, 0, Math.PI / 4);

function vietcombank() {
  const g = new THREE.Group();
  const glass = [], stone = [], steel = [], lights = [];
  const GL = 0x4c6a84, GL2 = 0x5c7c96, STONE = 0xd5c9b0, WHITE = 0xe9e6dc, DARK = 0x2b3640;
  // podium: five storeys, pale stone piers and bands with dark glass between, an entrance canopy
  const PW = 46, PH = 22;
  glass.push(box(PW - 1.2, PH, PW - 1.2, GL, 0, PH / 2, 0));
  for (const s of [-1, 1]) for (let k = -4; k <= 4; k++) { stone.push(box(1.2, PH, 1.0, STONE, k * (PW - 2) / 8, PH / 2, s * (PW / 2 - 0.2)), box(1.0, PH, 1.2, STONE, s * (PW / 2 - 0.2), PH / 2, k * (PW - 2) / 8)); }
  for (let y = 5; y <= PH; y += 4.4) stone.push(box(PW + 0.6, 0.5, PW + 0.6, WHITE, 0, y, 0));
  stone.push(box(PW + 1.2, 1.0, PW + 1.2, WHITE, 0, PH + 0.3, 0), box(18, 0.5, 8, WHITE, 0, 6.2, PW / 2 + 3), ...[-7, 7].map((x) => box(0.5, 6.2, 0.5, WHITE, x, 3.1, PW / 2 + 6.5)));
  // shaft: four tiers, each a little narrower, with a stone corner spine and a setback ledge between them
  const tiers = [[PH + 1, 84, 36, 34], [84, 140, 34, 30.5], [140, 190, 30.5, 26.5], [190, 208, 26.5, 22]];
  tiers.forEach(([y0, y1, w0, w1], i) => {
    glass.push(frustum(w0, w1, y1 - y0, i % 2 ? GL2 : GL, y0));
    stone.push(box(w0 + 0.8, 0.9, w0 + 0.8, WHITE, 0, y0 + 0.3, 0));
    // white vertical fins: one at each corner and two on every face, leaning in with the taper
    for (const a of [0, 1, 2, 3]) {
      const ang = a * Math.PI / 2;
      for (const f of [-0.5, -0.22, 0, 0.22, 0.5]) {
        const lean = (w0 - w1) / 2, ox = f * w0, oxTop = f * w1;
        const bottom = v3(ox, y0, w0 / 2 + 0.25), top = v3(oxTop, y1, w1 / 2 + 0.25);
        const r = (p) => v3(p.x * Math.cos(ang) + p.z * Math.sin(ang), p.y, -p.x * Math.sin(ang) + p.z * Math.cos(ang));
        steel.push(rod(r(bottom), r(top), Math.abs(f) === 0.5 ? 0.45 : 0.16, Math.abs(f) === 0.5 ? 0.4 : 0.14, Math.abs(f) === 0.5 ? STONE : WHITE, 6));
        void lean;
      }
    }
  });
  // crown: a short frustum narrowing into a pyramid, lit edges, then the mast with a red lamp
  glass.push(frustum(22, 12, 14, GL, 208));
  stone.push(box(22.8, 0.8, 22.8, WHITE, 0, 208.2, 0), frustum(12, 1.6, 18, WHITE, 222), cyl(0.5, 0.9, 6, WHITE, 0, 243, 0, 8), cyl(0.12, 0.5, 42, 0xcfd3d6, 0, 267, 0, 8));
  for (const a of [0, 1, 2, 3]) { const ang = a * Math.PI / 2 + Math.PI / 4; lights.push(rod(v3(Math.cos(ang) * 8.5, 222, Math.sin(ang) * 8.5), v3(Math.cos(ang) * 1.2, 240, Math.sin(ang) * 1.2), 0.18, 0.1, 0xfff0d0, 6)); }
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xff3b30 }), 0xff2a20, 2.6));
  beacon.position.set(0, 289, 0);
  g.add(mesh(merge(glass.map(clean)), glassMaterial()), mesh(merge(stone.map(clean)), std({ roughness: 0.65 })), mesh(merge(steel.map(clean)), std({ roughness: 0.4, metalness: 0.3 })), new THREE.Mesh(merge(lights.map(clean)), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xffe2a8, 1.4)), beacon);
  g.position.set(VCB.x, 0, VCB.z);
  g.rotation.y = VCB.ry;
  return g;
}

function hilton() {
  const g = new THREE.Group();
  const glass = [], stone = [];
  const GL = 0x3f5f78, STONE = 0xe6dfcf;
  // a slab 44 x 22 m: stone-framed podium of four floors, a glass shaft with terraces cut in at the corners as it rises, a pale crown
  glass.push(box(44, 20, 24, 0x54738a, 0, 10, 0));
  for (let y = 4.5; y < 20; y += 4.5) stone.push(box(45, 0.5, 25, STONE, 0, y, 0));
  stone.push(box(46, 1.2, 26, STONE, 0, 20.4, 0));
  const tiers = [[21, 62, 40, 21], [62, 92, 35, 20], [92, 112, 29, 19]];
  tiers.forEach(([y0, y1, w, d], i) => {
    glass.push(box(w, y1 - y0, d, i % 2 ? 0x4a6a84 : GL, 0, (y0 + y1) / 2, 0));
    for (let y = y0 + 3.5; y < y1; y += 7) stone.push(box(w + 0.6, 0.35, d + 0.6, STONE, 0, y, 0));
    stone.push(box(w + 1.2, 1.0, d + 1.2, STONE, 0, y0 + 0.5, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) stone.push(box(0.9, y1 - y0, 0.9, STONE, sx * (w / 2), (y0 + y1) / 2, sz * (d / 2)));
    for (let x = -w / 2 + 4.4; x < w / 2 - 1; x += 4.4) for (const sz of [-1, 1]) stone.push(box(0.3, y1 - y0, 0.3, 0xdcd6c6, x, (y0 + y1) / 2, sz * (d / 2 + 0.1)));
  });
  stone.push(box(30, 4, 20, STONE, 0, 114, 0), box(26, 1.4, 17, 0xcfc8b6, 0, 116.7, 0), box(10, 3, 8, 0xcfc8b6, -4, 119, 0));
  g.add(mesh(merge(glass.map(clean)), glassMaterial()), mesh(merge(stone.map(clean)), std({ roughness: 0.65 })));
  g.position.set(HILTON.x, 0, HILTON.z);
  g.rotation.y = HILTON.ry;
  return g;
}

// the oval park's centre: round pool, granite base, terracotta pedestal, bronze figure facing east (the river)
function statue() {
  const g = new THREE.Group();
  const st = [], bronze = [], water = [], bushes = [];
  const GRAN = 0x5d5a57, TERRA = 0xa8613a, TERRA2 = 0xc27a4c, STONE = 0xcfc8b6;
  // the round pool and its coping, a ring of stone slabs outside it, a low hedge ring, four lamps
  water.push(cyl(12.2, 12.2, 0.06, 0x5a8f9a, 0, 0.32, 0, 40));
  st.push(cyl(13.2, 13.4, 0.5, STONE, 0, 0.25, 0, 40), cyl(11.6, 11.6, 0.2, 0xb9b2a0, 0, 0.12, 0, 40), cyl(7.6, 7.8, 0.55, STONE, 0, 0.28, 0, 32));
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; st.push(box(1.6, 0.04, 0.05, 0xa8a18f, Math.cos(a) * 14.3, 0.02, Math.sin(a) * 14.3, -a)); }
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + 0.17; bushes.push({ x: Math.cos(a) * 14.9, y: 0, z: Math.sin(a) * 14.9, s: 0.8, ry: i }); }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * 12.6, z = Math.sin(a) * 12.6; st.push(cyl(0.12, 0.16, 3.6, 0x2a2e34, x, 1.8, z, 10), ball(0.3, 0xfff3cf, x, 3.7, z, 1)); }
  // steps, granite base, the long pedestal with a raised band, a stepped cap
  for (let k = 0; k < 3; k++) st.push(box(9.6 - k * 0.9, 0.3, 9.6 - k * 0.9, GRAN, 0, 0.6 + k * 0.3, 0));
  st.push(box(6.8, 1.6, 6.8, 0x4a4845, 0, 2.3, 0));
  st.push(box(4.6, 10.5, 4.6, TERRA, 0, 8.35, 0), box(5.1, 0.5, 5.1, TERRA2, 0, 5.0, 0), box(5.1, 0.5, 5.1, TERRA2, 0, 12.2, 0), box(5.5, 0.6, 5.5, 0x8a4c2e, 0, 13.6, 0), box(4.6, 0.6, 4.6, GRAN, 0, 14.2, 0));
  for (const s of [-1, 1]) st.push(box(0.12, 6.2, 2.8, 0x9a5a38, s * 2.35, 8.3, 0), box(2.8, 6.2, 0.12, 0x9a5a38, 0, 8.3, s * 2.35));
  // the figure, 4.8 m, standing with one arm out toward the river (+x)
  const B = 0x5a4b36, B2 = 0x6f5d44, y0 = 14.5;
  bronze.push(box(0.5, 1.6, 0.6, B, 0.1, y0 + 0.8, 0.4), box(0.5, 1.6, 0.6, B, -0.15, y0 + 0.8, -0.4), cyl(0.9, 1.3, 2.1, B2, 0, y0 + 2.5, 0, 12), cyl(0.95, 0.9, 0.7, B, 0, y0 + 3.6, 0, 12), ball(0.42, B2, 0.05, y0 + 4.4, 0, 2), cyl(0.5, 0.6, 0.26, B, 0.05, y0 + 4.78, 0, 10), box(0.25, 0.3, 0.1, B, 0.1, y0 + 4.5, 0.3));
  bronze.push(rod(v3(0.3, y0 + 3.7, 0.5), v3(1.7, y0 + 4.2, 0.8), 0.17, 0.12, B2, 8), rod(v3(0.1, y0 + 3.6, -0.6), v3(0.6, y0 + 2.7, -0.7), 0.15, 0.12, B2, 8), box(0.18, 2.1, 0.5, 0x7a6a50, 0.9, y0 + 2.6, -0.8, 0, 0, -0.1));
  g.add(mesh(merge(st.map(clean)), std({ roughness: 0.8 })), mesh(merge(bronze.map(clean)), std({ roughness: 0.45, metalness: 0.45 })), new THREE.Mesh(merge(water.map(clean)), std({ roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.9 })));
  g.add(instances(shrub(77, [0x3f8a2a, 0x58a522]), leafMaterial, bushes));
  g.position.set(STATUE.x, 0, STATUE.z);
  return g;
}

export function circleTowers() {
  const g = new THREE.Group();
  g.add(vietcombank(), hilton(), statue());
  return g;
}
