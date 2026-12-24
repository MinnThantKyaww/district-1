// Bạch Đằng waterbus station (Ga tàu thủy Bạch Đằng, Tôn Đức Thắng, Bến Nghé) and the riverside places built with it.
// Reference: Google satellite + Street View (2018-2026) and the user's photos. The station, north to south: a surface car park and a big
// green-roofed block over the water (northBlock); a grass verge with a brick footpath, granite pillar and lamps between road and hedge
// (cornerGarden); the road gate: a two-tone clipped hedge wall, a long CURVED white arcade into its gap, a white guard booth with yellow trim;
// inside, a wide grey-paved wharf with tents, planters and flags, the open-front ticket hall (flat white roof, round columns, lantern ceiling),
// a small green-roofed pavilion, the Katinat-style café with its lawn and curving brick path, the parasol terrace on a deck, the motorbike lot;
// a thin 80 m pontoon with the yellow river taxis. No brand names, logos or phone numbers on any sign (generic wording only).
// Place: OSM "Cầu tàu số 1" at (-254, 522); the water edge is x about -253; the Trần Hưng Đạo statue stands across the road at (-327, 520).
// Local frame: origin on the quay edge at world (BD.x, BD.z); +x points at the river (east), +z runs south along the bank;
// the road-side hedge wall is at local x -26 (world -279).
import { friendship, onFriendship, RING } from './friendship.js';
import { beds, bench, coping } from './underBridge.js';
import { MAT } from './materials.js';
import * as THREE from 'three';
import { shopPane, shopMaterial } from './melinhsquare.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, box, cyl, rod, ball, merge, mesh, instances, canvasTexture, rng, paint, batch, festoon } from './kit.js';
import { soft, orb } from './shape3d.js';
import { shrub, shadeTree, palm, oilPalm, fanPalm, plant, leafMaterial, flowerClump } from './plants.js';
import { glowAtNight, boostAtNight } from './paint.js';
import { majesticPark, walkStreet, inMajPark, inWalkStreet } from './nguyenHue.js';
import { flowerTotem } from './flowerTotem.js';
import { riverTaxi } from './waterbus.js';
import { sedan, suv } from './cars.js';
import { lookFor } from './people.js';
import { flagQuay } from './flagQuay.js';
import { lightPools } from './glow.js';
import { grainGround, grain3d } from './textures.js';

// ---------------------------------------------------------------- shared constants and helpers
export const BD = { x: -253, z: 528 };      // OSM "Cầu tàu số 1" is at (-254, 522)
export const PIER2 = { x: -285, z: 742 };   // the second Bạch Đằng wharf, on the curve of the bank opposite the Majestic park (aerial photos)
export const PIER3 = { x: -312, z: 910 };   // OSM "Cầu tàu số 3" is at (-298, 910); the bank there is x -312
export const bdAt = (x, z) => [BD.x + x, BD.z + z];
export const BDP = { x0: -327, x1: -314, z0: 853, z1: 903 };   // Công viên Bến Bạch Đằng, OSM polygon (a strip behind the riverside walk)
const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
// mown lawn: the vertex colour carries the green, this near-white map adds soft patches and short blade strokes so it is not a flat slab
let grassCache;
const grassMat = () => grassCache ??= grainGround(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));   // the ground shader needs no uv (these pieces carry none, so the old grass picture never showed)
export const inBachDang = (x, z) => (x > -301 && x < -241 && z > 448 && z < 498) || (x > BDP.x0 - 1 && x < BDP.x1 && z > BDP.z0 && z < BDP.z1) || inMajPark(x, z) || inWalkStreet(x, z) || (x > BD.x - 27 && x < BD.x + 4 && z > BD.z - 30 && z < BD.z + 50) || (x > PIER3.x - 14 && x < PIER3.x + 4 && z > PIER3.z - 24 && z < PIER3.z + 24) || (x > PIER2.x - 14 && x < PIER2.x + 4 && z > PIER2.z - 24 && z < PIER2.z + 30);

const WATER = -2.5, G = 0.0, DOCK = -1.5;                     // river surface, quay level, pontoon deck
const WHITE = 0xf4f3ee, STEEL = 0x8d959c, DARK = 0x2a2e34, SLAB = 0xc9c6bd, YELLOW = 0xe3ad2c;
const clean = (p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; };
const LAMP_GREEN = 0x2e4a3a;
const warmGlow = () => glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xffe2a8, 1.6);
// glows at night in each part's own vertex colour (lanterns keep their orange, red and pink)
const tintedGlow = (strength) => {
  const m = glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), 0xffffff, strength);
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor.rgb;'); };
  return m;
};
// the dark-green double-globe street lamp used all round the station
function globeLamp(pole, glow, x, z) {
  pole.push(cyl(0.1, 0.15, 4.6, LAMP_GREEN, x, 2.3, z, 8), cyl(0.22, 0.22, 0.35, LAMP_GREEN, x, 0.2, z, 8), box(0.1, 0.08, 1.0, LAMP_GREEN, x, 4.55, z));
  for (const o of [-0.5, 0.5]) glow.push(ball(0.26, 0xfff2d0, x, 4.35, z + o, 1));
}
// a black rubber tyre fender hung on a pontoon side
function tyre(x, y, z) {
  const t = new THREE.TorusGeometry(0.42, 0.16, 6, 12).rotateY(Math.PI / 2).translate(x, y, z);
  t.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(t.attributes.position.count * 3).fill(0.02), 3));
  return t;
}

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

// ---------------------------------------------------------------- wharf, ticket hall, pontoon and boats

// the wharf: paved plaza on the land, then the platform on piles with the yellow fascia, planters, flags, tents and parasols
function wharf(g) {
  const parts = [], bushes = [], bulbs = [], tentTop = [];
  parts.push(box(25, 0.1, 52, 0xc6c3ba, -12.5, G + 0.0, 0), box(12, 0.55, 52, 0xcfcbc0, 6, G - 0.22, 0));
  for (let x = -24; x <= 12; x += 2.4) parts.push(box(0.05, 0.02, 52, 0xa9a69c, x, G + 0.056, 0));
  for (let z = -26; z <= 26; z += 2.4) parts.push(box(37, 0.02, 0.05, 0xa9a69c, -6.5, G + 0.057, z));
  parts.push(box(0.14, 0.62, 52.1, YELLOW, 12.03, G - 0.22, 0), box(0.2, 0.08, 52.2, 0xf1c452, 12.0, G + 0.1, 0));    // the yellow fascia and its cap
  for (const x of [2, 10]) for (let z = -24; z <= 24; z += 6) parts.push(cyl(0.34, 0.34, 2.4, 0x59595b, x, WATER + 1.2, z, 12));
  rail(parts, [[11.8, G + 0.05, -26], [11.8, G + 0.05, -1.8]]);
  rail(parts, [[11.8, G + 0.05, 1.8], [11.8, G + 0.05, 26]]);
  rail(parts, [[0.05, G + 0.05, -26], [11.8, G + 0.05, -26]]);
  parts.push(box(15.8, 0.015, 2.4, 0x4e9a5c, 3.9, G + 0.067, 0));                                  // the green carpet path from the hall to the gangway
  // a darker stone border round the platform and small diamonds where the joints cross, so the wide floor is not one plain sheet
  for (const x of [10.7, -23.6]) parts.push(box(1.0, 0.012, 50, 0x9c9688, x, G + 0.061, 0));
  for (const z of [-24.9, 24.9]) parts.push(box(33.2, 0.012, 1.0, 0x9c9688, -6.45, G + 0.0605, z));
  for (let i = 0; i < 6; i++) for (let k = 0; k < 9; k++) { const x = -19.2 + i * 4.8, z = -21.2 + k * 4.8; if (Math.abs(z) > 1.8) parts.push(box(0.62, 0.012, 0.62, (i + k) % 2 ? 0xb07a5c : 0x8f897c, x, G + 0.066, z, Math.PI / 4)); }
  { // long stone planters with timber seats on both sides, facing the river (my own design); clear of the gangway and the rail
    const seat = [], green = [], bloom = [];
    for (const z of [-15.6, 8.6, 17.8]) {
      parts.push(box(1.1, 0.62, 6, 0xd9d1c1, 7.2, G + 0.33, z), box(1.2, 0.07, 6.1, 0xebe5d8, 7.2, G + 0.66, z), box(0.86, 0.03, 5.8, 0x4a3b2c, 7.2, G + 0.7, z));
      for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) seat.push(box(0.13, 0.05, 5.6, k % 2 ? 0xa87545 : 0x966539, 7.2 + s * (0.66 + k * 0.15), G + 0.47, z)); for (const o of [-2.4, 0, 2.4]) parts.push(box(0.46, 0.07, 0.08, 0x34383c, 7.2 + s * 0.78, G + 0.41, z + o), box(0.07, 0.4, 0.08, 0x34383c, 7.2 + s * 0.92, G + 0.22, z + o)); }
      for (let o = -2.6; o <= 2.61; o += 0.65) { green.push({ x: 7.2, y: G + 0.68, z: z + o, ry: o * 5, s: 0.42 }); for (const s of [-0.3, 0.3]) bloom.push({ x: 7.2 + s, y: G + 0.68, z: z + o + 0.3, ry: o * 3, s: 0.55 }); }
    }
    g.add(mesh(merge(seat.map(clean)), std({ roughness: 0.75 })), instances(shrub(131, [0x2f6d24, 0x4a8c30]), leafMaterial, green, false), instances(flowerClump(132, 0xef6a50), leafMaterial, bloom, false));
  }
  // round planters with a shrub bed and a tall flag pole each, along the hall front (none south of z 12: the café and its bonsai bowl stand there)
  const flags = [0x2f6fb0, 0xf2b630, 0xd8352b];
  [[-5.5, -20], [-5.5, -9.5], [-5.5, 9.5]].forEach(([x, z], i) => {
    parts.push(cyl(1.75, 1.85, 0.55, 0x3a3d42, x, 0.3, z, 28), cyl(1.58, 1.58, 0.1, 0x4a3b2c, x, 0.58, z, 24));
    bushes.push({ x, y: 0.6, z: z - 0.5, s: 1.25, ry: z }, { x: x + 0.6, y: 0.6, z: z + 0.5, s: 1.0, ry: z * 2 });
    parts.push(cyl(0.05, 0.07, 7.2, 0xcfd3d6, x - 0.4, 3.9, z + 0.6, 8), box(0.04, 0.9, 1.4, flags[i], x - 0.4, 6.7, z + 1.3));
  });
  // white tents and a row of white parasols with round tables on the north side
  for (const [x, z] of [[-15.5, -21], [-15.5, -11.5], [-8.5, -16]]) {
    for (const [dx, dz] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) parts.push(cyl(0.05, 0.05, 2.7, 0xcfd3d6, x + dx, 1.4, z + dz, 6));
    tentTop.push(cyl(0.02, 3.5, 1.6, 0xf6f5f0, x, 3.5, z, 4, 0, 0, Math.PI / 4), cyl(3.4, 3.4, 0.05, 0xe3e1da, x, 2.74, z, 4, 0, 0, Math.PI / 4));
    // a valance skirt under the eaves with a grey hem, like a real pagoda event tent (a guess: no photo of these tents was reachable)
    for (const s of [-1, 1]) {
      tentTop.push(box(4.95, 0.34, 0.03, 0xf3f2ec, x, 2.53, z + s * 2.46), box(0.03, 0.34, 4.95, 0xf3f2ec, x + s * 2.46, 2.53, z));
      parts.push(box(4.97, 0.05, 0.04, 0x9aa3ab, x, 2.37, z + s * 2.47), box(0.04, 0.05, 4.97, 0x9aa3ab, x + s * 2.47, 2.37, z));
    }
    parts.push(cyl(0.03, 0.03, 0.5, 0xcfd3d6, x, 4.5, z, 6), ball(0.07, 0xcfd3d6, x, 4.78, z));   // the finial
  }
  for (let z = -25; z <= -2; z += 3.4) {
    parts.push(cyl(0.04, 0.04, 2.3, 0xcfd3d6, -2.4, 1.2, z, 6), cyl(0.55, 0.55, 0.06, 0xf4f4f0, -2.4, 0.76, z, 14));
    tentTop.push(cyl(0.02, 1.35, 0.55, 0xf6f5f0, -2.4, 2.4, z, 14));
    for (const dz of [-0.75, 0.75]) parts.push(cyl(0.2, 0.2, 0.46, 0xc9ced3, -2.4, 0.3, z + dz, 8));
  }
  // lamps
  for (const z of [-24, -8, 8, 24]) { parts.push(cyl(0.07, 0.11, 4.4, DARK, 10.8, 2.3, z, 10), rod(v3(10.8, 4.4, z), v3(10.0, 4.6, z), 0.05, 0.05, DARK, 8)); bulbs.push(orb(0.22, 0.14, 0.22, 0xfff3cf, 9.95, 4.55, z, 14)); }
  const palms = [];
  [[-24, -26]].forEach(([x, z], i) => palms.push({ x, y: G, z, s: 0.5 + (i % 3) * 0.06, ry: i * 2 }));
  g.add(plant(palm(31), palms));
  g.add(instances(shrub(33, [0x58a522, 0x6cb424]), leafMaterial, bushes));
  // beauty pass (2026-12-21, prettier than the real deck): magenta bougainvillea and white blooms round the three flag planters, frangipani
  // in pale stone bowls along the land side (clear of the gate at z -24..-16 and the hall from z 10), and warm string lights from tent
  // peak to tent peak and out to the flag poles and the river lamps. The strings and the frangipani are not on Street View: they are added.
  const magenta = [], cream = [], frang = [], cables = [], beads = [];
  for (const [x, z] of [[-5.5, -20], [-5.5, -9.5], [-5.5, 9.5]]) for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + z;
    (i % 3 === 2 ? cream : magenta).push({ x: x + Math.cos(a) * 1.28, y: 0.6, z: z + Math.sin(a) * 1.28, s: 0.85 + (i % 2) * 0.15, ry: a });
  }
  for (const z of [-10, -2, 6]) {
    parts.push(cyl(1.05, 0.82, 0.62, 0xdcd5c6, -21.5, 0.31, z, 28), cyl(1.1, 1.1, 0.07, 0xeee7d8, -21.5, 0.62, z, 28), cyl(0.95, 0.95, 0.05, 0x4a3b2c, -21.5, 0.64, z, 24));
    frang.push({ x: -21.5, y: 0.64, z, s: 0.5, ry: z });
    for (let i = 0; i < 4; i++) cream.push({ x: -21.5 + Math.cos(i * 1.6 + z) * 0.7, y: 0.64, z: z + Math.sin(i * 1.6 + z) * 0.7, s: 0.7, ry: i });
  }
  const peak = (x, z) => v3(x, 4.62, z), flagTop = (z) => v3(-5.9, 4.9, z + 0.6), river = (z) => v3(10.8, 4.35, z);
  for (const [a, b, sag] of [[peak(-15.5, -21), peak(-8.5, -16), 0.35], [peak(-8.5, -16), peak(-15.5, -11.5), 0.35],
    [peak(-8.5, -16), flagTop(-20), 0.25], [peak(-8.5, -16), flagTop(-9.5), 0.3], [flagTop(-20), river(-24), 0.6], [flagTop(-9.5), river(-8), 0.6]]) festoon(cables, beads, a, b, sag);
  g.add(plant(shadeTree(613, [0x5a9a28, 0x76aa2c], [0xfff4e2, 0xf6cf5e]), frang, false));
  g.add(instances(flowerClump(621, 0xd0287a), leafMaterial, magenta), instances(flowerClump(622, 0xfaf3e6), leafMaterial, cream));
  g.add(mesh(merge(cables), undefined, false));
  g.add(instances(new THREE.IcosahedronGeometry(0.055, 1), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff1d2, roughness: 0.35 }), 0xffc777, 1.6), beads, false));
  g.add(lightPools([{ x: -9, y: 0.06, z: -16, r: 9, halo: 0 }, { x: 2, y: 0.06, z: -14, r: 7, halo: 0 }], { power: 0.35, color: 0xffd9a0, falloff: 1.5 }));
  g.add(mesh(merge(parts.map(clean))));
  g.add(new THREE.Mesh(merge(tentTop.map(clean)), new THREE.MeshStandardMaterial({ color: 0xf1f0ea, roughness: 0.8, side: THREE.DoubleSide, vertexColors: true })));
  g.add(new THREE.Mesh(merge(bulbs), new THREE.MeshStandardMaterial({ color: 0xfff3cf, emissive: 0xffd98a, emissiveIntensity: 0.6 })));
}

