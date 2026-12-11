// Công trường Mê Linh and the towers around it, from the Street View photos at "1 Công trường Mê Linh" and "2 Tôn Đức Thắng":
//   Vietcombank Tower (5 Công trường Mê Linh, about 206 m): a tapering glass shaft that steps in as it rises, a stone podium, a crown that
//   narrows to a pyramid and a long mast; OSM puts it at world (-431, 475) and its mapped footprint is the wedge x -464..-403, z 449..500.
//   Hilton Saigon (11 Công trường Mê Linh, OSM (-414, 547)): a glass slab with stepped terraces and a pale crown.
//   The Trần Hưng Đạo statue in the oval park: a tall terracotta pedestal over a granite base inside a round pool, the figure facing the river.
// None of the brand lettering is built.  Heights are judged from the photos (the tower from its published 206 m).
import * as THREE from 'three';
import { box, cyl, ball, rod, v3, merge, mesh, instances, rng, paint, canvasTexture } from './kit.js';
import { shrub, shadeTree, plant, leafMaterial } from './plants.js';
import { glassMaterial } from './marina.js';
import { glowAtNight } from './paint.js';

export const VCB = { x: -438, z: 474, ry: 0.78 };
export const HILTON = { x: -415, z: 546, ry: 0.35 };
export const STATUE = { x: -349, z: 521 };
export const BITEXCO = { x: -551, z: 900 };      // Bitexco Financial Tower, 2 Hải Triều: OSM footprint x -589..-513, z 861..939
// the other buildings round the square, from OSM names and positions (Overpass) and the mapped footprints' orientation
const OTHERS = {
  renaissance: { x: -356, z: 626, ry: 1.11 },     // Khách sạn Renaissance Riverside Sài Gòn, 21 floors
  melinh: { x: -398, z: 607, ry: -2.46 },         // Mê Linh Point
  grand: { x: -371, z: 722, ry: -0.74 },          // Grand Hotel (1930 colonial)
  majestic: { x: -386, z: 781, ry: -0.73 },       // Majestic Hotel (1925 colonial)
  times: { x: -515, z: 670, ry: -2.33 },          // Times Square, about 165 m
};
// mapped footprints those buildings replace (skip rule used by far.js)
export const inCircleTowers = (x, z) => Math.hypot(x - BITEXCO.x, z - BITEXCO.z) < 52 || Object.values(OTHERS).some((o) => Math.hypot(x - o.x, z - o.z) < 30) || Math.hypot(x - VCB.x, z - VCB.z) < 42 || Math.hypot(x - HILTON.x, z - HILTON.z) < 28 || Math.hypot(x - STATUE.x, z - STATUE.z) < 20;
export const inMeLinh = (x, z) => Math.hypot(x - STATUE.x, z - STATUE.z) < 25;

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
const clean = (p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; };
// a square frustum: side width `w0` at the bottom, `w1` at the top
const frustum = (w0, w1, h, color, y) => cyl((w1 * Math.SQRT1_2), (w0 * Math.SQRT1_2), h, color, 0, y + h / 2, 0, 4, 0, 0, Math.PI / 4);

