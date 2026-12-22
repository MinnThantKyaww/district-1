// The Galleria Residence, the first phase of The Metropole Thủ Thiêm (SonKim Land,
// lot 1.16 at the foot of the Ba Son bridge ramp, facing the river).
// What is known: three 12-storey towers named Hermitage, Louvre and Prado over a
// four-storey base of shops, the amenity floors (pool, gym, lounges) on levels 3
// and 4 looking over the river, a basement for cars; the two footprints are from
// OpenStreetMap, the lot's four roads from the sales material.
// What the photos show: a base of rust-bronze framed glass under deep pale slab
// edges, with the name in gold letters on a dark stone wall among trees; towers
// of dark grey frames and floor-to-ceiling glass with pale slab lines, glass
// balconies and green terraces that step back as they rise, and a loft floor
// at the top. The courtyard pool deck, the planting and the exact setbacks are
// judged by eye, not measured.
import * as THREE from 'three';
import { v3, box, cyl, ball, merge, mesh, instances, canvasTexture, rng, paint, inside } from './kit.js';
import { shadeTree, plant, shrub, flowerClump, leafMaterial } from './plants.js';
import { GALLERIA_N, GALLERIA_S, GALLERIA_W, GALLERIA_W_TOWER, GALLERIA_COURT } from './layout.js';
import { glowAtNight } from './paint.js';
import { water, tileMat, pavers } from './residence.js';

const random = rng(116);
const std = (o) => new THREE.MeshStandardMaterial(o);
import { coatedGlass } from './materials.js';
export const flat = (list) => merge(list.map((g) => (g.index ? g.toNonIndexed() : g)));
const tone = (hex, l) => new THREE.Color(hex).offsetHSL(0, 0, l).getStyle();
export const shell = (geo, mat, cast = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
};

// ---- heights, in metres ----
const GF = 5.0, L2 = 8.6, L3 = 12.2, BASE = 16.0; // top of floors 1, 2, 3 and 4 (the base)
const FLOOR = 3.4;
const R0 = BASE + 0.82;        // the paved roof of the base
const S1 = R0 + FLOOR * 4;     // floors 5-8
const S2 = S1 + FLOOR * 3;     // floors 9-11
const TOP = S2 + 6.2;          // the loft floor, 6.2 m ceilings
const DECK = L2;               // the amenity deck in the courtyard

const BRONZE = 0x7a4f3a, STONE = 0xdad4c7, GRANITE = 0x35332f, DARK = 0x2b2f34, GOLD = 0xd8b45a, TEAK = 0x9a6b40;

export const matte = std({ vertexColors: true, roughness: 0.78 });
export const satin = std({ vertexColors: true, roughness: 0.45, metalness: 0.2 });
const metal = std({ vertexColors: true, roughness: 0.36, metalness: 0.6 });
export const railMat = std({ color: 0xa9d6dc, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });

// ---- outlines: [x, z] rings turned so that the wall normal points outward ----
const area = (r) => r.reduce((s, [x, z], i) => { const [x2, z2] = r[(i + 1) % r.length]; return s + x * z2 - x2 * z; }, 0) / 2;
export const orient = (r) => (area(r) > 0 ? r.slice().reverse() : r.slice());
export function sides(ring) {
  return ring.map(([x, z], i) => {
    const [x2, z2] = ring[(i + 1) % ring.length], len = Math.hypot(x2 - x, z2 - z), tx = (x2 - x) / len, tz = (z2 - z) / len;
    return { x, z, x2, z2, len, tx, tz, nx: -tz, nz: tx, ry: Math.atan2(-tz, tx) };
  });
}
// the outline moved in by d metres (out when d is below zero)
export function inset(ring, d) {
  const s = sides(ring), n = ring.length;
  return ring.map((_, i) => {
    const a = s[(i + n - 1) % n], b = s[i];
    const pa = [a.x - a.nx * d, a.z - a.nz * d], pb = [b.x - b.nx * d, b.z - b.nz * d];
    const den = a.tx * b.tz - a.tz * b.tx;
    if (Math.abs(den) < 1e-4) return pb;
    const t = ((pb[0] - pa[0]) * b.tz - (pb[1] - pa[1]) * b.tx) / den;
    return [pa[0] + a.tx * t, pa[1] + a.tz * t];
  });
}
const RINGS = [orient(GALLERIA_N), orient(GALLERIA_S), orient(GALLERIA_W)];
const TOWERS = [RINGS[0], RINGS[1], orient(GALLERIA_W_TOWER)];   // where the tower stands on each base
const COURT = orient(GALLERIA_COURT);

