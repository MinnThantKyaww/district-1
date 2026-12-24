import { KITE_MATS } from './picnicLayout.js';
// The pretty extras laid over every place: strings of lamps, silk lanterns,
// flower pots and beds, blossom trees, benches, flower-seller bicycles, and
// the small things that move (petals, butterflies, water hyacinth on the river).
// These are decoration chosen to suit each place, not surveyed from the real one.
// Everything repeated is instanced, so thousands of pieces stay cheap.
import { butterflyMaterials, butterflyWing } from './butterfly.js';
import * as THREE from 'three';
import { v3, box, cyl, rod, merge, mesh, solid, instances, inside, distToLine, rng, paint } from './kit.js';
import { STREET_WAYS } from './streets.js';
import { shrub, flowerClump, shadeTree, plant, leafMaterial } from './plants.js';
import {
  PIER, pierAt, riverAt, roadAt, inPier, inDjoy, inOpera, inStageArea, inCentral, underBridge, ZONE,
} from './layout.js';

const random = rng(211);
const WOOD = 0xa8713f, IRON = 0x2c3a38, STONE = 0xcabfa8, CREAM = 0xf1e9d8;
const PINK = [0xff8fc0, 0xffb3d4, 0xf76aa8], YELLOW = [0xffd21f, 0xffe45c, 0xf5b800];
const PURPLE = [0xb37be8, 0xcf9ef5, 0x9a62d6], FLAME = [0xff5a2a, 0xff7a1f, 0xe83a24];
const BLOOMS = [0xff5f9e, 0xffd23c, 0xffffff, 0xff6a3d, 0xb47cff, 0xe8353f];
const SILK = [0xe8352b, 0xff8a1f, 0xffc42e, 0xe8456f, 0x2fa98a, 0x7a5ad6];

// everything asked for is gathered here, then built once
const bag = () => ({
  parts: [], rugs: [], cables: [], bulbs: [], lanterns: [], posts: [], pots: [], benches: [],
  flowers: BLOOMS.map(() => []), leaves: [], trees: [PINK, YELLOW, PURPLE, FLAME].map(() => []), bikes: [], petals: [], haunts: [],
});

// one clump of flowers, in colour k
const bloom = (out, k, x, y, z, s = 1) => out.flowers[k % BLOOMS.length].push({ x, y, z, s: s * random.range(0.8, 1.2), ry: random() * 6.3 });

function blossom(out, kind, x, z, s = 0.55, y = 0.2) {
  if (random() < 0.4) return; // fewer blossom trees: more open lawn and sky
  out.trees[kind].push({ x, y, z, s: s * random.range(0.9, 1.12), ry: random() * 6.3 });
  out.petals.push([x, z, y + 6.2 * s, 3.4 * s]);
  // fallen petals round the foot
  for (let i = 0; i < 14; i++) {
    const a = random() * 6.3, r = random() * 4 * s;
    out.fallen?.push({ x: x + Math.cos(a) * r, y: y + 0.16, z: z + Math.sin(a) * r, color: [PINK, YELLOW, PURPLE, FLAME][kind][i % 3], ry: a });
  }
}

// a ceramic pot with a mound of leaves and flowers
function pot(out, x, y, z, k, s = 1) {
  out.pots.push({ x, y, z, s, color: [0xd9724a, 0xf2ede2, 0x3f78a8, 0x5d8f7a][k % 4] });
  out.leaves.push({ x, y: y + 0.42 * s, z, s: 0.5 * s, ry: k });
  for (let i = 0; i < 3; i++) bloom(out, k, x + Math.cos(i * 2.1) * 0.17 * s, y + 0.62 * s, z + Math.sin(i * 2.1) * 0.17 * s, 0.55 * s);
}

