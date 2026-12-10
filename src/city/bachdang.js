// Bạch Đằng waterbus station (Ga tàu thủy Bạch Đằng, Tôn Đức Thắng, Bến Nghé): the first and central stop of the Saigon Waterbus.
// The place on the real bank: the Bạch Đằng wharf park with a paved forecourt and a stone coping along the quay, a ticket booth at the
// head of a white-railed gangway, and a floating pontoon (cầu phao) with a long flat roof, benches, bollards and tyre fenders where the
// yellow river taxis tie up. It is the same operator and fit-out as the Thủ Thiêm station across the river (pier.js).
// Local frame: origin on the quay edge at world (BD.x, BD.z); +x points at the river (east), +z runs south along the bank.
import * as THREE from 'three';
import { v3, box, cyl, rod, ball, merge, mesh, instances, canvasTexture } from './kit.js';
import { soft, orb } from './shape3d.js';
import { shrub, shadeTree, plant, leafMaterial } from './plants.js';
import { riverTaxi } from './waterbus.js';
import { lookFor } from './people.js';
import { lightPools } from './glow.js';

export const BD = { x: -275, z: 668 };
export const bdAt = (x, z) => [BD.x + x, BD.z + z];
// the footprint other scatter (map trees and buildings) keeps out of
export const inBachDang = (x, z) => x > BD.x - 22 && x < BD.x + 4 && z > BD.z - 28 && z < BD.z + 28;

const WATER = -2.5, G = 0.0, DOCK = -1.5;
const WHITE = 0xf4f3ee, STEEL = 0x8d959c, DARK = 0x2a2e34, STONE = 0xd9cdb4, BLUE = 0x2f6fb0, WOOD = 0xb98452;

function rail(parts, pts, h = 1.1) {
  pts.slice(1).forEach((b, i) => {
    const a = pts[i], from = v3(...a), to = v3(...b), n = Math.max(1, Math.round(from.distanceTo(to) / 1.4));
    for (const k of [h, h * 0.55]) parts.push(rod(from.clone().setY(a[1] + k), to.clone().setY(b[1] + k), 0.045, 0.045, WHITE, 8));
    for (let k = 0; k <= n; k++) { const p = from.clone().lerp(to, k / n); parts.push(rod(p, p.clone().setY(p.y + h), 0.045, 0.045, WHITE, 8)); }
  });
}

function nameBoard(w, h, text) {
  const H = Math.round(1024 * h / w);
  const map = canvasTexture(1024, H, (c) => {
    c.fillStyle = '#12304f'; c.fillRect(0, 0, 1024, H);
    c.fillStyle = '#f6f3ea'; c.textAlign = 'center'; c.textBaseline = 'middle';
    let s = H * 0.5; c.font = `700 ${s}px "Helvetica Neue", Arial, sans-serif`;
    s *= Math.min(1, 940 / c.measureText(text).width); c.font = `700 ${s}px "Helvetica Neue", Arial, sans-serif`;
    c.fillText(text, 512, H / 2 + s * 0.04);
  }, { repeat: false });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.5, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.18 }));
}

