// LĀR Asian Izakaya in Thu Thiem Park: the biggest of the round pavilions, with
// a dark roof lit pink, red fringe curtains, a round bar under a mirror disc and
// arcade machines on the deck. Position from Google Maps, looks from its photos.
// (Maps listed it as temporarily closed in December 2026.)
import { mirrored } from './materials.js';
import * as THREE from 'three';
import { v3, box, cyl, rod, merge, mesh, solid, instances, canvasTexture, paint, rng } from './kit.js';
import { shrub, leafMaterial } from './plants.js';
import { lookFor } from './people.js';
import { boostAtNight, glowAtNight } from './paint.js';
import { lightPools } from './glow.js';

const X = 167, Z = 389, RX = 11.5, RZ = 13.5;
const OVER = 1.4;
const GROUND = 0.36, DECK = 0.7;

const NIGHT = 0x26222e, PALE = 0xcfc5b0, RED = 0xa81f34, WOOD = 0x5a3826, BLACK = 0x17161b, ORANGE = 0xe0702a, STONE = 0xb5ab9a;

const lit = (color, emissive, k) => new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: k, side: THREE.DoubleSide });
const glass = mirrored(new THREE.MeshStandardMaterial({ color: 0xc9b6e8, roughness: 0.05, metalness: 0.75, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false }), 2.4);   // clear enough to see in, with the plaza in it
const pink = lit(0xff6fc4, 0xe0208f, 1);
const violet = lit(0xb99aff, 0x6a3fe0, 0.9);
const amber = lit(0xffb35c, 0xd9661c, 0.8);
// the red fringe curtains glow like backlit cloth after dark
const cloth = [boostAtNight(lit(0xb8203c, 0x5a0618, 0), 0.7, 1.5), boostAtNight(lit(0xd8365c, 0x8a0c38, 0), 0.7, 1.5)];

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
  // (the roof is a pale concrete deck with a parapet, an inner ring and a low spiral wall, as in the Maps imagery)
  parts.push(paint(new THREE.CylinderGeometry(1, 1, 1.28, 96).scale(RX + OVER - 0.8, 1, RZ + OVER - 0.8).translate(X, 6.26, Z), NIGHT));
  g.add(new THREE.Mesh(strip(OVER - 0.78, 5.64, 5.72), lit(0x5b6bff, 0x2438ff, 1.6)), new THREE.Mesh(strip(OVER - 0.78, 6.84, 6.9), lit(0xc08aff, 0x8a3fff, 1.3)));
  parts.push(slab(-1.5, 0.14, 6.98, PALE));
  parts.push(paint(new THREE.CylinderGeometry(1, 1, 0.5, 96, 1, true).scale(RX - 1.8, 1, RZ - 1.8).translate(X, 7.18, Z), 0x9d9485));
  for (let i = 0; i < 380; i++) {
    const t = i / 380, a = 0.4 + t * Math.PI * 2.5, k = 0.72 - t * 0.36;
    const x = X + Math.cos(a) * (RX - 1.8) * k, z = Z + Math.sin(a) * (RZ - 1.8) * k;
    parts.push(box(1.0, 0.45, 0.2, 0xb7ad9b, x, 7.23, z, Math.PI / 2 - a));
  }
  parts.push(box(2.0, 0.8, 1.4, 0xb9bcbf, X - 5, 7.5, Z + 5), box(1.4, 0.6, 1.2, 0x9ea2a6, X + 4, 7.4, Z - 6));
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

