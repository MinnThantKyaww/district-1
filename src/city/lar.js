// LĀR Asian Izakaya in Thu Thiem Park: the biggest of the round pavilions, with
// a dark roof lit pink, red fringe curtains, a round bar under a mirror disc and
// arcade machines on the deck. Position from Google Maps, looks from its photos.
// (Maps listed it as temporarily closed in December 2026.)
import * as THREE from 'three';
import { v3, box, cyl, rod, merge, mesh, solid, instances, canvasTexture, paint, rng } from './kit.js';
import { shrub, leafMaterial } from './plants.js';
import { lookFor } from './people.js';

const X = 167, Z = 389, RX = 11.5, RZ = 13.5;
const OVER = 1.4;
const GROUND = 0.36, DECK = 0.7;

const NIGHT = 0x26222e, PALE = 0xcfc5b0, RED = 0xa81f34, WOOD = 0x5a3826, BLACK = 0x17161b, ORANGE = 0xe0702a, STONE = 0xb5ab9a;

const lit = (color, emissive, k) => new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: k, side: THREE.DoubleSide });
const glass = new THREE.MeshStandardMaterial({ color: 0xc9b6e8, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
const pink = lit(0xff6fc4, 0xe0208f, 1);
const violet = lit(0xb99aff, 0x6a3fe0, 0.9);
const amber = lit(0xffb35c, 0xd9661c, 0.8);
const cloth = [lit(0xb8203c, 0x5a0618, 0.7), lit(0xd8365c, 0x8a0c38, 0.7)];

const at = (a, out = 0) => [X + Math.cos(a) * (RX + out), Z + Math.sin(a) * (RZ + out)];
const west = (a) => Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))); // angle away from the door

function strip(out, y0, y1, a0 = 0, a1 = Math.PI * 2, n = 120) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, [x, z] = at(a0 + (a1 - a0) * u, out);
    pos.push(x, y0, z, x, y1, z);
    uv.push(u, 0, u, 1);
    if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const slab = (out, h, y, color) => paint(new THREE.CylinderGeometry(1, 1, h, 96).scale(RX + out, 1, RZ + out).translate(X, y, Z), color);

function deck(g, parts) {
  parts.push(slab(1.9, 0.16, GROUND + 0.06, STONE), slab(1.2, 0.3, DECK - 0.2, 0x8d8272), slab(0.9, 0.08, DECK - 0.04, WOOD));
  g.add(new THREE.Mesh(strip(1.22, DECK - 0.14, DECK - 0.09), violet));
}

function walls(g, parts) {
  g.add(new THREE.Mesh(strip(0, DECK, 4.6), glass));
  for (let i = 0; i < 36; i++) {
    const a = Math.PI + ((i + 0.5) / 36) * Math.PI * 2, [x, z] = at(a);
    if (west(a) > 0.12) parts.push(box(0.1, 3.9, 0.1, BLACK, x, DECK + 1.95, z, -a));
  }
  // the tall bent-metal arches by the door
  for (const s of [-0.34, 0, 0.34]) {
    const a = Math.PI + s, [x, z] = at(a, 0.08);
    parts.push(paint(new THREE.TorusGeometry(1.25, 0.08, 8, 28, Math.PI).rotateY(Math.PI / 2 - s).translate(x, 2.9, z), 0xd8c6b0));
    for (const k of [-1.25, 1.25]) parts.push(box(0.14, 2.2, 0.14, 0xd8c6b0, x + Math.sin(s) * k, DECK + 1.1, z + Math.cos(s) * k));
  }
}