function forecourt(g) {
  const parts = [], bulbs = [], bushes = [], glass = [];
  // paved forecourt: pale slabs with joints, a darker band of setts along the quay, and a stone coping with a rounded nose
  parts.push(box(15, 0.1, 54, STONE, -7.5, G + 0.05, 0));
  for (let x = -14; x <= 0; x += 2.5) parts.push(box(0.05, 0.02, 54, 0xbcae94, x, G + 0.105, 0));
  for (let z = -26; z <= 26; z += 2.5) parts.push(box(15, 0.02, 0.05, 0xbcae94, -7.5, G + 0.106, z));
  parts.push(box(2.0, 0.025, 54, 0x9d927f, -1.0, G + 0.115, 0));
  for (let z = -26.5; z <= 26.5; z += 0.9) parts.push(box(2.0, 0.026, 0.04, 0x857b69, -1.0, G + 0.118, z));
  parts.push(box(0.7, 0.28, 54, 0xc7bba3, 0.2, G + 0.14, 0), box(0.78, 0.06, 54, 0xe4dac4, 0.2, G + 0.3, 0));
  // quay rail either side of the gangway opening, a long bench seat set back, bollards at the edge
  rail(parts, [[0.1, G + 0.3, -26], [0.1, G + 0.3, -3.1]]);
  rail(parts, [[0.1, G + 0.3, 3.1], [0.1, G + 0.3, 26]]);
  for (const z of [-19, -12, 12, 19]) {
    parts.push(soft(0.55, 0.1, 2.4, 0.03, WOOD, -3.6, G + 0.5, z), soft(0.1, 0.55, 2.4, 0.03, WOOD, -3.3, G + 0.9, z));
    for (const dz of [-0.9, 0.9]) parts.push(box(0.5, 0.45, 0.08, DARK, -3.6, G + 0.28, z + dz));
  }
  // lamps with warm globes
  for (const z of [-22, -8, 8, 22]) {
    parts.push(cyl(0.07, 0.11, 4.6, DARK, -5.2, G + 2.4, z, 10), rod(v3(-5.2, G + 4.65, z), v3(-4.4, G + 4.85, z), 0.05, 0.05, DARK, 8));
    bulbs.push(orb(0.22, 0.14, 0.22, 0xfff3cf, -4.3, G + 4.78, z, 14));
  }
  // low stone planters with shrubs; the stone name wall and the ticket booth stand at the head of the gangway
  for (const z of [-24, -14, 14, 24]) { parts.push(soft(1.8, 0.7, 3.2, 0.12, 0xe7ded0, -9.5, G + 0.45, z)); bushes.push({ x: -9.5, y: G + 0.82, z: z - 0.7, s: 0.9, ry: z }, { x: -9.5, y: G + 0.82, z: z + 0.7, s: 0.8, ry: z * 2 }); }
  parts.push(box(0.9, 1.5, 11, 0xcfc3ab, -11.5, G + 0.85, 0), box(1.0, 0.16, 11.3, 0xe9dfc9, -11.5, G + 1.7, 0));
  // ticket booth: white box with a blue fascia, glass front and a counter window
  const bx = -7.2, bz = -7.6;
  parts.push(box(3.0, 0.14, 4.6, 0xb9b09c, bx, G + 0.17, bz), box(2.8, 2.5, 4.4, WHITE, bx, G + 1.42, bz), soft(3.8, 0.2, 5.4, 0.08, WHITE, bx, G + 2.8, bz), box(3.82, 0.34, 5.42, BLUE, bx, G + 2.6, bz));
  glass.push(box(0.06, 1.4, 3.4, 0x9fd0e4, bx + 1.42, G + 1.5, bz));
  parts.push(box(0.5, 0.08, 3.6, 0xdcd6c8, bx + 1.65, G + 1.0, bz));
  const board = nameBoard(5.6, 1.1, 'BẾN BẠCH ĐẰNG');
  board.position.set(-10.93, G + 2.45, 0); board.rotation.y = Math.PI / 2;   // faces the river
  g.add(board);
  parts.push(box(0.14, 1.34, 5.7, 0x12304f, -11.02, G + 2.45, 0));
  for (const z of [-2.7, 2.7]) parts.push(cyl(0.1, 0.1, 1.8, 0xcfc3ab, -11.4, G + 1.95, z, 10));
  g.add(plant(shadeTree(63, [0x4a9a20, 0x62ad24]), [[-14.5, -17], [-14.5, -3], [-14.5, 6], [-14.5, 17], [-14.5, 25]].map(([x, z], i) => ({ x, y: G, z, s: 0.62 + (i % 2) * 0.1, ry: i * 2 }))));
  g.add(instances(shrub(33, [0x58a522, 0x6cb424]), leafMaterial, bushes));
  g.add(mesh(merge(parts.map((p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; }))));
  g.add(new THREE.Mesh(merge(glass), new THREE.MeshStandardMaterial({ color: 0x9fd0e4, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.34, depthWrite: false })));
  g.add(new THREE.Mesh(merge(bulbs), new THREE.MeshStandardMaterial({ color: 0xfff3cf, emissive: 0xffd98a, emissiveIntensity: 0.6 })));
}

