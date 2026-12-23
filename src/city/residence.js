// The Opera Residence (The Metropole Thủ Thiêm), behind the D-Joy courts.
// Two matching towers of blue glass, each end carrying a pale curved band, the
// long sides stacked with waving balconies, on a four-floor base of deep stone
// floors and loggias with shops under a colonnade. On the base roof a raised
// pool deck faces the river: a long infinity pool, a round lagoon pool, cabanas
// and palms, and between the towers a dark paved loop court under big trees.
// The look is from photos found through Bing, the pool deck layout from the
// satellite view, the footprint from OpenStreetMap, the floor count (24) from
// sales pages. Exact curves, sizes and the planting are judged by eye.
import * as THREE from 'three';
import { riverSurface, waterTime } from './riverWaves.js';
import { v3, box, cyl, rod, merge, mesh, instances, canvasTexture, rng, paint, inside } from './kit.js';
import { soft, orb } from './shape3d.js';
import { shadeTree, palm, plant, shrub, flowerClump, leafMaterial } from './plants.js';
import { OPERA, DJOY } from './layout.js';
import { parasol } from './parasol.js';
import { glowAtNight } from './paint.js';
import { coatedGlass } from './materials.js';
import { lookFor } from './people.js';
import { grainGround } from './textures.js';
import { sedan, suv, taxi, motorbike } from './vehicles.js';

const BASE = 17, FLOOR = 3.5, FLOORS = 19, TOP = BASE + FLOOR * FLOORS;
const HALF = 28, DEEP = 12; // half the length and depth of a tower
const random = rng(61);
const CHAMPAGNE = 0xd9c7a6, BRONZE = 0x7a6246, STONE = 0xe8e0cf, DARK = 0x2c2a2a, STEEL = 0xaab2b8, WHITE = 0xf2eee6, TEAK = 0x8a5a36;

const std = (o) => new THREE.MeshStandardMaterial(o);
const metal = std({ vertexColors: true, roughness: 0.36, metalness: 0.55 });
const matte = std({ vertexColors: true, roughness: 0.75 });
const satin = std({ vertexColors: true, roughness: 0.55, metalness: 0.12 });
const trim = std({ vertexColors: true, roughness: 0.35, metalness: 0.6, side: THREE.DoubleSide });
const flat = (list) => merge(list.map((g) => (g.index ? g.toNonIndexed() : g)));
const tone = (hex, l) => new THREE.Color(hex).offsetHSL(0, 0, l).getStyle();

// a curtain wall: panes in thin frames over a dark spandrel at each floor. Each
// pane has its own tint and leans a little (the normal map), so the sky it
// catches changes from pane to pane as on real glass; some have blinds down,
// some the light on after dark
function glazing({ frame, tints, panes, mull = 3, spandrel = 18, lit, sheer = 0.22, spandrelColor = '#1b232c' }) {
  const S = 512, cw = S / panes, ch = S / 4, cells = [];
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < panes; x++) {
      cells.push({
        x0: x * cw + mull, y0: y * ch + mull, w: cw - mull * 2, h: ch - mull * 2 - spandrel, row: y,
        tint: random.pick(tints), shade: random.range(-0.03, 0.03), tilt: [random.range(-1, 1), random.range(-1, 1)],
        rough: random.range(0.02, 0.09), blind: random() < sheer ? random.range(0.15, 0.75) : 0, room: random(), streak: random() < 0.3,
        light: random() < lit ? random.pick(['#ffd08a', '#ffc26a', '#fff0d0', '#ffe2b0', '#b8d4ff']) : null,
      });
    }
  }
  const map = canvasTexture(S, S, (c) => {
    c.fillStyle = frame;
    c.fillRect(0, 0, S, S);
    for (const k of cells) {
      const g = c.createLinearGradient(k.x0, k.y0, k.x0 + k.w * 0.5, k.y0 + k.h);
      g.addColorStop(0, tone(k.tint, 0.16 + k.shade));
      g.addColorStop(0.5, tone(k.tint, k.shade));
      g.addColorStop(1, tone(k.tint, -0.14 + k.shade));
      c.fillStyle = g;
      c.fillRect(k.x0, k.y0, k.w, k.h);
      // a room behind: a dark sofa or table low down, a pale ceiling at the top
      if (k.room < 0.55) {
        c.fillStyle = 'rgba(10,14,20,0.28)';
        c.fillRect(k.x0 + k.w * k.room, k.y0 + k.h * 0.68, k.w * 0.45, k.h * 0.32);
      }
      c.fillStyle = 'rgba(220,228,236,0.1)';
      c.fillRect(k.x0, k.y0, k.w, k.h * 0.08);
      if (k.blind) {
        c.fillStyle = 'rgba(226,218,200,0.14)';
        c.fillRect(k.x0, k.y0, k.w, k.h * k.blind);
      } else if (k.room > 0.8) { // curtains drawn to the sides
        c.fillStyle = 'rgba(236,230,214,0.12)';
        c.fillRect(k.x0, k.y0, k.w * 0.16, k.h);
        c.fillRect(k.x0 + k.w * 0.84, k.y0, k.w * 0.16, k.h);
      }
      if (k.streak) {
        c.fillStyle = 'rgba(255,255,255,0.1)';
        c.beginPath();
        c.moveTo(k.x0 + k.w * 0.2, k.y0);
        c.lineTo(k.x0 + k.w * 0.45, k.y0);
        c.lineTo(k.x0 + k.w * 0.1, k.y0 + k.h);
        c.lineTo(k.x0, k.y0 + k.h);
        c.fill();
      }
      if (spandrel) {
        c.fillStyle = spandrelColor;
        c.fillRect(k.x0, k.y0 + k.h + mull, k.w, spandrel - mull);
      }
    }
  });
  const glow = canvasTexture(S, S, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, S, S);
    for (const k of cells) {
      if (!k.light) continue;
      c.fillStyle = k.light;
      c.fillRect(k.x0, k.y0, k.w, k.h);
      if (k.blind) {
        c.fillStyle = 'rgba(0,0,0,0.45)';
        c.fillRect(k.x0, k.y0, k.w, k.h * k.blind);
      }
    }
  });
  const normalMap = canvasTexture(S, S, (c) => {
    c.fillStyle = 'rgb(128,128,255)';
    c.fillRect(0, 0, S, S);
    for (const k of cells) {
      c.fillStyle = `rgb(${Math.round(128 + k.tilt[0] * 7)},${Math.round(128 + k.tilt[1] * 7)},250)`;
      c.fillRect(k.x0, k.y0, k.w, k.h);
    }
  }, { srgb: false });
  const roughnessMap = canvasTexture(S, S, (c) => {
    c.fillStyle = 'rgb(150,150,150)';
    c.fillRect(0, 0, S, S);
    for (const k of cells) {
      const v = Math.round(k.rough * 255);
      c.fillStyle = `rgb(${v},${v},${v})`;
      c.fillRect(k.x0, k.y0, k.w, k.h);
    }
  }, { srgb: false });
  // real glass: a clear reflection that grows toward grazing angles (Fresnel), not a tinted metal
  const m = coatedGlass({ map, normalMap, roughnessMap, emissiveMap: glow, side: THREE.DoubleSide, color: 0x6c7682, mirror: 2.1 });
  return glowAtNight(m, 0xffffff, 1.7); // lit rooms read clearly from far, like the real tower photos
}

// walls round a ring of [x, z] points, with the picture measured in metres
function walls(ring, y0, y1, tileW, tileH) {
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
// a strip standing on a line of [x, z] points, from y0 up to y1
function ribbon(points, y0, y1, closed = false) {
  const pos = [];
  const n = closed ? points.length : points.length - 1;
  for (let i = 0; i < n; i++) {
    const [ax, az] = points[i], [bx, bz] = points[(i + 1) % points.length];
    pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
// a flat face facing up from a ring of [x, z] points (with holes), uv in metres
function floor(ring, y, holes = []) {
  const shape = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const h of holes) shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
  return new THREE.ShapeGeometry(shape, 1).rotateX(-Math.PI / 2).translate(0, y, 0);
}
// a slab between two rings, from top down by h
function ringSlab(outer, inner, top, h, color) {
  const shape = new THREE.Shape(outer.map(([x, z]) => new THREE.Vector2(x, z)));
  if (inner) shape.holes.push(new THREE.Path(inner.map(([x, z]) => new THREE.Vector2(x, z))));
  return paint(new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, top, 0), color);
}
// a smooth closed outline round a centre, wobbling by the seed
function blob(cx, cz, rx, rz, seed, n = 64) {
  const pts = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2, r = 1 + 0.12 * Math.sin(3 * a + seed) + 0.06 * Math.sin(5 * a + seed * 2);
    return v3(cx + Math.cos(a) * rx * r, 0, cz + Math.sin(a) * rz * r);
  });
  return new THREE.CatmullRomCurve3(pts, true, 'centripetal').getPoints(n).slice(0, n).map((p) => [p.x, p.z]);
}
const ellipse = (cx, cz, rx, rz, n = 48) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * 6.2832) * rx, cz + Math.sin((i / n) * 6.2832) * rz]);
const rect = (x0, x1, z0, z1) => [[x0, z0], [x0, z1], [x1, z1], [x1, z0]];
const shell = (geo, mat) => {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
};
const cube = new THREE.BoxGeometry(1, 1, 1);
const blocks = (items, material, cast = true) => instances(cube, material, items, cast);
const fine = (...parts) => {
  const g = new THREE.Group();
  g.userData.noMirror = true;
  g.add(...parts);
  return g;
};

// paving drawn in metres: stones laid in staggered rows, each a little different
export function pavers(base, wide, long, spread, joint) {
  const t = canvasTexture(256, 256, (c) => {
    c.fillStyle = joint;
    c.fillRect(0, 0, 256, 256);
    const rows = Math.round(256 / long);
    for (let y = 0; y < rows; y++) {
      for (let x = -1; x < 256 / wide + 1; x++) {
        c.fillStyle = tone(base, random.range(-spread, spread));
        c.fillRect(x * wide + (y % 2) * wide * 0.5 + 1, y * long + 1, wide - 2, long - 2);
      }
    }
  });
  return t;
}

// shared materials
const curtain = glazing({ frame: '#2f3a46', tints: ['#5d8ab4', '#3d6a96', '#86aacb', '#2f5680', '#6f98bd'], panes: 8, mull: 3, spandrel: 16, lit: 0.3 });
const homes = glazing({ frame: '#4d4740', tints: ['#5f87a2', '#46708e', '#7a9db5', '#3a5d78'], panes: 7, mull: 4, spandrel: 20, lit: 0.42, sheer: 0.3 });
const slabMat = std({ vertexColors: true, roughness: 0.55 });
const bronzeMat = std({ color: 0x8a6e4e, roughness: 0.4, metalness: 0.55 });
const railMat = std({ color: 0xa9d6dc, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
const capMat = std({ color: 0xcbb690, roughness: 0.3, metalness: 0.7 });
const stoneMat = std({ color: 0xe9e3d6, roughness: 0.7 });
// the champagne cladding of the curved band, jointed at every floor
const cladding = canvasTexture(256, 256, (c) => {
  c.fillStyle = '#dccaa8';
  c.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 64) {
    c.fillStyle = `rgba(${random() < 0.5 ? '255,250,235' : '120,96,62'},0.12)`;
    c.fillRect(x, 0, 64, 256);
    c.fillStyle = 'rgba(90,70,46,0.55)';
    c.fillRect(x, 0, 2, 256);
  }
  c.fillStyle = 'rgba(70,54,34,0.7)';
  c.fillRect(0, 0, 256, 7);
});
cladding.repeat.set(1 / FLOOR, 1 / FLOOR);
const band = glowAtNight(std({ map: cladding, roughness: 0.34, metalness: 0.45 }), 0x6a4a22, 0.55);
const edgeLight = glowAtNight(std({ color: 0xf3d9a0, roughness: 0.25, metalness: 0.7 }), 0xffcf80, 1.5);
const warmLight = glowAtNight(std({ color: 0xfff0d0, roughness: 0.4 }), 0xffc878, 2.2);

// one end of a tower: the pale band that sweeps from one side to the other
function sweep(g, side, flip) {
  const y0 = BASE, y1 = TOP + 5;
  const middle = (t) => flip * (-5.2 + 10.4 * THREE.MathUtils.smoothstep(t, 0.08, 0.9));
  const width = (t) => 2.6 + 5.4 * Math.pow(Math.abs(t - 0.56) / 0.56, 1.7);
  const edges = [-1, 1].map((k) => Array.from({ length: 49 }, (_, i) => {
    const t = i / 48;
    return new THREE.Vector2(middle(t) + (k * width(t)) / 2, y0 + (y1 - y0) * t);
  }));
  const shape = new THREE.Shape([...edges[0], ...edges[1].slice().reverse()]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.1, bevelEnabled: false });
  geo.rotateY(Math.PI / 2).translate(side > 0 ? HALF : -HALF - 1.1, 0, 0);
  g.add(shell(geo, band));
  // a bright rolled edge either side of the band (turning the shape mirrors z)
  const x = side * (HALF + 1.15);
  for (const edge of edges) {
    const curve = new THREE.CatmullRomCurve3(edge.map((p) => v3(x, p.y, -p.x)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.2, 8), edgeLight));
  }
}

// how far a balcony reaches out at x along a long side: it rises and falls
// floor by floor, so the face moves like a wave, and turns round at the corners
function reach(x, f, s, flip) {
  let out = 1.6 + 0.7 * Math.sin(x * 0.105 + f * 0.43 + (s > 0 ? 0 : 2.2) + flip * 1.3);
  const over = Math.abs(x) - (HALF - 1.7);
  if (over > 0) out *= Math.sqrt(Math.max(0, 1 - (over / 2) ** 2));
  return out;
}