// the ticket hall (Street View, Feb 2026, from the platform): an OPEN-FRONT pavilion facing the river, a flat white roof with a wide deep soffit
// on round white columns, a lit fascia with the name, paper lanterns in orange, red and pink under the ceiling, strings of small warm lights along
// the beams, teal-and-yellow ticket counters set back against a glazed back wall, queue stanchions with blue tape, kiosks and brochure racks,
// granite paving. South of it the small green-roofed pavilion (satellite).
const HALL = { x0: -25, x1: -13, z0: 10, z1: 26, h: 4.6 };   // north of the open forecourt; Katinat and its lawn face the road across it (Street View)   // satellite: the long flat-roofed block stands 10 m off the open forecourt, west face about 1 m inside the old road line
function hall(g) {
  const parts = [], glass = [], glow = [];
  const { x0: X0, x1: X1, z0: Z0, z1: Z1, h: RY } = HALL, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, W = X1 - X0, D = Z1 - Z0;
  // granite floor with a joint grid
  parts.push(box(W + 1.6, 0.14, D + 1.2, 0xbab8b1, cx + 0.6, G + 0.05, cz));
  for (let x = X0 + 1.5; x < X1 + 1.2; x += 1.5) parts.push(box(0.04, 0.02, D + 1.2, 0x9c9a94, x, G + 0.13, cz));
  for (let z = Z0 - 0.4; z < Z1 + 0.8; z += 1.5) parts.push(box(W + 1.6, 0.02, 0.04, 0x9c9a94, cx + 0.6, G + 0.13, z));
  // inlaid walkway: a dark granite band down the middle of the hall with a pale border, and a brass line at its edges
  parts.push(box(2.6, 0.02, D - 0.6, 0x8d9094, cx + 0.8, G + 0.14, cz), box(0.1, 0.022, D - 0.6, 0xc9a24a, cx - 0.55, G + 0.145, cz), box(0.1, 0.022, D - 0.6, 0xc9a24a, cx + 2.15, G + 0.145, cz));
  // round white columns: front row on the river side, back row along the glazed wall
  for (let z = Z0; z <= Z1 + 0.01; z += D / 4) for (const x of [X0 + 0.35, X1 - 0.3]) parts.push(cyl(0.22, 0.22, RY, WHITE, x, RY / 2, z, 12));
  for (let z = Z0; z <= Z1 + 0.01; z += D / 4) for (const x of [X0 + 0.35, X1 - 0.3]) parts.push(box(0.62, 0.22, 0.62, 0xe9e7e0, x, 0.22, z), cyl(0.3, 0.3, 0.06, 0xd8d6cf, x, 0.36, z, 14), cyl(0.27, 0.27, 0.1, 0xe9e7e0, x, RY - 0.12, z, 14), box(0.6, 0.14, 0.6, 0xe9e7e0, x, RY - 0.04, z), cyl(0.235, 0.235, 0.03, 0xb7bcc0, x, 1.15, z, 14));   // plinth, base moulding, capital and a steel band on every column
  // flat roof: thick slab with a deep overhang to the front (the soffit), fascia band all round
  parts.push(box(W + 2.6, 0.45, D + 1.8, WHITE, cx + 0.9, RY + 0.22, cz));
  parts.push(box(0.35, 1.2, D + 1.9, WHITE, X1 + 2.35, RY + 0.15, cz), box(W + 2.7, 0.75, 0.3, WHITE, cx + 0.9, RY + 0.3, Z0 - 0.95), box(W + 2.7, 0.75, 0.3, WHITE, cx + 0.9, RY + 0.3, Z1 + 0.95), box(0.3, 0.75, D + 1.9, WHITE, X0 - 0.45, RY + 0.3, cz));
  for (let z = Z0 + D / 4; z < Z1; z += D / 4) parts.push(box(W + 2.2, 0.3, 0.25, 0xe9e7e0, cx + 0.9, RY - 0.13, z));      // beams under the soffit
  // glazed back wall (road side) and a short glazed return on the north side, white mullions
  glass.push(box(0.08, RY - 0.1, 2.6, 0x9fc4cf, X0 + 0.1, RY / 2, Z1 - 1.3), box(4.2, RY - 0.1, 0.08, 0x9fc4cf, X0 + 2.2, RY / 2, Z0 + 0.1));
  // Street View: the road side is open, so the counters show from the forecourt; a dark slanted blade panel stands at the north end
  parts.push(box(0.3, RY - 0.2, 3.2, 0x4b4e53, X0 + 0.1, RY / 2, Z0 + 1.7, 0, 0, 0), box(0.08, RY - 0.4, 0.5, 0x7a7d82, X0 - 0.1, RY / 2 - 0.1, Z0 + 3.5, 0, 0, 0));
  for (const z of [Z1 - 2.6, Z1]) parts.push(box(0.1, RY, 0.1, WHITE, X0 + 0.12, RY / 2, z));
  // teal-and-yellow ticket counters set back against the glass, queue stanchions with blue tape in front
  for (const z of [Z0 + 4.6, Z0 + 11.4]) {
    parts.push(box(1.1, 1.05, 4.2, 0x1f8a8c, X0 + 2.2, 0.6, z), box(1.2, 0.08, 4.4, 0xf2c230, X0 + 2.2, 1.17, z), box(0.04, 0.22, 4.2, 0xf2c230, X0 + 2.77, 0.95, z));
    // ticket counter detail: dark kick plinth, recessed front panels with brass handles, a glass screen with window slots, a monitor, a number plate and a pendant lamp over each window
    parts.push(box(1.0, 0.12, 4.1, 0x16373a, X0 + 2.28, 0.18, z));
    for (let k = -1; k <= 1; k++) parts.push(box(0.03, 0.62, 1.1, 0x167678, X0 + 2.78, 0.62, z + k * 1.3), box(0.02, 0.04, 0.4, 0xc9a24a, X0 + 2.8, 0.72, z + k * 1.3));
    glass.push(box(0.04, 0.8, 4.2, 0xa9d3dc, X0 + 1.8, 1.62, z));
    for (let k = -1; k <= 1; k++) parts.push(box(0.1, 0.9, 0.08, 0x2a2d30, X0 + 1.8, 1.6, z + k * 1.4 - 0.7), box(0.12, 0.05, 0.9, 0x2a2d30, X0 + 1.8, 1.24, z + k * 1.4), box(0.36, 0.24, 0.04, 0x1d2024, X0 + 2.0, 1.42, z + k * 1.4 + 0.5, 0.2), box(0.04, 0.16, 0.4, 0x25282c, X0 + 2.0, 1.28, z + k * 1.4 + 0.5), box(0.5, 0.18, 0.03, 0xf6f5f0, X0 + 2.8, 2.35, z + k * 1.4), box(0.02, 0.18, 0.05, 0x2f6fb0, X0 + 2.82, 2.35, z + k * 1.4 - 0.2));
    for (let k = -1; k <= 1; k++) { parts.push(cyl(0.012, 0.012, 0.9, 0x3a3326, X0 + 2.5, RY - 0.55, z + k * 1.4, 4)); glow.push(orb(0.17, 0.12, 0.17, 0xfff0cc, X0 + 2.5, RY - 1.05, z + k * 1.4, 12)); }
    for (const dz of [-1.3, 1.3]) {
      for (let k = 0; k < 3; k++) parts.push(cyl(0.04, 0.04, 0.95, 0xcfd3d6, X0 + 4 + k * 1.8, 0.6, z + dz, 6), cyl(0.16, 0.16, 0.04, 0x3a3d42, X0 + 4 + k * 1.8, 0.14, z + dz, 10));
      parts.push(box(3.6, 0.06, 0.02, 0x2f6fb0, X0 + 5.8, 0.98, z + dz));
    }
  }
  // free-standing kiosks and brochure racks
  for (const z of [Z0 + 1.4, Z1 - 1.4]) {
    // information totem: rounded charcoal body on a plinth, lit blue screen with a bezel, a map panel, a header cap with a warm glow strip
    parts.push(box(0.7, 0.1, 0.6, 0x2a2d30, X1 - 2.6, 0.17, z), soft(0.5, 1.5, 0.4, 0.05, 0x3a3d42, X1 - 2.6, 0.95, z), box(0.05, 0.84, 0.46, 0x1d2024, X1 - 2.33, 1.35, z), box(0.02, 0.76, 0.38, 0x5aa9d6, X1 - 2.31, 1.35, z), box(0.03, 0.3, 0.34, 0xf6f5f0, X1 - 2.34, 0.72, z), box(0.04, 0.04, 0.34, 0x2f6fb0, X1 - 2.35, 0.84, z), soft(0.56, 0.1, 0.46, 0.03, 0x25282c, X1 - 2.6, 1.74, z));
    glow.push(box(0.02, 0.05, 0.3, 0xfff0cc, X1 - 2.32, 1.68, z));
    // brochure rack: pale steel frame on feet, four slanted pockets full of coloured leaflets, a header board
    parts.push(box(0.46, 0.06, 1.04, 0x8d9296, X1 - 4.2, 0.15, z), box(0.4, 1.5, 0.05, 0xd9d9d6, X1 - 4.2, 0.92, z - 0.5), box(0.4, 1.5, 0.05, 0xd9d9d6, X1 - 4.2, 0.92, z + 0.5), box(0.06, 1.3, 1.0, 0xcfd3d6, X1 - 4.38, 0.82, z), box(0.5, 0.16, 1.1, 0xd8732b, X1 - 4.2, 1.72, z));
    for (let k = 0; k < 4; k++) { const y = 0.45 + k * 0.32; parts.push(box(0.04, 0.2, 0.92, 0xe9e7e0, X1 - 4.0, y, z, 0, 0, -0.35), box(0.12, 0.04, 0.92, 0xb7bcc0, X1 - 4.02, y - 0.1, z)); for (let j = 0; j < 4; j++) parts.push(box(0.03, 0.17, 0.18, [0xd8732b, 0x2f8ac0, 0xe8c030, 0x4aa46a][(j + k) % 4], X1 - 3.97, y + 0.04, z - 0.33 + j * 0.22, 0, 0, -0.35)); }
  }
  // waiting benches near the open front
  for (const z of [Z0 + 2.6, Z0 + 8.0, Z0 + 13.4]) {
    for (let k = 0; k < 4; k++) parts.push(soft(0.12, 0.05, 2.6, 0.015, k % 2 ? 0xb98452 : 0xc4905a, X1 - 1.15 + k * 0.14, 0.52, z));           // seat slats
    for (let k = 0; k < 3; k++) parts.push(soft(0.04, 0.14, 2.6, 0.012, k % 2 ? 0xb98452 : 0xc4905a, X1 - 1.75, 0.72 + k * 0.17, z, 0, 0, 0.12));     // back slats, leaning back
    for (const dz of [-1.2, 1.2]) parts.push(box(0.62, 0.05, 0.07, DARK, X1 - 1.4, 0.46, z + dz), box(0.06, 0.46, 0.07, DARK, X1 - 1.14, 0.25, z + dz), box(0.06, 0.46, 0.07, DARK, X1 - 1.7, 0.25, z + dz), box(0.06, 0.62, 0.07, DARK, X1 - 1.75, 0.8, z + dz, 0, 0, 0.12), box(0.45, 0.05, 0.07, DARK, X1 - 1.42, 0.78, z + dz), cyl(0.15, 0.15, 0.02, 0x4a4e53, X1 - 1.14, 0.03 + G, z + dz, 8));  // steel legs, arm rails and feet
  }
  // paper lanterns under the ceiling, hung at a few heights, and strings of small warm lights along the beams
  const rnd = rng(919), LANTERN = [0xf28a2e, 0xd8352b, 0xef6f9a, 0xf2b630, 0x1f8a8c, 0x2f6fb0];
  for (let x = X0 + 1.4; x < X1 + 1.8; x += 1.45) for (let z = Z0 + 0.8; z < Z1 - 0.4; z += 1.55) {
    const y = RY - 0.8 - rnd() * 0.55, c = LANTERN[Math.floor(rnd() * LANTERN.length)], sc = 0.85 + rnd() * 0.3;
    glow.push(orb(0.21 * sc, 0.27 * sc, 0.21 * sc, c, x, y, z, 14), cyl(0.012, 0.012, 0.6, 0x3a3326, x, y + 0.5, z, 4), cyl(0.09 * sc, 0.09 * sc, 0.035, 0xc9a24a, x, y + 0.27 * sc, z, 10), cyl(0.07 * sc, 0.07 * sc, 0.035, 0xc9a24a, x, y - 0.27 * sc, z, 10), cyl(0.008, 0.008, 0.2, 0xc9a24a, x, y - 0.4 * sc, z, 4), ball(0.025, 0xc9a24a, x, y - 0.5 * sc, z, 0));
    for (const ry2 of [-0.12, 0.12]) glow.push(orb(0.215 * sc, 0.012, 0.215 * sc, 0x5a2a1a, x, y + ry2 * sc * 1.6, z, 14));   // dark ribs
  }
  for (let z = Z0 + D / 4; z < Z1; z += D / 4) for (let x = X0 + 0.6; x < X1 + 2.2; x += 1.0) glow.push(ball(0.05, 0xffe9b8, x, RY - 0.3 - 0.08 * Math.sin((x - X0) * 1.3) ** 2, z, 0));
  // recessed light panels in the soffit between the beams
  for (let z = Z0 + D / 8; z < Z1; z += D / 4) for (const x of [X0 + 3.0, cx + 0.9, X1 - 1.4]) glow.push(box(1.6, 0.03, 0.9, 0xfff3d6, x, RY - 0.27, z));
  // the name on the lit river-side fascia (generic wording only)
  const sign = lettering(13, 0.95, 'Bến tàu BẠCH ĐẰNG', '#1f4f8a', '#f6f5f0');
  sign.position.set(X1 + 2.54, RY + 0.15, cz); sign.rotation.y = Math.PI / 2;
  boostAtNight(sign.material, 0.12, 0.2);
  g.add(sign);
  // the same name standing on the roof, facing the road (Street View, both ends of the forecourt)
  const roadSign = lettering(10, 1.3, 'Bến tàu BẠCH ĐẰNG', '#27558f', null); 
  roadSign.position.set(X0 + 0.4, RY + 1.35, cz); roadSign.rotation.y = -Math.PI / 2;
  g.add(roadSign);
  { const rb = lettering(10, 1.3, 'Bến tàu BẠCH ĐẰNG', '#27558f', null); rb.position.set(X0 + 0.46, RY + 1.35, cz); rb.rotation.y = Math.PI / 2; g.add(rb); }
  // the standing-letter frame, the big warm-orange globe at its south end, the flagpole with its flag and red-and-yellow bunting along the roofline (reference photo)
  for (let z = cz - 4.6; z <= cz + 4.7; z += 2.3) parts.push(box(0.08, 0.7, 0.08, WHITE, X0 + 0.4, RY + 0.85, z));
  parts.push(box(0.1, 0.1, 10.2, WHITE, X0 + 0.4, RY + 0.78, cz));
  parts.push(cyl(0.05, 0.08, 9.5, 0xe8e8e4, X0 - 0.7, 4.75, Z0 + 0.8, 8), ball(0.12, 0xd9b24a, X0 - 0.7, 9.6, Z0 + 0.8, 1), cyl(0.09, 0.09, 0.1, 0xd9b24a, X0 - 0.7, 9.45, Z0 + 0.8, 10), box(0.03, 0.05, 1.5, 0xd9d6cc, X0 - 0.7, 9.0, Z0 + 1.55));
  { // the national flag, waving: red field with a gold five-point star, cloth rippling more towards the free end
    const ft = canvasTexture(384, 256, (c) => { c.fillStyle = '#da251d'; c.fillRect(0, 0, 384, 256); c.fillStyle = '#ffff00'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 36 : 92, an = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(192 + Math.cos(an) * r, 132 + Math.sin(an) * r); } c.closePath(); c.fill(); });
    const fg = new THREE.PlaneGeometry(1.9, 1.2, 24, 8), fp = fg.attributes.position;
    for (let i = 0; i < fp.count; i++) { const u = (0.95 - fp.getX(i)) / 1.9; fp.setZ(i, Math.sin(u * 9 - fp.getY(i) * 1.2) * 0.16 * u); }
    fg.computeVertexNormals();
    const flag = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: ft, roughness: 0.85, side: THREE.DoubleSide }));
    flag.position.set(X0 - 0.7, 8.95, Z0 + 1.75); flag.rotation.y = Math.PI / 2; g.add(flag);
  }
  for (let z = Z0 - 0.6; z < 34.6; z += 0.42) { const sag = Math.sin(((z - Z0) % 6) / 6 * Math.PI) * 0.35; parts.push(cyl(0.13, 0.13, 0.015, 0xd8251d, X0 - 1.05, RY - 0.14 - sag, z, 3, Math.PI / 2, Math.PI / 2), box(0.01, 0.045, 0.045, 0xf6d02a, X0 - 1.065, RY - 0.11 - sag, z, 0, Math.PI / 4)); }
  // boarding gates: a pair of steel-and-white pedestals per lane with a card reader, a lit green arrow, and glass flap doors between them
  for (const z of [Z0 + 7.6, Z0 + 12.4]) for (const dz of [-0.55, 0.55]) {
    parts.push(box(0.4, 0.08, 0.9, 0x6f777c, X0 + 4.3, 0.17, z + dz), soft(0.34, 1.0, 0.8, 0.04, 0xe9e9e6, X0 + 4.3, 0.68, z + dz), box(0.36, 0.05, 0.84, 0xb7bcc0, X0 + 4.3, 1.2, z + dz), box(0.2, 0.2, 0.04, 0x25282c, X0 + 4.2, 1.34, z + dz - 0.3, 0.3), box(0.04, 0.18, 0.22, 0x2f6fb0, X0 + 4.12, 0.95, z + dz), box(0.02, 0.5, 0.5, 0x2a6f8a, X0 + 4.12, 0.55, z + dz));
    glow.push(box(0.03, 0.05, 0.2, 0x58d68d, X0 + 4.13, 1.23, z + dz), box(0.02, 0.1, 0.1, 0xf6f5f0, X0 + 4.12, 0.95, z + dz));
  }
  for (const z of [Z0 + 7.6, Z0 + 12.4]) glass.push(box(0.03, 0.8, 0.9, 0xa9d3dc, X0 + 4.3, 0.85, z));
  for (const z of [Z0 + 7.6, Z0 + 12.4]) parts.push(box(0.3, 0.3, 0.02, 0xf6f5f0, X0 + 4.3, 1.9, z - 0.8, 0), box(0.28, 0.05, 0.03, 0x2f6fb0, X0 + 4.3, 1.9, z - 0.8));
  // roof plant on the flat white roof: air-conditioner condensers with fans, a hatch, vent stacks and a cable tray (the roof was an empty slab)
  for (const [ux, uz] of [[cx - 1.8, Z0 + 3.0], [cx - 1.8, Z0 + 4.4], [cx + 0.4, Z0 + 3.0], [cx - 1.8, Z1 - 3.0], [cx - 1.8, Z1 - 4.4]]) parts.push(box(1.1, 0.9, 0.9, 0xc4c8ca, ux, RY + 0.9, uz), cyl(0.36, 0.36, 0.05, 0x2a2d30, ux, RY + 1.37, uz, 14), box(1.12, 0.08, 0.92, 0x9ea3a6, ux, RY + 0.48, uz));
  parts.push(box(1.2, 0.5, 1.2, 0xe6e6e1, cx + 1.4, RY + 0.7, cz + 1.2), box(1.0, 0.04, 1.0, 0x6f777c, cx + 1.4, RY + 0.97, cz + 1.2), cyl(0.09, 0.09, 1.2, 0xb6bbbd, cx + 2.4, RY + 1.05, cz - 2.2, 8), cyl(0.09, 0.09, 1.0, 0xb6bbbd, cx + 2.4, RY + 0.95, cz + 3.4, 8), box(0.4, 0.06, D - 2, 0x8d9296, cx - 3.2, RY + 0.5, cz));
  // roof detail: a pale membrane inset inside the parapet with seams, drains, a walkway of pavers to the plant, a water tank on a steel frame and a safety rail round the hatch
  { const top = RY + 0.45, rw = W + 2.0, rd = D + 1.2, rcx = cx + 0.9;
    parts.push(box(rw, 0.02, rd, 0xe3e3dd, rcx, top + 0.01, cz));
    for (let t = -rw / 2 + 1.4; t < rw / 2 - 0.6; t += 1.4) parts.push(box(0.04, 0.012, rd - 0.4, 0xc9c9c2, rcx + t, top + 0.025, cz));
    for (const dz of [-rd / 2 + 0.6, rd / 2 - 0.6]) parts.push(cyl(0.2, 0.2, 0.04, 0x7f858a, rcx + 3.4, top + 0.04, cz + dz, 12), cyl(0.12, 0.12, 0.05, 0x4a4e53, rcx + 3.4, top + 0.06, cz + dz, 10));
    for (let k = 0; k < 9; k++) parts.push(box(0.9, 0.04, 0.9, 0xb9bcbe, cx - 3.4, top + 0.04, Z0 + 2.2 + k * 1.15));   // paver walkway along the plant
    const tx = cx + 3.0, tz = cz - 4.4;
    for (const [dx, dz] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) parts.push(box(0.08, 0.9, 0.08, 0x6f777c, tx + dx, top + 0.45, tz + dz));
    parts.push(cyl(0.7, 0.7, 1.1, 0xdfe3e5, tx, top + 1.45, tz, 18), cyl(0.72, 0.72, 0.06, 0xb7bcc0, tx, top + 0.95, tz, 18), cyl(0.72, 0.72, 0.06, 0xb7bcc0, tx, top + 2.0, tz, 18), cyl(0.5, 0.7, 0.18, 0xdfe3e5, tx, top + 2.08, tz, 18), cyl(0.05, 0.05, 0.4, 0x8d959c, tx, top + 0.7, tz + 0.7, 8));
    const hx = cx + 1.4, hz = cz + 1.2;
    for (const [dx, dz, w, d] of [[0, -1.0, 2.2, 0.05], [0, 1.0, 2.2, 0.05], [-1.1, 0, 0.05, 2.0], [1.1, 0, 0.05, 2.0]]) parts.push(box(w, 0.05, d, 0xf2c230, hx + dx, top + 1.0, hz + dz), box(w, 0.05, d, 0xf2c230, hx + dx, top + 0.55, hz + dz));
    for (const [dx, dz] of [[-1.1, -1.0], [1.1, -1.0], [-1.1, 1.0], [1.1, 1.0]]) parts.push(box(0.06, 1.05, 0.06, 0xf2c230, hx + dx, top + 0.52, hz + dz)); }
  // the small teal café (no lettering) joined to the hall's south end in one long row (Street View, Mar 2026); Katinat stands just south of it
  const P = { x0: -25, x1: -14, z0: 26, z1: 34, h: 4.6 }, pcx = (P.x0 + P.x1) / 2, pcz = (P.z0 + P.z1) / 2;
  parts.push(box(P.x1 - P.x0 + 0.4, 0.14, P.z1 - P.z0, 0xdedcd4, pcx, G + 0.05, pcz));
  for (const x of [P.x0 + 0.3, P.x1 - 0.3]) for (const z of [P.z0 + 0.3, P.z1 - 0.3]) parts.push(box(0.4, P.h, 0.4, WHITE, x, P.h / 2, z));
  parts.push(box(0.2, P.h - 0.3, P.z1 - P.z0 - 0.6, 0x1d5e50, P.x0 + 0.2, P.h / 2, pcz), box(P.x1 - P.x0 - 0.6, 1.0, P.z1 - P.z0 - 0.6, 0xe9e7df, pcx, 0.5, pcz));
  parts.push(box(P.x1 - P.x0 + 1.2, 0.4, P.z1 - P.z0 + 1.2, WHITE, pcx, P.h + 0.2, pcz), box(P.x1 - P.x0 + 0.8, 0.18, P.z1 - P.z0 + 0.8, 0x5a8f3a, pcx, P.h + 0.48, pcz));
  glass.push(box(0.06, P.h - 1.2, P.z1 - P.z0 - 0.8, 0x9fc4cf, P.x1 - 0.3, 1.0 + (P.h - 1.2) / 2, pcz));
  // green roof: sedum patches in a loose patchwork, a low coping ring, stepping stones, two rooflights, a vent and scuppers, with small shrubs and flowers rooted in the bed
  { const top = P.h + 0.57, rw = P.x1 - P.x0 + 0.8, rd = P.z1 - P.z0 + 0.8, rr = rng(4141), SED = [0x6f9a45, 0x84a64c, 0x93a85a, 0x5e8a3e, 0xa5ae64, 0xb58a5a, 0x7fa056, 0x9fb06a];
    for (let ix = 0; ix < 8; ix++) for (let iz = 0; iz < 6; iz++) { const w = rw / 8, d = rd / 6; parts.push(box(w - 0.12, 0.02, d - 0.12, SED[Math.floor(rr() * SED.length)], pcx - rw / 2 + w * (ix + 0.5), top + 0.01, pcz - rd / 2 + d * (iz + 0.5))); }
    for (const [cx2, cz2, w, d] of [[pcx, pcz - rd / 2 + 0.1, rw, 0.22], [pcx, pcz + rd / 2 - 0.1, rw, 0.22], [pcx - rw / 2 + 0.1, pcz, 0.22, rd], [pcx + rw / 2 - 0.1, pcz, 0.22, rd]]) parts.push(box(w, 0.26, d, 0xeeece5, cx2, top + 0.11, cz2), box(w + 0.06, 0.04, d + 0.06, 0xd0cec6, cx2, top + 0.25, cz2));
    for (let k = 0; k < 6; k++) parts.push(box(0.8, 0.05, 0.8, 0xc9c6bd, pcx - 3.2 + k * 1.3, top + 0.04, pcz + 0.9 * Math.sin(k * 0.7)));
    for (const dx of [-2.6, 2.4]) parts.push(box(1.2, 0.3, 0.9, 0xdadcdc, pcx + dx, top + 0.17, pcz - 1.9), box(1.0, 0.04, 0.7, 0x52707e, pcx + dx, top + 0.34, pcz - 1.9));
    parts.push(cyl(0.16, 0.16, 0.5, 0xb7bcc0, pcx + 3.6, top + 0.3, pcz + 1.9, 10), cyl(0.24, 0.24, 0.05, 0x8d9296, pcx + 3.6, top + 0.57, pcz + 1.9, 10));
    for (let z = P.z0 + 1.2; z < P.z1; z += 2.6) parts.push(box(0.3, 0.1, 0.32, 0x7f858a, P.x1 + 0.45, top + 0.03, z), box(0.12, 0.3, 0.12, 0x7f858a, P.x1 + 0.55, top - 0.1, z));
    const bed = [], bloom = []; for (let i = 0; i < 26; i++) (i % 3 ? bed : bloom).push({ x: pcx - rw / 2 + 0.5 + rr() * (rw - 1.0), y: top + 0.02, z: pcz - rd / 2 + 0.5 + rr() * (rd - 1.0), ry: rr() * 6, s: 0.35 + rr() * 0.25 });
    g.add(instances(shrub(461, [0x5a8f3a, 0x6fa24a, 0x8aa95a]), leafMaterial, bed), instances(flowerClump(462, 0xf2c230), leafMaterial, bloom)); }

  // ---- road face of the teal café, built from the close Street View (Mar 2026); no name, no logo, no mascot ----
  // u runs north -> south along the wall (z), v runs top -> bottom (y 4.3 -> 0.3), 128 px per metre
  const SW = [[P.z0 + 3.5, 3.05], [P.z0 + 5.0, 3.05], [P.z0 + 5.4, 0.25], [P.z0 + 7.6, 0.25]];   // the swoosh: level under the header, then a sweep down to the ground
  const px = ([z, y]) => [(z - P.z0) * 128, (4.3 - y) * 128];
  const leafy = (c, seed) => { let sd = seed; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    return (n, col, x0, x1, y0, y1, big = 1) => { c.fillStyle = col; for (let k = 0; k < n; k++) { c.save(); c.translate(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0)); c.rotate(r() * 6.3); c.beginPath(); c.ellipse(0, 0, (2 + r() * 3.2) * big, (0.8 + r() * 1.0) * big, 0, 0, 6.3); c.fill(); c.restore(); } }; };
  { const lace = canvasTexture(1024, 512, (c) => {
      const leaves = leafy(c, 7);
      c.fillStyle = '#10463a'; c.fillRect(0, 0, 1024, 512);
      leaves(6500, '#1c6150', 0, 1024, 0, 512); leaves(2200, '#0b382c', 0, 1024, 0, 512);
      leaves(2600, '#3f8e78', 0, 1024, 0, 70, 1.2);                       // the lighter leaf frieze along the top
      const [a0, a1, a2, a3] = SW.map(px), off = 120;                       // the lighter lace panel running beside the swoosh
      c.save(); c.beginPath(); c.moveTo(...a0); c.bezierCurveTo(...a1, ...a2, ...a3); c.lineTo(a3[0] + off, a3[1]); c.bezierCurveTo(a2[0] + off, a2[1], a1[0] + off, a1[1], a0[0] + off, a0[1]); c.closePath(); c.clip();
      c.fillStyle = '#1d6553'; c.fillRect(0, 0, 1024, 512); leaves(5000, '#4ea38c', 300, 1024, 100, 512); leaves(1200, '#16574a', 300, 1024, 100, 512); c.restore();
    }, { repeat: false, srgb: true });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(P.z1 - P.z0, 4.0), new THREE.MeshStandardMaterial({ map: lace, roughness: 0.82, metalness: 0.02 }));
    wall.position.set(P.x0 + 0.06, 2.3, pcz); wall.rotation.y = -Math.PI / 2; g.add(wall);
    // the south end is closed in the same green lace (it faces the terrace and Katinat)
    // the back and south walls get their own calm leaf lace (no swoosh panel, bigger leaves, low contrast: the fine speckle shimmered at distance)
    const backLace = canvasTexture(512, 256, (c) => { const leaves = leafy(c, 23); c.fillStyle = '#134a3c'; c.fillRect(0, 0, 512, 256);
      leaves(420, '#1b5c4b', 0, 512, 0, 256, 3.2); leaves(260, '#0f3f33', 0, 512, 0, 256, 3.2); leaves(160, '#2a7a64', 0, 512, 0, 256, 3.4); leaves(300, '#2f7f68', 0, 512, 0, 40, 3.0); }, { repeat: true, srgb: true });
    backLace.repeat.set(1.5, 1.5); backLace.anisotropy = 8;
    const backMat = new THREE.MeshStandardMaterial({ map: backLace, roughness: 0.9 });
    const east = new THREE.Mesh(new THREE.PlaneGeometry(P.z1 - P.z0, 4.0), backMat); east.position.set(P.x1 + 0.02, 2.3, pcz); east.rotation.y = Math.PI / 2; g.add(east);
    const endw = new THREE.Mesh(new THREE.PlaneGeometry(P.x1 - P.x0 - 0.4, 4.0), backMat); endw.position.set(pcx, 2.3, P.z1 + 0.02); g.add(endw);
    // the projecting header box over the shopfront: dark green, a band of light leaves along its top (the name is left off)
    const head = canvasTexture(512, 192, (c) => { const leaves = leafy(c, 11); c.fillStyle = '#0e4536'; c.fillRect(0, 0, 512, 192); leaves(1400, '#3f8e78', 0, 512, 0, 60, 1.1); leaves(500, '#1b5c4b', 0, 512, 0, 70);
      c.fillStyle = '#f4f3ec'; c.textAlign = 'center'; c.textBaseline = 'middle'; let fs = 104; c.font = `800 ${fs}px "Helvetica Neue", Arial, sans-serif`; fs *= Math.min(1, 440 / c.measureText('STARBUCKS').width); c.font = `800 ${fs}px "Helvetica Neue", Arial, sans-serif`; c.fillText('STARBUCKS', 256, 112); }, { repeat: false, srgb: true });
    const hd = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.3), new THREE.MeshStandardMaterial({ map: head, roughness: 0.6 }));
    hd.position.set(P.x0 - 0.92, 3.65, P.z0 + 1.8); hd.rotation.y = -Math.PI / 2; g.add(hd);
  }
  parts.push(box(0.9, 1.3, 3.6, 0x0e4536, P.x0 - 0.45, 3.65, P.z0 + 1.8));
  { // the round logo on the wall (a simplified roundel: green ring with the name, a white centre with a crowned long-haired figure)
    const logo = canvasTexture(256, 256, (c) => {
      c.translate(128, 128); c.fillStyle = '#0c6249'; c.beginPath(); c.arc(0, 0, 126, 0, 6.3); c.fill();
      c.strokeStyle = '#eef4ee'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 113, 0, 6.3); c.stroke(); c.beginPath(); c.arc(0, 0, 84, 0, 6.3); c.stroke();
      const ring = (txt, R, top) => { c.font = '700 25px "Helvetica Neue", Arial, sans-serif'; c.fillStyle = '#f4f7f2'; c.textAlign = 'center'; c.textBaseline = 'middle'; const n = txt.length, st = 0.205;
        for (let k = 0; k < n; k++) { const ph = top ? -Math.PI / 2 + (k - (n - 1) / 2) * st : Math.PI / 2 + ((n - 1) / 2 - k) * st; c.save(); c.rotate(ph + (top ? Math.PI / 2 : -Math.PI / 2)); c.translate(0, top ? -R : R); c.fillText(txt[k], 0, 0); c.restore(); } };
      ring('STARBUCKS', 98, true); ring('COFFEE', 98, false);
      c.fillStyle = '#eef4ee'; c.beginPath(); c.arc(-100, 0, 4, 0, 6.3); c.arc(100, 0, 4, 0, 6.3); c.fill();
      c.fillStyle = '#f3f6f0'; c.beginPath(); c.arc(0, 0, 80, 0, 6.3); c.fill();
      c.fillStyle = '#0c6249'; c.strokeStyle = '#0c6249'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(-22, -42); c.lineTo(-14, -62); c.lineTo(-6, -48); c.lineTo(0, -66); c.lineTo(6, -48); c.lineTo(14, -62); c.lineTo(22, -42); c.closePath(); c.fill();
      c.beginPath(); c.ellipse(0, -28, 17, 21, 0, 0, 6.3); c.fillStyle = '#f3f6f0'; c.fill(); c.lineWidth = 5; c.stroke();
      c.fillStyle = '#0c6249'; for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(sg * 14, -44); c.bezierCurveTo(sg * 50, -40, sg * 58, 0, sg * 36, 28); c.bezierCurveTo(sg * 46, 0, sg * 38, -26, sg * 17, -30); c.closePath(); c.fill(); }
      c.lineWidth = 11; c.lineCap = 'round'; for (const sg of [-1, 1]) { c.lineWidth = 11; c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(sg * 6, 34, sg * 40, 40, sg * 56, 56); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(sg * 56, 56); c.bezierCurveTo(sg * 60, 36, sg * 44, 30, sg * 34, 46); c.stroke(); }
      c.lineWidth = 8; c.beginPath(); c.moveTo(-14, 6); c.quadraticCurveTo(0, 34, 14, 6); c.stroke();
    }, { repeat: false, srgb: true });
    const lm = new THREE.MeshStandardMaterial({ map: logo, roughness: 0.5, transparent: true, alphaTest: 0.4, emissive: 0xffffff, emissiveMap: logo, emissiveIntensity: 0.1 });
    const roundel = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.55), lm); roundel.position.set(P.x0 - 0.1, 3.35, P.z0 + 6.4); roundel.rotation.y = -Math.PI / 2; g.add(roundel);
    boostAtNight(lm, 0.1, 0.2);
  }
  parts.push(box(P.x1 - P.x0 - 0.4, P.h - 0.3, 0.16, 0x10463a, pcx, P.h / 2, P.z1 - 0.08));
  // the raised swoosh: a solid dark-green band standing 12 cm proud of the lace, with a thin lighter lip
  { const bz = (t) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * SW[0][k] + 3 * u * u * t * SW[1][k] + 3 * u * t * t * SW[2][k] + t * t * t * SW[3][k]); };
    for (let i = 0, N = 22; i < N; i++) { const A = bz(i / N), B = bz((i + 1) / N), dz = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dz, dy) + 0.06, th = Math.atan2(-dy, dz);
      parts.push(box(0.14, 0.34, L, 0x0b3b2f, P.x0 - 0.05, (A[1] + B[1]) / 2 - 0.16 * Math.cos(th), (A[0] + B[0]) / 2 - 0.16 * Math.sin(th), 0, th), box(0.16, 0.04, L, 0x2b7a64, P.x0 - 0.06, (A[1] + B[1]) / 2, (A[0] + B[0]) / 2, 0, th)); } }
  // the projecting glass shopfront: black frames, door, transom, a cream panel and a lit counter inside, a red extinguisher box, a black step
  glass.push(box(0.05, 2.75, 3.5, 0x8fb8c0, P.x0 - 0.88, 1.6, P.z0 + 1.8), box(0.85, 2.75, 0.05, 0x8fb8c0, P.x0 - 0.45, 1.6, P.z0 + 3.55));
  for (const dz of [0.08, 0.75, 1.75, 2.6, 3.52]) parts.push(box(0.08, 2.8, 0.07, 0x15181a, P.x0 - 0.9, 1.6, P.z0 + dz));
  parts.push(box(0.08, 0.07, 3.55, 0x15181a, P.x0 - 0.9, 2.65, P.z0 + 1.8), box(0.08, 0.1, 3.55, 0x15181a, P.x0 - 0.9, 0.25, P.z0 + 1.8), box(0.06, 0.3, 0.03, 0xbfc4c8, P.x0 - 0.95, 1.2, P.z0 + 1.65));
  parts.push(box(0.1, 1.3, 1.6, 0xcfdcc0, P.x0 - 0.6, 0.95, P.z0 + 2.7), box(0.32, 0.95, 2.2, 0x2a2420, P.x0 - 0.22, 0.5, P.z0 + 1.3), box(0.25, 0.42, 0.32, 0xc0392b, P.x0 - 0.62, 0.45, P.z0 + 1.0), box(0.8, 0.16, 1.6, 0x1e2124, P.x0 - 1.3, 0.08, P.z0 + 1.25));
  glow.push(box(0.03, 2.3, 3.3, 0xd8b98c, P.x0 - 0.03, 1.5, P.z0 + 1.8), box(0.3, 0.05, 2.2, 0xfff0c8, P.x0 - 0.22, 1.0, P.z0 + 1.3), box(0.03, 0.5, 2.0, 0x6f8f6a, P.x0 - 0.05, 2.1, P.z0 + 1.3), box(0.7, 0.04, 3.2, 0xfff2d6, P.x0 - 0.45, 2.98, P.z0 + 1.8));
  // the white steel column and downpipe in front of the lace, and a white beam along the road edge of the roof
  parts.push(box(0.34, P.h + 0.2, 0.34, WHITE, P.x0 - 1.0, (P.h + 0.2) / 2, P.z0 + 3.95), cyl(0.06, 0.06, P.h - 0.6, 0xf2f2ee, P.x0 - 0.75, (P.h - 0.6) / 2 + 0.2, P.z0 + 4.25, 8), box(0.4, 0.4, P.z1 - P.z0 + 0.4, WHITE, P.x0 - 1.0, P.h + 0.1, pcz), box(0.5, 0.14, 0.3, 0xf2f2ee, P.x0 - 0.75, 0.22, P.z0 + 4.25));
  // a blank dark sandwich board by the tables
  { const bz2 = P.z0 + 5.6, bx = P.x0 - 1.4; parts.push(box(0.07, 1.2, 0.7, 0x1c2124, bx, 0.65, bz2, 0, 0, 0.12), box(0.05, 0.95, 0.56, 0x2c3a3e, bx - 0.05, 0.68, bz2, 0, 0, 0.12), box(0.05, 0.12, 0.56, 0xe8e6de, bx - 0.06, 1.05, bz2, 0, 0, 0.12)); }
  // round metal tables with grey slat chairs against the wall, and three black square umbrellas towards the terrace
  for (const [tz, tx] of [[P.z0 + 6.4, P.x0 - 0.9], [P.z0 + 7.6, P.x0 - 0.9]]) {
    parts.push(cyl(0.38, 0.38, 0.04, 0x9aa0a4, tx, 0.75, tz, 14), cyl(0.03, 0.03, 0.72, 0x5e6468, tx, 0.38, tz, 6), cyl(0.22, 0.22, 0.03, 0x5e6468, tx, 0.03, tz, 10));
    for (const s2 of [-1, 1]) { const cz = tz + s2 * 0.6; parts.push(box(0.42, 0.04, 0.42, 0x8c9296, tx, 0.46, cz)); for (let k = 0; k < 4; k++) parts.push(box(0.42, 0.05, 0.03, 0x8c9296, tx, 0.62 + k * 0.1, cz + s2 * 0.2)); for (const lx of [-0.18, 0.18]) for (const lz of [-0.18, 0.18]) parts.push(box(0.03, 0.46, 0.03, 0x5e6468, tx + lx, 0.23, cz + lz)); }
  }
  for (const uz of [P.z0 + 4.8, P.z0 + 6.6, P.z0 + 8.4]) {
    const ux = P.x0 - 2.6;
    parts.push(cyl(0.035, 0.035, 2.5, 0x2a2e32, ux, 1.25, uz, 6), cyl(0.1, 1.45, 0.38, 0x1d2023, ux, 2.6, uz, 4, 0, 0, Math.PI / 4), cyl(0.05, 0.05, 0.12, 0x1d2023, ux, 2.85, uz, 6), cyl(0.42, 0.42, 0.04, 0x9aa0a4, ux, 0.74, uz, 12), cyl(0.04, 0.04, 0.7, 0x5e6468, ux, 0.36, uz, 6));
    for (const [cx, cz] of [[-0.85, 0], [0.85, 0]]) parts.push(box(0.42, 0.04, 0.42, 0x8c9296, ux + cx, 0.46, uz + cz), box(0.04, 0.4, 0.42, 0x8c9296, ux + cx + Math.sign(cx) * 0.2, 0.68, uz + cz), box(0.03, 0.46, 0.03, 0x5e6468, ux + cx, 0.23, uz + cz));
  }
  // the back of the teal café (river side): a grey service door with a kick plate and a vent, two condensers on a rack, a green wheelie bin, a pipe run, a low planter
  parts.push(box(0.1, 2.1, 1.0, 0x6b7378, P.x1 + 0.04, 1.05, pcz - 1.7), box(0.12, 0.3, 1.0, 0x4a5156, P.x1 + 0.05, 0.2, pcz - 1.7), box(0.06, 0.14, 0.3, 0xc5c9cc, P.x1 + 0.1, 1.05, pcz - 1.3), box(0.08, 0.5, 0.9, 0x555c61, P.x1 + 0.04, 3.0, pcz - 1.7));
  for (let k = 0; k < 6; k++) parts.push(box(0.04, 0.04, 0.8, 0x2d3236, P.x1 + 0.1, 2.88 + k * 0.07, pcz - 1.7));
  for (const dz of [0.6, 1.8]) parts.push(box(0.5, 0.7, 0.8, 0xc4c8ca, P.x1 + 0.45, 0.75, pcz + dz), cyl(0.28, 0.28, 0.05, 0x2a2d30, P.x1 + 0.45, 1.13, pcz + dz, 12));
  parts.push(box(0.1, 0.06, 3.0, 0x7f868a, P.x1 + 0.2, 0.36, pcz + 1.2), box(0.5, 0.9, 0.55, 0x2f7a44, P.x1 + 0.5, 0.45, pcz - 0.15), box(0.52, 0.08, 0.57, 0x266237, P.x1 + 0.5, 0.92, pcz - 0.15), cyl(0.05, 0.05, P.h - 1.4, 0xe9e9e4, P.x1 + 0.12, 2.2, P.z1 - 0.6, 8));
  // the terrace edge: long timber planters with big tropical leaves and a slatted timber screen (towards Katinat)
  // broad arching leaves with a pale midrib, each a folded, pointed blade that bends over at the tip
  const tropic = (x, y, z, n, seed) => { for (let k = 0; k < n + 4; k++) {
    const a2 = k * 2.4 + seed, L = 0.75 + ((k * 7 + 3) % 5) * 0.14, out = 0.25 + (k % 3) * 0.16;
    const leaf = new THREE.PlaneGeometry(1, 1, 2, 8), q = leaf.attributes.position, col = [], base = new THREE.Color([0x3f7d34, 0x2f6b32, 0x5a9440][k % 3]), rib = new THREE.Color(0x9cc07c);
    for (let i2 = 0; i2 < q.count; i2++) { const u = q.getX(i2) * 2, v = q.getY(i2) + 0.5, w = 0.17 * Math.pow(Math.sin(Math.PI * (0.06 + 0.94 * v)), 0.8); q.setXYZ(i2, u * w, v * L * (1 - 0.42 * v * v * out * 2), out * v * v * L + Math.abs(u) * 0.05); const m = u === 0 ? rib : base; col.push(m.r, m.g, m.b); }
    leaf.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); leaf.computeVertexNormals();
    leaves.push(leaf.rotateY(a2).translate(x + Math.sin(a2) * 0.06, y, z + Math.cos(a2) * 0.06));
  } };
  const leaves = [];
  for (const [qx, qz, qw, qd] of [[P.x0 - 3.0, P.z1 + 1.4, 2.6, 0.7], [P.x0 - 5.8, P.z1 + 1.4, 2.6, 0.7]]) {
    parts.push(box(qw, 0.6, qd, 0x8a6a48, qx, 0.3, qz), box(qw + 0.06, 0.05, qd + 0.06, 0x6e5238, qx, 0.62, qz));
    for (let k = 0; k < Math.max(qw, qd) / 0.9; k++) tropic(qx + (qw > qd ? (k - (qw / 0.9 - 1) / 2) * 0.9 : 0), 0.6, qz + (qd > qw ? (k - (qd / 0.9 - 1) / 2) * 0.9 : 0), 7, k * 1.3 + qx);
  }
  for (let x = P.x0 - 7.0; x < P.x0 - 1.6; x += 0.16) parts.push(box(0.09, 1.5, 0.05, 0x7a5a3c, x, 0.75, P.z1 + 1.85));
  parts.push(box(5.4, 0.06, 0.08, 0x5e4430, P.x0 - 4.3, 1.48, P.z1 + 1.85));
  g.add(mesh(merge(leaves.map(clean)), std({ roughness: 0.6, side: THREE.DoubleSide })));
  g.add(mesh(merge(parts.map(clean))));
  g.add(new THREE.Mesh(merge(glass.map(clean)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.4, depthWrite: false })));
  g.add(new THREE.Mesh(merge(glow.map(clean)), tintedGlow(1.3)));
}