// a string of lamps hanging between two points
function festoon(out, a, b, sag = 0.5, lanterns = false) {
  const length = a.distanceTo(b), n = Math.max(2, Math.round(length / (lanterns ? 1.5 : 0.7)));
  const point = (t) => a.clone().lerp(b, t).add(v3(0, -4 * sag * t * (1 - t), 0));
  for (let i = 0; i < n; i++) {
    out.cables.push(rod(point(i / n), point((i + 1) / n), 0.014, 0.014, 0x2b2b30, 3));
    const p = point((i + 0.5) / n);
    if (lanterns) out.lanterns.push({ x: p.x, y: p.y - 0.3, z: p.z, color: SILK[(i + Math.round(a.x)) % SILK.length] });
    else out.bulbs.push({ x: p.x, y: p.y - 0.09, z: p.z });
  }
}
// poles in a line or ring, with lamps strung from top to top
function strung(out, points, y, height, { closed = false, sag = 0.55, lanterns = false } = {}) {
  const tops = points.map(([x, z]) => {
    out.posts.push({ x, y, z, sy: height });
    return v3(x, y + height, z);
  });
  for (let i = 0; i + 1 < tops.length + (closed ? 1 : 0); i++) festoon(out, tops[i], tops[(i + 1) % tops.length], sag, lanterns);
}

function bench(out, x, y, z, ry) {
  out.benches.push({ x, y, z, ry });
}

// a raised stone bed brimming with one or two colours
function bed(out, x, y, z, rx, rz, turn, k) {
  const cos = Math.cos(turn), sin = Math.sin(turn);
  out.parts.push(box(rx * 2, 0.34, rz * 2, STONE, x, y + 0.17, z, turn), box(rx * 2 - 0.24, 0.06, rz * 2 - 0.24, 0x5a3d2a, x, y + 0.36, z, turn));
  for (let u = -rx + 0.4; u < rx - 0.2; u += 0.52) {
    for (let w = -rz + 0.35; w < rz - 0.2; w += 0.5) {
      bloom(out, k + (Math.abs(u) < rx * 0.4 ? 1 : 0), x + u * cos + w * sin, y + 0.28, z - u * sin + w * cos, 0.85);
    }
  }
}

// the flower seller's bicycle: baskets of blooms front and back
function flowerBike(out, x, y, z, ry) {
  out.bikes.push({ x, y, z, ry });
  const cos = Math.cos(ry), sin = Math.sin(ry);
  for (const [u, h, k] of [[-0.75, 1.0, 0], [-0.95, 1.12, 1], [-0.62, 1.2, 3], [0.8, 0.98, 4], [-0.8, 1.32, 2]]) {
    for (let i = 0; i < 4; i++) {
      const dx = u + random.range(-0.12, 0.12), dz = random.range(-0.28, 0.28);
      bloom(out, k + i * (i > 2 ? 1 : 0), x + dx * cos + dz * sin, y + h - 0.3, z - dx * sin + dz * cos, 0.6);
    }
  }
}

// ---------------- the places ----------------

// the Riverstage plaza: a ring of lamps, flower beds, blossom and benches
function plaza(out) {
  const C = [143, 355], on = (a, r) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r];
  const arc = Array.from({ length: 10 }, (_, i) => on(1.55 + i * 0.4, 25.5));
  strung(out, arc, 0.35, 4.6, { sag: 0.7 });
  for (let i = 0; i < 9; i++) {
    const a = 1.75 + i * 0.4, [x, z] = on(a, 28);
    if (i % 2) {
      bed(out, x, 0.34, z, 2.6, 0.8, Math.PI / 2 - a, i % 6);
      bench(out, ...[on(a, 26.4)[0], 0.35, on(a, 26.4)[1]], Math.PI / 2 - a);
    } else bed(out, x, 0.34, z, 1.9, 0.9, Math.PI / 2 - a, (i + 3) % 6);
  }
  flowerBike(out, 130, 0.35, 340, 0.7);
  flowerBike(out, 128, 0.35, 372, 2.4);
  for (const [x, z, k] of [[118, 340, 0], [114, 352, 0], [117, 379, 1], [128, 387, 0], [181, 332, 2], [201, 357, 1], [134, 405, 2], [146, 407, 0], [185, 405, 0], [190, 436, 1], [135, 446, 2]]) blossom(out, k, x, z, 0.55, 0.3);
  out.haunts.push([143, 355, 5], [166, 428, 18], [117, 408, 12]);
}

