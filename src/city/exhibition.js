// Trung tâm Triển lãm Quy hoạch TP.HCM (the City Planning Exhibition Center):
// two leaning silver wings, tall triangular clefts, a screened garden front and
// a recessed glass ground floor. Footprint from OpenStreetMap, height (about
// 31 m) from the Vietnamese press, the look from photos on Google Maps. Which
// side carries the screen is my reading of those photos.
import * as THREE from 'three';
import { coatedGlass } from './materials.js';
import { MIRRORS } from './paint.js';
import { v3, box, cyl, rod, merge, mesh, instances, canvasTexture, rng } from './kit.js';
import { shrub, leafMaterial, shadeTree, plant, grassTuft, grassMaterial, flowerClump } from './plants.js';
import { boostAtNight, glowAtNight, washAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { floor, orient } from './galleria.js';
import { pavers } from './residence.js';
import { turf, coping, beds, bench, CORAL, WHITE, GOLD } from './underBridge.js';

export const EXHIBITION = { x: 259, z: 454 };

const random = rng(211);
const DARK = 0x2b3138, SILVER = 0xc9d0d6, STONE = 0xc9c4b6, LIFT = 4.2;

// corners of the footprint, and where each wall's top edge lands
const NW = [225, 426], SW = [216, 465], SE = [293, 482], NE = [301, 442];
const east = v3(0.978, 0, 0.206), south = v3(-0.225, 0, 0.975);
const low = ([x, z]) => v3(x, LIFT, z);
const high = ([x, z], y, e, s) => v3(x, y, z).addScaledVector(east, e).addScaledVector(south, s);
const nw = low(NW), sw = low(SW), se = low(SE), ne = low(NE);
const NWt = high(NW, 25, 5, 4), SWt = high(SW, 31, 8, 1), SEt = high(SE, 36, 11, 2), NEt = high(NE, 28, 6, 4);

// pale ribbed silver panels in long courses 4 m high, with fine upright ribs (site photos, cafeland.vn, Aug 2025). One sheet is 12 x 16 m.
const panels = canvasTexture(1024, 1024, (c) => {
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
    const v = 232 + Math.floor(random() * 12), g = c.createLinearGradient(0, row * 256, 0, row * 256 + 256);
    g.addColorStop(0, `rgb(${v + 10},${v + 11},${v + 12})`); g.addColorStop(1, `rgb(${v - 10},${v - 8},${v - 5})`);
    c.fillStyle = g; c.fillRect(col * 256, row * 256, 256, 256);
    for (let x = 0; x < 256; x += 16) { c.fillStyle = 'rgba(70,84,98,0.16)'; c.fillRect(col * 256 + x, row * 256, 4, 256); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(col * 256 + x + 5, row * 256, 3, 256); }
    c.fillStyle = 'rgba(60,72,84,0.45)'; c.fillRect(col * 256, row * 256, 2, 256);
    c.fillStyle = '#7d868e'; c.fillRect(col * 256, row * 256 + 250, 256, 6);
  }
});
const skin = new THREE.MeshStandardMaterial({ color: 0xffffff, map: panels, bumpMap: panels, bumpScale: 2, roughness: 0.46, metalness: 0.12, side: THREE.DoubleSide, emissive: 0x0a0d10, emissiveMap: panels });
MIRRORS.push([skin, 0.75]);
// after dark the wings are washed from the ground, gold into rose into violet, a quiet echo of the bridge (own design: no night photo found)
washAtNight(skin, 0xff6a2c, 0x4a34ff, 2, 30, 0.72);
// the open metal mesh of the garden side: short louvre blades of many depths, dark gaps between (it closes up to plain silver far away)
const meshMap = canvasTexture(512, 512, (c) => {
  c.clearRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < 512; x += 64) {
    const h = 16 + Math.floor(random() * 12), v = 208 + Math.floor(random() * 40);
    c.fillStyle = `rgb(${v},${v + 3},${v + 6})`; c.fillRect(x, y, 62, h); c.fillStyle = `rgb(${v - 60},${v - 56},${v - 50})`; c.fillRect(x, y + h - 3, 62, 3);
  }
  c.fillStyle = '#c3cad0'; for (let x = 0; x < 512; x += 128) c.fillRect(x, 0, 5, 512);
});
meshMap.repeat.set(2, 16 / 6);
const lattice = new THREE.MeshStandardMaterial({ map: meshMap, alphaTest: 0.35, roughness: 0.46, metalness: 0.12, side: THREE.DoubleSide });
MIRRORS.push([lattice, 0.7]);
washAtNight(lattice, 0xff7a34, 0x4a34ff, 2, 30, 0.85);
// the dim halls behind the mesh and inside the clefts
const inner = glowAtNight(new THREE.MeshStandardMaterial({ color: 0x55626c, roughness: 0.3, metalness: 0.3, side: THREE.DoubleSide }), 0xffb868, 0.42);
MIRRORS.push([inner, 0.45]);
const BRONZE = 0x9a6d44;
// the lobby glass shows a warm lit interior after dark (its photos only show daytime, so this is kept modest)
const glass = glowAtNight(coatedGlass({ color: 0x23384a, roughness: 0.06, side: THREE.DoubleSide, mirror: 1.8 }), 0xffc880, 0.22);