function dock(g) {
  const parts = [], bulbs = [], glassy = [];
  // the gangway: a steel ramp sloping from the quay to the pontoon, then a boardwalk to the roofed waiting deck
  const top = 0.4, foot = 15, run = foot - top, drop = G - DOCK;
  const ramp = box(Math.hypot(run, drop), 0.18, 3.4, STEEL, 0, 0, 0);
  ramp.rotateZ(-Math.atan2(drop, run)).translate((top + foot) / 2, (G + DOCK) / 2 - 0.1, 0);
  parts.push(ramp);
  for (const z of [-1.65, 1.65]) rail(parts, [[top, G + 0.3, z], [foot, DOCK, z], [19, DOCK, z]]);
  for (let x = top + 1; x < foot; x += 1.1) parts.push(box(0.04, 0.02, 3.3, 0x6e767d, x, G - ((x - top) / run) * drop + 0.0, 0));   // anti-slip battens (visual only; thin)
  // the pontoon: grey steel hull, ribbed deck, yellow edge stripe, tyre fenders and cleats
  const L = 40, X0 = 15, X1 = 23, mid = (X0 + X1) / 2;
  parts.push(box(X1 - X0, 0.75, L, 0x3d444c, mid, DOCK - 0.5, 0), box(X1 - X0 + 0.1, 0.14, L + 0.1, 0x9aa3ab, mid, DOCK - 0.07, 0), box(0.16, 0.06, L, 0xf2c230, X1 - 0.2, DOCK + 0.03, 0));
  for (let i = 0; i <= 7; i++) parts.push(box(0.035, 0.02, L, 0x7b848c, X0 + 0.5 + i * 1.0, DOCK + 0.012, 0));
  for (let z = -L / 2; z <= L / 2; z += 3.2) parts.push(box(X1 - X0, 0.02, 0.035, 0x7b848c, mid, DOCK + 0.013, z));
  const half = L / 2 - 0.2;
  rail(parts, [[X0 - 0.1, DOCK, 1.7], [X0 - 0.1, DOCK, half], [X1 - 0.2, DOCK, half], [X1 - 0.2, DOCK, half - 0.1]]);
  rail(parts, [[X0 - 0.1, DOCK, -1.7], [X0 - 0.1, DOCK, -half], [X1 - 0.2, DOCK, -half], [X1 - 0.2, DOCK, -half + 0.1]]);
  for (let z = -half + 2; z <= half - 2; z += 4.5) {
    const tyre = new THREE.TorusGeometry(0.42, 0.16, 8, 18).rotateY(Math.PI / 2).translate(X1 + 0.02, DOCK - 0.45, z);
    tyre.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(tyre.attributes.position.count * 3).fill(0.02), 3));
    parts.push(tyre, cyl(0.13, 0.16, 0.34, 0xf2c230, X1 - 0.45, DOCK + 0.17, z + 1.6, 10));
  }
  // the long flat roof: slim columns, a white soft slab with a blue fascia, ceiling lights, benches and a timetable board on the shore side
  const rx = X0 + 3.0;
  for (let z = -15; z <= 15; z += 6) for (const x of [rx - 2.2, rx + 2.2]) parts.push(cyl(0.07, 0.07, 2.8, WHITE, x, DOCK + 1.4, z, 10));
  parts.push(soft(5.8, 0.18, 33, 0.08, WHITE, rx, DOCK + 2.9, 0), box(5.82, 0.3, 33.02, BLUE, rx, DOCK + 2.68, 0));
  for (let z = -13; z <= 13; z += 6.5) { parts.push(box(0.3, 0.04, 1.2, 0xe9f4ff, rx, DOCK + 2.76, z)); bulbs.push(orb(0.32, 0.05, 1.1, 0xfff3cf, rx, DOCK + 2.72, z, 10)); }
  for (const z of [-11, -3.2, 3.2, 11]) {
    parts.push(soft(0.5, 0.1, 2.4, 0.03, WOOD, rx - 1.6, DOCK + 0.5, z), soft(0.1, 0.5, 2.4, 0.03, WOOD, rx - 1.9, DOCK + 0.85, z));
    for (const dz of [-0.9, 0.9]) parts.push(box(0.4, 0.45, 0.08, DARK, rx - 1.6, DOCK + 0.26, z + dz));
  }
  // mooring piles with red caps, lifebuoys on posts
  for (const z of [-half - 1, half + 1]) parts.push(cyl(0.32, 0.32, 6, 0xd8d2c2, mid + 1, WATER + 1.4, z, 14), cyl(0.36, 0.36, 0.5, 0xd8352b, mid + 1, WATER + 4.5, z, 14));
  for (const z of [-5, 5, -22 + 4]) {
    parts.push(cyl(0.05, 0.05, 1.5, STEEL, X1 - 0.6, DOCK + 0.75, z, 8));
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; parts.push(rod(v3(X1 - 0.6, DOCK + 1.4 + Math.sin(a) * 0.34, z + Math.cos(a) * 0.34), v3(X1 - 0.6, DOCK + 1.4 + Math.sin(a + 0.8) * 0.34, z + Math.cos(a + 0.8) * 0.34), 0.08, 0.08, i % 2 ? WHITE : 0xf25a1c, 8)); }
  }
  g.add(mesh(merge(parts.map((p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; }))));
  g.add(new THREE.Mesh(merge(bulbs), new THREE.MeshStandardMaterial({ color: 0xfff3cf, emissive: 0xffd98a, emissiveIntensity: 0.9 })));
}

