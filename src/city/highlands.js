// Highlands Coffee Thu Thiem Park: the round glass café on the Riverstage plaza,
// with its thick lit roof, sign and street tables. Position and size from the
// satellite view, looks from photos on Google Maps. The sign is drawn by us, a
// simple likeness of the real one.
import { mirrored } from './materials.js';
import { parasol, furled } from './parasol.js';
import * as THREE from 'three';
import { v3, box, cyl, rod, merge, mesh, solid, instances, canvasTexture, paint, rng } from './kit.js';
import { soft } from './shape3d.js';
import { shrub, palm, plant, leafMaterial } from './plants.js';
import { lookFor } from './people.js';
import { lightPools } from './glow.js';
import { boostAtNight, glowAtNight } from './paint.js';

const X = 171, Z = 348, RX = 7, RZ = 8.5, FLOOR = 0.4;
const OVER = 1.3;   // how far the roof reaches past the glass

const CREAM = 0xf1e4cc, BROWN = 0x6e3f27, RED = 0xb22830, DARK = 0x24262b, WOOD = 0xa8713f;

const glass = mirrored(new THREE.MeshStandardMaterial({ color: 0xbfe0ea, roughness: 0.05, metalness: 0.75, transparent: true, opacity: 0.17, side: THREE.DoubleSide, depthWrite: false }), 2.4);   // clear enough to see in, with the plaza in it
const glow = (color, emissive, strength) => new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: strength, side: THREE.DoubleSide });
const warm = boostAtNight(glow(0xffe0a8, 0xffab45, 1), 1, 1.2); // lamps and ring lights burn brighter after dark
const amber = glow(0xf08a3c, 0xd9601c, 0.55);
const neon = glow(0xff6a4a, 0xff2a10, 1.5);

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

const printed = (map, strength = 0.5) => boostAtNight(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }), strength, 0.3);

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

// the big red bow of the festive roof: two wide satin loops, a pinched knot and two tails with swallow ends
function bow(g, a) {
  const ry = facing(a, OVER), [x, z] = at(a, OVER + 0.4), pos = [];
  const sheet = (f, n, m) => { for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const A = f(i / n, k / m), B = f((i + 1) / n, k / m), C = f((i + 1) / n, (k + 1) / m), D = f(i / n, (k + 1) / m); pos.push(...A, ...B, ...C, ...A, ...C, ...D); } };
  for (const s of [-1, 1]) {
    // a puffed loop: narrow and creased at the knot, full in the middle, rounded at the end
    sheet((u, k) => { const v = k * 2 - 1, open = Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.82 + 0.08)), 0.75); return [s * 1.75 * Math.sin(u * Math.PI / 2) * (1 - 0.16 * v * v * u), 0.3 + 0.42 * u + v * 0.72 * open, 0.42 * Math.cos(v * Math.PI / 2) * Math.sin(Math.PI * (u * 0.9 + 0.05)) + 0.07 * Math.sin(v * 10) * (1 - u)]; }, 22, 16);
    // a tail that widens to a swallow end
    sheet((u, k) => { const v = k * 2 - 1; return [s * (0.15 + 0.85 * u + 0.1 * Math.sin(u * 6)) + v * (0.1 + 0.24 * u), 0.2 - (1.9 + 0.25 * Math.abs(v)) * u, 0.1 * Math.sin(u * 7) + 0.05 * Math.cos(v * 5)]; }, 16, 6);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
  const red = glowAtNight(new THREE.MeshPhysicalMaterial({ color: 0xc81f1c, roughness: 0.34, sheen: 0.6, sheenColor: new THREE.Color(0xff9a8a), side: THREE.DoubleSide }), 0xff4a30, 0.5), bag = new THREE.Group();
  bag.add(new THREE.Mesh(geo, red), new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14).scale(0.85, 1, 1.25).translate(0, 0.28, 0), red)); bag.traverse((m) => { m.castShadow = true; });
  bag.position.set(x, 5.5, z); bag.rotation.y = ry; bag.scale.setScalar(1.15); g.add(bag);
}