function roof(g, parts) {
  const R = RX + OVER;
  const shape = [[0, 4.6], [R - 0.7, 4.6], [R - 0.1, 4.82], [R, 5.15], [R - 0.15, 5.45], [R - 0.8, 5.62], [0, 5.62]];
  g.add(mesh(paint(new THREE.LatheGeometry(shape.map(([r, y]) => new THREE.Vector2(r, y)), 120).scale(1, 1, (RZ + OVER) / R).translate(X, 0, Z), NIGHT)));
  g.add(new THREE.Mesh(merge([strip(OVER - 0.08, 4.78, 4.86), strip(OVER - 0.55, 4.58, 4.64)]), pink));
  g.add(new THREE.Mesh(strip(OVER + 0.03, 5.14, 5.22), violet));
  // stepped rings on top, as seen from the satellite
  [[1.9, 5.8, PALE], [3.1, 6.0, 0x9d9485], [4.3, 6.2, PALE], [5.8, 6.4, 0x9d9485], [7, 6.6, PALE]].forEach(([in_, y, color]) => parts.push(slab(-in_, 0.3, y - 0.08, color)));
}

// red fringe curtains hanging all round under the eaves
function curtains(g) {
  const parts = [[], []];
  const n = 300;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, [x, z] = at(a, 0.45 + (i % 3) * 0.04);
    const drop = 0.95 + (i % 5) * 0.05 + (west(a) < 0.12 ? -0.3 : 0);
    parts[i % 2].push(box(0.09, drop, 0.14, 0xffffff, x, 4.6 - drop / 2, z, -a));
  }
  parts.forEach((p, k) => g.add(new THREE.Mesh(merge(p), cloth[k])));
}

function sign(g) {
  const map = canvasTexture(768, 320, (c) => {
    c.clearRect(0, 0, 768, 320);
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.font = '800 220px "Avenir Next", "Helvetica Neue", Arial, sans-serif';
    c.fillText('LAR', 384, 235, 620);
    // the long mark over the A
    c.fillRect(322, 36, 124, 20);
    c.font = '700 50px "Avenir Next", Arial, sans-serif';
    c.fillText('ASIAN  IZAKAYA', 384, 306, 700);
  }, { repeat: false });
  const material = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.3, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
  // angles run backwards so the name reads left to right from the plaza
  g.add(new THREE.Mesh(strip(0.8, 2.45, 4.6, Math.PI + 0.18, Math.PI - 0.18, 28), material));
}

const BAR = { x: X - 2, z: Z };
// dark dining tables round the edge inside
const INDOOR = Array.from({ length: 14 }, (_, i) => {
  const a = Math.PI + 0.45 + (i / 13) * (Math.PI * 2 - 0.9), [x, z] = at(a, -2.1);
  return { x, z };
});

function inside(g, parts) {
  const { x, z } = BAR;
  parts.push(cyl(3.1, 3.1, 1.05, WOOD, x, DECK + 0.52, z, 48), cyl(3.35, 3.35, 0.1, BLACK, x, DECK + 1.1, z, 48), cyl(1.1, 1.1, 2.5, BLACK, x, DECK + 1.25, z, 24));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(3.13, 3.13, 0.14, 48, 1, true).translate(x, DECK + 0.14, z), amber));
  // bottles in rings round the middle
  for (const y of [1.45, 1.95]) {
    parts.push(cyl(1.35, 1.35, 0.06, WOOD, x, DECK + y, z, 28));
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      parts.push(cyl(0.05, 0.07, 0.34, [0x2f6b4a, 0xb9842f, 0x8f2f3a, 0xd9dde0][i % 4], x + Math.cos(a) * 1.24, DECK + y + 0.2, z + Math.sin(a) * 1.24, 8));
    }
  }
  // orange stools round the bar
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2, sx = x + Math.cos(a) * 3.85, sz = z + Math.sin(a) * 3.85;
    parts.push(cyl(0.24, 0.24, 0.12, ORANGE, sx, DECK + 0.76, sz, 18), cyl(0.04, 0.04, 0.72, BLACK, sx, DECK + 0.36, sz, 8), box(0.1, 0.42, 0.44, ORANGE, sx + Math.cos(a) * 0.24, DECK + 1.04, sz + Math.sin(a) * 0.24, -a));
  }
  // the great mirror disc hanging over the bar
  const mirror = new THREE.MeshStandardMaterial({ color: 0xdfe6f5, metalness: 0.9, roughness: 0.12, emissive: 0x4a3a78 });
  g.add(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 20).scale(3.4, 0.38, 3.4).translate(x, 3.7, z), mirror));
  g.add(new THREE.Mesh(new THREE.TorusGeometry(3.42, 0.06, 8, 80).rotateX(Math.PI / 2).translate(x, 3.7, z), amber));
  g.add(new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.07, 8, 60).rotateX(Math.PI / 2).translate(x, 3.3, z), violet));
  parts.push(cyl(0.12, 0.12, 0.9, BLACK, x, 4.2, z, 8));
  for (const t of INDOOR) {
    parts.push(box(1.1, 0.07, 0.8, BLACK, t.x, DECK + 0.74, t.z), cyl(0.06, 0.06, 0.7, BLACK, t.x, DECK + 0.36, t.z, 8));
    for (const s of [-0.85, 0.85]) parts.push(box(0.46, 0.1, 0.7, RED, t.x + s, DECK + 0.45, t.z), box(0.1, 0.6, 0.7, RED, t.x + s * 1.27, DECK + 0.78, t.z), box(0.4, 0.4, 0.6, BLACK, t.x + s, DECK + 0.2, t.z));
  }
}

