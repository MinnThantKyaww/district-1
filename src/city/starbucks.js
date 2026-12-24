// Starbucks at the Thủ Thiêm waterbus station, from the user's photos (Dec 2026):
// a pill-shaped glass pavilion under the hall's mirror canopy. Upper band: gold fish-scale perforated
// metal lit warm from behind, LED line on top. A timber bar ledge runs all round with stools; below it a
// gold perforated panel (the real one carries a mythical creature: drawn here as abstract gold leaves and
// waves, per the project's no-Chinese-motif rule). Warm wood ceiling with downlights, wood back wall with
// shelves, white counter. The pavilion stands on a plank deck; black tables, chairs and parasols outside,
// white planters with white-flowering shrubs. Photos on cafef.vn, kenh14.vn and caubason.com (through Bing Images, 2026-12-24): clear curved glass
// that mirrors the park, a brushed brass foot, a working bar in the middle. The bar's layout, the machines, the cakes and the goods are my own design.
import * as THREE from 'three';
import { v3, box, cyl, rod, merge, mesh, solid, instances, canvasTexture, rng } from './kit.js';
import { shrub, leafMaterial, flowerClump } from './plants.js';
import { boostAtNight, glowAtNight } from './paint.js';
import { mirrored } from './materials.js';
import { lightPools } from './glow.js';

const X0 = -3.6, X1 = 4.4, Z0 = -23.5, Z1 = -6.5, R = 2.6;
const GOLD = 0xd6ad5c, BLACK = 0x1c1e21, WOODW = 0x9a6b44;

// closed rounded rectangle, counter-clockwise, offset by d
function outline(d = 0, seg = 10) {
  const r = R + d, pts = [];
  const corners = [[X1 - R, Z1 - R, 0], [X0 + R, Z1 - R, Math.PI / 2], [X0 + R, Z0 + R, Math.PI], [X1 - R, Z0 + R, Math.PI * 1.5]];
  for (const [cx, cz, a0] of corners) for (let i = 0; i <= seg; i++) { const a = a0 + (i / seg) * (Math.PI / 2); pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
  return pts;
}
// vertical band following a closed outline; u runs in metres / tile so patterns keep their size round the curves
function band(pts, y0, y1, mat, tile = 1) {
  const pos = [], uv = [];
  let run = 0;
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], len = Math.hypot(bx - ax, bz - az);
    const u0 = run / tile, u1 = (run + len) / tile, v1 = (y1 - y0) / tile;
    pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az);
    uv.push(u0, 0, u1, 0, u1, v1, u0, 0, u1, v1, u0, v1);
    run += len;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
