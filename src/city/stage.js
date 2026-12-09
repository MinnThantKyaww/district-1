// What stands behind the café, across the road: Thủ Thiêm Riverstage (a low
// oval hall ringed with white bands), round pavilions, a fan-shaped plaza, the
// planting beds and the stone sculpture garden. (The temple is temple.js.)
// Layout from the satellite view, looks from photos on Google Maps. The two
// footprints that OpenStreetMap has are used as they are.
import { parasol } from './parasol.js';
import { houseOfPaint } from './houseofpaint.js';
import * as THREE from 'three';
import { v3, box, cyl, rod, merge, mesh, solid, instances, canvasTexture, rng } from './kit.js';
import { soft, orb } from './shape3d.js';
import { shrub, shadeTree, plant, flowerClump, grassTuft, leafMaterial, grassMaterial } from './plants.js';
import { lookFor } from './people.js';
import { inStage } from './layout.js';
import { surfaced } from './textures.js';

const WHITE = 0xf3f1ea, DARK = 0x2b3138, STONE = 0xbdb6a8;
const glass = new THREE.MeshStandardMaterial({ color: 0x4d7894, roughness: 0.08, metalness: 0.6, side: THREE.DoubleSide, emissive: 0x0c1a24 });
const warm = new THREE.MeshStandardMaterial({ color: 0xffe2a6, emissive: 0xffb54d, emissiveIntensity: 0.9 });

const middle = (ring) => ring.reduce(([a, b], [x, z]) => [a + x / ring.length, b + z / ring.length], [0, 0]);
const grow = (ring, by) => {
  const [cx, cz] = middle(ring);
  return ring.map(([x, z]) => {
    const d = Math.hypot(x - cx, z - cz);
    return [cx + ((x - cx) * (d + by)) / d, cz + ((z - cz) * (d + by)) / d];
  });
};
const oval = (cx, cz, rx, rz, n = 48) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * Math.PI * 2) * rx, cz + Math.sin((i / n) * Math.PI * 2) * rz]);

// upright wall round a ring
function wall(ring, y0, y1) {
  const pos = [], idx = [];
  ring.forEach(([x, z], i) => {
    const [x2, z2] = ring[(i + 1) % ring.length], n = pos.length / 3;
    pos.push(x, y0, z, x2, y0, z2, x2, y1, z2, x, y1, z);
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const flatShape = (ring, y) => new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, z)))).rotateX(Math.PI / 2).translate(0, y, 0);
function floor(ring, y, color) {
  const flat = new THREE.MeshStandardMaterial({ color, roughness: 0.82, side: THREE.DoubleSide });
  const grassy = new THREE.Color(color).g > new THREE.Color(color).r * 1.2;
  const m = new THREE.Mesh(flatShape(ring, y), grassy ? flat : surfaced(flat, 'paver'));
  m.receiveShadow = true;
  return m;
}
// a line of thin bars round a ring, optionally only some of them
function band(parts, ring, y, h, d, color, keep = () => true) {
  ring.forEach(([x, z], i) => {
    const [x2, z2] = ring[(i + 1) % ring.length];
    if (keep(i)) parts.push(box(Math.hypot(x2 - x, z2 - z) + 0.08, h, d, color, (x + x2) / 2, y, (z + z2) / 2, Math.atan2(-(z2 - z), x2 - x)));
  });
}
const split = (ring, most) => ring.flatMap(([x, z], i) => {
  const [x2, z2] = ring[(i + 1) % ring.length], n = Math.ceil(Math.hypot(x2 - x, z2 - z) / most);
  return Array.from({ length: n }, (_, k) => [x + ((x2 - x) * k) / n, z + ((z2 - z) * k) / n]);
});

// distance from the middle of a ring to its edge in one direction
function reach(ring, cx, cz, a) {
  const dx = Math.cos(a), dz = Math.sin(a);
  let best = 0;
  ring.forEach(([x, z], i) => {
    const [x2, z2] = ring[(i + 1) % ring.length], ex = x2 - x, ez = z2 - z;
    const det = dx * -ez + dz * ex;
    if (Math.abs(det) < 1e-6) return;
    const t = ((x - cx) * -ez + (z - cz) * ex) / det, u = (dx * (z - cz) - dz * (x - cx)) / det;
    if (t > best && u >= 0 && u <= 1) best = t;
  });
  return best;
}