// the floating pontoon walkway below the wharf, with the gangway ramp from the carpet path
function dock(g) {
  const parts = [];
  const top = 11.8, foot = 15.0, drop = G - DOCK, run = foot - top;
  const ramp = box(Math.hypot(run, drop), 0.18, 2.6, STEEL, 0, 0, 0);
  ramp.rotateZ(-Math.atan2(drop, run)).translate((top + foot) / 2, (G + DOCK) / 2 - 0.1, 0);
  parts.push(ramp); // (a 2 m carpet piece used to sit here, past the fascia, floating over the water)
  for (const z of [-1.3, 1.3]) rail(parts, [[top, G + 0.05, z], [foot, DOCK, z], [foot + 0.8, DOCK, z]]);
  const L = 80, X0 = 15.0, X1 = 19.5, mid = (X0 + X1) / 2;   // satellite: a thin pontoon about 80 m long and 4.5 m wide
  parts.push(box(X1 - X0, 0.7, L, 0x3d444c, mid, DOCK - 0.45, 0), box(X1 - X0 + 0.1, 0.14, L + 0.1, 0xa9b0b6, mid, DOCK - 0.07, 0), box(0.5, 0.07, L, YELLOW, X1 - 0.25, DOCK + 0.04, 0));
  for (let i = 0; i <= 4; i++) parts.push(box(0.035, 0.02, L, 0x838b92, X0 + 0.5 + i * 0.95, DOCK + 0.012, 0));
  for (let z = -L / 2; z <= L / 2; z += 3.2) parts.push(box(X1 - X0, 0.02, 0.035, 0x838b92, mid, DOCK + 0.013, z));
  rail(parts, [[X0 - 0.1, DOCK, 1.5], [X0 - 0.1, DOCK, L / 2 - 0.2]]);
  rail(parts, [[X0 - 0.1, DOCK, -1.5], [X0 - 0.1, DOCK, -L / 2 + 0.2]]);
  for (let z = -L / 2 + 2; z <= L / 2 - 2; z += 4.5) {
    parts.push(tyre(X1 + 0.02, DOCK - 0.45, z));
    // horn cleat: base plate, a short stem and two upswept horns, a rope coil beside it
    const cx2 = X1 - 0.8, cz2 = z + 1.6;
    parts.push(box(0.5, 0.04, 0.22, 0x8d959c, cx2, DOCK + 0.03, cz2), box(0.1, 0.12, 0.1, 0x6f777c, cx2, DOCK + 0.11, cz2), box(0.46, 0.06, 0.1, 0x6f777c, cx2, DOCK + 0.19, cz2), box(0.1, 0.1, 0.1, 0x6f777c, cx2, DOCK + 0.24, cz2 - 0.2), box(0.1, 0.1, 0.1, 0x6f777c, cx2, DOCK + 0.24, cz2 + 0.2));
    const coil = new THREE.TorusGeometry(0.2, 0.045, 6, 14); coil.rotateX(Math.PI / 2); coil.translate(cx2 - 0.55, DOCK + 0.07, cz2 + 0.1); parts.push(paint(coil, 0xcdbf9e));
    const coil2 = new THREE.TorusGeometry(0.13, 0.04, 6, 12); coil2.rotateX(Math.PI / 2); coil2.translate(cx2 - 0.55, DOCK + 0.14, cz2 + 0.1); parts.push(paint(coil2, 0xc2b28d));
  }
  // low LED bollards along the water edge, a boarding ladder at each end and number boards on the first posts
  for (let z = -L / 2 + 5; z <= L / 2 - 4; z += 8) parts.push(cyl(0.08, 0.1, 0.55, 0x2f3438, X1 - 0.12, DOCK + 0.3, z, 8), box(0.14, 0.05, 0.14, 0xfff0c8, X1 - 0.12, DOCK + 0.6, z));
  for (const z of [-L / 2 + 0.6, L / 2 - 0.6]) { for (const dz of [-0.25, 0.25]) parts.push(box(0.05, 1.3, 0.05, 0xc3c8cb, X1 + 0.1, DOCK - 0.2, z + dz)); for (let k = 0; k < 5; k++) parts.push(box(0.05, 0.04, 0.5, 0xc3c8cb, X1 + 0.1, DOCK - 0.5 - k * 0.25 + 0.5, z)); }
  { // anti-slip treads and side skirts on the gangway, in the ramp's own frame
    const fr = (p) => p.rotateZ(-Math.atan2(drop, run)).translate((top + foot) / 2, (G + DOCK) / 2 - 0.1, 0);
    for (let i = 0; i < 18; i++) parts.push(fr(box(0.09, 0.025, 2.35, 0x4a4f55, -Math.hypot(run, drop) / 2 + 0.35 + i * (Math.hypot(run, drop) - 0.7) / 17, 0.1, 0)));
    for (const dz of [-1.3, 1.3]) parts.push(fr(box(Math.hypot(run, drop), 0.14, 0.05, 0x6f777c, 0, 0.12, dz)));
    parts.push(box(0.5, 0.06, 2.7, 0x8d959c, foot + 0.15, DOCK + 0.0, 0)); }
  for (const z of [-L / 2 - 1, L / 2 + 1]) parts.push(cyl(0.32, 0.32, 6, 0xd8d2c2, mid + 1, WATER + 1.4, z, 14), cyl(0.36, 0.36, 0.5, 0xd8352b, mid + 1, WATER + 4.5, z, 14));
  for (const z of [-5, 9, -19]) {
    parts.push(cyl(0.05, 0.05, 1.5, STEEL, X1 - 1.0, DOCK + 0.75, z, 8));
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; parts.push(rod(v3(X1 - 1.0, DOCK + 1.4 + Math.sin(a) * 0.34, z + Math.cos(a) * 0.34), v3(X1 - 1.0, DOCK + 1.4 + Math.sin(a + 0.8) * 0.34, z + Math.cos(a + 0.8) * 0.34), 0.08, 0.08, i % 2 ? WHITE : 0xf25a1c, 8)); }
  }
  g.add(mesh(merge(parts.map(clean))));
}

// ---------------------------------------------------------------- road gate, arcade and forecourt

// a clipped leaf hedge as a real 3D block: dense small-leaf texture with a matching bump map (the same one the gate's south hedge uses), shared across the hedges
let LEAF = null;
function leafHedge(w, h, len, x, y, z) {
  if (!LEAF) {
    const mk = (bump) => canvasTexture(256, 256, (c, tw, th) => {
      const r = rng(bump ? 91 : 90), pal = bump ? ['#555', '#777', '#999', '#bbb', '#ddd'] : ['#1f4a1d', '#2a5f26', '#357a2e', '#4a9440', '#6aad52'];
      c.fillStyle = bump ? '#222' : '#173a16'; c.fillRect(0, 0, tw, th);
      for (let n = 0; n < 1500; n++) {
        const lx = r() * tw, ly = r() * th, a = r() * Math.PI, lw = 7 + r() * 6, lh = 3.2 + r() * 2.4, k = Math.floor(r() * r() * 5 + (ly / th) * 0.6);
        for (const [ox, oy] of [[0, 0], [-tw, 0], [tw, 0], [0, -th], [0, th]]) {
          c.save(); c.translate(lx + ox, ly + oy); c.rotate(a); c.fillStyle = pal[Math.min(4, k)]; c.beginPath(); c.ellipse(0, 0, lw, lh, 0, 0, Math.PI * 2); c.fill();
          if (!bump) { c.strokeStyle = 'rgba(15,40,14,0.55)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-lw, 0); c.lineTo(lw, 0); c.stroke(); }
          c.restore();
        }
      }
    }, { srgb: !bump });
    LEAF = { map: mk(false), bump: mk(true) };
  }
  const map = LEAF.map.clone(), bump = LEAF.bump.clone(); map.needsUpdate = bump.needsUpdate = true;
  for (const t of [map, bump]) t.repeat.set(len / 1.7, Math.max(0.6, h / 1.7));
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, len), new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 3.2, roughness: 0.97 }));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}

// the street gate, from Street View (2018-2026): a fence of loose yellow-flowering hedge on a low brick planter along the road side with a gap, and the real entrance, a long
// CURVED white steel arcade (slatted roof, clear panel, slim white posts, ticket counters with blue boards, concrete planters, granite apron) that
// bends in from the road forecourt into that gap; a small white guard booth with yellow trim just inside. Outside: grey brick paving with white
// dashes south of the gap (grass runs up to the gap on the north side), dark-green double-globe lamps, a red/orange/yellow flower strip, palms and shade trees.
function gate(g) {
  const GX = -26, GZ = -2, GAP = [-23.6, -15.8], fenceZ = [], white = [], hedge = [], dark = [], barrier = [], booth = [], lamp = [], glow = [];
  // paving: grey bricks with white dashes
  const pave = new THREE.Mesh(new THREE.PlaneGeometry(18, 26).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.95, map: canvasTexture(128, 128, (c, w, h) => { c.fillStyle = '#6d6f73'; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x + y) % 3 ? '#74767a' : '#66686c'; c.fillRect(x * 32 + (y % 2) * 16, y * 16, 31, 15); } c.fillStyle = '#d4d4d0'; for (let y = 0; y < 4; y++) c.fillRect(20 + (y % 2) * 40, 8 + y * 32, 14, 5); }) }));
  pave.material.map.repeat.set(3, 3.9); pave.position.set(GX - 9, 0.07, 23);
  g.add(pave);
  // hedge wall either side of the gap where the arcade comes in (GX is the hedge line, GZ the middle of the road forecourt)
  { // north of the gap: the loose yellow-flowering fence on a low brick planter, up to the pillar
    const z0 = GAP[0] - 6, z1 = GAP[0], len = z1 - z0, zc = (z0 + z1) / 2;
    g.add(leafHedge(1.4, 2.9, len, GX + 0.4, 1.45, zc), leafHedge(1.0, 0.4, len, GX + 0.5, 3.1, zc), leafHedge(0.6, 1.3, len, GX - 0.5, 1.25, zc));
    hedge.push(box(0.9, 0.6, len, 0x8a5a44, GX - 0.75, 0.3, zc)); fenceZ.push([z0, z1]);
  }
  { // south of the gap (Street View, Mar 2026): a tall dense clipped hedge on a low grey stone-clad wall
    const z0 = GAP[1], z1 = -2, len = z1 - z0, zc = (z0 + z1) / 2;
    // a real clipped hedge: a dense leaf texture (hundreds of small overlapping leaves in five greens, with a matching bump map so the leaves read as depth)
    // on the body and the cap, a rounded row of small smooth leaf lumps along the ridge, horizontal clip lines, and a stone-clad wall with pilasters and a cap
    const leafTex = (bump) => canvasTexture(256, 256, (c, w, h) => {
      const r = rng(bump ? 91 : 90), pal = bump ? ['#555', '#777', '#999', '#bbb', '#ddd'] : ['#1f4a1d', '#2a5f26', '#357a2e', '#4a9440', '#6aad52'];
      c.fillStyle = bump ? '#222' : '#173a16'; c.fillRect(0, 0, w, h);
      for (let n = 0; n < 1500; n++) {
        const x = r() * w, y = r() * h, a = r() * Math.PI, lw = 7 + r() * 6, lh = 3.2 + r() * 2.4, k = Math.floor(r() * r() * 5 + (y / h) * 0.6);
        for (const [ox, oy] of [[0, 0], [-w, 0], [w, 0], [0, -h], [0, h]]) {
          c.save(); c.translate(x + ox, y + oy); c.rotate(a); c.fillStyle = pal[Math.min(4, k)]; c.beginPath(); c.ellipse(0, 0, lw, lh, 0, 0, Math.PI * 2); c.fill();
          if (!bump) { c.strokeStyle = 'rgba(15,40,14,0.55)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-lw, 0); c.lineTo(lw, 0); c.stroke(); }
          c.restore();
        }
      }
    }, { srgb: !bump });
    const lt = leafTex(false), lb = leafTex(true);
    for (const t of [lt, lb]) t.repeat.set(len / 1.7, 3.4 / 1.7);
    const hedgeMat = new THREE.MeshStandardMaterial({ map: lt, bumpMap: lb, bumpScale: 3.2, roughness: 0.97 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.4, len), hedgeMat); body.position.set(GX + 0.35, 2.45, zc);
    const capH = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.4, len), hedgeMat); capH.position.set(GX + 0.35, 4.3, zc);
    body.castShadow = capH.castShadow = true; body.receiveShadow = capH.receiveShadow = true;
    const stoneTex = canvasTexture(256, 128, (c, w, h) => { const r = rng(55); c.fillStyle = '#6f716f'; c.fillRect(0, 0, w, h); for (let y = 0, row = 0; y < h; y += 32, row++) for (let x = (row % 2) * 40; x < w + 80; x += 80) { const v = 128 + Math.floor(r() * 40); c.fillStyle = `rgb(${v},${v + 1},${v - 2})`; c.fillRect(x + 1.5, y + 1.5, 77, 29); } });
    stoneTex.repeat.set(len / 3.2, 1);
    const wallM = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, len), new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.9 })); wallM.position.set(GX - 0.55, 0.37, zc); wallM.receiveShadow = true;
    g.add(body, capH, wallM);
    hedge.push(box(1.3, 0.1, len + 0.1, 0xa9aaa6, GX - 0.55, 0.8, zc));
    for (let z = z0 + 1; z < z1; z += 3.6) hedge.push(box(1.28, 0.82, 0.34, 0x9b9c98, GX - 0.55, 0.41, z), box(1.4, 0.07, 0.46, 0xb4b5b1, GX - 0.55, 0.86, z));
    // horizontal clip lines and the slightly stepped, clipped top edge
    for (const y of [1.6, 2.7, 3.7]) hedge.push(box(0.04, 0.05, len, 0x1a3f19, GX - 0.46, y, zc));
    hedge.push(box(0.04, 0.05, len, 0x1a3f19, GX + 1.16, 3.4, zc));
    // small smooth leaf lumps along the ridge and the base so the outline is soft, not a straight cut
    const ridge = [], hr = rng(4141), GR = [0x3a7d30, 0x2a5f26, 0x4a9440, 0x5aa24a];
    for (let z = z0 + 0.2; z < z1; z += 0.42) for (const dx of [-0.15, 0.35, 0.85]) ridge.push({ x: GX + dx, y: 4.32, z: z + hr() * 0.25, ry: hr() * 6, s: 0.55 + hr() * 0.2 });
    for (let z = z0 + 0.3; z < z1; z += 0.55) ridge.push({ x: GX - 0.5, y: 0.82, z: z + hr() * 0.25, ry: hr() * 6, s: 0.5 + hr() * 0.15 });
    g.add(instances(shrub(4142, GR), leafMaterial, ridge, false));
  }
  const fy = []; for (const [z0, z1] of fenceZ) for (let z = z0 + 0.6; z < z1; z += 1.3) fy.push({ x: GX - 0.9, y: 0.7 + ((z * 7) % 3) * 0.3, z, ry: z, s: 1.6 });
  g.add(instances(shrub(219, [0x3f8a2a, 0x58a522, 0xe8c22a]), leafMaterial, fy), instances(flowerClump(218, 0xf2c230), leafMaterial, fy.map((f) => ({ ...f, y: f.y + 0.7, s: 0.9 }))));
  const word = new THREE.MeshStandardMaterial({ roughness: 0.6, transparent: true, side: THREE.DoubleSide, map: canvasTexture(512, 96, (c, w, h) => { c.fillStyle = '#7d8590'; c.font = '600 40px Arial, sans-serif'; c.textBaseline = 'middle'; c.fillText('Bến tàu', 8, h / 2); c.font = '800 44px Arial, sans-serif'; c.fillText('BẠCH ĐẰNG', 160, h / 2); }, { repeat: false }) });
  // a curving grey brick path with white dashes from the road to the portal gate (Street View, Mar 2026; the 2018 curved arcade is gone)
  const GM = (GAP[0] + GAP[1]) / 2, B = [[GX - 15, GM + 13.5], [GX - 11, GM + 5.5], [GX - 6, GM], [GX - 1.6, GM]];
  const bz = (t) => {
    const u = 1 - t, f = (k) => u * u * u * B[0][k] + 3 * u * u * t * B[1][k] + 3 * u * t * t * B[2][k] + t * t * t * B[3][k];
    const d = (k) => 3 * u * u * (B[1][k] - B[0][k]) + 6 * u * t * (B[2][k] - B[1][k]) + 3 * t * t * (B[3][k] - B[2][k]);
    return { x: f(0), z: f(1), ry: Math.atan2(d(0), d(1)) };
  };
  for (let i = 0, N = 12; i < N; i++) {
    const a = bz(i / N), b = bz((i + 1) / N), m = bz((i + 0.5) / N), len = Math.hypot(b.x - a.x, b.z - a.z) + 0.15;
    dark.push(box(3.0, 0.05, len, i % 2 ? 0x8e9093 : 0x85878a, m.x, 0.2, m.z, m.ry), box(0.45, 0.012, 0.2, 0xe4e6e7, m.x - 0.6, 0.23, m.z, m.ry), box(0.45, 0.012, 0.2, 0xe4e6e7, m.x + 0.7, 0.23, m.z + 0.2, m.ry));
  }
  // Break the verge at the station approach and meet the road-side paving.
  for (const [a, b] of [[-28, 7.5], [14, 28]])
    dark.push(box(1.9, 0.16, b - a, 0x5a9a30, GX - 18.5, 0.12, (a + b) / 2));
  dark.push(box(2.8, 0.05, 3.25, 0x929496, GX - 18.6, 0.18, 11.2, -0.67));
  const strip = [], palmsV = [];
  for (let z = -27; z < 27; z += 1.2) if (z < 7 || z > 14.5) strip.push({ x: GX - 17.6 + (z * 7 % 3) * 0.2, y: 0.12, z, ry: z, s: 0.75 + ((z * 13) % 5) * 0.06 });
  g.add(instances(flowerClump(131, 0xe8392b), leafMaterial, strip.filter((_, i) => i % 3 === 0)), instances(flowerClump(132, 0xf29a1f), leafMaterial, strip.filter((_, i) => i % 3 === 1)), instances(flowerClump(133, 0xf2c230), leafMaterial, strip.filter((_, i) => i % 3 === 2)));
  for (const [x, z] of [[GX - 12, -6], [GX - 4, 16], [GX - 16, 30]]) palmsV.push({ x, y: 0, z, ry: z, s: 0.9 });
  g.add(plant(oilPalm(134), palmsV));
  // the open forecourt (satellite + Street View): a row of fan palms along the hall's west side and a few cars parked nose-in on the grey brick
  const fan = []; for (let z = 13; z <= 32; z += 3.8) fan.push({ x: GX - 3.2 + (z % 2) * 0.5, y: 0, z, ry: z, s: 0.55 + ((z * 3) % 4) * 0.03 });
  g.add(plant(fanPalm(136), fan));
  { const bulbs = []; for (const f of fan) for (let k = 0; k < 70; k++) { const t = k / 70, a = t * Math.PI * 2 * 9, y = 0.35 + t * 2.4; bulbs.push(ball(0.018, 0xfff4d8, f.x + Math.cos(a) * 0.17, y, f.z + Math.sin(a) * 0.17, 0)); }
    g.add(new THREE.Mesh(merge(bulbs.map(clean)), tintedGlow(1.4))); }
  // four tall oil palms in a loose row between the hedge end and the forecourt (Street View, both panoramas)
  g.add(plant(oilPalm(138), [[-6.5, -3.4], [-2.6, -4.1], [1.0, -3.6], [4.6, -4.2]].map(([z, dx], i) => ({ x: GX + dx, y: 0, z, ry: i * 1.7, s: 1.0 + (i % 2) * 0.12 }))));
  // two tall blue-and-white festival flower towers on the grass (flowerTotem.js); the south one stood half on the footway once
  for (const [tx, tz] of [[GX - 8.5, -5.5], [GX - 7.8, 37]]) g.add(flowerTotem(tx, tz));
  // tree guards round the two road trees, tall street-light poles with a curved arm over the road, white crowd barriers and cones along the forecourt edge
  const steel = [];
  for (const [tx, tz] of [[GX - 12, GZ - 13], [GX - 12, GZ + 31]]) {
    for (const [a, b] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) steel.push(box(0.05, 1.8, 0.05, 0xcfd3d6, tx + a, 0.9, tz + b));
    steel.push(box(1.15, 0.05, 0.05, 0xcfd3d6, tx, 1.7, tz - 0.55), box(1.15, 0.05, 0.05, 0xcfd3d6, tx, 1.7, tz + 0.55), box(0.05, 0.05, 1.15, 0xcfd3d6, tx - 0.55, 1.7, tz), box(0.05, 0.05, 1.15, 0xcfd3d6, tx + 0.55, 1.7, tz));
  }
  for (const pz of [-10, 14]) steel.push(cyl(0.08, 0.13, 8.2, 0x9aa0a4, GX - 19, 4.1, pz, 8), box(2.2, 0.09, 0.09, 0x9aa0a4, GX - 20.1, 8.2, pz), box(0.7, 0.14, 0.3, 0xcfd3d6, GX - 21.1, 8.1, pz));
  for (let z = 12; z < 34; z += 2.5) steel.push(box(0.05, 0.05, 2.3, 0xe8ecef, GX - 16.6, 0.95, z + 1.15), box(0.05, 0.05, 2.3, 0xe8ecef, GX - 16.6, 0.25, z + 1.15), box(0.05, 0.9, 0.05, 0xe8ecef, GX - 16.6, 0.5, z), box(0.05, 0.9, 0.05, 0xe8ecef, GX - 16.6, 0.5, z + 2.3));
  for (const cz of [14, 22, 30]) steel.push(cyl(0.05, 0.2, 0.62, 0xe8661a, GX - 15.4, 0.34, cz, 8), box(0.4, 0.04, 0.4, 0xe8661a, GX - 15.4, 0.04, cz));
  // queue stanchions with a pale-blue belt and cones along the front of the pavilion row (Street View, Mar 2026)
  const belt = [];
  for (let z = 8; z <= 36; z += 4) { steel.push(cyl(0.03, 0.03, 1.0, 0xc9ced2, GX - 3.6, 0.5, z, 6), cyl(0.2, 0.2, 0.03, 0xc9ced2, GX - 3.6, 0.02, z, 10)); if (z < 36) belt.push(box(0.02, 0.07, 4, 0x8fa8d8, GX - 3.6, 0.92, z + 2)); }
  for (const cz of [10, 21, 31]) steel.push(cyl(0.05, 0.2, 0.62, 0xe8661a, GX - 5.2, 0.34, cz, 8), box(0.4, 0.04, 0.4, 0xe8661a, GX - 5.2, 0.04, cz));
  g.add(mesh(merge(belt.map(clean)), std({ roughness: 0.7 })));
  g.add(mesh(merge(steel.map(clean)), std({ roughness: 0.45, metalness: 0.5 })));
  // two cars parked nose-in towards the hall, between the fan palms: the real sedan and SUV models (they were plain boxes standing on the
  // mapped footway across the forecourt, where the walker hit them; the ride test of 2026-12-20 found it)
  [[sedan(), 14.9, 0xeceae4], [suv(), 18.7, 0xb7bcc2]].forEach(([parts, z, color]) => {
    for (const { geo, mat, tinted } of parts) g.add(instances(geo, mat, [{ x: GX - 4.4, y: 0.07, z, ry: Math.PI / 2, color: tinted ? color : undefined }]));
  });
  // the small white guard booth with yellow trim, just inside the gap on its south side
  const GB = { x: GX + 3.3, z: GAP[1] + 1.8 };
  booth.push(box(1.8, 2.5, 2.2, 0xf4f3ee, GB.x, 1.25, GB.z), box(1.86, 0.18, 2.26, 0xf2c230, GB.x, 2.1, GB.z), box(2.2, 0.16, 2.6, 0xf2c230, GB.x, 2.58, GB.z), box(0.06, 0.9, 1.5, 0x2f4452, GB.x - 0.92, 1.45, GB.z), box(1.2, 0.9, 0.06, 0x2f4452, GB.x, 1.45, GB.z - 1.12));
  // steel crowd barriers lining the road end of the arcade
  // the portal gate in the gap (Street View, Mar 2026): a white frame, a fan of tall white slats on its north side, two square posts on the south side,
  // a slatted flat roof and the name in standing letters on top, facing the road; a lawn with crowd barriers in front
  {
    const PX0 = GX - 1.6, PX1 = GX + 3.4, PZ0 = GAP[0] - 0.1, PZ1 = GAP[1] + 0.1, H = 4.8, pm = (PX0 + PX1) / 2;
    for (let k = 0; k < 7; k++) white.push(box(0.22, H, 0.32, 0xf4f3ee, PX0 + 0.1 + k * 0.8, H / 2, PZ0 + k * 0.12));
    for (const x of [PX0 + 0.2, PX1 - 0.2]) white.push(box(0.45, H, 0.45, 0xf4f3ee, x, H / 2, PZ1));
    white.push(box(PX1 - PX0 + 0.4, 0.35, 0.4, 0xf4f3ee, pm, H + 0.1, PZ0), box(PX1 - PX0 + 0.4, 0.35, 0.4, 0xf4f3ee, pm, H + 0.1, PZ1), box(0.4, 0.45, PZ1 - PZ0 + 0.4, 0xf4f3ee, PX0, H + 0.15, (PZ0 + PZ1) / 2));
    for (let z = PZ0 + 0.4; z < PZ1; z += 0.55) white.push(box(PX1 - PX0, 0.1, 0.16, 0xfaf9f4, pm, H + 0.3, z));
    const name = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.3), word); name.rotation.y = -Math.PI / 2; name.position.set(PX0 - 0.25, H + 1.05, (PZ0 + PZ1) / 2); g.add(name);
    hedge.push(box(6, 0.12, PZ1 - PZ0 + 4, 0x5f9838, GX - 5, 0.13, (PZ0 + PZ1) / 2));
    for (const [bx, bz] of [[GX - 3.2, PZ0 + 1.2], [GX - 3.2, PZ1 - 1.2], [GX - 6.5, (PZ0 + PZ1) / 2]]) {
      barrier.push(box(0.07, 0.07, 2.2, 0xaeb4b9, bx, 1.05, bz), box(0.07, 0.07, 2.2, 0xaeb4b9, bx, 0.25, bz));
      for (let k = 0; k <= 8; k++) barrier.push(box(0.04, 0.85, 0.04, 0xaeb4b9, bx, 0.65, bz - 1.1 + k * 0.275));
    }
  }
  // the open lawn between the hedge block and the forecourt (Street View panorama): a wide lawn with a gentle dashed path, black bollards, benches
  // and a white gazebo over the plaza, the pontoon open to view behind
  { const lw = [box(15, 0.12, 12.6, 0x5f9838, GX - 8.5, 0.13, 4.3)], lb = [], ld = [];   // the lawn top 3 cm proud of the forecourt (0.16): at the same height the two flickered where they overlap
    const LP = [[GX - 18, 11], [GX - 14, 6], [GX - 9, 1.5], [GX - 3, -1]];
    const lz = (t) => { const u = 1 - t, f = (k) => u * u * u * LP[0][k] + 3 * u * u * t * LP[1][k] + 3 * u * t * t * LP[2][k] + t * t * t * LP[3][k], d = (k) => 3 * u * u * (LP[1][k] - LP[0][k]) + 6 * u * t * (LP[2][k] - LP[1][k]) + 3 * t * t * (LP[3][k] - LP[2][k]); return { x: f(0), z: f(1), ry: Math.atan2(d(0), d(1)) }; };
    for (let i = 0, N = 10; i < N; i++) { const a = lz(i / N), b = lz((i + 1) / N), m = lz((i + 0.5) / N), len = Math.hypot(b.x - a.x, b.z - a.z) + 0.15; lb.push(box(2.8, 0.05, len, i % 2 ? 0x95979a : 0x88898c, m.x, 0.2, m.z, m.ry)); if (i % 2 === 0) ld.push(box(0.5, 0.012, 0.22, 0xdfe2e3, m.x - 0.4, 0.23, m.z, m.ry), box(0.5, 0.012, 0.22, 0xdfe2e3, m.x + 0.5, 0.23, m.z + 0.3, m.ry)); }
    for (let i = 0; i < 5; i++) { const m = lz(0.1 + i * 0.2); ld.push(cyl(0.1, 0.1, 0.9, 0x20242a, m.x + 1.9, 0.55, m.z - 0.4, 8)); }
    // path polish: pale concrete edging both sides, brick joints across every segment, bollard caps, and a flowering border with clipped shrubs along the outer edge
    for (let i = 0, N = 10; i < N; i++) { const m = lz((i + 0.5) / N), a2 = lz(i / N), b2 = lz((i + 1) / N), len = Math.hypot(b2.x - a2.x, b2.z - a2.z) + 0.15, cx = Math.cos(m.ry), sz = -Math.sin(m.ry);
      for (const k of [-1.45, 1.45]) ld.push(box(0.16, 0.1, len, 0xc9c6bd, m.x + cx * k, 0.21, m.z + sz * k, m.ry));
      for (let j = -1; j <= 1; j++) lb.push(box(2.8, 0.008, 0.04, 0x707174, m.x, 0.226, m.z + j * len / 3.2, m.ry)); }
    for (let i = 0; i < 5; i++) { const m = lz(0.1 + i * 0.2); ld.push(cyl(0.12, 0.12, 0.05, 0x474c52, m.x + 1.9, 1.02, m.z - 0.4, 8), cyl(0.05, 0.05, 0.03, 0xfff0c8, m.x + 1.9, 1.05, m.z - 0.4, 8)); }
    { const bs = [], bf = []; for (let i = 0; i < 16; i++) { const m = lz(0.38 + 0.62 * i / 15); const o = 2.4 + (i % 2) * 0.24; bf.push({ x: m.x - Math.cos(m.ry) * o, y: 0.12, z: m.z + Math.sin(m.ry) * o, s: 0.6 + (i % 3) * 0.1, ry: i }); bs.push({ x: m.x - Math.cos(m.ry) * (o + 0.8), y: 0.12, z: m.z + Math.sin(m.ry) * (o + 0.8), s: 0.75, ry: i * 2 }); }
      g.add(instances(flowerClump(591, 0xf2c230), leafMaterial, bf.filter((_, i) => i % 2 === 0)), instances(flowerClump(592, 0xd8355a), leafMaterial, bf.filter((_, i) => i % 2 === 1)), instances(shrub(593, [0x3f8a2e, 0x57a23a]), leafMaterial, bs)); }
    // white gazebo canopy with four poles on the plaza edge
    const gx = GX + 9, gz = 3;
    for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) ld.push(cyl(0.06, 0.06, 2.8, 0xe6e6e1, gx + dx, 1.4, gz + dz, 6));
    ld.push(cyl(0.15, 3.0, 1.1, 0xf2eee2, gx, 3.3, gz, 4), box(1.6, 0.4, 0.5, 0x7a5a3a, gx - 3.2, 0.3, gz + 2.8), box(1.6, 0.4, 0.5, 0x7a5a3a, gx + 3.2, 0.3, gz + 2.8));
    g.add(mesh(merge(lw.map(clean)), grassMat()), mesh(merge(lb.map(clean))), mesh(merge(ld.map(clean))));
  }
  const A0 = B[0];
  // Keep the barriers flanking the crossing, with a clear opening at the paving.
  for (const [bx,bz,ry] of [
    [A0[0]-3.8,A0[1]+.18,Math.PI/2], [A0[0]-3.8,A0[1]+7.63,Math.PI/2],
    [A0[0]+3.8,A0[1]+.18,Math.PI/2], [A0[0]+3.8,A0[1]+7.63,Math.PI/2],
  ]) {
    barrier.push(box(2.2, 0.07, 0.07, 0xaeb4b9, bx, 1.05, bz, ry), box(2.2, 0.07, 0.07, 0xaeb4b9, bx, 0.25, bz, ry));
    for (let k = 0; k <= 8; k++) barrier.push(box(0.04, 0.85, 0.04, 0xaeb4b9, bx + Math.cos(ry) * (-1.1 + k * 0.275), 0.65, bz - Math.sin(ry) * (-1.1 + k * 0.275)));
  }
  // dark green double-globe lamps along the street side of the approach
  for (const [lx, lz] of [[GX - 7.5, GAP[0] - 1.5], [GX - 9.5, GAP[1] + 3.5], [GX - 14, GZ + 22]]) globeLamp(lamp, glow, lx, lz);
  g.add(mesh(merge(white.map(clean))), mesh(merge(hedge.map(clean)), std({ roughness: 1 })), mesh(merge(dark.map(clean))), mesh(merge(barrier.map(clean)), std({ roughness: 0.4, metalness: 0.5 })), mesh(merge(booth.map(clean))), mesh(merge(lamp.map(clean))));
  g.add(new THREE.Mesh(merge(glow.map(clean)), warmGlow()));
  g.add(plant(shadeTree(95, [0x3f8a2a, 0x58a522]), [[GX - 12, GZ - 13], [GX - 12, GZ + 31]].map(([x, z], i) => ({ x, y: 0, z, s: 0.8, ry: i }))));
}

