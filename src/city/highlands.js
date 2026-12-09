// Highlands Coffee Thu Thiem Park: the round glass café on the Riverstage plaza,
// with its thick lit roof, sign and street tables. Position and size from the
// satellite view, looks from photos on Google Maps. The sign is drawn by us, a
// simple likeness of the real one.
import { parasol, furled } from './parasol.js';
import * as THREE from 'three';
import { v3, box, cyl, rod, merge, mesh, solid, instances, canvasTexture, paint, rng } from './kit.js';
import { soft } from './shape3d.js';
import { shrub, leafMaterial } from './plants.js';
import { lookFor } from './people.js';

const X = 171, Z = 348, RX = 7, RZ = 8.5, FLOOR = 0.4;
const OVER = 1.3;   // how far the roof reaches past the glass

const CREAM = 0xf1e4cc, BROWN = 0x6e3f27, RED = 0xb22830, DARK = 0x24262b, WOOD = 0xa8713f;

const glass = new THREE.MeshStandardMaterial({ color: 0xbfe0ea, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
const glow = (color, emissive, strength) => new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: strength, side: THREE.DoubleSide });
const warm = glow(0xffe0a8, 0xffab45, 1);
const amber = glow(0xf08a3c, 0xd9601c, 0.55);

// a point on the café's oval: angle a, pushed `out` metres past the glass
const at = (a, out = 0) => [X + Math.cos(a) * (RX + out), Z + Math.sin(a) * (RZ + out)];
// the way a flat sign must turn to lie against the oval there
const facing = (a, out) => Math.atan2(Math.cos(a) / (RX + out), Math.sin(a) / (RZ + out));

// a smooth upright strip round part of the oval; u runs from a0 to a1
function strip(out, y0, y1, a0 = 0, a1 = Math.PI * 2, n = 96) {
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

const printed = (map, strength = 0.5) => new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: strength, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });

function badge() {
  return canvasTexture(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    const disc = (r, color) => { c.fillStyle = color; c.beginPath(); c.arc(128, 128, r, 0, Math.PI * 2); c.fill(); };
    disc(126, '#ffffff');
    disc(116, '#b22830');
    c.strokeStyle = '#fff';
    c.fillStyle = '#fff';
    c.lineWidth = 5;
    c.beginPath(); c.arc(128, 128, 62, 0, Math.PI * 2); c.stroke();
    c.lineWidth = 11;
    c.lineCap = 'round';
    for (const k of [-1, 0, 1]) {
      c.beginPath(); c.moveTo(88, 132 + k * 20); c.bezierCurveTo(112, 96 + k * 20, 144, 164 + k * 20, 170, 122 + k * 20); c.stroke();
    }
    c.font = '800 30px Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const round = (text, from, step, flip) => [...text].forEach((ch, i) => {
      const a = from + i * step;
      c.save();
      c.translate(128 + Math.cos(a) * 89, 128 + Math.sin(a) * 89);
      c.rotate(a + (flip ? -Math.PI / 2 : Math.PI / 2));
      c.fillText(ch, 0, 0);
      c.restore();
    });
    round('HIGHLANDS', -Math.PI / 2 - 4 * 0.27, 0.27, false);
    round('COFFEE', Math.PI / 2 + 2.5 * 0.27, -0.27, true);
  }, { repeat: false });
}

// the big red ribbon rosette beside the sign
function rosette(parts, a) {
  const ry = facing(a, OVER), [x, z] = at(a, OVER + 0.32);
  const local = [];
  const disc = (r, d, color, px, py, pz) => local.push(paint(new THREE.CylinderGeometry(r, r, d, 28).rotateX(Math.PI / 2).translate(px, py, pz), color));
  for (let i = 0; i < 16; i++) {
    const t = (i / 16) * Math.PI * 2;
    disc(0.3, 0.1, i % 2 ? RED : 0xc93a3c, Math.cos(t) * 0.95, Math.sin(t) * 0.95, 0);
  }
  disc(1, 0.16, RED, 0, 0, 0.02);
  disc(0.68, 0.18, CREAM, 0, 0, 0.04);
  disc(0.54, 0.2, RED, 0, 0, 0.06);
  for (const s of [-1, 1]) local.push(box(0.55, 1.7, 0.08, RED, s * 0.62, -1.65, -0.02, 0, 0, s * 0.28));
  local.push(box(0.12, 0.7, 0.04, CREAM, -0.14, 0, 0.18), box(0.12, 0.7, 0.04, CREAM, 0.16, 0, 0.18, 0, 0, 0.5), box(0.42, 0.1, 0.04, CREAM, 0, 0, 0.18));
  parts.push(merge(local).rotateY(ry).translate(x, 4.55, z));
}

