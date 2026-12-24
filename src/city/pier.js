// Thủ Thiêm waterbus station: a long flat canopy by the water, a gangway with
// white rails down to a floating dock, and a river taxi tied up beside it.
// The footprint is from OpenStreetMap, the look from photos on Google Maps.
// Local frame: -x points at the river, z runs along the bank.
import * as THREE from 'three';
import { v3, box, cyl, rod, ball, merge, mesh, solid, instances, canvasTexture, rng } from './kit.js';
import { soft, orb } from './shape3d.js';
import { shrub, shadeTree, plant, mangrove, leafMaterial, flowerClump } from './plants.js';
import { riverTaxi, TAXI_SEATS, CAPTAIN, CABIN_FLOOR } from './waterbus.js';
import { lookFor } from './people.js';
import { PIER, pierAt, WATERBUS } from './layout.js';
import { corner } from './corner.js';
import { phucLong } from './phuclong.js';
import { starbucks, STARBUCKS_PEOPLE } from './starbucks.js';
import { pierNightLights } from './pierlight.js';
import { picnicGroups } from './picnic.js';
import { canopy, kiosk, fittings, balusters, gangwayExtras } from './stationroof.js';

const WATER = -2.5;
const { ground: GROUND, dock: DOCK, bank: BANK, inner: INNER, length: LONG, shift: SHIFT } = WATERBUS;


const WHITE = 0xf4f3ee, STEEL = 0x8d959c, WOOD = 0xb98452, DARK = 0x2a2e34;

// a rail with posts along a list of local [x, y, z] points
function rail(parts, points, height = 1.1) {
  points.slice(1).forEach((b, i) => {
    const a = points[i];
    const from = v3(...a), to = v3(...b), n = Math.max(1, Math.round(from.distanceTo(to) / 1.4));
    for (const h of [height, height * 0.55]) parts.push(rod(from.clone().setY(a[1] + h), to.clone().setY(b[1] + h), 0.045, 0.045, WHITE, 8));
    for (let k = 0; k <= n; k++) {
      const p = from.clone().lerp(to, k / n);
      parts.push(rod(p, p.clone().setY(p.y + height), 0.045, 0.045, WHITE, 8));
    }
  });
}

function sign(w, h, text, small, bg, ink) {
  const map = canvasTexture(1024, Math.round((1024 * h) / w), (c) => {
    const H = Math.round((1024 * h) / w);
    c.fillStyle = bg;
    c.fillRect(0, 0, 1024, H);
    c.fillStyle = ink;
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    const line = small ? `${small}  ${text}` : text;
    let size = H * 0.72;
    c.font = `700 ${size}px "Helvetica Neue", Arial, sans-serif`;
    size *= Math.min(1, 960 / c.measureText(line).width);
    c.font = `700 ${size}px "Helvetica Neue", Arial, sans-serif`;
    c.fillText(line, 512, H / 2 + size * 0.05);
  }, { repeat: false });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.5, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.12 }));
}

// the café's folded mirror roof: flat triangles catching the sky, with warm
// light lines running along some of the folds
function foldedMirror(g, z0, z1) {
  const random = rng(17), cols = Math.round((z1 - z0) / 2.6);
  // across the roof: outer lip, a fold, a deeper fold, the top of the glass wall
  const rows = [[-13.6, 6.05, 0], [-10.8, 4.85, 0.55], [-7.6, 5.35, 0.55], [-3.9, 3.95, 0]];
  const grid = rows.map(([x, y, shake]) => Array.from({ length: cols + 1 }, (_, i) => v3(
    x + (random() - 0.5) * shake * 2, y + (random() - 0.5) * shake, z0 + ((z1 - z0) * i) / cols,
  )));
  const pos = [], col = [], glow = [];
  const tints = [0xeef4f8, 0xaebdc9, 0x6f8294, 0xd9e2e8, 0x8d9aa6, 0xc9ac74].map((c) => new THREE.Color(c));
  const tri = (a, b, c) => {
    const tint = tints[Math.floor(random() * tints.length)];
    for (const p of [a, b, c]) { pos.push(p.x, p.y, p.z); col.push(tint.r, tint.g, tint.b); }
    if (random() < 0.3) glow.push(rod(a.clone().setY(a.y - 0.04), b.clone().setY(b.y - 0.04), 0.035, 0.035, 0xffd27a, 6));
  };
  for (let r = 0; r < rows.length - 1; r++) {
    for (let i = 0; i < cols; i++) {
      const a = grid[r][i], b = grid[r][i + 1], c = grid[r + 1][i + 1], d = grid[r + 1][i];
      if ((i + r) % 2) { tri(a, b, c); tri(a, c, d); } else { tri(a, b, d); tri(b, c, d); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const mirror = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.85, flatShading: true, side: THREE.DoubleSide, emissive: 0x161c22 }));
  mirror.castShadow = true;
  g.add(mirror);
  for (let i = 0; i < cols; i++) glow.push(rod(grid[0][i], grid[0][i + 1], 0.06, 0.06, 0xffd27a, 8), rod(grid[3][i], grid[3][i + 1], 0.05, 0.05, 0xffd27a, 8));
  g.add(new THREE.Mesh(merge(glow), new THREE.MeshStandardMaterial({ color: 0xffdf9e, emissive: 0xffb445, emissiveIntensity: 1.4 })));
}

