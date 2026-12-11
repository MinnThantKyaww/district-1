// Bạch Đằng waterbus station (Ga tàu thủy Bạch Đằng, Tôn Đức Thắng, Bến Nghé) and its parking lot (bãi gửi xe), rebuilt from the
// drone and street photos: a wide paved wharf platform on piles with a yellow fascia and a white rail, a flat glass-roofed hall on slim
// white columns with a taller white pavilion at its south end, the name in thin letters above the roof edge, a lower grey pontoon with
// the yellow river taxis, white tents and parasols on the north side, round planters with flag poles, and a lot of parked motorbikes.
// Place: OSM marks "Bến tàu Bạch Đằng" at 10.77524 N 106.70700 E, which is world (-273, 526), on the bank across the road from the
// Mê Linh statue (OSM (-350, 519)); the water edge there is x about -253.
// Local frame: origin on the quay edge at world (BD.x, BD.z); +x points at the river (east), +z runs south along the bank.
import * as THREE from 'three';
import { v3, box, cyl, rod, ball, merge, mesh, instances, canvasTexture, rng } from './kit.js';
import { soft, orb } from './shape3d.js';
import { shrub, shadeTree, palm, plant, leafMaterial, flowerClump } from './plants.js';
import { glowAtNight } from './paint.js';
import { riverTaxi } from './waterbus.js';
import { lookFor } from './people.js';
import { lightPools } from './glow.js';

export const BD = { x: -253, z: 528 };      // OSM "Cầu tàu số 1" is at (-254, 522)
export const PIER2 = { x: -285, z: 742 };   // the second Bạch Đằng wharf, on the curve of the bank opposite the Majestic park (aerial photos)
export const PIER3 = { x: -312, z: 910 };   // OSM "Cầu tàu số 3" is at (-298, 910); the bank there is x -312
export const bdAt = (x, z) => [BD.x + x, BD.z + z];
export const MAJ = { x0: -381, x1: -357, z0: 790, z1: 872 };   // Công viên Majestic Hotel, OSM polygon
export const BDP = { x0: -327, x1: -314, z0: 853, z1: 903 };   // Công viên Bến Bạch Đằng, OSM polygon (a strip behind the riverside walk)
const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
export const inBachDang = (x, z) => (x > -301 && x < -241 && z > 448 && z < 498) || (x > BDP.x0 - 1 && x < BDP.x1 && z > BDP.z0 && z < BDP.z1) || (x > MAJ.x0 - 1 && x < MAJ.x1 + 1 && z > MAJ.z0 && z < MAJ.z1) || (x > BD.x - 27 && x < BD.x + 4 && z > BD.z - 30 && z < BD.z + 50) || (x > PIER3.x - 14 && x < PIER3.x + 4 && z > PIER3.z - 24 && z < PIER3.z + 24) || (x > PIER2.x - 14 && x < PIER2.x + 4 && z > PIER2.z - 24 && z < PIER2.z + 24);

const WATER = -2.5, G = 0.0, DOCK = -1.5;
const WHITE = 0xf4f3ee, STEEL = 0x8d959c, DARK = 0x2a2e34, SLAB = 0xc9c6bd, YELLOW = 0xe3ad2c;
const clean = (p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; };

function rail(parts, pts, h = 1.1) {
  pts.slice(1).forEach((b, i) => {
    const a = pts[i], from = v3(...a), to = v3(...b), n = Math.max(1, Math.round(from.distanceTo(to) / 1.3));
    for (const k of [h, h * 0.55]) parts.push(rod(from.clone().setY(a[1] + k), to.clone().setY(b[1] + k), 0.04, 0.04, WHITE, 8));
    for (let k = 0; k <= n; k++) { const p = from.clone().lerp(to, k / n); parts.push(rod(p, p.clone().setY(p.y + h), 0.04, 0.04, WHITE, 8)); }
  });
}

function lettering(w, h, text, ink, bg) {
  const H = Math.round(1024 * h / w);
  const map = canvasTexture(1024, H, (c) => {
    if (bg) { c.fillStyle = bg; c.fillRect(0, 0, 1024, H); }
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
    let s = H * 0.62; c.font = `500 ${s}px "Helvetica Neue", Arial, sans-serif`;
    s *= Math.min(1, 980 / c.measureText(text).width); c.font = `500 ${s}px "Helvetica Neue", Arial, sans-serif`;
    c.fillText(text, 512, H / 2 + s * 0.04);
  }, { repeat: false });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.5, transparent: !bg, alphaTest: bg ? 0 : 0.3, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.12 }));
}

// the wharf: paved plaza on the land, then the platform on piles with the yellow fascia, planters, flags, tents and parasols
function wharf(g) {
  const parts = [], glass = [], bushes = [], bulbs = [], tentTop = [];
  parts.push(box(25, 0.1, 52, 0xc6c3ba, -12.5, G + 0.0, 0), box(12, 0.55, 52, 0xcfcbc0, 6, G - 0.22, 0));
  for (let x = -24; x <= 12; x += 2.4) parts.push(box(0.05, 0.02, 52, 0xa9a69c, x, G + 0.056, 0));
  for (let z = -26; z <= 26; z += 2.4) parts.push(box(37, 0.02, 0.05, 0xa9a69c, -6.5, G + 0.057, z));
  parts.push(box(0.14, 0.62, 52.1, YELLOW, 12.03, G - 0.22, 0), box(0.2, 0.08, 52.2, 0xf1c452, 12.0, G + 0.1, 0));    // the yellow fascia and its cap
  for (const x of [2, 10]) for (let z = -24; z <= 24; z += 6) parts.push(cyl(0.34, 0.34, 2.4, 0x59595b, x, WATER + 1.2, z, 12));
  rail(parts, [[11.8, G + 0.05, -26], [11.8, G + 0.05, -1.8]]);
  rail(parts, [[11.8, G + 0.05, 1.8], [11.8, G + 0.05, 26]]);
  rail(parts, [[0.05, G + 0.05, -26], [11.8, G + 0.05, -26]]);
  rail(parts, [[0.05, G + 0.05, 26], [11.8, G + 0.05, 26]]);
  parts.push(box(15.8, 0.015, 2.4, 0x4e9a5c, 3.9, G + 0.067, 0));                                  // the green carpet path from the hall to the gangway
  // round planters with a shrub bed and a tall flag pole each
  const flags = [0x2f6fb0, 0xf2b630, 0xd8352b, 0xf08a30, 0x2f6fb0];
  [[-5.5, -20], [-5.5, -9.5], [-5.5, 11], [-5.5, 21]].forEach(([x, z], i) => {
    parts.push(cyl(1.75, 1.85, 0.55, 0x3a3d42, x, 0.3, z, 28), cyl(1.58, 1.58, 0.1, 0x4a3b2c, x, 0.58, z, 24));
    bushes.push({ x, y: 0.6, z: z - 0.5, s: 1.25, ry: z }, { x: x + 0.6, y: 0.6, z: z + 0.5, s: 1.0, ry: z * 2 });
    parts.push(cyl(0.05, 0.07, 7.2, 0xcfd3d6, x - 0.4, 3.9, z + 0.6, 8), box(0.04, 0.9, 1.4, flags[i], x - 0.4, 6.7, z + 1.3));
  });
  // white tents and a row of white parasols with round tables on the north side
  for (const [x, z] of [[-15.5, -21], [-15.5, -11.5], [-8.5, -16]]) {
    for (const [dx, dz] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) parts.push(cyl(0.05, 0.05, 2.7, 0xcfd3d6, x + dx, 1.4, z + dz, 6));
    tentTop.push(cyl(0.02, 3.5, 1.6, 0xf6f5f0, x, 3.5, z, 4, 0, 0, Math.PI / 4), cyl(3.4, 3.4, 0.05, 0xe3e1da, x, 2.74, z, 4, 0, 0, Math.PI / 4));
  }
  for (let z = -25; z <= -2; z += 3.4) {
    parts.push(cyl(0.04, 0.04, 2.3, 0xcfd3d6, -2.4, 1.2, z, 6), cyl(0.55, 0.55, 0.06, 0xf4f4f0, -2.4, 0.76, z, 14));
    tentTop.push(cyl(0.02, 1.35, 0.55, 0xf6f5f0, -2.4, 2.4, z, 14));
    for (const dz of [-0.75, 0.75]) parts.push(cyl(0.2, 0.2, 0.46, 0xc9ced3, -2.4, 0.3, z + dz, 8));
  }
  // lamps
  for (const z of [-24, -8, 8, 24]) { parts.push(cyl(0.07, 0.11, 4.4, DARK, 10.8, 2.3, z, 10), rod(v3(10.8, 4.4, z), v3(10.0, 4.6, z), 0.05, 0.05, DARK, 8)); bulbs.push(orb(0.22, 0.14, 0.22, 0xfff3cf, 9.95, 4.55, z, 14)); }
  const rnd = rng(5150), palms = [];
  [[-18, -3], [-19, 4.5], [-18, 27], [-12, 26.5], [-24, -26], [-23, 0], [-23, 15]].forEach(([x, z], i) => palms.push({ x, y: G, z, s: 0.5 + (i % 3) * 0.06, ry: i * 2 }));
  g.add(plant(palm(31), palms));
  g.add(instances(shrub(33, [0x58a522, 0x6cb424]), leafMaterial, bushes));
  g.add(mesh(merge(parts.map(clean))));
  g.add(new THREE.Mesh(merge(tentTop.map(clean)), new THREE.MeshStandardMaterial({ color: 0xf1f0ea, roughness: 0.8, side: THREE.DoubleSide, vertexColors: true })));
  g.add(new THREE.Mesh(merge(bulbs), new THREE.MeshStandardMaterial({ color: 0xfff3cf, emissive: 0xffd98a, emissiveIntensity: 0.6 })));
}

