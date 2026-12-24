// Building fronts with real depth: framed windows, balconies with rails, glass
// walls, shopfronts with awnings, air conditioners and rooftop water tanks.
// Footprints come from the map; the fronts themselves are invented.
import { lightWindows, glowAtNight, MIRRORS, floodlit } from './paint.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, box, cyl, mesh, instances, paint } from './kit.js';
import { grain3d } from './textures.js';
import { MAT } from './materials.js';
import { shrub, leafMaterial } from './plants.js';
import { shopPane, shopMaterial } from './melinhsquare.js';

const random = rng(2026);
const FLOOR = 3.3, SHOP = 3.8, TILE = 140, NEAR = 260;

const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
const wall = floodlit(grain3d(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }), 'mossy_rock', 1.6, 0.12), 0xffbe80, 0.3, 24, 0.35);   // warm light on the walls after dark
const glass = lightWindows(new THREE.MeshStandardMaterial({ roughness: 0.06, metalness: 0.45 }), undefined, undefined, true);   // warm lamps only: the white ones flared
// three ignores envMapIntensity when the material borrows scene.environment, so the window glass takes the mirror map
// (sky, skyline, land) from look.js like the towers, at a softer strength
MIRRORS.push([glass, 2.0]);
// what you see through the shop windows: the twelve painted rooms of shopMaterial() (melinhsquare.js). Each tile of the city draws four of them
// (as many draws as before), a different four from the tile beside it. Drawn only near the camera, in front of the plain glass that far shops keep.
const DISPLAYS = 4;
const displayPane = (k) => shopPane(2.5, 2.42, 0, 1.33, 0.055, k);
const cloth = new THREE.MeshStandardMaterial({ roughness: 0.7 });
// frames: painted steel on houses and shops, anodised aluminium on curtain walls; trims are cast concrete
const FRAME = { window: MAT.paintedMetal(), balcony: MAT.paintedMetal(), curtain: MAT.brushedMetal({ roughness: 0.3, metalness: 0.9 }), shop: MAT.paintedMetal(), shutter: MAT.paintedMetal(), arch: MAT.paintedMetal(), ribbon: MAT.paintedMetal() };
const concrete = MAT.concrete();

const pane = (w, h, y, z) => new THREE.PlaneGeometry(w, h).translate(0, y, z);