// a surface from point(s, t), with its picture measured in metres
function surface(cols, rows, point, material) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const p = point(i / cols, j / rows);
      pos.push(p.x, p.y, p.z);
      uv.push((p.x * east.x + p.z * east.z + (p.x * south.x + p.z * south.z)) / 12, p.y / 16);
      if (i && j) {
        const a = j * (cols + 1) + i;
        idx.push(a - cols - 2, a - cols - 1, a, a - cols - 2, a, a - 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// a wall between bottom edge a-b and top edge d-c
const wall = (a, b, c, d) => (s, t) => a.clone().lerp(b, s).lerp(d.clone().lerp(c, s), t);
const outward = (point) => {
  const p = point(0.5, 0.5), n = point(0.52, 0.5).sub(p).cross(point(0.5, 0.52).sub(p)).normalize();
  const centre = v3(EXHIBITION.x, p.y, EXHIBITION.z);
  return n.dot(p.clone().sub(centre)) < 0 ? n.negate() : n;
};

// panelled wall, optionally split by a tall triangular cleft
const lit = [];
function face(g, parts, point, cleft) {
  const n = outward(point);
  const half = (t) => (cleft ? Math.max(0, cleft.half * (1 - t / cleft.top)) : 0);
  const mid = cleft?.at ?? 0.5;
  g.add(surface(16, 24, (s, t) => point(s * (mid - half(t)), t), skin));
  g.add(surface(16, 24, (s, t) => point(mid + half(t) + s * (1 - mid - half(t)), t), skin));
  // raised courses, broken where the cleft opens
  for (let k = 1; k < 8; k++) {
    const t = k / 8, h = half(t);
    for (const [s0, s1] of h ? [[0, mid - h], [mid + h, 1]] : [[0, 1]]) {
      parts.push(rod(point(s0, t).addScaledVector(n, 0.09), point(s1, t).addScaledVector(n, 0.05), 0.05, 0.05, 0xaeb7bf, 5));
    }
  }
  // bright arrises round the edges
  for (const [a, b] of [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 1], [1, 1]], [[0, 0], [1, 0]]]) {
    parts.push(rod(point(...a), point(...b), 0.2, 0.2, 0xe6ebee, 8));
  }
  const deep = (s, t, d) => { const p = point(s, t).addScaledVector(n, -d); p.y = Math.max(p.y, LIFT + 0.03); return p; }, D = 5;   // never below the lifted edge (a strip of it hung in front of the lobby)
  if (cleft && cleft.joints) {
    // the river end: the metal mesh wraps round from the garden side and stops on a long slant (photos)
    const edge = (t) => 0.95 - 0.3 * t;
    g.add(surface(6, 24, (s, t) => point(edge(t) + s * (1 - edge(t)), t).addScaledVector(n, 0.3), lattice));
    parts.push(rod(point(edge(0), 0).addScaledVector(n, 0.3), point(edge(1), 1).addScaledVector(n, 0.3), 0.14, 0.14, 0xe6ebee, 6));
    // inside the cleft: floors edged in warm bronze that step back one over the other, each with a soft lit soffit
    for (const [k, t] of [0.16, 0.32, 0.48, 0.63].entries()) {
      const h = half(t) * 0.9, d = D - 1.9 + k * 0.35, a = deep(mid - h, t, d), b = deep(mid + h, t, d);
      parts.push(rod(a, b, 0.34, 0.34, BRONZE, 4)); lit.push(rod(a.clone().setY(a.y - 0.42), b.clone().setY(b.y - 0.42), 0.06, 0.06, 0xffffff, 4));
      parts.push(rod(a.clone().setY(a.y + 1.2), b.clone().setY(b.y + 1.2), 0.04, 0.04, 0xd9dee2, 4));
    }
  }
  if (!cleft) return;
  // the dark glass at the back of the cleft, its louvres and side cheeks
  g.add(surface(8, 16, (s, t) => deep(mid + half(t * cleft.top) * (s * 2 - 1), t * cleft.top, D), inner));
  for (const side of [-1, 1]) {
    g.add(surface(1, 16, (s, t) => deep(mid + side * half(t * cleft.top), t * cleft.top, s * D), new THREE.MeshStandardMaterial({ color: 0x5b6671, roughness: 0.45, metalness: 0.4, side: THREE.DoubleSide })));
    parts.push(rod(point(mid + side * cleft.half, 0), point(mid, cleft.top), 0.22, 0.22, 0xe6ebee, 8));
    lit.push(rod(point(mid + side * cleft.half * 0.985, 0).addScaledVector(n, 0.2), point(mid, cleft.top * 0.985).addScaledVector(n, 0.2), 0.07, 0.07, 0xffffff, 6));   // a line of light up each edge of the cleft
  }
  if (cleft.joints) {
    for (let k = -6; k <= 6; k++) {
      const ds = (k / 6) * cleft.half * 0.96, tMax = cleft.top * (1 - Math.abs(ds) / cleft.half);
      parts.push(rod(deep(mid + ds, 0, D - 0.3), deep(mid + ds, tMax, D - 0.3), 0.05, 0.05, 0x59646e, 4));
    }
  }
  for (let k = 1; k < 22; k++) {
    const t = (k / 22) * cleft.top, h = half(t) * 0.97;
    if (h > 0.004) parts.push(rod(deep(mid - h, t, D - 0.3), deep(mid + h, t, D - 0.3), 0.07, 0.07, 0x9aa6b0, 5));
  }
}