// the hall: a flat glass roof on a white frame and slim columns, the pavilion cube at its south end, counters, benches, the name above
function hall(g) {
  const parts = [], glass = [], bulbs = [];
  const X0 = -21, X1 = -6.5, Z0 = -7, Z1 = 15, RY = 4.6;
  parts.push(box(X1 - X0 + 0.4, 0.14, Z1 - Z0 + 0.4, 0xdedcd4, (X0 + X1) / 2, G + 0.05, (Z0 + Z1) / 2));
  for (let z = Z0; z <= Z1 + 0.01; z += (Z1 - Z0) / 4) for (const x of [X0 + 0.3, (X0 + X1) / 2, X1 - 0.3]) parts.push(box(0.3, RY, 0.3, WHITE, x, RY / 2, z));
  // roof: a deep white frame, cross beams under the glass, a glass panel inside
  const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
  parts.push(box(X1 - X0 + 0.8, 0.5, 0.5, WHITE, cx, RY + 0.25, Z0), box(X1 - X0 + 0.8, 0.5, 0.5, WHITE, cx, RY + 0.25, Z1), box(0.5, 0.5, Z1 - Z0, WHITE, X0 - 0.2, RY + 0.25, cz), box(0.5, 0.5, Z1 - Z0, WHITE, X1 + 0.2, RY + 0.25, cz));
  for (let z = Z0 + 2.2; z < Z1; z += 2.2) parts.push(box(X1 - X0, 0.22, 0.14, 0xe6e4dc, cx, RY + 0.12, z));
  glass.push(box(X1 - X0, 0.06, Z1 - Z0, 0x9fd0cf, cx, RY + 0.38, cz));
  for (let z = Z0 + 3; z < Z1; z += 4.4) { parts.push(box(0.3, 0.04, 1.4, 0xe9f4ff, cx, RY - 0.05, z)); bulbs.push(orb(0.3, 0.05, 1.3, 0xfff3cf, cx, RY - 0.08, z, 10)); }
  // the pavilion: a taller white cube with a thick fascia, glass roof and a dark glazed back
  const P0 = 15.8, P1 = 25.6, PH = 6.6;
  parts.push(box(X1 - X0 + 0.4, 0.14, P1 - P0, 0xdedcd4, cx, G + 0.05, (P0 + P1) / 2));
  for (const x of [X0 + 0.4, X1 - 0.4]) for (const z of [P0 + 0.4, P1 - 0.4]) parts.push(box(0.55, PH, 0.55, WHITE, x, PH / 2, z));
  parts.push(box(X1 - X0 + 0.4, 1.0, P1 - P0 + 0.4, WHITE, cx, PH + 0.1, (P0 + P1) / 2), box(0.2, PH - 0.4, P1 - P0 - 0.8, 0x27384a, X0 + 0.2, PH / 2, (P0 + P1) / 2));
  glass.push(box(X1 - X0 - 0.8, 0.06, P1 - P0 - 0.8, 0x9fd0cf, cx, PH + 0.62, (P0 + P1) / 2));
  parts.push(box(X1 - X0 - 0.3, 0.1, 0.3, 0xe6e4dc, cx, PH + 0.5, (P0 + P1) / 2));
  // the glass link between pavilion and hall
  parts.push(box(0.3, 3.2, 0.3, WHITE, X1 - 0.4, 1.6, 15.4));
  // ticket counters and waiting benches in the hall
  for (const z of [-1, 6]) parts.push(box(1.1, 1.05, 4.2, 0xdcdad2, X0 + 3, 0.6, z), box(1.2, 0.08, 4.4, 0x8a8c90, X0 + 3, 1.17, z));
  for (const z of [-4.2, 2.4, 9, 12.4]) { parts.push(soft(0.5, 0.1, 2.6, 0.03, 0xb98452, X1 - 1.6, 0.52, z), soft(0.1, 0.5, 2.6, 0.03, 0xb98452, X1 - 1.9, 0.88, z)); for (const dz of [-1, 1]) parts.push(box(0.4, 0.46, 0.08, DARK, X1 - 1.6, 0.27, z + dz)); }
  // the name on thin letters above the roof edge, river side, with a hairline bar behind
  parts.push(box(0.1, 0.08, 12.4, 0xcfd3d6, X1 + 0.2, RY + 0.58, cz - 4), box(0.1, 1.4, 0.06, 0xcfd3d6, X1 + 0.2, RY + 1.1, cz - 10), box(0.1, 1.4, 0.06, 0xcfd3d6, X1 + 0.2, RY + 1.1, cz + 2));
  const sign = lettering(12.4, 1.2, 'Ga tàu thủy BẠCH ĐẰNG', '#3a3d42', null);
  sign.position.set(X1 + 0.26, RY + 1.28, cz - 4); sign.rotation.y = Math.PI / 2;
  g.add(sign);
  g.add(mesh(merge(parts.map(clean))));
  g.add(new THREE.Mesh(merge(glass), new THREE.MeshStandardMaterial({ color: 0x9fd0cf, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.38, depthWrite: false })));
  g.add(new THREE.Mesh(merge(bulbs), new THREE.MeshStandardMaterial({ color: 0xfff3cf, emissive: 0xffd98a, emissiveIntensity: 0.9 })));
}

// the floating pontoon walkway below the wharf, with the gangway ramp from the carpet path
function dock(g) {
  const parts = [], bulbs = [];
  const top = 11.8, foot = 15.0, drop = G - DOCK, run = foot - top;
  const ramp = box(Math.hypot(run, drop), 0.18, 2.6, STEEL, 0, 0, 0);
  ramp.rotateZ(-Math.atan2(drop, run)).translate((top + foot) / 2, (G + DOCK) / 2 - 0.1, 0);
  parts.push(ramp, box(2.0, 0.02, 2.4, 0x4e9a5c, top + 0.9, G + 0.067, 0));
  for (const z of [-1.3, 1.3]) rail(parts, [[top, G + 0.05, z], [foot, DOCK, z], [foot + 0.8, DOCK, z]]);
  const L = 80, X0 = 15.0, X1 = 19.5, mid = (X0 + X1) / 2;   // satellite: a thin pontoon about 80 m long and 4.5 m wide
  parts.push(box(X1 - X0, 0.7, L, 0x3d444c, mid, DOCK - 0.45, 0), box(X1 - X0 + 0.1, 0.14, L + 0.1, 0xa9b0b6, mid, DOCK - 0.07, 0), box(0.5, 0.07, L, YELLOW, X1 - 0.25, DOCK + 0.04, 0));
  for (let i = 0; i <= 4; i++) parts.push(box(0.035, 0.02, L, 0x838b92, X0 + 0.5 + i * 0.95, DOCK + 0.012, 0));
  for (let z = -L / 2; z <= L / 2; z += 3.2) parts.push(box(X1 - X0, 0.02, 0.035, 0x838b92, mid, DOCK + 0.013, z));
  rail(parts, [[X0 - 0.1, DOCK, 1.5], [X0 - 0.1, DOCK, L / 2 - 0.2]]);
  rail(parts, [[X0 - 0.1, DOCK, -1.5], [X0 - 0.1, DOCK, -L / 2 + 0.2]]);
  for (let z = -L / 2 + 2; z <= L / 2 - 2; z += 4.5) {
    const tyre = new THREE.TorusGeometry(0.42, 0.16, 8, 18).rotateY(Math.PI / 2).translate(X1 + 0.02, DOCK - 0.45, z);
    tyre.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(tyre.attributes.position.count * 3).fill(0.02), 3));
    parts.push(tyre, cyl(0.13, 0.16, 0.34, YELLOW, X1 - 0.8, DOCK + 0.19, z + 1.6, 10));
  }
  for (const z of [-L / 2 - 1, L / 2 + 1]) parts.push(cyl(0.32, 0.32, 6, 0xd8d2c2, mid + 1, WATER + 1.4, z, 14), cyl(0.36, 0.36, 0.5, 0xd8352b, mid + 1, WATER + 4.5, z, 14));
  for (const z of [-5, 9, -19]) {
    parts.push(cyl(0.05, 0.05, 1.5, STEEL, X1 - 1.0, DOCK + 0.75, z, 8));
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; parts.push(rod(v3(X1 - 1.0, DOCK + 1.4 + Math.sin(a) * 0.34, z + Math.cos(a) * 0.34), v3(X1 - 1.0, DOCK + 1.4 + Math.sin(a + 0.8) * 0.34, z + Math.cos(a + 0.8) * 0.34), 0.08, 0.08, i % 2 ? WHITE : 0xf25a1c, 8)); }
  }
  g.add(mesh(merge(parts.map(clean))));
}