// lamps over each café's tables and pots by its door
function cafes(out) {
  const spot = (cx, cz, rx, rz, a) => [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz];
  const ring = (cx, cz, rx, rz, mid, spread, k, y) => {
    for (const side of [-1, 1]) {
      strung(out, [0.28, 0.62, 0.96, 1.3].map((a) => spot(cx, cz, rx, rz, mid + side * a)), y, 3.4, { sag: 0.35 });
    }
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      const [x, z] = spot(cx, cz, rx - 5.6 + i * 0.15, rz - 5.6 + i * 0.15, mid + side * (0.2 + i * 0.045));
      pot(out, x, y, z, k + i, 0.9 + (i % 2) * 0.3);
    }
  };
  ring(171, 348, 15.6, 17.1, Math.PI, 1, 0, 0.4);        // Highlands
  ring(166.2, 324.3, 15.4, 15.4, Math.PI - 0.35, 1, 1, 0.36); // Katinat
  ring(167, 389, 19.4, 21.4, Math.PI, 1, 4, 0.36);        // Lar
  flowerBike(out, 154, 0.36, 372, -0.9);
}

// the waterbus station and the riverside café deck
function station(out) {
  const y = 0.34;
  for (let z = -29; z <= 29; z += 2.4) {
    if (Math.abs(z - 12) < 4.8) continue;   // the gangway lands 12 m south of the hall's middle (SHIFT in pier.js): no pots in its opening
    const [x, wz] = pierAt(-21.8, z);
    pot(out, x, y, wz, Math.round(Math.abs(z)), 0.8);
  }
  for (const x of [-20.6, -9.4]) strung(out, [-30.5, -24, -17.5, -11, -5].map((z) => pierAt(x, z)), y, 3.2, { sag: 0.4 });
  for (const z of [-30.5, -17.5, -5]) {
    const [ax, az] = pierAt(-20.6, z), [bx, bz] = pierAt(-9.4, z);
    festoon(out, v3(ax, y + 3.2, az), v3(bx, y + 3.2, bz), 0.5);
  }
  for (const z of [18, 22, 26]) {   // (benches at 10 and 14 stood in line with the gangway opening at 12)
    const [x, wz] = pierAt(-18, z);
    bench(out, x, y, wz, PIER.ry + Math.PI);
  }
  const [bx, bz] = pierAt(-6, 30);
  flowerBike(out, bx, y, bz, PIER.ry + 1.2);
}

// the village temple: red and gold lanterns, yellow apricot blossom in big jars
function shrine(out) {
  const AT = { x: 132, z: 480.7, ry: -0.21 };
  const at = (x, z) => [AT.x + x * Math.cos(AT.ry) + z * Math.sin(AT.ry), AT.z - x * Math.sin(AT.ry) + z * Math.cos(AT.ry)];
  for (const z of [-13.5, 13.5]) strung(out, [-49, -42, -35, -28].map((x) => at(x, z)), 0.34, 4.2, { sag: 0.4, lanterns: true });
  for (const x of [-30.5, -34.5, -38.5, -42.5]) for (const z of [-8.4, 8.4]) {
    const [wx, wz] = at(x, z);
    if (x === -30.5 || x === -38.5) {
      const jar = (pts, color) => out.parts.push(paint(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 28).translate(wx, 0.34, wz), color));
      jar([[0.4, 0], [0.44, 0.06], [0.56, 0.22], [0.7, 0.46], [0.72, 0.62], [0.64, 0.78], [0.6, 0.84]], 0x2f5f8f); jar([[0.6, 0.82], [0.74, 0.86], [0.76, 0.93], [0.66, 0.97], [0.62, 0.9]], CREAM); for (const [r, y] of [[0.575, 0.22], [0.725, 0.54], [0.665, 0.76]]) jar([[r, y - 0.025], [r + 0.02, y], [r, y + 0.025]], CREAM);
      out.parts.push(cyl(0.63, 0.63, 0.04, 0x4a3a2a, wx, 1.22, wz, 24));
      for (let i = 0; i < 7; i++) { const a = i * 0.9, d = i ? 0.38 : 0; out.leaves.push({ x: wx + Math.cos(a) * d, y: 1.28, z: wz + Math.sin(a) * d, s: 0.55, ry: a }); if (i) bloom(out, 1, wx + Math.cos(a + 0.4) * 0.42, 1.5, wz + Math.sin(a + 0.4) * 0.42, 0.6); }
      blossom(out, 1, wx, wz, 0.21, 1.1);
    } else pot(out, wx, 0.34, wz, 1, 1.4);
  }
  for (let x = -50; x <= -20; x += 1.9) for (const z of [-16, 16]) { const [wx, wz] = at(x, z); pot(out, wx, 0.34, wz, Math.round(x) % 2 ? 1 : 5, 0.75); }
  out.haunts.push([95, 480, 10], [152, 536, 14]);
  out.haunts.push([352, 140, 16], [345, 185, 14], [240, 280, 14], [232, 322, 12]); // the Galleria lawn and the Opera park
}