// the screened front: floors with planting behind a diagonal steel lattice
function screenFront(g, parts, point) {
  const n = outward(point);
  const at = (s, t, d) => point(s, t).addScaledVector(n, d);
  g.add(surface(10, 10, (s, t) => at(s, t, -1.6), inner));
  const bushes = [];
  for (let k = 1; k <= 5; k++) {
    const t = k / 6;
    parts.push(rod(at(0, t, -0.9), at(1, t, -0.9), 0.24, 0.24, 0xdfe3e6, 6));
    for (let s = 0.03; s < 0.98; s += 0.028) {
      const show = random() < 0.6, near = k === 1;   // planting only on the lowest floor: higher up it read as green dots stuck on the mesh
      if (show) {
        const p = at(s, t, -0.85);
        const b = { x: p.x, y: p.y + 0.15, z: p.z, s: random.range(0.7, 1.5), ry: random() * 6 }; if (near) bushes.push(b);
      }
    }
  }
  g.add(surface(24, 16, (s, t) => at(s, t, 0.12), lattice));   // the dense mesh of the photos (it was an open diagonal lattice)
  for (let k = 0; k <= 8; k++) parts.push(rod(at(0, k / 8, 0.16), at(1, k / 8, 0.16), 0.05, 0.05, 0xb3bcc4, 5));
  for (const [a, b] of [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 1], [1, 1]], [[0, 0], [1, 0]]]) parts.push(rod(point(...a), point(...b), 0.26, 0.26, 0xe6ebee, 8));
  g.add(instances(shrub(141, [0x3f8f2a, 0x6cb424]), leafMaterial, bushes));
}