// flat slab in the outline (optionally with the inner outline cut out)
function slab(y, h, d, mat, hole = null) {
  const sh = new THREE.Shape(outline(d).map(([x, z]) => new THREE.Vector2(x, z)));
  if (hole !== null) sh.holes.push(new THREE.Path(outline(hole).reverse().map(([x, z]) => new THREE.Vector2(x, z))));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, y + h, 0);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function scaleMat() {
  const map = canvasTexture(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    c.strokeStyle = '#ffffff'; c.lineWidth = 14;
    for (let row = -1; row < 5; row++) for (let col = -1; col < 3; col++) {
      const x = col * 128 + (row % 2 ? 64 : 0), y = row * 64;
      c.beginPath(); c.arc(x + 64, y, 64, 0, Math.PI); c.stroke();
    }
  });
  return new THREE.MeshStandardMaterial({ color: GOLD, alphaMap: map, alphaTest: 0.5, metalness: 0.85, roughness: 0.3, side: THREE.DoubleSide, emissive: 0x8a5a18, emissiveIntensity: 0.6 });
}
function meshMat() {
  const map = canvasTexture(512, 512, (c) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#000000';
    for (let y = 6; y < 512; y += 16) for (let x = (y / 16) % 2 ? 14 : 6; x < 512; x += 16) c.fillRect(x, y, 6, 6); // perforations
    // abstract gold leaves and waves (solid, so they read through the perforation)
    c.fillStyle = '#ffffff'; c.strokeStyle = '#ffffff'; c.lineWidth = 18;
    for (let k = 0; k < 3; k++) { c.beginPath(); for (let x = 0; x <= 512; x += 16) { const y = 140 + k * 120 + Math.sin(x / 60 + k) * 40; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
    for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(60 + i * 80, 90 + (i % 2) * 300, 34, 14, i, 0, Math.PI * 2); c.fill(); }
  });
  map.repeat.set(1, 1);
  return new THREE.MeshStandardMaterial({ color: GOLD, alphaMap: map, alphaTest: 0.5, metalness: 0.8, roughness: 0.35, side: THREE.DoubleSide });
}
function deckMat() {
  const map = canvasTexture(512, 512, (c) => {
    for (let i = 0; i < 16; i++) {
      c.fillStyle = `hsl(26, 38%, ${44 + ((i * 37) % 9)}%)`; c.fillRect(0, i * 32, 512, 30);
      c.fillStyle = 'rgba(40,20,10,0.5)'; c.fillRect(0, i * 32 + 30, 512, 2);
      for (let k = 0; k < 10; k++) { c.fillStyle = 'rgba(70,35,15,0.12)'; c.fillRect((k * 97 + i * 53) % 512, i * 32 + 5 + (k % 5) * 5, 70, 1.5); }
    }
  });
  map.repeat.set(4, 6);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.7 });
}
function wordMat(text, w, h) {
  const map = canvasTexture(1024, Math.round(1024 * h / w), (c, W, H) => {
    c.clearRect(0, 0, W, H); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `700 ${Math.round(H * 0.72)}px "Helvetica Neue", Arial, sans-serif`; c.fillText(text, W / 2, H * 0.54, W * 0.95);
  }, { repeat: false });
  return new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.5 });
}

