// The foot of Nguyễn Huệ walking street and the park behind Hotel Majestic. Both were bare paving.
// Photos seen on toptphochiminhaz.com, vienmaytinh.com, vietnamevisa.com and nomadotravel.app: a wide pale stone promenade between two one-way
// streets, a tree row along each kerb, long flower beds, a rounded flower island at the river end; the lotus fountain stands further up in reality.
// The bed layout, the stone pattern and the lotus bowls here are my own design. The park's outline follows the 2026 satellite view.
import * as THREE from 'three';
import { box, cyl, merge, mesh, rng, inside, instances, farCopy } from './kit.js';
import { surfaced } from './textures.js';
import { MAT } from './materials.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { front, clean } from './cornerHotels.js';
import { fairyLights, treeSpots, dryFountain } from './walkLights.js';
import { upperFronts } from './upperFronts.js';
import { shopPane, shopMaterial } from './melinhsquare.js';
import { turf, coping, beds, bench, slabPath, lotusBowl, CORAL, WHITE, GOLD, MAGENTA } from './underBridge.js';
import { shadeTree, plant, shrub, flowerClump, leafMaterial } from './plants.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o });

const lawn = (ring, y) => { const m = turf(ring, y); Object.assign(m.material, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); return m; };   // wins over the paving under it from far away too
// ---- the park behind the Majestic
export const MAJ_PARK = [[-360, 841], [-362.5, 867.5], [-376, 855.5], [-397, 836.5], [-408.5, 825.5], [-400, 804], [-387, 801], [-385, 838]];
const O = [-393.5, 820.5], Y = 0.13, PATHS = [[[-388.5, 826], [-380, 844], [-368, 847.5], [-357, 846]], [[-392.6, 814], [-392, 806], [-393.5, 797]], [[-398.5, 826.5], [-402, 832], [-406, 837]]];
const near = (x, z) => Math.min(Math.hypot(x - O[0], z - O[1]) - 6.4, ...PATHS.map((p) => { let d = 99; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, e] = p[i], t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2))); d = Math.min(d, Math.hypot(x - a - (c - a) * t, z - b - (e - b) * t)); } return d - 1.0; }));
export const inMajPark = (x, z) => x < -355 && x > -410 && z > 799 && z < 870 && inside(MAJ_PARK, x, z);
export const majLawn = (x, z) => (inMajPark(x, z) ? (near(x, z) < 0.4 ? false : Y + 0.01) : null);   // for carpet.js: where blades may stand

export function majesticPark() {
  const g = new THREE.Group(), stone = [], wood = [], metal = [], r = rng(611); g.name = 'majesticPark';
  g.add(lawn(MAJ_PARK, Y), beds(MAJ_PARK, Y + 0.02, { seed: 612, free: (x, z) => near(x, z) > 0.7, colours: [MAGENTA, WHITE, CORAL], belt: 1.6, drift: 0.14 }));
  coping(MAJ_PARK, 0.03, stone, { w: 0.24 });
  for (const [r0, r1, k, tones] of [[2.4, 3.9, 36, [0xe2d9c8, 0xd2c7b3]], [3.93, 4.4, 44, [0x8f5a48, 0x9b6450]], [4.43, 6.2, 56, [0xd8cdb9, 0xc6baa5]]]) for (let i = 0; i < k; i++) {
    const a = (i + 0.5) / k * Math.PI * 2, m = (r0 + r1) / 2; stone.push(box(r1 - r0, 0.08, m * Math.PI * 2 / k - 0.03, tones[i % 2], O[0] + Math.cos(a) * m, Y + 0.08, O[1] + Math.sin(a) * m, -a));
  }
  g.add(lotusBowl(O[0], Y + 0.06, O[1], 1.9));
  for (const a of [-0.3, 2.9, 3.9]) bench(O[0] + Math.cos(a) * 5.3, Y + 0.09, O[1] + Math.sin(a) * 5.3, Math.PI - a, wood, metal);
  PATHS.forEach((p, i) => slabPath(p, Y + 0.08, stone, { w: 2, seed: 613 + i }));
  g.add(plant(shadeTree(99, [0x4a9a22, 0x6aa828]), [[-366.5, 860.5], [-375.5, 852], [-388.5, 839.5], [-404, 822], [-399.5, 809.5], [-386.5, 812], [-365.5, 842.6]].map(([x, z]) => ({ x, z, ry: r() * 6, s: r.range(0.85, 1.0) })), false));
  g.add(mesh(merge(stone), surfaced(std())), mesh(merge(wood), std({ roughness: 0.65 })), mesh(merge(metal), std({ roughness: 0.45, metalness: 0.4 })), lightPools([{ x: O[0], y: Y + 0.12, z: O[1], r: 8, halo: 0 }, { x: -372, y: Y + 0.12, z: 847, r: 6, halo: 0 }]));
  return g;
}