// the parking lot south of the hall: painted bays in three rows, a barrier and ticket booth, a blue sign, a hedge and shade trees
export const BD_BIKES = [];
// the street gate, from Street View: a tall clipped hedge wall round the wharf with a gap, a white slatted pergola gate (a row of slim posts on one side, a thick post on the other,
// a sloping slatted roof and the name on its fascia), a ticket booth behind, an oval lawn island with bollard lights, crowd barriers, grey brick paving with white dashes, dark green double-globe lamps
function gate(g) {
  const GX = -26, GZ = -2, white = [], hedge = [], dark = [], barrier = [], booth = [], lamp = [], glow = [];
  // paving: grey bricks with white dashes
  const pave = new THREE.Mesh(new THREE.PlaneGeometry(18, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.95, map: canvasTexture(128, 128, (c, w, h) => { c.fillStyle = '#6d6f73'; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x + y) % 3 ? '#74767a' : '#66686c'; c.fillRect(x * 32 + (y % 2) * 16, y * 16, 31, 15); } c.fillStyle = '#d4d4d0'; for (let y = 0; y < 4; y++) c.fillRect(20 + (y % 2) * 40, 8 + y * 32, 14, 5); }) }));
  pave.material.map.repeat.set(3, 5); pave.position.set(GX - 9, 0.07, GZ);
  g.add(pave);
  // hedge wall either side of the gate
  for (const [z0, z1] of [[-30, GZ - 4.5], [GZ + 4.5, 8]]) { const len = z1 - z0, zc = (z0 + z1) / 2; hedge.push(box(1.8, 3.4, len, 0x2f6a2a, GX + 0.4, 1.7, zc), box(1.2, 0.5, len, 0x3f8a32, GX + 0.5, 3.45, zc)); hedge.push(box(0.4, 1.0, len, 0x3a7c2e, GX - 0.55, 1.0, zc), box(0.4, 0.9, len, 0x468a36, GX - 0.5, 2.3, zc)); }
  // the pergola gate
  const PZ = GZ;
  for (let k = 0; k < 8; k++) white.push(box(0.22, 4.4, 0.22, 0xf4f3ee, GX + 0.2 + k * 0.7, 2.2, PZ - 3.9));        // row of slim posts along the north side, receding toward the river
  white.push(box(0.4, 4.4, 0.4, 0xf4f3ee, GX + 5.2, 2.2, PZ + 3.7), box(0.4, 4.4, 0.4, 0xf4f3ee, GX + 0.2, 2.2, PZ + 3.7));
  for (let k = 0; k < 12; k++) white.push(box(0.16, 0.12, 8.2, 0xfaf9f4, GX + 0.1 + k * 0.5, 4.55 + k * 0.03, PZ));   // slatted roof
  white.push(box(6.0, 0.3, 0.3, 0xf4f3ee, GX + 2.6, 4.35, PZ - 4.0), box(6.0, 0.3, 0.3, 0xf4f3ee, GX + 2.6, 4.35, PZ + 4.0), box(0.3, 0.55, 8.4, 0xf4f3ee, GX - 0.15, 4.6, PZ));
  const word = new THREE.MeshStandardMaterial({ roughness: 0.6, transparent: true, side: THREE.DoubleSide, map: canvasTexture(512, 96, (c, w, h) => { c.fillStyle = '#7d8590'; c.font = '600 40px Arial, sans-serif'; c.textBaseline = 'middle'; c.fillText('Bến tàu', 8, h / 2); c.font = '800 44px Arial, sans-serif'; c.fillText('BẠCH ĐẰNG', 160, h / 2); }, { repeat: false }) });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.35), word); sign.rotation.y = -Math.PI / 2; sign.position.set(GX - 0.35, 5.4, PZ); g.add(sign);
  // the main entrance from the road (Street View, Tôn Đức Thắng): a long flat white canopy beam on slim white posts over open ticket counters, the name along its top,
  // blue information boards beside it, and a red, orange and yellow flower strip on the grass verge along the street
  // a long arcade that CURVES in toward the gate: two lines of slim white posts, a white steel edge beam either side, a slatted roof, ticket counters under it and the name on its outer beam
  const B = [[GX - 7.5, 30], [GX - 7.5, 19], [GX - 3.5, 13], [GX - 0.2, 6.5]];
  const bz = (t, off = 0) => {
    const u = 1 - t, f = (k) => u * u * u * B[0][k] + 3 * u * u * t * B[1][k] + 3 * u * t * t * B[2][k] + t * t * t * B[3][k];
    const d = (k) => 3 * u * u * (B[1][k] - B[0][k]) + 6 * u * t * (B[2][k] - B[1][k]) + 3 * t * t * (B[3][k] - B[2][k]);
    const dx = d(0), dz = d(1), l = Math.hypot(dx, dz);
    return { x: f(0) + (dz / l) * off, z: f(1) - (dx / l) * off, ry: Math.atan2(dx, dz) };
  };
  const N = 14, W2 = 2.6;
  for (let i = 0; i < N; i++) {
    const a = bz(i / N), b = bz((i + 1) / N), mid = bz((i + 0.5) / N), len = Math.hypot(b.x - a.x, b.z - a.z) + 0.1;
    for (const sd of [-W2, W2]) { const e = bz((i + 0.5) / N, sd); white.push(box(0.3, 0.42, len, 0xf4f3ee, e.x, 4.35, e.z, mid.ry), box(0.12, 0.12, len, 0xdfe3e5, e.x, 4.1, e.z, mid.ry)); }
    for (let k = -2; k <= 2; k++) { const e = bz((i + 0.5) / N, k * 1.0); white.push(box(0.09, 0.1, len, 0xfaf9f4, e.x, 4.52, e.z, mid.ry)); }
    white.push(box(2 * W2 - 0.2, 0.05, len, 0xbfdde8, mid.x, 4.42, mid.z, mid.ry));
    for (const sd of [-W2, W2]) { const e = bz((i + 0.5) / N, sd); white.push(box(0.22, 0.7, len, 0xf4f3ee, e.x, 4.55, e.z, mid.ry)); }
    if (i % 2 === 0) for (const sd of [-W2, W2]) { const q = bz(i / N, sd); white.push(box(0.26, 4.2, 0.26, 0xf4f3ee, q.x, 2.1, q.z)); }
    if (i % 3 === 1) { const q = bz((i + 0.5) / N, W2 - 1.1); booth.push(box(1.0, 1.05, 2.6, 0xe9e7df, q.x, 0.52, q.z, mid.ry), box(1.05, 0.08, 2.7, 0x7d8590, q.x, 1.1, q.z, mid.ry)); const bd = bz((i + 0.5) / N, W2 - 0.5); booth.push(box(0.1, 1.4, 2.2, 0x2f6fb0, bd.x, 1.8, bd.z, mid.ry)); }
  }
  const m0 = bz(0.45, -W2 - 0.3);
  booth.push(box(0.12, 1.8, 3.0, 0x2f7fc4, m0.x - 0.4, 1.0, m0.z - 2.5, 0), box(0.12, 1.8, 3.0, 0x2f7fc4, m0.x - 0.4, 1.0, m0.z + 3, 0));
  const mm = bz(0.5, -W2 - 0.2), word2 = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 1.5), word); word2.rotation.y = mm.ry - Math.PI / 2; word2.position.set(mm.x, 5.5, mm.z); g.add(word2);
  // low concrete planters with clipped shrubs along the outer side, and the granite apron under the arcade
  for (let i = 0; i < 6; i++) { const q = bz((i + 0.5) / 6, -W2 - 1.6); hedge.push(box(1.2, 0.5, 3.2, 0xb9b6ac, q.x, 0.25, q.z, q.ry), box(0.9, 0.7, 3.0, 0x3f8a32, q.x, 0.8, q.z, q.ry)); }
  for (let i = 0; i < N; i++) { const a = bz(i / N), b = bz((i + 1) / N), mid = bz((i + 0.5) / N); dark.push(box(2 * W2 + 0.6, 0.06, Math.hypot(b.x - a.x, b.z - a.z) + 0.15, i % 2 ? 0x9d9ea0 : 0x94959a, mid.x, 0.1, mid.z, mid.ry)); }
  dark.push(box(1.9, 0.16, 56, 0x5a9a30, GX - 18.5, 0.12, 0));
  const strip = [], palmsV = [];
  for (let z = -27; z < 27; z += 1.2) strip.push({ x: GX - 17.6 + (z * 7 % 3) * 0.2, y: 0.12, z, ry: z, s: 0.75 + ((z * 13) % 5) * 0.06 });
  g.add(instances(flowerClump(131, 0xe8392b), leafMaterial, strip.filter((_, i) => i % 3 === 0)), instances(flowerClump(132, 0xf29a1f), leafMaterial, strip.filter((_, i) => i % 3 === 1)), instances(flowerClump(133, 0xf2c230), leafMaterial, strip.filter((_, i) => i % 3 === 2)));
  for (const z of [-14, 4, 20]) palmsV.push({ x: GX - 12, y: 0, z, ry: z, s: 0.9 });
  g.add(plant(palm(134), palmsV));
  // ticket booth behind the gate
  booth.push(box(2.6, 2.7, 3.4, 0xefece4, GX + 7.2, 1.35, PZ + 0.5), box(2.9, 0.25, 3.7, 0x2f6fb0, GX + 7.2, 2.8, PZ + 0.5), box(0.1, 1.2, 2.6, 0x2f4452, GX + 5.88, 1.7, PZ + 0.5));
  // oval lawn island with a white kerb rail and black bollard lights, in front of the gate
  const IX = GX - 8, IZ = GZ - 1;
  hedge.push(cyl(5, 5, 0.22, 0x69b238, IX, 0.12, IZ, 28));
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; white.push(box(0.1, 0.12, 0.9, 0xf4f3ee, IX + Math.cos(a) * 4.6, 0.4, IZ + Math.sin(a) * 4.6, -a + Math.PI / 2)); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; dark.push(cyl(0.12, 0.12, 0.95, 0x20242a, IX + Math.cos(a) * 3.2, 0.62, IZ + Math.sin(a) * 3.2, 8)); }
  // steel crowd barriers either side of the approach
  for (const [bx, bz, ry] of [[GX - 4, GZ - 6.2, 0], [GX - 6.4, GZ - 6.2, 0], [GX - 4, GZ + 6.2, 0], [GX - 6.4, GZ + 6.2, 0], [GX - 2.6, GZ - 3.4, Math.PI / 2], [GX - 2.6, GZ + 3.4, Math.PI / 2]]) {
    barrier.push(box(2.2, 0.07, 0.07, 0xaeb4b9, bx, 1.05, bz, ry), box(2.2, 0.07, 0.07, 0xaeb4b9, bx, 0.25, bz, ry));
    for (let k = 0; k <= 8; k++) barrier.push(box(0.04, 0.85, 0.04, 0xaeb4b9, bx + Math.cos(ry) * (-1.1 + k * 0.275), 0.65, bz - Math.sin(ry) * (-1.1 + k * 0.275)));
  }
  // dark green double-globe lamps along the street side of the approach
  for (const lz of [GZ - 12, GZ + 12, GZ - 22, GZ + 22]) { const lx = GX - 14; lamp.push(cyl(0.1, 0.15, 4.6, 0x2e4a3a, lx, 2.3, lz, 8), cyl(0.22, 0.22, 0.35, 0x2e4a3a, lx, 0.2, lz, 8), box(0.1, 0.08, 1.0, 0x2e4a3a, lx, 4.55, lz)); for (const o of [-0.5, 0.5]) glow.push(ball(0.26, 0xfff2d0, lx, 4.35, lz + o, 1)); }
  g.add(mesh(merge(white.map(clean))), mesh(merge(hedge.map(clean)), std({ roughness: 1 })), mesh(merge(dark.map(clean))), mesh(merge(barrier.map(clean)), std({ roughness: 0.4, metalness: 0.5 })), mesh(merge(booth.map(clean))), mesh(merge(lamp.map(clean))));
  g.add(new THREE.Mesh(merge(glow.map(clean)), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xffe2a8, 1.6)));
  g.add(plant(shadeTree(95, [0x3f8a2a, 0x58a522]), [[GX - 11, GZ - 12], [GX - 11, GZ + 12], [GX - 11, GZ + 20], [GX - 11, GZ - 22]].map(([x, z], i) => ({ x, y: 0, z, s: 0.8, ry: i }))));
}