// a wall round a ring, the picture laid out in metres
export function walls(ring, y0, y1, tileW, tileH) {
  const pos = [], uv = [], idx = [];
  let along = 0;
  ring.forEach(([x, z], i) => {
    const [x2, z2] = ring[(i + 1) % ring.length];
    const len = Math.hypot(x2 - x, z2 - z), n = pos.length / 3;
    pos.push(x, y0, z, x2, y0, z2, x2, y1, z2, x, y1, z);
    uv.push(along / tileW, 0, (along + len) / tileW, 0, (along + len) / tileW, (y1 - y0) / tileH, along / tileW, (y1 - y0) / tileH);
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    along += len;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export function ribbon(points, y0, y1, closed = true) {
  const pos = [], n = closed ? points.length : points.length - 1;
  for (let i = 0; i < n; i++) {
    const [ax, az] = points[i], [bx, bz] = points[(i + 1) % points.length];
    pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
export function floor(ring, y, holes = []) {
  const shape = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const h of holes) shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
  return new THREE.ShapeGeometry(shape, 1).rotateX(-Math.PI / 2).translate(0, y, 0);
}
// a slab between two rings, its top at `top`, h thick
export function ringSlab(outer, innerRing, top, h, color) {
  const shape = new THREE.Shape(outer.map(([x, z]) => new THREE.Vector2(x, z)));
  if (innerRing) shape.holes.push(new THREE.Path(innerRing.map(([x, z]) => new THREE.Vector2(x, z))));
  return paint(new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, top, 0), color);
}
// a point beside a side: d along it, `out` metres outward
export const beside = (s, d, out = 0) => [s.x + s.tx * d + s.nx * out, s.z + s.tz * d + s.nz * out];
const facesCourt = (s, k = 3) => inside(COURT, (s.x + s.x2) / 2 + s.nx * k, (s.z + s.z2) / 2 + s.nz * k);

// ---- surfaces ----
// the tower wall: one bay (3.6 m) by one floor (3.4 m), eight bays and two floors
// to a sheet. Each floor: a pale slab edge, a pane of floor-to-ceiling glass in
// dark frames (each pane its own tint, some with curtains, blinds or a light on),
// a dark soffit under the slab above.
const BAY = 3.6;
export function towerWall(kind, rows = 2, strength = 1.15) {
  const tall = kind === 'loft';
  const W = 128, H = tall ? 256 : 128, COLS = 8, ROWS = tall ? 1 : rows, cells = [];
  const tints = ['#5f87a8', '#4a7596', '#7ba0bd', '#3c607e', '#6c8aa0', '#557b99'];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    cells.push({
      c, r, tint: random.pick(tints), shade: random.range(-0.07, 0.07), tilt: [random.range(-1, 1), random.range(-1, 1)],
      rough: random.range(0.05, 0.22), curtain: random() < 0.2, blind: random() < 0.16 ? random.range(0.2, 0.7) : 0, room: random(),
      panel: !tall && random() < 0.08, light: random() < 0.38 ? random.pick(['#ffd08a', '#ffc26a', '#fff0d0', '#ffe2b0', '#b8d4ff']) : null,
    });
  }
  const box_ = (k) => ({ x: k.c * W, y: k.r * H });
  const map = canvasTexture(W * COLS, H * ROWS, (c) => {
    c.fillStyle = '#dad4c6';
    c.fillRect(0, 0, W * COLS, H * ROWS);
    for (const k of cells) {
      const { x, y } = box_(k);
      // soffit shadow, then the glazed opening, then the slab edge below
      c.fillStyle = '#d2ccbe';
      c.fillRect(x, y + H - 15, W, 15);
      c.fillStyle = 'rgba(70,64,52,0.5)';
      c.fillRect(x, y + H - 15, W, 2);
      const top = 7, bottom = H - 16, left = 5, right = W - 5;
      c.fillStyle = '#292d32';
      c.fillRect(x + left - 3, y + top - 2, right - left + 6, bottom - top + 4);
      if (k.panel) {
        c.fillStyle = '#3b4046';
        c.fillRect(x + left, y + top, right - left, bottom - top);
        c.fillStyle = 'rgba(255,255,255,0.05)';
        for (let s = 0; s < W; s += 9) c.fillRect(x + left + s, y + top, 2, bottom - top);
        continue;
      }
      for (let p = 0; p < 2; p++) {
        const px = x + left + p * ((right - left) / 2) + 2, pw = (right - left) / 2 - 4;
        const g = c.createLinearGradient(px, y + top, px + pw * 0.6, y + bottom);
        g.addColorStop(0, tone(k.tint, 0.17 + k.shade));
        g.addColorStop(0.5, tone(k.tint, k.shade));
        g.addColorStop(1, tone(k.tint, -0.16 + k.shade));
        c.fillStyle = g;
        c.fillRect(px, y + top + 2, pw, bottom - top - 4);
        if (k.room < 0.5) {
          c.fillStyle = 'rgba(10,14,20,0.26)';
          c.fillRect(px + pw * k.room, y + bottom - 24, pw * 0.5, 20);
        }
        if (k.blind) {
          c.fillStyle = 'rgba(228,220,204,0.62)';
          c.fillRect(px, y + top + 2, pw, (bottom - top) * k.blind);
        } else if (k.curtain) {
          c.fillStyle = 'rgba(238,232,216,0.5)';
          c.fillRect(px, y + top + 2, pw * 0.3, bottom - top - 4);
          c.fillRect(px + pw * 0.72, y + top + 2, pw * 0.28, bottom - top - 4);
        }
        // a reflection streak across the pane
        c.fillStyle = 'rgba(255,255,255,0.09)';
        c.beginPath();
        c.moveTo(px + pw * 0.15, y + top + 2);
        c.lineTo(px + pw * 0.5, y + top + 2);
        c.lineTo(px + pw * 0.2, y + bottom - 2);
        c.lineTo(px, y + bottom - 2);
        c.fill();
      }
      // the mullion down the middle and a fixed rail across the lower third
      c.fillStyle = '#23272b';
      c.fillRect(x + W / 2 - 2, y + top, 4, bottom - top);
      c.fillRect(x + left, y + Math.round(bottom - (tall ? 0.42 : 0.27) * H), right - left, 3);
    }
  });
  const glow = canvasTexture(W * COLS, H * ROWS, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, W * COLS, H * ROWS);
    for (const k of cells) {
      if (!k.light || k.panel) continue;
      const { x, y } = box_(k);
      c.fillStyle = k.light;
      c.fillRect(x + 8, y + 9, W - 16, H - 27);
      if (k.blind) {
        c.fillStyle = 'rgba(0,0,0,0.5)';
        c.fillRect(x + 8, y + 9, W - 16, (H - 27) * k.blind);
      }
    }
  });
  const normalMap = canvasTexture(W * COLS, H * ROWS, (c) => {
    c.fillStyle = 'rgb(128,128,255)';
    c.fillRect(0, 0, W * COLS, H * ROWS);
    for (const k of cells) {
      const { x, y } = box_(k);
      c.fillStyle = `rgb(${Math.round(128 + k.tilt[0] * 15)},${Math.round(128 + k.tilt[1] * 15)},250)`;
      c.fillRect(x + 8, y + 9, W - 16, H - 27);
    }
  }, { srgb: false });
  const roughnessMap = canvasTexture(W * COLS, H * ROWS, (c) => {
    c.fillStyle = 'rgb(190,190,190)'; // concrete is rough
    c.fillRect(0, 0, W * COLS, H * ROWS);
    for (const k of cells) {
      const { x, y } = box_(k), v = Math.round(k.rough * 255);
      c.fillStyle = `rgb(${v},${v},${v})`;
      c.fillRect(x + 8, y + 9, W - 16, H - 27);
    }
  }, { srgb: false });
  // only the panes carry the mirror coating; slab edges and soffits stay plain concrete
  const specularColorMap = canvasTexture(W * COLS, H * ROWS, (c) => {
    c.fillStyle = 'rgb(40,40,40)';
    c.fillRect(0, 0, W * COLS, H * ROWS);
    c.fillStyle = '#fff';
    for (const k of cells) { const { x, y } = box_(k); c.fillRect(x + 8, y + 9, W - 16, H - 27); }
  });
  const m = coatedGlass({ map, normalMap, roughnessMap, specularColorMap, emissiveMap: glow, color: 0xa0a6ae, mirror: 1.6 });
  return glowAtNight(m, 0xffffff, strength);
}