// black tables and red chairs on the paving in front
const TABLES = [[3.4, 0.3], [3.5, 0.52], [6, 0.36], [6.1, 0.62], [3.4, -0.22], [3.6, -0.42], [6, -0.27], [6.2, -0.5]]
  .map(([out, a]) => { const [x, z] = at(Math.PI + a, out); return { x, z }; });

function terrace(g, parts) {
  const table = merge([box(0.8, 0.05, 0.8, BLACK, 0, 0.74, 0), cyl(0.05, 0.05, 0.72, BLACK, 0, 0.37, 0, 8), cyl(0.28, 0.3, 0.04, BLACK, 0, 0.025, 0, 16)]);
  // facing +x
  const chair = merge([
    box(0.46, 0.07, 0.46, RED, 0, 0.46, 0), box(0.06, 0.46, 0.46, RED, -0.23, 0.76, 0),
    ...[-0.19, 0.19].flatMap((z) => [rod(v3(-0.2, 0, z), v3(-0.23, 0.98, z), 0.022, 0.022, BLACK, 6), rod(v3(0.19, 0, z), v3(0.19, 0.46, z), 0.022, 0.022, BLACK, 6)]),
  ]);
  g.add(instances(table, solid, TABLES.map((t) => ({ x: t.x, y: GROUND, z: t.z }))));
  g.add(instances(chair, solid, TABLES.flatMap((t) => [{ x: t.x - 0.7, y: GROUND, z: t.z, ry: 0 }, { x: t.x + 0.7, y: GROUND, z: t.z, ry: Math.PI }])));
  // arcade: two claw machines and a dartboard, facing the plaza
  const screens = [];
  for (const [i, a] of [-0.64, -0.76].entries()) {
    const [x, z] = at(Math.PI + a, 2.2), turn = -a;
    const put = (w, h, d, color, dx, y, dz) => parts.push(box(w, h, d, color, x + dx * Math.cos(turn) + dz * Math.sin(turn), y, z - dx * Math.sin(turn) + dz * Math.cos(turn), turn));
    put(0.9, 0.9, 1, i ? 0x2357b5 : 0xd62f3c, 0, GROUND + 0.45, 0);
    put(0.9, 0.35, 1, 0xf2eee6, 0, GROUND + 2.15, 0);
    for (const dx of [-0.42, 0.42]) for (const dz of [-0.47, 0.47]) put(0.06, 1.08, 0.06, 0xf2eee6, dx, GROUND + 1.44, dz);
    put(0.6, 0.08, 0.7, 0xf5a5c8, 0, GROUND + 0.98, 0);
    for (let k = 0; k < 7; k++) parts.push(paint(new THREE.SphereGeometry(0.13, 10, 8).translate(x + ((k % 3) - 1) * 0.2, GROUND + 1.12 + (k % 2) * 0.08, z + ((k % 4) - 1.5) * 0.17), [0xffd24a, 0x6fd0ff, 0xff7ab8, 0x8ee07a][k % 4]));
    screens.push(box(0.06, 0.24, 0.86, 0xffffff, x - Math.cos(turn) * 0.47, GROUND + 2.15, z + Math.sin(turn) * 0.47, turn));
  }
  g.add(new THREE.Mesh(merge(screens), pink));
  const [dx, dz] = at(Math.PI - 0.9, 2.3);
  parts.push(box(0.35, 2.1, 0.8, BLACK, dx, GROUND + 1.05, dz, 0.9));
  [[0.34, 0xf2eee6], [0.27, RED], [0.19, 0x1f7a45], [0.11, 0xf2eee6], [0.05, RED]].forEach(([r, color], i) => {
    parts.push(paint(new THREE.CylinderGeometry(r, r, 0.02, 24).rotateZ(Math.PI / 2).rotateY(0.9).translate(dx - Math.cos(0.9) * (0.185 + i * 0.006), GROUND + 1.6, dz + Math.sin(0.9) * (0.185 + i * 0.006)), color));
  });
  // glowing cube stools
  const cubes = [[], []];
  [[2.6, 0.82], [3.6, 0.9], [2.8, 0.98], [4, 1.02], [2.5, 1.12]].forEach(([out, a], i) => {
    const [x, z] = at(Math.PI + a, out);
    cubes[i % 2].push(box(0.5, 0.5, 0.5, 0xffffff, x, GROUND + 0.25, z, i));
  });
  g.add(new THREE.Mesh(merge(cubes[0]), pink), new THREE.Mesh(merge(cubes[1]), violet));
  // low curved hedges on the edge of the deck, open at the door
  const bushes = [];
  for (let a = 0.2; a < 1.35; a += 0.065) for (const s of [-1, 1]) {
    const [x, z] = at(Math.PI + s * a, 1.55);
    parts.push(box(0.5, 0.34, 1, BLACK, x, GROUND + 0.17, z, -s * a));
    bushes.push({ x, y: GROUND + 0.3, z, s: 0.55, ry: a * 17 + s });
  }
  g.add(instances(shrub(137, [0x2f6e2a, 0x5a9a30]), leafMaterial, bushes));
}