function sign(g, parts) {
  // red neon "ASIAN IZAKAYA" round the dark drum above the door, as in the street photo
  const neon = canvasTexture(1536, 200, (c) => {
    c.clearRect(0, 0, 1536, 200);
    c.fillStyle = '#ff3b5c'; c.shadowColor = '#ff2a4a'; c.shadowBlur = 14;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'italic 900 150px "Avenir Next", "Helvetica Neue", Arial, sans-serif';
    c.fillText('ASIAN IZAKAYA', 768, 105, 1480);
  }, { repeat: false });
  const nm = new THREE.MeshStandardMaterial({ map: neon, emissiveMap: neon, emissive: 0xffffff, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide });
  boostAtNight(nm, 1.1, 0.3);
  g.add(new THREE.Mesh(strip(OVER - 0.76, 5.9, 6.78, Math.PI + 1.05, Math.PI - 1.05, 40), nm));
  // the big white block name standing on the roof over the door
  const map = canvasTexture(1024, 440, (c) => {
    c.clearRect(0, 0, 1024, 440);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.font = '900 330px "Avenir Next", "Arial Black", Arial, sans-serif';
    c.fillText('LẢR', 512, 330, 960);
    c.font = '800 70px "Avenir Next", Arial, sans-serif';
    c.fillText('Asian Izakaya', 512, 420, 700);
  }, { repeat: false });
  const material = new THREE.MeshStandardMaterial({ color: 0xb9b4ac, map, emissiveMap: map, emissive: 0xffffff, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
  boostAtNight(material, 0.12, 0.45); // the white block name is lit from within at night
  const [x, z] = at(Math.PI, -0.1);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 2.8), material);
  board.position.set(x, 6.9 + 1.4, z);
  board.rotation.y = -Math.PI / 2;
  g.add(board);
  for (const dz of [-2.0, 2.0]) parts.push(box(0.2, 0.9, 0.2, BLACK, x + 0.05, 7.1, z + dz));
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

// a Japanese-style crane game, built from the Google reference photos: lacquered cabinet, slanted control deck with a
// joystick and buttons, prize chute, a glass cage with a gantry and a three-prong claw, a pile of plush toys and a lit sign
const clear = new THREE.MeshStandardMaterial({ color: 0xdff1ff, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false });
const cyan = lit(0x8eefff, 0x18b9e8, 1);
const bulb = lit(0xfff3d6, 0xffe6b0, 1.5);
const PLUSH = [0xff9ec8, 0xffd966, 0x8fd9ff, 0xb8f0a0, 0xf6f2ee, 0xc9a8ff];

function plush(list, color, x, y, z, ry, k = 1) {
  const at3 = (geo) => geo.rotateY(ry).translate(x, y, z);
  const ball = (r, sx, sy, sz, px, py, pz, c) => list.push(paint(at3(new THREE.SphereGeometry(r * k, 10, 8).scale(sx, sy, sz).translate(px * k, py * k, pz * k)), c));
  ball(0.09, 1, 0.92, 0.95, 0, 0.085, 0, color);           // body
  ball(0.07, 1, 1, 1, 0, 0.19, 0, color);                  // head
  ball(0.027, 1, 1, 0.8, -0.05, 0.255, 0, color);          // ears
  ball(0.027, 1, 1, 0.8, 0.05, 0.255, 0, color);
  ball(0.03, 1, 0.8, 0.9, 0, 0.18, 0.062, 0xfff2e6);       // snout
  ball(0.011, 1, 1, 1, -0.028, 0.205, 0.06, 0x1b1620);     // eyes
  ball(0.011, 1, 1, 1, 0.028, 0.205, 0.06, 0x1b1620);
}

function marqueeMaterial(text, fg, bg) {
  const map = canvasTexture(512, 128, (c) => {
    c.fillStyle = bg; c.fillRect(0, 0, 512, 128);
    c.fillStyle = fg; c.font = '900 76px "Avenir Next", "Arial Black", Arial, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, 256, 68, 470);
    c.font = '700 26px Arial, sans-serif'; c.fillText('★', 36, 64); c.fillText('★', 476, 64);
  }, { repeat: false });
  return boostAtNight(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff }), 0.35, 0.7);
}

