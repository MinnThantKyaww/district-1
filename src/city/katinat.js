// KATINAT Coffee & Tea House at Thu Thiem Park: a round glass tea house on a
// stone plinth, under a roof of golden lit rings with the name standing on top.
// Position and size from OpenStreetMap and the satellite view, looks from photos
// on Google Maps. The lettering is our own, a likeness of the real sign.
import { mirrored } from './materials.js';
import { parasol } from './parasol.js';
import * as THREE from 'three';
import { v3, box, cyl, rod, merge, mesh, solid, instances, canvasTexture, paint, rng } from './kit.js';
import { shrub, flowerClump, leafMaterial } from './plants.js';
import { lookFor } from './people.js';
import { lightPools } from './glow.js';
import { boostAtNight, glowAtNight } from './paint.js';

const X = 166.2, Z = 324.3, R = 7.4;
const OVER = 1.5;                    // roof past the glass
const GROUND = 0.36, FLOOR = 1.0;    // the paving, and the floor inside
const FRONT = Math.PI - 0.35;        // the door looks over the plaza, west by south

const CREAM = 0xefe6d2, GOLD = 0xc99a3e, STONE = 0xc2b6a0, DARK = 0x2a2620, NAVY = 0x1c3a4c, WOOD = 0xb07c45, ALU = 0xc9cdd1;

const glass = mirrored(new THREE.MeshStandardMaterial({ color: 0xffe9bd, roughness: 0.05, metalness: 0.75, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false }), 2.4);   // clear enough to see in, with the plaza in it
// the roof rings and lamps burn gold after dark, as in the night photos
const warm = boostAtNight(new THREE.MeshStandardMaterial({ color: 0xd8c088, emissive: 0xffb43a, side: THREE.DoubleSide }), 0.6, 0.9);   // night boost 0.7 to 0.4: the roof bands and the name blew out into one glare
const gilt = new THREE.MeshStandardMaterial({ color: GOLD, emissive: 0x8a5a10, emissiveIntensity: 0.55, roughness: 0.4, metalness: 0.35, side: THREE.DoubleSide });

const at = (a, r) => [X + Math.cos(a) * r, Z + Math.sin(a) * r];
const from = (a) => Math.abs(Math.atan2(Math.sin(a - FRONT), Math.cos(a - FRONT))); // angle away from the door

// a smooth upright strip round part of the circle; u runs from a0 to a1
function strip(r, y0, y1, a0 = 0, a1 = Math.PI * 2, n = 96) {
  const g = new THREE.CylinderGeometry(r, r, y1 - y0, n, 1, true, 0, Math.PI * 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i), [x, z] = at(a0 + (a1 - a0) * u, r);
    p.setXYZ(i, x, p.getY(i) + (y0 + y1) / 2, z);
  }
  g.computeVertexNormals();
  return g;
}
const disc = (r, h, y, color, n = 80) => paint(new THREE.CylinderGeometry(r, r, h, n).translate(X, y, Z), color);

function plinth(parts) {
  parts.push(disc(R + 1.15, 0.28, GROUND + 0.1, 0xd5cab3), disc(R + 0.55, 0.6, 0.65, STONE), disc(R + 0.68, 0.1, 0.92, CREAM), disc(R - 0.1, 0.06, FLOOR - 0.02, 0xe0b678));
  // joints in the stone face
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2, [x, z] = at(a, R + 0.56);
    parts.push(box(0.03, 0.56, 0.05, 0x968a74, x, 0.65, z, -a));
  }
  // steps up to the door
  for (let k = 0; k < 3; k++) {
    const [x, z] = at(FRONT, R + 0.85 + k * 0.42);
    parts.push(box(0.44, 0.64 - k * 0.2, 3, CREAM, x, GROUND + (0.64 - k * 0.2) / 2, z, -FRONT));
  }
}