function tower(x, z, flip, signEnd) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = DJOY.ry; // lined up with road N12

  // glass: the two ends in blue curtain wall, the long sides in homes
  const pane = (width, material, tile) => {
    const geo = new THREE.PlaneGeometry(width, TOP - BASE);
    const { uv } = geo.attributes;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (width / tile), uv.getY(i) * ((TOP - BASE) / 14));
    return shell(geo, material);
  };
  for (const s of [-1, 1]) {
    const end = pane(DEEP * 2, curtain, 12.8), long = pane(HALF * 2, homes, 14);
    end.position.set(s * HALF, (TOP + BASE) / 2, 0);
    end.rotation.y = (s * Math.PI) / 2;
    long.position.set(0, (TOP + BASE) / 2, s * DEEP);
    long.rotation.y = s > 0 ? 0 : Math.PI;
    g.add(end, long);
  }
  const roof = new THREE.Mesh(floor(rect(-HALF, HALF, -DEEP, DEEP), TOP), std({ color: 0x8f887c, roughness: 0.85 }));
  g.add(roof);

  // balconies: one curved white slab per floor along each long side, a glass
  // guard and a slim rail following its edge, walls between the flats
  const L = HALF + 0.35, SEG = 44;
  const slabs = [], glass = [], rails = [], walls_ = [], units = [], pots = [[], []], chairs = [], fins = [];
  const BAYS = 7, BAY = (HALF * 2) / BAYS;
  for (const s of [-1, 1]) {
    for (let f = 1; f <= FLOORS; f++) {
      const y = BASE + f * FLOOR;
      // the floor line carries on round the ends
      fins.push({ x: s * (HALF + 0.14), y, z: 0, sx: 0.3, sy: 0.18, sz: DEEP * 2 + 0.3 });
      if (f === FLOORS) continue;
      const edge = Array.from({ length: SEG + 1 }, (_, i) => {
        const px = -L * Math.cos((Math.PI * i) / SEG);
        return [px, s * (DEEP + reach(px, f, s, flip))];
      });
      const shape = new THREE.Shape([...edge.map(([px, pz]) => new THREE.Vector2(px, pz)), new THREE.Vector2(L, s * (DEEP - 0.3)), new THREE.Vector2(-L, s * (DEEP - 0.3))]);
      slabs.push(paint(new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, y + 0.06, 0), WHITE));
      const inner = edge.map(([px, pz]) => [px, pz - s * Math.min(0.1, Math.abs(pz) - DEEP)]);
      glass.push(ribbon(inner, y + 0.06, y + 1.1));
      rails.push(paint(ribbon(inner, y + 1.1, y + 1.17), CHAMPAGNE), paint(ribbon(edge, y - 0.3, y - 0.22), BRONZE));
      for (let b = 1; b < BAYS; b++) {
        const bx = -HALF + BAY * b, out = reach(bx, f, s, flip) - 0.2;
        walls_.push({ x: bx, y: y + 1.6, z: s * (DEEP + out / 2), sx: 0.16, sy: 3.1, sz: out });
      }
      for (let b = 0; b < BAYS; b++) {
        const cx = -HALF + BAY * (b + 0.5), r = random();
        const at = (dx) => s * (DEEP + reach(cx + dx, f, s, flip) - 0.5);
        if (r < 0.35) units.push({ x: cx + BAY * 0.38, y: y + 0.36, z: s * (DEEP + 0.4), sx: 0.8, sy: 0.6, sz: 0.32 }); // an air conditioner
        const k = random();
        if (k < 0.2) pots[k < 0.15 ? 0 : 1].push({ x: cx - 1.5, y: y + 0.06, z: at(-1.5), s: random.range(0.5, 0.85), ry: random() * 6 });
        else if (k < 0.3) chairs.push({ x: cx + random.range(-1.5, 1), y: y + 0.5, z: s * (DEEP + 0.7), sx: 0.55, sy: 0.5, sz: 0.55, color: random.pick([0xf4f1ea, 0xd98a4a, 0x4a6a8a]) });
      }
    }
    // slim mullions standing proud of the end glass
    for (let k = -DEEP + 2.4; k < DEEP - 1; k += 2.4) fins.push({ x: s * (HALF + 0.16), y: (TOP + BASE) / 2, z: k, sx: 0.12, sy: TOP - BASE, sz: 0.1 });
    // and a deep corner post at each end of the long side
    for (const e of [-1, 1]) fins.push({ x: e * (HALF - 0.3), y: (TOP + BASE) / 2, z: s * (DEEP + 0.2), sx: 0.6, sy: TOP - BASE, sz: 0.6 });
  }
  g.add(mesh(flat(slabs), slabMat), mesh(flat(rails), trim, false), blocks(fins, capMat), blocks(walls_, stoneMat));
  g.add(fine(
    new THREE.Mesh(merge(glass), railMat),
    blocks(units, std({ color: 0xd8dadb, roughness: 0.5 }), false),
    blocks(chairs, std({ roughness: 0.7 }), false),
    instances(shrub(7, [0x4a9a20, 0x6fae24]), leafMaterial, pots[0], false), instances(flowerClump(9, 0xff5a8a), leafMaterial, pots[1], false),
  ));

  sweep(g, 1, flip);
  sweep(g, -1, -flip);

  // the crown: blades carried above the roof and tied by a light frame
  const crown = [];
  for (const s of [-1, 1]) {
    for (let b = 0; b <= BAYS; b++) crown.push(box(0.34, 6.4, 1.1, CHAMPAGNE, -HALF + BAY * b, TOP + 3, s * (DEEP + 0.3)));
    crown.push(box(HALF * 2 + 0.9, 0.5, 0.7, CHAMPAGNE, 0, TOP + 6.2, s * (DEEP + 0.3)), box(HALF * 2, 1.2, 0.25, STONE, 0, TOP + 0.6, s * DEEP));
    crown.push(box(0.7, 0.5, DEEP * 2 + 1, CHAMPAGNE, s * HALF, TOP + 6.2, 0), box(0.25, 1.2, DEEP * 2, STONE, s * HALF, TOP + 0.6, 0));
  }
  // plant room, water tanks, coolers, the window-cleaning crane and its cradle
  crown.push(box(18, 4.2, 11, 0x9a9286, -6, TOP + 2.1, 0), box(18.6, 0.35, 11.6, STONE, -6, TOP + 4.35, 0));
  for (let k = -13; k <= 1; k += 2) crown.push(box(0.9, 3, 0.12, DARK, k, TOP + 2.1, 5.56));
  for (const tz of [-4, 4]) crown.push(cyl(2, 2, 3.2, 0xc7ced2, 10, TOP + 1.7, tz, 20), cyl(0.3, 2.05, 0.5, 0xaab2b8, 10, TOP + 3.55, tz, 20));
  for (let i = 0; i < 6; i++) {
    const ux = 15 + (i % 3) * 3.4, uz = i < 3 ? -3.4 : 3.4;
    crown.push(soft(2.6, 1.5, 2.2, 0.15, 0xbfc5c8, ux, TOP + 0.9, uz), cyl(0.75, 0.75, 0.12, DARK, ux, TOP + 1.7, uz, 18));
  }
  crown.push(cyl(0.8, 0.9, 1.6, STEEL, -20, TOP + 0.8, 0, 16), rod(v3(-20, TOP + 1.6, 0), v3(-26, TOP + 8, 8), 0.28, 0.2, 0xd8a030, 8));
  for (const dx of [-1.1, 1.1]) crown.push(rod(v3(-26, TOP + 8, 8), v3(-26 + dx, TOP - 6, 14.4), 0.03, 0.03, DARK, 4));
  crown.push(box(2.8, 0.9, 0.9, 0xd8a030, -26, TOP - 6.4, 14.4));
  for (const [ax, az] of [[-HALF, -DEEP], [HALF, DEEP]]) crown.push(rod(v3(ax, TOP + 6.4, az), v3(ax, TOP + 11, az), 0.08, 0.03, STEEL, 6));
  g.add(mesh(flat(crown), metal));
  const beacon = std({ color: 0xff3a2a, emissive: 0xff2a1a, emissiveIntensity: 1.8 });
  for (const [ax, az] of [[-HALF, -DEEP], [HALF, DEEP]]) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), beacon);
    dot.position.set(ax, TOP + 11.2, az);
    g.add(dot);
  }

  // the project's name high on one end
  if (signEnd) {
    const name = canvasTexture(256, 256, (c) => {
      c.fillStyle = '#4b2a6e';
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = '#f2e4c0';
      c.textAlign = 'center';
      c.font = '600 110px Georgia, serif';
      c.fillText('M', 128, 138);
      c.font = '500 27px Georgia, serif';
      c.fillText('THE METROPOLE', 128, 196);
      c.font = '400 20px Georgia, serif';
      c.fillText('THỦ THIÊM', 128, 226);
    }, { repeat: false });
    const m = std({ map: name, roughness: 0.4, emissive: 0xffffff, emissiveMap: name, emissiveIntensity: 0.12 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), m);
    sign.position.set(signEnd * (HALF + 1.2), TOP - 4.5, signEnd * 7);
    sign.rotation.y = (signEnd * Math.PI) / 2;
    g.add(sign);
  }
  return g;
}

// ---- the four-floor base ----

// the sides of the outline, each with the way out of the building
const centre = OPERA.reduce((c, [x, z]) => [c[0] + x / OPERA.length, c[1] + z / OPERA.length], [0, 0]);
const sides = OPERA.map(([x, z], i) => {
  const [x2, z2] = OPERA[(i + 1) % OPERA.length];
  const len = Math.hypot(x2 - x, z2 - z), tx = (x2 - x) / len, tz = (z2 - z) / len;
  let nx = tz, nz = -tx;
  if (nx * ((x + x2) / 2 - centre[0]) + nz * ((z + z2) / 2 - centre[1]) < 0) { nx = -nx; nz = -nz; }
  return { x, z, x2, z2, len, tx, tz, nx, nz, ry: Math.atan2(-(z2 - z), x2 - x), turn: Math.atan2(nx, nz) };
});
// the outline moved in by d metres (out when d is less than zero), or by a
// different amount on each side when d is a list
const inset = (d) => OPERA.map((_, i) => {
  const n = OPERA.length, a = sides[(i + n - 1) % n], b = sides[i];
  const da = Array.isArray(d) ? d[(i + n - 1) % n] : d, db = Array.isArray(d) ? d[i] : d;
  const pa = [a.x - a.nx * da, a.z - a.nz * da], pb = [b.x - b.nx * db, b.z - b.nz * db];
  const den = a.tx * b.tz - a.tz * b.tx;
  if (Math.abs(den) < 1e-4) return pb;
  const t = ((pb[0] - pa[0]) * b.tz - (pb[1] - pa[1]) * b.tx) / den;
  return [pa[0] + a.tx * t, pa[1] + a.tz * t];
});
const alongSide = (s, d, out) => [s.x + s.tx * d + s.nx * out, s.z + s.tz * d + s.nz * out];

const SHOPS = [['CAFÉ', '#3d2c22'], ['BAKERY', '#8a2f2a'], ['GALLERY', '#1f2a3a'], ['FLORIST', '#2f5a3a'], ['SPA', '#5a3a5a'], ['BISTRO', '#23302e']];
const ENTRY = 6; // the side on road N12 with the way in
const CORNERS = [5, 7]; // short corners that carry a glass bay
const GLASS_IN = 3.6; // how far the glass stands back behind the floor edges