// the name in white letters, bent round the side that faces the road
function lettering(ring, y, h, text) {
  const [cx, cz] = middle(ring);
  const map = canvasTexture(2048, 128, (c) => {
    c.clearRect(0, 0, 2048, 128);
    c.fillStyle = '#fff';
    c.font = '700 104px "Helvetica Neue", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, 1024, 70, 2000);
  }, { repeat: false });
  const pos = [], uv = [], idx = [], n = 40;
  // one smooth curve, clear of every bulge in the wall
  const r = Math.max(...Array.from({ length: n + 1 }, (_, i) => reach(ring, cx, cz, Math.PI + 0.9 - (i / n) * 1.8))) + 0.6;
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = Math.PI + 0.9 - u * 1.8;
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    pos.push(x, y, z, x, y + h, z);
    uv.push(u, 0, u, 1);
    if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.45 }));
}

function hall(g, ring) {
  const parts = [], lit = [], random = rng(71);
  const fine = split(ring, 2.2), outer = grow(fine, 0.55), [cx, cz] = middle(ring);
  g.add(new THREE.Mesh(wall(ring, 0.3, 12.6), glass), floor(ring, 12.6, 0xc9c6bd));
  // ground floor: slim dark frames and a warm strip over the doors
  split(ring, 2.6).forEach(([x, z]) => parts.push(box(0.14, 4.2, 0.14, DARK, x, 2.4, z)));
  band(lit, grow(fine, 0.12), 4.35, 0.18, 0.12, 0xffd08a);
  band(parts, outer, 4.8, 0.55, 1.1, WHITE);
  // the white rings, broken here and there like the real screen
  for (let k = 0; k < 6; k++) band(parts, outer, 6.05 + k * 1.12, 0.5, 0.35, WHITE, () => random() < 0.82);
  split(ring, 4.4).forEach(([x, z]) => {
    const d = Math.hypot(x - cx, z - cz);
    parts.push(box(0.22, 7.8, 0.22, 0xd9d6cd, cx + ((x - cx) * (d + 0.4)) / d, 8.7, cz + ((z - cz) * (d + 0.4)) / d));
  });
  band(parts, outer, 12.75, 0.7, 1.2, WHITE);
  // roof: a raised inner oval with ribs
  const crown = grow(ring, -5);
  g.add(new THREE.Mesh(wall(crown, 12.6, 14), solid.clone()), floor(crown, 14, 0xdedbd2));
  band(parts, crown, 14.05, 0.2, 0.3, WHITE);
  for (let x = -11; x <= 11; x += 2.75) parts.push(box(0.18, 0.12, 26 - Math.abs(x), 0xb9b6ad, cx + x, 14.08, cz));
  // entrance facing the road, with its blue carpet
  const a = Math.PI, r = reach(ring, cx, cz, a), ex = cx - r;
  parts.push(box(1.6, 5.2, 10, 0xc89b52, ex - 0.4, 2.9, cz), box(1.7, 4.4, 8.6, DARK, ex - 0.45, 2.5, cz), box(9, 0.05, 3, 0x2360c9, ex - 5.6, 0.36, cz));
  for (let x = 1; x <= 9; x += 2) for (const s of [-1.8, 1.8]) parts.push(cyl(0.05, 0.05, 1, 0xd9ac5c, ex - x, 0.8, cz + s, 8));
  lit.push(box(0.1, 0.16, 8.6, 0xffd08a, ex - 1.32, 4.75, cz));
  // the blue screen above the roof, and the name in front of it
  parts.push(box(0.5, 4.2, 15, 0x1f4fb0, cx + 2, 16.2, cz - 2), box(0.3, 2.4, 0.3, DARK, cx + 2.3, 14.4, cz - 8), box(0.3, 2.4, 0.3, DARK, cx + 2.3, 14.4, cz + 4));
  g.add(mesh(merge(parts)), new THREE.Mesh(merge(lit), warm));
  g.add(lettering(outer, 12.9, 2.2, 'THỦ THIÊM RIVERSTAGE'));
}