// the café terrace at the south end (satellite): about ten round cream parasols over small round tables, on the platform beside the Katinat café
function terrace(g) {
  const parts = [], rnd = rng(77);
  parts.push(box(15, 0.7, 16, 0x6f757a, 4, -0.4, 41.5), box(15.2, 0.12, 16.2, 0xc9c5b8, 4, -0.02, 41.5));
  for (let i = 0; i <= 5; i++) parts.push(box(0.04, 0.02, 16, 0xa9a69b, -3 + i * 2.6, 0.05, 41.5));
  for (let i = 0; i < 11; i++) {
    const x = -1 + (i % 3) * 4.6 + (rnd() - 0.5) * 1.2, z = 36 + Math.floor(i / 3) * 5.4 + (rnd() - 0.5) * 1.2;
    parts.push(cyl(0.05, 0.05, 2.4, 0xcfd3d6, x, 1.2, z, 6), cyl(0.25, 2.0, 0.55, 0xf1ead8, x, 2.5, z, 14), cyl(0.5, 0.5, 0.05, 0xf1ead8, x, 0.74, z, 10), cyl(0.05, 0.05, 0.7, 0x5a5a5a, x, 0.36, z, 6));
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + i; parts.push(box(0.4, 0.4, 0.4, 0x7a5a3a, x + Math.cos(a) * 0.95, 0.35, z + Math.sin(a) * 0.95)); }
  }
  g.add(mesh(merge(parts.map(clean))));
}