// a curtain of hanging red and orange baubles under the eave, as on the real festive roof
function baubles(g) {
  const items = [], random = rng(808);
  for (const [out, count] of [[0.25, 120], [0.65, 130], [1.05, 140]]) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + out, [x, z] = at(a, out + random.range(-0.08, 0.08));
      items.push({ x, y: random.range(3.3, 3.72), z, s: random.range(0.8, 1.2), color: random.pick([0xff4a30, 0xf27a2a, 0xffb347, 0xe83a3a]) });
    }
  }
  g.add(instances(new THREE.IcosahedronGeometry(0.075, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xff5a2a, emissiveIntensity: 0.9 }), items, false));
  // fine warm wire lines the baubles hang from
  g.add(new THREE.Mesh(merge([strip(0.25, 3.78, 3.8), strip(0.65, 3.78, 3.8), strip(1.05, 3.78, 3.8)]), warm));
}

function roof(g, parts) {
  const R = RX + OVER;
  const shape = [[0, 3.85], [R - 0.4, 3.85], [R - 0.06, 4.0], [R, 4.6], [R - 0.04, 5.22], [R - 0.35, 5.46], [R - 1.5, 5.5], [0, 5.5]];
  const slab = new THREE.LatheGeometry(shape.map(([r, y]) => new THREE.Vector2(r, y)), 96).scale(1, 1, (RZ + OVER) / R).translate(X, 0, Z);
  g.add(mesh(paint(slab, CREAM)));
  // lit lines and a coffee-brown stripe round the edge
  g.add(new THREE.Mesh(merge([strip(OVER + 0.03, 3.98, 4.08), strip(OVER + 0.06, 5.2, 5.28)]), warm));
  g.add(new THREE.Mesh(strip(OVER + 0.045, 4.12, 4.3), amber), new THREE.Mesh(merge([strip(OVER + 0.05, 4.46, 4.52), strip(OVER + 0.05, 4.68, 4.74)]), neon));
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
    const curl = new THREE.TorusGeometry(1, 0.03, 6, 80, Math.PI * (1.1 + k)).rotateX(Math.PI / 2).rotateY(k * 5).scale(RX * k, 3, RZ * k).translate(X, 3.82, Z);
    lit.push(curl);
  }
  g.add(new THREE.Mesh(merge(lit), warm));
  // the white-gold ceiling glows at night, so the oval reads as a bright room from the plaza (as in the photos)
  g.add(new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(Math.PI / 2).scale(RX - 0.5, 1, RZ - 0.5).translate(X, 3.8, Z), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff0d8, side: THREE.DoubleSide }), 0xffd9a0, 0.7)));
  // a patterned tile floor: cream and terracotta diamonds with a dark dot, like the old Saigon cement tiles
  const tiles = canvasTexture(256, 256, (c) => {
    c.fillStyle = '#ead9bb'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) { const x = i * 128 + 64, y = k * 128 + 64; c.fillStyle = (i + k) % 2 ? '#c4683f' : '#d98d5a'; c.beginPath(); c.moveTo(x, y - 58); c.lineTo(x + 58, y); c.lineTo(x, y + 58); c.lineTo(x - 58, y); c.fill(); c.fillStyle = '#f3e7cf'; c.beginPath(); c.arc(x, y, 20, 0, 7); c.fill(); c.fillStyle = '#5a3524'; c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(80,55,40,0.35)'; c.lineWidth = 2; for (const v of [0, 128]) { c.strokeRect(v, 0, 128, 256); c.strokeRect(0, v, 256, 128); }
  });
  const ground = new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2).scale(RX - 0.12, 1, RZ - 0.12).translate(X, FLOOR + 0.078, Z), at2 = ground.attributes.position, uvs = ground.attributes.uv;
  for (let i = 0; i < at2.count; i++) uvs.setXY(i, at2.getX(i) / 1.2, at2.getZ(i) / 1.2);
  const tiled = new THREE.Mesh(ground, new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.45 })); tiled.receiveShadow = true; g.add(tiled);
  // the orange back wall, counter and red menu screens
  g.add(new THREE.Mesh(strip(-2.2, FLOOR, 3.85, -1.15, 1.15, 40), amber));
  const counter = new THREE.MeshStandardMaterial({ color: 0x8a4a28, roughness: 0.6, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(strip(-3.4, FLOOR, 1.45, -1, 1, 40), counter));
  for (let a = -0.95; a <= 0.96; a += 0.19) {
    const [x, z] = at(a, -3.4);
    parts.push(box(0.5, 0.08, 1.05, CREAM, x, 1.5, z, -a), box(0.22, 0.34, 0.22, DARK, x, 1.7, z, -a));
  }
  const menu = canvasTexture(512, 268, (c) => {
    c.fillStyle = '#8f1219'; c.fillRect(0, 0, 512, 268); c.fillStyle = '#ffd9a0'; c.font = '700 34px Georgia, serif'; c.fillText('Cà phê', 26, 46); c.fillText('Trà & Freeze', 276, 46); c.fillRect(26, 58, 200, 3); c.fillRect(276, 58, 210, 3);
    c.font = '500 23px "Helvetica Neue", Arial, sans-serif';
    [['Phin sữa đá', '39'], ['Phin đen đá', '35'], ['Bạc xỉu', '39'], ['Latte', '69'], ['Cappuccino', '69']].forEach(([n, k], i) => { c.fillStyle = '#fff6e6'; c.fillText(n, 26, 96 + i * 36); c.fillStyle = '#ffc27a'; c.fillText(k, 196, 96 + i * 36); });
    [['Trà sen vàng', '55'], ['Trà đào', '55'], ['Trà vải', '55'], ['Freeze trà xanh', '65'], ['Bánh mì que', '19']].forEach(([n, k], i) => { c.fillStyle = '#fff6e6'; c.fillText(n, 276, 96 + i * 36); c.fillStyle = '#ffc27a'; c.fillText(k, 456, 96 + i * 36); });
  }, { repeat: false });
  for (const a of [-0.5, 0, 0.5]) {
    const [x, z] = at(a, -2.35);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.2), printed(menu, 0.35));
    screen.position.set(x, 2.8, z);
    screen.rotation.y = facing(a, -2.35) + Math.PI;
    g.add(screen);
  }
}