function walls(g, parts) {
  g.add(new THREE.Mesh(strip(R, FLOOR, 4.2), glass));
  for (let i = 0; i < 30; i++) {
    const a = FRONT + ((i + 0.5) / 30) * Math.PI * 2, [x, z] = at(a, R);
    if (from(a) > 0.2) parts.push(box(0.07, 3.2, 0.07, GOLD, x, FLOOR + 1.6, z, -a));
  }
  for (const s of [-0.2, 0, 0.2]) {
    const [x, z] = at(FRONT + s, R + 0.03);
    parts.push(box(0.14, 2.6, 0.14, GOLD, x, FLOOR + 1.3, z, -(FRONT + s)));
  }
  const rail = (y) => paint(new THREE.TorusGeometry(R + 0.02, 0.05, 6, 120).rotateX(Math.PI / 2).translate(X, y, Z), GOLD);
  parts.push(rail(3.55), rail(4.16));
}

function roof(g, parts) {
  const out = R + OVER;
  const shape = [[0, 4.3], [out - 0.5, 4.3], [out - 0.08, 4.44], [out, 4.8], [out - 0.1, 5.14], [out - 0.5, 5.3], [out - 1.6, 5.34], [0, 5.34]];
  g.add(mesh(paint(new THREE.LatheGeometry(shape.map(([r, y]) => new THREE.Vector2(r, y)), 96).translate(X, 0, Z), CREAM)));
  g.add(new THREE.Mesh(merge([strip(out + 0.03, 4.62, 5.0), strip(R + 0.5, 3.98, 4.3)]), gilt));
  g.add(new THREE.Mesh(merge([strip(out + 0.05, 4.47, 4.6), strip(out + 0.02, 5.02, 5.12), strip(R + 0.52, 3.98, 4.04)]), warm));
  // golden steps of light under the eaves and across the ceiling inside
  const rings = [], lit = [];
  [R + 1.05, R - 1.1, R - 2.5, R - 3.9].forEach((r, i) => {
    rings.push(strip(r, 4.1 - (i % 2) * 0.08, 4.3));
    lit.push(new THREE.TorusGeometry(r - 0.06, 0.035, 6, 100).rotateX(Math.PI / 2).translate(X, 4.1 - (i % 2) * 0.08, Z));
  });
  g.add(new THREE.Mesh(merge(rings), gilt), new THREE.Mesh(merge(lit), warm));
  // the ceiling inside glows warm at night, so the glass drum reads as a lit room from the plaza
  g.add(new THREE.Mesh(new THREE.CircleGeometry(R - 0.4, 72).rotateX(Math.PI / 2).translate(X, 4.12, Z), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffe9bd, side: THREE.DoubleSide }), 0xffb85a, 0.8)));
  parts.push(disc(R - 0.6, 0.2, 5.4, 0xd8cbb0), disc(R - 1, 0.24, 5.42, 0xbfae8c), disc(2.4, 0.34, 5.5, CREAM), box(2, 0.6, 1.5, 0xaeb1b4, X + 1.6, 5.95, Z - 1.2));
}

// the name in glowing letters standing on the front edge of the roof
function sign(g, parts) {
  const letters = canvasTexture(1024, 256, (c) => {
    c.clearRect(0, 0, 1024, 256);
    c.font = '800 250px "Avenir Next Condensed", "Arial Narrow", Impact, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.lineWidth = 12;
    c.strokeStyle = '#a8741a';
    c.strokeText('KATINAT', 512, 232, 990);
    c.fillStyle = '#ffdc6e';
    c.fillText('KATINAT', 512, 232, 990);
  }, { repeat: false });
  const small = canvasTexture(1024, 112, (c) => {
    c.fillStyle = '#c99a3e';
    c.fillRect(0, 0, 1024, 112);
    c.fillStyle = '#fff6dc';
    c.font = '700 72px "Avenir Next Condensed", "Arial Narrow", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('COFFEE & TEA HOUSE', 512, 60, 960);
  }, { repeat: false });
  // the yellow letters glow at night (day value stays k)
  const printed = (map, k, night) => boostAtNight(new THREE.MeshStandardMaterial({ map, color: 0xb4b4b4, emissiveMap: map, emissive: 0xffffff, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }), k, night);
  // angles run backwards so the name reads left to right from the plaza
  const r = R + OVER - 0.15;
  g.add(new THREE.Mesh(strip(r, 5.32, 7.45, FRONT + 0.5, FRONT - 0.5, 40), printed(letters, 0.28, 0.36)));
  g.add(new THREE.Mesh(strip(R + OVER + 0.12, 4.62, 5.3, FRONT + 0.3, FRONT - 0.3, 28), printed(small, 0.3, 0.37)));
  for (const s of [-0.4, -0.2, 0, 0.2, 0.4]) {
    const [x, z] = at(FRONT + s, r - 0.12);
    parts.push(box(0.1, 1.4, 0.1, DARK, x, 5.9, z, -(FRONT + s)));
  }
}