// the road side was one bare brown wall: dark timber battens, a wide window onto the bar, two lit botanical panels, wall lamps and a planted trough
function roadSide(g, parts, F, y0, y1) {
  const x = X1 + 0.03, zA = Z0 + R, zB = Z1 - R, h = y1 - y0, my = (y0 + y1) / 2, WIN = [-17.6, -12.4], rnd = rng(812);
  parts.push(box(0.05, h, zB - zA, 0x4a3022, x, my, (zA + zB) / 2));
  const art = [[-19.4, 2.0], [-10.6, 2.0]], open = (z) => (z > WIN[0] - 0.15 && z < WIN[1] + 0.15) || art.some(([c, w]) => Math.abs(z - c) < w / 2 + 0.12);
  for (let z = zA + 0.08; z < zB; z += 0.17) if (!open(z)) parts.push(box(0.07, h, 0.08, [0x8a5d38, 0x94663f, 0x7f5431][Math.floor(rnd() * 3)], x + 0.05, my, z));
  // the bar behind the glass: shelves, cups, a machine, pendant lamps
  const draw = (night) => (c) => {
    c.fillStyle = night ? '#7a4a22' : '#5b4028'; c.fillRect(0, 0, 1024, 384);
    for (const y of [120, 200]) { c.fillStyle = night ? '#d8a468' : '#a87f56'; c.fillRect(0, y, 1024, 8); for (let k = 0; k < 40; k++) { c.fillStyle = ['#f4efe2', '#2f6b4a', '#d9b98a', '#c8653f'][(k * 7 + y) % 4]; const hh = 24 + (k * 13) % 28; c.fillRect(14 + k * 25, y - hh, 16, hh); } }
    c.fillStyle = night ? '#e9d6b4' : '#cfc4ae'; c.fillRect(0, 280, 1024, 104); c.fillStyle = '#c49a6c'; c.fillRect(0, 270, 1024, 14);
    for (const X of [300, 660]) { c.fillStyle = '#aeb6ba'; c.fillRect(X, 214, 120, 58); c.fillStyle = '#30363a'; c.fillRect(X + 10, 236, 100, 14); }
    for (let k = 0; k < 6; k++) { const X = 90 + k * 170; c.fillStyle = '#231c16'; c.fillRect(X - 1, 0, 3, 56); if (night) { const q = c.createRadialGradient(X, 66, 3, X, 66, 80); q.addColorStop(0, 'rgba(255,232,180,1)'); q.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = q; c.fillRect(X - 80, 0, 160, 150); } c.fillStyle = '#ffe3ae'; c.beginPath(); c.arc(X, 64, 13, 0, 7); c.fill(); }
  };
  const winW = WIN[1] - WIN[0], wz = (WIN[0] + WIN[1]) / 2, pic = (a, b, k) => glowAtNight(new THREE.MeshStandardMaterial({ map: a, emissiveMap: b, roughness: 0.12, metalness: 0.15, envMapIntensity: 1.2 }), 0xffffff, k);
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(winW, h - 0.1).rotateY(Math.PI / 2).translate(x + 0.04, my, wz), pic(canvasTexture(1024, 384, draw(false), { repeat: false }), canvasTexture(1024, 384, draw(true), { repeat: false }), 0.95)));
  for (let k = 0; k <= 4; k++) parts.push(box(0.09, h, 0.05, BLACK, x + 0.07, my, WIN[0] + (k * winW) / 4)); for (const y of [y0 + 0.04, y1 - 0.04]) parts.push(box(0.1, 0.07, winW + 0.1, BLACK, x + 0.07, y, wz));
  const leaf = canvasTexture(384, 384, (c) => {   // coffee branches with cherries on deep green, no words
    c.fillStyle = '#1e4a38'; c.fillRect(0, 0, 384, 384);
    for (let b = 0; b < 4; b++) { const X = 50 + b * 95; c.strokeStyle = '#d9b36a'; c.lineWidth = 4; c.beginPath(); c.moveTo(X, 384); c.quadraticCurveTo(X + 34, 190, X + 8, 20); c.stroke();
      for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const Y = 350 - k * 50, XX = X + 16 + Math.sin(k) * 6; c.fillStyle = ['#7fae6a', '#a9c98a', '#5b9160'][(k + b) % 3]; c.beginPath(); c.ellipse(XX + s * 24, Y, 26, 10, s * -0.6, 0, 7); c.fill(); if (k % 2) { c.fillStyle = '#d0553c'; c.beginPath(); c.arc(XX + s * 5, Y + 14, 7, 0, 7); c.fill(); } } }
  }, { repeat: false }), leafMat = boostAtNight(new THREE.MeshStandardMaterial({ map: leaf, emissiveMap: leaf, emissive: 0xffffff, roughness: 0.5 }), 0, 0.7);
  for (const [z, w] of art) { g.add(new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.36).rotateY(Math.PI / 2).translate(x + 0.08, my, z), leafMat)); for (const s of [-1, 1]) parts.push(box(0.1, h - 0.26, 0.05, GOLD, x + 0.06, my, z + s * w / 2), box(0.1, 0.05, w + 0.05, GOLD, x + 0.06, my + s * (h / 2 - 0.15), z)); }
  // a long planted trough at the foot, on the timber deck
  const bush = [], bloom = [];
  for (const [a, b] of [[zA, -16.6], [-13.4, zB]]) { parts.push(box(0.55, 0.5, b - a, 0x3a3f42, X1 + 0.85, F + 0.25, (a + b) / 2), box(0.6, 0.05, b - a + 0.05, 0xb48552, X1 + 0.85, F + 0.51, (a + b) / 2), box(0.44, 0.03, b - a - 0.1, 0x3a2a1e, X1 + 0.85, F + 0.53, (a + b) / 2));
    for (let z = a + 0.3; z < b - 0.2; z += 0.55) (Math.floor((z - a) / 1.65) % 2 ? bloom : bush).push({ x: X1 + 0.85, y: F + 0.5, z, s: rnd.range(0.5, 0.68), ry: rnd() * 6 }); }
  g.add(instances(shrub(815, [0x3f7f2c, 0x5c9a34]), leafMaterial, bush, false), instances(flowerClump(816, 0xf3efe6), leafMaterial, bloom, false));
}