// the central park: picnics on the kite lawn, blossom along the road side
function riverPark(out) {
  // picnic cloths with baskets on the kite lawn
  for (const [i, { x, z, ry: turn }] of KITE_MATS.entries()) {
    const c = [0xe8473c, 0x3f8fd0, 0xf2a92e, 0xd9569a][i % 4], cs = Math.cos(turn), sn = Math.sin(turn);
    const first = out.parts.length;   // everything below is built for ground at 0.26 and lowered onto the lawn (0.08) at the end
    // local (u across, v along) to world; the cloth is a gingham blanket: a pale ground, wide bands of colour both ways that
    // cross as a darker check, a woven edge band, short fringe on two sides and one folded-over corner
    const at = (u, v) => [x + u * cs + v * sn, z - u * sn + v * cs];
    const lay = (w, d, y, h, col, u, v) => { const [wx, wz] = at(u, v); out.parts.push(box(w, h, d, col, wx, y, wz, turn)); };
    const dark = new THREE.Color(c).multiplyScalar(0.78).getHex();
    lay(2.4, 1.8, 0.255, 0.022, CREAM, 0, 0);
    for (let k = -2; k <= 2; k++) { lay(0.26, 1.8, 0.268, 0.008, c, k * 0.46, 0); }
    for (let k = -1; k <= 1; k++) { lay(2.4, 0.26, 0.272, 0.008, c, 0, k * 0.6); }
    for (let k = -2; k <= 2; k++) for (let m = -1; m <= 1; m++) lay(0.26, 0.26, 0.278, 0.006, dark, k * 0.46, m * 0.6);
    lay(2.4, 0.06, 0.262, 0.012, dark, 0, 0.87); lay(2.4, 0.06, 0.262, 0.012, dark, 0, -0.87);
    for (let k = -11; k <= 11; k++) { lay(0.03, 0.12, 0.258, 0.008, CREAM, k * 0.1, 0.96); lay(0.03, 0.12, 0.258, 0.008, CREAM, k * 0.1, -0.96); }
    lay(0.5, 0.5, 0.29, 0.02, c, 1.0, -0.62);   // the folded-over corner
    // a wicker basket with a hinged lid and arched handle, two cups, a bottle, a plate of fruit and a round cushion
    const [bx, bz] = at(0.55, 0.15), [kx, kz] = at(-0.5, -0.1), [pxx, pzz] = at(-0.1, 0.45), [cx, cz] = at(-0.85, 0.45);
    out.parts.push(box(0.5, 0.26, 0.34, 0x9a6c3a, bx, 0.4, bz, turn), box(0.52, 0.04, 0.36, 0x7a5228, bx, 0.545, bz, turn), box(0.5, 0.05, 0.34, 0x8a5e30, bx, 0.28, bz, turn));
    for (let k = 0; k < 5; k++) out.parts.push(box(0.5, 0.012, 0.345, 0x6f4a24, bx, 0.3 + k * 0.05, bz, turn));
    for (const e of [-0.2, 0.2]) { const [hx, hz] = at(0.55 + e * 0, 0.15 + e * 0.7); out.parts.push(box(0.03, 0.2, 0.03, 0x6f4a24, hx, 0.64, hz, turn)); }
    { const [hx, hz] = at(0.55, 0.15); out.parts.push(box(0.03, 0.03, 0.4, 0x6f4a24, hx, 0.74, hz, turn)); }
    out.parts.push(cyl(0.035, 0.035, 0.2, 0x3f7a4a, kx, 0.37, kz, 10), cyl(0.014, 0.03, 0.09, 0x3f7a4a, kx, 0.51, kz, 10), cyl(0.016, 0.016, 0.012, 0xd9c070, kx, 0.565, kz, 6));
    out.parts.push(cyl(0.2, 0.17, 0.018, 0xf4f1ea, pxx, 0.275, pzz, 16));
    for (let k = 0; k < 5; k++) out.parts.push(cyl(0.05, 0.05, 0.05, [0xe0553a, 0xf2b53a, 0x9ec64a, 0xe0553a, 0xf2b53a][k], pxx + Math.cos(k * 1.26) * 0.09, 0.31, pzz + Math.sin(k * 1.26) * 0.09, 8));
    for (let k = 0; k < 2; k++) { const [qx, qz] = at(-0.3 + k * 0.28, -0.55); out.parts.push(cyl(0.04, 0.032, 0.08, 0xf4f1ea, qx, 0.31, qz, 10)); }
    out.parts.push(cyl(0.22, 0.22, 0.1, new THREE.Color(c).offsetHSL(0, 0, 0.12).getHex(), cx, 0.32, cz, 16), cyl(0.2, 0.2, 0.02, dark, cx, 0.375, cz, 16));
    for (const g2 of out.parts.splice(first)) { g2.translate(0, -0.164, 0); out.rugs.push(g2); }   // the cloth's underside now rests on the grass (0.08); its own mesh below beats the lawn's depth offset
  }
  for (const z of [432, 466, 505, 575]) { const x = roadAt(z) - 9; blossom(out, z % 3, x, z, 0.55); }
  flowerBike(out, riverAt(488) + 8, 0.2, 488, 1.9);
  out.haunts.push([52, 470, 14], [38, 520, 10], [95, 530, 14]);
}

