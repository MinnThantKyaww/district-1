// Đình Thần An Khánh, the old village temple: a tiled gate with glazed dragons
// on its ridge, a carved screen wall behind two cloud-pruned pines, the pillared
// hall, side houses, hedges and the lotus ponds to the south.
// The hall's footprint is OpenStreetMap's, the rest follows the satellite view
// and photos on Google Maps. Local frame: -x is the front, facing the river.
import * as THREE from 'three';
import { riverSurface } from './riverWaves.js';
import { v3, box, cyl, ball, rod, paint, merge, mesh, instances, canvasTexture, rng } from './kit.js';
import { soft, orb } from './shape3d.js';
import { shrub, leafMaterial } from './plants.js';
import { lookFor } from './people.js';
import { surfaced } from './textures.js';
import { boostAtNight, glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { ridgeCrest } from './dragon.js';
import { columnFoot, pinePot, censer, screenWall, roundel, blinds, redGinger } from './shrinework.js';

const AT = { x: 132, z: 480.7, ry: -0.21 };
const at = (x, z) => [AT.x + x * Math.cos(AT.ry) + z * Math.sin(AT.ry), AT.z - x * Math.sin(AT.ry) + z * Math.cos(AT.ry)];

const WOOD = 0x6e2a1a, DEEP = 0x45190f, STONE = 0xb7b1a4, GOLD = 0xe0a93c, RIDGE = 0x3d3430, GROUND = 0.34;
const random = rng(127);

const tiles = canvasTexture(256, 256, (c) => {
  c.fillStyle = '#7e2a18';
  c.fillRect(0, 0, 256, 256);
  for (let col = 0; col < 8; col++) {
    for (let row = 0; row < 8; row++) {
      const g = c.createLinearGradient(col * 32, 0, col * 32 + 32, 0);
      g.addColorStop(0, '#8c2f1a');
      g.addColorStop(0.45, ['#d0603a', '#c4532f', '#b94a2a'][(col + row * 3) % 3]);
      g.addColorStop(1, '#7a2716');
      c.fillStyle = g;
      c.beginPath();
      c.roundRect(col * 32 + 4, row * 32 - 2, 24, 34, [0, 0, 12, 12]);
      c.fill();
    }
  }
});
// the same drawing also raises the tiles, so each one catches the light
const tileMat = new THREE.MeshStandardMaterial({ map: tiles, bumpMap: tiles, bumpScale: 11, roughness: 0.42, side: THREE.DoubleSide });
const gilt = boostAtNight(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.7, emissive: 0x3a2500 }), 1, 1.1); // gilded ridge and dragons glow a little after dark