// ---------------------------------------------------------------- the south corner: café, parasol terrace, motorbike lot

// the café terrace at the south end (satellite): about ten round cream parasols over small round tables, on a paved deck over the water's edge.
// The deck runs on from the wharf platform (z 26) so the café's river half stands on it too, with a white rail along the water.
const DECK = { x0: -3.5, x1: 12, z0: 26, z1: 49.5 };
function terrace(g) {
  const parts = [], rnd = rng(77), dw = DECK.x1 - DECK.x0, dd = DECK.z1 - DECK.z0, dx = (DECK.x0 + DECK.x1) / 2, dz = (DECK.z0 + DECK.z1) / 2;
  parts.push(box(dw, 0.7, dd, 0x6f757a, dx, -0.4, dz), box(dw + 0.2, 0.12, dd + 0.2, 0xc9c5b8, dx, -0.02, dz));
  for (let i = 0; i <= 5; i++) parts.push(box(0.04, 0.02, dd, 0xa9a69b, -3 + i * 2.6, 0.05, dz));
  rail(parts, [[11.8, G + 0.05, DECK.z0], [11.8, G + 0.05, DECK.z1 - 0.1], [0.2, G + 0.05, DECK.z1 - 0.1]]);
  for (let i = 0; i < 9; i++) { // three rows only: a fourth row stood past the deck's south edge, over the water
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
  // Street View (Mar 2026): the café stands out at the road end of the wharf, level with the ticket pavilion, behind its lawn and a row of oil palms
  const X0 = -19, X1 = -9, Z0 = 35, Z1 = 48;
  stone.push(box(X1 - X0, 1.2, Z1 - Z0, 0xb59f7e, (X0 + X1) / 2, 0.6, (Z0 + Z1) / 2));
  for (let z = Z0 + 1; z < Z1; z += 1.6) stone.push(box(0.1, 0.4, 0.7, 0x9a8663, X0 - 0.03, 0.5 + (z % 3) * 0.12, z));
  glass.push(box(X1 - X0 - 0.6, 2.8, Z1 - Z0 - 0.6, 0x2c3b46, (X0 + X1) / 2, 2.6, (Z0 + Z1) / 2));
  stone.push(box(X1 - X0 - 0.3, 3.1, 0.14, 0x8a7352, (X0 + X1) / 2, 2.75, Z1 - 0.12), box(X1 - X0 - 0.3, 0.12, 0.2, 0x5f4c33, (X0 + X1) / 2, 4.3, Z1 - 0.1)); for (let x = X0 + 0.9; x < X1 - 0.5; x += 0.55) timber.push(box(0.05, 3.1, 0.06, 0x6b5638, x, 2.75, Z1 - 0.03)); // closed plank south wall, so the glowing glass core is not bare at night
  { // the north end, seen from the wharf: the lit café behind framed glass and a flower box under it (it was one dark sheet)
    const w = X1 - X0 - 0.8, panes = [0, 1].map((k) => shopPane(w / 2, 2.8, 0, 0, 0, k).rotateY(Math.PI).translate((X0 + X1) / 2 + (k - 0.5) * w / 2, 2.6, Z0 + 0.26));
    g.add(new THREE.Mesh(mergeGeometries(panes), shopMaterial()));
    for (let k = 0; k <= 6; k++) timber.push(box(0.1, 2.9, 0.12, 0x4a3426, X0 + 0.4 + k * w / 6, 2.6, Z0 + 0.2));
    timber.push(box(w, 0.1, 0.12, 0x4a3426, (X0 + X1) / 2, 3.35, Z0 + 0.2), box(w + 0.3, 0.12, 0.3, 0x5f4c33, (X0 + X1) / 2, 1.24, Z0 + 0.1), box(w, 0.6, 0.8, 0x7a5a3c, (X0 + X1) / 2, 0.36, Z0 - 0.55));
    const r = rng(883), leaf = [], bloom = [];
    for (let x = X0 + 0.7; x < X1 - 0.6; x += 0.42) (r() < 0.4 ? bloom : leaf).push({ x, y: 0.64, z: Z0 - 0.55 + r.range(-0.18, 0.18), ry: r() * 6, s: r.range(0.7, 0.95) });
    g.add(instances(shrub(884, [0x2f6f2c, 0x3f8a38, 0x5a9a48]), leafMaterial, leaf, false), instances(flowerClump(885, 0xe8604c), leafMaterial, bloom, false));
  }
  for (let z = Z0 + 0.3; z <= Z1; z += 2.6) timber.push(box(0.14, 3.1, 0.14, 0x4a3426, X0 + 0.1, 2.75, z), box(0.14, 3.1, 0.14, 0x4a3426, X1 - 0.1, 2.75, z));
  // flat roof: a slab that sits a few mm above the fascia tops (they were coplanar, so the roof flickered), a grey waterproof membrane inset, a coping ring round the edge, two vents, a skylight and a drain
  { const rw = X1 - X0 + 3.4, rd = Z1 - Z0 + 3.2, rcx = (X0 + X1) / 2, rcz = (Z0 + Z1) / 2;
    timber.push(box(rw, 0.52, rd, 0x8a6a46, rcx, 4.76, rcz), box(rw - 0.5, 0.03, rd - 0.5, 0x6f6a60, rcx, 5.045, rcz));
    timber.push(box(rw + 0.1, 0.16, 0.22, 0x5f4c33, rcx, 5.1, rcz - rd / 2 + 0.11), box(rw + 0.1, 0.16, 0.22, 0x5f4c33, rcx, 5.1, rcz + rd / 2 - 0.11), box(0.22, 0.16, rd, 0x5f4c33, rcx - rw / 2 + 0.11, 5.1, rcz), box(0.22, 0.16, rd, 0x5f4c33, rcx + rw / 2 - 0.11, 5.1, rcz));
    for (let t = -rw / 2 + 1.0; t < rw / 2 - 0.5; t += 1.1) timber.push(box(0.04, 0.012, rd - 0.6, 0x5e5a52, rcx + t, 5.065, rcz));   // membrane seams
    for (const [vx, vz] of [[rcx + 3.2, rcz - 3.5], [rcx + 3.2, rcz + 3.8]]) stone.push(cyl(0.2, 0.2, 0.5, 0xb7bcc0, vx, 5.3, vz, 10), cyl(0.3, 0.3, 0.06, 0x8d9296, vx, 5.58, vz, 10));
    stone.push(box(1.6, 0.35, 1.2, 0xd9dcde, rcx + 2.6, 5.23, rcz), box(1.4, 0.04, 1.0, 0x4d6a78, rcx + 2.6, 5.43, rcz), cyl(0.12, 0.12, 0.05, 0x3a3d42, rcx - 0.5, 5.07, rcz + 1.2, 10)); }
  {
    const cz = (Z0 + Z1) / 2, D = Z1 - Z0 + 3.2, tan = 0xa28b57;
    timber.push(box(0.5, 1.3, D, tan, X0 - 1.6, 4.35, cz), box(X1 - X0 + 3.4, 1.3, 0.5, tan, (X0 + X1) / 2, 4.35, Z0 - 1.6), box(0.55, 0.12, D + 0.1, 0x6b5a38, X0 - 1.6, 3.7, cz));
    const tilt = 0.109, sx = X0 + 1.2;
    for (let z = Z0 - 1.5; z <= Z1 + 1.5; z += 0.17) timber.push(box(6.5, 0.05, 0.075, 0x8a6740, sx, 5.55, z, 0, 0, tilt));
    for (const x of [X0 - 1.6, X0 + 0.5, X0 + 2.6]) timber.push(box(0.1, 0.12, D, 0x4a3426, x, 5.55 + (x - sx) * Math.tan(tilt) - 0.08, cz));
    for (let z = Z0 - 1.2; z <= Z1 + 1.3; z += 2.2) timber.push(box(0.1, 0.34, 0.1, 0x4a3426, X0 - 1.6, 5.15, z));
    for (let k = 0; k < 4; k++) timber.push(box(0.55, 3.9, 0.17, k % 2 ? 0xa56d3a : 0xb4784a, X0 - 0.3, 1.95, Z0 + 0.1 + k * 0.17));
    const Zc = Z0 + 7.3, ry = 1.75, rx = 2.0, N = 16, pt = (a) => [Zc + Math.cos(a) * rx, 1.3 + Math.sin(a) * ry];
    for (let n = 0; n < N; n++) { const [z1, y1] = pt(n / N * Math.PI), [z2, y2] = pt((n + 1) / N * Math.PI), L = Math.hypot(z2 - z1, y2 - y1) + 0.06; timber.push(box(0.34, 0.3, L, 0x8e5d32, X0 - 0.38, (y1 + y2) / 2, (z1 + z2) / 2, 0, Math.atan2(-(y2 - y1), z2 - z1))); }
    for (const dz of [-2.0, 2.0]) timber.push(box(0.34, 1.3, 0.3, 0x8e5d32, X0 - 0.38, 0.65, Zc + dz));
    glass.push(box(0.06, 2.5, 3.9, 0x7fa0a6, X0 - 0.12, 2.0, Zc));
    timber.push(box(0.55, 0.1, 3.9, 0x7a4f2a, X0 - 0.5, 1.05, Zc), box(0.55, 0.55, 3.9, 0x6d675e, X0 - 0.5, 0.38, Zc));
    glow.push(box(0.04, 0.42, 0.55, 0x8fe0c4, X0 - 0.14, 1.55, Zc - 1.1), box(0.04, 0.42, 0.55, 0x8fe0c4, X0 - 0.14, 1.55, Zc - 0.4), box(0.04, 0.42, 0.55, 0x8fe0c4, X0 - 0.14, 1.55, Zc + 0.3), box(0.04, 0.35, 0.5, 0xffe9b8, X0 - 0.14, 2.6, Zc + 1.2));
    for (let k = 0; k < 8; k++) dark.push(ball(0.3 + (k % 3) * 0.05, k % 2 ? 0x3f8a3a : 0x2f6f32, X0 - 0.6, 0.78 + (k % 2) * 0.12, Zc - 1.75 + k * 0.5, 1));
    const embl = canvasTexture(2048, 160, (c) => { c.fillStyle = '#a28b57'; c.fillRect(0, 0, 2048, 160);
      c.fillStyle = 'rgba(255,248,224,0.08)'; for (let y = 0; y < 160; y += 5) c.fillRect(0, y, 2048, 1);
      const leaf = (x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#eee6cf'; c.beginPath(); c.ellipse(-10, 0, 28, 11, -0.5, 0, 6.3); c.fill(); c.beginPath(); c.ellipse(12, -6, 24, 9, 0.3, 0, 6.3); c.fill(); c.restore(); };
      const bean = (x, y) => { c.fillStyle = '#d9cfa8'; c.beginPath(); c.arc(x, y, 22, 0, 6.3); c.fill(); c.strokeStyle = '#a28b57'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 10, y + 14); c.quadraticCurveTo(x + 6, y, x + 10, y - 14); c.stroke(); };
      [[0.07, 0], [0.31, 1], [0.52, 0], [0.74, 1], [0.93, 0]].forEach(([u, t]) => (t ? bean(u * 2048, 70) : leaf(u * 2048, 70, -0.3)));
    }, { repeat: false, srgb: true });
    const em = new THREE.Mesh(new THREE.PlaneGeometry(D, 1.3), new THREE.MeshStandardMaterial({ map: embl, roughness: 0.7 })); em.position.set(X0 - 1.87, 4.35, cz); em.rotation.y = -Math.PI / 2; g.add(em);
    const kn = lettering(4.6, 1.15, 'KATINAT', '#e8dcc0', null); kn.position.set(X0 - 1.4, 6.3, Z0 + 5.8); kn.rotation.y = -Math.PI / 2; g.add(kn); { const kb = lettering(4.6, 1.15, 'KATINAT', '#e8dcc0', null); kb.position.set(X0 - 1.32, 6.3, Z0 + 5.8); kb.rotation.y = Math.PI / 2; g.add(kb); boostAtNight(kb.material, 0.12, 0.25); } boostAtNight(kn.material, 0.12, 0.25);
    const ks = lettering(4.6, 1.15, 'KATINAT', '#3d2e1e', null); ks.position.set(X0 - 1.34, 6.25, Z0 + 5.84); ks.rotation.y = -Math.PI / 2; g.add(ks);
    const tp = lettering(2.9, 0.42, 'COFFEE & TEA HOUSE', '#6c5a3a', '#e3d9bd'); tp.position.set(X0 - 1.45, 5.55, Z0 + 5.8); tp.rotation.y = -Math.PI / 2; g.add(tp);
    timber.push(box(0.06, 0.8, 0.06, 0x4a4f54, X0 - 1.42, 5.6, Z0 + 3.9), box(0.06, 0.8, 0.06, 0x4a4f54, X0 - 1.42, 5.6, Z0 + 7.7));
    const poster = canvasTexture(256, 420, (c) => { const gr = c.createLinearGradient(0, 0, 0, 420); gr.addColorStop(0, '#6fb84a'); gr.addColorStop(1, '#2f7a34'); c.fillStyle = gr; c.fillRect(0, 0, 256, 420);
      c.fillStyle = '#fbf3da'; c.font = 'italic 700 58px Georgia, serif'; c.textAlign = 'center'; c.fillText('Matcha', 128, 70); c.fillText('Bắp-bì', 128, 132);
      c.fillStyle = '#d9a43a'; c.fillRect(100, 170, 56, 150); c.fillStyle = '#e7c76a'; c.fillRect(106, 150, 44, 40); c.fillStyle = '#b8e07a'; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(60 + k * 12, 400); c.quadraticCurveTo(80 + k * 30, 250, 36 + k * 60, 190); c.lineTo(52 + k * 60, 192); c.quadraticCurveTo(96 + k * 22, 270, 76 + k * 12, 400); c.fill(); } }, { repeat: false, srgb: true });
    const bd = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.4), new THREE.MeshStandardMaterial({ map: poster, roughness: 0.6 })); bd.position.set(X0 - 3.0, 0.82, Z0 + 9.2); bd.rotation.y = -Math.PI / 2; g.add(bd);
    timber.push(box(0.07, 1.5, 0.96, 0x474b4f, X0 - 2.95, 0.8, Z0 + 9.2));
  }
  // the real stone cladding: irregular tan ashlar on the road face of the base, with a darker plinth
  { const stoneMat = new THREE.MeshStandardMaterial({ roughness: 0.92, map: canvasTexture(256, 128, (c, w, h) => { const r = rng(808); c.fillStyle = '#6f5f48'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { let x = -r() * 30; while (x < w) { const bw = 26 + r() * 34; const t = 150 + r() * 50; c.fillStyle = `rgb(${t},${t - 18},${t - 52})`; c.fillRect(x + 1, y + 1, bw - 2, 14); x += bw; } } }) });
    stoneMat.map.repeat.set(5, 1);
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.5, Z1 - Z0), stoneMat); w.position.set(X0 - 0.12, 0.75, (Z0 + Z1) / 2); g.add(w);
    const tg = new THREE.BoxGeometry(0.4, 3.7, 5.6), uv = tg.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * 0.43, uv.getY(q) * 2.85);
    const tw = new THREE.Mesh(tg, stoneMat); tw.position.set(X0 - 0.15, 1.85, Z0 + 2.8); g.add(tw); }
  // outside tables and chairs along the front
  for (let z = Z0 + 1.5; z < Z1; z += 2.6) for (const x of [X0 - 1.8, X0 - 3.4]) { chairs.push(cyl(0.4, 0.4, 0.05, 0xcfd3d6, x, 0.78, z, 8), cyl(0.04, 0.04, 0.75, 0x8d959c, x, 0.4, z, 6)); for (const o of [-0.8, 0.8]) { const cz = z + o, sg = Math.sign(o); chairs.push(box(0.42, 0.05, 0.42, 0xb4babf, x, 0.48, cz), box(0.42, 0.4, 0.05, 0xaab0b5, x, 0.72, cz + sg * 0.2)); for (const [lx, lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) chairs.push(box(0.035, 0.46, 0.035, 0x8d959c, x + lx, 0.23, cz + lz)); } }
  // inside, behind the glass: rows of pendant lamps and tables with chairs, a long bench along the back wall
  for (let z = Z0 + 5.2; z < Z1 - 0.6; z += 2.1) for (const x of [X0 + 2.6, X0 + 5.2, X0 + 7.6]) {
    glow.push(ball(0.2, 0xffd08a, x, 3.55, z, 1)); dark.push(cyl(0.012, 0.012, 0.8, 0x2a2a2a, x, 4.1, z, 4));
    chairs.push(cyl(0.34, 0.34, 0.04, 0xb9bfc3, x, 0.75, z, 10), cyl(0.04, 0.04, 0.72, 0x8d959c, x, 0.38, z, 6));
    for (const o of [-0.7, 0.7]) { const sg = Math.sign(o); chairs.push(box(0.4, 0.05, 0.4, 0xaab0b5, x, 0.47, z + o), box(0.4, 0.38, 0.04, 0xaab0b5, x, 0.7, z + o + sg * 0.19)); for (const [lx, lz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) chairs.push(box(0.03, 0.45, 0.03, 0x8d959c, x + lx, 0.23, z + o + lz)); }
  }
  glow.push(box(0.04, 0.18, Z1 - Z0 - 5.6, 0xfff0c8, X1 - 0.5, 3.4, (Z0 + Z1) / 2 + 2.4), box(0.04, 0.18, Z1 - Z0 - 5.6, 0xfff0c8, X0 + 1.2, 3.5, (Z0 + Z1) / 2 + 2.4));
  chairs.push(box(0.5, 0.45, Z1 - Z0 - 5.6, 0x6d5a3e, X1 - 0.8, 0.23, (Z0 + Z1) / 2 + 2.4), box(0.12, 0.5, Z1 - Z0 - 5.6, 0x8a7550, X1 - 0.55, 0.72, (Z0 + Z1) / 2 + 2.4));
  { // the terrace edge (Street View, Mar 2026): grey setts under the tables, a long planter of hydrangeas and variegated shrubs, bamboo posts under the fascia, a steel railing along the river
    const setts = canvasTexture(256, 256, (c) => { const r = rng(515); c.fillStyle = '#6f7274'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 16) for (let x = ((y / 16) % 2) * 8; x < 256; x += 16) { const v = 118 + Math.floor(r() * 34); c.fillStyle = `rgb(${v},${v + 2},${v + 4})`; c.fillRect(x + 1, y + 1, 14, 14); } }, { repeat: true, srgb: true });
    setts.repeat.set(5, 8);
    const px0 = X0 - 7.2, px1 = X0 + 0.1, pz0 = Z0 + 0.2, pz1 = Z1 + 0.5;
    const pave = new THREE.Mesh(new THREE.BoxGeometry(px1 - px0, 0.1, pz1 - pz0), new THREE.MeshStandardMaterial({ map: setts, roughness: 0.9 })); pave.position.set((px0 + px1) / 2, 0.19, (pz0 + pz1) / 2); g.add(pave);
    const edge = [], rail = [], fl = [];
    const hr = rng(909), HY = [0x9db4e8, 0xb7c6f0, 0xe8a8c8, 0xc9d8f4, 0x8fb0e0];
    const hyd = [[], [], [], []], base = [];
    const planter = (x, z0b, z1b) => { edge.push(box(0.8, 0.6, z1b - z0b, 0xb9b6ac, x, 0.45, (z0b + z1b) / 2), box(0.9, 0.06, z1b - z0b + 0.1, 0xd0cdc3, x, 0.78, (z0b + z1b) / 2));
      for (let z = z0b + 0.25; z < z1b; z += 0.42) { base.push({ x: x + (hr() - 0.5) * 0.2, y: 0.8, z: z + (hr() - 0.5) * 0.15, ry: hr() * 6, s: 0.85 + hr() * 0.3 }); hyd[Math.floor(hr() * 4)].push({ x: x + (hr() - 0.5) * 0.3, y: 0.98 + hr() * 0.08, z: z + 0.1 + (hr() - 0.5) * 0.2, ry: hr() * 6, s: 1.0 + hr() * 0.35 }); } };
    planter(X0 - 7.0, Z0 + 0.6, Z0 + 6.4); planter(X0 - 7.0, Z0 + 9.6, Z1 - 0.2);
    // bamboo posts under the fascia
    for (let z = Z0 - 1.3; z <= Z1 + 1.4; z += 4.35) edge.push(cyl(0.07, 0.08, 3.7, 0xcdb98a, X0 - 1.6, 1.85, z, 7), cyl(0.09, 0.09, 0.06, 0x8a7a52, X0 - 1.6, 1.0, z, 7), cyl(0.09, 0.09, 0.06, 0x8a7a52, X0 - 1.6, 2.4, z, 7));
    // steel railing: posts, three rails and a top rail along the river edge and its return on the road side
    const fence = (xa, za, xb, zb) => { const L = Math.hypot(xb - xa, zb - za), n = Math.max(2, Math.round(L / 1.4)), ry = Math.atan2(xb - xa, zb - za);
      for (let k = 0; k <= n; k++) { const t = k / n; rail.push(cyl(0.03, 0.03, 1.05, 0x2f3438, xa + (xb - xa) * t, 0.62, za + (zb - za) * t, 6)); }
      for (const y of [0.35, 0.7, 1.0]) rail.push(box(0.04, 0.04, L, 0x2f3438, (xa + xb) / 2, y + 0.1, (za + zb) / 2, ry)); rail.push(box(0.07, 0.04, L, 0x23272a, (xa + xb) / 2, 1.16, (za + zb) / 2, ry)); };
    // (no railing on the west part: it crossed the lawn and the riverwalk's end, user asked for it removed)
    fence(X0 - 7.2, Z1 + 0.62, X0 + 0.1, Z1 + 0.62); // the terrace's own south edge (the setts end here)
    fence(X0 + 0.1, Z1 + 0.62, DECK.x0 + 0.1, Z1 + 0.62); // on along the lawn south of Katinat to the deck rail
    g.add(mesh(merge(edge.map(clean)), std({ roughness: 0.75 })), mesh(merge(rail.map(clean)), std({ roughness: 0.4, metalness: 0.5 })));
    // hydrangeas and shade-loving shrubs as real leaf-and-bloom clumps (not painted balls): dark leafy base plus four bloom colours
    g.add(instances(shrub(731, [0x2f6f2c, 0x3f8a34, 0x5a9a44]), leafMaterial, base), instances(flowerClump(732, 0x8aa6e8), leafMaterial, hyd[0]), instances(flowerClump(733, 0xe8a0c8), leafMaterial, hyd[1]), instances(flowerClump(734, 0xb9a4e8), leafMaterial, hyd[2]), instances(flowerClump(735, 0xeef2fb), leafMaterial, hyd[3]));
  }
  { // river face: lit glazing (interior silhouettes, pendant glow, double doors), khaki fascia, timber mullions, tables and chairs on the plaza
    const cz = (Z0 + Z1) / 2, D = Z1 - Z0, tan = 0xa28b57;
    const fac = canvasTexture(1024, 256, (c) => {
      const gr = c.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#2b3b44'); gr.addColorStop(1, '#17222a'); c.fillStyle = gr; c.fillRect(0, 0, 1024, 256);
      const r = rng(323); c.fillStyle = 'rgba(255,214,150,0.30)'; c.fillRect(0, 0, 1024, 90);
      for (let x = 30; x < 1024; x += 78) { c.fillStyle = 'rgba(255,224,170,0.85)'; c.beginPath(); c.arc(x + r() * 20, 50 + r() * 22, 7, 0, 6.3); c.fill(); }
      for (let x = 20; x < 1020; x += 96) { c.fillStyle = 'rgba(8,12,15,0.8)'; c.fillRect(x, 168, 50, 6); c.fillRect(x + 22, 174, 5, 60); const h = r(); if (h < 0.6) { c.fillStyle = ['#5a4638', '#2a3a52', '#8a4a40', '#d9d3c4'][Math.floor(r() * 4)]; c.fillRect(x + 6, 112 + r() * 8, 36, 56); c.beginPath(); c.arc(x + 24, 100 + r() * 6, 12, 0, 6.3); c.fillStyle = '#c99a78'; c.fill(); } }
      c.fillStyle = '#4a3426'; for (let x = 0; x <= 1024; x += 1024 / 5) c.fillRect(x - 5, 0, 10, 256);
      c.fillStyle = 'rgba(255,255,255,0.10)'; c.fillRect(0, 0, 1024, 14);
    }, { repeat: false, srgb: true });
    const fm = new THREE.MeshStandardMaterial({ map: fac, roughness: 0.2, metalness: 0.2, emissive: 0xffffff, emissiveMap: fac, emissiveIntensity: 0.02 });
    boostAtNight(fm, 0.02, 0.2);
    const fp = new THREE.Mesh(new THREE.PlaneGeometry(D - 0.4, 2.9), fm); fp.position.set(X1 - 0.27, 2.6, cz); fp.rotation.y = Math.PI / 2; g.add(fp);
    timber.push(box(0.5, 1.3, D + 3.2, tan, X1 + 1.6, 4.35, cz), box(0.55, 0.12, D + 3.3, 0x6b5a38, X1 + 1.6, 3.7, cz));
    for (let z = Z0 - 1.3; z <= Z1 + 1.4; z += 4.35) timber.push(cyl(0.07, 0.08, 3.7, 0xcdb98a, X1 + 1.6, 1.85, z, 7));
    for (let z = Z0 + 0.3; z <= Z1; z += 2.6) timber.push(box(0.16, 3.2, 0.16, 0x4a3426, X1 - 0.28, 2.0, z));
    for (const dz of [-0.55, 0.55]) timber.push(box(0.08, 2.2, 1.0, 0x1f2a30, X1 - 0.26, 1.2, cz + 2.0 + dz * 1.0), box(0.06, 0.05, 0.3, 0xc9ccce, X1 - 0.22, 1.1, cz + 2.0 + dz * 0.2));
    glow.push(box(0.04, 0.12, D - 1.0, 0xfff0c8, X1 - 0.3, 3.9, cz));
    for (let z = Z0 - 1.3; z < Z1 + 1.4 - 0.1; z += 4.35) for (let k = 0; k <= 12; k++) { const t = k / 12; glow.push(ball(0.04, 0xffe3a8, X1 + 1.75, 3.55 - Math.sin(t * Math.PI) * 0.38, z + t * 4.35, 1)); if (k % 4 === 2) timber.push(cyl(0.004, 0.004, 0.2, 0x2a2d30, X1 + 1.75, 3.5 - Math.sin(t * Math.PI) * 0.38, z + t * 4.35, 3)); }
    timber.push(box(0.02, 0.02, D + 3.2, 0x2a2d30, X1 + 1.75, 3.6, cz));
    // timber deck under the tables (the photo: a wide plank terrace, not bare turf): plank texture, a dark nosing, steps down to the lawn at the ends
    { const dk = canvasTexture(256, 256, (c) => { const r = rng(881); c.fillStyle = '#8a6a48'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 21) { const v = 118 + Math.floor(r() * 40); c.fillStyle = `rgb(${v + 20},${v - 8},${v - 40})`; c.fillRect(0, y + 1, 256, 19); c.fillStyle = 'rgba(40,24,12,0.35)'; c.fillRect(0, y, 256, 1.5); for (let k = 0; k < 3; k++) { c.fillStyle = 'rgba(60,36,20,0.18)'; c.fillRect(r() * 256, y + 3 + r() * 12, 30 + r() * 60, 1); } c.fillStyle = 'rgba(30,18,10,0.4)'; c.fillRect(((y * 7) % 200) + 20, y + 1, 1.5, 19); } }, { srgb: true });
      dk.repeat.set(2, 4); const dm = new THREE.MeshStandardMaterial({ map: dk, roughness: 0.78 });
      const deck = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.12, D + 1.9), dm); deck.position.set(X1 + 2.75, 0.17, cz - 0.55); deck.receiveShadow = true; g.add(deck);
      stone.push(box(0.14, 0.2, D + 2.0, 0x3a2c20, X1 + 5.3, 0.16, cz - 0.55), box(5.1, 0.2, 0.14, 0x3a2c20, X1 + 2.75, 0.16, Z0 - 1.55), box(5.1, 0.2, 0.14, 0x3a2c20, X1 + 2.75, 0.16, Z1 + 0.42)); }
    const yb = 0.23;   // top of the deck
    for (let z = Z0 + 2.0; z < Z1 - 0.5; z += 2.6) for (const x of [X1 + 1.3, X1 + 3.2]) {
      // round bistro table: pedestal on a weighted foot, a rimmed top, a bud vase with a flower
      chairs.push(cyl(0.23, 0.25, 0.04, 0x4a4e53, x, yb + 0.02, z, 12), cyl(0.035, 0.05, 0.7, 0x6f777c, x, yb + 0.39, z, 8), cyl(0.4, 0.4, 0.035, 0xd9dcde, x, yb + 0.745, z, 16), cyl(0.43, 0.43, 0.02, 0x8d959c, x, yb + 0.72, z, 16), cyl(0.035, 0.045, 0.12, 0x2f7a6a, x + 0.1, yb + 0.82, z + 0.05, 8), ball(0.045, 0xe8567a, x + 0.1, yb + 0.92, z + 0.05, 1), cyl(0.06, 0.06, 0.03, 0xf6f5f0, x - 0.12, yb + 0.775, z - 0.08, 8));
      for (const o of [-0.78, 0.78]) { const sg = Math.sign(o), cz2 = z + o;
        // café chair: padded seat, four tapering legs with foot caps, two uprights, a curved top rail and two slats
        chairs.push(soft(0.42, 0.06, 0.42, 0.025, 0x9fb4b8, x, yb + 0.46, cz2), soft(0.36, 0.03, 0.36, 0.012, 0xf0ece0, x, yb + 0.5, cz2));
        for (const [lx, lz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) chairs.push(cyl(0.016, 0.024, 0.45, 0x3a3d42, x + lx, yb + 0.225, cz2 + lz, 6));
        for (const lx of [-0.18, 0.18]) chairs.push(cyl(0.016, 0.016, 0.42, 0x3a3d42, x + lx, yb + 0.7, cz2 + sg * 0.19, 6));
        chairs.push(soft(0.42, 0.07, 0.03, 0.012, 0x9fb4b8, x, yb + 0.92, cz2 + sg * 0.19), soft(0.34, 0.035, 0.02, 0.008, 0x9fb4b8, x, yb + 0.78, cz2 + sg * 0.19), soft(0.34, 0.035, 0.02, 0.008, 0x9fb4b8, x, yb + 0.66, cz2 + sg * 0.19));
      }
    }
  }
  // planter bowl with a clipped bonsai
  const BOWL = { x: X1 + 1.8, z: Z1 - 1 };   // at the café's river end, as in the photo
  stone.push(cyl(1.5, 0.9, 0.9, 0xb85a44, BOWL.x, 0.55, BOWL.z, 14), cyl(0.5, 0.7, 0.6, 0x9a4a38, BOWL.x, 0.1, BOWL.z, 10));
  stone.push(cyl(1.58, 1.52, 0.12, 0xc4694f, BOWL.x, 1.04, BOWL.z, 18), cyl(1.4, 1.4, 0.05, 0x3a2a1c, BOWL.x, 1.06, BOWL.z, 18), cyl(1.52, 1.4, 0.05, 0x9a4a38, BOWL.x, 0.62, BOWL.z, 18));
  for (let k = 0; k < 7; k++) { const a = k * 0.9; stone.push(ball(0.12 + (k % 3) * 0.04, k % 2 ? 0x8d8a82 : 0xa7a39a, BOWL.x + Math.cos(a) * 0.95, 1.12, BOWL.z + Math.sin(a) * 0.95, 1)); }
  for (let i = 0; i < 6; i++) dark.push(cyl(0.11, 0.11, 0.95, 0x20242a, X0 - 6, 0.55, Z0 + 1 + i * 3, 8));
  for (const lz of [Z0 + 2, Z1 - 2]) globeLamp(lamp, glow, X0 - 7.2, lz);
  g.add(mesh(merge(stone.map(clean))), new THREE.Mesh(merge(glass.map(clean)), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.5 }), 0xffc27a, 0.75)), mesh(merge(timber.map(clean))), mesh(merge(dark.map(clean))), mesh(merge(lamp.map(clean))), mesh(merge(chairs.map(clean))));
  g.add(new THREE.Mesh(merge(glow.map(clean)), warmGlow()));
  g.add(instances(shrub(141, [0x2f7a2a, 0x3f8a32]), leafMaterial, [{ x: BOWL.x, y: 0.9, z: BOWL.z, s: 0.8, ry: 1 }, { x: BOWL.x, y: 1.3, z: BOWL.z, s: 0.55, ry: 2 }]));
  g.add(plant(oilPalm(142), [0, 1, 2, 3].map((i) => ({ x: X0 - 5, y: 0.2, z: Z0 + 1.5 + i * 3.1, ry: i * 1.3, s: 1.05 + (i % 2) * 0.14 }))));
  { const fb = []; for (let i = 0; i < 4; i++) for (let k = 0; k < 90; k++) { const t = k / 90, a = t * Math.PI * 2 * 11 + i; fb.push(ball(0.02, 0xfff1d0, X0 - 5 + Math.cos(a) * 0.42, 0.25 + t * 3.1, Z0 + 1.5 + i * 3.1 + Math.sin(a) * 0.42, 0)); }
    g.add(new THREE.Mesh(merge(fb.map(clean)), tintedGlow(1.4))); }
  // the lawn in front of the café (south of the ticket hall and the green pavilion, west to the hedge line), with a curving brick path with
  // white dashes from the hall's south end to the café tables
  const lawn = [box(10, 0.12, 13, 0x5f9838, -28, 0.08, 41.5), box(10.6, 0.08, 13.6, 0x9a9a92, -28, 0.05, 41.5)], brick = [], dash = [];
  const kerb = [box(0.22, 0.16, 13.6, 0xaaaba6, -33.1, 0.1, 41.5), box(10.6, 0.16, 0.22, 0xaaaba6, -28, 0.1, 48.1)];
  g.add(mesh(merge(kerb.map(clean))));
  // a plain dark sign on a post at the lane corner (generic wording, no brand)
  { const sp = [cyl(0.05, 0.05, 2.0, 0x3a3d42, -30.2, 1.0, 33.6, 6), box(0.08, 0.9, 1.3, 0x23272b, -30.2, 2.0, 33.6)]; g.add(mesh(merge(sp.map(clean))));
    const sg = lettering(1.2, 0.8, 'KHU VỰC CẤM ĐẬU XE', '#f2f2ee', '#23272b'); sg.position.set(-30.26, 2.0, 33.6); sg.rotation.y = -Math.PI / 2; g.add(sg); }
  const BP = [[-31, 34.8], [-28.5, 37.8], [-25.5, 40.8], [-22.4, 43.5]];
  const bez = (t) => { const u = 1 - t, f = (k) => u * u * u * BP[0][k] + 3 * u * u * t * BP[1][k] + 3 * u * t * t * BP[2][k] + t * t * t * BP[3][k]; return [f(0), f(1)]; };
  const SEG = 12;
  for (let i = 0; i < SEG; i++) {
    const a = bez(i / SEG), b = bez((i + 1) / SEG), dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), w = 2.1 + 1.5 * (i / SEG);
    const ry = Math.atan2(dx, dz), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    brick.push(box(w, 0.05, len + 0.12, i % 2 ? 0x95979a : 0x88898c, mx, 0.17, mz, ry));
    if (i % 2 === 0) dash.push(box(0.5, 0.012, 0.22, 0xdfe2e3, mx - 0.3, 0.2, mz, ry), box(0.5, 0.012, 0.22, 0xdfe2e3, mx + 0.4, 0.2, mz + 0.3, ry));
  }
  g.add(mesh(merge(brick.map(clean))), mesh(merge(dash.map(clean))), mesh(merge(lawn.map(clean)), grassMat()));
}