function podium() {
  const g = new THREE.Group();
  const shops = glazing({ frame: '#2a2520', tints: ['#c9a476', '#a88458', '#d8b88a', '#7d8a8c'], panes: 6, mull: 4, spandrel: 0, lit: 0.95, sheer: 0.05 });
  const upper = glazing({ frame: '#4a4640', tints: ['#5d7f95', '#4b6a80', '#6a8ea4', '#3f5a6c'], panes: 8, mull: 5, spandrel: 0, lit: 0.4 });
  const back = inset(GLASS_IN);
  g.add(shell(walls(back, 0, 5, 14, 20), shops), shell(walls(back, 5, BASE, 16, 16), upper));

  // the roof, paved in pale grey slabs
  const roofMap = pavers(0xbab3a5, 32, 32, 0.05, '#8d877c');
  roofMap.repeat.set(1 / 4.8, 1 / 4.8);
  g.add(shell(floor(OPERA, BASE), std({ map: roofMap, roughness: 0.85 })));

  // deep stone floor edges, the loggias behind them, a bronze shadow line under each
  const stone = [
    ringSlab(inset(-0.3), inset(GLASS_IN + 0.2), 5.35, 0.7, STONE),
    ringSlab(inset(-0.25), inset(GLASS_IN + 0.2), 9.25, 0.5, STONE),
    ringSlab(inset(-0.25), inset(GLASS_IN + 0.2), 13.25, 0.5, STONE),
    ringSlab(inset(-0.35), inset(GLASS_IN + 0.2), BASE + 0.45, 1.6, STONE),
    ringSlab(inset(-0.3), inset(0.55), 5.95, 0.6, 0xd8cfbd), // the planter trough on the first floor edge
    ringSlab(OPERA, inset(GLASS_IN + 0.2), 0.22, 0.3, 0xcfc6b5), // the colonnade floor
  ];
  for (const y of [4.65, 8.75, 12.75, BASE - 1.15]) stone.push(ringSlab(inset(-0.1), inset(0.5), y, 0.14, BRONZE));
  const guards = [ribbon(inset(0.75), 5.95, 6.75, true), ribbon(inset(0.12), 9.25, 10.35, true), ribbon(inset(0.12), 13.25, 14.35, true), ribbon(inset(-0.1), BASE + 0.45, BASE + 1.5, true)];
  stone.push(paint(ribbon(inset(0.12), 10.35, 10.42, true), CHAMPAGNE), paint(ribbon(inset(0.12), 14.35, 14.42, true), CHAMPAGNE), paint(ribbon(inset(-0.1), BASE + 1.5, BASE + 1.58, true), CHAMPAGNE));

  const dark = [], leaves = [], blooms = [], louvres = [], piers = [], awnings = SHOPS.map(() => []);
  sides.forEach((s, i) => {
    const at = (d, out = 0) => alongSide(s, d, out);
    const corner = s.len < 11;
    // stone piers dividing the loggias, columns under them on the ground
    const bays = Math.max(1, Math.round(s.len / 6.2)), w = s.len / bays;
    for (let b = 0; b <= bays; b++) {
      const [x, z] = at(w * b, -1.8), [cx, cz] = at(w * b, -0.55);
      if (!corner) piers.push({ x, y: 11.2, z, sx: 0.65, sy: 11.6, sz: GLASS_IN, ry: s.ry });
      stone.push(cyl(0.32, 0.32, 4.7, CHAMPAGNE, cx, 2.35, cz, 16), box(0.95, 0.3, 0.95, STONE, cx, 0.37, cz, s.ry), box(0.95, 0.22, 0.95, BRONZE, cx, 4.55, cz, s.ry));
    }
    for (let b = 0; b < bays; b++) {
      const d = w * (b + 0.5);
      if (w > 3 && !corner) {
        const [x, z] = at(d, -GLASS_IN + 0.12);
        awnings[(b + i) % SHOPS.length].push({ x, y: 4.25, z, ry: s.turn, sx: Math.min(w - 1.6, 4.4), sy: 0.7 });
        // the door and its frame
        const [dx, dz] = at(d, -GLASS_IN - 0.02);
        dark.push(box(1.7, 2.7, 0.12, DARK, dx, 1.55, dz, s.ry), box(0.07, 2.5, 0.16, 0xd9b77a, dx, 1.5, dz, s.ry));
      }
      // planting spilling over the trough, and pots in some loggias
      for (let p = -2; p <= 2; p++) {
        const [px, pz] = at(d + p * w * 0.19, -0.12);
        ((b + p + 9) % 5 ? leaves : blooms).push({ x: px, y: 5.9, z: pz, s: random.range(0.75, 1.15), ry: random() * 6 });
      }
      if ((b + i) % 3 === 0) {
        const [px, pz] = at(d + w * 0.3, -0.9);
        leaves.push({ x: px, y: (b + i) % 2 ? 9.25 : 13.25, z: pz, s: random.range(0.6, 0.9), ry: random() * 6 });
      }
      // groups of upright bronze blades screening some loggias
      if (b % 3 === 1 && !corner) for (let k = -4; k <= 4; k++) {
        const [lx, lz] = at(d + k * 0.5, -0.35);
        louvres.push({ x: lx, y: 11.1, z: lz, ry: s.turn, sx: 0.1, sy: 11.4, sz: 0.6 });
      }
    }
  });
  g.add(mesh(flat(stone), metal), mesh(flat(dark)), blocks(piers, stoneMat), blocks(louvres, bronzeMat));
  g.add(fine(new THREE.Mesh(merge(guards), railMat)));

  // glass bays standing out at the two corners by the road, three floors high
  const bay = glazing({ frame: '#2a2d31', tints: ['#4f6f88', '#3e5a70', '#7795ab', '#5b7d96'], panes: 4, mull: 6, spandrel: 34, lit: 0.5, spandrelColor: '#2c2f33' });
  for (const i of CORNERS) {
    const s = sides[i], at = (d, out) => alongSide(s, d, out);
    const ring = [at(-0.6, -0.4), at(s.len * 0.1, 1.5), at(s.len * 0.5, 2.3), at(s.len * 0.9, 1.5), at(s.len + 0.6, -0.4)];
    g.add(shell(walls(ring, 5.4, BASE - 0.1, 4, 16), bay));
    const frame = [];
    for (const y of [5.4, 9.2, 13.2, BASE - 0.05]) frame.push(ringSlab(ring, null, y + 0.18, 0.36, 0x3a3d40));
    ring.slice(0, -1).forEach(([x, z]) => frame.push(box(0.2, BASE - 5.4, 0.2, 0x3a3d40, x, (BASE + 5.4) / 2, z)));
    g.add(mesh(flat(frame), metal));
  }

  // shop names on the fascia over each shopfront
  SHOPS.forEach(([label, color], k) => {
    if (!awnings[k].length) return;
    const tex = canvasTexture(512, 128, (c) => {
      c.fillStyle = color;
      c.fillRect(0, 0, 512, 128);
      c.fillStyle = '#f6e8c8';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = '600 66px Georgia, serif';
      c.fillText(label, 256, 68);
    }, { repeat: false });
    const m = std({ map: tex, roughness: 0.65, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.2 });
    g.add(instances(new THREE.BoxGeometry(1, 1, 0.12), m, awnings[k]));
  });
  g.add(fine(instances(shrub(17, [0x58a522, 0x6fae24, 0x8cbc2a]), leafMaterial, leaves, false), instances(flowerClump(19, 0xf06aa8), leafMaterial, blooms, false)));

  // the way in from road N12: a broad canopy, steps and the name
  const s = sides[ENTRY];
  const door = new THREE.Group();
  door.position.set((s.x + s.x2) / 2, 0, (s.z + s.z2) / 2);
  door.rotation.y = s.turn;
  const porch = [soft(17, 0.7, 7.4, 0.25, CHAMPAGNE, 0, 5.2, 1.1), box(16.4, 0.14, 6.8, 0xfff2d0, 0, 4.8, 1.1)];
  for (const x of [-7.6, 7.6]) porch.push(cyl(0.28, 0.34, 4.9, BRONZE, x, 2.45, 4.2, 16));
  for (let k = 0; k < 3; k++) porch.push(box(13 - k * 0.8, 0.18, 3.6 - k * 0.9, STONE, 0, 0.25 + k * 0.18, 0.6 - k * 0.45));
  // a double-height lobby behind: dark frames, a revolving door
  porch.push(box(9, 0.25, 0.3, DARK, 0, 4.2, -GLASS_IN + 0.1), cyl(1.3, 1.3, 0.2, DARK, 0, 2.6, -GLASS_IN + 0.4, 24), cyl(1.3, 1.3, 0.2, 0x6a5a40, 0, 0.34, -GLASS_IN + 0.4, 24));
  for (const x of [-4.5, -2.2, 2.2, 4.5]) porch.push(box(0.14, 4, 0.2, DARK, x, 2.2, -GLASS_IN + 0.1));
  door.add(mesh(flat(porch), metal));
  const revolve = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 2.3, 24, 1, true), railMat);
  revolve.position.set(0, 1.45, -GLASS_IN + 0.4);
  door.add(fine(revolve));
  const title = canvasTexture(1024, 128, (c) => {
    c.fillStyle = '#241f1a';
    c.fillRect(0, 0, 1024, 128);
    c.fillStyle = '#f3d9a0';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '500 68px Georgia, serif';
    c.fillText('THE OPERA RESIDENCE', 512, 68);
  }, { repeat: false });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.5), std({ map: title, emissive: 0xffffff, emissiveMap: title, emissiveIntensity: 0.4 }));
  board.position.set(0, 6.35, 4.85);
  door.add(board);
  g.add(door);
  return g;
}

// ---- the street round the base: pavement, kerbs, lamps, trees, a drop-off ----

// how far the pavement reaches out on each side, kept short of the roads
const PAVE = [3.6, 3.8, 9.2, 9.2, 9.2, 9, 9.2, 9, 9.2, 9.2, 9.2];
let paved;
export const operaPaved = (x, z) => Math.abs(x - 319) < 90 && Math.abs(z - 276) < 100 && inside(paved ??= inset(PAVE.map((d) => -d)), x, z);   // no lawn blades through the paving

function street() {
  const g = new THREE.Group();
  const ground = grainGround(std({ vertexColors: true, roughness: 0.92 }));
  const outer = inset(PAVE.map((d) => -d));
  const parts = [paint(floor(outer, 0.16, [OPERA]), 0xb3aa9c), ringSlab(outer, inset(PAVE.map((d) => -d + 0.32)), 0.19, 0.4, 0x9d9a94)];
  const lamps = [], heads = [], pits = [], trees = [], bollards = [], bikes = [], cars = [[], [], []];
  sides.forEach((s, i) => {
    const out = PAVE[i];
    const at = (d, o) => alongSide(s, d, o);
    const entry = i === ENTRY, mid = s.len / 2;
    // the drop-off by the main door: a lay-by in the pavement with waiting cars
    if (entry) {
      const a = at(mid - 13, 5.6), b = at(mid + 13, 5.6), c = at(mid + 15, out - 0.2), d = at(mid - 15, out - 0.2);
      parts.push(paint(floor([a, b, c, d], 0.2), 0x48484c), paint(ribbon([d, a, b, c], 0.2, 0.34), 0x9d9a94));
      for (const [k, o] of [[-8, 0], [-2.5, 1], [6, 2]]) {
        const [x, z] = at(mid + k, out - 1.9);
        cars[o].push({ x, y: 0.2, z, ry: Math.atan2(-s.tx, -s.tz) + random.range(-0.03, 0.03), color: [0xf4f2ee, 0x2a2d33, 0x17b3a6][o] });
      }
      for (const k of [-6, -3, 0, 3, 6]) {
        const [x, z] = at(mid + k, 5.2);
        bollards.push({ x, y: 0.16, z });
      }
    }
    // lamps and trees in pits along the kerb
    const lampOut = out - 0.7, treeOut = out - 2.4;
    for (let d = 4; d < s.len - 2; d += 16) {
      if (entry && Math.abs(d - mid) < 15) continue;
      const [x, z] = at(d, lampOut);
      lamps.push({ x, y: 0.16, z, ry: s.turn });
    }
    if (out > 6) {
      for (let d = 12; d < s.len - 4; d += 9) {
        if (entry && Math.abs(d - mid) < 16) continue;
        const [x, z] = at(d, treeOut);
        pits.push({ x, y: 0.17, z, ry: s.turn, sx: 1.5, sy: 0.04, sz: 1.5 });
        trees.push({ x, z, s: 0.55 + (Math.round(d) % 3) * 0.06, ry: d * 2.1 });
      }
    }
    // a row of motorbikes on the west side, as everywhere in Saigon
    if (i === 9 || i === 8) {
      for (let d = 6; d < s.len - 6; d += 1.05) {
        if (((d / 1.05) | 0) % 9 === 8 || (i === 9 && d > 12.8 && d < 19.4)) continue;   // the way in to the pool lift stays clear
        const [x, z] = at(d, 4.6);
        bikes.push({ x, y: 0.16, z, ry: s.turn + random.range(-0.12, 0.12) });
      }
    }
  });
  g.add(mesh(flat(parts), ground));

  // a slim lamp: post, arm reaching over the kerb, a flat lantern
  const post = flat([cyl(0.06, 0.1, 7.2, 0x3a3d40, 0, 3.6, 0, 10), cyl(0.18, 0.2, 0.5, 0x3a3d40, 0, 0.25, 0, 10), rod(v3(0, 6.9, 0), v3(0, 7.2, 1.4), 0.045, 0.04, 0x3a3d40, 6), box(0.36, 0.12, 0.7, 0x3a3d40, 0, 7.22, 1.55)]);
  g.add(instances(post, matte, lamps), instances(new THREE.BoxGeometry(0.3, 0.04, 0.62).translate(0, 7.15, 1.55), warmLight, lamps, false));
  g.add(fine(
    blocks(pits, std({ color: 0x3b3a38, roughness: 0.8 }), false),
    instances(flat([cyl(0.1, 0.12, 0.85, 0x4a4c50, 0, 0.42, 0, 10), cyl(0.11, 0.11, 0.06, 0xd8d2c4, 0, 0.75, 0, 10)]), matte, bollards),
  ));
  g.add(plant(shadeTree(29, [0x58a522, 0x6cb424]), trees));
  const bikeColors = [0xd8352b, 0x2462a8, 0x2b2b30, 0xf1efe8, 0x2f8f6a, 0xe8a229];
  for (const { geo, mat, tinted } of motorbike()) g.add(fine(instances(geo, mat, bikes.map((p) => ({ ...p, color: tinted ? random.pick(bikeColors) : undefined })), false)));
  [sedan(), suv(), taxi()].forEach((parts, k) => {
    for (const { geo, mat, tinted } of parts) g.add(instances(geo, mat, cars[k].map((p) => ({ ...p, color: tinted ? p.color : undefined }))));
  });
  return g;
}

// ---- the pool deck on the base roof ----

// the deck's own frame, from the satellite view: x across towards the courts,
// z along the long pool, which runs north to south by the west edge
const DECK = { x: 285.65, z: 261.3, ry: -0.45 };
const deckAt = (x, z) => [DECK.x + x * Math.cos(DECK.ry) + z * Math.sin(DECK.ry), DECK.z - x * Math.sin(DECK.ry) + z * Math.cos(DECK.ry)];
const H = 4.2; // the deck stands this high over the base roof: three storeys of timber-clad terraces on the court side
const LAP = { x0: -5.6, z0: -22, z1: 23 };
// the pool's inner edge, traced from the satellite view as [z, x]: wide at the
// north, a waist where the deck pushes in, a bulge, then round the pavilion
const LAP_EDGE = new THREE.CatmullRomCurve3([[-22, 6.6], [-19, 6.2], [-15, 6.1], [-10.5, 5.8], [-7, 4.9], [-3.8, 4.3], [-0.5, 4.6], [2, 6.7], [4.8, 7.1], [7, 5.4], [9, 3], [12, 2.2], [17, 2.6], [20.5, 1.8], [23, 0.6]].map(([z, x]) => v3(x, 0, z)), false, 'centripetal').getPoints(240);
const lapEast = (z) => {
  const i = LAP_EDGE.findIndex((q) => q.z >= z);
  if (i <= 0) return LAP_EDGE[i === 0 ? 0 : LAP_EDGE.length - 1].x;
  const a = LAP_EDGE[i - 1], b = LAP_EDGE[i];
  return THREE.MathUtils.lerp(a.x, b.x, (z - a.z) / (b.z - a.z || 1));
};
// the outline of the pool, `out` metres wider on the deck side and at both ends
const lapRing = (out = 0, west = LAP.x0) => {
  const z0 = LAP.z0 - out, z1 = LAP.z1 + out;
  return [[west, z0], [west, z1], ...Array.from({ length: 61 }, (_, i) => {
    const z = z1 - ((z1 - z0) * i) / 60;
    return [lapEast(z) + out, z];
  })];
};
const LAGOON = { x: 14.2, z: 9.5, rx: 3.3, rz: 6.4 };
const PIT = { x: 13.2, z: -10, r: 3.4 };
const PAVILION = { x: 6.2, z: 12 };
// the outline of the raised deck: straight on the river side, wavy on the courts' side
const DECK_EDGE = [[-5.95, -38], [-5.95, -10], [-5.95, 15], [-5.95, 28.4], [10, 28.4], [18, 27.4], [25, 24], [27.4, 17], [25.4, 9], [27, 0], [24.6, -8], [26, -16], [22, -20], [14, -20.6], [7.2, -22], [6.6, -38]];