function vietcombank() {
  const g = new THREE.Group();
  const glass = [], stone = [], steel = [], lights = [];
  const GL = 0x8da3b6, GL2 = 0x7f97ac, STONE = 0xd5c9b0, WHITE = 0xe9e6dc;
  // podium: five storeys, pale stone piers and bands with dark glass between, an entrance canopy
  const PW = 46, PH = 22;
  glass.push(box(PW - 1.2, PH, PW - 1.2, 0x4c6a84, 0, PH / 2, 0));
  for (const s of [-1, 1]) for (let k = -4; k <= 4; k++) { stone.push(box(1.2, PH, 1.0, STONE, k * (PW - 2) / 8, PH / 2, s * (PW / 2 - 0.2)), box(1.0, PH, 1.2, STONE, s * (PW / 2 - 0.2), PH / 2, k * (PW - 2) / 8)); }
  for (let y = 5; y <= PH; y += 4.4) stone.push(box(PW + 0.6, 0.5, PW + 0.6, WHITE, 0, y, 0));
  stone.push(box(PW + 1.2, 1.0, PW + 1.2, WHITE, 0, PH + 0.3, 0), box(18, 0.5, 8, WHITE, 0, 6.2, PW / 2 + 3), ...[-7, 7].map((x) => box(0.5, 6.2, 0.5, WHITE, x, 3.1, PW / 2 + 6.5)));
  // shaft: one long taper (as the street photo shows, a pale ribbed prism narrowing evenly), cut into short tiers with hairline ledges,
  // every face covered in fine vertical fins
  const TIERS = 8, Y0 = PH + 1, Y1 = 150, W0 = 36, W1 = 25.5;
  for (let t = 0; t < TIERS; t++) {
    const y0 = Y0 + (Y1 - Y0) * t / TIERS, y1 = Y0 + (Y1 - Y0) * (t + 1) / TIERS;
    const w0 = W0 + (W1 - W0) * t / TIERS, w1 = W0 + (W1 - W0) * (t + 1) / TIERS;
    glass.push(frustum(w0, w1, y1 - y0, t % 2 ? GL2 : GL, y0));
    stone.push(box(w0 + 0.5, 0.35, w0 + 0.5, WHITE, 0, y0 + 0.17, 0));
    const wm = (w0 + w1) / 2, n = Math.round(wm / 2.3);
    for (let a = 0; a < 4; a++) {
      const ang = a * Math.PI / 2, ca = Math.cos(ang), sa = Math.sin(ang);
      for (let k = 0; k <= n; k++) {
        const f = -wm / 2 + k * wm / n, edge = k === 0 || k === n;
        const px = f, pz = wm / 2 + 0.12;
        steel.push(box(edge ? 0.7 : 0.22, y1 - y0, edge ? 0.7 : 0.3, edge ? STONE : 0xe6e2d6, px * ca + pz * sa, (y0 + y1) / 2, -px * sa + pz * ca, ang));
      }
    }
  }
  // crown: stepped narrowing in pale stone, then a tall blade fin with a sloped top and the mast
  [[150, 155.5, 25.5, 22], [155.5, 161, 22, 18.5], [161, 166.5, 18.5, 15], [166.5, 172, 15, 11.5]].forEach(([y0, y1, w0, w1]) => {
    glass.push(frustum(w0, w1, y1 - y0, GL, y0));
    stone.push(box(w0 + 0.5, 0.5, w0 + 0.5, WHITE, 0, y0 + 0.25, 0));
  });
  stone.push(box(11.8, 0.5, 11.8, WHITE, 0, 172.2, 0));
  const blade = box(2.6, 19, 10, WHITE, 0, 182, 0); blade.translate(0, 0, 0);
  stone.push(blade, box(2.8, 1.2, 10.4, 0xcfd3d6, 0, 191.6, 0), box(1.6, 0.8, 6, 0xcfd3d6, 0, 192.4, -1.5), box(0.5, 1.2, 4.2, 0xdad8d0, 0, 192.9, -2.4, 0, 0, 0), cyl(0.12, 0.5, 14, 0xcfd3d6, 0, 199.2, 0, 8));
  for (let y = 173; y < 190; y += 2.4) lights.push(box(0.1, 0.12, 9.4, 0xfff0d0, 1.34, y, 0), box(0.1, 0.12, 9.4, 0xfff0d0, -1.34, y, 0));
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xff3b30 }), 0xff2a20, 2.6));
  beacon.position.set(0, 206, 0);
  g.add(mesh(merge(glass.map(clean)), glassMaterial()), mesh(merge(stone.map(clean)), std({ roughness: 0.65 })), mesh(merge(steel.map(clean)), std({ roughness: 0.5 })), new THREE.Mesh(merge(lights.map(clean)), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xffe2a8, 1.4)), beacon);
  g.position.set(VCB.x, 0, VCB.z);
  g.rotation.y = VCB.ry;
  return g;
}