// beside the riverside road under the bridge: flower boxes and blossom
function roadside(out, road) {
  let along = 0, i = 0;
  for (let s = 1; s < road.length; s++) {
    const [x0, z0] = road[s - 1], [x1, z1] = road[s], len = Math.hypot(x1 - x0, z1 - z0);
    const tx = (x1 - x0) / len, tz = (z1 - z0) / len, turn = Math.atan2(-tz, tx);
    for (; along < len; along += 12, i++) {
      for (const side of [-1, 1]) {
        const x = x0 + tx * along - tz * side * 6.3, z = z0 + tz * along + tx * side * 6.3;
        if (underBridge(x, z, 14)) continue;
        // only along the bank (the streets beyond plant their own), never on the asphalt inside a bend
        if (!inside(ZONE, x, z) || distToLine(road, x, z) < 6) continue;
        bed(out, x, 0.02, z, 1.5, 0.45, turn, (i + side + 6) % 6);
        if (i % 3 === (side > 0 ? 0 : 1)) blossom(out, i % 4, x - tz * side * 2.6, z + tx * side * 2.6, 0.45, 0);
      }
    }
    along -= len;
  }
}

// bare ground between the roads becomes meadow: grass, wild flowers, blossom
function meadows(out, map) {
  // each road with how far its asphalt and footways reach from the centre line
  const reachOf = { trunk: 9, primary: 9, secondary: 7, tertiary: 5.5, residential: 3.5, unclassified: 3.5, service: 2.3 };
  const roads = [...map.roads.entries()].filter(([, r]) => r.pts.some(([x, z]) => x > -20 && x < 380 && z > 240 && z < 660))
    .map(([id, r]) => ({ pts: r.pts, reach: id in STREET_WAYS ? STREET_WAYS[id] / 2 + 0.6 + 3 : reachOf[r.kind] ?? 1.5 }));
  const waters = [...map.river, ...map.water];
  const free = (x, z, pad) => !inPier(x, z) && !inDjoy(x, z) && !inOpera(x, z) && !inStageArea(x, z) && !inCentral(x, z)
    && !underBridge(x, z, 20) && !waters.some((w) => inside(w, x, z)) && !waters.some((w) => distToLine(w, x, z) < 4)
    && !roads.some((r) => distToLine(r.pts, x, z) < r.reach + pad) && !map.buildings.some((b) => inside(b, x, z) || distToLine(b, x, z) < 2.5);
  for (let i = 0; i < 260; i++) {
    const x = random.range(60, 345), z = random.range(292, 470);
    if (!free(x, z, 3)) continue;
    if (i % 9 === 0) blossom(out, i % 4, x, z, 0.45, 0);
    else {
      const k = Math.floor(random() * BLOOMS.length);
      for (let n = 0; n < 6; n++) bloom(out, k, x + random.range(-1.6, 1.6), -0.02, z + random.range(-1.6, 1.6), 0.9);
      out.leaves.push({ x: x + random.range(-2, 2), y: -0.1, z: z + random.range(-2, 2), s: random.range(0.6, 1.1), ry: i });
    }
  }
}