// pool water: see-through, catching the sky, lit from below at night
// Keep the same seeded layout after removing the old normal texture.
for (let i = 0; i < 1100 * 3; i++) random();
// ripples left by the pointer, in world x, z, start time and size (as in the river)
const poolTrail = Array.from({ length: 16 }, () => new THREE.Vector4(0, 0, -100, 1));
const poolSurfaces = [];
export const water = glowAtNight(std({ color: 0x2cb2c6, roughness: 0.03, metalness: 0.15, transparent: true, opacity: 0.66, envMapIntensity: 3.0 }), 0x30d0ff, 0.07);
riverSurface(water, poolTrail);
// the pointer stirs the pool like the river
const poolRay = new THREE.Raycaster();
let poolNext = 0;
const poolLast = new THREE.Vector3(1e9, 0, 0);
export function stirPool(pointer, camera) {
  if (!poolSurfaces.length) return;
  poolRay.setFromCamera(pointer, camera);
  const hit = poolRay.intersectObjects(poolSurfaces, false)[0];
  if (!hit || hit.distance > 160) return;
  if (poolLast.distanceTo(hit.point) < 0.45) return;
  poolLast.copy(hit.point);
  poolTrail[poolNext++ % 16].set(hit.point.x, hit.point.z, waterTime.value, THREE.MathUtils.clamp(hit.distance * 0.09, 1, 3.2));
}
// small mosaic tiles for the pool sides, a dark band at the water line
const mosaic = canvasTexture(128, 256, (c) => {
  for (let y = 0; y < 256; y += 8) for (let x = 0; x < 128; x += 8) {
    c.fillStyle = tone(random.pick([0x7fd6e0, 0x5cc4d6, 0x9fe2e8, 0x4ab0c8]), random.range(-0.04, 0.04));
    c.fillRect(x, y, 8, 8);
  }
  c.fillStyle = 'rgba(255,255,255,0.35)';
  for (let k = 0; k < 256; k += 8) c.fillRect(0, k, 128, 1), c.fillRect(k % 128, 0, 1, 256);
  c.fillStyle = '#1d4c66';
  c.fillRect(0, 0, 128, 18);
});
export const tileMat = glowAtNight(std({ map: mosaic, roughness: 0.3 }), 0x40c8ff, 0.2);

// veined grey stone for the pool's rim, and the strip of dark river pebbles beside it (photos of the real deck, Alamy July 2024)
const veined = () => {
  const q = rng(77);
  return canvasTexture(256, 256, (c) => {
    for (let j = 0; j < 4; j++) {
      const v = Math.round(150 + q() * 34);
      c.fillStyle = `rgb(${v - 6},${v},${v + 4})`; c.fillRect(0, j * 64, 256, 64);
      for (let k = 0; k < 13; k++) {
        const y = j * 64 + 4 + q() * 56, light = q() < 0.5;
        c.strokeStyle = light ? `rgba(236,240,240,${0.2 + q() * 0.4})` : `rgba(70,80,88,${0.15 + q() * 0.3})`; c.lineWidth = 0.8 + q() * 2.4;
        c.beginPath(); for (let x = 0; x <= 256; x += 16) c.lineTo(x, Math.min(j * 64 + 62, Math.max(j * 64 + 2, y + Math.sin(x * 0.0245 * (1 + (k % 2)) + k) * 5))); c.stroke();
      }
      c.fillStyle = 'rgba(48,56,62,0.7)'; c.fillRect(0, j * 64, 256, 1.6);
    }
  });
};
const pebbles = () => {
  const q = rng(78);
  return canvasTexture(256, 256, (c) => {
    c.fillStyle = '#23272a'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 620; i++) {
      const x = q() * 256, y = q() * 256, a = 5 + q() * 6, b = a * (0.6 + q() * 0.3), r = q() * 3.14, v = Math.round(62 + q() * 90);
      for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
        if (x + dx < -12 || x + dx > 268 || y + dy < -12 || y + dy > 268) continue;
        c.fillStyle = 'rgba(12,14,16,.6)'; c.beginPath(); c.ellipse(x + dx + 1, y + dy + 1.6, a, b, r, 0, 6.29); c.fill();
        c.fillStyle = `rgb(${v + 6},${v + 4},${v})`; c.beginPath(); c.ellipse(x + dx, y + dy, a, b, r, 0, 6.29); c.fill();
        c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.ellipse(x + dx - a * 0.25, y + dy - b * 0.3, a * 0.45, b * 0.35, r, 0, 6.29); c.fill();
      }
    }
  });
};
// a white moulded chaise that stands in the shallow water: one S-curved piece, feet end toward -x
const chaise = () => {
  const top = new THREE.SplineCurve([[-0.92, 0.2], [-0.62, 0.36], [-0.25, 0.42], [0.1, 0.33], [0.34, 0.33], [0.62, 0.62], [0.9, 1.02], [0.98, 1.08]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(36);
  const s = new THREE.Shape([...top, new THREE.Vector2(1.03, 1.03), new THREE.Vector2(0.86, 0.6), new THREE.Vector2(0.72, 0), new THREE.Vector2(-0.8, 0), new THREE.Vector2(-0.94, 0.12)]);
  return paint(new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 3 }).translate(0, 0, -0.3), 0xf7f6f1);
};
// a woven barrel armchair, open toward +z, with a cream cushion
const weave = () => canvasTexture(128, 128, (c) => {
  const q = rng(79); c.fillStyle = '#5d4326'; c.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = q() * 26; c.fillStyle = `rgb(${164 + v},${126 + v},${80 + v * 0.7})`; if ((x + y) % 2) c.fillRect(x * 8 + 0.5, y * 8 + 1.5, 7.5, 5); else c.fillRect(x * 8 + 1.5, y * 8 + 0.5, 5, 7.5); }
});
const barrel = () => {
  const open = 1.15, prof = [[0.36, 0], [0.45, 0.1], [0.5, 0.28], [0.47, 0.45], [0.43, 0.58], [0.45, 0.72], [0.48, 0.78], [0.44, 0.8], [0.39, 0.72], [0.38, 0.5]].map(([r, y]) => new THREE.Vector2(r, y));
  const back = new THREE.LatheGeometry(prof, 30, open / 2 + 0.05, Math.PI * 2 - open - 0.1), low = new THREE.LatheGeometry([[0.36, 0], [0.45, 0.1], [0.5, 0.28], [0.46, 0.36], [0.02, 0.36]].map(([r, y]) => new THREE.Vector2(r, y)), 30);
  for (const g of [back, low]) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 1.6); }
  return [back, low];
};