// a round green badge and the name
function badge() {
  const map = canvasTexture(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    c.fillStyle = '#00704a';
    c.beginPath();
    c.arc(128, 128, 124, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#fff';
    c.lineWidth = 8;
    c.beginPath();
    c.arc(128, 128, 104, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#fff';
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 28 : 72;
      c.lineTo(128 + Math.cos(a) * r, 132 + Math.sin(a) * r);
    }
    c.fill();
  }, { repeat: false });
  return new THREE.Mesh(new THREE.CircleGeometry(0.85, 40), new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.25, roughness: 0.5 }));
}

// young trees along the rail, their trunks and branches wound with small lights
function lightTrees(g, spots) {
  const bark = [], lights = [], random = rng(29);
  const leaves = [];
  for (const [x, z] of spots) {
    bark.push(cyl(0.09, 0.15, 3, 0x7a5a3c, x, GROUND + 1.5, z, 10));
    for (let k = 0; k < 4; k++) {
      const a = k * 1.7 + z, from = v3(x, GROUND + 2.3 + k * 0.22, z), to = v3(x + Math.cos(a) * 0.9, from.y + 1.1, z + Math.sin(a) * 0.9);
      bark.push(rod(from, to, 0.07, 0.03, 0x7a5a3c, 8));
      for (let i = 0; i < 12; i++) lights.push(from.clone().lerp(to, i / 11).add(v3(Math.cos(i * 2.3) * 0.08, 0, Math.sin(i * 2.3) * 0.08)));
    }
    for (let i = 0; i < 70; i++) lights.push(v3(x + Math.cos(i * 0.9) * 0.15, GROUND + 0.25 + i * 0.04, z + Math.sin(i * 0.9) * 0.15));
    for (let i = 0; i < 4; i++) leaves.push({ x: x + (random() - 0.5) * 1.5, y: GROUND + 3.1 + random() * 0.9, z: z + (random() - 0.5) * 1.5, s: 0.75 + random() * 0.5, ry: random() * 6 });
  }
  g.add(mesh(merge(bark)), instances(shrub(61, [0x5fae2a, 0x7cc236]), leafMaterial, leaves));
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffc861, emissiveIntensity: 2 }), lights.length);
  const m = new THREE.Matrix4();
  lights.forEach((p, i) => dots.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)));
  g.add(dots);
}

// round tables and slatted metal chairs on the deck: [x, z]
const TABLES = [];
for (let z = -30; z <= -5; z += 3.1) {
  TABLES.push([-19.6, z]);
  if (z > -28 && z < -6) TABLES.push([-15.4, z + 1.2], [-11, z]);
}