// a tiled hip roof: slopes that dip in the middle and flick up at the corners.
// w along z (across the front), d along x, ridge length r along z
function roof(out, x, y, z, w, d, h, r, lift = 0.9) {
  const point = (side, u, t) => {
    const halfW = w / 2 + (r / 2 - w / 2) * t, halfD = (d / 2) * (1 - t) + 0.12;
    const up = h * (0.35 * t + 0.65 * t * t) + lift * Math.abs(u) ** 5 * (1 - t) ** 2;
    const flare = 1 + 0.05 * Math.abs(u) ** 6 * (1 - t);
    if (side < 2) return v3(x + (side ? 1 : -1) * halfD * flare, y + up, z + u * halfW * flare);
    return v3(x + u * halfD * flare, y + up, z + (side === 3 ? 1 : -1) * halfW * flare);
  };
  const NU = 18, NT = 8;
  for (let side = 0; side < 4; side++) {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= NT; j++) {
      for (let i = 0; i <= NU; i++) {
        const u = (i / NU) * 2 - 1, p = point(side, u, j / NT);
        pos.push(p.x, p.y, p.z);
        uv.push((side < 2 ? p.z : p.x) / 2.4, ((j / NT) * Math.hypot(h, d / 2)) / 2.4);
        if (i && j) {
          const a = j * (NU + 1) + i;
          idx.push(a - NU - 2, a - NU - 1, a, a - NU - 2, a, a - 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, tileMat);
    m.castShadow = m.receiveShadow = true;
    out.group.add(m);
    // the edge board under the eaves, with a thin green trim
    for (let i = 0; i < NU; i++) {
      const a = point(side, (i / NU) * 2 - 1, 0), b = point(side, ((i + 1) / NU) * 2 - 1, 0);
      out.parts.push(rod(a, b, 0.1, 0.1, 0x2f6b57, 6), rod(a.clone().setY(a.y - 0.2), b.clone().setY(b.y - 0.2), 0.09, 0.09, DEEP, 6));
    }
  }
  // hip ridges ending in an upturned curl, and the main ridge
  for (const [side, u] of [[0, -1], [0, 1], [1, -1], [1, 1]]) {
    let from = point(side, u, 1);
    for (let j = NT - 1; j >= 0; j--) {
      const to = point(side, u, j / NT);
      out.parts.push(rod(from, to, 0.16, 0.16, RIDGE, 8));
      from = to;
    }
    const dir = v3(Math.sign(from.x - x), 0, Math.sign(from.z - z)).multiplyScalar(0.34);
    const a = from.clone().add(dir).setY(from.y + 0.35), b = a.clone().add(dir.multiplyScalar(0.4)).setY(a.y + 0.55);
    out.parts.push(rod(from, a, 0.16, 0.1, RIDGE, 8), rod(a, b, 0.1, 0.02, RIDGE, 8), orb(0.14, 0.14, 0.14, GOLD, a.x, a.y, a.z, 8));
  }
  out.parts.push(box(0.5, 0.45, r + 0.4, RIDGE, x, y + h + 0.12, z), box(0.56, 0.12, r + 0.5, STONE, x, y + h + 0.4, z));
}

// `floor` is how high above the court the stone floor under it lies
function column(out, x, z, height, r = 0.26, floor = 0.27) {
  columnFoot(out, x, GROUND + floor, z, r);
  out.parts.push(cyl(r * 0.92, r, height, WOOD, x, GROUND + 0.5 + height / 2, z, 16), box(r * 3, 0.22, r * 3, DEEP, x, GROUND + 0.55 + height, z));
}

// a wooden door of upright bars with a gold medallion, facing -x
function lattice(out, x, z, w, h) {
  out.parts.push(box(0.1, h, w, DEEP, x + 0.12, GROUND + h / 2, z));
  for (let dz = -w / 2 + 0.12; dz <= w / 2 - 0.1; dz += 0.22) out.parts.push(box(0.08, h * 0.56, 0.08, WOOD, x, GROUND + h * 0.68, z + dz));
  for (const y of [0.08, 0.4, 0.97]) out.parts.push(box(0.14, 0.16, w, WOOD, x, GROUND + h * y, z));
  for (const dz of [-w / 2, 0, w / 2]) out.parts.push(box(0.16, h, 0.12, WOOD, x, GROUND + h / 2, z + dz));
  // carved panels low down, with a gilt roundel on each leaf
  for (const side of [-0.25, 0.25]) {
    for (const [dy, dh] of [[0.25, 0.22]]) {
      out.parts.push(box(0.05, h * dh, w * 0.34, WOOD, x - 0.01, GROUND + h * dy, z + side * w));
      out.parts.push(box(0.04, h * dh * 0.72, w * 0.25, DEEP, x - 0.035, GROUND + h * dy, z + side * w));
    }
    if (w > 1.2) roundel(out, x - 0.08, GROUND + h * 0.25, z + side * w);
  }
}

// painted boards facing -x
function board(out, x, y, z, w, h, text, bg, ink, upright = false) {
  const px = upright ? [128, Math.round((128 * h) / w)] : [1024, Math.round((1024 * h) / w)];
  const map = canvasTexture(px[0], px[1], (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, ...px);
    c.strokeStyle = ink;
    c.lineWidth = 7;
    c.strokeRect(8, 8, px[0] - 16, px[1] - 16);
    c.fillStyle = ink;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    if (upright) {
      const letters = [...text], step = (px[1] - 40) / letters.length;
      c.font = `700 ${Math.min(80, step * 0.8)}px serif`;
      letters.forEach((l, i) => c.fillText(l, px[0] / 2, 20 + step * (i + 0.5)));
    } else {
      c.font = `700 ${px[1] * 0.48}px "Times New Roman", serif`;
      c.fillText(text, px[0] / 2, px[1] * 0.6, px[0] - 60);
    }
  }, { repeat: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.4, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.14 }));
  boostAtNight(m.material, 0.14, 0.95); // the name boards are lit after dark, gold letters on red
  m.position.set(x, y, z);
  m.rotation.y = -Math.PI / 2;
  out.group.add(m);
}