// a round pavilion with a stepped roof of rings
function drum(g, ring, height, steps, trim) {
  const parts = [], lit = [], fine = split(ring, 2);
  g.add(new THREE.Mesh(wall(ring, 0.3, height), glass), floor(ring, height, 0xc4c0b6));
  split(ring, 1.8).forEach(([x, z]) => parts.push(box(0.12, height - 0.3, 0.12, WHITE, x, height / 2 + 0.15, z)));
  band(parts, grow(fine, 0.9), height, 0.5, 1.9, WHITE);
  band(lit, grow(fine, 1.75), height - 0.15, 0.2, 0.15, 0xffd08a);
  band(parts, grow(fine, 0.2), height - 1.1, 0.7, 0.4, trim);
  const [cx, cz] = middle(ring), r = Math.hypot(ring[0][0] - cx, ring[0][1] - cz);
  for (let k = 1; k <= steps; k++) {
    const inner = grow(fine, -(r * k) / (steps + 1.4)), y = height + 0.25 + k * 0.4;
    g.add(floor(inner, y, k % 2 ? 0xe2ded4 : 0xaaa69c));
    band(parts, inner, y - 0.2, 0.4, 0.3, WHITE);
  }
  g.add(mesh(merge(parts)), new THREE.Mesh(merge(lit), warm));
}