// the café that ends the station's south corner (Street View): a long low timber-roofed café with a stone-clad base and glass walls, a row of tall palms along its front,
// tables and chairs outside, dark green double-globe lamps, black bollards, a big red-brown planter bowl with a clipped bonsai at the gate end. No shop lettering.
function katinat(g) {
  const stone = [], glass = [], timber = [], dark = [], lamp = [], glow = [], chairs = [];
  const X0 = -4, X1 = 6, Z0 = 16, Z1 = 32;
  stone.push(box(X1 - X0, 1.2, Z1 - Z0, 0xb59f7e, (X0 + X1) / 2, 0.6, (Z0 + Z1) / 2));
  for (let z = Z0 + 1; z < Z1; z += 1.6) stone.push(box(0.1, 0.4, 0.7, 0x9a8663, X0 - 0.03, 0.5 + (z % 3) * 0.12, z));
  glass.push(box(X1 - X0 - 0.6, 2.8, Z1 - Z0 - 0.6, 0x2c3b46, (X0 + X1) / 2, 2.6, (Z0 + Z1) / 2));
  for (let z = Z0 + 0.3; z <= Z1; z += 2.6) timber.push(box(0.14, 3.1, 0.14, 0x4a3426, X0 + 0.1, 2.75, z), box(0.14, 3.1, 0.14, 0x4a3426, X1 - 0.1, 2.75, z));
  const roof = box(X1 - X0 + 3.4, 0.5, Z1 - Z0 + 3.2, 0x8a6a46, (X0 + X1) / 2, 4.75, (Z0 + Z1) / 2); timber.push(roof, box(X1 - X0 + 3.0, 0.12, Z1 - Z0 + 2.8, 0xb8935f, (X0 + X1) / 2, 5.05, (Z0 + Z1) / 2));
  timber.push(box(0.5, 0.9, Z1 - Z0 + 3.2, 0x7a5a3a, X0 - 1.6, 4.6, (Z0 + Z1) / 2), box(X1 - X0 + 3.4, 0.9, 0.5, 0x7a5a3a, (X0 + X1) / 2, 4.6, Z0 - 1.6));
  for (let i = 0; i < 9; i++) timber.push(box(0.1, 0.3, 0.3, 0xd9c9a4, X0 - 1.87, 4.65, Z0 + 1.2 + i * 1.7));
  for (let i = 0; i < 16; i++) glow.push(ball(0.09, 0xfff0c8, X0 - 1.95, 4.0 - 0.12 * Math.sin(i * Math.PI / 4) ** 2, Z0 - 1.2 + i * 1.15, 1));   // pale leaf marks on the fascia
  // outside tables and chairs along the front
  for (let z = Z0 + 1.5; z < Z1; z += 2.6) for (const x of [X0 - 1.8, X0 - 3.4]) { chairs.push(cyl(0.4, 0.4, 0.05, 0xcfd3d6, x, 0.78, z, 8), cyl(0.04, 0.04, 0.75, 0x8d959c, x, 0.4, z, 6)); for (const o of [-0.8, 0.8]) chairs.push(box(0.4, 0.45, 0.4, 0xe4e6e7, x, 0.25, z + o)); }
  // planter bowl with a clipped bonsai
  stone.push(cyl(1.5, 0.9, 0.9, 0xb85a44, X0 - 2.5, 0.55, Z0 - 3.5, 14), cyl(0.5, 0.7, 0.6, 0x9a4a38, X0 - 2.5, 0.1, Z0 - 3.5, 10));
  for (let i = 0; i < 6; i++) dark.push(cyl(0.11, 0.11, 0.95, 0x20242a, X0 - 6, 0.55, Z0 + 1 + i * 3, 8));
  for (const lz of [Z0 + 2, Z1 - 2]) { const lx = X0 - 7.2; lamp.push(cyl(0.1, 0.15, 4.6, 0x2e4a3a, lx, 2.3, lz, 8), cyl(0.22, 0.22, 0.35, 0x2e4a3a, lx, 0.2, lz, 8), box(0.1, 0.08, 1.0, 0x2e4a3a, lx, 4.55, lz)); for (const o of [-0.5, 0.5]) glow.push(ball(0.26, 0xfff2d0, lx, 4.35, lz + o, 1)); }
  g.add(mesh(merge(stone.map(clean))), new THREE.Mesh(merge(glass.map(clean)), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.5 }), 0xffc27a, 0.75)), mesh(merge(timber.map(clean))), mesh(merge(dark.map(clean))), mesh(merge(lamp.map(clean))), mesh(merge(chairs.map(clean))));
  g.add(new THREE.Mesh(merge(glow.map(clean)), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xffe2a8, 1.6)));
  g.add(instances(shrub(141, [0x2f7a2a, 0x3f8a32]), leafMaterial, [{ x: X0 - 2.5, y: 0.9, z: Z0 - 3.5, s: 0.8, ry: 1 }, { x: X0 - 2.5, y: 1.3, z: Z0 - 3.5, s: 0.55, ry: 2 }]));
  g.add(plant(palm(142), [0, 1, 2, 3, 4].map((i) => ({ x: X0 - 5, y: 0, z: Z0 + 1.5 + i * 3.4, ry: i * 1.3, s: 1.35 + (i % 2) * 0.15 }))));
  // the lawn between the café and the road, two halves round a curving brick path with white dashes
  const lawn = [box(9, 0.12, 19, 0x69b238, -10.5, 0.08, 17.5), box(9.6, 0.08, 19.6, 0x9a9a92, -10.5, 0.05, 17.5)], brick = [], dash = [];
  const bez = (t) => { const u = 1 - t; return [u * u * u * -13.2 + 3 * u * u * t * -10 + 3 * u * t * t * -9 + t * t * t * -7.6, u * u * u * 8.5 + 3 * u * u * t * 14 + 3 * u * t * t * 19 + t * t * t * 26]; };
  const SEG = 16;
  for (let i = 0; i < SEG; i++) {
    const a = bez(i / SEG), b = bez((i + 1) / SEG), dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), w = 2.1 + 1.5 * (i / SEG);
    const ry = Math.atan2(dx, dz), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    brick.push(box(w, 0.05, len + 0.12, i % 2 ? 0x95979a : 0x88898c, mx, 0.17, mz, ry));
    if (i % 2 === 0) dash.push(box(0.5, 0.012, 0.22, 0xdfe2e3, mx - 0.3, 0.2, mz, ry), box(0.5, 0.012, 0.22, 0xdfe2e3, mx + 0.4, 0.2, mz + 0.3, ry));
  }
  g.add(mesh(merge(brick.map(clean))), mesh(merge(dash.map(clean))), mesh(merge(lawn.map(clean))));
}

function lot(g) {
  const parts = [], bushes = [];
  const X0 = -23, X1 = -5, Z0 = 27, Z1 = 47;
  parts.push(box(X1 - X0, 0.08, Z1 - Z0, 0x4b4e53, (X0 + X1) / 2, 0.0, (Z0 + Z1) / 2), box(X1 - X0 + 0.5, 0.06, 0.25, 0xcfc9bb, (X0 + X1) / 2, 0.02, Z0 - 0.05), box(X1 - X0 + 0.5, 0.06, 0.25, 0xcfc9bb, (X0 + X1) / 2, 0.02, Z1 + 0.05));
  for (const rz of [32, 38.5, 44]) for (let x = X0 + 1; x <= X1 - 0.5; x += 1.15) parts.push(box(0.05, 0.012, 2.0, 0xf2f2ee, x, 0.045, rz));
  for (const rz of [29.5, 35.3, 41.5]) parts.push(box(X1 - X0 - 1, 0.012, 0.08, 0xf2d24a, (X0 + X1) / 2, 0.046, rz));
  // entrance barrier with a red and white arm, and the booth
  parts.push(box(0.3, 1.0, 0.3, 0x3a3d42, X1 + 0.2, 0.5, Z0 + 1), box(0.14, 0.14, 4.0, 0xd8352b, X1 + 0.2, 1.0, Z0 + 3.1));
  for (let k = 0; k < 4; k++) parts.push(box(0.15, 0.15, 0.5, 0xf4f3ee, X1 + 0.2, 1.0, Z0 + 1.4 + k * 1.0));
  parts.push(box(2.0, 2.4, 2.2, WHITE, X1 + 1.8, 1.2, Z0 + 1.2), soft(2.5, 0.16, 2.7, 0.06, 0x2f6fb0, X1 + 1.8, 2.5, Z0 + 1.2), box(0.06, 1.0, 1.4, 0x9fd0e4, X1 + 0.78, 1.5, Z0 + 1.2));
  // sign board on two posts
  parts.push(cyl(0.06, 0.06, 3.4, 0x3a3d42, X0 + 0.4, 1.7, Z0 + 0.4, 8), cyl(0.06, 0.06, 3.4, 0x3a3d42, X0 + 4.4, 1.7, Z0 + 0.4, 8), box(4.5, 1.1, 0.1, 0x1f5aa6, X0 + 2.4, 3.2, Z0 + 0.4));
  const sign = lettering(4.3, 1.0, 'BÃI GỬI XE', '#ffffff', '#1f5aa6');
  sign.position.set(X0 + 2.4, 3.2, Z0 + 0.46);
  g.add(sign);
  // low hedge round the lot and shade trees on the road side
  for (let x = X0; x <= X1; x += 1.6) bushes.push({ x, y: 0.05, z: Z1 + 0.7, s: 0.8, ry: x });
  for (let z = Z0 + 4; z <= Z1; z += 1.8) bushes.push({ x: X0 - 0.6, y: 0.05, z, s: 0.8, ry: z });
  g.add(instances(shrub(41, [0x4a9a2a, 0x62ad34]), leafMaterial, bushes));
  g.add(plant(shadeTree(71, [0x4a9a20, 0x62ad24]), [[X0 - 1.5, Z0 + 5], [X0 - 1.5, Z0 + 15], [X0 - 1.5, Z1 - 1], [X1 + 1.2, Z1 + 1]].map(([x, z], i) => ({ x, y: 0, z, s: 0.62, ry: i * 2 }))));
  g.add(mesh(merge(parts.map(clean))));
  // the motorbikes, nose out, three rows
  const rnd = rng(6161);
  [32, 38.5, 44].forEach((rz, r) => {
    for (let x = X0 + 1.6; x <= X1 - 1; x += 1.15) if (rnd() < 0.86) BD_BIKES.push({ x: BD.x + x, y: 0.08, z: BD.z + rz + 0.2, ry: Math.PI / 2 * (r % 2 ? -1 : 1) + (r === 1 ? Math.PI : 0), base: 0 });
  });
}

// a white two-deck cruise boat (the Saigon River sightseeing boats that leave from the Bạch Đằng piers), no operator lettering
function cruiseBoat() {
  const g = new THREE.Group();
  const hull = [], white = [], glassL = [], dark = [];
  const L = 28, W = 6.6;
  hull.push(box(W, 1.6, L, 0xf4f3ee, 0, 0.3, 0), box(W + 0.1, 0.4, L + 0.1, 0x2a3a52, 0, -0.6, 0), box(W + 0.12, 0.18, L, 0x2f6fb0, 0, 0.65, 0));
  const bow = box(W, 1.6, 6, 0xf4f3ee, 0, 0.3, 0); bow.rotateY(0).translate(0, 0, L / 2 + 1.6); hull.push(bow);
  const tip = cyl(0.1, W / 2, 6, 0xf4f3ee, 0, 0.3, L / 2 + 3.4, 4, Math.PI / 2, 0, Math.PI / 4); tip.scale(1, 1, 1); hull.push(tip);
  white.push(box(W - 0.8, 0.12, L - 3, 0xe9e3d3, 0, 1.15, -1));
  glassL.push(box(W - 0.8, 1.9, 17, 0x7fb4cc, 0, 2.1, -3), box(W - 2, 1.7, 11, 0x7fb4cc, 0, 4.4, -4));
  white.push(box(W - 0.5, 0.3, 17.4, 0xf4f3ee, 0, 3.15, -3), box(W - 1.7, 0.3, 11.4, 0xf4f3ee, 0, 5.4, -4), box(W - 1.6, 0.14, 11, 0xdedbd1, 0, 5.62, -4));
  for (const x of [-1, 1]) for (let z = -11; z <= 5; z += 2.8) white.push(box(0.12, 2.0, 0.12, 0xf4f3ee, x * (W / 2 - 0.4), 2.1, z));
  for (let z = -10; z <= -0.5; z += 3.2) for (const x of [-1, 1]) white.push(box(0.1, 1.7, 0.1, 0xf4f3ee, x * (W / 2 - 1.1), 4.5, z));
  dark.push(box(2.6, 1.0, 2.0, 0x2a2e34, 0, 4.1, 5.4), box(2.6, 0.2, 2.2, 0xcfd3d6, 0, 4.7, 5.4));
  white.push(cyl(0.05, 0.05, 3.4, 0xcfd3d6, 0, 7.2, -6, 6), box(1.6, 0.1, 0.6, 0xcfd3d6, 0, 6.4, -6));
  for (const z of [-12.5, 12.5]) hull.push(cyl(0.3, 0.3, 0.4, 0x8d959c, 0, 1.3, z, 8));
  g.add(mesh(merge([...hull, ...white, ...dark].map(clean))), new THREE.Mesh(merge(glassL.map(clean)), new THREE.MeshStandardMaterial({ color: 0x7fb4cc, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.45, depthWrite: false })));
  return g;
}