// small round tables inside, and shelves of coffee bags on the back wall
const INDOOR = [[2.3, -3.6], [2.9, -0.2], [2.2, 3.4], [4.9, -1.9], [4.8, 1.6]].map(([w, s]) => ({ x: X - RX + w, z: Z + s }));
function furniture(parts) {
  // round tables with cups on them, and shell chairs on splayed oak legs
  for (const [n, t] of INDOOR.entries()) {
    parts.push(cyl(0.46, 0.46, 0.05, 0xe9dcc4, t.x, FLOOR + 0.74, t.z, 28), cyl(0.47, 0.47, 0.02, WOOD, t.x, FLOOR + 0.715, t.z, 28), cyl(0.04, 0.05, 0.72, DARK, t.x, FLOOR + 0.37, t.z, 12), cyl(0.24, 0.27, 0.03, DARK, t.x, FLOOR + 0.03, t.z, 20));
    for (const [dx, dz, c] of [[-0.2, 0.08, 0xffffff], [0.18, -0.12, n % 2 ? 0x7a4a2a : 0xffffff]]) parts.push(cyl(0.07, 0.07, 0.012, 0xffffff, t.x + dx, FLOOR + 0.775, t.z + dz, 16), cyl(0.045, 0.035, 0.09, c, t.x + dx, FLOOR + 0.82, t.z + dz, 14));
    for (const s of [-1, 1]) {
      const c = [0xd9572b, 0xf0e6d2, 0xb22830][(n + (s > 0)) % 3], x = t.x + s * 0.72;
      parts.push(soft(0.44, 0.06, 0.46, 0.028, c, x, FLOOR + 0.46, t.z), soft(0.07, 0.42, 0.46, 0.03, c, x + s * 0.235, FLOOR + 0.7, t.z, 0, 0, -s * 0.16));
      for (const a of [-1, 1]) for (const b of [-1, 1]) parts.push(rod(v3(x + a * 0.14, FLOOR + 0.44, t.z + b * 0.14), v3(x + a * 0.2, FLOOR, t.z + b * 0.2), 0.018, 0.013, WOOD, 6));
    }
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
  g.add(new THREE.Mesh(strip(OVER + 0.14, 4.32, 5.4, Math.PI + 0.72, Math.PI + 0.02, 32), printed(name, 0.12)));
  const logo = badge();
  const a = Math.PI - 0.24, [x, z] = at(a, OVER + 0.3);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.92, 40), printed(logo, 0.12));
  disc.position.set(x, 4.7, z);
  disc.rotation.y = facing(a, OVER);
  g.add(disc);
  bow(g, Math.PI - 0.62);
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
  const table = merge([cyl(0.42, 0.42, 0.04, WOOD, 0, 0.74, 0, 24), cyl(0.035, 0.035, 0.72, DARK, 0, 0.37, 0, 10), cyl(0.24, 0.27, 0.04, DARK, 0, 0.03, 0, 20)]);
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