function roof(g, parts) {
  const R = RX + OVER;
  const shape = [[0, 3.85], [R - 0.4, 3.85], [R - 0.06, 4.0], [R, 4.6], [R - 0.04, 5.22], [R - 0.35, 5.46], [R - 1.5, 5.5], [0, 5.5]];
  const slab = new THREE.LatheGeometry(shape.map(([r, y]) => new THREE.Vector2(r, y)), 96).scale(1, 1, (RZ + OVER) / R).translate(X, 0, Z);
  g.add(mesh(paint(slab, CREAM)));
  // lit lines and a coffee-brown stripe round the edge
  g.add(new THREE.Mesh(merge([strip(OVER + 0.03, 3.98, 4.08), strip(OVER + 0.06, 5.2, 5.28)]), warm));
  g.add(new THREE.Mesh(strip(OVER + 0.045, 4.12, 4.3), amber));
  g.add(new THREE.Mesh(strip(OVER + 0.045, 4.98, 5.14), new THREE.MeshStandardMaterial({ color: BROWN, side: THREE.DoubleSide })));
  // flat top with a raised inner rim
  const top = new THREE.CylinderGeometry(1, 1, 0.26, 64).scale(RX - 0.9, 1, RZ - 0.9).translate(X, 5.6, Z);
  const middle = new THREE.CylinderGeometry(1, 1, 0.3, 64).scale(RX - 1.25, 1, RZ - 1.25).translate(X, 5.62, Z);
  parts.push(paint(top, 0xf7f2e6), paint(middle, 0xcfc5b2), box(2.2, 0.7, 1.6, 0xb9bcbf, X + 1.5, 6.1, Z + 2), box(1.4, 0.5, 1.4, 0x9ea2a6, X - 1, 6, Z - 3));
}

function inside(g, parts) {
  const lit = [];
  // curls of light across the ceiling
  for (const k of [0.8, 0.55, 0.3]) {
    const curl = new THREE.TorusGeometry(1, 0.012, 6, 80, Math.PI * (1.1 + k)).rotateX(Math.PI / 2).rotateY(k * 5).scale(RX * k, 3, RZ * k).translate(X, 3.82, Z);
    lit.push(curl);
  }
  g.add(new THREE.Mesh(merge(lit), warm));
  // the orange back wall, counter and red menu screens
  g.add(new THREE.Mesh(strip(-2.2, FLOOR, 3.85, -1.15, 1.15, 40), amber));
  const counter = new THREE.MeshStandardMaterial({ color: 0x8a4a28, roughness: 0.6, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(strip(-3.4, FLOOR, 1.45, -1, 1, 40), counter));
  for (let a = -0.95; a <= 0.96; a += 0.19) {
    const [x, z] = at(a, -3.4);
    parts.push(box(0.5, 0.08, 1.05, CREAM, x, 1.5, z, -a), box(0.22, 0.34, 0.22, DARK, x, 1.7, z, -a));
  }
  const menu = canvasTexture(256, 160, (c) => {
    c.fillStyle = '#a5171f';
    c.fillRect(0, 0, 256, 160);
    c.fillStyle = '#fff';
    c.fillRect(14, 12, 130, 14);
    for (let y = 44; y < 150; y += 20) { c.fillRect(14, y, 140, 7); c.fillRect(206, y, 34, 7); }
  }, { repeat: false });
  for (const a of [-0.5, 0, 0.5]) {
    const [x, z] = at(a, -2.35);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.2), printed(menu, 0.75));
    screen.position.set(x, 2.8, z);
    screen.rotation.y = facing(a, -2.35) + Math.PI;
    g.add(screen);
  }
}