// ---- the walking street: a runs from the river inland, b across it (0 is the middle; the kerbs are at about 13 m)
const T = [-0.7297, -0.6838], N = [0.6838, -0.7297], MID = -914.6, L = (a, b) => [a * T[0] + (MID + b) * N[0], a * T[1] + (MID + b) * N[1]], RY = Math.atan2(T[0], T[1]);
const A0 = -318, A1 = -184, A2 = 52;   // the round island by the river, and the last stones before Ngô Đức Kế
export const walkSpot = L;   // for the people in forecourtLife.js
export const inWalkStreet = (x, z) => { const a = x * T[0] + z * T[1], b = x * N[0] + z * N[1] - MID; return a > A0 - 9 && a < A2 && Math.abs(b) < 13.3; };
// the promenade in stretches between the crossings (a from, a to), and the middles of its flower beds
const STRETCHES = [[A0 + 10, A1], [-162, -90], [-66, -14], [-2, 50]], BEDS = [...Array.from({ length: 6 }, (_, i) => A0 + 20 + i * 20.5), -150, -129.5, -109, -53, -32.5, 10, 30.5];
// the two metro entrances: mapped outlines (OSM rings 228 and 229), low glass boxes in reality, not buildings
const STATIONS = [-9.4, 9.4], SA = -78;
export const stationWalls = () => STATIONS.map((b) => [[-9, -2.3], [9, -2.3], [9, 2.3], [-9, 2.3]].map(([p, q]) => L(SA + p, b + q)));
export function metroEntrances() {   // photos on giaoducthudo and jamlos: glass sides in a slim steel frame, a grey roof that curves up over the mouth, a dark blue name board
  const g = new THREE.Group(), steel = [], pane = [], dark = [], glow = [];
  for (const b0 of STATIONS) {
    const put = (list, w, h, d, c, a, y, b, tilt = 0) => { const [x, z] = L(SA + a, b0 + b), m = box(w, h, d, c, 0, 0, 0); m.rotateX(tilt).rotateY(RY).translate(x, y, z); list.push(m); };
    put(steel, 4.6, 0.5, 18, 0xb9b4aa, 0, 0.27, 0); put(dark, 3.7, 0.06, 16.6, 0x23282b, 0.4, 0.54, 0);
    const top = (a) => 2.55 + 0.95 * Math.pow((a + 9) / 18, 1.7);   // the roof line rises to the mouth at the inland end
    for (let i = 0; i < 12; i++) { const a = -9 + 1.5 * i + 0.75, y = top(a), k = Math.atan2(top(a + 0.75) - top(a - 0.75), 1.5); put(steel, 5.1, 0.16, 1.56, 0x8f999e, a, y + 0.55, 0, -k); put(glow, 3.6, 0.04, 0.24, 0xeaf4ff, a, y + 0.44, 0, -k);
      for (const s of [-1, 1]) { put(pane, 0.05, y - 0.05, 1.44, 0xbfd8dc, a, 0.5 + y / 2, s * 2.2); put(steel, 0.09, y, 0.08, 0x6d777c, a - 0.75, 0.5 + y / 2, s * 2.2); } }
    put(pane, 4.3, 2.5, 0.05, 0xbfd8dc, -8.9, 1.75, 0); for (const s of [-1, 1]) put(steel, 0.16, 3.5, 0.16, 0x5d676c, 8.95, 2.25, s * 2.2);
    for (let i = 0; i < 9; i++) put(steel, 3.5, 0.07, 0.3, 0xd8d2c6, 8.4 - i * 0.34, 0.56 - i * 0.005, 0);
    const c = document.createElement('canvas'); c.width = 768; c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#17346b'; q.fillRect(0, 0, 768, 128); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '600 58px Arial'; q.fillText('GA NHÀ HÁT THÀNH PHỐ', 384, 66, 720);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const [x, z] = L(SA + 9.2, b0), m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.7), new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.5 })); m.position.set(x, 3.65, z); m.rotation.y = RY; g.add(m);
  }
  g.add(mesh(merge(steel), std({ roughness: 0.45, metalness: 0.35 })), mesh(merge(dark), std()), mesh(merge(glow), glowAtNight(std({ roughness: 0.5 }), 0xe8f2ff, 1.1), false), mesh(merge(pane), new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.36, roughness: 0.08, metalness: 0.2, depthWrite: false }), false));
  return g;
}