// ---------------- building it ----------------

function furniture(g, out) {
  const potGeo = merge([cyl(0.3, 0.2, 0.5, 0xffffff, 0, 0.25, 0, 14), cyl(0.34, 0.34, 0.08, 0xffffff, 0, 0.5, 0, 14)]);
  const post = merge([cyl(0.045, 0.06, 1, IRON, 0, 0.5, 0, 8)]);
  const seat = merge([
    ...[-0.17, 0, 0.17].map((z) => box(1.7, 0.05, 0.14, WOOD, 0, 0.46, z)),
    ...[0.66, 0.84].map((y) => box(1.7, 0.13, 0.045, WOOD, 0, y, -0.27)),
    ...[-0.72, 0.72].flatMap((x) => [box(0.07, 0.46, 0.46, IRON, x, 0.23, 0), box(0.07, 0.5, 0.06, IRON, x, 0.7, -0.27)]),
  ]);
  const wheel = (x) => {
    const w = new THREE.TorusGeometry(0.34, 0.03, 6, 22).translate(x, 0.36, 0).toNonIndexed();
    w.deleteAttribute('uv');
    w.setAttribute('color', new THREE.Float32BufferAttribute(new Array(w.attributes.position.count * 3).fill(0.03), 3));
    return w;
  };
  const bar = (a, b) => rod(v3(...a), v3(...b), 0.025, 0.025, 0x2f7f6a, 6);
  const bike = merge([
    wheel(-0.62), wheel(0.66),
    bar([-0.62, 0.36, 0], [-0.1, 0.36, 0]), bar([-0.1, 0.36, 0], [0.45, 0.82, 0]), bar([-0.1, 0.36, 0], [-0.28, 0.86, 0]), bar([-0.28, 0.8, 0], [0.45, 0.82, 0]),
    bar([0.66, 0.36, 0], [0.42, 1.02, 0]), bar([0.42, 1.02, -0.25], [0.42, 1.02, 0.25]), bar([-0.62, 0.36, 0], [-0.28, 0.82, 0]),
    box(0.26, 0.06, 0.14, 0x4a2c1a, -0.3, 0.9, 0), cyl(0.28, 0.2, 0.26, 0xc79a60, -0.78, 0.78, 0, 12), cyl(0.22, 0.17, 0.2, 0xc79a60, 0.8, 0.82, 0, 12),
  ]);
  g.add(instances(potGeo, solid, out.pots, false), instances(post, solid, out.posts, false), instances(Object.assign(seat, { isPlayBench: true }), solid, out.benches), instances(bike, solid, out.bikes));

  // lamps and lanterns
  g.add(instances(new THREE.IcosahedronGeometry(0.06, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd98a).multiplyScalar(1.5) }), out.bulbs, false));
  const silk = new THREE.SphereGeometry(0.18, 16, 12).scale(1, 0.85, 1);
  g.add(instances(silk, new THREE.MeshStandardMaterial({ roughness: 0.55, emissive: 0x4a1a06 }), out.lanterns, false));
  const trim = merge([cyl(0.075, 0.075, 0.05, 0xd9a83e, 0, 0.16, 0, 10), cyl(0.075, 0.075, 0.05, 0xd9a83e, 0, -0.16, 0, 10), cyl(0.015, 0.038, 0.2, 0xd9a83e, 0, -0.28, 0, 6)]);
  g.add(instances(trim, solid, out.lanterns.map(({ x, y, z }) => ({ x, y, z })), false));
}