// the bar in the middle: a long counter with round ends, white tiles and a timber top, two espresso machines, grinders, a lit cake case, a till,
// cups, syrup bottles and a row of pendant lamps
const BAR = { x: 0.6, z0: -18.6, z1: -11.4, w: 1.45 };
function islandBar(g, parts, F, H3) {
  const { x, z0, z1, w } = BAR, r = rng(818), shape = (d) => { const s = new THREE.Shape(), q = w + d; s.absarc(x, z1, q, 0, Math.PI, false); s.absarc(x, z0, q, Math.PI, Math.PI * 2, false); s.closePath(); return s; };
  const wall = (o, i, y0, h, mat) => { const s = shape(o); s.holes.push(new THREE.Path(shape(i).getPoints(18).reverse())); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 18 }).rotateX(Math.PI / 2).translate(0, y0 + h, 0), mat); m.castShadow = m.receiveShadow = true; g.add(m); };
  const tile = canvasTexture(256, 256, (c) => { c.fillStyle = '#d9d6cc'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) { c.fillStyle = ['#2f5d4a', '#356853', '#2a5443', '#3b705a'][(i * 3 + k) % 4]; c.fillRect(k * 64 + (i % 2) * 32 + 2, i * 32 + 2, 60, 28); c.fillRect(k * 64 + (i % 2) * 32 - 254, i * 32 + 2, 60, 28); } });
  wall(0, -0.6, F, 1.02, new THREE.MeshStandardMaterial({ map: tile, roughness: 0.25 })); wall(0.08, -0.68, F + 1.02, 0.06, new THREE.MeshStandardMaterial({ color: 0xb98556, roughness: 0.4 })); wall(0.03, -0.02, F, 0.12, new THREE.MeshStandardMaterial({ color: BLACK, roughness: 0.5 }));
  const T = F + 1.08, W = x - w + 0.32, E = x + w - 0.32, bulbs = [], lit = [];
  for (const z of [-16.9, -13.6]) {   // espresso machine: steel body, black drip tray, two groups with handles, cups warming on top
    parts.push(box(0.5, 0.42, 0.95, 0xd3d9dc, W, T + 0.25, z), box(0.54, 0.06, 1.0, 0x24272a, W, T + 0.03, z), box(0.52, 0.05, 0.99, 0x9aa3a8, W, T + 0.48, z), box(0.03, 0.12, 0.8, 0x2f5d4a, W - 0.26, T + 0.36, z));
    for (const d of [-0.24, 0.24]) parts.push(cyl(0.05, 0.05, 0.07, 0x5b6266, W + 0.3, T + 0.24, z + d, 12), rod(v3(W + 0.3, T + 0.22, z + d), v3(W + 0.5, T + 0.2, z + d), 0.018, 0.014, 0x3a2416, 6));
    for (let k = 0; k < 8; k++) parts.push(cyl(0.045, 0.032, 0.07, 0xf6f3ea, W - 0.15 + (k % 2) * 0.16, T + 0.54, z - 0.36 + Math.floor(k / 2) * 0.24, 10)); for (const d of [0.7, 0.92]) parts.push(cyl(0.09, 0.07, 0.3, 0x2b2e31, W, T + 0.15, z + d, 12), cyl(0.05, 0.11, 0.2, 0x7a5434, W, T + 0.4, z + d, 12), cyl(0.11, 0.11, 0.02, 0x2b2e31, W, T + 0.51, z + d, 12)); }
  // the cake case at the road end: glass front, two lit shelves
  parts.push(box(0.5, 0.05, 2.2, 0x2b2e31, W, T + 0.02, -15.2 + 0, 0), box(0.5, 0.04, 1.5, 0xd8c8a8, E, T + 0.3, -14.9), box(0.52, 0.05, 1.56, 0x2b2e31, E, T + 0.62, -14.9), box(0.52, 0.04, 1.56, 0x2b2e31, E, T + 0.02, -14.9)); lit.push(box(0.1, 0.02, 1.46, 0xfff0cc, E, T + 0.58, -14.9));
  for (let k = 0; k < 12; k++) for (const y of [0.09, 0.37]) parts.push(k % 3 ? cyl(0.06, 0.065, 0.07, [0xe9a65a, 0x6b3a22, 0xf3dfc0, 0xd4576a][(k + (y > 0.2 ? 1 : 0)) % 4], E + (k % 2 ? 0.1 : -0.08), T + y, -15.54 + k * 0.115, 10) : box(0.13, 0.07, 0.1, [0xf6e6c8, 0x7a4326][k % 2], E, T + y, -15.54 + k * 0.115));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.58, 1.54).translate(E, T + 0.32, -14.9), new THREE.MeshStandardMaterial({ color: 0xdfeef0, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.18, depthWrite: false })));
  for (const z of [-17.4, -12.6]) parts.push(box(0.04, 0.26, 0.36, 0x1d2022, E - 0.05, T + 0.24, z, 0, 0, 0.25), box(0.12, 0.12, 0.12, 0x33383b, E, T + 0.06, z), box(0.2, 0.05, 0.16, 0x33383b, E - 0.28, T + 0.03, z + 0.3));   // tills
  for (let k = 0; k < 9; k++) parts.push(cyl(0.035, 0.035, 0.22, [0xd8973a, 0x8a3a24, 0xe4c87a, 0x4e7f4a][k % 4], x + (k - 4) * 0.17, T + 0.11, z1 + w - 0.35 - Math.abs(k - 4) * 0.05, 8), cyl(0.012, 0.02, 0.09, 0x1d2022, x + (k - 4) * 0.17, T + 0.26, z1 + w - 0.35 - Math.abs(k - 4) * 0.05, 6));
  for (let k = 0; k < 5; k++) for (let j = 0; j < 4; j++) parts.push(cyl(0.05, 0.037, 0.1, 0xf4f1e8, x - 0.4 + k * 0.2, T + 0.06 + j * 0.05, z0 - w + 0.36, 10));
  // pendants: brass domes on black cords over both sides of the bar
  for (let z = z0; z <= z1 + 0.1; z += 1.2) for (const X of [W, E]) { parts.push(rod(v3(X, H3 - 0.06, z), v3(X, F + 2.55, z), 0.008, 0.008, BLACK, 4), cyl(0.05, 0.2, 0.18, 0xc99a48, X, F + 2.47, z, 18)); bulbs.push(cyl(0.16, 0.16, 0.02, 0xfff0cc, X, F + 2.375, z, 14)); }
  g.add(new THREE.Mesh(merge([...bulbs, ...lit]), boostAtNight(new THREE.MeshStandardMaterial({ color: 0xfff0cc, emissive: 0xffc878, emissiveIntensity: 0.9 }), 0.9, 0.9)));
  g.add(lightPools([{ x, y: F + 0.05, z: z0, r: 5, halo: 0 }, { x, y: F + 0.05, z: z1, r: 5, halo: 0 }], { power: 0.5, color: 0xffd9a0 }));
}
// who works and waits here, in the station's own frame: three at the machines, two buying, facing the bar
export const STARBUCKS_PEOPLE = [[0.35, -16.6, -1], [0.45, -13.4, -1], [0.95, -12.4, 1], [2.75, -12.6, -1], [2.85, -14.9, -1], [-1.75, -9.4, 1]];