// finer detail: stone step round the base, timber rafters and downlights under the eave, a railed roof with planters
// and plant, brass door pulls and mat, menu board, bar stools, espresso machines, pendant lamps, night light on the terrace
function detail(g, parts) {
  const lamps = [], bushes = [];
  parts.push(paint(new THREE.CylinderGeometry(1, 1, 0.14, 80).scale(RX + 0.5, 1, RZ + 0.5).translate(X, FLOOR + 0.0, Z), 0xb9ad95));
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2, [x, z] = at(a, OVER * 0.5);
    parts.push(box(OVER + 0.1, 0.07, 0.1, i % 2 ? WOOD : 0xbf8650, x, 3.82, z, -a));
    if (i % 2) lamps.push(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 10).translate(...(([lx, lz]) => [lx, 3.78, lz])(at(a + 0.02, OVER * 0.75))));
  }
  // railing round the roof top, with planters
  const post = (a) => { const [x, z] = at(a, -0.75); parts.push(cyl(0.025, 0.025, 0.9, DARK, x, 6.0, z, 6)); };
  for (let i = 0; i < 40; i++) post((i / 40) * Math.PI * 2);
  g.add(new THREE.Mesh(merge([strip(-0.75, 6.42, 6.47), strip(-0.75, 6.0, 6.04)]), new THREE.MeshStandardMaterial({ color: DARK, side: THREE.DoubleSide })));
  for (let i = 0; i < 18; i++) { const [x, z] = at((i / 18) * Math.PI * 2 + 0.1, -1.3); bushes.push({ x, y: 5.7, z, s: 0.38, ry: i }); }
  for (const [dx, dz] of [[-2.4, 2.6], [2.6, -2.2]]) {
    parts.push(box(1.3, 0.7, 0.9, 0xcfd2d4, X + dx, 6.1, Z + dz), cyl(0.3, 0.3, 0.04, 0x25282c, X + dx, 6.47, Z + dz, 16));
    for (let k = -1; k <= 1; k++) parts.push(box(0.04, 0.5, 0.7, 0x9ea2a6, X + dx + 0.64, 6.1, Z + dz + k * 0.25));
  }
  // the door: brass pulls and a mat
  for (const s of [-0.045, 0.045]) { const [x, z] = at(Math.PI + s, 0.12); parts.push(box(0.04, 0.9, 0.05, 0xd9ac5c, x, FLOOR + 1.2, z, -s)); }
  { const [x, z] = at(Math.PI, 1.0); parts.push(box(0.9, 0.03, 2.0, RED, x, FLOOR + 0.03, z)); }
  { const [x, z] = at(Math.PI + 0.13, 1.7); parts.push(box(0.08, 1.15, 0.8, DARK, x, FLOOR + 0.6, z, 0.2), box(0.02, 0.95, 0.66, 0xf4ecd8, x - 0.05, FLOOR + 0.62, z, 0.2)); }
  // stools at the counter, and two espresso machines with rows of cups
  for (let a = -0.75; a <= 0.76; a += 0.25) { const [x, z] = at(a, -4.2); parts.push(cyl(0.2, 0.2, 0.06, RED, x, FLOOR + 0.78, z, 16), cyl(0.03, 0.03, 0.74, DARK, x, FLOOR + 0.4, z, 8)); }
  for (const a of [-0.45, 0.35]) { const [x, z] = at(a, -3.4); parts.push(box(0.5, 0.5, 0.9, 0x9ea2a6, x, 1.72, z, -a), box(0.3, 0.1, 0.5, DARK, x, 2.0, z, -a)); }
  for (let a = -0.9; a <= 0.91; a += 0.09) { const [x, z] = at(a, -3.3); parts.push(cyl(0.05, 0.04, 0.12, 0xffffff, x, 1.52, z, 8)); }
  // pendant lamps over the indoor tables
  for (const t of INDOOR) { parts.push(cyl(0.012, 0.012, 0.8, DARK, t.x, 3.4, t.z, 6)); lamps.push(new THREE.SphereGeometry(0.11, 14, 10).translate(t.x, 2.78, t.z)); parts.push(...rattan(t.x, 2.74, t.z)); }
  g.add(new THREE.Mesh(merge(lamps), warm));
  g.add(instances(shrub(117, [0x3f8f24, 0x74b52e]), leafMaterial, bushes));
  baubles(g);
  // tropical plants standing inside along the glass, as in the photo
  const indoor = [], ground = [];
  for (const a of [Math.PI - 0.6, Math.PI + 0.55, Math.PI - 1.15, Math.PI + 1.2, Math.PI / 2, -Math.PI / 2 + 0.2, Math.PI / 2 + 0.7]) {
    const [x, z] = at(a, -0.9);
    indoor.push({ x, y: FLOOR, z, s: 0.2, ry: a * 3 });
    for (let k = 0; k < 3; k++) { const [bx, bz] = at(a + (k - 1) * 0.09, -0.7); ground.push({ x: bx, y: FLOOR, z: bz, s: 0.55, ry: k + a }); }
  }
  g.add(plant(palm(121), indoor), instances(shrub(119, [0x2f7a24, 0x4f9a2c]), leafMaterial, ground));
  // after dark: a warm pool under every umbrella and inside
  const pools = TABLES.map((t) => ({ x: t.x, y: FLOOR + 0.04, z: t.z, r: 3.2 }));
  pools.push({ x: X, y: FLOOR + 0.04, z: Z, r: 9 });
  g.add(lightPools(pools, { power: 0.6, color: 0xffc27a }));
}