// every module is drawn for a bay 3 m wide, facing +z, floor at y = 0
function windowModule() {
  const f = 0xf1ede4;
  return {
    frame: mergeGeometries([
      box(1.9, 0.09, 0.22, f, 0, 2.52, 0.1), box(2.1, 0.1, 0.34, 0xd9d3c6, 0, 0.82, 0.15),
      box(0.09, 1.66, 0.2, f, -0.9, 1.67, 0.1), box(0.09, 1.66, 0.2, f, 0.9, 1.67, 0.1),
      box(0.05, 1.62, 0.05, f, 0, 1.67, 0.07), box(1.75, 0.05, 0.05, f, 0, 2.05, 0.07),
      box(2.2, 0.07, 0.5, 0xcfc8b8, 0, 2.68, 0.24),
    ]),
    glass: pane(1.75, 1.64, 1.67, 0.035),
  };
}
function balconyModule() {
  const f = 0x4a4d52, parts = [
    box(2.86, 0.16, 1.0, 0xe6e0d2, 0, 0.05, 0.5), box(2.9, 0.05, 1.04, 0xbdb6a6, 0, 0.15, 0.5),
    box(2.8, 0.05, 0.05, f, 0, 1.15, 0.97), box(2.8, 0.03, 0.03, f, 0, 0.3, 0.97),
    box(1.95, 0.1, 0.18, 0xf1ede4, 0, 2.56, 0.08), box(0.1, 2.36, 0.18, 0xf1ede4, -0.93, 1.35, 0.08), box(0.1, 2.36, 0.18, 0xf1ede4, 0.93, 1.35, 0.08),
    box(0.06, 2.34, 0.06, 0xf1ede4, 0, 1.35, 0.06), box(0.06, 2.34, 0.06, 0xf1ede4, -0.46, 1.35, 0.06), box(0.06, 2.34, 0.06, 0xf1ede4, 0.46, 1.35, 0.06),
  ];
  for (let x = -1.38; x <= 1.39; x += 0.23) parts.push(box(0.025, 0.95, 0.025, f, x, 0.66, 0.97));
  for (const x of [-1.38, 1.38]) parts.push(box(0.04, 0.04, 0.95, f, x, 1.15, 0.5));
  // pot plants
  for (const x of [-1.05, 1.1]) parts.push(cyl(0.16, 0.12, 0.28, 0xa85a38, x, 0.32, 0.62, 10), cyl(0.05, 0.22, 0.45, 0x3f6b26, x, 0.66, 0.62, 8));
  return { frame: mergeGeometries(parts), glass: pane(1.8, 2.34, 1.35, 0.035) };
}
function curtainModule() {
  const f = 0xaeb8bf;
  return {
    // a floor slab edge, a dark enamelled spandrel, deep mullions and fins, and a sunshade over the vision glass
    frame: mergeGeometries([
      box(3, 0.36, 0.3, 0x6e7b84, 0, 0.18, 0.15), box(3.02, 0.05, 0.34, 0xdfe4e6, 0, 0.38, 0.17), box(2.9, 0.72, 0.06, 0x44586a, 0, 0.76, 0.05),
      box(0.1, FLOOR, 0.3, f, -1.46, FLOOR / 2, 0.15), box(0.05, FLOOR - 0.4, 0.18, f, -0.5, FLOOR / 2 + 0.2, 0.09), box(0.05, FLOOR - 0.4, 0.18, f, 0.5, FLOOR / 2 + 0.2, 0.09),
      box(3, 0.04, 0.09, f, 0, 2.45, 0.05), box(2.9, 0.04, 0.36, 0xcfd6da, 0, 3.0, 0.2),
    ]),
    glass: pane(2.98, FLOOR, FLOOR / 2, 0.02),
  };
}
function shopModule() {
  const f = 0x35383d;
  return {
    frame: mergeGeometries([
      box(0.28, SHOP, 0.3, 0xd8d0be, -1.4, SHOP / 2, 0.15), box(2.5, 0.12, 0.14, f, 0, 2.55, 0.08),
      box(0.07, 2.5, 0.12, f, -0.42, 1.28, 0.07), box(0.07, 2.5, 0.12, f, 0.42, 1.28, 0.07), box(0.8, 0.07, 0.1, f, 0, 2.15, 0.07), box(0.8, 0.22, 0.09, f, 0, 0.23, 0.07), box(0.04, 0.5, 0.05, 0xd9b56a, 0.3, 1.15, 0.15),
      box(0.86, 0.34, 0.1, 0x6a4a32, -0.84, 0.29, 0.07), box(0.86, 0.34, 0.1, 0x6a4a32, 0.84, 0.29, 0.07),
      box(2.9, 0.12, 0.45, 0xb9b2a2, 0, 0.06, 0.22),
    ]),
    glass: pane(2.5, 2.5, 1.3, 0.04),
    // sign board and a sloping awning take the shop's own colour
    colour: mergeGeometries([
      new THREE.BoxGeometry(2.6, 0.62, 0.1).translate(0, 3.25, 0.2),
      new THREE.BoxGeometry(2.7, 0.05, 1.0).rotateX(0.28).translate(0, 2.68, 0.52),
      new THREE.BoxGeometry(2.7, 0.2, 0.03).translate(0, 2.44, 1.0),
    ]),
  };
}
// colonial-style window: a tall arched opening with a stone surround, a keystone and a sill (the French-period blocks of Tôn Đức Thắng)
function archModule() {
  const f = 0xece4d2, st = 0xcfc5ad;
  return {
    frame: mergeGeometries([
      box(0.2, 1.5, 0.22, f, -0.95, 1.3, 0.1), box(0.2, 1.5, 0.22, f, 0.95, 1.3, 0.1), box(2.3, 0.12, 0.4, st, 0, 0.5, 0.2),
      paint(new THREE.TorusGeometry(0.95, 0.1, 6, 18, Math.PI).translate(0, 2.05, 0.1), f), box(0.28, 0.3, 0.26, st, 0, 3.1, 0.12),
      box(1.7, 0.05, 0.05, f, 0, 1.6, 0.06), box(0.05, 2.3, 0.05, f, 0, 1.65, 0.06), box(2.4, 0.1, 0.3, st, 0, 0.1, 0.1),
    ]),
    glass: mergeGeometries([pane(1.7, 1.55, 1.3, 0.035), new THREE.CircleGeometry(0.85, 16, 0, Math.PI).translate(0, 2.07, 0.035)]),
  };
}
// shuttered window: a plain opening with a pair of louvred shutters folded back and a small planter on the sill
function shutterModule() {
  const f = 0xf1ede4, sh = 0x56705a, parts = [
    box(1.7, 0.09, 0.2, f, 0, 2.52, 0.1), box(0.09, 1.66, 0.2, f, -0.85, 1.67, 0.1), box(0.09, 1.66, 0.2, f, 0.85, 1.67, 0.1), box(0.05, 1.62, 0.05, f, 0, 1.67, 0.07),
    box(1.9, 0.1, 0.34, 0xd9d3c6, 0, 0.82, 0.15), box(1.1, 0.24, 0.26, 0x8a5a3a, 0, 1.02, 0.4), box(1.0, 0.16, 0.2, 0x4a7a30, 0, 1.2, 0.4),
  ];
  for (const sx of [-1, 1]) {
    parts.push(box(0.55, 1.7, 0.05, sh, sx * 1.2, 1.67, 0.1), box(0.6, 0.05, 0.07, 0x3f5443, sx * 1.2, 2.55, 0.1), box(0.6, 0.05, 0.07, 0x3f5443, sx * 1.2, 0.8, 0.1));
    for (let y = 0.95; y < 2.5; y += 0.17) parts.push(box(0.5, 0.025, 0.07, 0x44604a, sx * 1.2, y, 0.14));
  }
  return { frame: mergeGeometries(parts), glass: pane(1.7, 1.64, 1.67, 0.035) };
}
// ribbon windows: a continuous band of glass between slab edges with a light spandrel and a slim sunshade (1970s offices and hotels)
function ribbonModule() {
  const f = 0xe6e2d8;
  return {
    frame: mergeGeometries([
      box(3, 0.32, 0.34, f, 0, 0.16, 0.17), box(2.96, 0.85, 0.08, 0xcdc8bb, 0, 0.74, 0.04), box(3, 0.05, 0.38, 0xd2cdc0, 0, 2.58, 0.19),
      box(0.07, 1.5, 0.12, 0x8a9096, -1.46, 1.75, 0.06), box(0.05, 1.5, 0.08, 0x8a9096, 0, 1.75, 0.05), box(0.07, 1.5, 0.12, 0x8a9096, 1.46, 1.75, 0.06),
    ]),
    glass: pane(2.96, 1.5, 1.75, 0.03),
  };
}
const MODULES = { window: windowModule(), balcony: balconyModule(), curtain: curtainModule(), shop: shopModule(), arch: archModule(), shutter: shutterModule(), ribbon: ribbonModule() };
const unit = mergeGeometries([
  box(0.8, 0.55, 0.3, 0xe4e4e0, 0, 0, 0.18), cyl(0.2, 0.2, 0.02, 0x6a6e72, -0.12, 0, 0.34, 20, Math.PI / 2),
  box(0.2, 0.4, 0.02, 0x9a9ea2, 0.25, 0, 0.34), box(0.06, 0.05, 0.3, 0x55585c, -0.3, -0.3, 0.15), box(0.06, 0.05, 0.3, 0x55585c, 0.3, -0.3, 0.15),
]);
// the shiny water tanks on nearly every Saigon roof
const tank = mergeGeometries([
  cyl(0.55, 0.55, 1.5, 0xdfe5ea, 0, 1.35, 0, 24, 0, Math.PI / 2), cyl(0.57, 0.57, 0.06, 0xb8c0c6, -0.45, 1.35, 0, 24, 0, Math.PI / 2), cyl(0.57, 0.57, 0.06, 0xb8c0c6, 0.45, 1.35, 0, 24, 0, Math.PI / 2),
  ...[-0.55, 0.55].flatMap((x) => [-0.4, 0.4].map((z) => box(0.07, 1.0, 0.07, 0x7a828a, x, 0.5, z))),
]);
const steel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.75 });