const INDOOR = Array.from({ length: 9 }, (_, i) => {
  const a = FRONT + 0.65 + (i / 8) * (Math.PI * 2 - 1.3), [x, z] = at(a, i % 2 ? 4.3 : 5.5);
  return { x, z, a };
});

function inside(parts, bushes) {
  // the round counter in the middle, navy with a wooden top, and its tall shelf
  parts.push(disc(2.2, 1.05, FLOOR + 0.52, NAVY, 40), disc(2.35, 0.09, FLOOR + 1.1, WOOD, 40), disc(0.9, 3.2, FLOOR + 1.6, NAVY, 24));
  for (const y of [1.55, 2.05, 2.55]) {
    parts.push(disc(1.1, 0.05, FLOOR + y, GOLD, 24));
    for (let i = 0; i < 16; i++) {
      const [x, z] = at((i / 16) * Math.PI * 2, 1);
      parts.push(cyl(0.08, 0.08, 0.24, i % 3 ? CREAM : GOLD, x, FLOOR + y + 0.15, z, 10));
    }
  }
  for (const t of INDOOR) {
    parts.push(cyl(0.42, 0.42, 0.05, WOOD, t.x, FLOOR + 0.74, t.z, 20), cyl(0.04, 0.04, 0.72, DARK, t.x, FLOOR + 0.37, t.z, 8));
    for (const s of [-0.68, 0.68]) parts.push(cyl(0.22, 0.22, 0.09, NAVY, t.x + s, FLOOR + 0.46, t.z, 16), cyl(0.04, 0.04, 0.44, DARK, t.x + s, FLOOR + 0.22, t.z, 8));
  }
  // a hedge of indoor plants along the glass beside the door
  for (let a = 0.3; a < 1.5; a += 0.14) for (const s of [-1, 1]) {
    const [x, z] = at(FRONT + s * a, R - 0.5);
    parts.push(cyl(0.2, 0.16, 0.35, CREAM, x, FLOOR + 0.18, z, 12));
    bushes.push({ x, y: FLOOR + 0.3, z, s: 0.5, ry: a * 9 + s });
  }
}

// silver tables on the paving: [distance from the middle, angle from the door]
const TABLES = [
  [11, 0.26], [11.2, 0.55], [10.9, 0.86], [13.4, 0.34], [13.6, 0.66], [13.2, 0.98],
  [11, -0.28], [11.3, -0.58], [10.9, -0.9], [13.5, -0.36], [13.7, -0.7], [13.2, -1.02],
].map(([r, a], i) => { const [x, z] = at(FRONT + a, r); return { x, z, turn: i * 2.3 }; });
const seats = () => TABLES.flatMap((t, i) => [0, Math.PI].map((half, k) => {
  const turn = t.turn + half;
  return { x: t.x - Math.cos(turn) * 0.68, z: t.z + Math.sin(turn) * 0.68, turn, i: i * 2 + k };
}));