export function starbucks(g, ground) {
  const parts = [], rnd = rng(808);
  const deckY = ground + 0.12, F = deckY + 0.02;
  const H1 = F + 1.0, H2 = F + 2.9, H3 = F + 4.1;
  // plank deck with a concrete kerb round the pavilion
  g.add(slab(ground, 0.12, 1.6, deckMat()), slab(ground - 0.02, 0.14, 1.75, new THREE.MeshStandardMaterial({ color: 0x8e918f, roughness: 0.9 }), 1.6));
  const floor = slab(deckY, 0.02, -0.1, new THREE.MeshStandardMaterial({ color: 0xb08a62, roughness: 0.5 }));
  // lower: gold perforated panel under a timber bar ledge that runs all round (inside and out)
  const lower = band(outline(0), F, H1, meshMat(), 1.0), brass = band(outline(-0.05), F, H1, mirrored(new THREE.MeshStandardMaterial({ color: 0x9c7230, roughness: 0.34, metalness: 0.75, side: THREE.DoubleSide }), 1.1));
  g.add(brass, band(outline(0.05), F, F + 0.1, new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.5 })), band(outline(0.04), H1 - 0.07, H1, new THREE.MeshStandardMaterial({ color: 0xe0bb6c, roughness: 0.3, metalness: 0.7 })));
  const ledge = slab(H1, 0.06, 0.32, new THREE.MeshStandardMaterial({ color: WOODW, roughness: 0.45 }), -0.3);
  // glass with slim black mullions
  const glass = band(outline(0), H1 + 0.06, H2, mirrored(new THREE.MeshStandardMaterial({ color: 0xbcd6da, roughness: 0.04, metalness: 0.75, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }), 1.8));
  const ring = outline(0, 6);
  ring.forEach(([x, z], i) => { if (i % 3 === 0) parts.push(box(0.05, H2 - H1, 0.05, BLACK, x, (H1 + H2) / 2, z)); });
  // upper: gold fish-scale screen in front of a warm-lit band, LED line on top, dark cap
  const scales = band(outline(0.06), H2, H3, scaleMat(), 0.5);
  const glow = band(outline(-0.08), H2, H3, new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffb860, emissiveIntensity: 1.1, side: THREE.DoubleSide }));
  const led = band(outline(0.07), H3, H3 + 0.06, new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffd08a, emissiveIntensity: 1.5, side: THREE.DoubleSide }));
  const cap = slab(H3 + 0.06, 0.12, 0.1, new THREE.MeshStandardMaterial({ color: 0x2a2c2f, roughness: 0.6 }));
  // warm timber ceiling with downlights
  const ceiling = slab(H3 - 0.05, 0.04, -0.15, new THREE.MeshStandardMaterial({ color: 0xa8774c, roughness: 0.6, emissive: 0xb06a28, emissiveIntensity: 1.0 }));
  const downs = [];
  for (let x = X0 + 1.2; x < X1 - 0.8; x += 1.6) for (let z = Z0 + 1.5; z < Z1 - 1; z += 1.8) downs.push(cyl(0.07, 0.07, 0.02, 0xffffff, x, H3 - 0.06, z, 10));
  g.add(floor, lower, ledge, glass, scales, glow, led, cap, ceiling,
    new THREE.Mesh(merge(downs), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1d0, emissiveIntensity: 2 })));

  // interior: wood back wall with lit shelves of colourful goods, white counter with a timber top, menu boards
  const bx = X1 - 0.5;
  const warm = [box(0.2, H3 - F - 0.1, Z1 - Z0 - 2 * R, 0xa36c40, bx + 0.1, (F + H3) / 2, (Z0 + Z1) / 2),];
  g.add(new THREE.Mesh(merge(warm), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0x9a5a22, emissiveIntensity: 0.55 })));
  for (let k = 0; k < 4; k++) parts.push(box(0.35, 0.04, 4.6, 0xd9b98a, bx - 0.1, F + 1.0 + k * 0.45, -18.5));
  for (let i = 0; i < 60; i++) parts.push(box(0.12, 0.2 + rnd() * 0.12, 0.1, [0xe86a4a, 0xf0c050, 0x2f8f6a, 0xffffff, 0x3a6ab0][i % 5], bx - 0.12, F + 1.14 + (i % 4) * 0.45, -20.6 + (i * 0.27) % 4.4));
  islandBar(g, parts, F, H3);
  for (const z of [-14.5, -12.5, -10.5]) parts.push(box(0.05, 0.75, 1.3, 0x202326, bx - 0.02, F + 2.45, z), box(0.02, 0.62, 1.15, 0xf3e3c2, bx - 0.05, F + 2.45, z));
  // stools along the outside ledge
  const stool = merge([cyl(0.17, 0.17, 0.05, 0xc49a6c, 0, 0.74, 0, 14), ...[0, 1, 2, 3].map((k) => rod(v3(Math.cos(k * 1.57) * 0.13, 0, Math.sin(k * 1.57) * 0.13), v3(Math.cos(k * 1.57) * 0.1, 0.72, Math.sin(k * 1.57) * 0.1), 0.012, 0.012, BLACK, 4)), cyl(0.12, 0.12, 0.015, BLACK, 0, 0.3, 0, 12)]);
  const stools = [];
  outline(0.75, 4).forEach(([x, z], i) => { if (i % 2 === 0 && x < X1 - 1) stools.push({ x, y: deckY, z, ry: i }); });
  g.add(instances(stool, solid, stools));
  // STARBUCKS letters on the scale band, facing the terrace (-x)
  const word = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 0.75).rotateY(-Math.PI / 2).translate(X0 - 0.22, (H2 + H3) / 2, -15), wordMat('STARBUCKS', 6.5, 0.75));
  word.renderOrder = 2;
  g.add(word);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 0.75).rotateY(Math.PI / 2).translate(X1 + 0.22, (H2 + H3) / 2, -15), word.material);   // and toward the road
  back.renderOrder = 2; g.add(back);
  roadSide(g, parts, F, H1 + 0.06, H2);

  // outside: black metal tables and chairs, furled black parasols, white planters with white-flowering shrubs
  const chair = merge([
    box(0.44, 0.03, 0.44, BLACK, 0, 0.46, 0), box(0.03, 0.34, 0.42, BLACK, -0.22, 0.66, 0, 0, 0, 0.08),
    ...[[-0.2, -0.2], [-0.2, 0.2], [0.2, -0.2], [0.2, 0.2]].map(([x, z]) => rod(v3(x, 0, z), v3(x, 0.45, z), 0.013, 0.013, BLACK, 4)),
  ]);
  const table = merge([cyl(0.36, 0.36, 0.03, BLACK, 0, 0.74, 0, 24), rod(v3(0, 0.05, 0), v3(0, 0.72, 0), 0.025, 0.025, BLACK, 6), ...[0, 1, 2].map((k) => rod(v3(0, 0.05, 0), v3(Math.cos(k * 2.09) * 0.3, 0, Math.sin(k * 2.09) * 0.3), 0.015, 0.015, BLACK, 4))]);
  const T = [], C = [];
  for (const z of [-24.2, -21.0, -17.8, -14.6, -11.4, -8.2]) for (const x of [-6.4]) { T.push({ x, y: ground, z, ry: z }); C.push({ x: x - 0.65, y: ground, z, ry: 0 }, { x: x + 0.65, y: ground, z, ry: Math.PI }); }
  g.add(instances(table, solid, T), instances(chair, solid, C));
  for (const z of [-22.6, -16.2, -9.8]) parts.push(box(0.45, 0.1, 0.45, 0x333538, -7.6, ground + 0.05, z), cyl(0.025, 0.025, 2.8, BLACK, -7.6, ground + 1.45, z, 6), cyl(0.04, 0.22, 1.6, BLACK, -7.6, ground + 2.1, z, 8));
  const white = [], leafy = [];
  for (const z of [-25.4, -19.4, -13.0, -7.4]) {
    parts.push(box(1.6, 0.6, 0.6, 0xf2f1ec, -5.0, ground + 0.3, z), box(1.66, 0.05, 0.66, 0xdedcd4, -5.0, ground + 0.6, z), box(1.46, 0.04, 0.46, 0x3a2c20, -5.0, ground + 0.61, z));
    for (let i = 0; i < 9; i++) { const p = { x: -5.62 + i * 0.155, y: ground + 0.6, z: z + (i % 2 ? 0.12 : -0.12), ry: i * 2.1 }; leafy.push({ ...p, s: 0.42 + rnd() * 0.12 }); if (i % 2) white.push({ ...p, s: 0.62 }); }
  }
  g.add(mesh(merge(parts)), instances(shrub(819, [0x3f7f2c, 0x5c9a34]), leafMaterial, leafy, false), instances(flowerClump(820, 0xfaf6ea), leafMaterial, white, false));
}