// the motorbike lot (bãi gửi xe) south of the café lawn: painted bays in three rows, a barrier arm and booth, a blue sign, a low hedge, shade trees.
// It starts at z 33 so it stays clear of the café's tables, palms and lamps; the bikes are drawn by life.js from BD_BIKES.
export const BD_BIKES = [];

// ---------------------------------------------------------------- north of the station: car park and green-roofed block, the road verge

// the grass verge between the road and the hedge wall north of the gate (Street View, Apr 2022): a mid-grey brick footpath with white dashes
// running NORTH-SOUTH, a tall dark-grey granite utility pillar with a lighter cap, dark-green double-globe lamps, black bollards along the path,
// flame trees along the kerb, palms against the hedge, yellow-flowering and mixed shrubs. World coordinates.
function cornerGarden() {
  const g = new THREE.Group(), stone = [], dark = [], lamp = [], glow = [];
  const random = rng(113), shrubs = [], yellow = [], palms = [], trees = [];
  const X0 = -300, X1 = -280.5, Z0 = 452, Z1 = 527;
  const KERB = [[433, -289], [454, -293], [467, -294.1], [490, -297], [499, -297], [529, -300], [560, -302]], kerbX = (z) => { const i = Math.max(1, KERB.findIndex((k) => k[0] >= z)), [a, x] = KERB[i - 1], [b, X] = KERB[i]; return x + (X - x) * (z - a) / (b - a); };   // east kerb of the road, from the map
  const pv = new THREE.Mesh(new THREE.PlaneGeometry(Z1 - Z0 - 2, 2.8).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.95, map: canvasTexture(128, 32, (c, w, h) => { c.fillStyle = '#8e9093'; c.fillRect(0, 0, w, h); for (let x = 0; x < 8; x++) { c.fillStyle = x % 2 ? '#9a9c9f' : '#85878a'; c.fillRect(x * 16, 0, 15, h); } c.fillStyle = '#d4d4d0'; for (let x = 0; x < 4; x++) c.fillRect(8 + x * 32, 13, 14, 5); }) }));
  pv.material.map.repeat.set(1, 14); pv.position.set(-285.2, 0.175, (Z0 + Z1) / 2); g.add(pv);
  g.add(mesh(merge([box(X1 - X0 - 1, 0.1, Z1 - Z0 + 1, 0x5f9838, (X0 + X1) / 2 - 0.5, 0.11, (Z0 + Z1) / 2)].map(clean)), grassMat()));
  { // the lawn across from the statue was one bare slab: long flower beds along the road kerb and the path, two shade trees and benches facing the
    // square, clear of both crossings (my own design)
    const kerbs = [], wood = [], iron = [], free = (x, z) => [493.7, 525.7].every((c) => Math.abs(z - c) > 3.4);
    for (const [road, z0, z1, s] of [[1, 457, 489.6, 1], [1, 497.8, 521.6, 2], [0, 470, 489.6, 3], [0, 498, 521.4, 4]]) {
      const at = road ? (z) => kerbX(z) + 0.7 : () => -290.6, zs = [z0, ...[467, 490, 499].filter((z) => z > z0 && z < z1), z1];
      const poly = [...zs.map((z) => [at(z), z]), ...zs.reverse().map((z) => [at(z) + 1.6, z])]; coping(poly, 0.17, kerbs, { w: 0.16 });
      g.add(beds(poly, 0.17, { seed: 40 + s, free, colours: s % 2 ? [0xef6a50, 0xfbf6ea, 0xef6a50] : [0xd8408c, 0xfbf6ea, 0xf2c230], rim: 2, step: 0.36, run: 8 }));
    }
    for (const z of [472, 505, 515]) { kerbs.push(box(1.5, 0.08, 3.0, 0xcfc7b8, -292.1, 0.18, z)); bench(-292.0, 0.2, z, 0, wood, iron, 2.2); }
    trees.push({ x: -294.4, y: 0, z: 510, ry: 2, s: 0.7 });
    g.add(mesh(merge(kerbs.map(clean)), std({ roughness: 0.85 })), mesh(merge(wood.map(clean)), std({ roughness: 0.75 })), mesh(merge(iron.map(clean)), std({ roughness: 0.5, metalness: 0.4 })));
  }
  // Land the existing zebras on the park footpath. These ramps follow the
  // waterfront-side skew of the Tôn Đức Thắng crossings.
  for (const [roadX, crossingZ] of [[-306,493],[-308.3,525]]) {
    const profile = [
      [8.87,2.31,.304], [9.02,2.31,.29], [9.85,2.31,.29],
      [11.3,1.7,.205], [Math.max(16,-285.8-roadX),1.65,.183],
    ];
    const rows = profile.map(([offset,half,height]) => {
      const middle = crossingZ + offset * Math.tan(.07);
      return [roadX+offset,-middle-half,-middle+half,height];
    });
    g.add(mesh(gradedQuayPaving(rows,0xd4cebe).rotateY(Math.PI/2),PAVING,false));
  }
  // Continue the longitudinal footpath across the change of pavement by the gate.
  g.add(mesh(gradedQuayPaving([
    [524.6,-286.52,-283.86,.181], [530,-287.48,-284.8,.178],
    [538,-289.08,-286.28,.168], [546,-289.72,-286.91,.169],
    [554,-290.15,-287.4,.178], [563,-291.6,-288.7,.185],
    [574,-293.8,-290.9,.225], [580,-295.8,-292.9,.236],
  ],0xcac5b9),PAVING,false));
  // the yellow-flowering fence itself is built by gate() from z 498 to the gap; north of it the car park has a low clipped hedge
  for (let z = Z0 + 4; z < 494; z += 9) shrubs.push({ x: -281.6, y: 0.05, z, ry: z, s: 0.9 });
  for (const z of [482, 466, 456, 498.5]) trees.push({ x: kerbX(z) + 3.4, y: 0, z, ry: z, s: 0.62 });   // (they stood at a fixed x, on the road where the kerb slants)
  // grey utility pillar with its cabinet and louvres on top
  stone.push(box(1.6, 3.6, 1.6, 0x7d8388, -282.3, 1.8, 500), box(2.0, 0.35, 2.0, 0x6b7176, -282.3, 3.75, 500), box(1.5, 1.2, 1.4, 0xc9c6bd, -282.3, 4.5, 500), box(2.1, 0.9, 1.9, 0x7d8388, -282.3, 5.55, 500), box(0.5, 0.5, 0.3, 0x9ea3a6, -283.2, 2.8, 500));
  // black bollard lights along the path and the double-globe lamps
  for (let z = Z0 + 2; z < Z1 - 1; z += 6) {
    dark.push(cyl(.11,.11,.95,0x20242a,-283.2,.55,z,8));
    // The ends of the existing bollard row stay clear of the two ramps.
    if (Math.abs(z+3-493.7)>2.4 && Math.abs(z+3-525.7)>2.4) {
      dark.push(cyl(.11,.11,.95,0x20242a,-287.3,.55,z+3,8));
    }
  }
  for (const lz of [462, 480, 512]) globeLamp(lamp, glow, -288.2, lz);
  g.add(mesh(merge(stone.map(clean)), std({ roughness: 0.85 })), mesh(merge(dark.map(clean))), mesh(merge(lamp.map(clean))));
  g.add(new THREE.Mesh(merge(glow.map(clean)), warmGlow()));
  g.add(instances(shrub(121, [0x3f8a2a, 0x58a522]), leafMaterial, shrubs), instances(shrub(122, [0x4a9a2a, 0xd9b81c, 0xf2c230]), leafMaterial, yellow), instances(flowerClump(123, 0xf2c230), leafMaterial, yellow.map((y) => ({ ...y, y: 0.7, s: y.s * 0.8 }))));
  g.add(plant(shadeTree(125, [0x4a9a20, 0x62ad24]), trees));
  return g;
}