function clawMachine(g, x, z, turn, body, neon, label, glowColor) {
  const m = new THREE.Group();
  m.position.set(x, GROUND, z);
  m.rotation.y = turn;                       // the front looks toward local -x, out to the plaza
  const WHITE = 0xf2eee6, DARK = 0x1a1820, CHROME = 0xb9c0c8;
  const p = [];
  // plinth, lacquered lower cabinet, trim band, prize chute with its lip
  p.push(box(0.86, 0.1, 0.96, BLACK, 0, 0.05, 0), box(0.9, 0.78, 1.0, body, 0, 0.49, 0), box(0.02, 0.1, 0.92, WHITE, -0.455, 0.6, 0));
  p.push(box(0.04, 0.3, 0.42, DARK, -0.45, 0.3, -0.2), box(0.1, 0.03, 0.46, WHITE, -0.49, 0.15, -0.2));
  // slanted control deck sticking out in front, joystick with a ball top, two buttons and a coin slot
  p.push(box(0.4, 0.06, 0.98, DARK, -0.38, 0.93, 0, 0, 0, 0.32));
  p.push(cyl(0.04, 0.045, 0.025, CHROME, -0.4, 0.97, 0.24, 14), cyl(0.011, 0.011, 0.13, CHROME, -0.4, 1.04, 0.24, 8), paint(new THREE.SphereGeometry(0.038, 12, 10).translate(-0.4, 1.11, 0.24), 0xe0262e));
  p.push(cyl(0.032, 0.032, 0.025, 0xff4fb0, -0.38, 0.985, -0.1, 14), cyl(0.032, 0.032, 0.025, 0x18b9e8, -0.38, 0.985, 0.0, 14), box(0.09, 0.012, 0.16, 0xd9b44a, -0.36, 0.995, -0.32, 0, 0, 0.32));
  // cage floor, four posts, top cap, marquee box, back panel
  p.push(box(0.84, 0.04, 0.94, 0xf5c6dc, 0, 0.92, 0));
  for (const dx of [-0.43, 0.43]) for (const dz of [-0.48, 0.48]) p.push(box(0.04, 0.95, 0.04, WHITE, dx, 1.395, dz));
  p.push(box(0.92, 0.04, 1.02, WHITE, 0, 1.89, 0), box(0.92, 0.3, 1.02, body, 0, 2.06, 0), box(0.94, 0.04, 1.04, DARK, 0, 2.23, 0), box(0.02, 0.95, 0.92, DARK, 0.43, 1.395, 0));
  // the gantry rail and carriage, the cable and the claw hanging over the pile
  p.push(box(0.04, 0.04, 0.86, CHROME, 0, 1.8, 0), box(0.14, 0.06, 0.14, 0x8d969e, 0, 1.76, 0.12));
  p.push(rod(new THREE.Vector3(0, 1.73, 0.12), new THREE.Vector3(0, 1.655, 0.12), 0.007, 0.007, 0x333333), cyl(0.035, 0.05, 0.07, CHROME, 0, 1.62, 0.12, 12));
  for (let k = 0; k < 3; k++) {
    const c = Math.cos(k * 2.094), s = Math.sin(k * 2.094), P = (r, y) => new THREE.Vector3(c * r, y, 0.12 + s * r);
    p.push(rod(P(0.04, 1.6), P(0.085, 1.51), 0.011, 0.011, CHROME), rod(P(0.085, 1.51), P(0.055, 1.42), 0.009, 0.006, CHROME));
  }
  // the pile of plush toys, two layers
  [[-0.22, -0.28], [-0.2, 0.0], [-0.22, 0.27], [0.0, -0.3], [0.02, 0.02], [0.0, 0.3], [0.22, -0.26], [0.24, 0.02], [0.22, 0.28]].forEach(([px, pz], i) => plush(p, PLUSH[i % PLUSH.length], px, 0.94, pz, i * 1.7, 1));
  [[-0.1, -0.14], [-0.1, 0.14], [0.12, -0.12], [0.12, 0.14]].forEach(([px, pz], i) => plush(p, PLUSH[(i * 2 + 1) % PLUSH.length], px, 1.06, pz, i * 2.3 + 0.5, 0.95));
  m.add(mesh(merge(p)));
  // glass on three sides, glowing neon on the front corners, light strips inside, the lit sign
  m.add(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.95, 0.92).translate(-0.43, 1.395, 0), clear));
  for (const dz of [-0.47, 0.47]) m.add(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.95, 0.012).translate(0, 1.395, dz), clear));
  const edges = [box(0.025, 0.78, 0.025, WHITE, -0.46, 0.49, -0.51), box(0.025, 0.78, 0.025, WHITE, -0.46, 0.49, 0.51), box(0.025, 0.95, 0.025, WHITE, -0.46, 1.395, -0.5), box(0.025, 0.95, 0.025, WHITE, -0.46, 1.395, 0.5), box(0.025, 0.025, 0.96, WHITE, -0.47, 1.87, 0)];
  m.add(new THREE.Mesh(merge(edges), neon));
  m.add(new THREE.Mesh(merge([box(0.03, 0.03, 0.8, WHITE, -0.36, 1.84, 0), box(0.03, 0.03, 0.8, WHITE, 0.36, 1.84, 0)]), bulb));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.26), marqueeMaterial(label, '#fff', glowColor));
  face.position.set(-0.462, 2.06, 0);
  face.rotation.y = -Math.PI / 2;
  m.add(face);
  g.add(m);
}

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
  [[-0.64, 0xd62f3c, pink, 'GẮP THÚ', '#ff4fb0'], [-0.76, 0x2357b5, cyan, 'GẮP GẤU', '#18b9e8']].forEach(([a, body, neon, label, glowColor]) => {
    const [x, z] = at(Math.PI + a, 2.2);
    clawMachine(g, x, z, -a, body, neon, label, glowColor);
  });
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