function terrace(g, parts, bushes) {
  const table = merge([cyl(0.42, 0.42, 0.035, ALU, 0, 0.74, 0, 24), cyl(0.43, 0.43, 0.02, GOLD, 0, 0.715, 0, 24), cyl(0.035, 0.035, 0.72, ALU, 0, 0.37, 0, 10), cyl(0.25, 0.28, 0.035, ALU, 0, 0.025, 0, 20)]);
  // slatted aluminium arm chairs, facing +x
  const chair = merge([
    ...[-0.15, -0.05, 0.05, 0.15].map((x) => box(0.08, 0.03, 0.44, ALU, x, 0.46, 0)),
    ...[0.66, 0.76, 0.86].map((y) => box(0.03, 0.06, 0.44, ALU, -0.235, y, 0)),
    ...[-0.23, 0.23].flatMap((z) => [
      rod(v3(-0.2, 0, z), v3(-0.24, 0.9, z), 0.02, 0.02, ALU, 6),
      rod(v3(0.2, 0, z), v3(0.2, 0.66, z), 0.02, 0.02, ALU, 6),
      rod(v3(-0.23, 0.66, z), v3(0.22, 0.66, z), 0.024, 0.024, ALU, 6),
    ]),
  ]);
  g.add(instances(table, solid, TABLES.map((t) => ({ x: t.x, y: GROUND, z: t.z }))));
  g.add(instances(chair, solid, seats().map((s) => ({ x: s.x, y: GROUND, z: s.z, ry: s.turn }))));
  // butter-yellow umbrellas
  for (const [r, a] of [[12.2, 0.8], [12.3, -0.82], [10.4, 1.2], [10.4, -1.22]]) {
    const [x, z] = at(FRONT + a, r);
    parts.push(...parasol(x, GROUND, z, 0xefc24c, { r: 1.6, pole: DARK }));
  }
  for (const [r, a] of [[9.6, 0.42], [9.6, 0.72], [9.6, -0.42], [9.6, -0.72]]) {
    const [x, z] = at(FRONT + a, r), turn = -(FRONT + a);
    parts.push(box(0.65, 0.5, 1.7, STONE, x, GROUND + 0.25, z, turn));
    for (const k of [-0.5, 0, 0.5]) bushes.push({ x: x + Math.sin(turn) * k, y: GROUND + 0.45, z: z + Math.cos(turn) * k, s: 0.6, ry: k * 5 + a });
  }
}