function terrace(g) {
  const parts = [];
  // plank deck
  parts.push(box(16.4, 0.06, 31, 0xa9825a, -14.4, GROUND + 0.01, -17.5));
  for (let x = -22.4; x <= -6.4; x += 0.4) parts.push(box(0.03, 0.01, 31, 0x7d5f41, x, GROUND + 0.045, -17.5));
  const alu = 0xc9ced3;
  const chair = merge([
    soft(0.46, 0.05, 0.46, 0.02, alu, 0, 0.46, 0),
    ...[0.62, 0.74, 0.86].map((y) => box(0.04, 0.07, 0.44, alu, -0.23, y, 0)),
    ...[-0.2, 0.2].flatMap((z) => [
      rod(v3(-0.21, 0, z), v3(-0.25, 0.92, z), 0.022, 0.022, alu, 6), rod(v3(0.2, 0, z), v3(0.2, 0.46, z), 0.022, 0.022, alu, 6),
      rod(v3(-0.23, 0.66, z * 1.15), v3(0.2, 0.66, z * 1.15), 0.022, 0.022, alu, 6), rod(v3(0.2, 0.46, z), v3(0.2, 0.66, z * 1.15), 0.018, 0.018, alu, 6),
    ]),
  ]);
  const table = merge([
    cyl(0.42, 0.42, 0.04, 0xe9e2d2, 0, 0.73, 0, 24), cyl(0.04, 0.04, 0.72, 0x6d747b, 0, 0.36, 0, 10), cyl(0.24, 0.26, 0.04, 0x6d747b, 0, 0.02, 0, 18),
    // two cups with their green marks
    ...[[0.14, 0.08], [-0.12, -0.1]].flatMap(([x, z]) => [cyl(0.05, 0.038, 0.13, 0xffffff, x, 0.815, z, 12), cyl(0.047, 0.044, 0.04, 0x00704a, x, 0.815, z, 12)]),
  ]);
  const y = GROUND + 0.04;
  g.add(instances(table, solid, TABLES.map(([x, z]) => ({ x, y, z, ry: z }))));
  g.add(instances(chair, solid, TABLES.flatMap(([x, z]) => [{ x: x - 0.7, y, z, ry: 0 }, { x: x + 0.7, y, z, ry: Math.PI }])));
  // planter boxes between the groups
  const bushes = [];
  for (const [x, z] of [[-17.5, -26], [-17.5, -16], [-17.5, -7], [-13.2, -21], [-13.2, -11], [-8.6, -30], [-8.6, -4]]) {
    parts.push(soft(0.7, 0.55, 2.2, 0.06, 0x3b3f45, x, GROUND + 0.3, z));
    for (const dz of [-0.7, 0, 0.7]) bushes.push({ x, y: GROUND + 0.55, z: z + dz, s: 0.55, ry: z + dz });
  }
  g.add(instances(shrub(33, [0x3f8f2a, 0x58a522]), leafMaterial, bushes));
  lightTrees(g, [-31, -24.5, -18, -11.5, -5].map((z) => [-21.4, z]));
  g.add(mesh(merge(parts)));

  foldedMirror(g, -29, -2.5);
  // round green logos hanging from the hall canopy beside the pavilion (photo 2), double-sided
  for (const [x, z, y] of [[-5.2, -6.0, 4.6], [-5.2, -5.2, 5.6]]) {
    for (const ry of [-Math.PI / 2, Math.PI / 2]) { const b = badge(); b.position.set(x, GROUND + y - 0.6, z); b.rotation.y = ry; b.scale.setScalar(0.55); g.add(b); }
  }
  g.add(mesh(merge([rod(v3(-5.2, GROUND + 3.4, -5.6), v3(-5.2, GROUND + 6.9, -5.6), 0.03, 0.03, 0xc9ced3, 6)])));
  // and one hanging under the roof edge, to be seen from along the deck
  const hung = sign(3.7, 0.6, 'STARBUCKS', '', '#00553a', '#ffffff'), round = badge();
  hung.position.set(-12.3, 3.95, -9);
  round.position.set(-9.8, 3.95, -9);
  round.scale.setScalar(0.65);
  g.add(hung, round, mesh(merge([-13.7, -10.9, -9.8].map((x) => rod(v3(x, 4.2, -9.05), v3(x, 5.5, -9.05), 0.025, 0.025, DARK, 6)))));
}