// ---- shops at street level on the plain blocks that line Nguyễn Huệ and Đồng Khởi: a lit window, a door, piers, a lettered board, an awning
const SHOPS = ['CÀ PHÊ', 'THỜI TRANG', 'NHÀ SÁCH', 'TRÀ', 'PHỞ', 'LỤA', 'HOA TƯƠI', 'QUÀ LƯU NIỆM'], TONES = ['#2f6b62', '#7c2f35', '#23405f', '#5b6b34', '#a0522d', '#5a3a62', '#2d5a3c', '#8a6a2c'], AWN = [0x2f6b62, 0x9c3b40, 0x35607a, 0x7f8f4a, 0xc07a4a, 0x7a5284, 0x3f7a52, 0xc09a4a];
const STREETS = [[L(-205, -18.5), L(135, -18.5), 31], [L(-205, 18.5), L(135, 18.5), 31], [[-395, 722], [-650, 482], 31], [[-480, 1000], [-650, 994], 31], [[-480, 1036], [-640, 1030], 34], [[-448, 859], [-550, 966], 26], [[-526, 1067], [-486, 1150], 24], [[-495, 1036.4], [-459, 1110], 14]];   // the last one is the little square behind IFC One Saigon (pocketGardens.js)
export function streetShops(rings) {
  const g = new THREE.Group(), pane = [], trim = [], signs = []; g.name = 'streetShops';
  let k = 0;
  const seen = (a, b) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, nx = (b[1] - a[1]) / len, nz = -(b[0] - a[0]) / len; return STREETS.some(([p, q, far]) => { const X = q[0] - p[0], Z = q[1] - p[1], t = ((mx - p[0]) * X + (mz - p[1]) * Z) / (X * X + Z * Z); if (t < 0 || t > 1) return false; const dx = p[0] + X * t - mx, dz = p[1] + Z * t - mz, D = Math.hypot(dx, dz); return D < far && (dx * nx + dz * nz) / D > 0.75; }); };
  const known = [];
  for (const block of rings) {
    const { ring } = block;
    const A = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), R = A > 0 ? ring : [...ring].reverse();
    R.forEach((a, i) => {
      const b = R[(i + 1) % R.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 3.2) return;
      if (!seen(a, b)) return;
      if (!known.includes(block)) known.push(block);
      const F = front(a, b), n = Math.max(1, Math.round(len / 4.4)), w = len / n, O = 0.42;
      for (let j = 0; j < n; j++, k++) {
        const s = (j + 0.5) * w, id = (k * 5 + 3) % 8, W = w - 0.55, put = (list, m) => list.push(clean(F.put(s, m)));
        pane.push(F.put(s, shopPane(W, 2.65, 0, 1.6, O, k * 5)));
        put(trim, box(W + 0.1, 0.24, 0.16, 0x4d463d, 0, 0.14, O - 0.02)); put(trim, box(0.07, 2.65, 0.12, 0x3a332b, W * 0.18, 1.6, O + 0.03)); put(trim, box(W, 0.07, 0.12, 0x3a332b, 0, 2.3, O + 0.03));
        put(trim, box(0.5, 3.5, 0.42, 0xe9e1cf, -w / 2, 1.75, O - 0.08)); if (j === n - 1) put(trim, box(0.5, 3.5, 0.42, 0xe9e1cf, w / 2, 1.75, O - 0.08));
        const sg = new THREE.PlaneGeometry(W, 0.6).translate(0, 3.28, O + 0.09), uv = sg.attributes.uv; for (let v = 0; v < 4; v++) uv.setY(v, (uv.getY(v) + id) / 8); signs.push(F.put(s, sg));
        if (k % 3) { const m = box(W + 0.1, 0.06, 1.35, AWN[7 - id], 0, 0, 0); m.rotateX(0.32).translate(0, 2.74, O + 0.68); put(trim, m); put(trim, box(W + 0.1, 0.2, 0.04, 0xf2ead8, 0, 2.44, O + 1.32)); }
        if (k % 4 === 1) for (const u of [-W / 2 + 0.3, W / 2 - 0.3]) { put(trim, cyl(0.24, 0.18, 0.5, 0xa86a48, u, 0.27, O + 0.5, 10)); put(trim, cyl(0.05, 0.34, 0.8, 0x44702f, u, 0.9, O + 0.5, 7)); }
      }
    });
  }
  if (!pane.length) return g;
  g.add(upperFronts(known, seen));
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const q = c.getContext('2d'); q.textAlign = 'center'; q.textBaseline = 'middle';
  SHOPS.forEach((t, i) => { const y = (7 - i) * 128; q.fillStyle = TONES[i]; q.fillRect(0, y, 512, 128); q.strokeStyle = 'rgba(255,240,210,.55)'; q.lineWidth = 4; q.strokeRect(8, y + 10, 496, 108); q.fillStyle = '#fff3dc'; q.font = '600 72px Georgia'; q.fillText(t, 256, y + 68, 440); });
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  g.add(new THREE.Mesh(mergeGeometries(pane), shopMaterial()), mesh(merge(trim), std({ roughness: 0.75 })), new THREE.Mesh(mergeGeometries(signs), new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: 0.22, roughness: 0.6 })));
  return g;
}