function grounds(g) {
  const parts = [];
  g.add(floor([[124, 322], [232, 325], [198, 430], [196, 452], [82, 452], [93, 420]], 0.31, 0xcfc4ae));
  // the fan plaza: arcs and spokes of darker stone
  const C = [143, 355];
  g.add(floor(oval(...C, 29, 29, 64), 0.33, 0xbcb2a0));
  const arc = (r, color, w) => band(parts, oval(...C, r, r, Math.round(r * 3)), 0.35, 0.03, w, color);
  for (let r = 5; r <= 29; r += 4) arc(r, r % 8 === 5 ? 0xe9e1cf : 0x8f877a, 0.45);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    parts.push(box(24, 0.025, 0.18, 0x9d9587, C[0] + Math.cos(a) * 17, 0.352, C[1] + Math.sin(a) * 17, -a));
  }
  // the ringed round bed near the road
  [[8, 0xe9e1cf], [6.4, 0x8f877a], [4.8, 0xd9d0bd], [3.2, 0x6c9c45]].forEach(([r, c], i) => g.add(floor(oval(119, 366, r, r, 40), 0.37 + i * 0.02, c)));
  // café umbrellas on the plaza: a heavy base, a round table with cups and a menu stand, three aluminium chairs
  const alu = 0xc9ced3, chairParts = [], tableParts = [], tables = [], chairs = [];
  for (const z of [-0.2, 0.2]) chairParts.push(rod(v3(-0.21, 0, z), v3(-0.25, 0.92, z), 0.022, 0.022, alu, 6), rod(v3(0.2, 0, z), v3(0.2, 0.46, z), 0.022, 0.022, alu, 6));
  chairParts.push(soft(0.46, 0.05, 0.46, 0.02, alu, 0, 0.46, 0), ...[0.62, 0.74, 0.86].map((y) => box(0.04, 0.07, 0.44, alu, -0.23, y, 0)));
  tableParts.push(cyl(0.45, 0.45, 0.04, 0xf2efe6, 0, 0.74, 0, 24), cyl(0.04, 0.04, 0.72, 0x6d747b, 0, 0.37, 0, 8), cyl(0.26, 0.3, 0.05, 0x6d747b, 0, 0.03, 0, 16));
  for (const [dx, dz] of [[0.16, 0.08], [-0.14, -0.12]]) tableParts.push(cyl(0.05, 0.04, 0.12, 0xffffff, dx, 0.82, dz, 10), cyl(0.047, 0.047, 0.03, 0x2f7ec0, dx, 0.84, dz, 10));
  tableParts.push(box(0.1, 0.16, 0.04, 0x2b3138, 0.0, 0.84, 0.0));
  for (let i = 0; i < 8; i++) {
    const a = 1.9 + i * 0.32, x = C[0] + Math.cos(a) * 21, z = C[1] + Math.sin(a) * 21;
    parts.push(...parasol(x, 0.35, z, [0xd8442f, 0xf2efe6, 0x2f7ec0, 0xe8a229][i % 4], { r: 1.9, rim: 2.45 }), cyl(0.05, 0.05, 0.7, 0x8a8f94, x, 0.7, z, 6), cyl(0.5, 0.58, 0.06, DARK, x, 0.38, z, 14));
    tables.push({ x, y: 0.35, z, ry: a });
    for (let k = 0; k < 3; k++) { const ca = a + k * 2.09 + 0.5; chairs.push({ x: x + Math.cos(ca) * 0.85, y: 0.35, z: z + Math.sin(ca) * 0.85, ry: -ca - Math.PI / 2 }); }
  }
  g.add(instances(merge(tableParts), solid, tables), instances(merge(chairParts), solid, chairs));
  // street lamps along the plaza ring, with a lantern head and a planter at the foot
  const lampDark = [], lampBulbs = [];
  for (let i = 0; i < 12; i++) {
    const a = 1.55 + i * 0.27, x = C[0] + Math.cos(a) * 25.6, z = C[1] + Math.sin(a) * 25.6;
    if (!inStage(x, z)) continue;
    lampDark.push(box(0.46, 0.5, 0.46, 0x3a3f44, x, 0.62, z), cyl(0.06, 0.09, 3.6, 0x24282b, x, 2.2, z, 8), cyl(0.14, 0.09, 0.2, 0x33383c, x, 4.1, z, 8), cyl(0.24, 0.24, 0.05, 0x24282b, x, 4.55, z, 8));
    lampBulbs.push(orb(0.2, 0.26, 0.2, 0xfff0c8, x, 4.3, z, 10));
  }
  g.add(mesh(merge(lampDark)), new THREE.Mesh(merge(lampBulbs), warm));

  // planting beds in rows beside the road: granite-edged raised beds, each a layered planting of clipped shrubs,
  // flowers in drifts, ornamental grass and a mulched edge (not a flat green slab)
  const bushes = [], trees = [], flowers = [[], [], []], reeds = [], hedge = [];
  const rb = rng(6006);
  for (let col = 0; col < 3; col++) {
    for (let row = 0; row < 2; row++) {
      const x = 106 + col * 10.5 - row * 6, z = 398 + row * 21, ry = -0.32, cs = Math.cos(ry), sn = Math.sin(ry);
      const at = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
      parts.push(box(8.8, 0.5, 17.2, 0xb4ab98, x, 0.5, z, ry), box(9.0, 0.08, 17.4, 0xd9d0bd, x, 0.78, z, ry), box(8.0, 0.1, 16.4, 0x4a3524, x, 0.78, z, ry));
      const tone = (col + row) % 3;
      // a clipped hedge along the back, rounded shrubs in the middle, drifts of flowers in front
      for (let i = 0; i < 7; i++) { const [hx, hz] = at(-3.2, -7.2 + i * 2.4); hedge.push({ x: hx, y: 0.8, z: hz, s: 1.05 + rb() * 0.2, ry: rb() * 6 }); }
      for (let i = 0; i < 9; i++) { const [bx, bz] = at(rb.range(-2.2, 1.2), rb.range(-7.4, 7.4)); bushes.push({ x: bx, y: 0.8, z: bz, s: rb.range(0.8, 1.4), ry: rb() * 6 }); }
      for (let d = 0; d < 3; d++) {
        const cz = -5.5 + d * 5.5 + rb.range(-0.8, 0.8);
        for (let i = 0; i < 14; i++) { const [fx, fz] = at(rb.range(1.0, 3.6), cz + rb.range(-2, 2)); flowers[(tone + d) % 3].push({ x: fx, y: 0.84, z: fz, s: rb.range(0.8, 1.3), ry: rb() * 6 }); }
      }
      for (let i = 0; i < 14; i++) { const [gx, gz] = at(rb.range(-3.6, 3.6), rb.range(-7.8, 7.8)); reeds.push({ x: gx, y: 0.82, z: gz, s: rb.range(0.9, 1.6), ry: rb() * 6 }); }
    }
  }
  g.add(instances(shrub(97, [0x2f7a24, 0x3f8f2a]), leafMaterial, hedge));
  [0xffd23a, 0xff8fc0, 0xb48cff].forEach((c, i) => g.add(instances(flowerClump(70 + i, c), leafMaterial, flowers[i], false)));
  g.add(instances(grassTuft(12), grassMaterial, reeds, false));
  // the stone sculpture garden: lawn, winding paths, carved stones and shade
  const random = rng(83);
  g.add(floor(oval(166, 428, 31, 19), 0.34, 0x63a838), floor(oval(158, 428, 12, 10), 0.36, 0xd9d0bd), floor(oval(158, 428, 9.5, 7.8), 0.38, 0x63a838), floor(oval(180, 424, 8, 8), 0.4, 0xd9d0bd), floor(oval(180, 424, 5.8, 5.8), 0.42, 0x63a838));
  for (let i = 0; i < 18; i++) {
    const x = 140 + random() * 52, z = 414 + random() * 28, kind = i % 3, h = random.range(1.4, 2.8);
    parts.push(box(1.3, 0.5, 1.3, 0x8f877a, x, 0.6, z, random() * 3));
    if (kind === 0) parts.push(orb(0.55, h / 2, 0.4, STONE, x, 0.85 + h / 2, z, 12), orb(0.34, 0.34, 0.34, STONE, x, 1 + h, z, 12));
    else if (kind === 1) for (let k = 0; k < 3; k++) parts.push(soft(1 - k * 0.22, 0.55, 0.8 - k * 0.15, 0.2, STONE, x, 1.1 + k * 0.55, z, 0, random() * 3, (random() - 0.5) * 0.4));
    else parts.push(rod(v3(x - 0.4, 0.85, z), v3(x + 0.5, 0.85 + h, z), 0.35, 0.18, STONE, 10), rod(v3(x + 0.5, 0.85, z), v3(x - 0.2, 0.85 + h * 0.7, z), 0.28, 0.15, STONE, 10));
  }
  for (let i = 0; i < 46; i++) {
    const x = 132 + random() * 66, z = 410 + random() * 40;
    if (inStage(x, z)) trees.push({ x, z, s: random.range(0.4, 0.65), ry: random() * 6 });
  }
  // young trees round the plaza
  for (let i = 0; i < 22; i++) {
    const a = 1.2 + i * 0.2, x = C[0] + Math.cos(a) * 32, z = C[1] + Math.sin(a) * 32;
    if (inStage(x, z) && Math.hypot(x - 166, z - 324) > 17 && Math.hypot(x - 152, z - 389) > 19) trees.push({ x, z, s: 0.5, ry: i });   // clear of the tea house and izakaya tables
  }
  g.add(instances(shrub(91, [0x4a9a20, 0x6cb424]), leafMaterial, bushes));
  g.add(plant(shadeTree(53, [0x4a9a20, 0x62ad24]), trees));
  g.add(mesh(merge(parts)));
}