// north of the station (satellite): a surface car park with about thirty cars along the road side, a long hedge wall, and the big flat-roofed block over the water edge with a green roof
function northBlock() {
  const g = new THREE.Group(), hedge = [];
  const random = rng(207), cols = [0xe9e9e6, 0x2a2e34, 0xb7bcc2, 0x9c2a22, 0x2f4f7a, 0xd8d3c4, 0x4a4f55];
  { // the stone path from the crossing ran out in the lawn: it now goes on past the flower tower and turns into the white arcade
    const line = [[-285.6, 530.4], [-283.8, 530.4], [-283.8, 508.9], [-279.6, 508.9], [-279.6, 506.4], [-285.6, 506.4]], sh = new THREE.Shape(line.map(([x, z]) => new THREE.Vector2(x, -z)));
    const flag = canvasTexture(256, 256, (c) => { const r = rng(881); c.fillStyle = '#a89c88'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 64) for (let x = (y / 64 % 2) * -48; x < 256; x += 96) { const v = r() * 22; c.fillStyle = `rgb(${214 + v},${203 + v},${182 + v})`; c.fillRect(x + 1.5, y + 1.5, 93, 61); } });
    flag.repeat.set(0.42, 0.42);
    const path = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, 0.06, 0), new THREE.MeshStandardMaterial({ map: flag, roughness: 0.9 }));
    path.receiveShadow = true; g.add(path);
  }
  g.add(leafHedge(1.2, 1.0, 53.4, -279.4, 0.5, 471.3), leafHedge(1.25, 0.14, 53.4, -279.4, 1.07, 471.3));   // runs on north to the black fence at z 445, so there is no opening into the lawn
  // the white block over the water and the car park were removed at the user's request: this strip is lawn with trees, shrubs and flower beds
  { // the lawn where the block stood, dressed as a riverside park: setts promenade and kerb along the bank, black steel railing, benches facing the water, globe lamps, a path from the car park, shade trees and flower borders
    const sett = canvasTexture(256, 256, (c) => { const r = rng(616); c.fillStyle = '#6f7274'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 16) for (let x = ((y / 16) % 2) * 8; x < 256; x += 16) { const v = 122 + Math.floor(r() * 34); c.fillStyle = `rgb(${v},${v + 2},${v + 4})`; c.fillRect(x + 1, y + 1, 14, 14); } }, { repeat: true, srgb: true });
    const sm = new THREE.MeshStandardMaterial({ map: sett, roughness: 0.9 });
    const slab = (w, d, x, z, ru, rv) => { const t = sett.clone(); t.needsUpdate = true; t.repeat.set(ru, rv); const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); m.position.set(x, 0.05, z); m.receiveShadow = true; g.add(m); };
    g.add(mesh(merge([box(3.6, 0.1, 40, 0x5f9838, -247.8, 0.06, 469.5)].map(clean)), grassMat(), false));   // lawn where the grey setts strip beside the railing was
    // the bank between the end of the riverside walk and the bike park was bare map ground: a real lawn, a setts promenade along the railing with a kerb, two benches, shrubs and a flame tree, so the corner reads as a finished riverside park with no road into the lot
    g.add(mesh(merge([box(12.0, 0.1, 4.7, 0x5f9838, -272.2, 0.06, 447.55), box(20.4, 0.1, 2.6, 0x5f9838, -256.0, 0.06, 448.6)].map(clean)), grassMat(), false));
    g.add(mesh(merge([box(20.4, 0.1, 2.0, 0x5f9838, -256.0, 0.06, 446.3)].map(clean)), grassMat(), false));   // grass where the brick (setts) cover was
    // (the walk stops here: no path continues into the lot; the lawn runs up to the straight black bank fence)
    { // closing the corner: the same black fence turns north to meet the end of the walk's balustrade, and the bare map ground in the gap is covered with lawn
      g.add(mesh(merge([box(2.6, 0.1, 8.6, 0x5f9838, -279.7, 0.06, 445.7)].map(clean)), grassMat(), false));
      const cf = [], ax = -278.4, az = 445.3, bx = -278.1, bz = 440.9, L = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az);
      for (let t = 0; t <= L + 0.01; t += 1.5) { const k = Math.min(t, L) / L; cf.push(box(0.07, 1.25, 0.07, 0x23272a, ax + (bx - ax) * k, 0.75, az + (bz - az) * k)); }
      for (const y of [0.45, 0.85, 1.22]) cf.push(box(0.04, 0.04, L, 0x2f3438, (ax + bx) / 2, y + 0.12, (az + bz) / 2, ang)); cf.push(box(0.07, 0.04, L, 0x23272a, (ax + bx) / 2, 1.4, (az + bz) / 2, ang));
      g.add(mesh(merge(cf.map(clean)), std({ roughness: 0.4, metalness: 0.5 }))); }
    { // the lawn's north edge: a straight black steel fence continuing the lot's railing west to the corner
      const ax = -266.6, az = 445.3, bx = -278.4, bz = 445.3, L = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az), bf = [];
      for (let t = 0; t <= L + 0.01; t += 2.0) { const k = Math.min(t, L) / L; bf.push(box(0.07, 1.25, 0.07, 0x23272a, ax + (bx - ax) * k, 0.75, az + (bz - az) * k)); }
      for (const y of [0.45, 0.85, 1.22]) bf.push(box(0.04, 0.04, L, 0x2f3438, (ax + bx) / 2, y + 0.12, (az + bz) / 2, ang)); bf.push(box(0.07, 0.04, L, 0x23272a, (ax + bx) / 2, 1.4, (az + bz) / 2, ang));
      g.add(mesh(merge(bf.map(clean)), std({ roughness: 0.4, metalness: 0.5 }))); }
    {
      const pil = [], gl = [], pl = [];
      pil.push(box(0.9, 0.5, 0.9, 0x70747a, -274.6, 0.35, 448.2), box(0.7, 1.5, 0.7, 0x8c9096, -274.6, 1.35, 448.2), box(1.0, 0.25, 1.0, 0x6b6f75, -274.6, 2.2, 448.2), box(0.5, 0.35, 0.04, 0xcfd3d6, -274.6, 1.5, 447.82));
      globeLamp(pl, gl, -267.6, 448.6);
      g.add(mesh(merge(pil.map(clean))), mesh(merge(pl.map(clean))), mesh(merge(gl.map(clean)), warmGlow()));
      const yb = [], rb = []; for (let i = 0; i < 9; i++) { const t = i / 8; yb.push({ x: -277 + t * 9.5, y: 0.1, z: 447.6 + t * 0.8 + (i % 2) * 0.4, s: 0.8 + (i % 3) * 0.15, ry: i * 1.3 }); rb.push({ x: -276 + t * 9.5, y: 0.1, z: 448.6 + (i % 2) * 0.3, s: 0.6, ry: i }); }
      g.add(instances(flowerClump(481, 0xf2c230), leafMaterial, yb), instances(flowerClump(482, 0xd8355a), leafMaterial, rb), instances(shrub(483, [0x3f8a2e, 0x57a23a]), leafMaterial, yb.map((o) => ({ ...o, z: o.z + 0.9, s: 0.9 })))); }
    { const pk = [], bn = [], wd = [];
      pk.push(box(20.4, 0.14, 0.2, 0xaaaba6, -256.0, 0.1, 447.4), box(20.4, 0.1, 0.16, 0x8a8f90, -256.0, 0.08, 445.35));
      for (const x of [-262.5, -252.0]) { wd.push(box(1.8, 0.07, 0.5, 0x8a5a34, x, 0.55, 446.5), box(1.8, 0.4, 0.07, 0x8a5a34, x, 0.82, 446.25, 0, -0.1)); bn.push(box(0.07, 0.5, 0.5, 0x2f3438, x - 0.8, 0.27, 446.5), box(0.07, 0.5, 0.5, 0x2f3438, x + 0.8, 0.27, 446.5)); }
      g.add(mesh(merge(pk.map(clean))), mesh(merge(wd.map(clean)), std({ roughness: 0.8 })), mesh(merge(bn.map(clean)), std({ roughness: 0.4, metalness: 0.5 })));
      const sb = [], fl = []; for (let i = 0; i < 12; i++) sb.push({ x: -277 + i * 1.7 + (i % 2) * 0.3, y: 0.1, z: 448.9 + (i % 3) * 0.3, s: 0.7 + (i % 3) * 0.12, ry: i });
      for (let i = 0; i < 9; i++) fl.push({ x: -264.2 + i * 2.1, y: 0.1, z: 448.9, s: 0.5, ry: i * 0.9 });
      g.add(instances(shrub(471, [0x4a9a2a, 0x62ad34]), leafMaterial, sb), instances(flowerClump(472, 0xf2c230), leafMaterial, fl)); }
 // (no walk here: the riverside walk ends at the road and the bank is closed by the railing)
    const fx = -245.7, parts = [], pole = [], glow = [], wood = [], steel = [];
    parts.push(box(0.3, 0.25, 40, 0xc9c5b8, fx - 0.1, 0.12, 469.5));
    for (let z = 449.5; z <= 489.5; z += 1.6) steel.push(cyl(0.035, 0.035, 1.1, 0x2f3438, fx, 0.7, z, 6));
    for (const y of [0.45, 0.8, 1.1]) steel.push(box(0.04, 0.04, 40, 0x2f3438, fx, y + 0.12, 469.5)); steel.push(box(0.07, 0.04, 40, 0x23272a, fx, 1.28, 469.5));
    // the north end of the lawn is a bank too (land stops at z 444.8): the railing turns the corner and runs west along it
    for (let x = fx; x >= -266.6; x -= 1.6) steel.push(cyl(0.035, 0.035, 1.1, 0x2f3438, x, 0.7, 445.3, 6));
    for (let z = 446.9; z < 449.5; z += 1.6) steel.push(cyl(0.035, 0.035, 1.1, 0x2f3438, fx, 0.7, z, 6));
    for (const y of [0.45, 0.8, 1.1]) steel.push(box(21.0, 0.04, 0.04, 0x2f3438, -256.2, y + 0.12, 445.3), box(0.04, 0.04, 4.3, 0x2f3438, fx, y + 0.12, 447.4));
    steel.push(box(21.0, 0.04, 0.07, 0x23272a, -256.2, 1.28, 445.3), box(0.07, 0.04, 4.3, 0x23272a, fx, 1.28, 447.4));
    for (const z of [455, 464.5, 475.5, 485]) { wood.push(box(0.5, 0.07, 1.8, 0x8a5a34, -247.4, 0.55, z), box(0.07, 0.5, 1.8, 0x8a5a34, -247.68, 0.82, z, 0, 0, -0.12)); steel.push(box(0.46, 0.5, 0.06, 0x2f3438, -247.4, 0.27, z - 0.8), box(0.46, 0.5, 0.06, 0x2f3438, -247.4, 0.27, z + 0.8)); }
    for (const z of [456.5, 466, 477, 487]) globeLamp(pole, glow, -249.8, z);   // the first lamp used to stand against the attendant's booth
    g.add(mesh(merge(parts.map(clean))), mesh(merge(steel.map(clean)), std({ roughness: 0.4, metalness: 0.5 })), mesh(merge(wood.map(clean)), std({ roughness: 0.8 })), mesh(merge(pole.map(clean))), mesh(merge(glow.map(clean)), warmGlow()));
    // the rest of the lawn is a motorbike park: a paved lot, four rows of bikes nose to the aisles, a sign and an attendant's booth, trees and a low hedge round it
    const lot = [], lw = [];
    lot.push(box(14.4, 0.08, 40, 0x5b5e63, -256.9, 0.04, 469.5), box(14.7, 0.07, 0.25, 0xcfc9bb, -256.9, 0.03, 449.4), box(14.7, 0.07, 0.25, 0xcfc9bb, -256.9, 0.03, 489.6), box(0.25, 0.07, 40.2, 0xcfc9bb, -264.2, 0.03, 469.5));
    lot.push(box(0.1, 0.012, 38, 0xf2d24a, -260.3, 0.085, 469.5), box(0.1, 0.012, 38, 0xf2d24a, -253.2, 0.085, 469.5)); // aisle centre lines
    lot.push(box(2.0, 2.4, 2.2, WHITE, -250.9, 1.2, 451.4), box(2.5, 0.16, 2.7, 0x2f6fb0, -250.9, 2.5, 451.4), box(0.06, 1.0, 1.4, 0x9fd0e4, -251.92, 1.5, 451.4));
    lot.push(cyl(0.06, 0.06, 3.4, 0x3a3d42, -262.6, 1.7, 449.6, 8), cyl(0.06, 0.06, 3.4, 0x3a3d42, -258.2, 1.7, 449.6, 8), box(4.8, 1.1, 0.1, 0x1f5aa6, -260.4, 3.2, 449.6));
    g.add(mesh(merge(lot.map(clean))));
    const sg = lettering(4.6, 1.0, 'BÃI GỬI XE MÁY', '#ffffff', '#1f5aa6'); sg.position.set(-260.4, 3.2, 449.66); g.add(sg);
    const sb = lettering(4.6, 1.0, 'BÃI GỬI XE MÁY', '#ffffff', '#1f5aa6'); sb.position.set(-260.4, 3.2, 449.5); sb.rotation.y = Math.PI; g.add(sb);   // and the same words for people coming from the north
    const bk = rng(6161); [[-262.4, 0, 0], [-258.2, Math.PI, 1], [-255.2, 0, 0], [-251.2, Math.PI, 1]].forEach(([x, ry, k]) => { for (let z = 451.2; z <= 488; z += 1.15) if (bk() < 0.86 && !(x > -253 && z < 454)) BD_BIKES.push({ x, y: 0.09, z, ry, base: k ? -Math.PI / 2 : Math.PI / 2 }); });
    const hb = []; for (let z = 450; z <= 489; z += 1.6) hb.push({ x: -264.9, y: 0, z, s: 0.8, ry: z });
    g.add(instances(shrub(41, [0x4a9a2a, 0x62ad34]), leafMaterial, hb));
    g.add(plant(shadeTree(83, [0x4a9a20, 0x62ad24]), [[-248.8, 491], [-262, 491], [-256, 491.5]].map(([x, z], i) => ({ x, y: 0, z, ry: i * 1.7, s: 0.7 + (i % 3) * 0.08 }))));
  }
  if (hedge.length) g.add(mesh(merge(hedge.map(clean)), std({ roughness: 1 })));
  // the ground under the freed car park is still the map's road texture: lay a real lawn over it (x -278.5 to -265, z 450 to 490) so the trees stand on grass, not asphalt
  g.add(mesh(merge([box(13.5, 0.1, 40, 0x5f9838, -271.75, 0.06, 470), box(13.5, 0.06, 0.5, 0x8a8f90, -271.75, 0.05, 449.9)].map(clean)), grassMat(), false));
  // a slit of open water where the lawn south of Katinat meets the end of the riverwalk (x -280.5..-277, z 576.4..578): filled with turf so the bank is continuous
  g.add(mesh(merge([box(4.2, 0.7, 1.5, 0x6fa23c, -279.7, -0.1, 577.15)].map(clean)), std({ roughness: 1 })));   // stops at the bank line (x -277.6): the river stays open east of it
  { // the freed strip (x -278.5 to -265, z 450 to 490): shade trees, shrub clumps and flower beds on the lawn
    const rt = rng(7007), trees = [], shr = [], fl = [];
    for (let z = 454; z <= 488; z += 6.5) trees.push({ x: -272.5 + (rt() - 0.5) * 4.5, y: 0.1, z: z + (rt() - 0.5) * 2, ry: z, s: 0.75 + rt() * 0.25 });
    for (let z = 452; z <= 489; z += 2.4) shr.push({ x: -277.6 + (rt() - 0.5) * 0.8, y: 0.1, z, s: 0.8 + rt() * 0.3, ry: z });
    for (let z = 451; z <= 489; z += 1.3) fl.push({ x: -266.4 + (rt() - 0.5) * 0.6, y: 0.1, z, s: 0.8, ry: z });
    g.add(plant(shadeTree(91, [0x4a9a20, 0x62ad24]), trees), instances(shrub(92, [0x4a9a2a, 0x62ad34, 0xe8c22a]), leafMaterial, shr));
    g.add(instances(flowerClump(93, 0xe8392b), leafMaterial, fl.filter((_, i) => i % 3 === 0)), instances(flowerClump(94, 0xf29a1f), leafMaterial, fl.filter((_, i) => i % 3 === 1)), instances(flowerClump(95, 0xf2c230), leafMaterial, fl.filter((_, i) => i % 3 === 2)));
  }
  return g;
}

// ---------------------------------------------------------------- the other piers, parks and the flagpole along the bank to the south

// a white two-deck cruise boat (the Saigon River sightseeing boats that leave from the Bạch Đằng piers), no operator lettering
function cruiseBoat() {
  const g = new THREE.Group();
  const hull = [], white = [], glassL = [], dark = [];
  const L = 28, W = 6.6;
  hull.push(box(W, 1.6, L, 0xf4f3ee, 0, 0.3, 0), box(W + 0.1, 0.4, L + 0.1, 0x2a3a52, 0, -0.6, 0), box(W + 0.12, 0.18, L, 0x2f6fb0, 0, 0.65, 0));
  hull.push(box(W, 1.6, 6, 0xf4f3ee, 0, 0.3, L / 2 + 1.6));
  hull.push(cyl(0.1, W / 2, 6, 0xf4f3ee, 0, 0.3, L / 2 + 3.4, 4, Math.PI / 2, 0, Math.PI / 4));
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

// a pier: plaza, gangway and floating pontoon with a canopy. Pier no. 3 beside Bitexco (-312, 910) has a cruise boat alongside; with `small`
// it is the second wharf (PIER2) with a ticket pavilion and two small sightseeing boats
const PAVING = grainGround(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
const OVER_LAWN = grainGround(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2.4, polygonOffsetUnits: -8 }));   // drawn in front of the park lawns, which are themselves pulled forward (far.js)
// a long low ticket hall: white columns, glass and dark open bays, red ticket banners, a flat roof with the name standing on it, a picture
// board at the north end and a dark steel canopy at the south end. Route names are public place names; no operator brands.
function speedTerminal(g, parts, plaza) {
  const downlight = () => glowAtNight(std({ roughness: 0.5 }), 0xffdfad, 0.48);
  const L = 38, FX = -7, D = 7.4, H = 4.0, cx = FX + D / 2, glass = [], rooms = [];   // rooms: the waiting hall seen through the river windows
  plaza.push(box(D + 1.4, 0.16, L + 2, 0xb9b6ad, cx, 0.1, 0));
  // Central boarding passage aligns with the pontoon, keeping the roof intact.
  for (const side of [-1, 1]) {
    parts.push(box(0.2, H, 15.2, 0x3b4147, FX + D - 0.1, H / 2, side * 11.4),
      box(D, 3.8, 0.14, 0xd2d0c8, cx, 2.05, side * 3.8),
      box(D, 0.045, 0.14, YELLOW, cx, 0.19, side * 1.55));
  }
  // the passage walls: a timber slat dado with a rail, cream panels between slim posts, and framed pictures (the river line; the sea and the coast)
  for (const side of [-1, 1]) {
    const z = side * 3.7; parts.push(box(D - 0.5, 1.1, 0.05, 0x5f4431, cx, 0.75, z), box(D - 0.4, 0.09, 0.2, 0xefe8da, cx, 1.36, z - side * 0.05), box(D - 0.4, 0.14, 0.12, 0x3b4147, cx, 0.24, z - side * 0.03));
    for (let x = FX + 0.35; x < FX + D - 0.3; x += 0.16) parts.push(box(0.09, 1.04, 0.07, 0xa9784c, x, 0.8, z - side * 0.04));
    for (let k = 0; k <= 3; k++) parts.push(box(0.1, 2.1, 0.1, 0xf6f3ea, FX + 0.35 + k * (D - 0.7) / 3, 2.45, z - side * 0.02));
    parts.push(box(D - 0.4, 0.12, 0.12, 0xf6f3ea, cx, 3.45, z - side * 0.02), box(3.0, 0.07, 0.42, 0xa9784c, cx, 0.62, z - side * 0.24), ...[-1.2, 1.2].map((o) => box(0.08, 0.34, 0.34, 0x3b4147, cx + o, 0.42, z - side * 0.22)));
    const map = canvasTexture(1024, 256, (c, w, h) => {
      const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, side < 0 ? '#f7ecd6' : '#8cc7e6'); sky.addColorStop(1, side < 0 ? '#f1dfbd' : '#f7dfb4'); c.fillStyle = sky; c.fillRect(0, 0, w, h);
      if (side < 0) {   // the river as a ribbon, its stops as dots
        c.lineCap = 'round'; for (const [col, lw] of [['#bfe0ea', 58], ['#2f8fae', 34], ['#8fd0df', 5]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(-20, 190); c.bezierCurveTo(180, 40, 300, 60, 430, 150); c.bezierCurveTo(560, 235, 700, 220, 800, 120); c.bezierCurveTo(860, 60, 960, 60, 1050, 90); c.stroke(); }
        for (const [x, y, n] of [[230, 92, 'Bình An'], [430, 150, 'Bạch Đằng'], [640, 208, 'Thủ Thiêm'], [812, 108, 'Cần Giờ']]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 15, 0, 7); c.fill(); c.fillStyle = n === 'Bạch Đằng' ? '#d8352b' : '#24476a'; c.beginPath(); c.arc(x, y, 10, 0, 7); c.fill(); c.font = '600 30px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.fillText(n, x, y > 140 ? y - 32 : y + 50); }
      } else {   // the sea, a green cape with a lighthouse, a white ferry
        c.fillStyle = '#f9e9a8'; c.beginPath(); c.arc(760, 120, 36, 0, 7); c.fill(); c.fillStyle = '#5f9a6a'; c.beginPath(); c.moveTo(0, 170); c.quadraticCurveTo(110, 40, 250, 110); c.quadraticCurveTo(350, 150, 430, 172); c.fill(); c.fillStyle = '#3f7f58'; c.beginPath(); c.moveTo(0, 176); c.quadraticCurveTo(90, 110, 290, 172); c.fill();
        c.fillStyle = '#fff'; c.fillRect(150, 34, 16, 48); c.fillStyle = '#d8352b'; c.fillRect(146, 26, 24, 9); c.fillStyle = '#2b93b0'; c.fillRect(0, 168, w, 90); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 4; for (let k = 0; k < 11; k++) { c.beginPath(); c.moveTo(40 + k * 93, 200 + (k % 3) * 16); c.lineTo(100 + k * 93, 200 + (k % 3) * 16); c.stroke(); }
        c.fillStyle = '#fff'; c.beginPath(); c.moveTo(520, 158); c.lineTo(860, 158); c.lineTo(826, 192); c.lineTo(556, 192); c.fill(); c.fillRect(580, 130, 200, 30); c.fillStyle = '#24476a'; for (let k = 0; k < 8; k++) c.fillRect(592 + k * 23, 138, 14, 12); c.fillStyle = '#d8352b'; c.fillRect(545, 168, 292, 6);
      }
    }, { repeat: false });
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 1.55), new THREE.MeshStandardMaterial({ map, roughness: 0.5, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.22 })); pic.position.set(cx, 2.45, z - side * 0.1); pic.rotation.y = side > 0 ? Math.PI : 0; g.add(pic);
    parts.push(box(6.36, 0.07, 0.1, 0x8a6240, cx, 3.25, z - side * 0.1), box(6.36, 0.07, 0.1, 0x8a6240, cx, 1.65, z - side * 0.1));
  }
  parts.push(box(D, 0.07, 7.5, 0xe6e4d8, cx, 3.64, 0));
  g.add(new THREE.Mesh(merge([-1.55, 1.55].map(z => box(6.8, 0.04, 0.14, 0xffedc6, cx, 3.59, z)).map(clean)), downlight()));
  for (let z = -L / 2; z <= L / 2 + 0.1; z += 3.8) if (Math.abs(z) > 1) for (const x of [FX + 0.15, FX + D - 0.3]) parts.push(box(0.26, H, 0.26, 0xf1f0ea, x, H / 2, z));
  for (let z = -L / 2 + 1.9; z < L / 2; z += 3.8) {
    if (Math.abs(z) < 3) continue;
    const k = Math.round((z + L / 2) / 3.8);
    if (k % 3 === 1) {   // a ticket counter bay: a lit room above a timber counter
      parts.push(box(0.1, 2.7, 3.4, 0x20262c, FX + 1.6, 1.55, z), box(0.5, 1.0, 3.3, 0xa9784c, FX + 1.25, 0.7, z), box(0.62, 0.06, 3.4, 0xefe8da, FX + 1.25, 1.22, z));
      rooms.push(shopPane(3.3, 1.6, 0, 2.05, 0, 0).rotateY(-Math.PI / 2).translate(FX + 1.54, 0, z));
    }
    else { glass.push(box(0.06, 2.7, 3.4, 0x86a6b4, FX + 0.5, 1.55, z)); for (const o of [-1.1, 0, 1.1]) parts.push(box(0.1, 2.7, 0.07, 0xdfe2e3, FX + 0.45, 1.55, z + o)); }
    parts.push(box(0.14, 0.08, 3.5, 0xf1f0ea, FX + 0.45, 2.95, z));
  }
  parts.push(box(D + 1.6, 0.3, L + 0.8, 0xe9e7e0, cx - 0.4, H + 0.15, 0), box(D + 1.4, 0.06, L + 0.6, 0x8b9096, cx - 0.4, H - 0.02, 0));
  // the river side is a window wall too, and the roof has its seams, an edge upstand and plant boxes (seen from above)
  for (let z = -L / 2 + 1.9; z < L / 2; z += 3.8) { if (Math.abs(z) < 3) continue; rooms.push(shopPane(3.0, 1.7, 0, 2.0, 0.03, [11, 5, 1, 5][Math.abs(Math.round(z / 3.8)) % 4]).rotateY(Math.PI / 2).translate(FX + D, 0, z)); for (const o of [-1.5, -0.5, 0.5, 1.5]) parts.push(box(0.09, 1.8, 0.07, 0xdfe2e3, FX + D + 0.05, 2.0, z + o)); parts.push(box(0.12, 0.08, 3.1, 0xf1f0ea, FX + D + 0.05, 1.1, z), box(0.12, 0.08, 3.1, 0xf1f0ea, FX + D + 0.05, 2.9, z)); }
  for (let z = -L / 2 + 1; z < L / 2; z += 1.6) parts.push(box(D + 1.4, 0.05, 0.07, 0xc9c8c1, cx - 0.4, H + 0.32, z));
  for (const x of [cx - 0.4 - (D + 1.6) / 2, cx - 0.4 + (D + 1.6) / 2]) parts.push(box(0.14, 0.22, L + 0.8, 0xbdbcb5, x, H + 0.4, 0));
  for (const [z, w] of [[-12, 2.2], [-6, 1.6], [4, 2.4], [13, 1.8]]) parts.push(box(1.4, 0.7, w, 0xc3c7ca, cx + 1.2, H + 0.68, z), box(1.2, 0.04, w - 0.3, 0x50575c, cx + 1.2, H + 1.05, z));
  // white barriers with blue rails along the front, and the blue fence toward the river walk
  for (let z = -L / 2; z < L / 2; z += 2.2) { if (Math.abs(z + 1) < 3) continue; parts.push(box(0.06, 0.06, 2.0, 0x2a5fae, FX - 1.6, 0.95, z + 1), box(0.06, 0.06, 2.0, 0x2a5fae, FX - 1.6, 0.45, z + 1)); for (let q = 0; q <= 8; q++) parts.push(box(0.04, 0.85, 0.04, 0xf2f3f0, FX - 1.6, 0.55, z + q * 0.25)); }
  const sign = (text, w, h, ink, bg, x, y, z) => { const m = lettering(w, h, text, ink, bg); m.rotation.y = -Math.PI / 2; m.position.set(x, y, z); g.add(m); };
  sign('NƠI BÁN VÉ TÀU CAO TỐC SÀI GÒN - CÔN ĐẢO', 11, 0.85, '#ffffff', '#c22a26', FX - 0.05, 3.45, -8);
  sign('NƠI BÁN VÉ TÀU CAO TỐC SÀI GÒN - VŨNG TÀU', 11, 0.85, '#ffffff', '#c22a26', FX - 0.05, 3.45, 7);
  // the standing name on the roof, on its own thin rail
  parts.push(box(0.08, 0.08, 27, 0x8b9096, FX - 0.2, H + 0.45, 0));
  for (let z = -13; z <= 13; z += 3.25) parts.push(box(0.06, 0.4, 0.06, 0x8b9096, FX - 0.2, H + 0.35, z));
  sign('BẾN TÀU CAO TỐC BẠCH ĐẰNG  •  BACH DANG SPEED FERRY TERMINAL', 27, 1.15, '#3c454d', null, FX - 0.3, H + 1.05, 0);
  glowAtNight(g.children.at(-1).material, 0xffeed2, 0.8);   // the dark roof letters read as lit after dark
  {   // the lit hall: a warm back wall behind the glass bays and lamps under the eave, dim by day
    const wall = [], lamps = [];
    for (let z = -L / 2 + 1.9; z < L / 2; z += 3.8) { if (Math.abs(z) < 3) continue; if (Math.round((z + L / 2) / 3.8) % 3 !== 1) { wall.push(box(0.04, 2.5, 3.4, 0xcdbb98, FX + 1.9, 1.5, z)); rooms.push(shopPane(3.4, 2.5, 0, 1.5, 0, [7, 1, 11][Math.abs(Math.round(z / 3.8)) % 3]).rotateY(-Math.PI / 2).translate(FX + 1.86, 0, z)); } lamps.push(box(0.3, 0.04, 1.6, 0xfff0c8, FX - 0.45, H - 0.07, z)); }
    g.add(new THREE.Mesh(merge(wall.map(clean)), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), 0xffcf8a, 0.25)), new THREE.Mesh(merge(lamps.map(clean)), downlight()));
  }
  // the picture board: sky, river and a white ferry, drawn
  {
    const map = canvasTexture(512, 256, (c, w, h) => {
      c.fillStyle = '#a9d3ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f7f9f'; c.fillRect(0, h * 0.55, w, h * 0.45);
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(70, 150); c.lineTo(440, 150); c.lineTo(400, 195); c.lineTo(120, 195); c.fill();
      c.fillRect(150, 112, 210, 40); c.fillStyle = '#24476a'; for (let k = 0; k < 8; k++) c.fillRect(162 + k * 24, 122, 15, 14);
      c.fillStyle = '#d8352b'; c.fillRect(100, 165, 320, 7); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 5; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(20, 205 + k * 11); c.lineTo(150 + k * 40, 205 + k * 11); c.stroke(); }
    }, { repeat: false });
    const b = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), new THREE.MeshStandardMaterial({ map, roughness: 0.6, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.15 }));
    b.rotation.y = -Math.PI / 2; b.position.set(FX - 0.6, 2.6, -L / 2 - 4); g.add(b);
    parts.push(box(0.16, 3.4, 6.6, 0x2a2f34, FX - 0.5, 2.6, -L / 2 - 4));
    for (const o of [-2.6, 2.6]) parts.push(box(0.16, 1.0, 0.16, 0x2a2f34, FX - 0.5, 0.5, -L / 2 - 4 + o));
  }
  // the dark steel canopy at the south end
  const zc = L / 2 + 5;
  parts.push(box(D + 1, 0.22, 9, 0x33393f, cx - 0.4, 3.7, zc), box(D + 1.2, 0.5, 0.12, 0x33393f, cx - 0.4, 3.5, zc + 4.5));
  for (const x of [FX, FX + D - 0.6]) for (const z of [zc - 4, zc + 4]) parts.push(cyl(0.1, 0.1, 3.7, 0x33393f, x, 1.85, z, 8));
  // lamp strips under the canopy and a soft pool on the paving, so the walk beneath it is not black at night
  g.add(new THREE.Mesh(merge([-1.6, 1.6].flatMap((o) => [0, 1].map((k) => box(0.18, 0.05, 3.4, 0xfff0c8, cx - 0.4 + o, 3.56, zc - 2.5 + k * 5))).map(clean)), downlight()));
  g.add(lightPools([{ x: cx - 0.4, y: 0.2, z: zc - 2, r: 11, halo: 0 }, { x: cx - 0.4, y: 0.2, z: zc + 2.5, r: 11, halo: 0 }], { power: 0.7, color: 0xffe2b0, falloff: 1.4 }));
  g.add(new THREE.Mesh(merge(glass.map(clean)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.6, transparent: true, opacity: 0.6 })));
  // both ends of the hall are closed walls with a lit window, so nobody looks at the backs of the boards inside
  for (const e of [-1, 1]) {
    const z = e * (L / 2 - 0.05), pane = shopPane(4.2, 1.9, 0, 1.95, 0.14, e > 0 ? 11 : 1);
    parts.push(box(D - 0.2, H, 0.2, 0x3b4147, cx, H / 2, z), box(4.5, 0.1, 0.34, 0xf1f0ea, cx, 0.95, z), box(4.5, 0.1, 0.34, 0xf1f0ea, cx, 2.95, z), ...[-2.15, -0.7, 0.7, 2.15].map((o) => box(0.08, 1.95, 0.32, 0xf1f0ea, cx + o, 1.95, z)));
    rooms.push((e > 0 ? pane : pane.rotateY(Math.PI)).translate(cx, 0, z));
  }
  g.add(new THREE.Mesh(merge(rooms), shopMaterial()));
  // timber slats warm the dark river wall under the windows, a light line runs under the eave and pools fall on the boards
  { const slat = []; for (const side of [-1, 1]) for (let k = 0; k < 50; k++) slat.push(box(0.05, 0.86, 0.16, k % 3 ? 0x9a6b42 : 0xa9784c, FX + D + 0.03, 0.6, side * 3.95 + side * k * 0.302)); parts.push(...slat); }
  g.add(lightPools([-15, -9, 9, 15].map((z) => ({ x: FX + D + 1.4, y: 0.2, z, r: 5, halo: 0 })), { power: 0.5, color: 0xffdcab, falloff: 1.5 }));
  g.add(new THREE.Mesh(merge([box(0.05, 0.12, L - 1, 0xfff0c8, FX + 0.1, H - 0.2, 0), box(0.08, 0.08, 14.6, 0xfff0c8, FX + D + 0.1, H - 0.32, 11.4), box(0.08, 0.08, 14.6, 0xfff0c8, FX + D + 0.1, H - 0.32, -11.4)].map(clean)), downlight()));
}