// pier no. 3 beside Bitexco: a gangway and a floating pontoon on the bank at (-312, 910), with a cruise boat alongside
function pier3(P = PIER3, small = false) {
  const g = new THREE.Group(), parts = [], plaza = [];
  plaza.push(box(16, 0.12, 34, 0xc6c3ba, -8, 0, 0), box(0.7, 0.3, 34, 0xc7bba3, 0.2, 0.15, 0));
  for (const z of [-15, 15]) rail(parts, [[0.1, 0.3, z], [0.1, 0.3, z * 0.12]]);
  const top = 0.4, foot = 13, drop = G - DOCK, run = foot - top;
  const ramp = box(Math.hypot(run, drop), 0.18, 2.8, STEEL, 0, 0, 0);
  ramp.rotateZ(-Math.atan2(drop, run)).translate((top + foot) / 2, (G + DOCK) / 2 - 0.1, 0);
  parts.push(ramp);
  for (const z of [-1.4, 1.4]) rail(parts, [[top, G + 0.3, z], [foot, DOCK, z], [17, DOCK, z]]);
  const L = 36, X0 = 13, X1 = 19, mid = (X0 + X1) / 2;
  parts.push(box(X1 - X0, 0.7, L, 0x3d444c, mid, DOCK - 0.45, 0), box(X1 - X0 + 0.1, 0.14, L + 0.1, 0xa9b0b6, mid, DOCK - 0.07, 0), box(0.45, 0.07, L, YELLOW, X1 - 0.25, DOCK + 0.04, 0));
  for (let z = -L / 2; z <= L / 2; z += 3.2) parts.push(box(X1 - X0, 0.02, 0.035, 0x838b92, mid, DOCK + 0.013, z));
  rail(parts, [[X0 - 0.1, DOCK, 1.4], [X0 - 0.1, DOCK, L / 2 - 0.2]]); rail(parts, [[X0 - 0.1, DOCK, -1.4], [X0 - 0.1, DOCK, -L / 2 + 0.2]]);
  for (let z = -L / 2 + 2; z <= L / 2 - 2; z += 4.5) { const tyre = new THREE.TorusGeometry(0.42, 0.16, 8, 18).rotateY(Math.PI / 2).translate(X1 + 0.02, DOCK - 0.45, z); tyre.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(tyre.attributes.position.count * 3).fill(0.02), 3)); parts.push(tyre, cyl(0.13, 0.16, 0.34, YELLOW, X1 - 0.8, DOCK + 0.19, z + 1.6, 10)); }
  for (const z of [-L / 2 - 1, L / 2 + 1]) parts.push(cyl(0.32, 0.32, 6, 0xd8d2c2, mid + 1, WATER + 1.4, z, 14), cyl(0.36, 0.36, 0.5, 0xd8352b, mid + 1, WATER + 4.5, z, 14));
  // a light white canopy over the waiting end
  for (const z of [-15, -9, -3]) for (const x of [X0 + 1.2, X1 - 1.5]) parts.push(cyl(0.07, 0.07, 2.8, WHITE, x, DOCK + 1.4, z, 10));
  parts.push(soft(5.0, 0.16, 14, 0.08, WHITE, mid - 0.2, DOCK + 2.9, -9), box(5.02, 0.26, 14.02, 0x2f6fb0, mid - 0.2, DOCK + 2.7, -9));
  g.add(mesh(merge(plaza.map(clean))), mesh(merge(parts.map(clean))));
  if (small) {   // the second wharf: a little ticket pavilion on the plaza and two small white sightseeing boats nosed in
    parts.push(box(7, 3.2, 5, 0xefece4, -6, 1.6, -9), box(7.6, 0.3, 5.6, 0x8a4a34, -6, 3.35, -9), box(6.8, 1.4, 0.1, 0x2f4452, -6, 1.8, -6.45), box(7.6, 0.3, 5.6, 0x8a4a34, -6, 3.35, -9));
    for (const z of [-12, 5]) { const b = cruiseBoat(); b.scale.setScalar(0.62); b.rotation.y = 0; b.position.set(X1 + 2.6, WATER, z); g.add(b); }
  } else {
    const boat = cruiseBoat();
    boat.position.set(X1 + 3.7, WATER, 4);
    g.add(boat);
  }
  g.position.set(P.x, 0, P.z);
  return g;
}

// Thủ Ngữ flagpole (French signal mast of 1865) where the Bến Nghé channel meets the river, OSM (-328, 952): a slim white mast
// with three yard-arms and a flag, on a round stone plinth with a paved ring and a low hedge
// the park beside the Majestic: a curving paved loop, a central lawn with a round flower bed, benches, lamps, shade trees and palms along the road edge
function majesticPark() {
  const g = new THREE.Group(), pave = [], kerb = [], seat = [], pole = [], lamp = [], bedSoil = [];
  const { x0, x1, z0, z1 } = MAJ, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hw = (x1 - x0) / 2, hd = (z1 - z0) / 2;
  const random = rng(77), bushes = [], flowers = [], trees = [], palms = [];
  // loop path (octagon-ish ring) and two cross paths
  const ring = [[-hw + 3, -hd + 6], [hw - 3, -hd + 6], [hw - 3, hd - 6], [-hw + 3, hd - 6], [-hw + 3, -hd + 6]];
  const seg = (a, b, w) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), ang = Math.atan2(dx, dz); pave.push(box(w, 0.08, l + w, 0xcfc8b6, cx + (a[0] + b[0]) / 2, 0.06, cz + (a[1] + b[1]) / 2, ang)); };
  for (let i = 0; i < 4; i++) seg(ring[i], ring[i + 1], 2.6);
  seg([-hw + 3, 0], [hw - 3, 0], 2.2); seg([0, -hd + 6], [0, hd - 6], 2.2);
  pave.push(cyl(5.4, 5.4, 0.09, 0xd9d2bf, cx, 0.06, cz, 32));
  kerb.push(cyl(3.6, 3.6, 0.3, 0xb9b2a0, cx, 0.2, cz, 28)); bedSoil.push(cyl(3.3, 3.3, 0.34, 0x5a3a24, cx, 0.2, cz, 28));
  for (let i = 0; i < 26; i++) { const a = random() * 6.28, r = Math.sqrt(random()) * 3; flowers.push({ x: cx + Math.cos(a) * r, y: 0.34, z: cz + Math.sin(a) * r, ry: a, s: 0.8 }); }
  for (const [px, pz] of [[0, -hd + 6], [hw - 3, 0], [0, hd - 6], [-hw + 3, 0]]) for (const o of [-1.9, 1.9]) {
    const x = cx + px + (px === 0 ? o : 0), z = cz + pz + (pz === 0 ? o : 0);
    seat.push(box(px === 0 ? 0.5 : 1.8, 0.1, px === 0 ? 1.8 : 0.5, 0x8a6a46, x, 0.5, z), box(px === 0 ? 0.5 : 1.8, 0.45, px === 0 ? 0.1 : 0.1, 0x6e7378, x, 0.25, z));
  }
  for (const [px, pz] of [[-hw + 1.7, -hd + 4.7], [hw - 1.7, -hd + 4.7], [hw - 1.7, hd - 4.7], [-hw + 1.7, hd - 4.7], [0, -hd + 4.7], [0, hd - 4.7]]) { const x = cx + px, z = cz + pz; pole.push(cyl(0.08, 0.12, 4, 0x2e4a3a, x, 2.1, z, 8), cyl(0.2, 0.2, 0.3, 0x2e4a3a, x, 0.2, z, 8)); lamp.push(ball(0.28, 0xfff2d0, x, 4.2, z, 1)); }
  for (let i = 0; i < 42; i++) { const x = cx + (random() - 0.5) * (hw * 2 - 2), z = cz + (random() - 0.5) * (hd * 2 - 2); if (Math.abs(x - cx) < 4.5 && Math.abs(z - cz) < 4.5) continue; if (Math.abs(x - cx) < 2 || Math.abs(z - cz) < 2) continue; (i % 7 === 0 ? bushes : trees).push({ x, y: 0.05, z, ry: random() * 6, s: 0.8 + random() * 0.4 }); }
  for (let t = z0 + 4; t < z1 - 2; t += 9) palms.push({ x: x0 + 1.2, y: 0.05, z: t, ry: t, s: 0.9 });
  g.add(mesh(merge(pave.map(clean))), mesh(merge(kerb.map(clean))), mesh(merge(bedSoil.map(clean))), mesh(merge(seat.map(clean))), mesh(merge(pole.map(clean))));
  g.add(new THREE.Mesh(merge(lamp.map(clean)), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xffe2a8, 1.6)));
  g.add(instances(flowerClump(81, 0xe8559b), leafMaterial, flowers), instances(shrub(82, [0x4a9a2a, 0x62ad34]), leafMaterial, bushes.map((b) => ({ ...b, s: b.s * 0.9 }))));
  g.add(plant(shadeTree(83, [0x4a9a20, 0x62ad24]), trees.map((t) => ({ ...t, s: t.s * 0.7 }))), plant(palm(84), palms));
  return g;
}