function poolDeck() {
  const g = new THREE.Group();
  g.position.set(DECK.x, BASE, DECK.z);
  g.rotation.y = DECK.ry;
  const stop = (x, z, r, top = 1.2) => { const [wx, wz] = deckAt(x, z); OPERA_ROOF.posts.push({ x: wx, z: wz, r, base: BASE + H, top: BASE + H + top }); };
  const edge = new THREE.CatmullRomCurve3(DECK_EDGE.map(([x, z]) => v3(x, 0, z)), true, 'centripetal', 0.2).getPoints(140).slice(0, 140).map((p) => [p.x, p.z]);
  const lap = lapRing();
  const lagoon = blob(LAGOON.x, LAGOON.z, LAGOON.rx, LAGOON.rz, 2.1);
  const pit = ellipse(PIT.x, PIT.z, PIT.r, PIT.r, 40);
  Object.assign(OPERA_ROOF, { edge, holes: [lapRing(0.12), blob(LAGOON.x, LAGOON.z, LAGOON.rx + 0.25, LAGOON.rz + 0.25, 2.1)] });
  for (const x of [-1, 0, 1]) stop(LIFT_UP.x + x, LIFT_UP.z, 0.95, 3);

  // the raised deck in large pale grey-beige tiles, cut for the two pools and the sunken seats
  const tiles = pavers(0xcdc5b6, 128, 128, 0.035, '#9c968a');
  tiles.repeat.set(1 / 2.4, 1 / 2.4);
  const shape = new THREE.Shape(edge.map(([x, z]) => new THREE.Vector2(x, z)));
  for (const h of [lap, lagoon, pit]) shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, z))));
  const deck = new THREE.ExtrudeGeometry(shape, { depth: H, bevelEnabled: false, curveSegments: 4 }).rotateX(Math.PI / 2).translate(0, H, 0);
  // caps in pale tile; the sides, where nothing is built over them, read as dark glazing
  g.add(shell(deck, [std({ map: tiles, roughness: 0.75 }), std({ color: 0x3a2e24, roughness: 0.45, metalness: 0.3 })]));

  // warm tan timber boards laid over it in a wavy band by the pool, and round the lagoon
  const sand = pavers(0x8a6c50, 128, 10, 0.06, '#40301f');
  sand.repeat.set(1 / 4.8, 1 / 2.4);
  const overlay = (map) => std({ map, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const zs = Array.from({ length: 48 }, (_, i) => -21 + i);
  const wide = (z) => lapEast(z) + 5.2 + 0.6 * Math.sin(z * 0.22 + 0.4) - 3.1 * THREE.MathUtils.smoothstep(z, -1, 4);
  const path = [...zs.map((z) => [lapEast(z) + 0.7, z]), ...zs.slice().reverse().map((z) => [wide(z), z])];
  const coping = lapRing(0.7, LAP.x0 - 0.02);
  const beach = blob(LAGOON.x, LAGOON.z, LAGOON.rx + 1.6, LAGOON.rz + 1.5, 2.1);
  const sandMat = overlay(sand), rimTex = veined(), stones = pebbles();
  rimTex.repeat.set(0.5, 0.42); stones.repeat.set(1.1, 1.1);
  const rimMat = std({ map: rimTex, roughness: 0.38, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  g.add(shell(floor([...lapRing(1.02).slice(1), lapRing(1.02)[0], lapRing(0.7)[0], ...lapRing(0.7).slice(1).reverse()], H + 0.006), std({ map: stones, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })));
  g.add(shell(floor(path, H + 0.004), sandMat), shell(floor(coping, H + 0.004, [lap]), (pavers(0x5b636b, 128, 64, 0.06, '#2f353b'), rimMat)), shell(floor(beach, H + 0.005, [lagoon]), overlay(pavers(0xe0d8c4, 96, 96, 0.05, '#b9b09a'))));
  // a thin warm light set in the deck, following the curve of the path
  const led = zs.map((z) => [wide(z) + 0.15, z]);
  g.add(fine(new THREE.Mesh(merge([floor(led.map(([x, z]) => [x, z]).concat(led.slice().reverse().map(([x, z]) => [x + 0.08, z])), H + 0.008)]), glowAtNight(std({ color: 0xf6dca8, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 0xffb860, 3))));

  // ---- the long infinity pool ----
  // a tiled floor, deep at the north end, rising to a sun shelf
  // at the shallow south end where the loungers stand in the water
  const surface = H - 0.05;
  const depth = (z) => (z > 16.6 ? 0.28 : z > 15.6 ? THREE.MathUtils.lerp(1.0, 0.28, z - 15.6) : THREE.MathUtils.lerp(1.3, 1.0, THREE.MathUtils.smoothstep(z, -12, 10)));
  const lapFloor = new THREE.PlaneGeometry(12, LAP.z1 - LAP.z0, 1, 90).rotateX(-Math.PI / 2).translate(LAP.x0 + 6, 0, (LAP.z0 + LAP.z1) / 2);
  const p = lapFloor.attributes.position, shade = [];
  for (let i = 0; i < p.count; i++) {
    const d = depth(p.getZ(i));
    p.setY(i, surface - d);
    if (p.getX(i) > LAP.x0 + 6) p.setX(i, lapEast(p.getZ(i)));
    const k = 1 - 0.58 * (d / 1.3);
    shade.push(k, k, k);
  }
  lapFloor.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
  lapFloor.computeVertexNormals();
  const lanes = canvasTexture(128, 480, (c) => {
    c.fillStyle = '#6cc8d8';
    c.fillRect(0, 0, 128, 480);
    c.fillStyle = 'rgba(255,255,255,0.3)';
    for (let k = 0; k < 480; k += 5.33) c.fillRect(0, k, 128, 1);
    for (let k = 0; k < 128; k += 5.33) c.fillRect(k, 0, 1, 480);
    c.fillStyle = 'rgba(20,70,110,0.55)';
    c.fillRect(62, 14, 4, 452); c.fillRect(46, 14, 36, 4); c.fillRect(46, 462, 36, 4);
    c.fillStyle = 'rgba(255,255,255,0.5)';
    c.fillRect(0, 0, 5, 480); c.fillRect(123, 0, 5, 480);
  }, { repeat: false });
  g.add(shell(lapFloor, glowAtNight(std({ map: lanes, vertexColors: true, roughness: 0.35 }), 0x2a9ad0, 0.12)));
  g.add(shell(walls(lapRing(-0.01, LAP.x0 + 0.01).reverse(), 0, H, 1, H), tileMat));
  // the water runs flush over the river edge into a dark gutter below
  const lapWater = new THREE.Mesh(floor(lapRing(0, LAP.x0 - 0.3), surface), water);
  g.add(lapWater);
  poolSurfaces.push(lapWater);
  // the ripples drift and the caustic light dances on the floor
  const caustic = canvasTexture(256, 256, (c) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256);
    c.strokeStyle = 'rgba(190,245,255,0.85)'; c.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const x = random() * 256, y = random() * 256, rx = random.range(8, 22), ry = random.range(5, 14), a = random() * 3.14;
      c.lineWidth = random.range(1.2, 2.6); c.globalAlpha = random.range(0.4, 1);
      for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { c.beginPath(); c.ellipse(x + dx, y + dy, rx, ry, a, random.range(0, 2), random.range(3.4, 6.2)); c.stroke(); }
    }
  });
  caustic.repeat.set(2.5, 7);
  const lightFloor = lapFloor.clone().translate(0, 0.012, 0);
  const lightMat = new THREE.MeshBasicMaterial({ map: caustic, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const lightMesh = new THREE.Mesh(lightFloor, lightMat);
  lightMesh.renderOrder = 1;
  g.add(lightMesh);
  const movers = [];
  lapWater.onBeforeRender = () => {
    const t = performance.now() / 1000;
    for (const m of movers) m(t);
    caustic.offset.set(Math.sin(t * 0.3) * 0.08 + t * 0.006, Math.cos(t * 0.25) * 0.08 + t * 0.01);
  };
  // night: the skyline's lights stretch across the water towards the viewer, gold, pink and cyan (as in the TikTok)
  const streakTex = canvasTexture(256, 512, (c, W, Hh) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, W, Hh);
    const cols = ['255,196,96', '255,150,90', '120,225,255', '255,120,190', '255,230,170'];
    for (let i = 0; i < 46; i++) {
      const y = random() * Hh, col = random.pick(cols), len = random.range(0.45, 1), w = random.range(1.5, 4.5), amp = random.range(0.8, 2.6), ph = random() * 6;
      const grad = c.createLinearGradient(0, 0, W * len, 0);
      grad.addColorStop(0, `rgba(${col},${random.range(0.55, 1)})`); grad.addColorStop(1, `rgba(${col},0)`);
      c.strokeStyle = grad; c.lineWidth = w; c.lineCap = 'round';
      c.beginPath();
      for (let x = 0; x <= W * len; x += 6) c.lineTo(x, y + Math.sin(x * 0.11 + ph) * amp);
      c.stroke();
    }
  }, { repeat: false });
  const streakGeo = floor(lapRing(0, LAP.x0 - 0.3), surface + 0.02);
  const sp = streakGeo.attributes.position, suv = [];
  for (let i = 0; i < sp.count; i++) suv.push(1 - (sp.getX(i) - (LAP.x0 - 0.3)) / 13, (sp.getZ(i) - LAP.z0) / (LAP.z1 - LAP.z0));
  streakGeo.setAttribute('uv', new THREE.Float32BufferAttribute(suv, 2));
  const streakMat = glowAtNight(std({ color: 0x000000, emissiveMap: streakTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, roughness: 1 }), 0xffffff, 1.1);
  const streaks = new THREE.Mesh(streakGeo, streakMat);
  streaks.renderOrder = 2;
  g.add(streaks);
  movers.push((t) => { streakTex.offset.y = Math.sin(t * 0.35) * 0.012; });
  // sparkling glints that drift over the surface, and the swell
  const swellTex = canvasTexture(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 26; i++) {
      const y = random() * 256, x = random() * 256, len = random.range(40, 110);
      const gr = c.createLinearGradient(x, 0, x + len, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.strokeStyle = gr; c.lineWidth = random.range(1.2, 2.6);
      for (const dx of [-256, 0, 256]) { c.beginPath(); for (let u = 0; u <= len; u += 6) c.lineTo(x + dx + u, y + Math.sin(u * 0.09 + i) * 2.5); c.stroke(); }
    }
  });
  swellTex.repeat.set(2, 5);
  const swellMesh = new THREE.Mesh(floor(lapRing(0, LAP.x0 - 0.3), surface + 0.018), new THREE.MeshBasicMaterial({ map: swellTex, transparent: true, opacity: 0.26, depthWrite: false, fog: false }));
  swellMesh.renderOrder = 2;
  g.add(swellMesh);
  movers.push((t) => { swellTex.offset.set(t * 0.012, -t * 0.02); });
  const glintTex = canvasTexture(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 140; i++) {
      const x = random() * 256, y = random() * 256, r = random.range(1.2, 3.2), a = random.range(0.5, 1);
      const gr = c.createRadialGradient(x, y, 0, x, y, r * 2.2); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
    }
  });
  glintTex.repeat.set(4, 9);
  const glintMat = new THREE.MeshBasicMaterial({ map: glintTex, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const glints = new THREE.Mesh(floor(lapRing(0, LAP.x0 - 0.3), surface + 0.022), glintMat);
  glints.renderOrder = 2;
  g.add(glints);
  movers.push((t) => { glintTex.offset.set(-t * 0.01, t * 0.017); glintMat.opacity = 0.38 + 0.12 * Math.sin(t * 2.1); });
  // the infinity edge: a thin sheet of water slipping over the lip into the dark catch trough
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(LAP.z1 - LAP.z0, 0.55).rotateY(-Math.PI / 2).translate(LAP.x0 - 0.3, surface - 0.27, (LAP.z0 + LAP.z1) / 2), new THREE.MeshStandardMaterial({ color: 0xcdf4fb, transparent: true, opacity: 0.38, roughness: 0.05, side: THREE.DoubleSide }));
  g.add(sheet, new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, LAP.z1 - LAP.z0), std({ color: 0x1b2a30, roughness: 0.4, metalness: 0.4 })).translateX(LAP.x0 - 0.55).translateY(surface - 0.6).translateZ((LAP.z0 + LAP.z1) / 2));
  // a rounded stone coping round the pool on the deck side and at both ends
  const copingPts = [v3(LAP.x0, H + 0.04, LAP.z0 - 0.02), ...Array.from({ length: 41 }, (_, i) => { const z = LAP.z0 + ((LAP.z1 - LAP.z0) * i) / 40; return v3(lapEast(z) + 0.02, H + 0.04, z); }), v3(LAP.x0, H + 0.04, LAP.z1 + 0.02)];
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(copingPts), 140, 0.05, 8, false), std({ color: 0xb4bcbe, roughness: 0.4 })));
  // underwater lights: soft discs on the walls that glow at night
  const poolLight = glowAtNight(std({ color: 0xdff6ff, roughness: 0.3 }), 0x55d8ff, 3.2);
  const discs = [];
  for (let z = LAP.z0 + 3; z < LAP.z1 - 2; z += 4.5) {
    discs.push(paint(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 14).rotateZ(Math.PI / 2).translate(LAP.x0 + 0.08, surface - 0.55, z), 0xdff6ff));
    discs.push(paint(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 14).rotateZ(Math.PI / 2).translate(lapEast(z) - 0.08, surface - 0.55, z), 0xdff6ff));
  }
  g.add(mesh(flat(discs), poolLight));

  const things = [box(0.3, 0.05, LAP.z1 - LAP.z0, 0x1d4c5c, LAP.x0 - 0.15, surface - 0.03, (LAP.z0 + LAP.z1) / 2), box(0.12, 0.6, LAP.z1 - LAP.z0, 0x1d4c5c, -5.95, H - 0.4, (LAP.z0 + LAP.z1) / 2)];
  // steps down from the shelf and a ladder at the deep end
  for (let k = 0; k < 3; k++) {
    const z = 16.2 - k * 0.32, east = lapEast(z);
    things.push(box(east - LAP.x0 - 0.1, 0.24, 0.32, 0xbfe6ec, (LAP.x0 + east) / 2, surface - 1.0 + k * 0.24, z));
  }
  for (const x of [5.2, 5.8]) things.push(rod(v3(x, surface - 1, -21.95), v3(x, H + 0.9, -21.95), 0.03, 0.03, STEEL, 6), rod(v3(x, H + 0.9, -21.95), v3(x, H, -22.6), 0.03, 0.03, STEEL, 6));
  // wooden slat loungers in the water on the shelf, facing the river
  // sun loungers: a dark frame, slats, a cream cushion and a raised back
  const lounger = (x, y, z, turn, wet = false) => {
    const c = Math.cos(turn), s = Math.sin(turn), frame = wet ? TEAK : 0x2e2a26;
    const px = (k) => x + k * c, pz = (k) => z - k * s;
    for (let k = 0; k < 9; k++) things.push(box(0.16, 0.04, 0.68, frame, px(-0.75 + k * 0.17), y + 0.34, pz(-0.75 + k * 0.17), turn));
    things.push(box(0.75, 0.06, 0.68, frame, px(0.95), y + 0.62, pz(0.95), turn, 0, 0.6));
    if (!wet) things.push(soft(1.45, 0.08, 0.64, 0.03, 0xf1ebdd, px(-0.2), y + 0.4, pz(-0.2), 0, turn, 0), box(0.7, 0.06, 0.62, 0xf1ebdd, px(0.92), y + 0.67, pz(0.92), turn, 0, 0.6));
    for (const k of [-0.6, 0.6]) things.push(box(0.05, 0.34, 0.66, 0x24211e, px(k), y + 0.17, pz(k), turn));
  };

  g.add(instances(chaise(), std({ vertexColors: true, roughness: 0.35 }), [17.5, 18.95, 20.4, 21.85].map((z, i) => ({ x: -2.3 + Math.sin(i * 1.7) * 0.08, y: surface - 0.27, z, ry: 0.04 * Math.sin(i * 2.3), s: 1.05 }))));

  // the round spa standing in the pool beside the bulge
  const spa = { x: 3.2, z: 4.6, r: 1.9 };
  g.add(mesh(flat([
    ringSlab(ellipse(spa.x, spa.z, spa.r, spa.r, 40), ellipse(spa.x, spa.z, spa.r - 0.32, spa.r - 0.32, 40), surface + 0.1, 0.5, 0xd6d8d4),
    ringSlab(ellipse(spa.x, spa.z, spa.r - 0.32, spa.r - 0.32, 40), ellipse(spa.x, spa.z, spa.r - 0.8, spa.r - 0.8, 40), surface - 0.2, 0.2, 0xbfe6ec),
  ]), matte));
  g.add(new THREE.Mesh(floor(ellipse(spa.x, spa.z, spa.r - 0.3, spa.r - 0.3, 40), surface + 0.06), water));

  // ---- the lagoon pool: a curved shallow pool ringed by stone ledges ----
  const lagoonFloor = new THREE.Mesh(floor(lagoon, H - 0.85), std({ map: mosaic, color: 0xb8f0f4, roughness: 0.3 }));
  g.add(lagoonFloor, shell(walls(lagoon.slice().reverse(), 0, H, 1, H), tileMat));
  const lagoonWater = new THREE.Mesh(floor(lagoon, surface), water);
  g.add(lagoonWater);
  poolSurfaces.push(lagoonWater);
  const ledge = [];
  for (const [k, y] of [[0.78, H - 0.45], [0.56, H - 0.65]]) ledge.push(ringSlab(blob(LAGOON.x, LAGOON.z, LAGOON.rx, LAGOON.rz, 2.1, 48), blob(LAGOON.x + 0.6, LAGOON.z, LAGOON.rx * k, LAGOON.rz * k, 2.1, 48), y, 0.2, 0xd0d4d4));
  g.add(mesh(flat(ledge), matte));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lagoon.map(([x, z]) => v3(x, H + 0.05, z)), true), 96, 0.24, 8, true), std({ color: 0xd2d4d2, roughness: 0.6 })));

  // ---- loungers and white parasols on the deck along the long pool ----
  for (let i = 0; i < 11; i++) {
    const z = -19.5 + i * 2.55, turn = Math.atan((lapEast(z + 0.5) - lapEast(z - 0.5)));
    lounger(lapEast(z) + 1.9, H, z, turn);
    for (const k of [-0.55, 0.15, 0.85]) stop(lapEast(z) + 1.9 + k * Math.cos(turn), z - k * Math.sin(turn), 0.32, 0.75);
    if (i % 2) {
      const x = lapEast(z + 1.28) + 2;
      stop(x, z + 1.28, 0.2, 0.75);
      things.push(cyl(0.22, 0.22, 0.05, 0xd8d0bc, x, H + 0.55, z + 1.28, 14), cyl(0.03, 0.03, 0.4, DARK, x, H + 0.33, z + 1.28, 8));
    }
  }
  // rolled towels on the loungers and a shower column at each end of the deck
  const towelTones = [0xf6f1e6, 0x3a9bb0, 0xf6f1e6, 0xe8826a];
  for (let i = 0; i < 11; i++) {
    if (i % 2) continue;
    const z = -19.5 + i * 2.55, x = lapEast(z) + 1.9;
    things.push(soft(0.55, 0.09, 0.5, 0.035, towelTones[(i / 2) % 4 | 0], x - 0.1, H + 0.5, z + 0.05, 0, 0, 0));
  }
  for (const z of [-20.5, 12.5]) {
    const x = lapEast(z) + 1.15;
    stop(x, z, 0.2, 2.3);
    things.push(cyl(0.05, 0.05, 2.3, 0xb8bcc0, x, H + 1.15, z, 8), cyl(0.2, 0.2, 0.03, 0xb8bcc0, x - 0.2, H + 2.3, z, 12), cyl(0.2, 0.22, 0.12, 0xd8d2c4, x, H + 0.06, z, 14));
  }

  // a lifebuoy hung on the pool rail, as in the photos
  { const lx = 3.9, lz = -24.6;
    things.push(paint(new THREE.TorusGeometry(0.3, 0.075, 8, 24).translate(lx, H + 1.0, lz), 0xe8601c), paint(new THREE.TorusGeometry(0.3, 0.078, 8, 6, 0.5).translate(lx, H + 1.0, lz), 0xf6f2ea), paint(new THREE.TorusGeometry(0.3, 0.078, 8, 6, 0.5).rotateZ(Math.PI).translate(lx, H + 1.0, lz), 0xf6f2ea), box(0.05, 1.1, 0.05, 0xb8bcc0, lx, H + 0.55, lz - 0.2)); }
  const umbrellas = [], shades = [];
  for (let z = -17; z <= 4; z += 6.4) umbrellas.push(z);
  for (const z of umbrellas) {
    const x = lapEast(z + 1.3) + 3.3;
    stop(x, z + 1.3, 0.12, 2.6);
    shades.push(...parasol(x, H, z + 1.3, 0xfbf7ec, { r: 1.75, rim: 2.3, rise: 0.62, pole: 0xb07642 }));
  }

  // ---- oval pavilions: a flat elliptical roof with a thick bronze rim and cream
  // panels, on slim posts, over a ring of seats and a patterned floor ----
  const rose = canvasTexture(256, 256, (c) => {
    c.fillStyle = '#d9cbb0';
    c.fillRect(0, 0, 256, 256);
    for (let r = 128; r > 8; r -= 14) {
      for (let a = 0; a < 24; a++) {
        c.fillStyle = ['#b98a5a', '#e8dcc4', '#5a7c8a', '#c9b48a'][(a + r / 14) % 4 | 0];
        c.beginPath();
        c.moveTo(128, 128);
        c.arc(128, 128, r, (a / 24) * 6.283, ((a + 0.5) / 24) * 6.283);
        c.fill();
      }
      c.fillStyle = '#efe6d2';
      c.beginPath();
      c.arc(128, 128, r - 6, 0, 6.283);
      c.fill();
    }
  }, { repeat: false });
  const roseMat = std({ map: rose, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const wicker = [];
  const oval = (px, pz, rx, rz, turn) => {
    const c = Math.cos(turn), s = Math.sin(turn);
    const at = (x, z) => [px + x * c + z * s, pz - x * s + z * c];
    const y = H + 3.3;
    const rim = new THREE.CatmullRomCurve3(ellipse(0, 0, rx, rz, 24).map(([x, z]) => {
      const [wx, wz] = at(x, z);
      return v3(wx, y, wz);
    }), true);
    things.push(paint(new THREE.TubeGeometry(rim, 72, 0.32, 8, true), 0x4a3826));
    things.push(paint(new THREE.CylinderGeometry(1, 1, 0.22, 48).scale(rx - 0.15, 1, rz - 0.15).rotateY(turn).translate(px, y + 0.05, pz), 0xeee5cf));
    // the panel joints across the cream infill
    for (let k = -rx + 1.2; k < rx - 0.6; k += 1.2) {
      const half = rz * Math.sqrt(Math.max(0, 1 - (k / rx) ** 2)) - 0.2;
      const [x, z] = at(k, 0);
      things.push(box(0.08, 0.05, half * 2, 0x8a7458, x, y + 0.18, z, turn));
    }
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * Math.PI * 2, [x, z] = at(Math.cos(t) * (rx - 0.6), Math.sin(t) * (rz - 0.6));
      things.push(cyl(0.08, 0.1, 3.3, 0x3a2e22, x, H + 1.65, z, 10));
      stop(x, z, 0.12, 3.3);
      if (i % 2) {
        const [qx, qz] = at(Math.cos(t) * (rx - 1.6), Math.sin(t) * (rz - 1.4));
        wicker.push({ x: qx, y: H, z: qz, ry: Math.atan2(px - qx, pz - qz), s: 1.08 });
        stop(qx, qz, 0.5, 0.75);
      }
    }
    stop(px, pz, 0.7);
    things.push(cyl(0.7, 0.7, 0.08, 0x4a3a28, px, H + 0.75, pz, 24), cyl(0.08, 0.2, 0.6, DARK, px, H + 0.45, pz, 10));
    g.add(new THREE.Mesh(new THREE.CircleGeometry(1, 48).scale(rx, rz, 1).rotateX(-Math.PI / 2).rotateY(turn).translate(px, H + 0.006, pz), roseMat));
  };
  oval(PAVILION.x, PAVILION.z, 3.8, 3.4, 0.5);
  oval(15.6, -16.4, 4.4, 3.1, -0.3);
  {
    const cane = std({ map: weave(), roughness: 0.8, side: THREE.DoubleSide }), [back, low] = barrel();
    g.add(instances(back, cane, wicker), instances(low, cane, wicker));
    g.add(instances(soft(0.62, 0.13, 0.6, 0.06, 0xf4eee0, 0, 0.42, 0.04), matte, wicker));
  }
  // a round slatted roof over the sunken seats
  const sx = PIT.x, sz = PIT.z;
  things.push(paint(new THREE.TorusGeometry(3.6, 0.2, 8, 48).rotateX(Math.PI / 2).translate(sx, H + 3.1, sz), 0x4a3826));
  for (let i = 0; i < 36; i++) {
    const t = (i / 36) * Math.PI * 2;
    things.push(rod(v3(sx + Math.cos(t) * 3.6, H + 3.1, sz + Math.sin(t) * 3.6), v3(sx + Math.cos(t) * 0.5, H + 3.25, sz + Math.sin(t) * 0.5), 0.06, 0.05, 0xa27248, 4));
    if (i % 9 === 0) things.push(cyl(0.08, 0.1, 3.1, 0x3a2e22, sx + Math.cos(t) * 3.45, H + 1.55, sz + Math.sin(t) * 3.45, 10));
  }

  // ---- dining tables with dark chairs, and a curved dark bar ----
  for (const [tx, tz] of [[15.4, -3.6], [18.6, -2.4], [15.2, 0.6], [18.8, 1.2]]) {
    stop(tx, tz, 0.95, 0.9);
    things.push(box(0.9, 0.05, 0.9, 0xe8e2d6, tx, H + 0.75, tz), cyl(0.05, 0.05, 0.72, DARK, tx, H + 0.37, tz, 8));
    for (const [cx, cz] of [[0.75, 0], [-0.75, 0], [0, 0.75], [0, -0.75]]) {
      const turn = Math.atan2(cx, cz);
      things.push(box(0.45, 0.05, 0.45, 0x2a2622, tx + cx, H + 0.45, tz + cz), box(0.45, 0.45, 0.05, 0x2a2622, tx + cx * 1.3, H + 0.7, tz + cz * 1.3, turn));
      for (const [lx, lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) things.push(box(0.03, 0.44, 0.03, 0x2a2622, tx + cx + lx, H + 0.22, tz + cz + lz));
    }
  }
  const bar = new THREE.Shape();
  bar.absarc(0, 0, 3.2, -1.1, 1.1, false);
  bar.absarc(0, 0, 2.5, 1.1, -1.1, true);
  things.push(paint(new THREE.ExtrudeGeometry(bar, { depth: 1.05, bevelEnabled: false, curveSegments: 24 }).rotateX(Math.PI / 2).translate(24.4, H + 1.05, -2.6), 0x2b2724));
  things.push(paint(new THREE.ExtrudeGeometry(bar, { depth: 0.06, bevelEnabled: false, curveSegments: 24 }).scale(1.03, 1.03, 1).rotateX(Math.PI / 2).translate(24.4, H + 1.11, -2.6), 0xd8d2c6));
  for (let k = -5; k <= 5; k++) stop(24.4 + Math.cos(k * 0.22) * 2.85, -2.6 + Math.sin(k * 0.22) * 2.85, 0.45);
  for (let k = -3; k <= 3; k++) {
    const a = Math.PI + k * 0.3;
    stop(24.4 + Math.cos(a) * 3.65, -2.6 + Math.sin(a) * 3.65, 0.2, 0.8);
    things.push(cyl(0.2, 0.2, 0.06, 0x2a2622, 24.4 + Math.cos(a) * 3.65, H + 0.78, -2.6 + Math.sin(a) * 3.65, 12), cyl(0.03, 0.03, 0.76, DARK, 24.4 + Math.cos(a) * 3.65, H + 0.38, -2.6 + Math.sin(a) * 3.65, 6));
  }

  // ---- the sunken round seats: steps down to a ring of cushions and a fire bowl ----
  const lathe = new THREE.LatheGeometry([[0, 0.6], [2.4, 0.6], [2.4, 1.0], [2.9, 1.0], [2.9, 1.2], [PIT.r, 1.2], [PIT.r, H]].map(([r, y]) => new THREE.Vector2(r, y)), 40).translate(PIT.x, 0, PIT.z);
  things.push(paint(lathe, 0xcfc8ba));
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * Math.PI * 2;
    things.push(soft(1.1, 0.16, 0.42, 0.07, 0xeee6d4, PIT.x + Math.cos(t) * 2.65, 1.09, PIT.z + Math.sin(t) * 2.65, 0, -t + Math.PI / 2, 0));
  }
  things.push(cyl(0.65, 0.4, 0.45, 0x3a3a3a, PIT.x, 0.82, PIT.z, 20));

  // ---- cabanas on the courts' side: posts, a slatted roof, curtains, a day bed ----
  const curtains = [];
  const cabana = (x, z, len) => {
    for (const [dx, dz] of [[-1.5, -len / 2], [1.5, -len / 2], [-1.5, len / 2], [1.5, len / 2]]) things.push(box(0.14, 2.8, 0.14, TEAK, x + dx, H + 1.4, z + dz));
    for (const dx of [-1.5, 1.5]) things.push(box(0.16, 0.24, len + 0.4, TEAK, x + dx, H + 2.85, z));
    for (let k = -len / 2; k <= len / 2; k += 0.5) things.push(box(3.4, 0.08, 0.12, 0xa27248, x, H + 3.0, z + k));
    for (let k = -len / 2 + 1.2; k < len / 2; k += 2.6) things.push(soft(2, 0.4, 2, 0.15, 0xf2ece0, x, H + 0.3, z + k), soft(0.4, 0.5, 1.8, 0.15, 0xd8c8aa, x + 0.85, H + 0.7, z + k));
    for (let k = -len / 2 + 0.4; k <= len / 2 - 0.3; k += 0.8) stop(x, z + k, 1.1);
    curtains.push({ x: x + 1.55, y: H + 1.4, z, sx: 0.04, sy: 2.7, sz: len });
    for (const e of [-1, 1]) curtains.push({ x: x + 0.9, y: H + 1.4, z: z + e * (len / 2 + 0.02), sx: 1.2, sy: 2.7, sz: 0.04 });
  };
  cabana(22, -10.6, 3);
  cabana(23, 19.5, 8);

  // ---- raised round stone planters: frangipani in flower, palms, shrubs ----
  const beds = [], flowers = [], uplights = [];
  const planters = [[0.6, -30, 2.6], [21.6, -15.6, 1.2], [10.8, -1.5, 1.5], [20.4, 14, 1.2], [5, 26.2, 1.5], [17.6, 24.2, 1.5], [24.4, 10.8, 1.3], [17, -7, 1.1], [2.5, -26, 1.4], [13.6, 18.6, 1.2], [5.4, 20, 1]];
  const frangipani = [];
  for (const [cx, cz, r] of planters) {
    things.push(cyl(r, r + 0.08, 0.55, 0xc9c4b8, cx, H + 0.27, cz, 32), cyl(r - 0.12, r - 0.12, 0.06, 0x4a3828, cx, H + 0.52, cz, 32));
    stop(cx, cz, r + 0.05, 0.95);
    frangipani.push({ x: cx, y: H + 0.5, z: cz, s: 0.3 + r * 0.08, ry: cx * 3 });
    for (let i = 0; i < r * 7; i++) {
      const t = random() * 6.3, q = Math.sqrt(random()) * (r - 0.3);
      (random() < 0.35 ? flowers : beds).push({ x: cx + Math.cos(t) * q, y: H + 0.5, z: cz + Math.sin(t) * q, s: random.range(0.6, 1), ry: random() * 6 });
    }
    uplights.push({ x: cx + r * 0.5, y: H + 0.6, z: cz });
  }
  // low planting along the wavy edge over the courts
  edge.forEach(([x, z], i) => {
    if (x > 17 && i % 2 === 0) beds.push({ x: x - Math.sign(x) * 0.7, y: H, z, s: random.range(0.8, 1.2), ry: i });
  });
  // ---- the ribbon: three stepped terraces clad in vertical timber fins, rails and planting,
  // running round the deck wherever it faces the court (as in the photos of the podium) ----
  const ribbonGlass = [], fins = [];
  {
    const n = edge.length;
    let area = 0;
    edge.forEach(([x, z], i) => { const [x2, z2] = edge[(i + 1) % n]; area += x * z2 - x2 * z; });
    const turn = area > 0 ? 1 : -1;
    const norm = edge.map((p, i) => {
      const a = edge[(i + n - 1) % n], b = edge[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [((b[1] - a[1]) / l) * turn, (-(b[0] - a[0]) / l) * turn];
    });
    const faces = edge.map((p) => p[0] > -3.5);
    const start = faces.findIndex((v, i) => v && !faces[(i + n - 1) % n]);
    const run = [];
    for (let k = 0; start >= 0 && k < n && faces[(start + k) % n]; k++) run.push((start + k) % n);
    const along = (w) => run.map((i) => [edge[i][0] + norm[i][0] * w, edge[i][1] + norm[i][1] * w]);
    // each terrace: a pale slab edge sticking out, a glass rail on it, planting along the back
    for (const [y, w] of [[1.4, 0.95], [2.8, 0.95], [H, 0.4]]) {
      const outer = along(w), inner = along(0).reverse();
      things.push(ringSlab([...outer, ...inner], null, y, 0.24, CHAMPAGNE), ringSlab(along(w + 0.04).concat(along(w - 0.05).reverse()), null, y - 0.24, 0.1, BRONZE));
      ribbonGlass.push(ribbon(along(w - 0.12), y, y + (y === H ? 1.05 : 1.12)));
      if (y !== H) run.forEach((i, k) => { if (k % 2 === 0) beds.push({ x: edge[i][0] + norm[i][0] * 0.45, y: y, z: edge[i][1] + norm[i][1] * 0.45, s: random.range(0.55, 0.8), ry: k }); });
    }
    // the fins: upright teak slats in three tones, with a gap now and then where the glass shows
    const tones = [0xc08848, 0xd29a58, 0xa8703c, 0xdca868];
    for (const y0 of [0, 1.4, 2.8]) {
      let count = 0;
      for (let k = 0; k < run.length - 1; k++) {
        const a = run[k], b = run[k + 1], len = Math.hypot(edge[b][0] - edge[a][0], edge[b][1] - edge[a][1]), m = Math.max(1, Math.round(len / 0.4));
        for (let q = 0; q < m; q++) {
          if (++count % 9 === 5) continue;
          const t = (q + 0.5) / m, nx = norm[a][0] + (norm[b][0] - norm[a][0]) * t, nz = norm[a][1] + (norm[b][1] - norm[a][1]) * t;
          const x = edge[a][0] + (edge[b][0] - edge[a][0]) * t + nx * 0.14, z = edge[a][1] + (edge[b][1] - edge[a][1]) * t + nz * 0.14;
          fins.push({ x, y: y0 + 0.59, z, sx: 0.27, sy: 1.18, sz: 0.18, ry: Math.atan2(nx, nz), color: tones[(count * 7 + y0 * 3) % 4 | 0] });
        }
      }
    }
  }
  // steps down to the loop court
  for (let k = 0; k * 0.4 < H; k++) things.push(box(0.45, H - k * 0.4, 4.4, 0xcfc8ba, 26.5 + k * 0.45, (H - k * 0.4) / 2, 4.6));
  // a glass guard on the outer edges, kept clear of the pool on the river side
  const guard = [], posts = [];
  for (const [a, b] of [[[-5.95, -38], [-5.95, LAP.z0 - 0.8]], [[-5.95, LAP.z1 + 0.8], [-5.95, 28.4]], [[-5.95, -38], [6.6, -38]]]) {
    guard.push(ribbon([a, b], H, H + 1.1));
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.2);
    for (let k = 0; k <= n; k++) posts.push({ x: a[0] + ((b[0] - a[0]) * k) / n, y: H + 0.55, z: a[1] + ((b[1] - a[1]) * k) / n, sx: 0.06, sy: 1.1, sz: 0.08 });
  }
  g.add(mesh(flat(things), satin));
  g.add(fine(
    new THREE.Mesh(merge(guard), railMat), blocks(posts, bronzeMat, false),
    new THREE.Mesh(merge(ribbonGlass), railMat), blocks(fins, std({ color: 0xffffff, roughness: 0.62 })),
    blocks(curtains, std({ color: 0xf6f2e8, roughness: 0.9, transparent: true, opacity: 0.85, side: THREE.DoubleSide }), false),
    instances(new THREE.SphereGeometry(0.12, 8, 6), warmLight, uplights, false),
  ));
  g.add(instances(shrub(23, [0x4a9a20, 0x6fae24]), leafMaterial, beds), fine(instances(flowerClump(27, 0xffa03a), leafMaterial, flowers, false)));
  g.add(plant(shadeTree(613, [0x5a9a28, 0x76aa2c], [0xfffaf0, 0xffe08a]), frangipani, false));
  const palms = [[10.3, -14], [10.3, -2], [9.6, 4], [-3.5, 27], [1.5, 27.2], [24, -13], [24.5, 15], [19.8, 4.4], [22.4, 3.4], [20.8, 9.6], [3.6, -33], [-2.4, -34], [19.6, 25.8], [13.6, 25.6], [25.4, -18]]
    .map(([x, z], i) => ({ x, y: H, z, s: 0.85 + (i % 3) * 0.14, ry: i * 2.2 }));
  for (const p of palms) stop(p.x, p.z, 0.22, 4);
  g.add(mesh(flat(shades), std({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide })));
  g.add(plant(palm(63), palms.map((p) => ({ ...p, s: p.s * 0.52 }))));
  return g;
}