// finer detail: red paper lanterns, a noren curtain and timber screen at the door, sake barrels, menu board,
// glowing door arches, string lights under the eave and a pink neon outline round the bar
function detail(g, parts) {
  const lamps = [], strings = [];
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2, [x, z] = at(a, 1.15);
    if (west(a) < 0.3) continue;
    lamps.push(new THREE.SphereGeometry(0.17, 12, 10).scale(1, 1.25, 1).translate(x, 3.7 - (i % 3) * 0.12, z));
  }
  g.add(new THREE.Mesh(merge(lamps), lit(0xff3a2a, 0xff1c10, 1.3)));
  // noren: three short fabric panels over the door
  for (const s of [-0.1, 0, 0.1]) { const [x, z] = at(Math.PI + s, 0.25); parts.push(box(0.05, 0.9, 0.5, s ? 0x1b1a22 : RED, x, DECK + 2.9, z, -s)); }
  // timber slat screen on both sides of the door
  for (const side of [-1, 1]) for (let k = 0; k < 9; k++) { const [x, z] = at(Math.PI + side * (0.36 + k * 0.022), 0.9); parts.push(box(0.05, 1.7, 0.1, 0x7a4a2a, x, GROUND + 0.9, z, -side * 0.4)); }
  // sake barrels and bottle crates by the door
  for (const [a, out] of [[0.24, 2.4], [-0.24, 2.4], [0.18, 3.1]]) {
    const [x, z] = at(Math.PI + a, out);
    parts.push(cyl(0.3, 0.3, 0.55, 0xa8713f, x, GROUND + 0.28, z, 14), cyl(0.31, 0.31, 0.04, 0x2a2a2e, x, GROUND + 0.18, z, 14), cyl(0.31, 0.31, 0.04, 0x2a2a2e, x, GROUND + 0.4, z, 14), cyl(0.27, 0.27, 0.03, 0xe8d8b8, x, GROUND + 0.56, z, 14));
  }
  // A-frame menu board
  { const [x, z] = at(Math.PI + 0.12, 2.0); parts.push(box(0.08, 1.1, 0.8, 0x1b1a22, x, GROUND + 0.58, z, 0.12), box(0.02, 0.9, 0.66, 0xf4ecd8, x - 0.05, GROUND + 0.6, z, 0.12)); }
  // string lights along the eave, and a pink neon strip round the deck edge
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2, [x, z] = at(a, 1.05);
    strings.push(new THREE.SphereGeometry(0.045, 6, 5).translate(x, 4.5, z));
  }
  g.add(new THREE.Mesh(merge(strings), lit(0xffe2a8, 0xffb860, 1.6)));
  g.add(new THREE.Mesh(strip(1.9, GROUND + 0.1, GROUND + 0.15), lit(0xffe2a8, 0xffb860, 1.6)));
  // stone steps up to the deck with a light in each riser
  const stepLights = [];
  for (let k = 0; k < 3; k++) for (const sd of [-0.16, 0, 0.16]) {
    const [x, z] = at(Math.PI + sd, 1.0 + (2 - k) * 0.38);
    stepLights.push(new THREE.SphereGeometry(0.05, 6, 5).translate(x, GROUND + 0.1 + k * 0.1, z));
  }
  for (let k = 0; k < 3; k++) { const [x, z] = at(Math.PI, 1.0 + (2 - k) * 0.38); parts.push(box(0.4, 0.12, 4.2, 0x9a8f7c, x, GROUND + 0.08 + k * 0.12, z)); }
  g.add(new THREE.Mesh(merge(stepLights), lit(0xffe2a8, 0xffb860, 1.8)));
  // thick black columns at the door, white hostess podium, radial rafters and downlights under the eave
  for (const sd of [-0.26, 0.26]) { const [x, z] = at(Math.PI + sd, 0.1); parts.push(cyl(0.17, 0.17, 4.0, BLACK, x, DECK + 2, z, 14)); }
  { const [x, z] = at(Math.PI, -1.4); parts.push(cyl(0.5, 0.5, 1.1, 0xf2f0ec, x, DECK + 0.55, z, 20)); }
  const down = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2, [x0, z0] = at(a, 0.1), [x1, z1] = at(a, OVER), [xm, zm] = at(a, OVER * 0.55);
    parts.push(box(OVER, 0.14, 0.1, 0x201f26, (x0 + x1) / 2, 4.5, (z0 + z1) / 2, -a));
    down.push(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 8).translate(xm, 4.56, zm));
  }
  g.add(new THREE.Mesh(merge(down), lit(0xfff0c8, 0xffd98a, 1.8)));
  // Heineken A-frame boards either side of the door
  for (const [sd, col] of [[0.2, 0x1a7a3e], [-0.22, 0x1f1d22]]) {
    const [x, z] = at(Math.PI + sd, 2.0);
    parts.push(box(0.08, 1.7, 0.85, 0x2a2a2e, x, GROUND + 0.9, z, -sd), box(0.02, 1.5, 0.7, col, x - 0.05, GROUND + 0.92, z, -sd));
    if (col === 0x1a7a3e) parts.push(cyl(0.2, 0.2, 0.02, 0xd9232d, x - 0.07, GROUND + 1.2, z, 16, 0, Math.PI / 2));
  }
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
  sign(g, parts);
  inside(g, parts);
  terrace(g, parts);
  detail(g, parts);
  g.add(mesh(merge(parts)));
  // after dark the room is lit: a warm amber-red pool over the bar and every indoor table, a ceiling glow, and warm light on the deck
  const pools = INDOOR.map((t) => ({ x: t.x, y: DECK + 0.05, z: t.z, r: 3.4 }));
  pools.push({ x: BAR.x, y: DECK + 0.05, z: BAR.z, r: 8 }, ...TABLES.map((t) => ({ x: t.x, y: GROUND + 0.04, z: t.z, r: 3.2 })));
  g.add(lightPools(pools, { power: 1.4, color: 0xff9a6a }));
  g.add(new THREE.Mesh(new THREE.CircleGeometry(RX - 0.6, 64).rotateX(Math.PI / 2).scale(1, 1, RZ / RX).translate(X, 4.45, Z), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffd0b8, side: THREE.DoubleSide }), 0xff7a5a, 1.1)));
  guests(crowd);
  return g;
}