// finishing touches: frosted logo band on the glass, timber slat soffit, door canopy, pendants, menu board, planters
function finish(g, parts, bushes) {
  // a band of frosted dots on the lower glass, a nod to the brand's patterned glass
  const dots = canvasTexture(256, 64, (c) => {
    c.clearRect(0, 0, 256, 64);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 16; x++) {
      c.fillStyle = 'rgba(255,248,226,0.8)';
      c.beginPath(); c.arc(8 + x * 16 + (y % 2) * 8, 8 + y * 16, 3.4, 0, 7); c.fill();
    }
  });
  dots.wrapS = THREE.RepeatWrapping; dots.repeat.set(7, 1);
  g.add(new THREE.Mesh(strip(R + 0.015, FLOOR + 0.04, FLOOR + 0.92, FRONT + 0.34, FRONT + Math.PI * 2 - 0.34, 120), new THREE.MeshStandardMaterial({ map: dots, transparent: true, alphaTest: 0.3, roughness: 0.5, side: THREE.DoubleSide })));
  // warm timber slats under the eaves
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2, [x, z] = at(a, R + 0.78);
    parts.push(box(1.5, 0.05, 0.1, i % 2 ? WOOD : 0xc89458, x, 4.26, z, -a));
  }
  // a hedge crowning the back of the roof, behind the lettering
  for (let i = 0; i < 40; i++) {
    const a = FRONT + 0.9 + (i / 39) * (Math.PI * 2 - 1.8), [x, z] = at(a, R + 0.9);
    bushes.push({ x, y: 5.3, z, s: 0.55 + (i % 3) * 0.08, ry: i });
  }
  // door canopy with two hanging lamps
  const [cx, cz] = at(FRONT, R + 0.95);
  parts.push(box(1.7, 0.12, 3.8, CREAM, cx, 3.45, cz, -FRONT), box(0.08, 0.6, 3.9, GOLD, cx + Math.cos(FRONT) * 0.8, 3.15, cz + Math.sin(FRONT) * 0.8, -FRONT));
  const lamps = [];
  for (const k of [-1.2, 1.2]) {
    const [lx, lz] = at(FRONT + k / (R + 1), R + 1.4);
    lamps.push(new THREE.SphereGeometry(0.2, 14, 10).translate(lx, 3.05, lz));
    parts.push(cyl(0.015, 0.015, 0.4, DARK, lx, 3.3, lz, 6));
  }
  // pendants over the indoor tables
  for (const t of INDOOR) {
    parts.push(cyl(0.012, 0.012, 0.8, DARK, t.x, 3.7, t.z, 6));
    lamps.push(new THREE.SphereGeometry(0.17, 14, 10).translate(t.x, 3.22, t.z));
  }
  g.add(new THREE.Mesh(merge(lamps), warm));
  // after dark: warm pools on the floor inside, under the canopy and over the terrace
  const pools = INDOOR.map((t) => ({ x: t.x, y: FLOOR + 0.05, z: t.z, r: 3.2 }));
  pools.push({ x: X, y: FLOOR + 0.05, z: Z, r: 8 }, ...[0.3, 0.7, -0.3, -0.7].map((a) => { const [x, z] = at(FRONT + a, 11.5); return { x, y: GROUND + 0.03, z, r: 5 }; }));
  g.add(lightPools(pools, { power: 0.65, color: 0xffc27a }));
  // menu board, and tall planters flanking the steps
  const [mx, mz] = at(FRONT + 0.2, R + 3.1);
  parts.push(box(0.75, 1.05, 0.07, DARK, mx, GROUND + 0.55, mz, -FRONT + 0.5), box(0.62, 0.86, 0.02, 0xf4ecd8, mx + 0.035, GROUND + 0.58, mz + 0.02, -FRONT + 0.5));
  const blooms = [];
  for (const k of [-1, 1]) for (const r of [R + 1.4, R + 2.2]) {
    const [x, z] = at(FRONT + k * 0.34, r);
    parts.push(cyl(0.42, 0.34, 0.8, NAVY, x, 1.32, z, 18), cyl(0.44, 0.44, 0.08, GOLD, x, 1.74, z, 18));
    bushes.push({ x, y: 1.7, z, s: 0.9, ry: r + k });
    blooms.push({ x, y: 1.78, z, s: 1, ry: r });
  }
  g.add(instances(flowerClump(133, 0xf7f2ea), leafMaterial, blooms, false));
}

function guests(crowd) {
  const random = rng(149);
  let seed = 10600;
  const put = (x, y, z, ry, extra) => {
    const matrix = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
    crowd.add(lookFor(seed++, extra), () => ({ matrix, phase: seed }));
  };
  const sitting = { pose: 'sit', backpack: false, hat: null };
  for (const s of seats()) if (random() < 0.6) put(s.x, GROUND, s.z, s.turn + Math.PI / 2, sitting);
  for (const t of INDOOR) for (const s of [-0.68, 0.68]) if (random() < 0.45) put(t.x + s, FLOOR, t.z, s < 0 ? Math.PI / 2 : -Math.PI / 2, sitting);
  // two ordering at the counter
  for (const a of [FRONT - 0.2, FRONT + 0.25]) {
    const [x, z] = at(a, 2.9);
    put(x, FLOOR, z, Math.atan2(X - x, Z - z), { pose: 'stand' });
  }
}

export function katinat(crowd) {
  const g = new THREE.Group(), parts = [], bushes = [];
  plinth(parts);
  walls(g, parts);
  roof(g, parts);
  sign(g, parts);
  inside(parts, bushes);
  terrace(g, parts, bushes);
  finish(g, parts, bushes);
  g.add(instances(shrub(127, [0x4d8f2a, 0x93b83a]), leafMaterial, bushes));
  g.add(mesh(merge(parts)));
  guests(crowd);
  return g;
}