// the tree-lined car park east of the lane
function carPark(g) {
  g.add(floor([[234, 356], [306, 356], [286, 420], [213, 420]], 0.31, 0xd6ccb6));
  const trees = [], parts = [];
  for (let row = 0; row < 6; row++) {
    for (let i = 0; i < 9; i++) trees.push({ x: 236 + i * 7.6 - row * 3.4, z: 361 + row * 11, s: 0.34, ry: row + i });
    parts.push(box(70, 0.04, 0.2, 0xf3f1ea, 266 - row * 3.4, 0.34, 366.5 + row * 11));
  }
  g.add(plant(shadeTree(57, [0x58a522, 0x7cb52c]), trees), mesh(merge(parts)));
}

// OpenStreetMap's two round outlines here: the big hall and a small pavilion
export function stagePark(map) {
  const g = new THREE.Group();
  const found = map.buildings.filter((r) => inStage(...middle(r)));
  const size = (r) => reach(r, ...middle(r), 0);
  found.sort((a, b) => size(b) - size(a));
  grounds(g);
  if (found[0]) hall(g, found[0]);
  drum(g, oval(202, 343, 8.5, 8.5, 32), 5, 2, 0xc89b52);
  // the little washroom block
  g.add(mesh(merge([box(11, 3.6, 7, 0xe7e2d6, 192, 2.1, 412, -0.32), box(12, 0.35, 8, 0x8a8378, 192, 4.05, 412, -0.32)])));
  carPark(g);
  g.add(houseOfPaint());
  return g;
}

// a few visitors on the plaza, by the doors and among the sculptures
export function visitors(crowd) {
  const random = rng(97);
  let seed = 9980;
  const spots = [];
  for (let i = 0; i < 18; i++) spots.push([128 + random() * 24, 342 + random() * 30]);
  for (let i = 0; i < 6; i++) spots.push([173 + random() * 4, 362 + random() * 12]);
  for (let i = 0; i < 8; i++) spots.push([142 + random() * 46, 420 + random() * 16]);
  for (const [x, z] of spots) {
    const matrix = new THREE.Matrix4().makeRotationY(random() * 6.3).setPosition(x, 0.36, z);
    crowd.add(lookFor(seed++, { pose: random.pick(['stand', 'stand', 'phone', 'crossed']) }), () => ({ matrix, phase: seed }));
  }
}