// each building keeps the painted colours it had before: [wall, windows]
const LOOKS = [
  [0xfbeccb, 0x3f7fa8], [0xf3bc94, 0x3d6f98], [0xcfe6da, 0x2f7a98],
  [0xfff6e6, 0x4f98c4], [0xc3d8dc, 0x4f98c4], [0xf6dc92, 0x4a8290],
];
const BLUE_GLASS = 4;
const SHOPS = [0xb8231c, 0x14609c, 0x1d7a4c, 0xe8a014, 0x7a2a6e, 0xd85a18, 0x1f2a44];

// A glass block is dressed as one of four kinds, picked from where it stands (no random number, so the other fronts stay as they were):
// white fins that rise past the roof, a warm stone grid with a two-floor crown, bronze piers with planted ledges, pale slabs with open corners.
const DRESS = [
  { glass: 0x5f9fc0, pier: 0xf2f3ef, band: 0xdfe4e6, corner: 0xf2f3ef, base: 0xcfc6b4 },
  { glass: 0x4c8f98, pier: 0xe3cfae, band: 0xefe0c4, corner: 0xd8c19c, base: 0xb9a07c },
  { glass: 0x6d93a6, pier: 0x8a6a4c, band: 0xb8956e, corner: 0x6f543c, base: 0xd9cdb8 },
  { glass: 0x86aebd, pier: 0xc7ced2, band: 0xf4f2ea, corner: 0xaeb8be, base: 0x9aa2a6 },
];
const dressOf = (cx, cz) => Math.abs(Math.round(cx * 3 + cz * 5)) % DRESS.length;
function dressFront(kind, o, trims, glows, leaves) {   // one straight front: o = { at(u, out) => [x, z], length, height, ry, width, bays }
  const D = DRESS[kind], { length: L, height: H, ry, width, bays } = o, put = (list, w, h, d, color, u, y, out) => { const [x, z] = o.at(u, out); list.push(box(w, h, d, color, x, y, z, ry)); };
  const top = SHOP + Math.floor((H + 0.4 - SHOP) / FLOOR) * FLOOR, step = kind === 1 ? 3 : 2;
  for (let b = 0; b <= bays; b += 1) if (b % step === 0 || b === bays) {
    const u = -L / 2 + b * width;
    if (kind === 0) put(trims, 0.32, H - SHOP + 3.2, 0.85, D.pier, u, SHOP + (H - SHOP + 3.2) / 2, 0.4);
    if (kind === 1) put(trims, 0.95, H - SHOP + 0.4, 0.6, D.pier, u, SHOP + (H - SHOP) / 2, 0.28);
    if (kind === 2) put(trims, 0.5, H - SHOP + 1.4, 0.7, D.pier, u, SHOP + (H - SHOP + 1.4) / 2, 0.33);
  }
  let f = 0; for (let y = SHOP; y <= top; y += FLOOR, f++) {
    if (kind === 1 && f % 3 === 0) put(trims, L + 0.5, 0.95, 0.75, D.band, 0, y, 0.34);
    if (kind === 3) put(trims, L + 0.9, 0.62, 0.95, D.band, 0, y, 0.42);
    if (kind === 2 && f && f % 5 === 0 && y < H - 4) {   // a planted ledge
      put(trims, L - 0.6, 0.55, 1.3, D.band, 0, y + 0.2, 0.65); put(glows, L - 1, 0.08, 0.08, 0xffd9a0, 0, y - 0.14, 1.2);
      for (let u = -L / 2 + 0.9; u < L / 2 - 0.6; u += 1.15) { const [x, z] = o.at(u + Math.sin(u * 5) * 0.25, 0.85); leaves.push({ x, y: y + 0.45, z, ry: u * 2.3, s: 0.8 + 0.35 * Math.abs(Math.sin(u * 3.1)) }); }
    }
  }
  if (kind === 0) put(trims, L, 0.35, 0.5, D.band, 0, H + 3, 0.4);
  if (kind === 1) { put(trims, L + 0.7, 1.5, 0.9, D.band, 0, H - 0.1, 0.36); put(trims, L + 1.3, 0.3, 1.3, 0xfaf0da, 0, H + 0.8, 0.4); }
  if (kind === 3) put(trims, L + 1.6, 0.35, 1.9, 0xfaf8f0, 0, H + 1, 0.6);
  put(trims, L + 0.5, 0.75, 1, D.base, 0, SHOP - 0.1, 0.45); put(glows, L, 0.1, 0.1, 0xffdcae, 0, H + (kind === 0 ? 2.72 : 0.5), kind === 0 ? 0.7 : 1.1);
}