function garden(g, out) {
  BLOOMS.forEach((color, k) => g.add(instances(flowerClump(223 + k, color), leafMaterial, out.flowers[k], false)));
  g.add(instances(shrub(229, [0x4a9a20, 0x7ab82c]), leafMaterial, out.leaves, false));
  [PINK, YELLOW, PURPLE, FLAME].forEach((colors, k) => {
    // mostly blossom, a little green showing through
    g.add(plant(shadeTree(233 + k, [colors[0], colors[1], 0x5a9a2c], colors), out.trees[k]));
  });
  const petal = petalShape(0.1).rotateX(-Math.PI / 2);
  g.add(instances(petal, new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide }), out.fallen, false));
}

// one petal: a soft teardrop with a rounded tip and a slight notch, not a flat five-sided disc (those read as pink pentagons close to the camera)
function petalShape(len) {
  const sh = new THREE.Shape();
  sh.moveTo(0, -len * 0.5);
  sh.bezierCurveTo(len * 0.55, -len * 0.25, len * 0.5, len * 0.45, len * 0.08, len * 0.5);
  sh.lineTo(0, len * 0.42);
  sh.lineTo(-len * 0.08, len * 0.5);
  sh.bezierCurveTo(-len * 0.5, len * 0.45, -len * 0.55, -len * 0.25, 0, -len * 0.5);
  return new THREE.ShapeGeometry(sh, 6);
}

// petals drifting down from the blossom trees
function petalFall(g, trees) {
  const n = trees.length * 9, geo = petalShape(0.13);
  const mesh_ = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffc3dc, side: THREE.DoubleSide }), n);
  const seeds = Array.from({ length: n }, (_, i) => {
    const [x, z, top, r] = trees[i % trees.length];
    return { x: x + random.range(-r, r), z: z + random.range(-r, r), top, phase: random(), speed: random.range(0.05, 0.1) };
  });
  const dummy = new THREE.Object3D();
  mesh_.frustumCulled = false;
  g.add(mesh_);
  return (t) => {
    seeds.forEach((s, i) => {
      const fall = (s.phase + t * s.speed) % 1;
      dummy.position.set(s.x + Math.sin(t * 0.9 + s.phase * 20) * 0.6, s.top * (1 - fall) + 0.35, s.z + fall * 1.6);
      dummy.rotation.set(t * 2 + i, t + i * 2, 0);
      dummy.updateMatrix();
      mesh_.setMatrixAt(i, dummy.matrix);
    });
    mesh_.instanceMatrix.needsUpdate = true;
  };
}

function butterflies(g, haunts) {
  // the shared painted wing (butterfly.js), one instanced mesh per colourway; each flyer owns two instances (left and right wing)
  const wing = butterflyWing(0.2), kinds = butterflyMaterials();
  const n = haunts.length * 10;
  const flyers = Array.from({ length: n }, (_, i) => {
    const [x, z, r] = haunts[i % haunts.length];
    return { x: x + random.range(-r, r) * 0.7, z: z + random.range(-r, r) * 0.7, y: random.range(0.8, 2.2), r: random.range(0.8, 3), speed: random.range(0.3, 0.8) * (i % 2 ? 1 : -1), phase: random() * 6.3, kind: i % kinds.length };
  });
  const meshes = kinds.map((m, k) => {
    const im = new THREE.InstancedMesh(wing, m, flyers.filter((f) => f.kind === k).length * 2);
    im.frustumCulled = false;
    g.add(im);
    return im;
  });
  const dummy = new THREE.Object3D(), slot = new Array(kinds.length).fill(0);
  return (t) => {
    slot.fill(0);
    flyers.forEach((f) => {
      const a = t * f.speed + f.phase, flap = Math.sin(t * 14 + f.phase) * 1.1;
      for (const side of [0, 1]) {
        dummy.position.set(f.x + Math.cos(a) * f.r, f.y + Math.sin(t * 2.3 + f.phase) * 0.35, f.z + Math.sin(a * 1.3) * f.r);
        dummy.rotation.set(0, -a + (f.speed > 0 ? 0 : Math.PI), 0);
        dummy.scale.set(side ? -1 : 1, 1, 1);
        dummy.rotateZ(side ? -flap : flap);
        dummy.updateMatrix();
        meshes[f.kind].setMatrixAt(slot[f.kind]++, dummy.matrix);
      }
    });
    meshes.forEach((im) => { im.instanceMatrix.needsUpdate = true; });
  };
}