export function bachDang(crowd) {
  const group = new THREE.Group();
  const land = new THREE.Group();
  land.position.set(BD.x, 0, BD.z);
  forecourt(land);
  dock(land);
  group.add(land);
  // two river taxis tied up on the outer side
  const boats = [-11.5, 11.5].map((z) => {
    const b = riverTaxi({ docked: true });
    b.position.set(BD.x + 26.4, WATER, BD.z + z);
    b.updateMatrix();
    return b;
  });
  group.add(...boats);
  // lit pools under the lamps and the roof at night
  group.add(lightPools([...[-22, -8, 8, 22].map((z) => ({ x: BD.x - 4.6, y: 0.2, z: BD.z + z, r: 7, halo: 0.5, hy: 4.8 })), ...[-13, 0, 13].map((z) => ({ x: BD.x + 18, y: DOCK + 0.1, z: BD.z + z, r: 6, halo: 0.4, hy: DOCK + 2.6 }))], { power: 0.55, color: 0xffd9a0 }));
  // a few passengers waiting on the pontoon and strolling on the forecourt
  let seed = 7700;
  const stand = (lx, y, lz, face, extra) => {
    const [x, z] = bdAt(lx, lz), matrix = new THREE.Matrix4().makeRotationY(face).setPosition(x, y, z);
    crowd.add(lookFor(seed++, extra), () => ({ matrix, phase: seed }));
  };
  [[20.8, -12], [21.6, -10.6], [20.4, -2], [21.2, 4], [21.8, 6], [20.6, 12.5]].forEach(([x, z], i) => stand(x, DOCK, z, Math.PI / 2 + (i % 2 ? 0.4 : -0.2), { pose: i % 3 === 1 ? 'phone' : 'stand' }));
  [[-6, -3.5], [-4, 4], [-7.2, -4.6]].forEach(([x, z], i) => stand(x, G + 0.1, z, i % 2 ? Math.PI / 2 : -Math.PI / 2, { pose: 'stand' }));
  return group;
}