function pier3(P = PIER3, small = false) {
  const g = new THREE.Group(), parts = [], plaza = [], glazing = [], planted = [], shrubs = [];
  const PL = small ? 52 : 34;
  plaza.push(box(16, 0.12, PL, 0xc6c3ba, -8, 0, small ? 3 : 0));
  // Landward connection to the existing pedestrian crossing. A short
  // level landing leads into a curved stone path clear of the ticket hall.
  if (small) {
    const approach = new THREE.CatmullRomCurve3([
      v3(-34.6, 0.25, 46.4), v3(-28, 0.12, 46.4), v3(-19, 0.04, 40),
      v3(-12.5, 0.03, 34), v3(-12.5, 0.03, 28.9),
    ]);
    const pts = approach.getSpacedPoints(24);
    const strip = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], tangent = approach.getTangentAt(i / 24);
      for (const sign of [-1, 1]) strip.push(v3(p.x + sign * 1.8 * tangent.z, p.y + 0.06, p.z - sign * 1.8 * tangent.x));
    }
    const surface = new THREE.BufferGeometry().setFromPoints(strip);
    const indices = [];
    for (let i = 0; i < strip.length - 2; i += 2) indices.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
    surface.setIndex(indices); surface.computeVertexNormals();
    plaza.push(paint(surface, 0xc7bca9));
    for (const k of [7, 17]) for (const sign of [-1, 1]) {
      const p = pts[k], tangent = approach.getTangentAt(k / 24);
      const x = p.x + sign * 2.2 * tangent.z, z = p.z - sign * 2.2 * tangent.x;
      parts.push(cyl(0.09, 0.13, 0.84, 0x264658, x, 0.44, z, 10),
        cyl(0.11, 0.11, 0.14, 0xf7d999, x, 0.78, z, 10));
    }
  }
  // Leave the middle route to the gangway free between paired waiting areas.
  const seats = small ? [-15, -6, 7, 17] : [-12, -6, 6, 12];
  const bulbs = [], pools = [], flowers = [];
  for (const z of seats) {
    if (!small) continue;   // pier 3: the flag quay garden stands here now
    const x = small ? -14.6 : -10;
    for (let i = 0; i < 5; i++)
      parts.push(box(0.1, 0.06, 2.65, i % 2 ? 0x955b32 : 0xaf7547, x - 0.24 + i * 0.12, 0.54, z));
    for (const dz of [-1, 1]) parts.push(box(0.56, 0.45, 0.12, 0x273f4c, x, 0.29, z + dz));
    const lx = x - 0.7, lz = z + Math.sign(z) * 1.9;
    parts.push(cyl(0.07, 0.13, 3.35, 0x264658, lx, 1.72, lz, 12),
      cyl(0.14, 0.36, 0.26, 0x264658, lx, 3.67, lz, 16),
      box(1.16, 0.47, 2.9, 0xd2c4ac, x - 0.96, 0.29, z),
      box(1.04, 0.05, 2.78, 0x514433, x - 0.96, 0.54, z));
    for (let j = -2; j <= 2; j++) flowers.push({ x: x - 0.96, y: 0.54, z: z + 0.53 * j, ry: j, s: 0.86 });
    bulbs.push(ball(0.23, 0xffefcf, lx, 3.4, lz, 1));
    pools.push({ x: x + 0.5, y: 0.11, z, r: 5.5, halo: 0 });
  }
  if (small) g.add(instances(flowerClump(93, 0xe75474), leafMaterial, flowers, false),
    mesh(merge(bulbs), glowAtNight(std(), 0xffdfab, 0.85), false),
    lightPools(pools, { power: 0.48, color: 0xffdcab, falloff: 1.6 }));
  const landing = small ? 0.18 : 0.06;
  for (const [end, shore] of (small ? [[-23, 4], [29, -4]] : [[-17, 1], [17, -1]])) {
    const gap = Math.sign(end) * 1.8;
    plaza.push(box(0.7, 0.3, Math.abs(end - gap), 0xc7bba3, 0.2, 0.15, (end + gap) / 2));
    rail(parts, [[shore - 0.25, 0.3, end], [0.1, 0.3, end], [0.1, 0.3, gap]]);
    // Raised edge, contrasting nosing and capped mooring posts.
    for (let z = 4; z < Math.abs(end); z += 6) {
      parts.push(cyl(0.17, 0.2, 0.62, 0x264658, -0.52, 0.37, Math.sign(end) * z, 12),
        cyl(0.21, 0.21, 0.085, YELLOW, -0.52, 0.72, Math.sign(end) * z, 12));
    }
  }
  const top = small ? 0.95 : 0, foot = 13, drop = landing - DOCK, run = foot - top;
  const tilt = -Math.atan2(drop, run), span = Math.hypot(run, drop);
  const rampPart = (width, thickness, offset, color, z) => {
    const piece = box(span, thickness, width, color);
    piece.rotateZ(tilt).translate((top + foot) / 2, (landing + DOCK) / 2 + offset, z);
    parts.push(piece);
  };
  rampPart(2.8, 0.18, -0.09, STEEL, 0);
  for (const z of [-1.4, 1.4]) {
    rampPart(0.12, 0.12, 0.055, YELLOW, z);
    rail(parts, [[top, landing, z], [foot, DOCK, z], [17, DOCK, z]]);
  }
  for (let k = 1; k < 24; k++) {
    const p = k / 24;
    parts.push(box(0.055, 0.018, 2.64, 0x596a74, top + run * p, landing - drop * p + 0.009, 0, 0, 0, tilt));
  }
  const L = 36, X0 = 13, X1 = 19, mid = (X0 + X1) / 2;
  parts.push(box(X1 - X0, 0.7, L, 0x3d444c, mid, DOCK - 0.45, 0), box(X1 - X0 + 0.1, 0.14, L + 0.1, 0xa9b0b6, mid, DOCK - 0.07, 0), box(0.45, 0.07, L, YELLOW, X1 - 0.25, DOCK + 0.04, 0));
  for (let z = -L / 2; z <= L / 2; z += 3.2) parts.push(box(X1 - X0, 0.02, 0.035, 0x838b92, mid, DOCK + 0.013, z));
  rail(parts, [[X0 - 0.1, DOCK, 1.4], [X0 - 0.1, DOCK, L / 2 - 0.2]]); rail(parts, [[X0 - 0.1, DOCK, -1.4], [X0 - 0.1, DOCK, -L / 2 + 0.2]]);
  for (let z = -L / 2 + 2; z <= L / 2 - 2; z += 4.5) parts.push(tyre(X1 + 0.02, DOCK - 0.45, z), cyl(0.13, 0.16, 0.34, YELLOW, X1 - 0.8, DOCK + 0.19, z + 1.6, 10));
  for (const z of [-L / 2 - 1, L / 2 + 1]) parts.push(cyl(0.32, 0.32, 6, 0xd8d2c2, mid + 1, WATER + 1.4, z, 14), cyl(0.36, 0.36, 0.5, 0xd8352b, mid + 1, WATER + 4.5, z, 14));
  // a light white canopy over the waiting end
  for (const z of [-15, -9, -3]) for (const x of [X0 + 1.2, X1 - 1.5]) parts.push(cyl(0.07, 0.07, 2.8, WHITE, x, DOCK + 1.4, z, 10));
  parts.push(soft(5.0, 0.16, 14, 0.08, WHITE, mid - 0.2, DOCK + 2.9, -9), box(5.02, 0.26, 14.02, 0x2f6fb0, mid - 0.2, DOCK + 2.7, -9));
  if (small) {   // the second wharf: the Bạch Đằng speed ferry terminal (user's Street View, Jun 2024), its front to the road
    // Bevel the change from the plaza to the raised boarding floor.
    parts.push(box(1.25, 0.07, 3.35, SLAB, -8.3, 0.085, 0, 0, 0, Math.atan(0.12 / 1.25)));
    speedTerminal(g, parts, plaza);
    const label = lettering(12, 0.94, 'BẠCH ĐẰNG', '#fff8df', '#16435a');
    label.rotation.y = Math.PI / 2;
    label.position.set(0.57, 3.47, 0);
    g.add(label);
    batch(g);
    for (const z of [-12, 5]) { const b = cruiseBoat(); b.scale.setScalar(0.62); b.rotation.y = 0; b.position.set(X1 + 2.6, WATER, z); g.add(b); }
  } else {
    const boat = cruiseBoat();
    boat.position.set(X1 + 3.7, WATER, 4);
    g.add(boat);
  }
  // laid paving: slabs, joints and stains from the shared ground shader, not one flat grey
  g.add(new THREE.Mesh(merge(plaza.map(clean)), OVER_LAWN), mesh(merge(parts.map(clean))));
  if (glazing.length) g.add(new THREE.Mesh(merge(glazing.map(clean)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.6, transparent: true, opacity: 0.55 })));
  if (planted.length) g.add(plant(shadeTree(97, [0x3f8a2a, 0x58a522]), planted), instances(shrub(98, [0x4a9a2a, 0x62ad34, 0xe8559b]), leafMaterial, shrubs));
  g.children[0].receiveShadow = true;
  g.position.set(P.x, 0, P.z);
  return g;
}

// Bạch Đằng, Pier 2 to the mouth of Bến Nghé. World coordinates in metres.
// Hoàng Triều's NLD aerial shows pale walks framing leaf-shaped lawns,
// clear landings and sparse dark lamps. Satellite shows a fan of paths at
// the point. Edges follow bason.json, bed shapes and fixtures are estimated.
// Continuous granite footway with a shallow slab edge at each side.
// Rows are ordered along the river as [z, west edge, east edge, height].
function gradedQuayPaving(rows, color) {
  const depth = .24;
  const vertices = [], indices = [];
  for (const [z, west, east, height] of rows) {
    vertices.push(west,height,z, east,height,z, west,height-depth,z, east,height-depth,z);
  }
  for (let i = 0; i < rows.length - 1; i++) {
    const a = i * 4, b = a + 4;
    indices.push(a,b,a+1, a+1,b,b+1);
    indices.push(a,a+2,b, b,a+2,b+2, a+1,b+1,a+3, a+3,b+1,b+3);
  }
  const last = (rows.length - 1) * 4;
  indices.push(0,1,2, 2,1,3, last,last+2,last+1, last+1,last+2,last+3);
  const surface = new THREE.BufferGeometry();
  surface.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  surface.setIndex(indices);
  const flat = surface.toNonIndexed();
  surface.dispose();
  flat.computeVertexNormals();
  return paint(flat, color);
}

function southQuay() {
  const g = new THREE.Group(), floors = [], stone = [], steel = [], bulbs = [], pools = [], beds = [], flowers = [], hedge = [];
  const slab = (list, pts, top, depth, color) => {
    const shape = new THREE.Shape(pts.map(([x,z]) => new THREE.Vector2(x,-z)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled:false });
    list.push(paint(geo.rotateX(-Math.PI/2).translate(0,top-depth,0), color));
  };
  const line = (list, a, b, width, y, h, color) => {
    const dx=b[0]-a[0], dz=b[1]-a[1];
    list.push(box(width,h,Math.hypot(dx,dz),color,(a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.atan2(dx,dz)));
  };
  const lamp = (x,z,y) => {
    steel.push(cyl(.13,.21,.46,0x223c39,x,y+.23,z,12),cyl(.055,.105,3.85,0x244740,x,y+2,z,12),
      cyl(.16,.12,.12,0xc19957,x,y+3.88,z,12),box(.085,.08,1.16,0x244740,x,y+4,z));
    for (const side of [-.47,.47]) {
      steel.push(cyl(.09,.25,.16,0x1c3937,x,y+4.04,z+side,12));
      bulbs.push(ball(.19,0xffefd3,x,y+3.81,z+side,1));
    }
    pools.push({x,z,y:y+.04,r:6,hy:3.8,halo:.45});
  };
  // A continuous paved base keeps the openings between planted islands clear.
  const apron = (rows,y) => {
    slab(floors,[...rows.map(([z,l])=>[l,z]),...rows.slice().reverse().map(([z,,r])=>[r,z])],y,y+.12,0xd4cebf);
    for(let i=1;i<rows.length;i++){
      const [a,l,r]=rows[i-1], [b,L,R]=rows[i];
      for(let j=Math.ceil(a/2)*2;j<b;j+=2){
          const u=(j-a)/(b-a);
          line(stone,[l+(L-l)*u,j],[r+(R-r)*u,j],.025,y+.003,.006,0xa69e8e);
      }
      for(const [x,X] of [[l+.35,L+.35],[r-.35,R-.35]])
        line(stone,[x,a],[X,b],.22,y+.007,.014,0x928e84);
    }
  };
  apron([[771,-317.6,-297],[788,-319,-299.5],[802,-320,-302],[813,-321,-304],
    [846,-323.7,-308],[853,-324.3,-309.8]],.22);
  // Curved sectors with a pale coping and a dark soil reveal.
  function leaf(a,b,bow,other,color,y) {
    const outline = [];
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    for (const [sign,w] of [[1,bow],[-1,other]]) for(let i=0;i<24;i++){
      const u=sign===1?i/24:1-i/24,d=sign*w*4*u*(1-u);
      outline.push([a[0]+dx*u+dz*d/len,a[1]+dz*u-dx*d/len]);
    }
    const inner = scale => outline.map(([x,z])=>[(a[0]+b[0])*.5*(1-scale)+x*scale,(a[1]+b[1])*.5*(1-scale)+z*scale]);
    slab(stone,outline,y+.09,.1,0xaaa598);
    slab(stone,inner(.975),y+.115,.03,0xf2e8d3);
    slab(beds,inner(.935),y+.14,.03,color);
  }
  // Two planted crescents flank the broad, level ticket-hall approach.
  apron([[719,-313.3,-301],[755,-316.2,-301],[771,-317.6,-301]],.17);
  leaf([-310,720],[-305,738],2.8,3.3,0x80aa36,.17);
  leaf([-305,746],[-313,769],3.7,2.65,0x6e9f30,.17);
  for(const [x,z] of [[-312,725],[-313,739],[-314,748],[-315,765]]) lamp(x,z,.17);
  const shade=[];
  for (const [x,z,y,s] of [[-308,728,.31,.72],[-309,757,.31,.82],[-312,765,.31,.58],
    [-311,809,.36,.66],[-315,838,.36,.73],[-333,1080,.45,.75],[-327,1100,.45,.61],
    [-344,1140,.45,.78],[-334,1110,.45,.55]]) {
    shade.push({x,y,z,ry:z,s});
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      hedge.push({x:x+.89*Math.sin(a),z:z+.89*Math.cos(a),ry:a,y,s:.68});
      if(i%2===0) flowers.push({x:x+1.25*Math.sin(a),z:z+1.25*Math.cos(a),ry:a,y,s:.6});
    }
  }
  g.add(plant(shadeTree(184,[0x497b26,0x74a237,0x90b839]),shade));
  leaf([-314,794],[-310,820],6.3,2.8,0x85b942,.22);
  leaf([-316,802],[-316,829],2.4,2.1,0x608e35,.22);
  leaf([-310,823],[-318,850],5.1,2.9,0x8abc46,.22);
  leaf([-303,797],[-307,815],1.7,1.6,0x598835,.22);
  // Keep the crossing at 787 and the curve to the ferry clear.
  for(const [x,z] of [[-316,779],[-317.9,796],[-319.8,824],[-322,845]]) lamp(x,z,.22);
  // The kerb-side hedge stands in narrow beds edged like the crescents (grey coping, cream lip, turf), broken at each lamp,
  // so it reads as planted and not as bushes set on the paving.
  const rowX = z => -318.4-(z-788)*.081;
  const strip = (za,zb,half,top,depth,list,color) => {
    const n=1/Math.hypot(.081,1), ox=n, oz=.081*n;   // across the row (it leans .081 m west per metre south)
    const pts=[]; for(const z of [za,zb]) pts.push([rowX(z)-ox*half,z-oz*half]);
    for(const z of [zb,za]) pts.push([rowX(z)+ox*half,z+oz*half]);
    slab(list,pts,top,depth,color);
  };
  for(const [za,zb] of [[797.9,822.1],[825.9,843.1],[846.9,850.2]]){
    strip(za,zb,.58,.31,.1,stone,0xaaa598);
    strip(za+.06,zb-.06,.52,.335,.03,stone,0xf2e8d3);
    strip(za+.12,zb-.12,.46,.36,.03,beds,0x6e9f30);
  }
  for(let i=0;i<22;i++){
    const z=796+i*2.5,x=rowX(z);
    if([796,824,845].some(k=>Math.abs(z-k)<1.7)) continue;
    hedge.push({x,y:.34,z,s:.72,ry:i});
    flowers.push({x:x+.3,y:.34,z:z+.38,s:.7,ry:i});
  }
  // Broad waterfront footway between the road and the quay south of the mast.
  const bank=[[-327,1010],[-327.6,1034],[-327.2,1048.5],[-325.8,1069.5],[-323.6,1085],
    [-319.1,1110.1],[-318.8,1114.7],[-319.6,1124],[-321.8,1132.1],[-326.5,1140.3],
    [-332.7,1147.2],[-339.6,1152.1],[-353.3,1157.1],[-385.5,1166.3]];
  // Grade from the Pier 3 apron to the harbour landing so both seams are flush.
  const pierWalk = [
    [927,-327.8,-313.5,.06], [931,-330.28,-314.1,.27],
    [946,-331.82,-316.5,.273], [957.5,-332.8,-319.8,.283],
    [975,-334.32,-325.4,.292], [987,-335.35,-330,.3],
    [1004,-337.08,-333.8,.307], [1010,-337.95,-335.3,.31],
  ];
  floors.push(gradedQuayPaving(pierWalk, 0xd4cebf));
  // A thin running border follows the same grade at walkway height.
  const border = pierWalk.map(([z,west,,height]) => [z,west+.26,west+.51,height+.006]);
  floors.push(gradedQuayPaving(border, 0xb3ad9f));
  const city=[[-337.95,1010],[-338.9,1020],[-337.6,1023.1],[-333.6,1032.2],[-331.4,1041.7],[-331.4,1046.5],[-331.4,1050.6],[-333,1058.4],[-344,1101.8],
    [-350.5,1120],[-357.5,1140],[-366,1153],[-385.5,1164]];
  slab(floors,[...bank,...city.slice().reverse()],.31,.55,0xd2cbbb);
  // Stone bands and expansion joints follow the changing quay width.
  const atZ = (path,z) => {
    const i=path.findIndex(p=>p[1]>=z);
    if(i<=0) return path[i===0?0:path.length-1][0];
    const [x,a]=path[i-1], [X,b]=path[i];
    return x+(X-x)*(z-a)/(b-a);
  };
  for(let z=1012;z<1164;z+=2){
    const l=atZ(city,z),r=atZ(bank,z);
    line(stone,[l,z],[r,z],z%10===0 ? .13 : .026,.314,.008,z%10===0?0xa49c8b:0xb8b1a1);
    for(let x=Math.ceil(l/2)*2;x<r-1;x+=2) if(x>atZ(city,z+2)&&x<atZ(bank,z+2))
      line(stone,[x,z],[x,z+2],.023,.314,.008,0xbab4a7);
  }
  // Paired stone seats with recessed bases, set back from the rail.
  for (const [x,z,a] of [[-330,1024,0],[-329,1062,.08],[-324,1090,.18],[-323,1107,.18],[-343,1150,-1.2]]) {
    for(const sign of [-1,1]){
      const px=x+sign*1.22*Math.sin(a),pz=z+sign*1.22*Math.cos(a);
      stone.push(box(.56,.36,1.64,0x827f76,px,.49,pz,a),box(.76,.13,2.17,0xe6dfcc,px,.735,pz,a));
    }
  }
  // Carry the zebra's river-side landing through the verge to the deck.
  slab(floors, [
    [-337.42, 1004.05], [-335.25, 1003.95], [-332.1, 1007.7],
    [-327.02, 1010.52], [-327.12, 1014.08], [-332.85, 1013.49],
    [-335.5, 1009.58], [-337.59, 1008.1],
  ], .365, .24, 0xded6c7);
  // Flush drainage channel just inland of the timber deck threshold.
  const drainAngle = -.027;
  stone.push(box(.32, .025, 3.42, 0x3c4548, -327.61, .353, 1012.28, drainAngle));
  for (let i = 0; i < 24; i++) {
    stone.push(box(.27, .019, .032, 0x6a7374, -327.61, .369, 1010.68 + i * .14, drainAngle));
  }
  // OSM footways 930 and 931 trace a T landing. Keep the walking surface
  // flush with the quay and split the guard rail at the approach.
  rail(steel,[[-327,.42,1010],[-327.03,.42,1010.5]]);
  rail(steel,[[-327.12,.42,1014.1],...bank.slice(1).map(([x,z])=>[x,.42,z])]);
  const jet = new THREE.Group(), beams = [], fittings = [], timber = [];
  jet.position.set(-299.1,0,1014.2);
  jet.rotation.y = -.066;
  beams.push(box(5.8,.55,38,0x8d9089,0,-.085,0),box(25.4,.46,3.6,0x878e8b,-15.6,-.04,0));
  for (let j=-18;j<=18;j+=6) {
    beams.push(box(5.7,.36,.66,0x666e72,0,-.52,j));
    for(const x of [-2.1,2.1]) beams.push(cyl(.32,.39,3.5,0x646860,x,-2.02,j,12),
      cyl(.37,.39,.82,0x344844,x,-2.33,j,12));
    fittings.push(clean(tyre(2.98,-.55,j)),cyl(.15,.2,.44,0x233437,2.32,.53,j,12),
      cyl(.22,.2,.09,0xe6ad3b,2.32,.78,j,12));
  }
  for(let x=-26;x<-3;x+=5.5) for(const z of [-1.24,1.24])
    beams.push(cyl(.24,.33,3.7,0x696d6b,x,-2,z,12));
  for(const z of [-16,-8,8,16]) {
    fittings.push(cyl(.09,.14,2.7,0x284144,-2.68,1.66,z,10),cyl(.075,.29,.16,0x243942,-2.68,3.09,z,12));
    const p=jet.localToWorld(v3(-2.68,2.91,z));
    bulbs.push(ball(.18,0xffe1ab,p.x,p.y,p.z,1));
    pools.push({x:p.x+1.4,z:p.z,y:.39,r:4.2,hy:2.8,halo:.25});
  }
  for(let i=0;i<100;i++) timber.push(box(5.78,.12,.372,i%3?0xb48b61:0xc29a73,0,.25,-18.81+i*.38));
  for(let i=0;i<66;i++) timber.push(box(.372,.12,3.58,i%3?0xb48b61:0xc29a73,-3.09-i*.38,.25,0));
  for(const s of [-1,1]){
    rail(fittings,[[-27.9,.31,s*1.72],[-2.8,.31,s*1.72],[-2.8,.31,s*18.9],[2.78,.31,s*18.9]]);
    fittings.push(cyl(.12,.18,2.35,0x213b42,-2.65,1.48,s*18.55,12));
    bulbs.push(ball(.18,0xffecbf,...jet.localToWorld(v3(-2.65,2.73,s*18.55)).toArray(),1));
  }
  // Scuffed edge boards and dark cleats mark the open mooring face.
  fittings.push(box(.19,.075,37.9,0xb7964c,2.78,.35,0));
  for (const z of [-14, -5, 5, 14]) {
    fittings.push(box(.35,.045,.24,0x364244,2.24,.342,z));
    for (const end of [-.105,.105]) fittings.push(cyl(.043,.052,.11,0x2e383b,2.24,.41,z+end,8));
    fittings.push(box(.09,.075,.37,0x495253,2.24,.477,z));
  }
  for (const z of [-12, 0, 12]) {
    beams.push(box(.065,.225,5.85,0x656460,0,.083,z));
  }
  jet.add(mesh(merge(beams),MAT.concrete()),mesh(merge(fittings),std({metalness:.4})),mesh(merge(timber),std()));
  // Fender straps, steel bearing plates and cross-bracing below the deck.
  const braces=[];
  for(let z=-18;z<=18;z+=6){
    for(const x of [-2.1,2.1]) braces.push(box(.86,.13,.86,0x434d4a,x,-.77,z));
    for(const dz of [-.23,.23]) braces.push(box(.08,.71,.055,0x232d30,2.95,-.2,z+dz));
    if(z<18) for(const dir of [-1,1]) braces.push(rod(v3(2.1,-2.14,z+3+dir*2.78),v3(2.1,-.75,z+3-dir*2.78),.075,.075,0x414d50,8));
  }
  jet.add(mesh(merge(braces)));
  g.add(jet);
  for(let i=1;i<bank.length;i++){
    const a=bank[i-1],b=bank[i];
    for (const [width,height,y,color] of [[.84,3.6,-1.56,0x847e70],[.93,.43,-2.34,0x48594e],[.94,.12,.09,0x686960]]) {
      line(stone,a,b,width,y,height,color);
    }
    // Leave the base wall intact but keep the raised coping out of the entrance.
    if (i === 1) {
      line(stone,a,[-327.01,1010.45],1,.31,.19,0xe3dbca);
      line(stone,[-327.105,1014.2],b,1,.31,.19,0xe3dbca);
    } else line(stone,a,b,1,.31,.19,0xe3dbca);
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/4);
    for(let j=0;j<n;j++){
      const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;
      stone.push(cyl(.46,.49,3.5,0x928c81,x,-1.61,z,12),cyl(.51,.51,.18,0xcac3b3,x,.23,z,12));
    }
  }
  // At the outer curve a narrow concrete fillet closes the space between kerb and paving.
  slab(floors,[[-333,1058.4],[-345.1,1101.8],[-351.1,1120.1],[-357.4,1137.2],
    [-361.1,1143],[-370.9,1149.7],[-386,1156.5],[-385.5,1164],[-366,1153],
    [-357.5,1140],[-350.5,1120],[-344,1101.8]],.305,.39,0xb2ac9e);
  for(let i=1;i<city.length;i++) line(stone,city[i-1],city[i],.32,.31,.16,0xaaa89f);
  leaf([-329,1064],[-339,1100],4.3,2.1,0x7ba736,.31);
  leaf([-327,1083],[-325,1111],2.3,3.9,0x92bb45,.31);
  // The signal plinth sits in the centre of a fan of planted beds.
  const hub=[-345.45,1120];
  for(const [i,[x,z,w]] of [[-339,1103,2.1],[-331,1100,2.8],[-323,1117,3.8],
    [-326,1132,3.2],[-336,1145,4.6],[-354,1149,4.3],[-350,1138,2.1],[-346,1130,1.5]].entries()){
    const d=Math.hypot(x-hub[0],z-hub[1]);
    if(d<12) continue;
    leaf([hub[0]+(x-hub[0])*7.6/d,hub[1]+(z-hub[1])*7.6/d],[x,z],w,w*.72,i%2?0x83ae40:0x558335,.31);
  }
  // Framed promenade north of the landing, with a clear route to the zebra.
  for(const [x,z] of [[-315,933],[-317,946],[-321,960],[-324,973]]) lamp(x,z,.27);
  for(let z=1025;z<1111;z+=1.15){
    const x=atZ(city,z)+.79;
    if(z>1040 && z<1057) continue;
    hedge.push({x,y:.31,z,ry:z,s:.85});
    if(Math.round(z)%3===0) flowers.push({x:x+.46,y:.31,z,ry:z,s:.68});
  }
  // Keep light on the mast base and on the river side of the lawn.
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    pools.push({x:hub[0]+4.5*Math.cos(a),z:hub[1]+4.5*Math.sin(a),y:.49,hy:1.8,r:4,halo:0});
  }
  for(const [x,z] of [[-335,1015],[-329,1036],[-329,1056],[-326,1077],[-323,1099],[-321,1125],[-332,1143],[-354,1154]]) lamp(x,z,.31);
  // Narrow ornamental hedges trace the lawns beside the mast.
  for (const [x,z,X,Z] of [[-334,1084,-337,1095],[-327,1091,-326,1106],[-338,1120,-326,1118],[-342,1129,-337,1140]]) {
    const n=Math.ceil(Math.hypot(X-x,Z-z)/.48);
    for(let j=0;j<=n;j++){
      const u=j/n;
      hedge.push({x:x+(X-x)*u,y:.445,z:z+(Z-z)*u,s:.35,ry:j});
    }
  }
  const turf=merge(beds), pos=turf.attributes.position, uv=[];
  for(let i=0;i<pos.count;i++) uv.push(pos.getX(i)/5,pos.getZ(i)/5);
  turf.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  // Keep walkable slabs separate from fine trim so Play can raycast them.
  for(const floor of floors) g.add(mesh(floor,PAVING,false));
  g.add(mesh(merge(stone),MAT.stone()),mesh(merge(steel),std({metalness:.45,roughness:.42})),
    mesh(merge(bulbs),warmGlow(),false),lightPools(pools,{power:.54,color:0xffda9d}),
    mesh(turf,grassMat(),false),instances(shrub(182,[0x457932,0x74a537]),leafMaterial,hedge),
    instances(flowerClump(183,0xf8ae39),leafMaterial,flowers,false));
  return g;
}