// the base: floor-to-ceiling glass in rust-bronze frames. Shop fronts below
// (warm light inside, a dark transom band for signs), a grid of tall panes above.
function baseWall(kind) {
  const bays = 4, W = 128, H = 256, cells = [];
  const tints = kind === 'shop' ? ['#d8b888', '#e6caa0', '#c8a470', '#9aaaa8', '#eed8b4'] : ['#6f8f9c', '#5f8190', '#7fa0ac', '#53707e', '#86a4b0'];
  for (let i = 0; i < bays; i++) cells.push({ i, tint: random.pick(tints), shade: random.range(-0.06, 0.06), room: random(), light: random() < (kind === 'shop' ? 0.8 : 0.3) ? random.pick(['#ffd08a', '#ffc26a', '#fff0d0', '#ffe2b0']) : null, tilt: [random.range(-1, 1), random.range(-1, 1)] });
  const frame = '#8a5438';
  const map = canvasTexture(W * bays, H, (c) => {
    c.fillStyle = frame;
    c.fillRect(0, 0, W * bays, H);
    for (const k of cells) {
      const x = k.i * W;
      const g = c.createLinearGradient(x, 0, x + W * 0.6, H);
      g.addColorStop(0, tone(k.tint, 0.15 + k.shade));
      g.addColorStop(1, tone(k.tint, -0.14 + k.shade));
      // a tall pane, then (shops) a transom band above it
      const hTop = kind === 'shop' ? 52 : 6;
      c.fillStyle = g;
      c.fillRect(x + 7, hTop, W - 14, H - hTop - 8);
      if (kind === 'shop') {
        c.fillStyle = '#2a2420';
        c.fillRect(x + 5, 6, W - 10, hTop - 12);
        c.fillStyle = frame;
        c.fillRect(x + 4, hTop - 6, W - 8, 4);
      }
      if (k.room < 0.5) {
        c.fillStyle = 'rgba(30,22,14,0.25)';
        c.fillRect(x + 10 + k.room * 60, H - 74, 54, 60);
      }
      c.fillStyle = 'rgba(255,255,255,0.1)';
      c.beginPath();
      c.moveTo(x + 24, hTop);
      c.lineTo(x + 58, hTop);
      c.lineTo(x + 22, H - 6);
      c.lineTo(x + 6, H - 6);
      c.fill();
      c.fillStyle = frame;
      c.fillRect(x + W / 2 - 3, hTop, 6, H - hTop); // a mullion
      c.fillRect(x, 0, 6, H);
    }
  });
  const glow = canvasTexture(W * bays, H, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, W * bays, H);
    for (const k of cells) {
      if (!k.light) continue;
      c.fillStyle = k.light;
      c.fillRect(k.i * W + 8, kind === 'shop' ? 56 : 9, W - 16, H - (kind === 'shop' ? 66 : 19));
    }
  });
  const normalMap = canvasTexture(W * bays, H, (c) => {
    c.fillStyle = 'rgb(128,128,255)';
    c.fillRect(0, 0, W * bays, H);
    for (const k of cells) {
      c.fillStyle = `rgb(${Math.round(128 + k.tilt[0] * 15)},${Math.round(128 + k.tilt[1] * 15)},250)`;
      c.fillRect(k.i * W + 5, 6, W - 10, H - 12);
    }
  }, { srgb: false });
  // the upper base floors are coated glass like the towers; the shop fronts stay clear so the shops show
  const m = kind === 'shop' ? std({ map, normalMap, roughness: 0.2, metalness: 0.45, envMapIntensity: 1.4, emissiveMap: glow })
    : coatedGlass({ map, normalMap, roughness: 0.08, emissiveMap: glow, color: 0xa0a6ae, mirror: 1.4, specularColorMap: canvasTexture(W * bays, H, (c) => {
      c.fillStyle = 'rgb(40,40,40)'; c.fillRect(0, 0, W * bays, H);       // the rust-bronze frames stay metal-dull
      c.fillStyle = '#fff'; for (const k of cells) { c.fillRect(k.i * W + 7, 6, W / 2 - 10, H - 14); c.fillRect(k.i * W + W / 2 + 3, 6, W / 2 - 10, H - 14); }
    }) });
  return glowAtNight(m, 0xffffff, kind === 'shop' ? 0.9 : 0.65);
}

const wallTower = towerWall('tower', 2, 0.8), wallLoft = towerWall('loft', 2, 0.8);   // night windows 1.15 to 0.8: big white blocks glared next to the dark slabs
const wallShop = baseWall('shop'), wallBase = baseWall('base');
export const slabMat = std({ vertexColors: true, roughness: 0.6 });
const stoneMat = std({ vertexColors: true, roughness: 0.5, metalness: 0.05 });
const goldMat = glowAtNight(std({ color: GOLD, roughness: 0.3, metalness: 0.8 }), 0xd8a040, 0.3);
export const lamp = glowAtNight(std({ color: 0xfff0d0, roughness: 0.4 }), 0xffc878, 2.2);
export const ledge = glowAtNight(std({ color: 0xf3d9a0, roughness: 0.3 }), 0xffcf80, 1.2);
const soil = std({ color: 0x4a3a2a, roughness: 1 });