function gate(out) {
  const x = -27;
  out.parts.push(box(5.2, 0.35, 15.6, STONE, x, GROUND + 0.1, 0), box(6.2, 0.18, 6, STONE, x, GROUND, 0));
  for (const z of [-2.7, 2.7]) for (const dx of [-1.4, 1.4]) column(out, x + dx, z, 4.7);
  for (const z of [-7, 7]) for (const dx of [-1.2, 1.2]) column(out, x + dx, z, 3.0, 0.22);
  for (const z of [-4.85, 4.85]) {
    lattice(out, x - 0.2, z, 3.7, 3.1);
    out.parts.push(box(0.4, 0.7, 4.5, DEEP, x - 0.1, GROUND + 3.5, z));
    roof(out, x, 4.5, z * 1.07, 5.6, 4.4, 1.5, 2.4, 0.8);
  }
  // the middle bay stands open, its doors folded back
  for (const z of [-2.1, 2.1]) lattice(out, x + 0.9, z, 0.9, 4.2);
  out.parts.push(box(2.8, 0.5, 5.8, DEEP, x, GROUND + 4.55, 0), box(0.2, 0.95, 5.4, WOOD, x - 2.35, GROUND + 4.9, 0));
  board(out, x - 2.47, GROUND + 4.9, 0, 5, 0.82, 'ĐÌNH THẦN AN KHÁNH', '#4a1c0e', '#ffcf5e');
  roof(out, x, 5.75, 0, 8, 5, 1.25, 5.2);
  out.parts.push(box(1.6, 1.0, 4.4, WOOD, x, 7.35, 0));
  roof(out, x, 7.7, 0, 7.8, 3.8, 1.6, 5.8);
  out.group.add(ridgeCrest(x, 9.76, 0, 0.8, 6));
  for (const [z, line] of [[-2.7, '國泰民安合境康'], [2.7, '風調雨順萬物豐']]) board(out, x - 1.72, GROUND + 2.55, z, 0.46, 3.5, line, '#a81d12', '#ffd36a', true);
}

// pine trimmed into clouds, in a glazed pot
function bonsai(out, x, z, s = 1) {
  const y = GROUND;
  pinePot(out, x, y, z, s);
  out.parts.push(rod(v3(x, y + s, z), v3(x + 0.15 * s, y + 4.1 * s, z), 0.14 * s, 0.05 * s, 0x5a4030, 8));
  for (let k = 0; k < 6; k++) {
    const r = (1.05 - k * 0.13) * s, a = k * 2.4, px = x + Math.cos(a) * 0.35 * s, pz = z + Math.sin(a) * 0.35 * s, py = y + (1.55 + k * 0.52) * s;
    out.leaves.push({ x: px, y: py - 0.2, z: pz, s: r * 1.15, sy: 0.38, ry: a });
    for (let i = 0; i < 7; i++) out.leaves.push({ x: px + Math.cos(a + i * 0.9) * r * 0.45, y: py - 0.18, z: pz + Math.sin(a + i * 0.9) * r * 0.45, s: r * 0.7, sy: 0.45, ry: a + i });
  }
}