function hilton() {
  const g = new THREE.Group();
  const glass = [], stone = [];
  const GL = 0x1f3448, GL2 = 0x28405a, SLAB = 0xaab5bf;
  // Hilton Saigon, as the street photo shows it: a dark blue-grey glass slab whose every floor edge carries a pale projecting slab,
  // the floors stepping sideways in staggered groups so the long faces read as a stack of shifted terraces, and at the top a deep crown
  // of horizontal louvres wider than the shaft.
  const W = 40, D = 21, P = 20, FL = 3.6, TOP = 140;
  glass.push(box(W + 1.5, P - 3, D + 1.5, 0x2c3d4a, 0, P / 2 + 1, 0));
  for (let y = 4; y < P; y += 4) stone.push(box(W + 2.4, 0.4, D + 2.4, 0xe6dfcf, 0, y, 0));
  stone.push(box(W + 3, 1.2, D + 3, 0xe6dfcf, 0, P + 0.2, 0));
  let group = 0;
  for (let y = P + 1; y < TOP - 0.1; y += FL * 4, group++) {
    const h = Math.min(FL * 4, TOP - y), off = (group % 3 - 1) * 1.1, wd = W - (group > 4 ? 2 : 0) - (group > 6 ? 2 : 0);
    glass.push(box(wd, h, D, group % 2 ? GL2 : GL, off, y + h / 2, 0));
    for (let f = 0; f < 4; f++) { const yy = y + (f + 1) * FL - 0.1; if (yy < TOP) stone.push(box(wd + 1.2, 0.16, D + 1.2, SLAB, off, yy, 0)); }
    for (const sx of [-1, 1]) stone.push(box(0.4, h, D + 0.6, 0x5d6b78, off + sx * wd / 2, y + h / 2, 0));
  }
  // the crown: eight deep louvre fins, wider than the shaft, and a lit pale cap
  for (let k = 0; k < 8; k++) stone.push(box(W + 4.2, 0.45, D + 4.2, 0xe3e6e8, 0, TOP + 0.5 + k * 1.5, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) stone.push(box(0.5, 12, 0.5, 0xe3e6e8, sx * (W / 2 + 1.9), TOP + 6, sz * (D / 2 + 1.9)));
  stone.push(box(W + 4.6, 0.9, D + 4.6, 0xf0f2f2, 0, TOP + 12.5, 0), box(W - 12, 2.4, D - 6, 0xcfd3d6, 0, TOP + 14, 0));
  g.add(mesh(merge(glass.map(clean)), glassMaterial()), mesh(merge(stone.map(clean)), std({ roughness: 0.6 })));
  g.position.set(HILTON.x, 0, HILTON.z);
  g.rotation.y = HILTON.ry;
  return g;
}

// the oval park's centre: round pool, granite base, terracotta pedestal, bronze figure facing east (the river)
function statue() {
  const g = new THREE.Group();
  const st = [], dark = [], bronze = [], hedge = [], urns = [], bushes = [];
  const GRAN = 0x4b4a47, TAN = 0xc9a876, TAN2 = 0xd9c39a, CAP = 0xcdbf9f, RED = 0x7a3b2e;
  // the square: pale brick paving, then two stepped stone-clad terraces with clipped hedge boxes, gaps on the four axes for paths
  const pav = new THREE.Mesh(new THREE.PlaneGeometry(44, 44).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.9, map: canvasTexture(64, 64, (c, w, h) => { c.fillStyle = '#c8b698'; c.fillRect(0, 0, w, h); c.fillStyle = '#b8a584'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) c.fillRect(x * 16, y * 16, 16, 16); c.strokeStyle = 'rgba(90,76,56,0.45)'; c.lineWidth = 1; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 16, 0); c.lineTo(i * 16, h); c.moveTo(0, i * 16); c.lineTo(w, i * 16); c.stroke(); } }) }));
  pav.material.map.repeat.set(22, 22); pav.position.y = 0.04;
  const ring = (half, h, hedgeH, hedgeW) => {          // a square wall ring with four 4.4 m gaps and a hedge box behind it
    for (const s of [-1, 1]) for (const side of [0, 1]) for (const k of [-1, 1]) {
      const len = half - 2.2, mid = 2.2 + len / 2;
      const [w, d, x, z] = side ? [len, 0.7, k * mid, s * half] : [0.7, len, s * half, k * mid];
      dark.push(box(w, h, d, GRAN, x, h / 2, z)); st.push(box(side ? w : w + 0.2, 0.14, side ? d + 0.2 : d, CAP, x, h + 0.07, z));
      const hw = side ? w : hedgeW, hd = side ? hedgeW : d, off = (0.35 + hedgeW / 2) * -s;
      hedge.push(box(side ? w : hedgeW, hedgeH, side ? hedgeW : d, 0x2f7a2a, x + (side ? 0 : off), h + hedgeH / 2, z + (side ? off : 0)));
    }
  };
  // aerial photos: the whole square is round, a green ring round a paved ring round a big terracotta disc under the statue
  hedge.push(cyl(21.6, 21.6, 0.1, 0x4f8f3a, 0, 0.05, 0, 56));
  st.push(cyl(20.2, 20.2, 0.12, 0xdcd2bd, 0, 0.07, 0, 56), cyl(13.4, 13.4, 0.14, 0xd9805a, 0, 0.1, 0, 48), cyl(13.7, 13.7, 0.12, 0xb9a98a, 0, 0.09, 0, 48));
  ring(11.5, 0.7, 0.9, 1.3); ring(7.2, 1.2, 0.9, 1.2);
  // stone urns with clipped shrubs on the outer wall and corner pillars
  for (let t = -10.5; t <= 10.5; t += 3.5) for (const [x, z] of [[t, 11.5], [t, -11.5], [11.5, t], [-11.5, t]]) { if (Math.abs(t) < 2.4) continue; urns.push(cyl(0.38, 0.28, 0.5, 0xb9a98a, x, 0.95, z, 10), cyl(0.45, 0.38, 0.14, 0xcdbf9f, x, 1.27, z, 10)); bushes.push({ x, y: 1.3, z, s: 0.33, ry: x + z }); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) st.push(box(1.0, 3.0, 1.0, TAN2, sx * 11.9, 1.5, sz * 11.9), box(1.3, 0.25, 1.3, CAP, sx * 11.9, 3.1, sz * 11.9), box(0.6, 0.4, 0.6, 0xb9a98a, sx * 11.9, 3.4, sz * 11.9));
  // four dark lamp poles at the diagonals
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * 17, z = Math.sin(a) * 17; dark.push(cyl(0.1, 0.16, 5.2, 0x2a2e34, x, 2.6, z, 10)); st.push(ball(0.34, 0xfff3cf, x, 5.3, z, 1)); }
  // steps, granite plinth, the tall sandstone shaft with two recessed red panels a face, a banded cap
  for (let k = 0; k < 3; k++) dark.push(box(8.8 - k * 0.9, 0.3, 8.8 - k * 0.9, GRAN, 0, 1.35 + k * 0.3, 0));
  dark.push(box(6.2, 1.8, 6.2, GRAN, 0, 2.7, 0));
  st.push(box(5.4, 0.4, 5.4, TAN2, 0, 3.8, 0), box(4.4, 7.6, 4.4, TAN, 0, 7.7, 0), box(4.9, 2.8, 4.9, 0xc99a45, 0, 12.9, 0), box(5.1, 0.25, 5.1, 0xb08a5a, 0, 11.45, 0), box(5.0, 0.5, 5.0, TAN2, 0, 14.3, 0), box(5.4, 0.35, 5.4, 0xb08a5a, 0, 14.75, 0));
  for (let f = 0; f < 4; f++) {
    const a = f * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    for (const o of [-1.0, 1.0]) { const px = c * 2.23 - s * o, pz = s * 2.23 + c * o; dark.push(box(c ? 0.1 : 1.5, 4.2, c ? 1.5 : 0.1, RED, px, 6.0, pz)); st.push(box(c ? 0.06 : 1.75, 4.5, c ? 1.75 : 0.06, TAN2, c * 2.21 - s * o, 6.0, s * 2.21 + c * o)); }
  }
  const lettering = new THREE.MeshStandardMaterial({ roughness: 0.6, transparent: true, map: canvasTexture(512, 256, (c, w, h) => { c.fillStyle = '#f4f1e8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 44px Arial, sans-serif'; c.fillText('ĐỨC THÁNH', w / 2, h * 0.28); c.font = '700 58px Arial, sans-serif'; c.fillText('TRẦN HƯNG ĐẠO', w / 2, h * 0.64); }, { repeat: false }) });
  for (let f = 0; f < 4; f++) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 2.25), lettering); pl.rotation.y = -f * Math.PI / 2 + Math.PI / 2; pl.position.set(Math.cos(f * Math.PI / 2) * 2.47, 12.9, Math.sin(f * Math.PI / 2) * 2.47); g.add(pl); }
  // the figure (about 5.4 m) after the photo: wide stance, right arm thrust out over the river (+x) with a pointing finger, left hand gripping a sword at the belt,
  // layered armour with pauldrons, scaled chest plate and hip plates, a flaring coat, a pointed helmet with ear flaps, a beard, and tall boots
  const B = 0x5a4b36, B2 = 0x6f5d44, B3 = 0x4a3d2b, HI = 0x8a7650, y0 = 15.1;
  bronze.push(box(1.1, 0.5, 0.5, B3, 1.0, y0 + 0.25, -0.45), box(0.7, 0.3, 0.45, B3, 1.5, y0 + 0.15, -0.45), box(1.0, 0.46, 0.5, B3, -1.0, y0 + 0.23, 0.5));            // boots
  bronze.push(rod(v3(1.0, y0 + 0.4, -0.45), v3(0.9, y0 + 1.5, -0.4), 0.3, 0.27, B, 8), rod(v3(0.9, y0 + 1.5, -0.4), v3(0.4, y0 + 2.2, -0.3), 0.27, 0.3, B, 8));            // front leg, straight
  bronze.push(rod(v3(-1.0, y0 + 0.4, 0.5), v3(-0.6, y0 + 1.3, 0.45), 0.28, 0.26, B, 8), rod(v3(-0.6, y0 + 1.3, 0.45), v3(-0.1, y0 + 2.2, 0.3), 0.26, 0.3, B, 8));         // rear leg, bent
  bronze.push(cyl(0.8, 1.45, 1.5, B2, 0, y0 + 2.5, 0, 14), box(0.95, 0.12, 0.2, B3, 0.2, y0 + 1.7, 0), box(0.55, 1.0, 0.1, HI, 0.3, y0 + 2.0, -1.2, 0, 0, -0.2), box(0.55, 1.0, 0.1, HI, 0.3, y0 + 2.0, 1.2, 0, 0, 0.2), box(0.1, 1.0, 0.55, HI, 1.25, y0 + 2.0, 0.1, 0, 0, -0.1), box(0.1, 1.0, 0.55, B3, -1.25, y0 + 2.0, 0.1));   // flaring coat and hip plates
  bronze.push(box(0.2, 2.6, 1.7, B3, -1.0, y0 + 2.5, 0, 0, 0, 0.22));                                                                                                   // cape / coat tail behind
  bronze.push(cyl(0.88, 0.95, 1.5, B, 0, y0 + 3.7, 0, 14), box(0.2, 1.2, 1.2, HI, 0.8, y0 + 3.7, 0), cyl(0.94, 0.94, 0.16, B3, 0, y0 + 2.95, 0, 14), cyl(0.7, 0.85, 0.35, HI, 0, y0 + 4.38, 0, 14));  // torso, chest plate, belt, collar
  for (const sz of [-1, 1]) bronze.push(ball(0.5, HI, 0, y0 + 4.2, sz * 1.0, 1, 1, 0.7, 1.1), ball(0.42, B3, 0, y0 + 4.0, sz * 1.08, 1, 1, 0.6, 1));                     // pauldrons
  bronze.push(ball(0.4, B2, 0.08, y0 + 4.95, 0, 2), ball(0.28, B, 0.28, y0 + 4.7, 0, 1, 0.9, 1.1, 0.9), cyl(0.06, 0.48, 0.75, B3, 0.08, y0 + 5.55, 0, 12), cyl(0.52, 0.52, 0.16, B3, 0.08, y0 + 5.15, 0, 12), ball(0.1, HI, 0.08, y0 + 5.98, 0, 1), box(0.08, 0.5, 0.4, B3, -0.28, y0 + 4.9, 0), box(0.08, 0.5, 0.4, B3, 0.44, y0 + 4.9, 0));  // head, beard, helmet, flaps
  bronze.push(rod(v3(0.1, y0 + 4.2, -1.0), v3(1.0, y0 + 4.3, -1.5), 0.26, 0.22, B2, 8), rod(v3(1.0, y0 + 4.3, -1.5), v3(2.3, y0 + 4.5, -1.7), 0.21, 0.17, B, 8), ball(0.2, B2, 2.4, y0 + 4.55, -1.72, 1), rod(v3(2.45, y0 + 4.58, -1.73), v3(3.05, y0 + 4.65, -1.75), 0.06, 0.04, B2, 6), box(0.4, 0.14, 0.3, HI, 1.0, y0 + 4.4, -1.5));   // pointing arm
  bronze.push(rod(v3(0.1, y0 + 4.2, 1.0), v3(0.15, y0 + 3.2, 1.45), 0.25, 0.21, B2, 8), rod(v3(0.15, y0 + 3.2, 1.45), v3(0.6, y0 + 2.95, 0.75), 0.2, 0.16, B, 8), ball(0.2, B2, 0.65, y0 + 2.95, 0.7, 1));   // sword arm
  bronze.push(rod(v3(0.6, y0 + 3.15, 0.65), v3(0.4, y0 + 3.35, 0.7), 0.06, 0.06, B3, 6), rod(v3(0.6, y0 + 2.9, 0.75), v3(-1.6, y0 + 0.9, 1.3), 0.075, 0.07, 0x8a8a7a, 6), box(0.1, 0.1, 0.55, B3, 0.7, y0 + 2.85, 0.7));  // sword
  g.add(pav, mesh(merge(st.map(clean)), std({ roughness: 0.75 })), mesh(merge(dark.map(clean)), std({ roughness: 0.9 })), mesh(merge(urns.map(clean)), std({ roughness: 0.8 })), mesh(merge(hedge.map(clean)), std({ roughness: 1 })), mesh(merge(bronze.map(clean)), std({ roughness: 0.45, metalness: 0.45 })));
  g.add(instances(shrub(77, [0x3f8a2a, 0x58a522]), leafMaterial, bushes));
  g.position.set(STATUE.x, 0, STATUE.z);
  return g;
}