function guests(crowd) {
  const random = rng(163);
  let seed = 10800;
  const put = (x, y, z, ry, extra) => {
    const matrix = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
    crowd.add(lookFor(seed++, extra), () => ({ matrix, phase: seed }));
  };
  const sitting = { pose: 'sit', backpack: false, hat: null };
  for (const t of TABLES) for (const s of [-0.7, 0.7]) if (random() < 0.5) put(t.x + s, GROUND, t.z, s < 0 ? Math.PI / 2 : -Math.PI / 2, sitting);
  for (const t of INDOOR) for (const s of [-0.85, 0.85]) if (random() < 0.3) put(t.x + s, DECK, t.z, s < 0 ? Math.PI / 2 : -Math.PI / 2, sitting);
  for (const i of [7, 9, 11]) {
    const a = (i / 18) * Math.PI * 2;
    put(BAR.x + Math.cos(a) * 3.85, DECK + 0.3, BAR.z + Math.sin(a) * 3.85, Math.atan2(-Math.cos(a), -Math.sin(a)), sitting);
  }
}

export function lar(crowd) {
  const g = new THREE.Group(), parts = [];
  deck(g, parts);
  walls(g, parts);
  roof(g, parts);
  curtains(g);
  sign(g);
  inside(g, parts);
  terrace(g, parts);
  g.add(mesh(merge(parts)));
  guests(crowd);
  return g;
}