function hall(out) {
  // stone floor, three steps up from the court
  out.parts.push(box(34.4, 0.5, 22.6, STONE, 0, GROUND + 0.15, 0));
  for (let k = 0; k < 3; k++) out.parts.push(box(0.55, 0.14, 9, 0xc9c3b6, -17.4 - k * 0.5, GROUND + 0.32 - k * 0.13, 0));
  // walls set back behind a row of columns
  out.parts.push(box(26, 4.2, 17, 0x8a3a24, 2, GROUND + 2.5, 0));
  for (let z = -9.2; z <= 9.21; z += 3.68) { column(out, -15, z, 4.1, 0.3, 0.4); column(out, -11.4, z, 4.4, 0.28, 0.4); }
  for (let x = -6; x <= 14; x += 5) for (const z of [-9.6, 9.6]) column(out, x, z, 4.1, 0.26, 0.4);
  for (const z of [-6.4, -2.9, 0, 2.9, 6.4]) lattice(out, -11.15, z, z === 0 ? 2.6 : 2.8, 3.9);
  for (let z = -7; z <= 7; z += 2.8) for (const x of [15.1]) out.parts.push(box(0.16, 1.7, 1.4, DEEP, x, GROUND + 2.6, z));
  out.parts.push(box(0.35, 0.8, 19.4, DEEP, -15, GROUND + 4.9, 0));
  board(out, -15.22, GROUND + 4.9, 0, 6, 0.7, '安 慶 神 亭', '#8e1a10', '#ffcf5e');
  for (const [z, line] of [[-1.85, '神恩浩蕩鄉民樂'], [1.85, '聖德巍峨社稷安']]) board(out, -15.38, GROUND + 2.4, z, 0.42, 3.2, line, '#a81d12', '#ffd36a', true);
  roof(out, 0, 5.5, 0, 26, 37, 3.2, 17, 1.1);
  out.parts.push(box(15, 1.1, 14, 0x8a3a24, 1, 8.3, 0));
  roof(out, 1, 8.8, 0, 18, 18, 3.0, 11, 1.0);
  out.group.add(ridgeCrest(1, 12.26, 0, 1.5, 11.2));
  // lanterns under the eaves
  for (let z = -7.4; z <= 7.4; z += 3.68) out.lamps.push(orb(0.34, 0.42, 0.34, 0xff5a30, -15.6, 4.35, z, 14));
}

function sideHouse(out, x, z, w, d) {
  out.parts.push(box(d, 0.3, w, STONE, x, GROUND + 0.1, z), box(d * 0.74, 3, w * 0.78, 0xe3c489, x, GROUND + 1.7, z));
  for (const dz of [-0.4, -0.14, 0.14, 0.4]) column(out, x - d * 0.45, z + dz * w, 2.7, 0.18, 0.25);
  for (const dz of [-0.24, 0.24]) lattice(out, x - d * 0.38, z + dz * w, 1.6, 2.6);
  roof(out, x, 3.5, z, w * 1.1, d * 1.2, 1.9, w * 0.55, 0.65);
  blinds(out, x - d * 0.52, 3.28, z, w * 0.86, 1.5);
}