// a modern hotel or office tower: stone podium, glass shaft in a wall colour, bands, corner posts, a stepped crown
function tower({ x, z, ry }, { w, d, h, wall, glass: gc, band, podium = 12, crown = 6, post }) {
  const g = new THREE.Group();
  const gl = [], st = [];
  st.push(box(w + 3, podium, d + 3, band, 0, podium / 2, 0), box(w + 3.6, 0.8, d + 3.6, 0xf1ece0, 0, podium + 0.2, 0));
  for (let a = -w / 2 - 1; a <= w / 2 + 1; a += 4.2) for (const sz of [-1, 1]) st.push(box(1.0, podium, 1.0, 0xe9e1d0, a, podium / 2, sz * (d / 2 + 1.5)));
  gl.push(box(w + 1.6, podium - 3, d + 1.6, 0x3a4a52, 0, podium / 2 + 1, 0));
  gl.push(box(w, h - podium, d, wall, 0, podium + (h - podium) / 2, 0));
  for (let y = podium + 9; y < h - 4; y += 9) st.push(box(w + 0.5, 0.5, d + 0.5, band, 0, y, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) st.push(box(1.1, h - podium, 1.1, post ?? band, sx * (w / 2), podium + (h - podium) / 2, sz * (d / 2)));
  // dark glass strips up the middle of each long face, like the photo's glazed bands
  for (const sz of [-1, 1]) gl.push(box(w * 0.26, h - podium - 6, 0.25, gc, 0, podium + (h - podium) / 2, sz * (d / 2 + 0.1)));
  for (const sx of [-1, 1]) gl.push(box(0.25, h - podium - 6, d * 0.26, gc, sx * (w / 2 + 0.1), podium + (h - podium) / 2, 0));
  st.push(box(w + 1.2, 1.2, d + 1.2, band, 0, h + 0.1, 0), box(w - 4, crown * 0.6, d - 4, wall, 0, h + 0.7 + crown * 0.3, 0), box(w - 7, crown * 0.4, d - 7, band, 0, h + 0.7 + crown * 0.8, 0), cyl(0.15, 0.3, 12, 0xcfd3d6, 0, h + crown + 6.5, 0, 6));
  g.add(mesh(merge(gl.map(clean)), glassMaterial()), mesh(merge(st.map(clean)), std({ roughness: 0.7 })));
  g.position.set(x, 0, z); g.rotation.y = ry;
  return g;
}

// a colonial hotel: a long cream block of five-to-seven floors with arched window rows, balcony bands, a cornice, a red-tile hip roof and a central tower
function colonial({ x, z, ry }, { w, d, floors, wall = 0xe9d8a8, roof = 0xb5522e }) {
  const g = new THREE.Group();
  const gl = [], st = [], F = 4.4, h = floors * F;
  st.push(box(w, h, d, wall, 0, h / 2, 0));
  for (let y = F; y < h; y += F) st.push(box(w + 0.6, 0.3, d + 0.6, 0xf3ead2, 0, y, 0));
  // tall windows with white frames and arched heads, one per bay per floor on both long faces, shuttered on the end faces
  const bays = Math.round(w / 4.4), pitch = w / bays;
  for (let f = 0; f < floors; f++) {
    const y = f * F + (f === 0 ? 2.5 : 2.3), wh = f === 0 ? 3.4 : 2.7;
    for (let i = 0; i < bays; i++) for (const sz of [-1, 1]) {
      const wx = -w / 2 + (i + 0.5) * pitch, wz = sz * (d / 2 + 0.06);
      st.push(box(1.9, wh + 0.5, 0.08, 0xf6eed8, wx, y, wz), box(1.5, wh, 0.1, 0x2b3a44, wx, y, wz + sz * 0.03), cyl(0.95, 0.95, 0.1, 0x2b3a44, wx, y + wh / 2, wz + sz * 0.03, 14, Math.PI / 2, 0, 0), box(0.06, wh, 0.12, 0xf6eed8, wx, y, wz + sz * 0.05));
      if (f > 0) st.push(box(2.1, 0.12, 0.5, 0xf6eed8, wx, y - wh / 2 - 0.2, wz + sz * 0.2));
    }
  }
  for (let i = 0; i <= Math.round(w / 4.4); i++) for (const sz of [-1, 1]) st.push(box(0.8, h, 0.7, 0xf3ead2, -w / 2 + i * (w / Math.round(w / 4.4)), h / 2, sz * (d / 2 + 0.1)));
  for (let y = 2 * F; y < h; y += 2 * F) for (const sz of [-1, 1]) st.push(box(w + 1.2, 0.2, 1.4, 0xf3ead2, 0, y - 1.4, sz * (d / 2 + 0.6)), box(w + 1.2, 0.9, 0.12, 0xf3ead2, 0, y - 0.8, sz * (d / 2 + 1.2)));
  st.push(box(w + 1.6, 1.0, d + 1.6, 0xf6eed8, 0, h + 0.1, 0), box(w + 2.4, 0.5, d + 2.4, 0xd8c48a, 0, h - 0.3, 0));
  // hip roof, a gabled central tower with a small dome
  st.push(cyl(0.01, 1, 1, roof, 0, 0, 0, 4));   // placeholder keeps merge happy if the roof is skipped
  const RH = 4.5, rf = cyl(Math.max(0.1, d * 0.12), (d + 1.2) * 0.72, RH, roof, 0, h + 1 + RH / 2, 0, 4, 0, 0, Math.PI / 4);
  rf.scale(w / d * 0.75 + 0.55, 1, 1);
  st.push(rf, box(11, 6, d + 3, wall, 0, h + 3, 0), box(12, 0.8, d + 3.8, 0xf6eed8, 0, h + 6.2, 0), cyl(0.2, 3.4, 4, roof, 0, h + 8.4, 0, 8), ball(0.8, 0xd8c48a, 0, h + 10.8, 0, 2));
  g.add(mesh(merge(st.map(clean)), std({ roughness: 0.75 })));
  void gl;
  g.position.set(x, 0, z); g.rotation.y = ry;
  return g;
}

// Bitexco Financial Tower: 262 m, 68 floors, a glass lotus bud that swells then narrows to a slim lantern, with the helipad disc cantilevered
// from the 50th floor on three braces, a stone-and-glass podium with a sloped glass entrance, and pale ribs curving up the glass
function bitexco() {
  const g = new THREE.Group();
  const glass = [], stone = [], steel = [], lights = [];
  const GL = 0x2f5072, PALE = 0xdfe6ea, DARK = 0x16222f;
  // body: a round dark-glass bud that swells then tapers to the stem under the helipad (about y 188)
  const prof = [[20, 9], [22, 30], [22.6, 64], [21.4, 104], [18.8, 144], [15.6, 170], [12.6, 188]];
  const R = (y) => { for (let i = 0; i < prof.length - 1; i++) if (y <= prof[i + 1][1]) return prof[i][0] + (prof[i + 1][0] - prof[i][0]) * Math.max(0, y - prof[i][1]) / (prof[i + 1][1] - prof[i][1]); return 12.6; };
  glass.push(paint(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 56), GL));
  // the petal: above the stem only the back half continues, a leaning blade that narrows to a sharp tip, closed by a flat slanted front face
  const NY = 22, NA = 14, A0 = Math.PI * 0.56, A1 = Math.PI * 1.44, YB = 150, YT = 262, pos = [];
  const bp = (i, j) => { const t = j / NY, y = YB + (YT - YB) * t, r = (R(y) + 0.5) * (1 - 0.9 * Math.pow(t, 1.8)) + 0.2, a = A0 + (A1 - A0) * i / NA, cx = -4.5 * t * t; return [cx + Math.cos(a) * r, y, Math.sin(a) * r]; };
  const bl = [];
  const quad = (p, q, r2, s) => bl.push(...p, ...q, ...r2, ...q, ...s, ...r2);
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NA; i++) quad(bp(i, j), bp(i + 1, j), bp(i, j + 1), bp(i + 1, j + 1));
    quad(bp(0, j), bp(NA, j), bp(0, j + 1), bp(NA, j + 1));
  }
  const bladeG = new THREE.BufferGeometry(); bladeG.setAttribute('position', new THREE.Float32BufferAttribute(bl, 3)); bladeG.computeVertexNormals();
  glass.push(paint(bladeG, 0x5d8fbd));
  // the spiral seam: a dark groove winding up from low on the left to the stem, with a pale lip beside it
  let prev = null;
  for (let k = 0; k <= 40; k++) {
    const t = k / 40, y = 40 + 140 * t, a = Math.PI * (1.15 - 1.5 * Math.pow(t, 0.8)), r = R(y) + 0.35, p = v3(Math.cos(a) * r, y, Math.sin(a) * r);
    if (prev) { steel.push(rod(prev, p, 0.34, 0.34, DARK, 5)); } prev = p;
  }
  // fine horizontal fins every few metres, like the real ribbed curtain wall
  for (let y = 14; y < 188; y += 3.6) stone.push(cyl(R(y) + 0.18, R(y) + 0.18, 0.14, 0x8fb0c8, 0, y, 0, 48));
  // (the blade is a smooth half-shell; no round fins above the stem)
  // podium: grey metal-panel mall with a dark glass band and a sloped glass entrance on the river side
  stone.push(box(52, 9, 40, 0xb9bfc4, 0, 4.5, 0), box(53, 0.8, 41, 0xdde1e4, 0, 9.2, 0), box(14, 6, 0.3, 0x3a4652, 24, 12, 0));
  glass.push(box(52.4, 4.6, 40.4, 0x2c3b48, 0, 3.4, 0));
  const wedge = box(14, 0.5, 18, 0x9fc4d4, 0, 0, 0); wedge.rotateZ(0.5).translate(30, 5.4, 0);
  glass.push(wedge);
  for (const z of [-8, 0, 8]) steel.push(rod(v3(24, 0, z), v3(35, 8, z), 0.3, 0.25, PALE, 6));
  // the mall's angular upper roof: a dark glass prism with a tilted louvred metal canopy leaning over it, as in the street photo
  glass.push(box(11, 7, 12, 0x2c3b48, 21, 13.2, -12));
  const canopy = box(15, 0.5, 15, 0x59646e, 0, 0, 0); canopy.rotateZ(-0.26).translate(22, 17.8, -12); stone.push(canopy);
  for (let k = -6; k <= 6; k++) { const f = box(0.14, 0.14, 14.6, 0x8d98a2, 0, 0, 0); f.rotateZ(-0.26).translate(22 + k * 1.15, 18.15 - k * 0.3, -12); steel.push(f); }
  glass.push(box(11, 6, 12, 0x2c3b48, 21, 12.2, 12)); const c2 = box(15, 0.5, 15, 0x59646e, 0, 0, 0); c2.rotateZ(0.2).translate(21, 16.4, 12); stone.push(c2);
  // the helipad: a wide round disc cantilevered from the stem at about 190 m, with a flared underside, a yellow ring and an H
  const HY = 190, HX = 17;
  stone.push(cyl(11.6, 11.6, 0.55, 0xdfe3e5, HX, HY, 0, 40), cyl(11.9, 11.9, 0.3, 0x8d959c, HX, HY - 0.35, 0, 40), cyl(9.2, 9.2, 0.06, 0xf2c230, HX, HY + 0.31, 0, 40), cyl(8.7, 8.7, 0.08, 0xdfe3e5, HX, HY + 0.33, 0, 40), cyl(12.2, 4.0, 5.2, 0xc9d0d5, HX - 1.5, HY - 3.0, 0, 28));
  stone.push(box(0.8, 0.05, 5.6, 0xf2f2ee, HX - 1.4, HY + 0.4, 0), box(0.8, 0.05, 5.6, 0xf2f2ee, HX + 1.4, HY + 0.4, 0), box(0.6, 0.05, 2.8, 0xf2f2ee, HX, HY + 0.41, 0, Math.PI / 2));
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; lights.push(box(0.4, 0.2, 0.4, 0xfff0d0, HX + Math.cos(a) * 11.2, HY + 0.4, Math.sin(a) * 11.2)); }
  steel.push(cyl(0.1, 0.1, 5, 0xcfd3d6, HX + 10, HY + 2.5, 3, 6), box(0.05, 0.9, 1.4, 0xd8352b, HX + 10, HY + 4.6, 3.8));
  steel.push(cyl(0.12, 0.45, 12, 0xcfd3d6, -4.5, 268, 0, 8));
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xff3b30 }), 0xff2a20, 2.6));
  beacon.position.set(-4.5, 274.6, 0);
  g.add(mesh(merge(glass.map(clean)), glassMaterial()), mesh(merge(stone.map(clean)), std({ roughness: 0.55, metalness: 0.2 })), mesh(merge(steel.map(clean)), std({ roughness: 0.4, metalness: 0.2 })), new THREE.Mesh(merge(lights.map(clean)), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xffe2a8, 1.6)), beacon);
  g.position.set(BITEXCO.x, 0, BITEXCO.z);
  g.rotation.y = 0.2;
  return g;
}

export function circleTowers() {
  const g = new THREE.Group();
  g.add(vietcombank(), hilton(), statue(), bitexco());
  g.add(tower(OTHERS.renaissance, { w: 33, d: 26, h: 80, wall: 0xd9b9a0, glass: 0x4a6676, band: 0xe8d8c4, podium: 12 }));
  g.add(tower(OTHERS.melinh, { w: 34, d: 34, h: 104, wall: 0x8a3b2f, glass: 0x4f8a8c, band: 0xc9b9a4, podium: 14, crown: 10, post: 0x6e2c22 }));
  g.add(tower(OTHERS.times, { w: 38, d: 30, h: 165, wall: 0x6a7f92, glass: 0x34526a, band: 0xd8dde0, podium: 16, crown: 12 }));
  g.add(colonial(OTHERS.grand, { w: 56, d: 15, floors: 7, wall: 0xe6d6ac }));
  g.add(colonial(OTHERS.majestic, { w: 52, d: 15, floors: 7, wall: 0xf0e2b8, roof: 0xa84a2a }));
  return g;
}