// a woven rattan lampshade: hoops and slanting strips over a bell shape
function rattan(x, y, z) {
  const out = [], bell = [[0.06, 0.36], [0.19, 0.33], [0.3, 0.23], [0.37, 0.1], [0.39, 0]];
  for (const [r, h] of bell) out.push(paint(new THREE.TorusGeometry(r, 0.011, 5, 28).rotateX(Math.PI / 2).translate(x, y + h, z), 0xb9803f));
  for (let i = 0; i < 26; i++) for (let k = 1; k < bell.length; k++) { const a = i / 26 * Math.PI * 2, [r, h] = bell[k - 1], [R, H] = bell[k], t = i % 2 ? 0.12 : -0.12; out.push(rod(v3(x + Math.cos(a + t * (k - 1)) * r, y + h, z + Math.sin(a + t * (k - 1)) * r), v3(x + Math.cos(a + t * k) * R, y + H, z + Math.sin(a + t * k) * R), 0.008, 0.008, i % 2 ? 0xd6a35c : 0xc08a48, 4)); }
  return out;
}
// the pavement board by the door, written in chalk
function chalk(g) {
  const [x, z] = at(Math.PI + 0.13, 1.7), art = canvasTexture(256, 380, (c) => {
    c.fillStyle = '#23302b'; c.fillRect(0, 0, 256, 380); c.textAlign = 'center'; c.fillStyle = '#f6efdd'; c.font = '700 34px Georgia, serif'; c.fillText('Hôm nay', 128, 56); c.fillStyle = '#f2b65a'; c.fillRect(70, 72, 116, 3);
    c.font = '600 25px Georgia, serif'; [['Phin sữa đá', '#f6efdd'], ['Trà sen vàng', '#f6d98a'], ['Freeze trà xanh', '#bfe0a4'], ['Bánh mì que', '#f6efdd']].forEach(([t, k], i) => { c.fillStyle = k; c.fillText(t, 128, 122 + i * 42); });
    c.strokeStyle = '#f6efdd'; c.lineWidth = 4; c.beginPath(); c.moveTo(96, 290); c.lineTo(104, 342); c.lineTo(148, 342); c.lineTo(156, 290); c.closePath(); c.stroke(); c.beginPath(); c.arc(162, 312, 13, -1.4, 1.5); c.stroke(); for (const s of [112, 128, 144]) { c.beginPath(); c.moveTo(s, 280); c.quadraticCurveTo(s - 9, 270, s, 260); c.stroke(); }
  }, { repeat: false });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.95), new THREE.MeshStandardMaterial({ map: art, roughness: 0.9 })); p.position.set(x - 0.064, FLOOR + 0.62, z - 0.013); p.rotation.y = -Math.PI / 2 + 0.2; g.add(p);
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
  detail(g, parts);
  chalk(g);
  g.add(mesh(merge(parts)));
  guests(crowd);
  return g;
}