function court(out) {
  // granite paving, hedges, clipped columns of fig, an incense urn and flags
  out.parts.push(box(34, 0.32, 34, 0x8f8a82, -35, GROUND - 0.21, 0), box(66, 0.08, 50, 0xa39d92, 12, GROUND - 0.12, 1));
  for (let x = -52; x <= -18; x += 2.8) out.parts.push(box(0.06, 0.02, 34, 0x77736c, x, GROUND - 0.045, 0));
  for (let z = -17; z <= 17; z += 2.8) out.parts.push(box(34, 0.02, 0.06, 0x77736c, -35, GROUND - 0.044, z));
  // Two broad granite treads between the approach lawn and courtyard.
  for (let i = 0; i < 2; i++) {
    const rise = (i + 1) * 0.096;
    out.parts.push(box(0.52, rise + 0.04, 6.4, 0xbdb5a7, -52.77 + 0.51 * i, rise / 2 - 0.02, 0));
  }
  const hedge = (x0, z0, x1, z1) => {
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.85);
    for (let i = 0; i <= n; i++) out.leaves.push({ x: x0 + ((x1 - x0) * i) / n, y: GROUND - 0.1, z: z0 + ((z1 - z0) * i) / n, s: 1.05, ry: i });
    out.parts.push(box(Math.max(0.8, Math.abs(x1 - x0)), 0.75, Math.max(0.8, Math.abs(z1 - z0)), 0x376f27, (x0 + x1) / 2, GROUND + 0.35, (z0 + z1) / 2));
  };
  hedge(-21, -25, 44, -25);
  hedge(-21, 27, 44, 27);
  hedge(44, -25, 44, -4);
  hedge(44, 10, 44, 27);
  hedge(-23, -23, -23, -9.5);
  hedge(-23, 9.5, -23, 25);
  for (const [x, z] of [[-25, 12], [-25, -12], [-19.5, 24]]) {
    out.parts.push(cyl(0.22, 0.3, 1.2, 0x5a4030, x, GROUND + 0.6, z, 8));
    for (let k = 0; k < 7; k++) out.leaves.push({ x, y: GROUND + 0.7 + k * 0.7, z, s: 2.1 - Math.abs(k - 2.5) * 0.22, ry: k * 2 });
  }
  censer(out, -21.2, GROUND, 0, random);
  const ginger = [];
  for (const side of [-1, 1]) {
    out.parts.push(box(1.5, 0.26, 5.4, STONE, -19.1, GROUND + 0.05, side * 12.4));
    out.smooth.push(box(1.28, 0.06, 5.18, 0x4a3524, -19.1, GROUND + 0.19, side * 12.4));
    for (let i = 0; i < 13; i++) ginger.push({ x: -19.1 + (i % 2 ? 0.28 : -0.24), y: GROUND + 0.2, z: side * (10.1 + i * 0.38), s: random.range(0.85, 1.2), ry: random() * 6 });
    for (let i = 0; i < 6; i++) out.leaves.push({ x: -19.1, y: GROUND + 0.05, z: side * (10.2 + i * 0.9), s: 0.8, ry: i });
  }
  out.group.add(instances(redGinger(random), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }), ginger));
  // five-colour festival flags and the national flag
  const colors = [0xd9261c, 0xf2c230, 0x2f8f4a, 0x2763b8, 0xf1efe8];
  for (const side of [-1, 1]) {
    colors.forEach((col, i) => {
      const z = side * (10.6 + i * 1.5), x = -25.2 - (i % 2) * 0.3;
      out.parts.push(cyl(0.05, 0.06, 4.6, 0x8a6a3a, x, GROUND + 2.3, z, 8), box(0.06, 1.1, 1.0, col, x, GROUND + 4, z + 0.52), box(0.08, 0.14, 1.1, i === 1 ? 0xd9261c : 0xf2c230, x, GROUND + 3.38, z + 0.52));
    });
  }
  out.parts.push(cyl(0.09, 0.12, 10, 0xd9dde0, -36, GROUND + 5, -13, 10), box(0.06, 1.8, 2.7, 0xda251d, -36, GROUND + 9, -11.6), ball(0.14, GOLD, -36, GROUND + 10.1, -13));
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.206 : 0.54;
    if (!i) star.moveTo(0, r);
    else star.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  star.closePath();
  for (const side of [-1, 1]) out.gold.push(paint(new THREE.ShapeGeometry(star)
    .rotateY(side * Math.PI / 2).translate(-36 + side * 0.035, GROUND + 9, -11.6), 0xffd500));
}