export function exhibition() {
  const g = new THREE.Group();
  const parts = [];
  // west end toward the plaza and the temple, and the far east end: clefts
  face(g, parts, wall(sw, nw, NWt, SWt), { at: 0.47, half: 0.2, top: 0.86, joints: true });
  face(g, parts, wall(ne, se, SEt, NEt), { at: 0.55, half: 0.15, top: 0.7 });
  face(g, parts, wall(se, sw, SWt, SEt));
  screenFront(g, parts, wall(nw, ne, NEt, NWt));
  // the underside of the lifted wings
  g.add(surface(1, 1, (s, t) => wall(nw, ne, se, sw)(s, t), new THREE.MeshStandardMaterial({ color: 0x6d7680, roughness: 0.6, side: THREE.DoubleSide })));
  // roof: two sloping fields with dark panel rows and plant rooms
  const roof = wall(NWt, NEt, SEt, SWt);
  g.add(surface(12, 8, roof, new THREE.MeshStandardMaterial({ color: 0xaab0b3, roughness: 0.7, side: THREE.DoubleSide })));
  const lift = (s, t, h = 0.2) => roof(s, t).add(v3(0, h, 0));
  for (const [s0, s1] of [[0.05, 0.3], [0.62, 0.95]]) {
    for (let t = 0.1; t < 0.92; t += 0.09) parts.push(rod(lift(s0, t), lift(s1, t), 0.42, 0.42, 0x39465a, 4));
  }
  // roof polish (seen from above): a green roof-garden band between the two panel fields, a pale parapet round the edge, expansion joints
  // across the slab and a row of small plant units, so the roof is not one bare slab
  for (let t = 0.07; t < 0.94; t += 0.035) parts.push(rod(lift(0.33, t, 0.12), lift(0.6, t, 0.12), 0.95, 0.95, t % 0.07 < 0.035 ? 0x6e9c4c : 0x5c8a3e, 5));
  for (let s2 = 0.0; s2 <= 1.0001; s2 += 0.5) for (let t = 0.02; t < 0.99; t += 0.12) parts.push(rod(lift(s2, t, 0.12), lift(s2, Math.min(0.99, t + 0.12), 0.12), 0.5, 0.5, 0xe9ebe9, 4));
  for (const t2 of [0.02, 0.98]) for (let s2 = 0.0; s2 < 1.0; s2 += 0.1) parts.push(rod(lift(s2, t2, 0.2), lift(s2 + 0.1, t2, 0.2), 0.6, 0.6, 0xe9ebe9, 4));
  for (let t = 0.14; t < 0.9; t += 0.14) parts.push(rod(lift(0.0, t, 0.06), lift(1.0, t, 0.06), 0.12, 0.12, 0x929aa0, 3));
  for (let t = 0.16; t < 0.9; t += 0.1) { const p = lift(0.975, t, 0.7); parts.push(box(1.6, 1.1, 1.2, 0xc9cdcc, p.x, p.y, p.z, -0.21), box(1.2, 0.12, 0.9, 0x6f777d, p.x, p.y + 0.62, p.z, -0.21)); }
  for (const [s, t, w, d] of [[0.44, 0.35, 11, 9], [0.52, 0.68, 8, 7], [0.4, 0.78, 5, 4]]) {
    const p = lift(s, t, 1);
    parts.push(box(w, 2, d, 0xd5d8d6, p.x, p.y, p.z, -0.21), box(w * 0.7, 0.5, d * 0.6, 0x8d959c, p.x, p.y + 1.2, p.z, -0.21));
  }

  // recessed glass ground floor on round columns
  const inset = (c) => v3(c.x, 0, c.z).lerp(v3(EXHIBITION.x, 0, EXHIBITION.z), 0.13);
  const ring = [nw, ne, se, sw].map(inset);
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 4];
    g.add(surface(1, 1, (s, t) => a.clone().lerp(b, s).setY(0.2 + t * (LIFT - 0.2)), glass));
    const len = a.distanceTo(b), n = Math.round(len / 3);
    for (let k = 0; k <= n; k++) {
      const p = a.clone().lerp(b, k / n);
      parts.push(cyl(0.09, 0.09, LIFT, SILVER, p.x, LIFT / 2, p.z, 8));
    }
    parts.push(rod(a.clone().setY(3), b.clone().setY(3), 0.08, 0.08, SILVER, 6));
  });
  [nw, ne, se, sw].forEach((c, i, all) => {
    const next = all[(i + 1) % 4];
    for (let k = 0; k < 5; k++) {
      const p = c.clone().lerp(next, k / 5).lerp(v3(EXHIBITION.x, LIFT, EXHIBITION.z), 0.04);
      parts.push(cyl(0.45, 0.45, LIFT, 0xe3e1da, p.x, LIFT / 2, p.z, 16));
    }
  });

  // forecourt before the west cleft: paving, steps, the name wall, flags, trees
  const front = wall(sw, nw, NWt, SWt), out = outward(front).setY(0).normalize();
  const door = front(0.47, 0).setY(0);
  const turn = Math.atan2(out.x, out.z);
  const put = (side, forward, y) => door.clone().addScaledVector(out, forward).add(v3(out.z * side, y, -out.x * side));
  const slab = (w, h, d, color, side, forward, y) => {
    const p = put(side, forward, y);
    parts.push(box(w, h, d, color, p.x, p.y, p.z, turn));
  };
  slab(30, 0.16, 8, STONE, 0, 1.5, 0.14);
  // a wider plaza in front, pale paving with a darker band, low stone planters and bollard lights along the edge (by eye)
  slab(48, 0.12, 8, 0xd6d1c3, 0, 10.2, 0.1);
  slab(48, 0.13, 0.5, 0x8d8a82, 0, 14.4, 0.11);
  for (let s = -21; s <= 21; s += 6) slab(0.5, 0.126, 7.9, 0xa9a398, s, 10.2, 0.104);   // dark granite lines that run up to the wings
  slab(48, 0.126, 0.3, 0xa9a398, 0, 9.2, 0.103);
  // a stone floor under the lifted wings, so the lawn no longer runs into the glass
  { const pm = pavers(0xcfcabd, 128, 64, 0.05, '#9d988c'); pm.repeat.set(1 / 4.8, 1 / 2.4);
    const under = new THREE.Mesh(floor(orient([nw, ne, se, sw].map((c) => { const p = c.clone().lerp(v3(EXHIBITION.x, c.y, EXHIBITION.z), 0.02); return [p.x, p.z]; })), 0.17), new THREE.MeshStandardMaterial({ map: pm, roughness: 0.8 })); under.receiveShadow = true; g.add(under); }
  const lampPts = [], planters = [], bush = [];
  for (const side of [-22, -15, -8, 8, 15, 22]) {
    const p = put(side, 13.6, 0.5);
    lampPts.push(cyl(0.1, 0.12, 0.9, 0xfff0d0, p.x, p.y, p.z, 10));
  }
  for (const side of [-20.5, 15.5, 21]) {   // (none before the name wall)
    const p = put(side, 8.5, 0.35);
    planters.push(box(4.2, 0.6, 1.2, 0xcfc9ba, p.x, p.y, p.z, turn));
    bush.push({ x: p.x, y: p.y + 0.3, z: p.z, s: 1.3, ry: side });
  }
  g.add(mesh(merge(planters)), mesh(merge(lampPts), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff0d0, roughness: 0.4 }), 0xffc878, 1.8), false));
  g.add(instances(shrub(143, [0x3f8f2a, 0x6cb424]), leafMaterial, bush));
  for (let k = 0; k < 3; k++) slab(13 - k, 0.15, 0.55, 0xdedacd, 0, 3.2 - k * 0.5, 0.28 + k * 0.13);
  slab(11.4, 0.35, 0.8, 0xcfc9ba, -9.5, 6, 0.2); slab(11, 1.6, 0.5, 0x3a424b, -9.5, 6, 1.1);
  const name = canvasTexture(1024, 112, (c) => {
    c.fillStyle = '#3a424b';
    c.fillRect(0, 0, 1024, 112);
    c.fillStyle = '#f1f3f4';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 46px "Helvetica Neue", Arial, sans-serif';
    c.fillText('TRUNG TÂM TRIỂN LÃM QUY HOẠCH', 512, 40, 980);
    c.font = '500 30px "Helvetica Neue", Arial, sans-serif';
    c.fillText('CITY PLANNING EXHIBITION CENTER', 512, 86, 980);
  }, { repeat: false });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 1.14), boostAtNight(new THREE.MeshStandardMaterial({ map: name, emissive: 0xffffff, emissiveMap: name }), 0.2, 0.9));
  sign.position.copy(put(-9.5, 6.27, 1.2));
  sign.rotation.y = turn;
  g.add(sign);
  // three flagpoles: a bolted base plate, a tapered pole with a collar and a gold finial, a halyard rope, and cloth flags that wave (a 16 x 6 grid
  // pushed into ripples that grow towards the free end, drooping a little), the red ones with a yellow star
  const flagTex = (red) => canvasTexture(256, 160, (c, w, h) => {
    if (red) {
      c.fillStyle = '#da251d'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffde00'; c.beginPath();
      for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 22 : 58; c.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } c.closePath(); c.fill();
    } else { c.fillStyle = '#1f6fb4'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.fillRect(0, h * 0.44, w, h * 0.12); }
  }, { repeat: false });
  const flagMats = [new THREE.MeshStandardMaterial({ map: flagTex(true), side: THREE.DoubleSide, roughness: 0.85 }), new THREE.MeshStandardMaterial({ map: flagTex(false), side: THREE.DoubleSide, roughness: 0.85 })];
  const flagGeos = [[], []];
  for (const [i, color] of [[0, 0], [1, 1], [2, 0]]) {
    const p = put(7 + i * 2.2, 6, 0);
    parts.push(cyl(0.05, 0.1, 9, 0xd9dde0, p.x, 4.5, p.z, 10), cyl(0.3, 0.32, 0.08, 0x6d7378, p.x, 0.04, p.z, 10), cyl(0.14, 0.16, 0.3, 0xcfd3d6, p.x, 0.25, p.z, 10), cyl(0.09, 0.09, 0.06, 0xcfd3d6, p.x, 3.0, p.z, 10),
      cyl(0.02, 0.13, 0.26, 0xd9b345, p.x, 9.12, p.z, 10), cyl(0.045, 0.045, 0.05, 0xd9b345, p.x, 9.28, p.z, 10),
      rod(v3(p.x + 0.1, 1.4, p.z), v3(p.x + 0.1, 8.7, p.z), 0.008, 0.008, 0x8d8d8d, 3));
    const fg = new THREE.PlaneGeometry(1.9, 1.2, 16, 6), pos = fg.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const u = (pos.getX(v) + 0.95) / 1.9, y = pos.getY(v);
      pos.setZ(v, Math.sin(u * 7.5 + i * 1.7 + y * 1.3) * 0.16 * u * (0.5 + u * 0.5));
      pos.setY(v, y - 0.16 * u * u);
    }
    fg.computeVertexNormals(); fg.rotateY(turn); fg.translate(p.x + out.z * 1.0, 8.3, p.z - out.x * 1.0);
    flagGeos[color].push(fg);
  }
  for (let k = 0; k < 2; k++) if (flagGeos[k].length) { const m = mesh(merge(flagGeos[k]), flagMats[k]); g.add(m); }
  const trees = [-21.5, -17.8, 15.5, 19.5].map((side, i) => {
    const p = put(side, 4.5, 0);
    return { x: p.x, z: p.z, s: 0.6, ry: i * 2 };
  });
  g.add(plant(shadeTree(71, [0x4a9a20, 0x62ad24]), trees));
  // the side lawns were plain mown grass: irregular groves of two to four trees 16 to 34 m off each wall (never two crowns fused),
  // with shrubs, grass drifts and one-colour flower clumps round each grove (Glass House recipe: layers, drifts, no bare floor)
  {
    const gr = rng(213), kept = [], gt = [], gs = [], gb = [], gf = [[], [], []];
    const centre = v3(EXHIBITION.x, 0, EXHIBITION.z);
    const walls = [[sw, nw], [nw, ne], [ne, se], [se, sw]];
    const spacious = (x, z, s) => !kept.some((q) => Math.hypot(x - q.x, z - q.z) < 3.4 * (s + q.s));
    walls.forEach(([a, b], wi) => {
      const mid = v3((a.x + b.x) / 2, 0, (a.z + b.z) / 2), along = v3(b.x - a.x, 0, b.z - a.z), len = along.length();
      along.normalize();
      const nrm = mid.clone().sub(centre).normalize();   // away from the building
      for (let n = 0, groves = 0; n < 120 && groves < (wi === 0 ? 4 : 7); n++) {
        const lat = (gr() - 0.5) * (len + 30), fwd = 16 + gr() * 22;
        if (wi === 0 && Math.abs(lat) < 26 && fwd < 40) continue;   // the forecourt in front of the west cleft stays open
        const cx = mid.x + along.x * lat + nrm.x * fwd, cz = mid.z + along.z * lat + nrm.z * fwd;
        if (!spacious(cx, cz, 1.1) || kept.some((q) => Math.hypot(cx - q.x, cz - q.z) < 12)) continue;
        for (let k = 0, m = 2 + Math.floor(gr() * 3); k < m; k++) {
          const ang = gr() * 6.3, r = k ? 4.5 + gr() * 2.5 : 0, x = cx + Math.cos(ang) * r, z = cz + Math.sin(ang) * r, sc = 0.7 + gr() * 0.45;
          if (!spacious(x, z, sc)) continue;
          kept.push({ x, z, s: sc }); gt.push({ x, z, ry: gr() * 6.3, s: sc });
          for (let t = 0; t < 4; t++) { const bx = x + (gr() - 0.5) * 8, bz = z + (gr() - 0.5) * 8; if (kept.every((q) => Math.hypot(bx - q.x, bz - q.z) > 1.7)) (gr() < 0.65 ? gb : gs).push({ x: bx, z: bz, s: 0.9 + gr() * 0.9, ry: gr() * 6.3 }); }
          if (gr() < 0.55) gf[Math.floor(gr() * 3)].push({ x: x + 1.6, y: 0.05, z: z + 1.3, s: 1.0, ry: gr() * 6 });
        }
        groves++;
      }
    });
    if (gt.length) g.add(plant(shadeTree(75, [0x4a9a20, 0x62ad24]), gt));
    if (gb.length) g.add(instances(grassTuft(51), grassMaterial, gb, false));
    if (gs.length) g.add(instances(shrub(53), leafMaterial, gs, false));
    [0xf2c230, 0xff9ac8, 0xf4fbff].forEach((c, i) => { if (gf[i].length) g.add(instances(flowerClump(55 + i, c), leafMaterial, gf[i], false)); });
  }
  // after dark: warm light spilling from the lobby onto the forecourt
  g.add(lightPools([-12, -4, 4, 12].map((side) => { const p = put(side, 6, 0.35); return { x: p.x, y: p.y, z: p.z, r: 9 }; }), { power: 0.6, color: 0xffd9a0 }));
  // night: the panel skin is lit cold blue-white from below, the roof edges carry an LED line, and a row of uplights along
  // each base edge throws light up the slanted walls
  boostAtNight(skin, 0.27, 0.3);   // (a little lift by day, so the river side stays pale silver in its own shade)
  // by day it keeps its old faint tint; 1.0 to 0.6 at night so the wash reads as uplight, not a glowing box
  skin.emissive.set(0xa3b6d6);
  lattice.emissive.set(0xa3b6d6); lattice.emissiveMap = meshMap; boostAtNight(lattice, 0.2, 0.12);
  const edge = glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xbfe0ff, emissiveIntensity: 0.3 }), 0xbfe0ff, 3.4);
  const tops = [NWt, NEt, SEt, SWt];
  g.add(new THREE.Mesh(merge(tops.map((p, i) => rod(p, tops[(i + 1) % 4], 0.12, 0.12, 0xffffff, 6))), edge));
  const base = [nw, ne, se, sw], baseSpots = [];
  base.forEach((p, i) => { const q = base[(i + 1) % 4], n = Math.max(2, Math.round(p.distanceTo(q) / 11)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; baseSpots.push({ x: p.x + (q.x - p.x) * t, y: 0.5, z: p.z + (q.z - p.z) * t, r: 13, halo: 0 }); } });
  g.add(lightPools(baseSpots, { power: 0.7, color: 0xa8c8ff }));
  // the name wall stands in a kerbed bed of low flowers, with timber benches looking at the building
  { const at2 = (s, f) => { const p = put(s, f, 0); return [p.x, p.z]; }, bed = [at2(-15.6, 6.5), at2(-3.4, 6.5), at2(-3.4, 8.1), at2(-15.6, 8.1)], stone = [], wood = [], steel = [];
    g.add(turf(bed, 0.24, 0x4f7a34)); coping(bed, 0.16, stone); g.add(beds(bed, 0.24, { seed: 611, colours: [CORAL, WHITE, GOLD], rim: 0.4, belt: 0.9, drift: 0.75, step: 0.42 }));
    for (const s of [-18.5, -9.5, 9.5, 18.5]) { const p = put(s, 12, 0); bench(p.x, 0.16, p.z, turn + Math.PI / 2, wood, steel, 2.4); }
    g.add(mesh(merge([...stone, ...wood, ...steel]))); }
  g.add(mesh(merge(lit), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xf6e6c8, roughness: 0.4 }), 0xffc070, 1.7), false));
  g.add(mesh(merge(parts)));
  return g;
}