export function facades(group, list) {
  const tiles = new Map();
  let hidden = null;   // a block that is left out: it still uses its random numbers, but its parts go nowhere
  const tileAt = (x, z) => {
    if (hidden) return hidden;
    const key = `${Math.floor(x / TILE)},${Math.floor(z / TILE)}`;
    if (!tiles.has(key)) tiles.set(key, { window: [], balcony: [], curtain: [], shop: [], arch: [], shutter: [], ribbon: [], unit: [], tank: [], centre: new THREE.Vector3((Math.floor(x / TILE) + 0.5) * TILE, 0, (Math.floor(z / TILE) + 0.5) * TILE) });
    return tiles.get(key);
  };
  const walls = [], trims = [], glows = [], leaves = [];

  for (const { ring, height, look, gone } of list) {
    const kept = [walls.length, trims.length, glows.length, leaves.length];
    hidden = gone ? { window: [], balcony: [], curtain: [], shop: [], arch: [], shutter: [], ribbon: [], unit: [], tank: [] } : null;
    let area = 0;
    ring.forEach(([x, z], i) => {
      const [nx, nz] = ring[(i + 1) % ring.length];
      area += x * nz - nx * z;
    });
    const out = area > 0 ? 1 : -1; // which way is outside
    const tall = look === BLUE_GLASS && height > 30, mid = height > 19;
    const kind = tall ? dressOf(ring[0][0], ring[0][1]) : 0, wallColour = LOOKS[look][0], glassColour = tall ? DRESS[kind].glass : LOOKS[look][1];
    // a mix of window styles so a row of blocks does not repeat: arched colonial fronts on the cream and yellow ones, shutters on the low pastel houses,
    // ribbon windows on the plain offices, balconies on the mid-rise flats
    const roll = random(), warm = look === 0 || look === 5 || look === 1;
    const style = tall ? 'curtain' : mid && roll < 0.4 ? 'balcony' : warm && roll < 0.5 ? 'arch' : !mid && roll < 0.7 ? 'shutter' : roll < 0.85 ? 'ribbon' : 'window';
    const shopColour = random.pick(SHOPS);

    const shape = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
    const body = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false }).rotateX(-Math.PI / 2);
    body.deleteAttribute('uv');
    const c = new THREE.Color(wallColour), col = new Float32Array(body.attributes.position.count * 3);
    for (let i = 0; i < col.length; i += 3) col.set([c.r, c.g, c.b], i);
    body.setAttribute('color', new THREE.BufferAttribute(col, 3));
    walls.push(body);

    ring.forEach(([ax, az], i) => {
      const [bx, bz] = ring[(i + 1) % ring.length];
      const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
      if (length < 0.6) return;
      const nx = (dz / length) * out, nz = (-dx / length) * out, ry = Math.atan2(nx, nz);
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      // parapet and floor bands
      trims.push(box(length + 0.3, 0.55, 0.35, 0xd6cfbf, mx, height + 0.25, mz, ry), box(length + 0.4, 0.09, 0.45, 0xb9b1a0, mx, height + 0.56, mz, ry));
      if (!tall) trims.push(box(length, 0.22, 0.3, 0xcfc6b2, mx + nx * 0.06, SHOP, mz + nz * 0.06, ry));
      const bays = Math.floor(length / 2.4);
      if (!bays) return;
      const width = length / bays;
      if (tall) dressFront(kind, { at: (u, d) => [mx + (dx / length) * u + nx * d, mz + (dz / length) * u + nz * d], length, height, ry, width, bays }, trims, glows, leaves);
      for (let b = 0; b < bays; b++) {
        const k = (b + 0.5) / bays, x = ax + dx * k, z = az + dz * k;
        const tile = tileAt(x, z);
        const at = (y, color) => ({ x, y, z, ry, sx: width / 3, sy: 1, sz: 1, color });
        tile.shop.push(at(0, random() < 0.7 ? shopColour : random.pick(SHOPS)));
        for (let y = SHOP; y + FLOOR <= height + 0.4; y += FLOOR) {
          const shade = new THREE.Color(glassColour).multiplyScalar(random.range(tall ? 0.95 : 0.9, tall ? 1.05 : 1.15) * (1 + (tall ? 0.05 : 0) * Math.sin(y * 0.9 + look * 2.1)));
          if (!tall && random() < 0.07) shade.set(0xb89a6a); // a drawn curtain
          tile[style].push(at(y, shade.getHex()));
          if (!tall && random() < 0.14) tile.unit.push({ x: x + nx * 0.05 + (dx / length) * width * 0.28, y: y + 0.45, z: z + nz * 0.05 + (dz / length) * width * 0.28, ry });
        }
      }
    });

    const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    if (tall) {
      if (ring.length <= 16) ring.forEach(([x, z]) => trims.push(box(1.1, height + 0.4, 1.1, DRESS[kind].corner, x, (height + 0.4) / 2, z)));
      // the crown: a plant enclosure with louvres, a setback above it and a mast
      const e = THREE.MathUtils.clamp(Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) * 0.4, 4, 14);
      trims.push(box(e, 3.4, e, 0xcfd4d9, cx, height + 2.3, cz), box(e * 0.6, 1.4, e * 0.6, 0xe4e7ea, cx, height + 4.7, cz), cyl(0.07, 0.1, 6, 0xb9bfc7, cx, height + 8.4, cz, 6));
      for (let i = 0; i < 3; i++) trims.push(box(e + 0.12, 0.16, e + 0.12, 0x6e7b84, cx, height + 1.4 + i * 0.9, cz));
    }
    for (let i = 0; i < (tall ? 1 : 1 + Math.floor(random() * 3)); i++) {
      const x = cx + random.range(-4, 4), z = cz + random.range(-4, 4);
      tileAt(x, z).tank.push({ x, y: height, z, ry: random() * 6.3 });
    }
    if (gone) [walls.length, trims.length, glows.length, leaves.length] = kept;
  }

  if (walls.length) group.add(mesh(mergeGeometries(walls), wall));
  if (trims.length) group.add(mesh(mergeGeometries(trims), concrete));
  if (glows.length) group.add(mesh(mergeGeometries(glows), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), 0xffcf96, 1.1), false));
  if (leaves.length) group.add(instances(shrub(419, [0x3f7a2c, 0x568f36]), leafMaterial, leaves, false));

  // each tile has a full-detail set and, for far away, the glass alone
  const levels = [];
  for (const tile of tiles.values()) {
    const detail = new THREE.Group();
    const flat = (items) => items.map(({ color, ...rest }) => rest);
    for (const [name, parts] of Object.entries(MODULES)) {
      const items = tile[name];
      if (!items.length) continue;
      detail.add(instances(parts.frame, FRAME[name], flat(items), false));
      if (name === 'shop') for (let k = 0; k < DISPLAYS; k++) { const some = flat(items).filter((it) => Math.abs(Math.floor(it.x * 1.7 + it.z * 2.3)) % DISPLAYS === k); if (some.length) detail.add(instances(displayPane(k * 3 + Math.abs(Math.round(items[0].x * 0.31 + items[0].z * 0.17)) % 12), shopMaterial(), some, false)); }
      if (parts.colour) detail.add(instances(parts.colour, cloth, items, false));
      group.add(instances(parts.glass, glass, name === 'shop' ? items.map((it) => ({ ...it, color: 0x2a343c })) : items, false));
    }
    if (tile.unit.length) detail.add(instances(unit, solid, tile.unit, false));
    if (tile.tank.length) detail.add(instances(tank, steel, tile.tank, false));
    group.add(detail);
    levels.push({ detail, centre: tile.centre });
  }
  return levels;
}

// swap by distance; the detail of far tiles is smaller than a pixel anyway
export function showNear(levels, camera) {
  // window frames, balconies and shop fronts only matter close up: the radius grows with height up to 250 m,
  // and from above 450 m only the glass is drawn (the frames are under a pixel there)
  const y = camera.position.y, reach = y > 450 ? 0 : NEAR + Math.min(y, 250) * 1.2;
  for (const { detail, centre } of levels) detail.visible = Math.hypot(centre.x - camera.position.x, centre.z - camera.position.z) < reach;
}