// pads and pink blooms on the two ponds south of the temple
function lotus(g) {
  const pads = [], blooms = [], stalks = [], water = [], bank = [];
  for (const [x0, x1] of [[117, 139], [143, 166]]) {
    water.push(box(x1 - x0, 0.12, 34, 0x3f6b52, (x0 + x1) / 2, 0.1, 533)); // 34 m long: the ponds used to run over the service road at z 555
    for (const x of [x0 - 0.6, x1 + 0.6]) bank.push(box(1.2, 0.5, 35, 0x9a8a68, x, 0.2, 533));
    for (const z of [515.4, 550.6]) bank.push(box(x1 - x0 + 2.4, 0.5, 1.2, 0x9a8a68, (x0 + x1) / 2, 0.2, z));
    for (let i = 0; i < 520; i++) {
      const x = random.range(x0 + 0.7, x1 - 0.7), z = random.range(516.8, 549.2), high = random() < 0.45 ? random.range(0.25, 0.85) : 0;
      pads.push({ x, y: 0.2 + high, z, s: random.range(0.6, 1.35), ry: random() * 6, color: random.pick([0x5f9c58, 0x74ae60, 0x4c8a50, 0x86b866]) });
      if (high) stalks.push({ x, y: 0.15, z, sy: high });
      if (random() < 0.13) blooms.push({ x: x + 0.4, y: 0.35 + random.range(0, 0.9), z: z + 0.3, s: random.range(0.8, 1.2), ry: random() * 6 });
    }
  }
  const pad = new THREE.CircleGeometry(0.55, 14, 0.25, Math.PI * 2 - 0.5).rotateX(-Math.PI / 2);
  const p = pad.attributes.position;
  for (let i = 1; i < p.count; i++) p.setY(i, 0.09);
  pad.computeVertexNormals();
  g.add(instances(pad, new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide }), pads, false));
  const petal = (a, lean, r) => paint(new THREE.SphereGeometry(1, 7, 5).scale(0.07, r, 0.025).translate(0, r, 0.05).rotateX(lean).rotateY(a), lean > 0.5 ? 0xf27aa8 : 0xffb3cd);
  const flower = merge([
    ...Array.from({ length: 7 }, (_, i) => petal((i / 7) * Math.PI * 2, 0.85, 0.19)),
    ...Array.from({ length: 5 }, (_, i) => petal((i / 5) * Math.PI * 2 + 0.4, 0.3, 0.17)),
    cyl(0.06, 0.04, 0.09, 0xf2d03a, 0, 0.1, 0, 8),
  ]);
  g.add(instances(flower, boostAtNight(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, emissive: 0x2a0c16 }), 1, 0.6), blooms, false));
  // night: the lotus ponds glow. a cyan wash lies on the water, and
  // floating lotus lanterns (pink and amber) drift among the leaves, each with a small halo
  const lanterns = [], glowSpots = [], lights = [];
  for (const [x0, x1] of [[117, 139], [143, 166]]) {
    const cx = (x0 + x1) / 2;
    glowSpots.push({ x: cx, y: 0.3, z: 533, r: 32, halo: 0 });
    for (let i = 0; i < 16; i++) { const lx = random.range(x0 + 1.5, x1 - 1.5), lz = random.range(518, 548); lanterns.push(orb(0.22, 0.26, 0.22, i % 3 ? 0xff8ac0 : 0xffc060, lx, 0.5, lz, 10)); lights.push({ x: lx, y: 0.3, z: lz, r: 3.4, hy: 0.55, halo: 0.75 }); }
  }
  g.add(new THREE.Mesh(merge(lanterns), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffb070, emissiveIntensity: 0.2 }), 0xffb070, 3.2)));
  g.add(lightPools(glowSpots, { power: 0.45, color: 0x6fd8ff }), lightPools(lights, { power: 0.4, color: 0xffa8c8 }));
  g.add(instances(new THREE.CylinderGeometry(0.018, 0.018, 1, 5).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x4f8a3c }), stalks, false));
  g.add(mesh(merge(bank)), mesh(merge(water), riverSurface(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18 }))));
}