export function walkStreet() {
  const g = new THREE.Group(), stone = [], wood = [], metal = [], posts = [], globes = [], pools = [], soil = [], r = rng(633); g.name = 'walkStreet';
  const put = (list, w, h, d, c, a, y, b, turn = 0) => { const [x, z] = L(a, b); list.push(box(w, h, d, c, x, y, z, RY + turn)); };
  // floor: pale panels between darker cross bands, a diamond in every second one
  for (const [from, to] of STRETCHES) for (let a = from, i = 0; a < to - 2; a += 6, i++) {
    for (const b of [-2.15, 2.15]) put(stone, 4.24, 0.06, 5.4, [0xd9cfbd, 0xcfc4b0][(i + (b > 0 ? 1 : 0)) % 2], a + 3, 0.05, b);
    put(stone, 8.6, 0.064, 0.5, 0x8d7466, a, 0.052, 0);
    if (i % 2) { put(stone, 2.6, 0.07, 2.6, 0xa9705a, a + 3, 0.056, 0, Math.PI / 4); put(stone, 1.7, 0.076, 1.7, 0xe8dfcf, a + 3, 0.06, 0, Math.PI / 4); }
  }
  // long raised beds on both sides, one colour each, with a clipped green spine; a seat faces the middle at every bed
  const bloom = { coral: [], gold: [], white: [], pink: [] }, names = ['gold', 'coral', 'white', 'pink'], green = [];
  for (let i = 0; i < BEDS.length; i++) for (const s of [-1, 1]) {
    const a = BEDS[i], b = s * 6.6, len = 14, tone = names[(i + (s > 0 ? 2 : 0)) % 4];
    put(soil, 2.4, 0.4, len, 0x4a3a2a, a, 0.24, b);
    for (const e of [-1, 1]) { put(stone, 0.28, 0.46, len + 0.56, 0xbfb5a4, a, 0.25, b + e * 1.3); put(stone, 0.36, 0.06, len + 0.64, 0xe2d9c9, a, 0.5, b + e * 1.3); put(stone, 2.4, 0.46, 0.28, 0xbfb5a4, a + e * (len / 2 + 0.14), 0.25, b); put(stone, 2.6, 0.06, 0.36, 0xe2d9c9, a + e * (len / 2 + 0.14), 0.5, b); }
    for (let k = -6.6; k <= 6.6; k += 0.52) {
      const p = (o, h) => { const [x, z] = L(a + k + r.range(-0.1, 0.1), b + o); return { x, y: 0.42, z, ry: r() * 6.3, s: h }; };
      green.push(p(0, r.range(0.42, 0.55)));
      for (const o of [-0.9, -0.5, 0.5, 0.9]) bloom[tone].push(p(o, r.range(0.62, 0.82)));
    }
    const [bx, bz] = L(a, s * 4.55); bench(bx, 0.07, bz, Math.atan2(s * N[1], -s * N[0]), wood, metal, 2.4);
    const [lx, lz] = L(a + 10.25, s * 6.6);   // a slim lamp in every gap
    posts.push(cyl(0.05, 0.08, 4.2, 0x2b3330, lx, 2.1, lz, 10), cyl(0.16, 0.2, 0.3, 0x2b3330, lx, 0.15, lz, 12), cyl(0.03, 0.12, 0.2, 0x2b3330, lx, 4.62, lz, 10)); globes.push(cyl(0.17, 0.13, 0.4, 0xfff1d6, lx, 4.35, lz, 14)); pools.push({ x: lx, y: 0.1, z: lz, r: 7, halo: 0.35, hy: 4.3 });
  }
  // the round flower island by the river, a big lotus bowl in its middle
  const C = L(A0, 0), disc = (R) => Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2; return [C[0] + Math.cos(a) * R, C[1] + Math.sin(a) * R]; });
  const from = (x, z) => Math.hypot(x - C[0], z - C[1]);
  g.add(lawn(disc(8.4), 0.13), beds(disc(8.4), 0.12, { seed: 634, free: (x, z) => from(x, z) > 3.6, colours: [GOLD, CORAL], rim: 2.6, belt: 1.2, run: 13 }));
  coping(disc(8.5), 0.02, stone, { w: 0.34 });
  for (let i = 0; i < 40; i++) { const a = (i + 0.5) / 40 * Math.PI * 2; stone.push(box(1.0, 0.08, 0.44, i % 2 ? 0xd8cdb9 : 0xc6baa5, C[0] + Math.cos(a) * 3.05, 0.13, C[1] + Math.sin(a) * 3.05, -a)); }
  g.add(lotusBowl(C[0], 0.12, C[1], 2.6)); pools.push({ x: C[0], y: 0.18, z: C[1], r: 9, halo: 0 });
  const leaf = (geo, list) => farCopy(instances(geo, leafMaterial, list, false));
  { // a tree row along each kerb, as in the photos
    const row = [], fairy = []; for (let a = -300; a < 48; a += 10.25) for (const s of [-1, 1]) if (STRETCHES.some(([p, q]) => a > p + 1 && a < q - 1)) { const [x, z] = L(a, s * 11); row.push({ x, z, ry: r() * 6, s: r.range(0.82, 0.98) }); stone.push(box(1.7, 0.07, 1.7, 0x8d7466, x, 0.06, z, RY)); soil.push(box(1.35, 0.08, 1.35, 0x4a3a2a, x, 0.07, z, RY)); }
    row.forEach((t, i) => treeSpots(fairy, t.x, t.z, t.s, Math.floor(i / 2) % 2, r));
    g.add(plant(shadeTree(98, [0x3f8a26, 0x5f9c30]), row, false), fairyLights(fairy)); }
  g.add(dryFountain(L, RY, -262, -229), dryFountain(L, RY, -142, -109));
  g.add(metroEntrances(), leaf(shrub(635, [0x2f6d24, 0x4a8c30]), green), ...names.map((k, i) => leaf(flowerClump(636 + i, { gold: GOLD, coral: CORAL, white: WHITE, pink: 0xe8559b }[k]), bloom[k])));
  g.add(mesh(merge(stone), MAT.stone()), mesh(merge(soil), std()), mesh(merge(wood), std({ roughness: 0.65 })), mesh(merge(metal), std({ roughness: 0.45, metalness: 0.4 })), mesh(merge(posts), std({ roughness: 0.5, metalness: 0.4 })), mesh(merge(globes), glowAtNight(std({ roughness: 0.4 }), 0xffd9a0, 1.2), false), lightPools(pools, { power: 0.6, color: 0xffd9a0 }));
  return g;
}