// ---- the court between the towers: a dark paved loop under big trees, lawns ----
function court() {
  const g = new THREE.Group();
  g.position.set(320, BASE, 279);
  g.rotation.y = DJOY.ry;
  const darkMap = pavers(0x56524c, 48, 24, 0.07, '#2e2c29');
  darkMap.repeat.set(1 / 2.4, 1 / 2.4);
  const lawnMat = std({ color: 0x5f9a2e, roughness: 0.95 });
  const things = [], lamps = [], bushes = [], flowers = [], trees = [], big = [];
  const outer = ellipse(-1, 0, 12.5, 14, 64), island = ellipse(-1, 0, 7.4, 8.6, 64);
  g.add(shell(floor(outer, 0.04, [island]), std({ map: darkMap, roughness: 0.8 })), shell(floor(island, 0.3), lawnMat));
  things.push(paint(ribbon(island, 0, 0.32, true), STONE), paint(ribbon(outer, 0, 0.12, true), STONE));
  big.push({ x: -1, z: -3.5, s: 0.95, ry: 1 }, { x: -3.6, z: 3.4, s: 0.8, ry: 2 }, { x: 2.4, z: 3.8, s: 0.85, ry: 3 });
  for (let i = 0; i < 26; i++) {
    const a = random() * 6.3, r = random.range(0.7, 0.92);
    (random() < 0.3 ? flowers : bushes).push({ x: -1 + Math.cos(a) * 7.4 * r, y: 0.3, z: Math.sin(a) * 8.6 * r, s: random.range(0.7, 1.2), ry: a });
  }
  // lawn strips with clipped hedges along the towers' feet, trees between
  const strip = (x0, x1, z0, z1) => {
    g.add(shell(floor(rect(x0, x1, z0, z1), 0.25), lawnMat));
    things.push(paint(ribbon(rect(x0, x1, z0, z1), 0, 0.28, true), STONE));
    for (let x = x0 + 1; x < x1 - 0.5; x += 1.3) bushes.push({ x, y: 0.25, z: (z0 + z1) / 2 + (z1 > 0 ? -1 : 1) * 0.6, s: random.range(0.8, 1.1), ry: x });
    for (let x = x0 + 4; x < x1 - 2; x += 9) trees.push({ x, z: (z0 + z1) / 2, y: 0.25, s: 0.5, ry: x });
  };
  strip(-11, 40, 17, 22);
  strip(-11, 40, -22, -17);
  // the eastern garden, after the photos: two pale paving bands weaving across the court
  // in long S curves, round stone tree pits along them, lens-shaped beds between
  const overlay = (color, f) => std({ color, roughness: 0.82, polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f });
  const swing = (x, phase) => 7 * Math.sin((x - 12) * 0.17 + phase);
  const spineOf = (phase) => Array.from({ length: 42 }, (_, i) => { const x = 12 + i * 0.75; return [x, swing(x, phase)]; });
  const bandOf = (spine, w) => {
    const left = [], right = [];
    spine.forEach(([x, z], i) => {
      const a = spine[Math.max(0, i - 1)], b = spine[Math.min(spine.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
      left.push([x + nx * w / 2, z + nz * w / 2]);
      right.push([x - nx * w / 2, z - nz * w / 2]);
    });
    return [...left, ...right.reverse()];
  };
  for (const phase of [0, Math.PI]) {
    const spine = spineOf(phase);
    g.add(shell(floor(bandOf(spine, 3.4), 0.06), overlay(0x9a9285, -2)), shell(floor(bandOf(spine, 2.4), 0.07), overlay(0xe4ded2, -3)));
  }
  const bed = (x, z, rx, rz, seed) => {
    g.add(shell(floor(blob(x, z, rx, rz, seed), 0.22), lawnMat));
    things.push(paint(ribbon(blob(x, z, rx + 0.18, rz + 0.18, seed), 0, 0.25, true), STONE));
    for (let i = 0; i < rx * rz * 0.9; i++) {
      const a = random() * 6.3, r = Math.sqrt(random()) * 0.85;
      (random() < 0.3 ? flowers : bushes).push({ x: x + Math.cos(a) * rx * r, y: 0.22, z: z + Math.sin(a) * rz * r, s: random.range(0.7, 1.2), ry: a });
    }
    big.push({ x: x - rx * 0.15, z, s: 0.5 + rx * 0.04, ry: seed });
  };
  bed(21.2, 0, 4.4, 3.2, 1.3);
  bed(21.2, 11.6, 5, 3, 3.4);
  bed(21.2, -11.6, 5, 3, 4.2);
  bed(31, 8.4, 3.4, 2.8, 2.1);
  bed(31, -8.4, 3.4, 2.8, 5.1);
  bed(14, 9.4, 2.6, 2.6, 6.2);
  bed(14, -9.4, 2.6, 2.6, 7.3);
  // round tree pits where the bands bend: a stone ring, dark soil, a young tree
  const pits = [];
  for (const [x, phase, side] of [[17, 0, 1], [25.4, 0, -1], [33.5, 0, 1], [17, Math.PI, -1], [25.4, Math.PI, 1], [33.5, Math.PI, -1]]) {
    const z = swing(x, phase) + side * 2.9;
    things.push(cyl(1.25, 1.32, 0.45, 0xcfc8ba, x, 0.22, z, 28), cyl(1.1, 1.1, 0.06, 0x3f3226, x, 0.46, z, 28));
    pits.push({ x, z, y: 0.45, s: 0.46, ry: x });
  }
  g.add(plant(shadeTree(89, [0x58a522, 0x76aa2c]), pits, false));
  for (const [x, z, ry] of [[19, 2.6, 0.4], [24, -2.6, -0.4], [21.2, 5.2, 0]]) things.push(soft(1.8, 0.12, 0.55, 0.05, 0xa5754a, x, 0.5, z, 0, ry), box(0.1, 0.42, 0.5, DARK, x - 0.7, 0.21, z, ry), box(0.1, 0.42, 0.5, DARK, x + 0.7, 0.21, z, ry));

  // the stepped glass skylight ramp climbing to the deck at the north end of the wall: each
  // step a dark riser, a bronze frame and a pane of glass over the floors below
  const panes = [];
  for (let k = 0; k < 6; k++) {
    const x = -3.4 - k * 1.5, top = 0.45 + k * 0.62;
    things.push(box(1.5, top, 4.2, k % 2 ? 0x8aa2b0 : 0x9db4c0, x, top / 2, -10.5), box(1.58, 0.14, 4.4, BRONZE, x, top + 0.05, -10.5));
    for (const e of [-1, 1]) things.push(box(1.5, 0.1, 0.1, BRONZE, x, top + 0.2, -10.5 + e * 2.05));
    panes.push(box(1.36, 0.05, 3.9, 0xffffff, x, top + 0.14, -10.5, 0, 0, 0.14));
  }
  g.add(fine(new THREE.Mesh(merge(panes), railMat)));
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * 6.283, x = -1 + Math.cos(a) * 13.3, z = Math.sin(a) * 14.8;
    things.push(cyl(0.07, 0.09, 0.9, DARK, x, 0.45, z, 8));
    lamps.push({ x, y: 0.95, z });
  }
  g.add(mesh(flat(things), satin));
  g.add(instances(new THREE.SphereGeometry(0.16, 10, 8), warmLight, lamps, false));
  g.add(instances(shrub(41, [0x3f8a1e, 0x58a522]), leafMaterial, bushes, false), fine(instances(flowerClump(43, 0xff6ab0), leafMaterial, flowers, false)));
  g.add(plant(shadeTree(83, [0x4a9a22, 0x6aa828]), trees, false), plant(shadeTree(87, [0x3f8a1e, 0x5a9e26]), big, false));
  return g;
}

// ---- the rest of the base roof: timber decks, lawns and planters in a grid ----
function terraces() {
  const g = new THREE.Group();
  const roofIn = inset(4.2);
  const local = (x, z, o, ry) => {
    const dx = x - o.x, dz = z - o.z;
    return [dx * Math.cos(ry) - dz * Math.sin(ry), dx * Math.sin(ry) + dz * Math.cos(ry)];
  };
  const taken = (x, z) => {
    const [dx, dz] = local(x, z, DECK, DECK.ry);
    if (dx > -8 && dx < 30 && dz > -41 && dz < 31) return true;
    const [cx, cz] = local(x, z, { x: 320, z: 279 }, DJOY.ry);
    if (cx > -14 && cx < 44 && Math.abs(cz) < 24) return true;
    for (const [tx, tz] of [[336.4, 241.4], [304, 316.7]]) {
      const [ax, az] = local(x, z, { x: tx, z: tz }, DJOY.ry);
      if (Math.abs(ax) < HALF + 4 && Math.abs(az) < DEEP + 3.5) return true;
    }
    return false;
  };
  const wood = [], lawn = [], parts = [], bushes = [], trees = [], seats = [];
  const c = Math.cos(DJOY.ry), s = Math.sin(DJOY.ry);
  for (let i = -30; i <= 30; i++) {
    for (let j = -30; j <= 30; j++) {
      const lx = i * 5, lz = j * 5;
      const x = 320 + lx * c + lz * s, z = 279 - lx * s + lz * c;
      if (!inside(roofIn, x, z) || taken(x, z)) continue;
      const k = (i * 7 + j * 3 + 99) % 4;
      if (k === 0 || k === 2) {
        wood.push({ x, y: BASE + 0.08, z, ry: DJOY.ry, sx: 4.6, sy: 0.16, sz: 4.6 });
        if (k === 0) seats.push({ x, y: BASE + 0.36, z, ry: DJOY.ry + 0.3, sx: 1.8, sy: 0.3, sz: 0.7 });
      } else if (k === 1) {
        lawn.push({ x, y: BASE + 0.15, z, ry: DJOY.ry, sx: 4.4, sy: 0.3, sz: 4.4 });
        parts.push(box(4.6, 0.34, 4.6, 0xd2cabb, x, BASE + 0.14, z, DJOY.ry));
        for (let n = 0; n < 5; n++) bushes.push({ x: x + random.range(-1.6, 1.6), y: BASE + 0.3, z: z + random.range(-1.6, 1.6), s: random.range(0.8, 1.2), ry: n });
        trees.push({ x, z, y: BASE + 0.3, s: 0.42, ry: i + j });
      } else {
        parts.push(cyl(1.1, 1.15, 0.6, 0xc9c4b8, x, BASE + 0.3, z, 24), soft(1.8, 1.1, 1.2, 0.1, 0xbfc5c8, x + 1.6, BASE + 0.55, z - 1.4, 0, DJOY.ry));
        bushes.push({ x, y: BASE + 0.6, z, s: 1.3, ry: i });
      }
    }
  }
  g.add(blocks(wood, std({ color: 0x9a6a44, roughness: 0.75 })), blocks(lawn, std({ color: 0x5f9a2e, roughness: 0.95 }), false), blocks(seats, std({ color: 0xf0ebe0, roughness: 0.7 }), false));
  if (parts.length) g.add(mesh(flat(parts), matte));
  g.add(instances(shrub(51, [0x4a9a20, 0x6fae24]), leafMaterial, bushes, false), plant(shadeTree(57, [0x58a522, 0x8cbc2a]), trees, false));
  return g;
}

// ---- the river front: only the faces that look toward the river (west), never the road or back sides ----
// By eye, not measured: lit shop windows between bronze mullions behind the colonnade, warm light strips under the
// loggia floors, stone planters between the columns, benches and bollard lights on the pavement.
const operaBronze = std({ color: BRONZE, roughness: 0.35, metalness: 0.7, envMapIntensity: 1.2 });
const operaGlass = std({ color: 0x2a2420, roughness: 0.1, metalness: 0.5, envMapIntensity: 1.7 });
const operaLit = glowAtNight(std({ color: 0x4a3a2e, roughness: 0.12, metalness: 0.5, envMapIntensity: 1.5 }), 0xffc27a, 1.0);
const operaStrip = glowAtNight(std({ color: 0xfff0d0, roughness: 0.4 }), 0xffc878, 1.6);
function riverFront() {
  const g = new THREE.Group();
  const bronze = [], glass = [], lit = [], stone = [], strips = [], wood = [], green = [];
  sides.forEach((s) => {
    if (s.nx > -0.3 || s.len < 12) return;
    const at = (d, out) => alongSide(s, d, out);
    const bays = Math.max(1, Math.round(s.len / 6.2)), w = s.len / bays;
    // two shop windows in every bay, bronze mullions between, a transom rail above
    for (let b = 0; b < bays; b++) for (let k = 0; k < 2; k++) {
      const d = w * (b + 0.25 + 0.5 * k), [x, z] = at(d, -GLASS_IN + 0.08);
      ((b * 2 + k) % 3 ? lit : glass).push(box(w / 2 - 0.3, 3.25, 0.05, 0x2a2420, x, 0.45 + 1.62, z, s.ry));
    }
    for (let b = 0; b <= bays * 2; b++) { const [x, z] = at((w * b) / 2, -GLASS_IN + 0.1); bronze.push(box(0.1, 3.9, 0.22, BRONZE, x, 2.0, z, s.ry)); }
    { const [x, z] = at(s.len / 2, -GLASS_IN + 0.1); bronze.push(box(s.len - 0.2, 0.12, 0.26, BRONZE, x, 3.78, z, s.ry), box(s.len - 0.2, 0.18, 0.3, 0x3a2a22, x, 0.3, z, s.ry)); }
    // warm light strips under each loggia floor
    for (const y of [4.58, 8.68, 12.68]) { const [x, z] = at(s.len / 2, -1.3); strips.push(box(s.len - 1.4, 0.05, 0.16, 0xfff0d0, x, y, z, s.ry)); }
    // stone planters between the columns, with a low green top
    for (let b = 0; b < bays; b++) {
      const [x, z] = at(w * (b + 0.5), -0.55);
      stone.push(box(w * 0.5, 0.55, 0.7, 0xcfc6b5, x, 0.5, z, s.ry));
      green.push(box(w * 0.5 - 0.15, 0.2, 0.55, 0x4f8a2a, x, 0.85, z, s.ry));
    }
    // benches and bollard lights on the pavement
    const spots = Math.max(1, Math.floor(s.len / 12));
    for (let i = 1; i <= spots; i++) {
      const [bx, bz] = at((i * s.len) / (spots + 1), 2.6);
      wood.push(box(1.9, 0.07, 0.5, TEAK, bx, 0.47, bz, s.ry), box(0.12, 0.45, 0.45, 0x3a3733, bx + s.tx * 0.8, 0.22, bz + s.tz * 0.8, s.ry), box(0.12, 0.45, 0.45, 0x3a3733, bx - s.tx * 0.8, 0.22, bz - s.tz * 0.8, s.ry));
      const [lx, lz] = at(((i + 0.45) * s.len) / (spots + 1), 2.6);
      strips.push(cyl(0.1, 0.12, 0.85, 0xfff0d0, lx, 0.5, lz, 10));
    }
  });
  const add = (list, mat, cast = true) => { if (list.length) { const m = mesh(flat(list), mat); m.castShadow = cast; g.add(m); } };
  add(bronze, operaBronze); add(glass, operaGlass, false); add(lit, operaLit, false); add(stone, matte); add(strips, operaStrip, false); add(wood, matte); add(green, matte, false);
  return g;
}

// ---- walking on the pool deck (player.js): where you can stand, what stands in the way, and the lift up from the pavement ----
const LIFT_UP = { x: 9.5, z: 26.7 };                                                                        // the lift house on the deck, local; its doors face north
const LIFT_SIDE = sides[9], LIFT_D = 16.07;                                                                  // and on the pavement, on the side facing the courts and the river
export const OPERA_ROOF = {
  y: BASE + H + 0.01,
  posts: [],                                                                                                // { x, z, r, base, top }, world: filled in by poolDeck()
  edge: null, holes: [],
  on(x, z, r = 0) {
    if (!this.edge || Math.abs(x - DECK.x) > 50 || Math.abs(z - DECK.z) > 50) return false;
    const dx = x - DECK.x, dz = z - DECK.z, c = Math.cos(DECK.ry), s = Math.sin(DECK.ry), u = dx * c - dz * s, v = dx * s + dz * c, R = r + 0.3;
    if (Math.hypot(u - PIT.x, v - PIT.z) < PIT.r + r + 0.1) return false;
    for (const [a, b] of [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]]) if (!inside(this.edge, u + a, v + b)) return false;
    for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) for (const h of this.holes) if (inside(h, u + a, v + b)) return false;
    return true;
  },
  // the clear spot nearest (x, z), or null when that is nowhere near the deck
  spot(x, z) {
    for (let k = 0; k < 26; k++) for (let i = 0; i < (k ? 12 : 1); i++) {
      const px = x + Math.sin(i * 0.5236) * k * 0.5, pz = z + Math.cos(i * 0.5236) * k * 0.5;
      if (this.on(px, pz, 0.4) && !this.posts.some((p) => Math.hypot(px - p.x, pz - p.z) < p.r + 0.5)) return [px, pz];
    }
    return null;
  },
  // standing at a lift's doors? then where it takes you: { to: [x, z, facing], y }
  lift(x, z, floorY) {
    const up = floorY > 15, [ux, uz] = deckAt(LIFT_UP.x, LIFT_UP.z - 1.5), [gx, gz] = alongSide(LIFT_SIDE, LIFT_D, 1.95);
    if (up && Math.hypot(x - ux, z - uz) < 0.8) { const [tx, tz] = alongSide(LIFT_SIDE, LIFT_D, 3.9); return { to: [tx, tz, LIFT_SIDE.turn], y: 0.3 }; }
    if (!up && floorY < 2 && Math.hypot(x - gx, z - gz) < 0.8) { const [tx, tz] = deckAt(LIFT_UP.x, LIFT_UP.z - 3.6); return { to: [tx, tz, DECK.ry + Math.PI], y: this.y }; }
    return null;
  },
};
// a small lift house in bronze and glass, its doors toward +z, the name lit over them
function liftHouse(label) {
  const g = new THREE.Group(), W = 3, D = 2.2, T = 3.1, frame = [], glow = [], glassy = [];
  frame.push(box(W + 0.5, 0.22, D + 0.7, 0x4a3826, 0, T + 0.11, 0.1), box(W + 0.2, 0.08, D + 0.4, CHAMPAGNE, 0, T - 0.04, 0.1), box(W, 0.12, D, 0xcfc8ba, 0, 0.06, 0), box(W - 0.2, T, 0.12, 0x8a6e4e, 0, T / 2, -D / 2 + 0.1));
  for (const x of [-W / 2 + 0.08, W / 2 - 0.08]) for (const z of [-D / 2 + 0.08, D / 2 - 0.08]) frame.push(box(0.16, T, 0.16, 0x4a3826, x, T / 2, z));
  for (const x of [-0.86, 0.86]) frame.push(box(0.1, T - 0.5, 0.18, CHAMPAGNE, x, (T - 0.5) / 2, D / 2 - 0.08));
  frame.push(box(1.82, 0.1, 0.18, CHAMPAGNE, 0, T - 0.5, D / 2 - 0.08), box(0.08, 0.26, 0.05, 0x2c2a2a, 1.12, 1.2, D / 2 + 0.02));
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) frame.push(box(0.05, T - 0.2, 0.1, 0xc08848, s * (W / 2 - 0.02), T / 2, -D / 2 + 0.3 + k * 0.2));                  // teak fins, as on the terraces
  for (const s of [-1, 1]) { glow.push(box(0.8, T - 0.62, 0.05, 0xfff0d0, s * 0.415, (T - 0.56) / 2 + 0.05, D / 2 - 0.1)); glassy.push(box(0.4, T - 0.3, 0.04, 0x24303a, s * 1.12, T / 2, D / 2 - 0.1)); }
  frame.push(box(0.02, T - 0.62, 0.07, 0x4a3826, 0, (T - 0.56) / 2 + 0.05, D / 2 - 0.08));
  const tex = canvasTexture(512, 80, (c) => { c.fillStyle = '#241f1a'; c.fillRect(0, 0, 512, 80); c.fillStyle = '#f3d9a0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 40px Georgia, serif'; c.fillText(label, 256, 43); }, { repeat: false });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.4), std({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55 }));
  sign.position.set(0, T - 0.24, D / 2 + 0.03);
  g.add(mesh(flat(frame), satin), mesh(flat(glow), glowAtNight(std({ color: 0xe9d7b2, roughness: 0.25, metalness: 0.3 }), 0xffc878, 0.8)), mesh(flat(glassy), std({ color: 0x3a4a56, roughness: 0.08, metalness: 0.5 })), sign);
  return g;
}
function lifts() {
  const g = new THREE.Group(), up = liftHouse('SKY POOL · LỐI XUỐNG'), low = liftHouse('SKY POOL · HỒ BƠI');
  const [ux, uz] = deckAt(LIFT_UP.x, LIFT_UP.z), [gx, gz] = alongSide(LIFT_SIDE, LIFT_D, 0.55);
  up.position.set(ux, BASE + H, uz); up.rotation.y = DECK.ry + Math.PI;
  low.position.set(gx, 0.2, gz); low.rotation.y = LIFT_SIDE.turn;
  g.add(up, low);
  return g;
}