// ---- one building ----
function building(ring, index) {
  const tr = TOWERS[index];
  const g = new THREE.Group();
  const stone = [], dark = [], rails = [], posts = [];
  const sd = sides(ring);

  // 1 base: shop fronts under a deep canopy, then three floors of glass
  const arcade = inset(ring, 1.7), skin = inset(ring, 0.45);
  g.add(shell(walls(arcade, 0, GF, 14.4, GF), wallShop), shell(walls(skin, GF, BASE, 14.4, 3.6 * 3 / 3), wallBase));
  // the base is three floors tall above the canopy; the pattern is one tall pane high, so it reads as floor-high glass
  // slab edges: the canopy, each floor, the roof ledge
  stone.push(ringSlab(inset(ring, -0.25), inset(ring, 1.0), GF + 0.35, 0.7, STONE));
  stone.push(ringSlab(inset(ring, -0.15), inset(ring, 0.3), L2 + 0.25, 0.5, STONE));
  stone.push(ringSlab(inset(ring, -0.15), inset(ring, 0.3), L3 + 0.25, 0.5, STONE));
  stone.push(ringSlab(inset(ring, -0.3), inset(ring, 0.3), BASE + 0.35, 0.8, STONE));
  // a dark granite skirt where the glass meets the ground, and the arcade floor
  stone.push(ringSlab(ring, inset(ring, 1.7), 0.18, 0.25, 0xb8b2a4));
  const skirt = ribbon(arcade, 0, 0.55);
  stone.push(paint(skirt, GRANITE));
  // glass floors read taller than they are: thin bronze rails mark each floor line
  for (const y of [L2 - 0.12, L3 - 0.12]) stone.push(paint(ribbon(skin, y, y + 0.12), BRONZE));

  // columns holding the canopy, one per 7.2 m
  sd.forEach((s) => {
    if (facesCourt(s)) return;
    const bays = Math.max(1, Math.round(s.len / 7.2)), w = s.len / bays;
    for (let b = 0; b <= bays; b++) {
      const [x, z] = beside(s, w * b, -0.85);
      stone.push(cyl(0.3, 0.3, GF - 0.3, STONE, x, (GF - 0.3) / 2, z, 16));
    }
  });

  // 2 roof of the base: a paved terrace round the tower, a planter trough at the edge
  const t1 = inset(tr, 2.6);
  const terrace = pavers(0xbdb5a5, 128, 64, 0.05, '#8d877c');
  terrace.repeat.set(1 / 4.8, 1 / 2.4);
  g.add(shell(floor(inset(ring, 0.4), R0, [t1]), std({ map: terrace, roughness: 0.85 }), false));
  const guards = [];
  const troughOuter = inset(ring, 0.5), troughInner = inset(ring, 1.3);
  stone.push(ringSlab(troughOuter, troughInner, BASE + 1.55, 0.7, 0xcdc6b6));
  guards.push(ribbon(inset(ring, 0.5), BASE + 1.55, BASE + 2.55));
  void guards; // the planting shows over the trough, the glass guard is drawn below
  rails.push(ribbon(inset(ring, 0.55), BASE + 1.55, BASE + 2.6));

  // 3 the tower: floors 5-8, a step back, floors 9-11, a step back, the loft
  const T1 = inset(tr, 2.6), T2 = inset(tr, 3.9), T3 = inset(tr, 5.6);
  g.add(shell(walls(T1, R0, S1, BAY * 8, FLOOR * 2), wallTower));
  g.add(shell(walls(T2, S1, S2, BAY * 8, FLOOR * 2), wallTower));
  g.add(shell(walls(T3, S2, TOP, BAY * 8, 6.2), wallLoft));
  // each floor's slab sticks out as a pale ledge, deeper and shallower in turn,
  // with a glass balustrade on the deeper ones
  const reach = (k) => (k % 2 ? 1.4 : 0.7);
  const ledges = (R, y0, floors) => {
    for (let k = 1; k < floors; k++) {
      const yb = y0 + FLOOR * k, out = reach(k);
      stone.push(ringSlab(inset(R, -out), inset(R, 0.02), yb + 0.4, 0.4, 0xded8cb));
      if (out > 1) rails.push(ribbon(inset(R, -out + 0.05), yb + 0.4, yb + 1.45));
    }
  };
  ledges(T1, R0, 4);
  ledges(T2, S1, 3);
  // the terraces left by the setbacks: a trough of planting on each, a guard rail
  stone.push(ringSlab(inset(T1, -0.5), inset(T2, 0.0), S1 + 0.55, 0.55, 0xcdc6b6));
  stone.push(ringSlab(inset(T2, -0.45), inset(T3, 0.0), S2 + 0.55, 0.55, 0xcdc6b6));
  rails.push(ribbon(inset(T1, -0.5), S1 + 0.55, S1 + 1.55), ribbon(inset(T2, -0.45), S2 + 0.55, S2 + 1.55));
  // the loft's wide flat roof, thin at the edge, held a little above the glass
  stone.push(ringSlab(inset(T3, -1.5), null, TOP + 0.35, 0.34, 0xe4dfd2), ringSlab(inset(T3, -1.5), inset(T3, -1.3), TOP + 0.7, 0.36, 0xe4dfd2));
  const roofMap = pavers(0xa09a8e, 128, 128, 0.05, '#7a756b');
  roofMap.repeat.set(1 / 4, 1 / 4);
  g.add(shell(floor(inset(T3, -1.3), TOP + 0.36), std({ map: roofMap, roughness: 0.9 }), false));
  // vertical fins: dark blades every two bays, floor to floor
  const fins = [];
  [[T1, R0, S1, 0.2], [T2, S1, S2, 0.2]].forEach(([R, y0, y1, out]) => {
    for (const s of sides(R)) {
      const n = Math.floor(s.len / (BAY * 2));
      for (let i = 0; i < n; i++) {
        const [x, z] = beside(s, (i + 0.5) * (s.len / n), out);
        fins.push(box(0.16, y1 - y0, 0.55, DARK, x, (y0 + y1) / 2, z, s.ry));
      }
    }
  });
  g.add(shell(flat(fins), satin));
  // the loft: dark posts between its tall panes
  for (const s of sides(T3)) {
    const n = Math.max(1, Math.floor(s.len / BAY));
    for (let i = 1; i < n; i += 1) {
      const [x, z] = beside(s, i * (s.len / n), 0.05);
      posts.push(box(0.12, 6.2, 0.2, DARK, x, S2 + 3.1, z, s.ry));
    }
  }
  // lift and stair roof, kept clear of the edges
  const [cx, cz] = ring.reduce(([a, b], [x, z]) => [a + x / ring.length, b + z / ring.length], [0, 0]);
  const plant_ = [];
  sd.forEach((s) => {
    if (s.len < 12) return;
    const [x, z] = beside(s, s.len / 2, -9);
    if (!inside(T3, x, z)) return;
    plant_.push(box(5.5, 2.6, 4.5, 0xcfc9bc, x, TOP + 1.65, z, s.ry), box(1.2, 0.5, 1.2, 0x8c8f92, x + 2, TOP + 3.2, z, s.ry));
  });
  void cx; void cz;

  // 4 planting on the troughs and terraces: low shrubs, spilling plants, some flowers
  const bushes = [], flowers = [];
  const spill = (R, y, step, off) => {
    for (const s of sides(R)) {
      const n = Math.floor(s.len / step);
      for (let i = 0; i <= n; i++) {
        const [x, z] = beside(s, (s.len * (i + 0.5)) / (n + 1), off);
        (random() < 0.22 ? flowers : bushes).push({ x, y, z, s: random.range(0.7, 1.2), ry: random() * 6 });
      }
    }
  };
  spill(inset(ring, 0.9), BASE + 1.55, 1.7, 0);
  spill(inset(T1, -0.25), S1 + 0.55, 1.5, 0);
  spill(inset(T2, -0.22), S2 + 0.55, 1.4, 0);
  spill(inset(T3, -0.9), TOP + 0.36, 2.6, 0);   // on the roof behind its lip (they stood 0.7 m outside it, in the air)
  // the ground floor planting along the canopy edge
  for (const s of sd) {
    if (facesCourt(s)) continue;
    const n = Math.floor(s.len / 2.1);
    for (let i = 0; i <= n; i++) {
      const [x, z] = beside(s, (s.len * (i + 0.5)) / (n + 1), -1.9);
      (random() < 0.15 ? flowers : bushes).push({ x, y: 0.18, z, s: random.range(0.9, 1.5), ry: random() * 6 });
    }
  }

  const mats = [[stone, stoneMat], [rails, railMat]];
  g.add(shell(flat(stone), slabMat));
  const railGeo = merge(rails.map((r) => r));
  g.add(Object.assign(new THREE.Mesh(railGeo, railMat), { receiveShadow: false }));
  void mats;
  g.add(shell(flat([...posts, ...plant_]), satin));
  g.userData.bushes = bushes;
  g.userData.flowers = flowers;
  g.userData.edge = inset(ring, -3.2);
  g.userData.index = index;
  return g;
}