// the long riverside park at Bến Bạch Đằng: a winding paved path through a lawn, rows of palms, benches, lamps, flower strips and a small round shelter
function riversidePark() {
  const g = new THREE.Group(), pave = [], seat = [], pole = [], lamp = [], roof = [];
  const { x0, x1, z0, z1 } = BDP, cx = (x0 + x1) / 2, random = rng(91);
  const bushes = [], flowers = [], trees = [], palms = [];
  const px = (z) => cx + Math.sin((z - z0) / 9) * 2.2;
  for (let z = z0 + 1; z < z1 - 1; z += 1.5) { const a = Math.atan2(px(z + 1.5) - px(z), 1.5); pave.push(box(2.4, 0.08, 2.2, 0xcfc8b6, px(z), 0.06, z + 0.75, -a)); }
  for (let z = z0 + 6; z < z1 - 4; z += 14) {
    const x = px(z) + 1.9; seat.push(box(0.5, 0.08, 1.8, 0x9a7048, x, 0.5, z), box(0.1, 0.45, 1.8, 0x9a7048, x + 0.22, 0.78, z), box(0.5, 0.4, 0.1, 0x3a3f44, x, 0.25, z - 0.8), box(0.5, 0.4, 0.1, 0x3a3f44, x, 0.25, z + 0.8));
    const lx = px(z + 7) - 1.9; pole.push(cyl(0.08, 0.12, 4, 0x2e4a3a, lx, 2.1, z + 7, 8)); lamp.push(ball(0.28, 0xfff2d0, lx, 4.2, z + 7, 1));
  }
  const sz = (z0 + z1) / 2, sx = px(sz) - 4.2;                       // round shelter: six posts, a white conical roof
  pave.push(cyl(3.4, 3.4, 0.1, 0xd9d2bf, sx, 0.07, sz, 24)); roof.push(cyl(0.3, 3.7, 0.9, 0xf0ede4, sx, 3.5, sz, 12), cyl(3.7, 3.7, 0.12, 0x2f6fb0, sx, 3.0, sz, 12));
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; pole.push(cyl(0.1, 0.1, 3, 0xf4f3ee, sx + Math.cos(a) * 3.1, 1.55, sz + Math.sin(a) * 3.1, 8)); }
  for (let z = z0 + 2; z < z1 - 1; z += 6) { palms.push({ x: x0 + 1.5, y: 0.05, z, ry: z, s: 0.85 }); flowers.push({ x: px(z + 3) - 1.8, y: 0.05, z: z + 3, ry: z, s: 0.9 }, { x: px(z + 3) + 1.5, y: 0.05, z: z + 3.6, ry: z, s: 0.9 }); }
  for (let i = 0; i < 16; i++) { const z = z0 + 2 + random() * (z1 - z0 - 4), side = random() < 0.5 ? -1 : 1; (i % 3 ? trees : bushes).push({ x: px(z) + side * (4 + random() * 3), y: 0.05, z, ry: random() * 6, s: 0.7 + random() * 0.3 }); }
  g.add(mesh(merge(pave.map(clean))), mesh(merge(seat.map(clean))), mesh(merge(pole.map(clean))), mesh(merge(roof.map(clean))));
  g.add(new THREE.Mesh(merge(lamp.map(clean)), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xffe2a8, 1.6)));
  g.add(instances(flowerClump(85, 0xf2c230), leafMaterial, flowers), instances(shrub(86, [0x4a9a2a, 0x62ad34]), leafMaterial, bushes));
  g.add(plant(shadeTree(87, [0x4a9a20, 0x62ad24]), trees.map((t) => ({ ...t, s: t.s * 0.7 }))), plant(palm(88), palms));
  return g;
}

// the bank corner north of the station, from Street View: banks of yellow-flowering shrubs, a few palms, a grey utility pillar, black bollard lights, dark green double-globe lamps,
// a grey brick path with white dashes cutting across the lawn to the water, a rail seat, so the lawn is not bare
function cornerGarden() {
  const g = new THREE.Group(), stone = [], dark = [], lamp = [], glow = [], white = [];
  const random = rng(113), shrubs = [], yellow = [], palms = [], trees = [];
  const X0 = -300, X1 = -281, Z0 = 452, Z1 = 497;
  const pathZ = 474;
  const pv = new THREE.Mesh(new THREE.PlaneGeometry(Z1 - Z0 - 2, 2.8).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.95, map: canvasTexture(128, 32, (c, w, h) => { c.fillStyle = '#8e9093'; c.fillRect(0, 0, w, h); for (let x = 0; x < 8; x++) { c.fillStyle = x % 2 ? '#9a9c9f' : '#85878a'; c.fillRect(x * 16, 0, 15, h); } c.fillStyle = '#d4d4d0'; for (let x = 0; x < 4; x++) c.fillRect(8 + x * 32, 13, 14, 5); }) }));
  pv.material.map.repeat.set(1, 9); pv.position.set(-292, 0.09, (Z0 + Z1) / 2); g.add(pv);
  g.add(mesh(merge([box(X1 - X0 - 2, 0.1, Z1 - Z0 + 1, 0x69b238, (X0 + X1) / 2 - 1, 0.04, (Z0 + Z1) / 2)].map(clean))));
  // yellow-flowering hedge masses behind the path, and mixed shrubs on the lawn
  for (let i = 0; i < 38; i++) { const x = X0 + 6 + random() * (X1 - X0 - 14), z = pathZ + 3 + random() * 6; (random() < 0.55 ? yellow : shrubs).push({ x, y: 0.05, z, ry: random() * 6, s: 1.0 + random() * 0.7 }); }
  for (let i = 0; i < 26; i++) { const x = X0 + 4 + random() * (X1 - X0 - 12), z = pathZ - 3 - random() * 9; (random() < 0.4 ? yellow : shrubs).push({ x, y: 0.05, z, ry: random() * 6, s: 0.6 + random() * 0.5 }); }
  for (const [x, z] of [[-283.5, 462], [-283.5, 478], [-283.5, 490]]) palms.push({ x, y: 0.05, z, ry: x, s: 0.95 + random() * 0.2 });
  for (const [x, z] of [[-297.5, 482], [-297.5, 466], [-297.5, 454], [-297.5, 492]]) trees.push({ x, y: 0, z, ry: x, s: 0.62 });
  // grey utility pillar with its cabinet and louvres on top
  stone.push(box(1.6, 3.8, 1.6, 0x5f656c, -288, 1.9, 466), box(1.9, 0.3, 1.9, 0x4a4f56, -288, 3.95, 466), box(1.3, 0.9, 1.3, 0x80868d, -288, 4.55, 466), box(1.5, 0.12, 1.5, 0x4a4f56, -288, 5.05, 466));
  // black bollard lights along the path, double-globe lamps, a white rail seat
  for (let z = Z0 + 2; z < Z1 - 1; z += 6) dark.push(cyl(0.11, 0.11, 0.95, 0x20242a, -289.8, 0.55, z, 8));
  for (const [lx, lz] of [[-294, 459], [-294, 473], [-294, 487]]) { lamp.push(cyl(0.1, 0.15, 4.6, 0x2e4a3a, lx, 2.3, lz, 8), cyl(0.22, 0.22, 0.35, 0x2e4a3a, lx, 0.2, lz, 8), box(0.1, 0.08, 1.0, 0x2e4a3a, lx, 4.55, lz)); for (const o of [-0.5, 0.5]) glow.push(ball(0.26, 0xfff2d0, lx, 4.35, lz + o, 1)); }
  
  g.add(mesh(merge(stone.map(clean)), std({ roughness: 0.85 })), mesh(merge(dark.map(clean))), mesh(merge(lamp.map(clean))));
  g.add(new THREE.Mesh(merge(glow.map(clean)), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xffe2a8, 1.6)));
  g.add(instances(shrub(121, [0x3f8a2a, 0x58a522]), leafMaterial, shrubs), instances(shrub(122, [0x4a9a2a, 0xd9b81c, 0xf2c230]), leafMaterial, yellow), instances(flowerClump(123, 0xf2c230), leafMaterial, yellow.map((y) => ({ ...y, y: 0.7, s: y.s * 0.8 }))));
  g.add(plant(palm(124), palms), plant(shadeTree(125, [0x4a9a20, 0x62ad24]), trees));
  return g;
}