function station(g) {
  const parts = [], glassy = [];
  // paving from the water's edge to the road side
  parts.push(box(35, 0.16, 66, 0xd9cdb4, -5, GROUND - 0.08, 0));
  for (let x = -22; x <= 12; x += 2.4) parts.push(box(0.05, 0.02, 66, 0xc3b69c, x, GROUND + 0.005, 0));
  for (let z = -33; z <= 33; z += 2.4) parts.push(box(35, 0.02, 0.05, 0xc3b69c, -5, GROUND + 0.006, z));
  parts.push(box(0.9, 0.7, 66, 0xa89f8c, BANK, 0.0, 0));
  // the opening in the white rail sits where the gangway lands: the dock (and its ramp) is built SHIFT m south of the hall's middle (see dock()),
  // so the opening is centred on SHIFT, not on 0 (it used to be at 0 and the rail ran straight across the ramp head)
  rail(parts, [[BANK + 0.1, GROUND, -32.5], [BANK + 0.1, GROUND, SHIFT - 2.4]]);
  terrace(g);
  rail(parts, [[BANK + 0.1, GROUND, SHIFT + 2.4], [BANK + 0.1, GROUND, 32.5]]);

  canopy(g, parts, GROUND);
  fittings(g, parts, GROUND);
  kiosk(g, parts, 0.4, GROUND, 0); // ticket centre in the middle of the hall; Phúc Long stands at its side

  // Starbucks: pill-shaped glass pavilion with gold scale screen (starbucks.js, from the user's photos)
  starbucks(g, GROUND);
  // benches along the water on the quiet side
  for (let z = 8; z <= 29; z += 5.2) {
    if (Math.abs(z - SHIFT) < 2.6) continue;   // none in the opening where the gangway lands
    parts.push(soft(0.55, 0.1, 2.2, 0.03, WOOD, -19.4, GROUND + 0.46, z), soft(0.1, 0.5, 2.2, 0.03, WOOD, -19.1, GROUND + 0.85, z));
    for (const dz of [-0.9, 0.9]) parts.push(box(0.5, 0.45, 0.08, DARK, -19.4, GROUND + 0.22, z + dz));
  }
  // lamps
  const bulbs = [];
  for (let z = 6; z <= 30; z += 12) {
    parts.push(cyl(0.07, 0.11, 4.4, DARK, -21.2, GROUND + 2.2, z, 10), rod(v3(-21.2, GROUND + 4.35, z), v3(-20.4, GROUND + 4.55, z), 0.05, 0.05, DARK, 8));
    bulbs.push(orb(0.22, 0.14, 0.22, 0xfff3cf, -20.3, GROUND + 4.48, z, 14));
  }
  // planters
  const bushes = [], kerbBloom = [];
  for (let z = -30; z <= 30; z += 6) {
    if (z > 4 && z < 28) continue; // Phúc Long stands at the hall's edge here
    parts.push(soft(1.3, 0.5, 2.8, 0.06, 0xcfc6b4, 9.6, GROUND + 0.25, z), box(1.36, 0.08, 2.86, 0x6d665b, 9.6, GROUND + 0.05, z), box(1.0, 0.03, 2.5, 0x3a2a1e, 9.6, GROUND + 0.51, z));
    for (let k = 0; k < 4; k++) parts.push(box(0.1, 0.06, 2.6, k % 2 ? 0xb47a45 : 0xa66d3b, 8.55 + k * 0.115, GROUND + 0.5, z)); for (const o of [-1.1, 1.1]) parts.push(box(0.42, 0.46, 0.08, 0x34383c, 8.72, GROUND + 0.24, z + o));   // a timber seat on the hall side
    for (let k = 0; k < 9; k++) (k % 3 === 1 ? bushes : kerbBloom).push({ x: 9.6 + (k % 2 ? 0.24 : -0.24), y: GROUND + 0.5, z: z - 1.1 + k * 0.275, s: k % 3 === 1 ? 0.75 : 0.72, ry: k * 1.7 + z });
  }
  g.add(instances(shrub(33, [0x58a522, 0x6cb424]), leafMaterial, bushes), instances(flowerClump(35, 0xf07c62), leafMaterial, kerbBloom, false));
  g.add(plant(shadeTree(47, [0x4a9a20, 0x62ad24]), [[11, -30.5], [11, 30.5], [-16, 32]].map(([x, z], i) => ({ x, y: GROUND, z, s: 0.6, ry: i * 2 }))));
  // as the satellite view shows: a dense planted mass beside the hall on the road side, thick shrubs between hall and road,
  // and a dark rubble-and-mangrove strip along the foot of the wall
  const rnd = rng(8801), massTrees = [], massShrubs = [], rocks = [], fringe = [];
  for (const [zc, zr] of [[-27, 9], [31, 5]]) {
    for (let i = 0; i < 7; i++) massTrees.push({ x: 10.5 + rnd.range(-1.2, 3), y: GROUND, z: zc + rnd.range(-zr, zr), s: rnd.range(0.5, 0.85), ry: rnd() * 6 });
    for (let i = 0; i < 26; i++) massShrubs.push({ x: 9.5 + rnd.range(-1.5, 3.5), y: GROUND, z: zc + rnd.range(-zr, zr), s: rnd.range(0.7, 1.5), ry: rnd() * 6 });
  }
  for (let z = -36; z <= 36; z += 2.2) {
    const x = -23.3 + rnd.range(-0.3, 0.3);
    if (Math.abs(z - SHIFT) < 3.4) continue;   // none under or beside the gangway (the ramp is SHIFT m south of the hall's middle): leaves and rocks were poking up through the ramp deck
    rocks.push(ball(rnd.range(0.35, 0.7), rnd.pick([0x59575a, 0x6b6862, 0x48474a]), x, -1.5 + rnd.range(-0.3, 0.2), z + rnd.range(-0.5, 0.5), 1, 1.3, 0.6, 1));
    if (rnd() < 0.5) fringe.push({ x: x - 0.2, y: -1.4, z: z + rnd.range(-0.8, 0.8), s: rnd.range(0.4, 0.8), ry: rnd() * 6 });
  }
  g.add(plant(shadeTree(52, [0x3f8a22, 0x58a522]), massTrees), instances(shrub(37, [0x2f7a24, 0x4a9a2a]), leafMaterial, massShrubs), mesh(merge(rocks)), plant(mangrove(5), fringe));

  if (glassy.length) g.add(new THREE.Mesh(merge(glassy), new THREE.MeshStandardMaterial({ color: 0x9fd0e4, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.34, depthWrite: false })));
  g.add(mesh(merge(parts)));
  g.add(new THREE.Mesh(merge(bulbs), new THREE.MeshStandardMaterial({ color: 0xfff3cf, emissive: 0xffd98a, emissiveIntensity: 0.6 })));

}