// water hyacinth drifting down the Saigon River, in little rafts
function hyacinth(g, map) {
  const rafts = [];
  for (let tries = 0; rafts.length < 90 && tries < 4000; tries++) {
    const x = random.range(-130, 190), z = random.range(-120, 600);
    if (!map.river.some((r) => inside(r, x, z) && distToLine(r, x, z) > 7)) continue;
    if (inPier(x, z) || Math.hypot(x - PIER.x + 45, z - PIER.z + 15) < 45) continue;
    rafts.push({ x, z, phase: random() * 6.3 });
  }
  const leaf = new THREE.CircleGeometry(0.32, 7).rotateX(-Math.PI / 2);
  const bits = [], buds = [];
  rafts.forEach((r, k) => {
    for (let i = 0; i < 22; i++) {
      const a = random() * 6.3, d = Math.sqrt(random()) * 1.9;
      bits.push({ raft: k, x: Math.cos(a) * d * 1.5, z: Math.sin(a) * d, s: random.range(0.6, 1.3), ry: a });
      if (i % 7 === 0) buds.push({ raft: k, x: Math.cos(a) * d * 1.5, z: Math.sin(a) * d, s: 1, ry: a });
    }
  });
  const green = new THREE.InstancedMesh(leaf, new THREE.MeshStandardMaterial({ color: 0x4f9a36, roughness: 0.55 }), bits.length);
  const lilac = new THREE.InstancedMesh(new THREE.ConeGeometry(0.13, 0.34, 6).translate(0, 0.17, 0), new THREE.MeshStandardMaterial({ color: 0xc39af0, emissive: 0x2a1848 }), buds.length);
  green.frustumCulled = lilac.frustumCulled = false;
  g.add(green, lilac);
  const dummy = new THREE.Object3D();
  const place = (im, list, lift, t) => {
    list.forEach((b, i) => {
      const r = rafts[b.raft];
      dummy.position.set(r.x + b.x + Math.sin(t * 0.05 + r.phase) * 5, -2.42 + lift + Math.sin(t * 1.3 + r.phase + b.x) * 0.03, r.z + b.z + Math.sin(t * 0.03 + r.phase) * 9);
      dummy.rotation.set(0, b.ry, 0);
      dummy.scale.setScalar(b.s);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
  };
  return (t) => {
    place(green, bits, 0, t);
    place(lilac, buds, 0.02, t);
  };
}

export function decor(map, road, outsidePicnics = () => true) {
  const group = new THREE.Group(), out = bag();
  out.fallen = [];
  plaza(out);
  cafes(out);
  station(out);
  shrine(out);
  riverPark(out);
  roadside(out, road);
  meadows(out, map);
  out.flowers = out.flowers.map(list => list.filter(outsidePicnics));
  out.leaves = out.leaves.filter(outsidePicnics);
  furniture(group, out);
  garden(group, out);
  group.add(mesh(merge(out.parts)), mesh(merge(out.cables), solid, false));
  if (out.rugs.length) {   // picnic blankets with their baskets: drawn just in front of the lawn strips (offset about -2) so the cloth never sinks into them
    const rugMat = solid.clone(); rugMat.polygonOffset = true; rugMat.polygonOffsetFactor = rugMat.polygonOffsetUnits = -4;
    group.add(mesh(merge(out.rugs), rugMat));
  }
  const moving = [petalFall(group, out.petals), butterflies(group, out.haunts), hyacinth(group, map)];
  return { group, update: (t) => moving.forEach((f) => f(t)) };
}