// north of the station (satellite): a surface car park with about thirty cars along the road side, a long hedge wall, and the big flat-roofed block over the water edge with a green roof
function northBlock() {
  const g = new THREE.Group(), asphalt = [], line = [], body = [], cab = [], wall = [], roof = [], hedge = [];
  const random = rng(207), cols = [0xe9e9e6, 0x2a2e34, 0xb7bcc2, 0x9c2a22, 0x2f4f7a, 0xd8d3c4, 0x4a4f55];
  asphalt.push(box(15, 0.08, 40, 0x4a4d52, -271, 0.05, 470));
  for (let z = 451.5; z <= 489.5; z += 2.6) line.push(box(5.4, 0.02, 0.1, 0xe9e9e6, -274, 0.1, z), box(5.4, 0.02, 0.1, 0xe9e9e6, -268, 0.1, z));
  for (const cx of [-275.2, -266.8]) for (let z = 452.8; z < 489; z += 2.6) if (random() < 0.86) { const c = cols[Math.floor(random() * cols.length)]; body.push(box(1.8, 0.7, 4.3, c, cx, 0.5, z), box(1.6, 0.14, 4.0, 0x20242a, cx, 0.17, z)); cab.push(box(1.5, 0.55, 2.2, 0x2b3a46, cx, 1.1, z - 0.15)); }
  hedge.push(box(1.8, 3.4, 50, 0x2f6a2a, -279, 1.7, 474), box(1.2, 0.5, 50, 0x3f8a32, -278.9, 3.45, 474));
  // the block: white walls, a dark glass band, a roof garden with a clipped hedge parapet, rooftop plant
  wall.push(box(19, 6, 27, 0xe7e3d8, -255.5, 3.0, 465), box(19.2, 1.5, 27.2, 0x2f4452, -255.5, 2.2, 465), box(19.4, 0.3, 27.4, 0xcfd3d6, -255.5, 6.1, 465));
  roof.push(box(18, 0.25, 26, 0x5a8f3a, -255.5, 6.4, 465), box(18, 0.7, 0.6, 0x2f6a2a, -255.5, 6.8, 452.2), box(18, 0.7, 0.6, 0x2f6a2a, -255.5, 6.8, 477.8), box(0.6, 0.7, 26, 0x2f6a2a, -264.2, 6.8, 465), box(0.6, 0.7, 26, 0x2f6a2a, -246.8, 6.8, 465), box(5, 2.2, 4, 0x9ea3a6, -258, 7.6, 462), box(2, 1.4, 2, 0x8d9296, -252, 7.2, 470));
  g.add(mesh(merge(asphalt.map(clean))), mesh(merge(line.map(clean))), mesh(merge(body.map(clean)), std({ roughness: 0.35, metalness: 0.4 })), mesh(merge(cab.map(clean)), std({ roughness: 0.1, metalness: 0.5 })), mesh(merge(wall.map(clean))), mesh(merge(roof.map(clean))), mesh(merge(hedge.map(clean)), std({ roughness: 1 })));
  return g;
}

function flagpole() {
  const g = new THREE.Group(), st = [], wh = [], red = [];
  st.push(cyl(7, 7.4, 0.35, 0xc9c3b4, 0, 0.17, 0, 28), cyl(5.2, 5.6, 0.5, 0x9fa39f, 0, 0.6, 0, 24), cyl(1.6, 2.0, 1.4, 0xd9d2c0, 0, 1.55, 0, 16));
  wh.push(cyl(0.22, 0.42, 30, 0xf4f3ee, 0, 17, 0, 12), cyl(0.12, 0.2, 8, 0xf4f3ee, 0, 35, 0, 10));
  for (const [y, w] of [[13, 7], [20, 5.4], [27, 4]]) wh.push(box(w, 0.2, 0.2, 0xf4f3ee, 0, y, 0), rod(v3(0, y - 3.2, 0), v3(w / 2, y, 0), 0.04, 0.04, 0xcfd3d6, 4), rod(v3(0, y - 3.2, 0), v3(-w / 2, y, 0), 0.04, 0.04, 0xcfd3d6, 4));
  red.push(box(0.05, 1.4, 2.2, 0xd8352b, 0, 38.2, 1.2), box(0.06, 0.5, 0.5, 0xf2c230, 0, 38.2, 1.2));
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; wh.push(cyl(0.12, 0.12, 0.9, 0xcfd3d6, Math.cos(a) * 5.6, 1.2, Math.sin(a) * 5.6, 6)); }
  g.add(mesh(merge([...st, ...wh, ...red].map(clean))));
  g.position.set(-311, 0, 952);
  return g;
}

export function bachDang(crowd) {
  const group = new THREE.Group();
  const land = new THREE.Group();
  land.position.set(BD.x, 0, BD.z);
  wharf(land); hall(land); dock(land); terrace(land); katinat(land); lot(land); gate(land);
  group.add(land);
  const boats = [-13, 12, 30].map((z) => {
    const b = riverTaxi({ docked: true });
    b.position.set(BD.x + 23.0, WATER, BD.z + z);
    b.updateMatrix();
    return b;
  });
  group.add(...boats, pier3(), pier3(PIER2, true), flagpole(), cornerGarden(), northBlock(), majesticPark(), riversidePark());
  // night light for pier 3 and the flagpole: pools on the pontoon and plaza, a glow along the cruise boat's glass, a lit plinth
  group.add(lightPools([...[-12, 0, 12].map((z) => ({ x: PIER3.x + 16, y: 0.2, z: PIER3.z + z, r: 7, halo: 0.5, hy: 3.2 })), { x: PIER3.x - 6, y: 0.3, z: PIER3.z, r: 12, halo: 0.45, hy: 4 }, { x: PIER3.x + 22.7, y: 1.4, z: PIER3.z + 4, r: 10, halo: 0.5, hy: 4.6 }, { x: -311, y: 0.6, z: 952, r: 9, halo: 0.5, hy: 5 }, ...[-12, 0, 12].map((z) => ({ x: PIER2.x + 16, y: 0.2, z: PIER2.z + z, r: 6, halo: 0.45, hy: 3.2 })), { x: PIER2.x - 6, y: 0.3, z: PIER2.z, r: 10, halo: 0.4, hy: 4 }], { power: 1, color: 0xffe0a8 }));
  group.add(lightPools([...[-24, -8, 8, 24].map((z) => ({ x: BD.x + 9.6, y: 0.2, z: BD.z + z, r: 7, halo: 0.5, hy: 4.6 })), { x: BD.x - 14, y: 0.3, z: BD.z + 5, r: 13, halo: 0.5, hy: 4.2 }, { x: BD.x - 14, y: 0.3, z: BD.z + 21, r: 8, halo: 0.5, hy: 6 }], { power: 0.55, color: 0xffd9a0 }));
  let seed = 7700;
  const stand = (lx, y, lz, face, extra) => {
    const [x, z] = bdAt(lx, lz), matrix = new THREE.Matrix4().makeRotationY(face).setPosition(x, y, z);
    crowd.add(lookFor(seed++, extra), () => ({ matrix, phase: seed }));
  };
  [[19, -20], [19.6, -18.4], [19, -6], [19.8, 2], [19.2, 4.4], [19.6, 18]].forEach(([x, z], i) => stand(x, DOCK, z, Math.PI / 2 + (i % 2 ? 0.4 : -0.2), { pose: i % 3 === 1 ? 'phone' : 'stand' }));
  [[-12, 2], [-10.8, 3.4], [-8, -5], [3, -14], [5, 8], [-3, 14]].forEach(([x, z], i) => stand(x, G + 0.12, z, i % 2 ? Math.PI / 2 : -Math.PI / 2, { pose: i % 3 === 2 ? 'phone' : 'stand' }));
  [[-2.4 - 0.7, -22], [-2.4 + 0.7, -22], [-2.4 - 0.7, -15.2], [-2.4 + 0.7, -8.4]].forEach(([x, z], i) => stand(x, G + 0.12, z, i % 2 ? Math.PI / 2 : -Math.PI / 2, { pose: 'sit', backpack: false, hat: null }));
  return group;
}