export function temple(crowd) {
  const group = new THREE.Group();
  group.position.set(AT.x, 0, AT.z);
  group.rotation.y = AT.ry;
  const out = { group, parts: [], smooth: [], gold: [], leaves: [], lamps: [] };
  gate(out);
  screenWall(out, -31.5, GROUND);
  for (const z of [-4.6, 4.6]) bonsai(out, -31.5, z);
  for (const z of [-8, 8]) bonsai(out, -18.6, z, 0.85);
  hall(out);
  for (const [x, z, w, d] of [[-10.8, -17.8, 11, 7.4], [16.9, -17.4, 13, 7], [-11, 20, 12, 7.4], [17.7, 20.8, 13, 7.4], [38, 3, 11, 7]]) sideHouse(out, x, z, w, d);
  // Keep the courtyard separate so the gameplay floor check can use its paving.
  const paving = [];
  court({ ...out, parts: paving });

  const flat = (list) => merge(list.map((g) => {
    const f = g.index ? g.toNonIndexed() : g;
    f.deleteAttribute('uv');
    return f;
  }));
  const weathered = surfaced(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }), 'old');
  const dressed = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46 });
  // the buildings are floodlit from the court after dark: each part shows its own colour (red lacquer, stone, roof tile), strongest low down, fading to the ridge
  const floodlit = boostAtNight(surfaced(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, emissive: 0xffc890 }), 'old'), 0, 1.15);
  const surface = floodlit.onBeforeCompile;
  floodlit.onBeforeCompile = (shader, renderer) => { surface(shader, renderer); shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= diffuseColor.rgb * mix(1.0, 0.45, smoothstep(2.0, 12.0, vSurf.y));'); };
  floodlit.customProgramCacheKey = () => 'temple-floodlit';
  group.add(mesh(flat(paving), weathered), mesh(flat(out.parts), floodlit), mesh(flat(out.smooth), dressed), mesh(flat(out.gold), gilt));
  group.add(new THREE.Mesh(flat(out.lamps), boostAtNight(new THREE.MeshStandardMaterial({ color: 0xff6a3a, emissive: 0xff3a10, emissiveIntensity: 0.6 }), 0.6, 2.2)));
  // night light, all local to the temple: red halos at the hall lanterns, floodlit boards and facades, a warm glow over the court
  const lanterns = [];
  for (let z = -7.4; z <= 7.4; z += 3.68) lanterns.push({ x: -15.6, y: 0.4, z, r: 4.2, hy: 4.35, halo: 1.5 });
  group.add(lightPools(lanterns, { power: 0.5, color: 0xff5a30 }));
  group.add(lightPools([
    { x: -29.5, y: 0.45, z: 0, r: 12, hy: 5.3, halo: 3.2 },            // below the gate board
    { x: -17.5, y: 0.45, z: -5, r: 9, hy: 5.2, halo: 2.4 }, { x: -17.5, y: 0.45, z: 5, r: 9, hy: 5.2, halo: 2.4 }, // the hall's name board
    { x: -34, y: 0.4, z: 0, r: 20, halo: 0 }, { x: -24, y: 0.4, z: -9, r: 12, halo: 0 }, { x: -24, y: 0.4, z: 9, r: 12, halo: 0 }, // the court
  ], { power: 0.6, color: 0xffb870 }));
  // two warm uplights at the foot of each name board, throwing light up the face of the gate and hall
  const spots = [[-28.4, -2.4], [-28.4, 2.4], [-16.2, -2], [-16.2, 2]].map(([x, z]) => box(0.4, 0.22, 0.4, 0xffe2a6, x, GROUND + 0.18, z));
  group.add(new THREE.Mesh(merge(spots), boostAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd27a, emissiveIntensity: 0.3 }), 0.3, 3)));
  group.add(instances(shrub(101, [0x3c8426, 0x56a230]), leafMaterial, out.leaves));

  const world = new THREE.Group();
  world.add(group);
  lotus(world);

  // a few visitors in the court
  let seed = 10300;
  for (const [x, z, face] of [[-37, 3, 1.4], [-36.4, 4.2, 1.7], [-34, -7, 1.2], [-22, 3.4, 1.9], [-21, -2.6, 1.3], [-18.5, 1.6, 1.57], [-42, -4, 0.8], [-29, 8, 2.4]]) {
    const [wx, wz] = at(x, z);
    const matrix = new THREE.Matrix4().makeRotationY(AT.ry + face).setPosition(wx, GROUND - 0.05, wz);
    crowd.add(lookFor(seed++, { pose: seed % 3 ? 'stand' : 'phone', backpack: false }), () => ({ matrix, phase: seed }));
  }
  return world;
}