function dock(g) {
  const parts = [];
  // gangway sloping down from the bank, then a long floating walkway
  const top = BANK - 0.2, foot = WATERBUS.foot, run = top - foot, drop = GROUND - DOCK;
  const ramp = box(Math.hypot(run, drop), 0.18, 3.6, STEEL, 0, 0, 0);
  ramp.rotateZ(Math.atan2(drop, run)).translate((top + foot) / 2, (GROUND + DOCK) / 2 - 0.09, 0);
  parts.push(ramp, box(foot - INNER, 0.16, 3.6, STEEL, (foot + INNER) / 2, DOCK - 0.08, 0));
  for (const z of [-1.75, 1.75]) {
    rail(parts, [[top, GROUND, z], [foot, DOCK, z], [INNER, DOCK, z]]);
    balusters(parts, [[top, GROUND, z], [foot, DOCK, z], [INNER, DOCK, z]]);
  }
  gangwayExtras(parts, top, GROUND, foot, DOCK);
  for (let x = foot - 1.5; x > INNER + 1; x -= 5) parts.push(box(1.6, 0.8, 4.4, 0x3d444c, x, DOCK - 0.55, 0));
  // the dock
  const mid = INNER - 3.5, out = INNER - 7;
  parts.push(box(7, 0.75, LONG, 0x3d444c, mid, DOCK - 0.5, 0), box(7.1, 0.14, LONG + 0.1, 0x9aa3ab, mid, DOCK - 0.07, 0), box(0.16, 0.06, LONG, 0xf2c230, out + 0.2, DOCK + 0.03, 0));
  const half = LONG / 2 - 0.2;
  rail(parts, [[INNER - 0.15, DOCK, 1.75], [INNER - 0.15, DOCK, half], [out + 0.2, DOCK, half]]);
  rail(parts, [[INNER - 0.15, DOCK, -1.75], [INNER - 0.15, DOCK, -half], [out + 0.2, DOCK, -half]]);
  for (let z = -half + 2; z <= half - 2; z += 4.6) {
    const tyre = new THREE.TorusGeometry(0.42, 0.16, 8, 18).rotateY(Math.PI / 2).translate(out - 0.08, DOCK - 0.45, z);
    tyre.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(tyre.attributes.position.count * 3).fill(0.02), 3));
    parts.push(tyre, cyl(0.13, 0.16, 0.34, 0xf2c230, out + 0.6, DOCK + 0.17, z + 1.6, 10));
  }
  // white roofs over the two waiting places
  for (const zc of [-13, 13]) {
    for (const dz of [-6, 0, 6]) for (const x of [mid - 2.2, mid + 2.2]) parts.push(cyl(0.07, 0.07, 2.6, WHITE, x, DOCK + 1.3, zc + dz, 10));
    parts.push(soft(5.6, 0.18, 13.4, 0.08, WHITE, mid, DOCK + 2.7, zc), box(5.62, 0.28, 13.42, 0x2f6fb0, mid, DOCK + 2.5, zc));
  }
  // mooring piles
  for (const z of [-half - 1, half + 1]) parts.push(cyl(0.32, 0.32, 6, 0xd8d2c2, mid, WATER + 1.4, z, 14), cyl(0.36, 0.36, 0.5, 0xd8352b, mid, WATER + 4.5, z, 14));
  // lifebuoys on posts
  for (const z of [-4, 4, -21, 21]) {
    const x = INNER - 0.6;
    parts.push(cyl(0.05, 0.05, 1.5, STEEL, x, DOCK + 0.75, z, 8));
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      parts.push(rod(v3(x, DOCK + 1.4 + Math.sin(a) * 0.34, z + Math.cos(a) * 0.34), v3(x, DOCK + 1.4 + Math.sin(a + 0.8) * 0.34, z + Math.cos(a + 0.8) * 0.34), 0.08, 0.08, i % 2 ? WHITE : 0xf25a1c, 8));
    }
  }
  // the walkway surface: ribbed anti-slip decking in long boards, cross joints, a cable duct, coiled mooring
  // rope by every bollard, and slim lamp posts down the inside edge
  for (let i = 0; i <= 8; i++) parts.push(box(0.035, 0.02, LONG, 0x7b848c, mid - 3.4 + i * 0.85, DOCK + 0.012, 0));
  for (let z = -half; z <= half; z += 3.2) parts.push(box(6.9, 0.02, 0.035, 0x7b848c, mid, DOCK + 0.013, z));
  for (let z = -half + 0.5; z <= half - 0.5; z += 1.3) for (let i = 0; i < 6; i++) parts.push(box(0.9, 0.014, 0.05, 0xaab2b8, mid - 2.9 + i * 1.15, DOCK + 0.016, z));
  parts.push(box(0.26, 0.1, LONG - 1, 0x3a4047, INNER - 0.9, DOCK + 0.05, 0));
  for (let z = -half + 4; z <= half - 3; z += 9) parts.push(box(0.4, 0.3, 0.5, 0x4a525a, INNER - 0.9, DOCK + 0.15, z), box(0.14, 0.14, 0.04, 0xf2c230, INNER - 0.9, DOCK + 0.2, z + 0.26));
  for (let z = -half + 2; z <= half - 2; z += 4.6) for (let k = 0; k < 3; k++) {
    const coil = new THREE.TorusGeometry(0.24 - k * 0.04, 0.045, 6, 18).rotateX(Math.PI / 2).translate(out + 1.15, DOCK + 0.05 + k * 0.06, z + 0.6);
    coil.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(coil.attributes.position.count * 3).fill(0.6).map((v, i) => (i % 3 === 0 ? 0.78 : i % 3 === 1 ? 0.64 : 0.42)), 3));
    parts.push(coil);
  }
  for (let z = -half + 6; z <= half - 6; z += 10) if (Math.abs(z) > 3.5) parts.push(cyl(0.05, 0.07, 3.1, 0x2a2e34, INNER - 0.3, DOCK + 1.55, z, 8), box(0.5, 0.06, 0.3, 0x2a2e34, INNER - 0.3, DOCK + 3.1, z), ball(0.17, 0xfff1c9, INNER - 0.3, DOCK + 3.0, z, 1));
  const built = mesh(merge(parts.map((p) => {
    const flat = p.index ? p.toNonIndexed() : p;
    flat.deleteAttribute('uv');
    return flat;
  })));
  built.position.z = SHIFT;
  g.add(built);
}