// Palm walk and round shelter beside Pier 3.
function riversidePark() {
  const g = new THREE.Group(), pave = [], seat = [], pole = [], lamp = [], roof = [];
  const { x0, x1, z0 } = BDP, z1 = PIER3.z - 17, cx = (x0 + x1) / 2, random = rng(91);
  const bushes = [], flowers = [], trees = [], palms = [];
  const px = (z) => cx + Math.sin((z - z0) / 9) * 2.2;
  { // one winding ribbon with a paler edge on both sides (it was a row of turned slabs with jagged edges)
    const side = (o) => Array.from({ length: Math.floor((z1 - z0 - 2) / 0.6) + 1 }, (_, i) => { const z = z0 + 1 + i * 0.6, s = Math.atan((px(z + 0.1) - px(z - 0.1)) / 0.2); return [px(z) + o * Math.cos(s), z - o * Math.sin(s)]; });
    const strip = (a, b, h, c) => pave.push(paint(new THREE.ExtrudeGeometry(new THREE.Shape([...side(a), ...side(b).reverse()].map(([x, z]) => new THREE.Vector2(x, -z))), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), c));
    strip(-1.15, 1.15, 0.1, 0xcfc8b6); strip(-1.38, -1.15, 0.14, 0xe6dfcf); strip(1.15, 1.38, 0.14, 0xe6dfcf);
  }
  for (let z = z0 + 6; z < z1 - 4; z += 14) {
    const x = px(z) + 1.9; seat.push(box(0.5, 0.08, 1.8, 0x9a7048, x, 0.5, z), box(0.1, 0.45, 1.8, 0x9a7048, x + 0.22, 0.78, z), box(0.5, 0.4, 0.1, 0x3a3f44, x, 0.25, z - 0.8), box(0.5, 0.4, 0.1, 0x3a3f44, x, 0.25, z + 0.8));
    const lx = px(z + 7) - 1.9; pole.push(cyl(0.08, 0.12, 4, 0x2e4a3a, lx, 2.1, z + 7, 8)); lamp.push(ball(0.28, 0xfff2d0, lx, 4.2, z + 7, 1));
  }
  const sz = (z0 + z1) / 2, sx = px(sz) - 4.2;                       // round shelter: six posts, a white conical roof
  pave.push(cyl(3.4, 3.4, 0.1, 0xd9d2bf, sx, 0.07, sz, 24)); roof.push(cyl(0.3, 3.7, 0.9, 0xf0ede4, sx, 3.5, sz, 12), cyl(3.7, 3.7, 0.12, 0x2f6fb0, sx, 3.0, sz, 12));
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; pole.push(cyl(0.1, 0.1, 3, 0xf4f3ee, sx + Math.cos(a) * 3.1, 1.55, sz + Math.sin(a) * 3.1, 8)); }
  for (let z = z0 + 2; z < z1 - 1; z += 6) { palms.push({ x: x0 + 1.5, y: 0.05, z, ry: z, s: 0.85 }); flowers.push({ x: px(z + 3) - 1.8, y: 0.05, z: z + 3, ry: z, s: 0.9 }, { x: px(z + 3) + 1.5, y: 0.05, z: z + 3.6, ry: z, s: 0.9 }); }
  for (let i = 0; i < 16; i++) { const z = z0 + 2 + random() * (z1 - z0 - 4), side = random() < 0.5 ? -1 : 1; (i % 3 ? trees : bushes).push({ x: px(z) + side * (4 + random() * 3), y: 0.05, z, ry: random() * 6, s: 0.7 + random() * 0.3 }); }
  // keep the friendship ring's round terrace open (after the draws, so the rest stay put)
  for (const list of [trees, palms, bushes, flowers]) for (let i = list.length - 1; i >= 0; i--) if (Math.hypot(list[i].x - RING.x, list[i].z - RING.z) < (list === trees ? 13 : 8)) list.splice(i, 1);
  for (const list of [pave, seat, pole, lamp]) for (let i = list.length - 1; i >= 0; i--) { list[i].computeBoundingBox(); const c = list[i].boundingBox.getCenter(new THREE.Vector3()); if (onFriendship(c.x, c.z)) list.splice(i, 1); }
  g.add(mesh(merge(pave.map(clean))), mesh(merge(seat.map(clean))), mesh(merge(pole.map(clean))), mesh(merge(roof.map(clean))));
  g.add(new THREE.Mesh(merge(lamp.map(clean)), warmGlow()));
  g.add(instances(flowerClump(85, 0xf2c230), leafMaterial, flowers), instances(shrub(86, [0x4a9a2a, 0x62ad34]), leafMaterial, bushes));
  g.add(plant(shadeTree(87, [0x4a9a20, 0x62ad24]), trees.map((t) => ({ ...t, s: t.s * 0.7 }))), plant(palm(88), palms));
  return g;
}

// Thủ Ngữ flagpole at the mapped octagonal footprints (-345.45,1120). The signal mast has a slim white shaft
// with three yard-arms and a flag. Saigoneer (Jan 2021): repaired, repainted and lit, set in a new 3,530 m2 park. No source describes
// the base, so it is a guess in the city's granite park style: a paved round plaza with radial joints, a lawn ring with a flower border,
// a two-step granite plinth with a bevelled drum, a dark iron ring rail on stone posts, granite benches and small uplights at the mast.
function flagpole() {
  const g = new THREE.Group(), granite = [], pale = [], wh = [], red = [], iron = [], light = [];
  const ring = (r0, r1, y, h, c, seg = 64) => {
    // a flat annulus slab with a top and both faces
    const sh = new THREE.Shape().absarc(0, 0, r1, 0, Math.PI * 2, false);
    if (r0 > 0) sh.holes.push(new THREE.Path().absarc(0, 0, r0, 0, Math.PI * 2, true));
    return paint(new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: seg }).rotateX(-Math.PI / 2).translate(0, y, 0), c);
  };
  // plaza: pale granite paving, a darker band, then the lawn ring and the outer kerb
  pale.push(ring(0, 7.2, 0.0, 0.06, 0xd6d0c2), ring(7.2, 7.8, 0.0, 0.07, 0x8f8b82));
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; granite.push(box(0.05, 0.012, 5.2, 0x9c978c, Math.cos(a) * 4.6, 0.066, Math.sin(a) * 4.6, -a + Math.PI / 2)); }
  granite.push(ring(4.6, 4.7, 0.06, 0.008, 0x9c978c), ring(11.6, 12.0, 0, 0.16, 0xb9b3a6));
  // the plinth: two granite steps with nosings, a bevelled drum and a moulded cap
  granite.push(cyl(3.9, 4.0, 0.32, 0xb7b1a3, 0, 0.22, 0, 40), cyl(4.02, 4.02, 0.05, 0xd2ccbe, 0, 0.385, 0, 40));
  granite.push(cyl(3.1, 3.2, 0.32, 0xb7b1a3, 0, 0.54, 0, 40), cyl(3.22, 3.22, 0.05, 0xd2ccbe, 0, 0.705, 0, 40));
  granite.push(cyl(1.75, 1.95, 0.25, 0xa9a396, 0, 0.85, 0, 32), cyl(1.6, 1.72, 1.1, 0xcfc8b8, 0, 1.52, 0, 32), cyl(1.8, 1.62, 0.18, 0xe0dacc, 0, 2.16, 0, 32), cyl(1.45, 1.7, 0.16, 0xd2ccbe, 0, 2.33, 0, 32));
  // a bronze plaque on the drum, facing the road
  iron.push(box(0.05, 0.5, 0.8, 0x6b5434, -1.66, 1.55, 0));
  // mast: a tapered white shaft with a collar at its foot, three yard-arms with stays, a topmast and a ball finial
  wh.push(cyl(0.5, 0.58, 0.4, 0xe6e4dc, 0, 2.6, 0, 16), cyl(0.22, 0.42, 30, 0xf4f3ee, 0, 17.2, 0, 16), cyl(0.12, 0.2, 8, 0xf4f3ee, 0, 35.2, 0, 12), ball(0.24, 0xf4f3ee, 0, 39.4, 0));
  for (const [y, w] of [[13, 7], [20, 5.4], [27, 4]]) {
    wh.push(box(w, 0.2, 0.2, 0xf4f3ee, 0, y, 0), box(0.5, 0.36, 0.36, 0xe6e4dc, 0, y, 0));
    for (const sx of [-1, 1]) iron.push(rod(v3(0, y - 3.2, 0), v3(sx * w / 2, y, 0), 0.025, 0.025, 0x3a3c3e, 4), rod(v3(sx * w / 2, y, 0), v3(0, y + 2.2, 0), 0.02, 0.02, 0x3a3c3e, 4));
  }
  iron.push(rod(v3(0, 2.4, 0.4), v3(0, 38.6, 0.15), 0.012, 0.012, 0x2e3032, 3)); // halyard
  // Cloth and star follow the same folds. The free edge lifts off the pole.
  const cloth = (u,v) => v3(7.5*u,39.1-2.45*v+.23*u*Math.sin(7*u+.6*v),
    .15+u*(.46*Math.sin(9*u+.35*v)+.17*Math.sin(17*u)));
  const clothPts=[], starPts=[];
  for(let i=0;i<36;i++) for(let j=0;j<8;j++){
    const a=i/36,b=(i+1)/36,c=j/8,d=(j+1)/8;
    clothPts.push(cloth(a,c),cloth(a,d),cloth(b,c),cloth(b,c),cloth(a,d),cloth(b,d));
  }
  const tip = i => {
    const a=i*Math.PI/5-Math.PI/2, r=i%2?.31:.81;
    return [.5+r*Math.cos(a)/3.675,.5+r*Math.sin(a)/2.45];
  };
  for(let i=0;i<10;i++){
    const a=tip(i), b=tip(i+1);
    const vertex=(u,v)=>cloth(.5+u*(a[0]-.5)+v*(b[0]-.5),.5+u*(a[1]-.5)+v*(b[1]-.5));
    for(let j=0;j<10;j++) for(let k=0;k<10-j;k++){
      const u=j/10,v=k/10;
      starPts.push(vertex(u,v),vertex(u+.1,v),vertex(u,v+.1));
      if(j+k<9) starPts.push(vertex(u+.1,v),vertex(u+.1,v+.1),vertex(u,v+.1));
    }
  }
  for(const [pts,color] of [[clothPts,0xdb1823],[starPts,0xffdb21]]){
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    geo.computeVertexNormals();
    g.add(mesh(geo,new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:.85,
      polygonOffset:true,polygonOffsetFactor:pts===starPts?-3:0,polygonOffsetUnits:pts===starPts?-3:0})));
  }
  // Octagonal tiled cap and cornice on the existing signal plinth.
  for(const [r,y] of [[9.4,3.25],[7.4,4.45]]){
    wh.push(cyl(r,r,.16,0xeee1c3,0,y,0,8),cyl(1.2,r,1.53,0xb95934,0,y+.84,0,8));
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      wh.push(rod(v3(r*Math.sin(a),y+.09,r*Math.cos(a)),v3(1.2*Math.sin(a),y+1.62,1.2*Math.cos(a)),.105,.09,0xf0cc97,6));
      if(r>9) wh.push(cyl(.39,.46,3.1,0xf3e2c4,7.3*Math.sin(a),1.65,7.3*Math.cos(a),8));
    }
  }
  wh.push(cyl(1.55,1.55,.24,0xe9daba,0,6.1,0,12));
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2+.38;
    iron.push(rod(v3(8*Math.sin(a),3.4,8*Math.cos(a)),v3(0,29,0),.04,.04,0x454849,5));
  }
  light.push(ball(.23,0xffebbf,0,39.6,0,1));
  // the ring rail round the lawn edge: squat granite posts with caps and two dark iron bars between them
  const n = 28, R = 7.5;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R;
    if (Math.abs(Math.cos(a) + 1) < 0.03) continue; // an opening facing the road (west)
    granite.push(box(0.26, 0.72, 0.26, 0xc6c0b2, x, 0.36, z, -a), box(0.34, 0.08, 0.34, 0xdcd6c8, x, 0.76, z, -a));
    const a2 = (i + 1) / n * Math.PI * 2, x2 = Math.cos(a2) * R, z2 = Math.sin(a2) * R;
    if (Math.abs(Math.cos(a2) + 1) < 0.03) continue;
    for (const y of [0.32, 0.62]) iron.push(rod(v3(x, y, z), v3(x2, y, z2), 0.022, 0.022, 0x2b2d2f, 5));
  }
  // uplights in the top step, aimed at the mast
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; light.push(cyl(0.16, 0.16, 0.05, 0xfff2d8, Math.cos(a) * 3.55, 0.42, Math.sin(a) * 3.55, 12)); }
  // granite benches on the plaza, facing the mast
  for (const a of [0.9, 2.2, 4.1, 5.4]) {
    const x = Math.cos(a) * 9.4, z = Math.sin(a) * 9.4;
    granite.push(box(2.2, 0.08, 0.55, 0xd9d3c5, x, 0.46, z, -a + Math.PI / 2), box(0.4, 0.42, 0.45, 0xb0aa9d, x + Math.cos(a + Math.PI / 2) * 0.8, 0.21, z + Math.sin(a + Math.PI / 2) * 0.8, -a + Math.PI / 2), box(0.4, 0.42, 0.45, 0xb0aa9d, x - Math.cos(a + Math.PI / 2) * 0.8, 0.21, z - Math.sin(a + Math.PI / 2) * 0.8, -a + Math.PI / 2));
  }
  const stone = grain3d(std({ roughness: 0.82 }), 'granite_wall', 1.2, 0.5);
  g.add(mesh(merge([...granite, ...pale].map(clean)), stone), mesh(merge([...wh, ...red].map(clean)), std({ roughness: 0.5 })), mesh(merge(iron.map(clean)), std({ roughness: 0.45, metalness: 0.6 })), mesh(merge(light.map(clean)), warmGlow()));
  // the lawn ring between paving and rail, with a border of red and yellow flowers and clipped shrubs at the rail posts
  const lg = new THREE.RingGeometry(7.8, 11.6, 64).rotateX(-Math.PI / 2).translate(0, 0.05, 0), lc = new THREE.Color(0x6f9a3c);
  lg.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: lg.attributes.position.count }, () => [lc.r, lc.g, lc.b]).flat(), 3));
  const uv = lg.attributes.uv, lp = lg.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, lp.getX(i) / 6, lp.getZ(i) / 6);   // metre-scaled, so the blades match the other lawns
  const lawn = new THREE.Mesh(lg, grassMat());
  lawn.receiveShadow = true;
  g.add(lawn);
  const random = rng(952), flowers = [[], []], bushes = [];
  for (let i = 0; i < 70; i++) { const a = i / 70 * Math.PI * 2 + random.range(-0.02, 0.02), r = 8.3 + random.range(-0.15, 0.15); if (Math.abs(Math.cos(a) + 1) < 0.05) continue; flowers[i % 2].push({ x: Math.cos(a) * r, y: 0.05, z: Math.sin(a) * r, s: random.range(0.8, 1.1), ry: random() * 6 }); }
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * Math.PI * 2; if (Math.abs(Math.cos(a) + 1) < 0.12) continue; bushes.push({ x: Math.cos(a) * 11, y: 0.05, z: Math.sin(a) * 11, s: random.range(0.9, 1.2), ry: random() * 6 }); }
  g.add(instances(flowerClump(953, 0xd8352b), leafMaterial, flowers[0]), instances(flowerClump(954, 0xf2c230), leafMaterial, flowers[1]), instances(shrub(955, [0x3f8a2e, 0x57a23a]), leafMaterial, bushes));
  // Keep the whole plinth landward of the mapped quay.
  g.scale.set(.49,1,.49);
  g.position.set(-345.45,.31,1120);
  return g;
}

// ---------------------------------------------------------------- assembly

export function bachDang(crowd) {
  const group = new THREE.Group();
  const land = new THREE.Group();
  land.position.set(BD.x, 0, BD.z);
  wharf(land); hall(land); dock(land); terrace(land); katinat(land); gate(land);
  group.add(land);
  const boats = [-13, 12, 30].map((z) => {
    const b = riverTaxi({ docked: true });
    b.position.set(BD.x + 23.0, WATER, BD.z + z);
    b.updateMatrix();
    return b;
  });
  group.add(...boats, pier3(), pier3(PIER2, true), southQuay(), flagpole(), cornerGarden(), northBlock(), majesticPark(), walkStreet(), riversidePark(), friendship(), flagQuay());
  // night light for pier 3 and the flagpole: pools on the pontoon and plaza, a glow along the cruise boat's glass, a lit plinth
  group.add(lightPools([...[-12, 0, 12].map((z) => ({ x: PIER3.x + 16, y: DOCK + 0.055, z: PIER3.z + z, r: 7, halo: 0.5, hy: 3.2 })), { x: PIER3.x - 6, y: 0.09, z: PIER3.z, r: 9, halo: 0, hy: 4 }, { x: PIER3.x + 22.7, y: 1.4, z: PIER3.z + 4, r: 8, halo: 0.15, hy: 4.6 }, { x: -311, y: 0.6, z: 952, r: 9, halo: 0.5, hy: 5 }, ...[-12, 0, 12].map((z) => ({ x: PIER2.x + 16, y: DOCK + 0.055, z: PIER2.z + z, r: 6, halo: 0.45, hy: 3.2 })), { x: PIER2.x - 6, y: 0.21, z: PIER2.z, r: 7, halo: 0, hy: 4 }], { power: 0.42, color: 0xffe0a8 }));
  // the wharf across from the statue: soft pools under the shades and along the stone path, so it is not a dark patch after sunset
  group.add(lightPools([[-270, 527], [-276, 540], [-284, 531], [-290, 545], [-296, 533]].map(([x, z]) => ({ x, y: 0.24, z, r: 8, halo: 0 })), { power: 0.5, color: 0xffd9a0, falloff: 1.5 }));
  group.add(lightPools([...[-24, -8, 8, 24].map((z) => ({ x: BD.x + 9.6, y: 0.2, z: BD.z + z, r: 7, halo: 0.5, hy: 4.6 })), { x: BD.x - 14, y: 0.3, z: BD.z + 5, r: 13, halo: 0.5, hy: 4.2 }, { x: BD.x - 18, y: 0.3, z: BD.z + 21, r: 8, halo: 0.5, hy: 5 }], { power: 0.55, color: 0xffd9a0 }));
  let seed = 7700;
  const stand = (lx, y, lz, face, extra) => {
    const [x, z] = bdAt(lx, lz), matrix = new THREE.Matrix4().makeRotationY(face).setPosition(x, y, z);
    crowd.add(lookFor(seed++, extra), () => ({ matrix, phase: seed }));
  };
  [[19, -20], [19.6, -18.4], [19, -6], [19.8, 2], [19.2, 4.4], [19.6, 18]].forEach(([x, z], i) => stand(x, DOCK, z, Math.PI / 2 + (i % 2 ? 0.4 : -0.2), { pose: i % 3 === 1 ? 'phone' : 'stand' }));
  [[-13.4, 2], [-12.4, 3.4], [-8, -5], [3, -14], [5, 8], [-3, 14]].forEach(([x, z], i) => stand(x, G + 0.12, z, i % 2 ? Math.PI / 2 : -Math.PI / 2, { pose: i % 3 === 2 ? 'phone' : 'stand' }));
  [[-2.4 - 0.7, -22], [-2.4 + 0.7, -22], [-2.4 - 0.7, -15.2], [-2.4 + 0.7, -8.4]].forEach(([x, z], i) => stand(x, G + 0.12, z, i % 2 ? Math.PI / 2 : -Math.PI / 2, { pose: 'sit', backpack: false, hat: null }));
  // the terraces: guests seated at Katinat's steel tables (they face the table), two at the order window, a short queue and diners at the teal café
  { const K0 = 35, KX = [-20.8, -22.4];
    [[1, -1, 0], [1, 1, 1], [2, -1, 0], [3, 1, 1], [3, -1, 0], [4, -1, 0], [0, 1, 0], [2, 1, 1]].forEach(([k, o, xi]) => stand(KX[xi], G + 0.12, K0 + 1.5 + k * 2.6 + o * 0.8, o < 0 ? 0 : Math.PI, { pose: 'sit', backpack: false, hat: null }));
    [[-19.6, 42.1], [-19.6, 43.1]].forEach(([x, z], i) => stand(x, G + 0.12, z, Math.PI / 2, { pose: i ? 'phone' : 'stand', backpack: false }));
    [[-27.6, 27.2], [-27.7, 28.5]].forEach(([x, z], i) => stand(x, G + 0.12, z, Math.PI / 2, { pose: i ? 'stand' : 'phone', backpack: false }));
    [[-27.4 - 0.85, 32.6, Math.PI / 2], [-27.4 + 0.85, 30.8, -Math.PI / 2], [-27.4 - 0.85, 34.4, Math.PI / 2]].forEach(([x, z, f]) => stand(x, G + 0.12, z, f, { pose: 'sit', backpack: false, hat: null }));
  }
  return group;
}