export function residence() {
  const g = new THREE.Group();
  g.add(riverFront(), podium(), street(), poolDeck(), lifts(), court(), terraces(), tower(336.4, 241.4, 1, 0), tower(304, 316.7, -1, -1));
  return g;
}

// ---- guests in swimwear, from the project's own people models (sw1-sw4: bikini and sarong, bikini and board shorts) ----
// returns [{ look, place(t) }] for the crowd in life.js
export function poolGuests() {
  const out = [], root = new THREE.Matrix4().makeRotationY(DECK.ry).setPosition(DECK.x, BASE, DECK.z), tilt = new THREE.Euler(0, 0, 0, 'YXZ');
  let seed = 520;
  // everyone is on the deck in ordinary summer clothes, none in the water
  const add = (pose, fn, extra = {}) => {
    const look = lookFor(seed++, { pose, hat: null, backpack: false, shoulderBag: null, mask: null, shades: false, scale: 1, ...extra }), m = new THREE.Matrix4();
    out.push({ look, place: (t) => { const p = fn(t); tilt.set(0, p.ry ?? 0, 0); m.makeRotationFromEuler(tilt).setPosition(p.x, p.y, p.z); return { matrix: m.premultiply(root), phase: p.phase ?? 0 }; } });
  };
  // standing and chatting on the timber deck beside the pool, looking out at the river
  [[-13, 'stand', 0.3], [-9.6, 'crossed', -0.2], [-3.8, 'stand', 0.5], [1, 'stand', 0.25], [7.5, 'crossed', -0.3], [13.5, 'stand', 0.2]].forEach(([z, pose, a], n) =>
    add(pose, () => ({ x: lapEast(z) + 3.7, y: H, z, ry: -Math.PI / 2 + a })));
  // two strolling slowly along the deck
  [[lapEast(0) + 5.4, 0], [lapEast(0) + 6.4, 3]].forEach(([x, ph], n) => add('walk', (t) => {
    const a = t * 0.06 + ph, z = -4 + 14 * Math.sin(a), up = Math.cos(a) >= 0;
    return { x, y: H, z, ry: up ? 0 : Math.PI, phase: t * 1.5 + n };
  }));
  return out;
}