function waiting(crowd, boat) {
  let seed = 9900;
  const stand = (lx, y, lz, face, extra) => {
    const [x, z] = pierAt(lx, lz);
    const matrix = new THREE.Matrix4().makeRotationY(PIER.ry + face).setPosition(x, y, z);
    crowd.add(lookFor(seed++, extra), () => ({ matrix, phase: seed }));
  };
  // queueing on the dock, looking at the boats
  [-17, -13.5, -12.4, -9, -6.5, 8.2, 10, 11.1, 15.4, 16.6].forEach((z, i) => stand(INNER - 4.2 + (i % 3) * 1.1, DOCK, z + SHIFT, -Math.PI / 2 + (i % 2 ? 0.5 : -0.2), { pose: i % 4 === 1 ? 'phone' : 'stand' }));
  // two on their way down the walkway
  stand(-38, DOCK, 0.6 + SHIFT, -Math.PI / 2, { pose: 'stand' });
  stand(-44, DOCK, -0.5 + SHIFT, -Math.PI / 2, { pose: 'stand' });
  // at the ticket hall, the counter and the rail
  [[-3.7, 13.4], [-4.9, 12.6], [-3.4, 18.2], [-6, 2], [-5.2, -13], [-5.3, -11.5], [-21.7, -27], [-21.7, -14.8], [-21.7, -8.3], [-21.7, 22]].forEach(([x, z], i) => stand(x, GROUND, z, i > 5 ? -Math.PI / 2 : Math.PI / 2, { pose: ['stand', 'phone', 'crossed'][i % 3] }));
  // the café is busy
  TABLES.forEach(([x, z], i) => {
    if (i % 5 !== 4) stand(x - 0.7, GROUND, z, Math.PI / 2, { pose: 'sit', backpack: false, hat: null });
    if (i % 3 !== 1) stand(x + 0.7, GROUND, z, -Math.PI / 2, { pose: 'sit', backpack: false, hat: null });
  });
  STARBUCKS_PEOPLE.forEach(([x, z, f], i) => stand(x, GROUND + 0.14, z, f * Math.PI / 2, { pose: i === 4 ? 'phone' : 'stand', hat: null, backpack: false }));
  for (const z of [8, 18.4, 23.6]) stand(-19.4, GROUND, z + 0.4, -Math.PI / 2, { pose: 'sit', backpack: false });
  // people strolling along the front
  for (let i = 0; i < 7; i++) {
    const speed = 0.8 + (i % 3) * 0.2, x = -17 + (i % 3) * 1.6, matrix = new THREE.Matrix4();
    crowd.add(lookFor(seed++, { pose: 'walk' }), (t) => {
      const s = (i * 11 + t * speed) % 64, back = s > 32;
      const [wx, wz] = pierAt(x, back ? 66 - s : s + 2);
      matrix.makeRotationY(PIER.ry + (back ? Math.PI : 0)).setPosition(wx, GROUND, wz);
      return { matrix, phase: t * speed * 4.6 + i };
    });
  }
  // the first passengers already on board
  TAXI_SEATS.filter((_, i) => i % 3 === 0).concat([CAPTAIN]).forEach(([x, z]) => {
    const seat = new THREE.Matrix4().makeTranslation(x, CABIN_FLOOR, z), matrix = new THREE.Matrix4();
    crowd.add(lookFor(seed++, { pose: 'sit', hat: null, backpack: false, scale: 0.98 }), () => ({ matrix: matrix.multiplyMatrices(boat.matrix, seat), phase: 0 }));
  });
}

export function pier(crowd) {
  const group = new THREE.Group();
  const land = new THREE.Group();
  land.position.set(PIER.x, 0, PIER.z);
  land.rotation.y = PIER.ry;
  station(land);
  phucLong(land);
  dock(land);
  // two boats tied up on the outer side
  const [boat, second] = [-13, 13].map((along) => {
    const b = riverTaxi({ docked: true });
    const [x, z] = pierAt(INNER - 10.3, along + SHIFT);
    b.position.set(x, WATER, z);
    b.rotation.y = PIER.ry;
    b.updateMatrix();
    return b;
  });
  group.add(land, boat, second, corner(), pierNightLights(), picnicGroups(crowd));
  waiting(crowd, boat);
  return group;
}