// small round tables inside, and shelves of coffee bags on the back wall
const INDOOR = [[2.3, -3.6], [2.9, -0.2], [2.2, 3.4], [4.9, -1.9], [4.8, 1.6]].map(([w, s]) => ({ x: X - RX + w, z: Z + s }));
function furniture(parts) {
  for (const t of INDOOR) {
    parts.push(cyl(0.46, 0.46, 0.05, 0xe9dcc4, t.x, FLOOR + 0.74, t.z, 24), cyl(0.04, 0.04, 0.72, DARK, t.x, FLOOR + 0.37, t.z, 10));
    for (const s of [-0.7, 0.7]) parts.push(cyl(0.22, 0.22, 0.09, 0xb5652c, t.x + s, FLOOR + 0.46, t.z, 18), cyl(0.04, 0.04, 0.44, DARK, t.x + s, FLOOR + 0.22, t.z, 8));
  }
  for (const a of [-0.9, -0.7, 0.7, 0.9]) {
    const [x, z] = at(a, -2.35);
    for (const y of [1.9, 2.5]) {
      parts.push(box(0.3, 0.05, 1.3, WOOD, x, y, z, -a));
      for (const k of [-0.4, 0, 0.4]) parts.push(box(0.2, 0.34, 0.24, k ? RED : CREAM, x + Math.sin(-a) * k, y + 0.2, z + Math.cos(a) * k, -a));
    }
  }
}

function shell(g, parts) {
  const pale = new THREE.CylinderGeometry(1, 1, 0.12, 80).scale(RX + OVER, 1, RZ + OVER).translate(X, FLOOR - 0.05, Z);
  parts.push(paint(pale, 0xd8cdb8));
  g.add(new THREE.Mesh(strip(0, FLOOR, 3.85), glass));
  const door = (a) => Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < 0.2;
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2, [x, z] = at(a, 0.02);
    if (!door(a)) parts.push(box(0.09, 3.45, 0.09, DARK, x, 2.12, z, -a));
  }
  for (let i = 0; i < 100; i++) {
    const a = ((i + 0.5) / 100) * Math.PI * 2, [x, z] = at(a, 0.02);
    const [x1, z1] = at(a - 0.0315, 0.02), [x2, z2] = at(a + 0.0315, 0.02);
    const long = Math.hypot(x2 - x1, z2 - z1) + 0.02, turn = Math.atan2(-(z2 - z1), x2 - x1);
    parts.push(box(long, 0.12, 0.12, DARK, x, 2.85, z, turn));
    if (!door(a)) parts.push(box(long, 0.22, 0.14, DARK, x, FLOOR + 0.11, z, turn));
  }
  // the doorway
  for (const s of [-0.2, -0.002, 0.2]) {
    const [x, z] = at(Math.PI + s, 0.05);
    parts.push(box(0.16, 2.55, 0.16, BROWN, x, FLOOR + 1.27, z, -s));
  }
}

function sign(g, parts) {
  const name = canvasTexture(1024, 192, (c) => {
    c.clearRect(0, 0, 1024, 192);
    c.fillStyle = '#6e3f27';
    c.beginPath(); c.roundRect(0, 8, 1024, 176, 30); c.fill();
    c.fillStyle = '#fff';
    c.font = '800 132px "Helvetica Neue", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('HIGHLANDS', 512, 100, 950);
  }, { repeat: false });
  // angles run backwards so the name reads left to right from the plaza
  g.add(new THREE.Mesh(strip(OVER + 0.14, 4.32, 5.4, Math.PI + 0.72, Math.PI + 0.02, 32), printed(name, 0.4)));
  const logo = badge();
  const a = Math.PI - 0.24, [x, z] = at(a, OVER + 0.3);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.92, 40), printed(logo, 0.45));
  disc.position.set(x, 4.7, z);
  disc.rotation.y = facing(a, OVER);
  g.add(disc);
  rosette(parts, Math.PI - 0.62);
}

// black round tables on the paving: [distance past the glass, angle]
const TABLES = [
  [3.4, 0.28], [3.6, 0.58], [3.5, 0.9], [6, 0.36], [6.2, 0.68], [5.8, 1.02],
  [3.4, -0.3], [3.6, -0.62], [3.5, -0.95], [6, -0.38], [6.3, -0.72], [5.9, -1.05],
].map(([out, a], i) => ({ x: at(Math.PI + a, out)[0], z: at(Math.PI + a, out)[1], turn: i * 1.9 }));
const seats = () => TABLES.flatMap((t, i) => [0, Math.PI].map((half, k) => {
  const turn = t.turn + half;
  return { x: t.x - Math.cos(turn) * 0.68, z: t.z + Math.sin(turn) * 0.68, turn, i: i * 2 + k };
}));