// ---- the courtyard: the amenity deck over the ground floor, the long pool, the loungers ----
function courtyard() {
  const g = new THREE.Group();
  const deck = inset(COURT, -0.1);
  const [x0, z0] = GALLERIA_N[4], [x1, z1] = [443.6, 48.4];
  // along the north building's courtyard face: from its end towards the road side
  const L = Math.hypot(x0 - x1, z0 - z1), u = [(x0 - x1) / L, (z0 - z1) / L], w = [-u[1], u[0]];
  const at = (a, b) => [x1 + u[0] * a + w[0] * b, z1 + u[1] * a + w[1] * b];
  // the long pool and its dark-tile surround
  const pool = [at(3.5, 3.2), at(L - 3.5, 3.2), at(L - 3.5, 7.8), at(3.5, 7.8)];
  const apron = [at(2.2, 1.8), at(L - 2.2, 1.8), at(L - 2.2, 9), at(2.2, 9)];
  const tiles = pavers(0xd0c8b8, 128, 128, 0.04, '#9c968a');
  tiles.repeat.set(1 / 2.4, 1 / 2.4);
  const shape = new THREE.Shape(deck.map(([x, z]) => new THREE.Vector2(x, z)));
  shape.holes.push(new THREE.Path(pool.map(([x, z]) => new THREE.Vector2(x, z))));
  const slab = new THREE.ExtrudeGeometry(shape, { depth: 0.8, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, DECK, 0);
  g.add(shell(slab, std({ map: tiles, roughness: 0.75 })));
  const sandTex = pavers(0xa87f58, 128, 12, 0.07, '#6e5238');
  sandTex.repeat.set(1 / 4.8, 1 / 2.4);
  g.add(shell(floor(apron, DECK + 0.01, [pool]), std({ map: sandTex, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), false));
  // pool basin: mosaic walls, a floor sloping a little, the water just below the coping
  const wallsGeo = walls(pool.slice().reverse(), DECK - 1.3, DECK, 1, 1.3);
  g.add(shell(wallsGeo, tileMat, false));
  g.add(shell(floor(pool, DECK - 1.3), glowAtNight(std({ color: 0x6cc8d8, roughness: 0.4 }), 0x2a9ad0, 0.4), false));
  const surface = new THREE.Mesh(floor(pool, DECK - 0.07), water);
  g.add(surface);

  const parts = [], shade = [], umbrellas = [];
  // loungers: wooden frame, a cream cushion, a raised back; they face the water
  const lounger = (x, z, face) => {
    const c = Math.cos(face), s = Math.sin(face);
    const p = (a, b) => [x + a * c + b * s, z - a * s + b * c];
    const [fx, fz] = p(0, 0.55), [hx, hz] = p(0, -0.55);
    parts.push(box(0.7, 0.14, 1.9, TEAK, x, DECK + 0.33, z, face), box(0.62, 0.1, 1.2, 0xf0ead8, ...[fx, DECK + 0.45, fz], face), box(0.62, 0.1, 0.8, 0xf0ead8, hx, DECK + 0.7, hz, face, 0.5));
    for (const [a, b] of [[-0.28, -0.8], [0.28, -0.8], [-0.28, 0.8], [0.28, 0.8]]) {
      const [lx, lz] = p(a, b);
      parts.push(box(0.07, 0.3, 0.07, 0x4a3a2a, lx, DECK + 0.17, lz));
    }
  };
  // two short rows of loungers on the wide west end of the deck, facing the pool
  for (let i = 0; i < 6; i++) {
    const [lx, lz] = at(5 + i * 3.6, 10.6);
    lounger(lx, lz, Math.atan2(u[0], u[1]) + Math.PI / 2 * 0);
    if (i % 2 === 1) umbrellas.push(at(5 + i * 3.6 + 1.8, 10.8));
  }
  for (const [px, pz] of umbrellas) {
    parts.push(cyl(0.05, 0.05, 2.7, 0x8a8378, px, DECK + 1.35, pz, 8), cyl(0.05, 1.9, 0.6, 0xf2eee4, px, DECK + 2.8, pz, 16), cyl(0.04, 0.1, 0.18, BRONZE, px, DECK + 3.18, pz, 8));
    parts.push(box(0.5, 0.4, 0.5, TEAK, px + 0.5, DECK + 0.2, pz + 0.5));
  }
  // the glass guard at the two mouths
  g.add(shell(flat(parts), satin));
  const glass = [];
  const mouthA = [GALLERIA_COURT[0], GALLERIA_COURT[1]], mouthB = [GALLERIA_COURT[3], GALLERIA_COURT[4]];
  for (const m of [mouthA, mouthB]) glass.push(ribbon(m, DECK, DECK + 1.15, false));
  g.add(new THREE.Mesh(merge(glass), railMat));

  // trees in planters and a few palms-like clumps along the building faces
  const trees = [], bushes = [], flowers = [];
  const tryAt = (a, b, list, extra = {}) => {
    const [x, z] = at(a, b);
    if (!inside(deck, x, z)) return;
    list.push({ x, y: DECK, z, s: random.range(0.55, 0.8), ry: random() * 6, ...extra });
  };
  for (const [a, b] of [[6, 17], [14, 21], [22, 17], [9, 28], [18, 33], [3, 26], [28, 40], [12, 14]]) tryAt(a, b, trees);
  for (let a = 3; a < L - 2; a += 2.3) {
    tryAt(a, 1.2, random() < 0.25 ? flowers : bushes, { s: random.range(0.7, 1.1) });
    if (a < 26) tryAt(a, 12.4, random() < 0.2 ? flowers : bushes, { s: random.range(0.7, 1.1) });
  }
  g.add(plant(shadeTree(71, [0x58a522, 0x6cb424]), trees, false));
  const planters = [];
  for (const t of trees) planters.push(box(1.7, 0.5, 1.7, 0xcdc6b6, t.x, DECK + 0.25, t.z));
  g.add(shell(flat(planters), slabMat));
  g.userData.bushes = bushes;
  g.userData.flowers = flowers;
  // warm lamps on short posts along the pool path
  const lamps = [];
  for (let a = 6; a < L - 4; a += 7) for (const b of [1.6, 8.6]) {
    const [x, z] = at(a, b);
    if (inside(deck, x, z)) lamps.push({ x, y: DECK + 0.45, z, sx: 0.28, sy: 0.9, sz: 0.28 });
  }
  g.add(instances(new THREE.BoxGeometry(1, 1, 1), lamp, lamps, false));
  return g;
}

// ---- the street edge: apron paving, kerb trees, the name wall ----
function frontage(rings, onRoad) {
  const g = new THREE.Group();
  const paveMap = pavers(0xc9c3b6, 128, 64, 0.04, '#9a9488');
  paveMap.repeat.set(1 / 4.8, 1 / 2.4);
  const paveMat = std({ map: paveMap, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  for (const ring of rings) g.add(shell(floor(inset(ring, -4.2), 0.04, [inset(ring, 1.7)]), paveMat, false));
  // trees along the kerb side, not on the courtyard faces
  const trees = [], bushes = [];
  for (const ring of rings) {
    for (const s of sides(ring)) {
      if (s.len < 10 || facesCourt(s, 5)) continue;
      const n = Math.floor(s.len / 11);
      for (let i = 0; i < n; i++) {
        const [x, z] = beside(s, ((i + 0.5) * s.len) / n, 3.4);
        if (RINGS.some((r) => r !== ring && inside(r, x, z)) || onRoad(x, z, 1.5)) continue;
        trees.push({ x, z, ry: random() * 6, s: random.range(0.95, 1.4) });
      }
    }
  }
  g.add(plant(shadeTree(83, [0x4a9a22, 0x6aa828]), trees, false));
  // the kerb edge, from the street side in: a granite kerb line, a raised bed of clipped shrubs with pink and white flower drifts in front of
  // them, then the apron; round stone bollards with a warm lamp stand between the trees. (Judged from the photos, not measured; the planting
  // is richer than the real strip on purpose.)
  const edgeStone = [], bed = [], hedge = [], pinks = [], whites = [], posts = []; const hedgeWall = [], lampPosts = [], lampHeads = [];
  for (const ring of rings) {
    for (const sd of sides(ring)) {
      if (sd.len < 10 || facesCourt(sd, 5)) continue;
      const ok = (x, z) => !RINGS.some((r) => r !== ring && inside(r, x, z)) && !onRoad(x, z, 0.8);
      const [mx, mz] = beside(sd, sd.len / 2, 4.4);
      if (ok(mx, mz)) edgeStone.push(box(sd.len - 1, 0.16, 0.34, 0x8d8a82, mx, 0.1, mz, sd.ry), box(sd.len - 1, 0.04, 0.4, 0xc9c3b6, mx, 0.2, mz, sd.ry));
      const [bx, bz] = beside(sd, sd.len / 2, 5.5);
      if (ok(bx, bz)) bed.push(box(sd.len - 2, 0.2, 1.7, 0x5a4636, bx, 0.1, bz, sd.ry));
      // a continuous clipped hedge wall (0.9 m high, a soft top) so the planting reads as one strong green line from the drone, and tall street lamps beyond it
      const [hx, hz] = beside(sd, sd.len / 2, 5.7);
      if (ok(hx, hz)) { hedgeWall.push(box(sd.len - 2.4, 0.9, 1.0, 0x2f6a24, hx, 0.65, hz, sd.ry), box(sd.len - 2.8, 0.18, 0.8, 0x3f7f2c, hx, 1.16, hz, sd.ry)); }
      for (let d = 8, i = 0; d < sd.len - 4; d += 23, i++) {
        const [x, z] = beside(sd, d, 6.9);
        if (!ok(x, z)) continue;
        lampPosts.push(cyl(0.07, 0.1, 5.2, 0x2b2f2c, x, 2.6, z, 8), cyl(0.2, 0.2, 0.3, 0x2b2f2c, x, 0.15, z, 8));
        lampHeads.push(ball(0.28, 0xfff0d0, x, 5.35, z, 1));
      }
      for (let d = 1.5, i = 0; d < sd.len - 1; d += 1.5, i++) {
        const [x, z] = beside(sd, d, 5.6);
        if (!ok(x, z)) continue;
        hedge.push({ x, y: 0.2, z, s: 1.1 + (i % 3) * 0.1, ry: i * 2.1 });
      }
      for (let d = 1.2, i = 0; d < sd.len - 1; d += 2.2, i++) {
        const [x, z] = beside(sd, d, 4.9);
        if (!ok(x, z)) continue;
        (Math.floor(d / 12) % 2 ? whites : pinks).push({ x, y: 0.2, z, s: 1.2, ry: i * 1.7 });
      }
      const n2 = Math.floor(sd.len / 11);
      for (let i = 0; i <= n2; i++) {
        const [x, z] = beside(sd, (i * sd.len) / Math.max(n2, 1), 4.4);
        if (!ok(x, z)) continue;
        posts.push(cyl(0.16, 0.19, 0.8, 0xcfc9bb, x, 0.4, z, 14), cyl(0.12, 0.12, 0.06, 0x8d8a82, x, 0.83, z, 14), cyl(0.07, 0.07, 0.05, 0xfff0d0, x, 0.88, z, 10));
      }
    }
  }
  if (edgeStone.length) g.add(shell(flat(edgeStone), stoneMat));
  if (bed.length) g.add(shell(flat(bed), matte, false));
  if (posts.length) g.add(shell(flat(posts), lamp, false));
  if (hedgeWall.length) g.add(shell(flat(hedgeWall), matte, false));
  if (lampPosts.length) g.add(shell(flat(lampPosts), matte, false), shell(flat(lampHeads), lamp, false));
  g.userData.hedge = hedge; g.userData.pinks = pinks; g.userData.whites = whites;
  // the grass between the hedge and the street was plain mown lawn: a second, looser band of planting on it (judged by eye, not measured): clipped shrubs
  // every 3 m and a drift of one flower colour in front of them (pink, then white, then yellow, changing every 12 m), 8.4 to 9.8 m from the building line;
  // the street edge is 12 m or more out on the sides checked, and a test ray after the build counts any point that lands on asphalt
  {
    const dr = rng(9117), shrubs = [], blooms = [[], [], []];
    const KEEP = [[383, 136, 6], [412, 133, 6]];   // found by a test ray: a street corner, and ground under the canopy at the south-east corner
    for (const ring of rings) for (const sd of sides(ring)) {
      if (sd.len < 14 || facesCourt(sd, 5)) continue;
      const ok = (x, z) => !RINGS.some((r) => r !== ring && inside(r, x, z)) && !onRoad(x, z, 0.8);
      for (let d = 8, i = 0; d < sd.len - 8; d += 3, i++) {   // not near the corners, where the streets turn in
        const [x, z] = beside(sd, d, 8.4 + (i % 2) * 0.5);
        if (!ok(x, z) || KEEP.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr)) continue;
        shrubs.push({ x, y: 0.02, z, s: dr.range(0.8, 1.1), ry: dr() * 6 });
        const k = Math.floor(d / 12) % 3, [fx, fz] = beside(sd, d + 1.4, 9.4 + dr() * 0.4);
        if (ok(fx, fz) && !KEEP.some(([kx, kz, kr]) => Math.hypot(fx - kx, fz - kz) < kr)) for (let n = 0; n < 4; n++) blooms[k].push({ x: fx + dr.range(-0.9, 0.9), y: 0.02, z: fz + dr.range(-0.5, 0.5), s: dr.range(1.1, 1.6), ry: dr() * 6 });
      }
    }
    if (shrubs.length) g.add(instances(shrub(77, [0x2f6f2a, 0x3f8a32, 0x4f9a3c]), leafMaterial, shrubs, false));
    [0xff9ac8, 0xf7f3e8, 0xf2c12b].forEach((c, k) => { if (blooms[k].length) g.add(instances(flowerClump(78 + k, c), leafMaterial, blooms[k], false)); });
    g.userData.lawnBand = shrubs;
  }

  // the name: gold letters on a long dark stone wall, set in front of the south tower
  const s = sides(RINGS[1]).filter((e) => e.nx < -0.6 && e.nz < 0).sort((p, q) => q.len - p.len)[0];
  const [sx, sz] = beside(s, s.len * 0.62, 5.2);
  const sign = new THREE.Group();
  sign.position.set(sx, 0, sz);
  sign.rotation.y = Math.atan2(s.nx, s.nz);
  sign.add(shell(merge([box(26, 2.1, 0.8, GRANITE, 0, 1.05, 0), box(26.3, 0.14, 1.0, 0x55524c, 0, 2.17, 0), box(26.3, 0.22, 1.0, 0x24221f, 0, 0.11, 0)]), stoneMat));
  const word = canvasTexture(2048, 190, (c) => {
    c.clearRect(0, 0, 2048, 190);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '500 150px Georgia, "Times New Roman", serif';
    c.letterSpacing = '22px';
    const gr = c.createLinearGradient(0, 40, 0, 150);
    gr.addColorStop(0, '#f2d27c');
    gr.addColorStop(0.5, '#c79a3a');
    gr.addColorStop(1, '#8a6420');
    c.fillStyle = 'rgba(0,0,0,0.5)';
    c.fillText('THE GALLERIA', 1027, 99);
    c.fillStyle = gr;
    c.fillText('THE GALLERIA', 1024, 95);
  }, { repeat: false });
  const letters = new THREE.Mesh(new THREE.PlaneGeometry(24.6, 1.9), glowAtNight(std({ map: word, transparent: true, roughness: 0.25, metalness: 0.7, emissive: 0xffffff, emissiveMap: word, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0xffc060, 1.6));   // night 0.9 to 1.6: the name was unreadable after dark
  letters.position.set(0, 1.08, 0.42);
  sign.add(letters);
  // the planting that stands behind the wall
  const behind = [];
  for (let x = -12; x <= 12; x += 1.5) behind.push({ x: sx + s.tx * x - s.nx * 1.4, y: 0.12, z: sz + s.tz * x - s.nz * 1.4, s: random.range(1.1, 1.7), ry: random() * 6 });
  g.add(sign);
  g.userData.bushes = behind.concat(g.userData.hedge);
  g.userData.bushesOnly = true;
  return g;
}

// ---- the river front: only the faces that look toward the river (west), never the courtyard or back sides ----
// Judged from the photos and the model's own shop row, not measured: shop bays of smoked glass between bronze fins under a dark fascia,
// a deep entrance canopy on slim bronze posts over each door, pale stone piers that tie the three glass floors of the base together,
// and benches and bollard lights on the apron. No lettering (the name wall already carries it).
const bronzeMat = std({ color: BRONZE, roughness: 0.35, metalness: 0.7, envMapIntensity: 1.2 });
const smokedMat = std({ color: 0x2c2622, roughness: 0.1, metalness: 0.55, envMapIntensity: 1.8 });
const litMat = glowAtNight(std({ color: 0x4a3a2e, roughness: 0.12, metalness: 0.5, envMapIntensity: 1.6 }), 0xffc27a, 1.1);
function riverFront(rings) {
  const g = new THREE.Group();
  const stone = [], bronze = [], smoked = [], lit = [], bench = [], lamps = [];
  for (const ring of rings) {
    for (const s of sides(ring)) {
      if (s.len < 8 || s.nx > -0.3 || facesCourt(s)) continue;
      const at = (d, out) => beside(s, d, out);
      // shop bays: a smoked-glass pane in each, bronze fins between, a dark fascia over them
      const bays = Math.max(2, Math.round(s.len / 3.6)), bw = s.len / bays;
      for (let b = 0; b < bays; b++) {
        const [x, z] = at((b + 0.5) * bw, -1.62);
        (random() < 0.7 ? lit : smoked).push(box(bw - 0.28, GF - 1.35, 0.05, 0x2c2622, x, 0.35 + (GF - 1.35) / 2, z, s.ry));
      }
      for (let b = 0; b <= bays; b++) {
        const [x, z] = at(b * bw, -1.58);
        bronze.push(box(0.14, GF - 0.7, 0.3, BRONZE, x, (GF - 0.7) / 2 + 0.2, z, s.ry));
      }
      { const [x, z] = at(s.len / 2, -1.55); bronze.push(box(s.len - 0.2, 0.75, 0.34, 0x3a2a22, x, GF - 0.95, z, s.ry), box(s.len - 0.2, 0.1, 0.38, BRONZE, x, GF - 1.37, z, s.ry)); }
      // pale stone piers up the three glass floors of the base, every two bays
      const piers = Math.max(1, Math.round(s.len / 14.4));
      for (let i = 0; i <= piers; i++) {
        const [x, z] = at((i * s.len) / piers, -0.1);
        stone.push(box(0.9, BASE - GF - 0.4, 0.7, 0xded8cb, x, GF + (BASE - GF) / 2, z, s.ry));
      }
      // an entrance every ~36 m: a deep canopy blade on two slim bronze posts, with a stone surround on the door
      const doors = Math.max(1, Math.round(s.len / 36));
      for (let i = 0; i < doors; i++) {
        const d = ((i + 0.5) * s.len) / doors;
        const [cx, cz] = at(d, 0.9);
        stone.push(box(8.4, 0.5, 3.4, 0xe4dfd2, cx, GF - 0.8, cz, s.ry));
        for (const k of [-3.7, 3.7]) { const [px, pz] = at(d + k, 2.3); bronze.push(cyl(0.09, 0.09, GF - 1.05, BRONZE, px, (GF - 1.05) / 2, pz, 10)); }
        for (const k of [-1.9, 1.9]) { const [px, pz] = at(d + k, -1.6); stone.push(box(0.5, GF - 0.8, 0.5, 0xded8cb, px, (GF - 0.8) / 2, pz, s.ry)); }
        const [lx, lz] = at(d, 2.4); lamps.push(box(7.6, 0.05, 0.18, 0xfff0d0, lx, GF - 1.08, lz, s.ry));
      }
      // benches and bollard lights on the apron, between the kerb trees
      const spots = Math.max(1, Math.floor(s.len / 11));
      for (let i = 1; i < spots; i++) {
        const [bx, bz] = at((i * s.len) / spots, 2.7);
        bench.push(box(1.9, 0.07, 0.5, TEAK, bx, 0.47, bz, s.ry), box(0.12, 0.45, 0.45, 0x3a3733, bx + s.tx * 0.8, 0.22, bz + s.tz * 0.8, s.ry), box(0.12, 0.45, 0.45, 0x3a3733, bx - s.tx * 0.8, 0.22, bz - s.tz * 0.8, s.ry));
        const [lx, lz] = at(((i + 0.3) * s.len) / spots, 2.7);
        lamps.push(cyl(0.1, 0.12, 0.85, 0xfff0d0, lx, 0.5, lz, 10));
      }
    }
  }
  const add = (list, mat, cast = true) => { if (list.length) g.add(shell(flat(list), mat, cast)); };
  add(stone, slabMat); add(bronze, bronzeMat); add(smoked, smokedMat, false); add(lit, litMat, false); add(bench, slabMat); add(lamps, lamp, false);
  return g;
}

export function galleria(onRoad = () => false) {
  const g = new THREE.Group();
  const towers = RINGS.map((r, i) => building(r, i));
  const court = courtyard(), front = frontage(RINGS, onRoad);
  g.add(...towers, court, front, riverFront(RINGS));
  // all the shrubs and flowers, planted in two instanced batches
  const bushes = [...towers.flatMap((t) => t.userData.bushes), ...court.userData.bushes, ...front.userData.bushes];
  const flowers = [...towers.flatMap((t) => t.userData.flowers), ...court.userData.flowers, ...front.userData.pinks];
  const small = new THREE.Group();
  small.userData.noMirror = true;
  small.add(instances(shrub(41, [0x58a522, 0x6fae24, 0x8cbc2a]), leafMaterial, bushes, false), instances(flowerClump(43, 0xf06aa8), leafMaterial, flowers, false));
  if (front.userData.whites.length) small.add(instances(flowerClump(44, 0xf7f3e8), leafMaterial, front.userData.whites, false));
  g.add(small);
  return g;
}