function terrace(g, parts) {
  const table = merge([cyl(0.42, 0.42, 0.04, DARK, 0, 0.74, 0, 24), cyl(0.035, 0.035, 0.72, DARK, 0, 0.37, 0, 10), cyl(0.24, 0.27, 0.04, DARK, 0, 0.03, 0, 20)]);
  const w = 0xffffff;
  const chair = merge([
    soft(0.44, 0.05, 0.44, 0.02, w, 0, 0.46, 0),
    box(0.04, 0.2, 0.42, w, -0.23, 0.8, 0),
    ...[-0.19, 0.19].flatMap((z) => [
      rod(v3(-0.2, 0, z), v3(-0.24, 0.9, z), 0.022, 0.022, w, 6),
      rod(v3(0.19, 0, z), v3(0.19, 0.46, z), 0.022, 0.022, w, 6),
    ]),
  ]);
  g.add(instances(table, solid, TABLES.map((t) => ({ x: t.x, y: FLOOR, z: t.z }))));
  g.add(instances(chair, solid, seats().map((s) => ({ x: s.x, y: FLOOR, z: s.z, ry: s.turn, color: s.i % 5 < 2 ? 0xe8601f : 0x2a2c31 }))));
  // red umbrellas: open at the two ends, furled by the front
  for (const [out, a] of [[4.7, 0.75], [4.8, -0.8], [3.2, 1.3], [3.2, -1.3]]) {
    const [x, z] = at(Math.PI + a, out);
    parts.push(...parasol(x, FLOOR, z, RED, { r: 1.65 }));
  }
  for (const [out, a] of [[7.4, 0.2], [7.4, -0.2], [7.2, 1.2], [7.2, -1.2]]) {
    const [x, z] = at(Math.PI + a, out);
    parts.push(...furled(x, FLOOR, z, RED));
  }
  // wooden planters with leafy shrubs, leaving the way to the door clear
  const bushes = [];
  for (const [out, a] of [[1.9, 0.42], [1.9, 0.75], [1.9, -0.42], [1.9, -0.75], [7.9, 0.5], [7.9, -0.52], [7.8, 0.9], [7.8, -0.9]]) {
    const ang = Math.PI + a, [x, z] = at(ang, out), turn = -a;
    parts.push(box(0.7, 0.55, 1.9, WOOD, x, FLOOR + 0.28, z, turn), box(0.78, 0.08, 1.98, BROWN, x, FLOOR + 0.57, z, turn));
    for (const k of [-0.6, 0, 0.6]) bushes.push({ x: x + Math.sin(turn) * k, y: FLOOR + 0.55, z: z + Math.cos(turn) * k, s: 0.62, ry: k * 7 + a });
  }
  g.add(instances(shrub(113, [0x3f8f24, 0x74b52e]), leafMaterial, bushes));
}

function guests(crowd) {
  const random = rng(131);
  let seed = 10400;
  const put = (x, z, ry, extra) => {
    const matrix = new THREE.Matrix4().makeRotationY(ry).setPosition(x, FLOOR, z);
    crowd.add(lookFor(seed++, extra), () => ({ matrix, phase: seed }));
  };
  for (const s of seats()) if (random() < 0.55) put(s.x, s.z, s.turn + Math.PI / 2, { pose: 'sit', backpack: false, hat: null });
  for (const t of INDOOR) for (const s of [-0.7, 0.7]) if (random() < 0.5) put(t.x + s, t.z, s < 0 ? Math.PI / 2 : -Math.PI / 2, { pose: 'sit', backpack: false, hat: null });
  // two queuing at the counter and a barista behind it
  for (const [a, out] of [[0.1, -4.3], [-0.25, -4.4]]) put(...at(a, out), Math.PI / 2, { pose: 'stand' });
  put(...at(-0.1, -2.8), -Math.PI / 2, { pose: 'stand', hat: null, backpack: false });
}

export function highlands(crowd) {
  const g = new THREE.Group(), parts = [];
  shell(g, parts);
  inside(g, parts);
  furniture(parts);
  roof(g, parts);
  sign(g, parts);
  terrace(g, parts);
  g.add(mesh(merge(parts)));
  guests(crowd);
  return g;
}
