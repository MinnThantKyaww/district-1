// What stands behind the café, across the road: Thủ Thiêm Riverstage (a low
// oval hall ringed with white bands), round pavilions, a fan-shaped plaza, the
// planting beds and the stone sculpture garden. (The temple is temple.js.)
// Layout from the satellite view, looks from photos on Google Maps. The two
// footprints that OpenStreetMap has are used as they are.
import { parasol } from './parasol.js';
import { houseOfPaint } from './houseofpaint.js';
import * as THREE from 'three';
import { v3, box, cyl, rod, merge, mesh, solid, instances, canvasTexture, rng, paint } from './kit.js';
import { soft, orb } from './shape3d.js';
import { shrub, shadeTree, plant, flowerClump, grassTuft, leafMaterial, grassMaterial } from './plants.js';
import { lookFor } from './people.js';
import { inStage } from './layout.js';
import { lightPools } from './glow.js';
import { glowAtNight } from './paint.js';
import { surfaced } from './textures.js';
import { coatedGlass, mirrored } from './materials.js';

const WHITE = 0xf3f1ea, DARK = 0x2b3138, STONE = 0xbdb6a8;
// at night the glass drum is lit from inside with a cool blue-cyan glow, as in the Google and TikTok night photos
// by day it is dark reflecting glass, as in the photos: the plaza, cafés and sky show in it, broken pane by pane
const glass = glowAtNight(coatedGlass({ color: 0x24343f, roughness: 0.02, side: THREE.DoubleSide, mirror: 3.0 }), 0x3b8fe6, 0.35);
const warm = new THREE.MeshStandardMaterial({ color: 0xffe2a6, emissive: 0xffb54d, emissiveIntensity: 0.9 });

const middle = (ring) => ring.reduce(([a, b], [x, z]) => [a + x / ring.length, b + z / ring.length], [0, 0]);
const grow = (ring, by) => {
  const [cx, cz] = middle(ring);
  return ring.map(([x, z]) => {
    const d = Math.hypot(x - cx, z - cz);
    return [cx + ((x - cx) * (d + by)) / d, cz + ((z - cz) * (d + by)) / d];
  });
};
const oval = (cx, cz, rx, rz, n = 48) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * Math.PI * 2) * rx, cz + Math.sin((i / n) * Math.PI * 2) * rz]);

// upright wall round a ring
function wall(ring, y0, y1) {
  const pos = [], idx = [];
  ring.forEach(([x, z], i) => {
    const [x2, z2] = ring[(i + 1) % ring.length], n = pos.length / 3;
    pos.push(x, y0, z, x2, y0, z2, x2, y1, z2, x, y1, z);
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// the same wall in panes about `wide` metres across, each a hair off true, so the reflection breaks from pane to pane
function glazing(ring, y0, y1, wide = 1.3) {
  const g = wall(split(ring, wide), y0, y1), n = g.attributes.normal, random = rng(29), v = new THREE.Vector3();
  for (let i = 0; i < n.count; i += 4) {
    v.fromBufferAttribute(n, i);
    v.x += random.range(-0.03, 0.03); v.y += random.range(-0.02, 0.02); v.z += random.range(-0.03, 0.03);
    v.normalize();
    for (let k = 0; k < 4; k++) n.setXYZ(i + k, v.x, v.y, v.z);
  }
  return g;
}
const flatShape = (ring, y) => new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, z)))).rotateX(Math.PI / 2).translate(0, y, 0);
// a hand-carved stone: a sphere pushed in and out by smooth noise, flattened underneath, with chisel facets
function rock(rx, ry, rz, seed, color, x, y, z, turn = 0) {
  const g = new THREE.SphereGeometry(1, 30, 22), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let a = p.getX(i), b = p.getY(i), c = p.getZ(i);
    const n = 1 + 0.15 * Math.sin(a * 3.1 + seed) * Math.cos(c * 2.7 + seed * 1.3) + 0.08 * Math.sin(b * 5 + seed * 2) + 0.035 * Math.sin((a + c) * 11 + seed);
    a *= n; b *= n; c *= n;
    if (b < -0.55) b = -0.55 + (b + 0.55) * 0.12;
    p.setXYZ(i, a * rx, b * ry, c * rz);
  }
  g.computeVertexNormals();
  return paint(g.rotateY(turn).translate(x, y + ry * 0.55, z), color);
}
function floor(ring, y, color) {
  const flat = new THREE.MeshStandardMaterial({ color, roughness: 0.82, side: THREE.DoubleSide });
  const grassy = new THREE.Color(color).g > new THREE.Color(color).r * 1.2;
  const m = new THREE.Mesh(flatShape(ring, y), grassy ? flat : surfaced(flat, 'paver'));
  m.receiveShadow = true;
  return m;
}
// a line of thin bars round a ring, optionally only some of them
function band(parts, ring, y, h, d, color, keep = () => true) {
  ring.forEach(([x, z], i) => {
    const [x2, z2] = ring[(i + 1) % ring.length];
    if (keep(i)) parts.push(box(Math.hypot(x2 - x, z2 - z) + 0.08, h, d, color, (x + x2) / 2, y, (z + z2) / 2, Math.atan2(-(z2 - z), x2 - x)));
  });
}
const split = (ring, most) => ring.flatMap(([x, z], i) => {
  const [x2, z2] = ring[(i + 1) % ring.length], n = Math.ceil(Math.hypot(x2 - x, z2 - z) / most);
  return Array.from({ length: n }, (_, k) => [x + ((x2 - x) * k) / n, z + ((z2 - z) * k) / n]);
});

// distance from the middle of a ring to its edge in one direction
function reach(ring, cx, cz, a) {
  const dx = Math.cos(a), dz = Math.sin(a);
  let best = 0;
  ring.forEach(([x, z], i) => {
    const [x2, z2] = ring[(i + 1) % ring.length], ex = x2 - x, ez = z2 - z;
    const det = dx * -ez + dz * ex;
    if (Math.abs(det) < 1e-6) return;
    const t = ((x - cx) * -ez + (z - cz) * ex) / det, u = (dx * (z - cz) - dz * (x - cx)) / det;
    if (t > best && u >= 0 && u <= 1) best = t;
  });
  return best;
}

// the name in white letters, bent round the side that faces the road
function lettering(ring, y, h, text) {
  const [cx, cz] = middle(ring);
  const map = canvasTexture(2048, 128, (c) => {
    c.clearRect(0, 0, 2048, 128);
    c.fillStyle = '#fff';
    c.font = '700 104px "Helvetica Neue", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, 1024, 70, 2000);
  }, { repeat: false });
  const pos = [], uv = [], idx = [], n = 40;
  // one smooth curve, clear of every bulge in the wall
  const r = Math.max(...Array.from({ length: n + 1 }, (_, i) => reach(ring, cx, cz, Math.PI + 0.9 - (i / n) * 1.8))) + 0.6;
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = Math.PI + 0.9 - u * 1.8;
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    pos.push(x, y, z, x, y + h, z);
    uv.push(u, 0, u, 1);
    if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.9 }));
}

function hall(g, ring) {
  const parts = [], lit = [], random = rng(71);
  const fine = split(ring, 2.2), outer = grow(fine, 0.55), [cx, cz] = middle(ring);
  g.add(new THREE.Mesh(glazing(ring, 0.3, 12.6), glass), floor(ring, 12.6, 0xc9c6bd));
  // ground floor: slim dark frames and a warm strip over the doors
  split(ring, 2.6).forEach(([x, z]) => parts.push(box(0.14, 4.2, 0.14, DARK, x, 2.4, z)));
  band(lit, grow(fine, 0.12), 4.35, 0.18, 0.12, 0xffd08a);
  // above the glazed ground floor the hall is wrapped in tall fins of mirrored steel, each turned a little
  // from its neighbour so the skin flickers as you walk past, with two polished bands curling round it
  const FIN = [0xc3ccd4, 0xe0e6eb, 0xa6b2bd, 0xeef2f4, 0xb4bfc9, 0xd2d9df], fins = [], polish = [], slim = split(ring, 1.15);

  band(fins, grow(fine, 0.35), 4.85, 0.3, 1.0, 0x6d7780);
  slim.forEach(([x, z], i) => {
    const [x2, z2] = slim[(i + 1) % slim.length], mx = (x + x2) / 2, mz = (z + z2) / 2, d = Math.hypot(mx - cx, mz - cz), out = 0.5 + (i % 2 ? 0.2 : 0);
    fins.push(box(Math.hypot(x2 - x, z2 - z) + 0.05, 7.8, 0.1, FIN[(i * 5 + (i >> 2)) % 6], mx + ((mx - cx) / d) * out, 8.8, mz + ((mz - cz) / d) * out, Math.atan2(-(z2 - z), x2 - x) + (i % 2 ? 0.2 : -0.2)));
  });
  band(polish, grow(fine, 1.0), 8.0, 0.85, 0.8, 0xffffff);
  band(polish, grow(fine, 1.0), 10.4, 0.85, 0.8, 0xffffff);
  // night: warm edge lines above and below each polished band, a roof-edge line, and lit panes
  for (const y of [7.55, 8.45, 9.95, 10.85]) band(lit, grow(fine, 1.42), y, 0.07, 0.07, 0xffe0a8);
  band(lit, grow(fine, 1.1), 12.5, 0.1, 0.1, 0xffe9c4);
  const panes = [], paneHot = [];
  split(ring, 1.15).forEach(([x, z], i) => {
    const d = Math.hypot(x - cx, z - cz), nx = (x - cx) / d, nz = (z - cz) / d;
    for (const y of [5.9, 6.9, 9.2, 11.4]) (((i * 7 + Math.round(y * 3)) % 5) ? panes : paneHot).push(box(0.35, 0.8, 0.05, 0xffd9a0, x + nx * 0.28, y, z + nz * 0.28, Math.atan2(-nz, nx) + Math.PI / 2));
  });
  g.add(new THREE.Mesh(merge(panes), new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffa84a, emissiveIntensity: 0.35 })), new THREE.Mesh(merge(paneHot), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffc070, emissiveIntensity: 0.9 })));
  g.add(mesh(merge(fins), mirrored(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.8, roughness: 0.14 }), 2.1)), mesh(merge(polish), mirrored(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.92, roughness: 0.06 }), 2.1)));
  band(parts, outer, 12.75, 0.7, 1.2, 0x59616a);
  // roof: a raised inner oval with ribs
  const crown = grow(ring, -5);
  g.add(new THREE.Mesh(wall(crown, 12.6, 14), solid.clone()), floor(crown, 14, 0xdedbd2));
  band(parts, crown, 14.05, 0.2, 0.3, WHITE);
  for (let x = -11; x <= 11; x += 2.75) parts.push(box(0.18, 0.12, 26 - Math.abs(x), 0xb9b6ad, cx + x, 14.08, cz));
  // entrance facing the road, with its blue carpet
  const a = Math.PI, r = reach(ring, cx, cz, a), ex = cx - r;
  // the dark portal with a flat canopy, two steps, and low planted beds on either side, as on the real front
  parts.push(box(2.6, 0.38, 10.8, DARK, ex - 1.1, 5.2, cz), box(0.34, 5.0, 0.4, DARK, ex - 0.3, 2.85, cz - 5.2), box(0.34, 5.0, 0.4, DARK, ex - 0.3, 2.85, cz + 5.2));
  parts.push(box(3.0, 0.2, 11.2, 0x8a8f93, ex - 1.6, 0.42, cz), box(1.8, 0.4, 11.6, 0x777d82, ex - 2.9, 0.5, cz));
  lit.push(box(0.12, 0.12, 10.4, 0xffd9a0, ex - 2.35, 5.0, cz));
  for (let k = 0; k < 8; k++) lit.push(box(0.3, 0.05, 0.3, 0xfff0c8, ex - 1.8, 5.0, cz - 4.5 + k * 1.29));
  const uplights = [], lightSpots = [{ x: ex - 4, y: 0.45, z: cz, r: 9 }];
  for (const side of [-1, 1]) { lightSpots.push({ x: ex - 4, y: 0.45, z: cz + side * 11.2, r: 8 }); for (let k = -2; k <= 2; k++) uplights.push(new THREE.SphereGeometry(0.1, 8, 6).translate(ex - 5.2, 1.0, cz + side * 11.2 + k * 1.6)); }
  g.add(new THREE.Mesh(merge(uplights), warm), lightPools(lightSpots, { power: 0.55, color: 0xffd9a0 }));
  g.add(lightPools(split(ring, 6).map(([x, z]) => ({ x: x + ((x - cx) / Math.hypot(x - cx, z - cz)) * 2.5, y: 0.35, z: z + ((z - cz) / Math.hypot(x - cx, z - cz)) * 2.5, r: 5.5 })), { power: 0.32, color: 0xffd9a0 }));
  const bushes = [], blooms = [[], []], tall = [], rb = rng(808);
  for (const side of [-1, 1]) {
    const bz = cz + side * 11.2;
    parts.push(box(5, 0.55, 8.6, 0xb4ab98, ex - 3.2, 0.6, bz), box(4.7, 0.1, 8.3, 0x4a3524, ex - 3.2, 0.9, bz));
    for (let i = 0; i < 16; i++) bushes.push({ x: ex - 3.2 + rb.range(-2, 2), y: 0.9, z: bz + rb.range(-4, 4), s: rb.range(0.7, 1.4), ry: rb() * 6 });
    for (let i = 0; i < 12; i++) blooms[i % 2].push({ x: ex - 3.9 + rb.range(-1, 1), y: 0.95, z: bz + rb.range(-3.6, 3.6), s: rb.range(0.9, 1.3), ry: rb() * 6 });
    for (let i = 0; i < 6; i++) tall.push({ x: ex - 2.4 + rb.range(-1, 1), y: 0.95, z: bz + rb.range(-3.5, 3.5), s: rb.range(1.2, 2), ry: rb() * 6 });
  }
  g.add(instances(shrub(811, [0x2f7a24, 0x6b3a52, 0x3f8f2a]), leafMaterial, bushes, false), instances(grassTuft(813), grassMaterial, tall, false));
  [0xf2a0b8, 0xf7f2ea].forEach((c, i) => g.add(instances(flowerClump(815 + i, c), leafMaterial, blooms[i], false)));
  // the blue screen above the roof, and the name in front of it
  g.add(mesh(merge(parts)), new THREE.Mesh(merge(lit), warm));
  g.add(lettering(outer, 12.9, 2.2, 'THỦ THIÊM RIVERSTAGE'));
}

// a round pavilion with a stepped roof of rings
function drum(g, ring, height, steps, trim) {
  const parts = [], lit = [], fine = split(ring, 2);
  g.add(new THREE.Mesh(glazing(ring, 0.3, height), glass), floor(ring, height, 0xc4c0b6));
  split(ring, 1.8).forEach(([x, z]) => parts.push(box(0.12, height - 0.3, 0.12, WHITE, x, height / 2 + 0.15, z)));
  band(parts, grow(fine, 0.9), height, 0.5, 1.9, WHITE);
  band(lit, grow(fine, 1.75), height - 0.15, 0.2, 0.15, 0xffd08a);
  band(parts, grow(fine, 0.2), height - 1.1, 0.7, 0.4, trim);
  const [cx, cz] = middle(ring), r = Math.hypot(ring[0][0] - cx, ring[0][1] - cz);
  for (let k = 1; k <= steps; k++) {
    const inner = grow(fine, -(r * k) / (steps + 1.4)), y = height + 0.25 + k * 0.4;
    g.add(floor(inner, y, k % 2 ? 0xe2ded4 : 0xaaa69c));
    band(parts, inner, y - 0.2, 0.4, 0.3, WHITE);
  }
  g.add(mesh(merge(parts)), new THREE.Mesh(merge(lit), warm));
}

// the stepped round stage on the lawn: concentric low steps in pale stone, a striped timber floor on top, and lighting trusses
function amphitheatre(g, parts) {
  const cx = 112, cz = 369, rx = 10.5, rz = 8.2, risers = new THREE.MeshStandardMaterial({ color: 0xc9c2b2, roughness: 0.85, side: THREE.DoubleSide });
  g.add(floor(oval(cx, cz, rx + 2.4, rz + 2.4, 56), 0.34, 0xe0d8c6));
  const rings = 5;
  for (let k = 0; k < rings; k++) {
    const f = 1 - k * 0.15, ring = oval(cx, cz, rx * f, rz * f, 56), top = 0.36 + (k + 1) * 0.2;
    g.add(floor(ring, top, k % 2 ? 0xb9b3a6 : 0xd6cfbf), new THREE.Mesh(wall(ring, top - 0.2, top), risers));
  }
  const top = 0.36 + rings * 0.2, f = 1 - (rings - 1) * 0.15 - 0.05;
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.52, half = rz * f * Math.sqrt(Math.max(0, 1 - (x / (rx * f)) ** 2));
    if (half > 0.6) parts.push(box(0.46, 0.05, half * 2, i % 2 ? 0xb07c45 : 0xc89458, cx + x, top + 0.03, cz));
  }
  // four trusses with their lamps, a speaker stack, and a lit edge round the top step
  for (const [dx, dz] of [[-6, -4], [6, -4], [-6, 4], [6, 4]]) {
    const x = cx + dx, z = cz + dz;
    for (const [sx, sz] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) parts.push(cyl(0.025, 0.025, 4.6, 0xd7dadd, x + sx, top + 2.3, z + sz, 6));
    for (let y = 0.6; y < 4.6; y += 0.6) parts.push(box(0.5, 0.025, 0.025, 0xd7dadd, x, top + y, z - 0.25), box(0.5, 0.025, 0.025, 0xd7dadd, x, top + y, z + 0.25), box(0.025, 0.025, 0.5, 0xd7dadd, x - 0.25, top + y, z), box(0.025, 0.025, 0.5, 0xd7dadd, x + 0.25, top + y, z));
    // a lamp bar on the top of each truss: a silver bar with four moving-head lamps hanging under it (a dark can, a pale lens)
    parts.push(box(1.5, 0.06, 0.1, 0xd7dadd, x, top + 4.66, z));
    for (let k = -1.5; k <= 1.5; k++) parts.push(box(0.24, 0.3, 0.26, DARK, x + k * 0.36, top + 4.46, z, 0), box(0.18, 0.04, 0.2, 0xf0ead8, x + k * 0.36, top + 4.3, z));
  }
  // two box-truss beams along the top tie the four towers into one rig: four chords with zig-zag lacing
  for (const dz of [-4, 4]) {
    const z = cz + dz;
    for (const [sy, sz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) parts.push(box(12.4, 0.035, 0.035, 0xd7dadd, cx, top + 4.8 + sy, z + sz));
    for (let t = -5.9, i = 0; t < 5.9; t += 0.6, i++) parts.push(box(0.025, 0.025, 0.56, 0xd7dadd, cx + t, top + 4.8, z, 0), box(0.025, 0.025, 0.56, 0xd7dadd, cx + t + 0.3, top + 4.8 + (i % 2 ? 0.22 : -0.22), z, 0));
  }
  // the PA: on each side of the stage a stack of two subwoofer cabinets and a curved line array of six full-range cabinets, each tilted a little more
  // than the one above, grille side to the audience (from Bing image photos of small outdoor concert rigs: black cabinets, dark grey grilles, a pale rigging bar on top)
  for (const sx of [-1, 1]) {
    const x = cx + sx * 3.6, z = cz + 6.2;
    for (let k = 0; k < 2; k++) parts.push(box(1.1, 0.6, 0.85, 0x1f2125, x, top + 0.3 + k * 0.6, z), box(0.96, 0.46, 0.03, 0x34383e, x, top + 0.3 + k * 0.6, z + 0.44), box(0.5, 0.2, 0.034, 0x0e0f11, x, top + 0.3 + k * 0.6, z + 0.45));
    for (let k = 0; k < 6; k++) {
      const y = top + 1.2 + 0.15 + k * 0.29, tilt = -0.03 - k * 0.035;
      parts.push(box(0.72, 0.27, 0.46, 0x1b1d20, x, y, z, 0, tilt), box(0.64, 0.2, 0.03, 0x3a3f46, x, y, z + 0.24 + k * 0.006, 0, tilt), box(0.64, 0.03, 0.04, 0x55595f, x, y + 0.13, z + 0.2, 0, tilt));
    }
    parts.push(box(0.8, 0.06, 0.5, 0xc9ced3, x, top + 1.2 + 0.3 + 6 * 0.29, z));
  }
  band(parts, oval(cx, cz, rx * 0.99, rz * 0.99, 56), 0.5, 0.05, 0.1, 0xffe3a0);
}

function grounds(g) {
  const parts = [];
  g.add(floor([[124, 322], [232, 325], [198, 430], [196, 452], [82, 452], [93, 420]], 0.31, 0xcfc4ae));
  // the fan plaza: arcs and spokes of darker stone
  const C = [143, 355];
  // the plaza is an oval, its long way along the stone bands
  const TH = -0.62, EA = 32, EB = 22.5;
  const ell = (t, k = 1) => [C[0] + Math.cos(TH) * EA * k * Math.cos(t) - Math.sin(TH) * EB * k * Math.sin(t), C[1] + Math.sin(TH) * EA * k * Math.cos(t) + Math.cos(TH) * EB * k * Math.sin(t)];
  const ellRing = (k, n = 120) => Array.from({ length: n }, (_, i) => ell((i / n) * Math.PI * 2, k));
  g.add(floor(ellRing(1.01, 96), 0.33, 0xbcb2a0));
  // the plaza as built: long parallel bands of grey and cream stone, some of them a speckled mosaic, a pale kerb ring round the rim
  const arc = (r, color, w) => band(parts, oval(...C, r, r, Math.round(r * 3)), 0.35, 0.03, w, color);
  const STRIPE = [0xc2baab, 0xd9d2c2, 0xb4aea2, 0xcdc6b5, 0xaaa59a], speck = [], rs = rng(4242);
  let d = -EB + 0.4, n = 0;
  while (d < EB - 0.4) {
    const w = [2.8, 1.5, 3.4, 1.9, 2.4][n % 5], mid = d + w / 2, half = EA * Math.sqrt(Math.max(0, 1 - (mid / EB) ** 2)) - 0.5;
    if (half > 2) {
      const px = C[0] - Math.sin(TH) * mid, pz = C[1] + Math.cos(TH) * mid;
      parts.push(box(half * 2, 0.026, w - 0.1, STRIPE[n % 5], px, 0.352, pz, -TH));
      if (n % 5 === 1 || n % 5 === 3) for (let t = -half + 0.6, k = 0; t < half - 0.5; t += 0.62, k++) for (const row of k % 2 ? [-1, 1] : [0]) {
        const u = row * w * 0.24;   // small setts laid on the diagonal in a staggered row, in quiet stone colours (they were loose white squares that read as litter)
        speck.push({ x: px + Math.cos(TH) * t - Math.sin(TH) * u, y: 0.362, z: pz + Math.sin(TH) * t + Math.cos(TH) * u, ry: -TH + Math.PI / 4, color: [0x8f887b, 0xa58a72, 0x7d7a74][k % 3] });
      }
    }
    d += w;
    n++;
  }
  g.add(instances(box(0.2, 0.012, 0.2, 0xffffff), solid, speck, false));
  band(parts, ellRing(0.985), 0.35, 0.03, 0.9, 0xe4dcc9);
  band(parts, ellRing(0.955), 0.35, 0.03, 0.25, 0x8c867a);
  amphitheatre(g, parts);
  // café umbrellas on the plaza: a heavy base, a round table with cups and a menu stand, three aluminium chairs
  const alu = 0xc9ced3, chairParts = [], tableParts = [], tables = [], chairs = [];
  for (const z of [-0.2, 0.2]) chairParts.push(rod(v3(-0.21, 0, z), v3(-0.25, 0.92, z), 0.022, 0.022, alu, 6), rod(v3(0.2, 0, z), v3(0.2, 0.46, z), 0.022, 0.022, alu, 6));
  chairParts.push(soft(0.46, 0.05, 0.46, 0.02, alu, 0, 0.46, 0), ...[0.62, 0.74, 0.86].map((y) => box(0.04, 0.07, 0.44, alu, -0.23, y, 0)));
  tableParts.push(cyl(0.45, 0.45, 0.04, 0xf2efe6, 0, 0.74, 0, 24), cyl(0.04, 0.04, 0.72, 0x6d747b, 0, 0.37, 0, 8), cyl(0.26, 0.3, 0.05, 0x6d747b, 0, 0.03, 0, 16));
  for (const [dx, dz] of [[0.16, 0.08], [-0.14, -0.12]]) tableParts.push(cyl(0.05, 0.04, 0.12, 0xffffff, dx, 0.82, dz, 10), cyl(0.047, 0.047, 0.03, 0x2f7ec0, dx, 0.84, dz, 10));
  tableParts.push(box(0.1, 0.16, 0.04, 0x2b3138, 0.0, 0.84, 0.0));
  for (let i = 0; i < 8; i++) {
    const a = 1.9 + i * 0.32, [x, z] = ell(a, 0.72);
    parts.push(...parasol(x, 0.35, z, [0xd8442f, 0xf2efe6, 0x2f7ec0, 0xe8a229][i % 4], { r: 1.9, rim: 2.45 }), cyl(0.05, 0.05, 0.7, 0x8a8f94, x, 0.7, z, 6), cyl(0.5, 0.58, 0.06, DARK, x, 0.38, z, 14));
    tables.push({ x, y: 0.35, z, ry: a });
    for (let k = 0; k < 3; k++) { const ca = a + k * 2.09 + 0.5; chairs.push({ x: x + Math.cos(ca) * 0.85, y: 0.35, z: z + Math.sin(ca) * 0.85, ry: -ca - Math.PI / 2 }); }
  }
  g.add(instances(merge(tableParts), solid, tables), instances(merge(chairParts), solid, chairs));
  // street lamps along the plaza ring, with a lantern head and a planter at the foot
  const lampDark = [], lampBulbs = [];
  for (let i = 0; i < 12; i++) {
    const a = 1.55 + i * 0.27, [x, z] = ell(a, 0.9);
    if (!inStage(x, z)) continue;
    lampDark.push(box(0.46, 0.5, 0.46, 0x3a3f44, x, 0.62, z), cyl(0.06, 0.09, 3.6, 0x24282b, x, 2.2, z, 8), cyl(0.14, 0.09, 0.2, 0x33383c, x, 4.1, z, 8), cyl(0.24, 0.24, 0.05, 0x24282b, x, 4.55, z, 8));
    lampBulbs.push(orb(0.2, 0.26, 0.2, 0xfff0c8, x, 4.3, z, 10));
  }
  g.add(mesh(merge(lampDark)), new THREE.Mesh(merge(lampBulbs), warm));
  // tall light posts, like the big white street lamps of the real plaza: 11 m poles with a curved arm and a bright LED head,
  // standing round the oval and along the riverside walk, each throwing a wide pool of light
  const tallDark = [], tallHeads = [], tallSpots = [];
  const tallAt = [...Array.from({ length: 10 }, (_, i) => ell(0.35 + i * 0.63, 1.22)), ...Array.from({ length: 5 }, (_, i) => ell(-0.9 + i * 0.5, 1.6))]
    .filter(([x, z]) => inStage(x, z));
  for (const [x, z] of tallAt) {
    const toC = Math.atan2(C[1] - z, C[0] - x), ax = Math.cos(toC) * 1.3, az = Math.sin(toC) * 1.3;
    tallDark.push(cyl(0.12, 0.2, 11, 0x2a2e33, x, 5.5, z, 10), cyl(0.3, 0.3, 0.5, 0x2a2e33, x, 0.25, z, 10), box(0.16, 0.16, 1.5, 0x2a2e33, x + ax / 2, 11.05, z + az / 2, -toC + Math.PI / 2));
    tallHeads.push(box(1.0, 0.16, 0.5, 0xffffff, x + ax, 10.92, z + az, -toC + Math.PI / 2));
    tallSpots.push({ x: x + ax * 1.6, y: 0.42, z: z + az * 1.6, r: 30, hy: 10.8, halo: 3.2, dx: -ax, dz: -az });
  }
  g.add(mesh(merge(tallDark)));
  g.add(new THREE.Mesh(merge(tallHeads), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d8, emissiveIntensity: 0.4 }), 0xfff2d8, 3.2)));
  g.add(lightPools(tallSpots, { power: 0.5, color: 0xfff0d8 }));
  // at night the plaza is floodlit almost white, as in the real photos: a broad cool pool over the oval, a warm one at every lamp
  g.add(lightPools([{ x: C[0], y: 0.42, z: C[1], r: 78, halo: 0 }, ...[-0.55, 0.55].map((k) => { const [x, z] = ell(0.6 + k * 2.2, 0.55); return { x, y: 0.42, z, r: 38, halo: 0 }; })], { power: 0.2, color: 0xdfeaff, falloff: 1.6 }));   // 0.3 → 0.2 (2026-12-20): the tall lamps' own pools give the square a rhythm instead of one even wash
  g.add(lightPools(Array.from({ length: 12 }, (_, i) => ell(1.55 + i * 0.27, 0.9)).filter(([x, z]) => inStage(x, z)).map(([x, z]) => ({ x, y: 0.42, z, r: 14, hy: 4.3, halo: 0.9 })), { power: 0.28, color: 0xffd9a0 }));

  // planting beds in rows beside the road: granite-edged raised beds, each a layered planting of clipped shrubs,
  // flowers in drifts, ornamental grass and a mulched edge (not a flat green slab)
  const bushes = [], trees = [], flowers = [[], [], []], reeds = [], hedge = [];
  const rb = rng(6006);
  for (let col = 0; col < 3; col++) {
    for (let row = 0; row < 2; row++) {
      const x = 106 + col * 10.5 - row * 6, z = 398 + row * 21, ry = -0.32, cs = Math.cos(ry), sn = Math.sin(ry);
      const at = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
      parts.push(box(8.8, 0.5, 17.2, 0xb4ab98, x, 0.5, z, ry), box(9.0, 0.08, 17.4, 0xd9d0bd, x, 0.78, z, ry), box(8.0, 0.1, 16.4, 0x4a3524, x, 0.78, z, ry));
      const tone = (col + row) % 3;
      // a clipped hedge along the back, rounded shrubs in the middle, drifts of flowers in front
      for (let i = 0; i < 7; i++) { const [hx, hz] = at(-3.2, -7.2 + i * 2.4); hedge.push({ x: hx, y: 0.8, z: hz, s: 1.05 + rb() * 0.2, ry: rb() * 6 }); }
      for (let i = 0; i < 9; i++) { const [bx, bz] = at(rb.range(-2.2, 1.2), rb.range(-7.4, 7.4)); bushes.push({ x: bx, y: 0.8, z: bz, s: rb.range(0.8, 1.4), ry: rb() * 6 }); }
      for (let d = 0; d < 3; d++) {
        const cz = -5.5 + d * 5.5 + rb.range(-0.8, 0.8);
        for (let i = 0; i < 14; i++) { const [fx, fz] = at(rb.range(1.0, 3.6), cz + rb.range(-2, 2)); flowers[(tone + d) % 3].push({ x: fx, y: 0.84, z: fz, s: rb.range(0.8, 1.3), ry: rb() * 6 }); }
      }
      for (let i = 0; i < 14; i++) { const [gx, gz] = at(rb.range(-3.6, 3.6), rb.range(-7.8, 7.8)); reeds.push({ x: gx, y: 0.82, z: gz, s: rb.range(0.9, 1.6), ry: rb() * 6 }); }
    }
  }
  g.add(instances(shrub(97, [0x2f7a24, 0x3f8f2a]), leafMaterial, hedge));
  [0xffd23a, 0xff8fc0, 0xb48cff].forEach((c, i) => g.add(instances(flowerClump(70 + i, c), leafMaterial, flowers[i], false)));
  g.add(instances(grassTuft(12), grassMaterial, reeds, false));
  // the stone sculpture garden (Maps: a roundish lawn ringed by one pale loop path, a few big stones, a dense wall of trees)
  const random = rng(83), GC = [166, 428], SG = -0.25;
  const glowAt = [];
  const plinthGlow = [];
  const toil = (rx, rz, n = 56) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, px = Math.cos(t) * rx, pz = Math.sin(t) * rz; return [GC[0] + px * Math.cos(SG) - pz * Math.sin(SG), GC[1] + px * Math.sin(SG) + pz * Math.cos(SG)]; });
  const loc = (u, v) => [GC[0] + u * Math.cos(SG) - v * Math.sin(SG), GC[1] + u * Math.sin(SG) + v * Math.cos(SG)];
  // base lawn, mown patches in two greens, the loop path and a cross path out to the lane
  g.add(floor(toil(34, 23), 0.34, 0x6aa63a), floor(toil(25.2, 16.8), 0.36, 0xcfc6b2), floor(toil(24.7, 16.3), 0.37, 0xe0d8c6), floor(toil(22.6, 14.4), 0.38, 0x6eac3c));
  for (let k = 0; k < 9; k++) { const [px, pz] = loc(random.range(-16, 16), random.range(-9, 9)); g.add(floor(oval(px, pz, random.range(2.5, 5), random.range(1.8, 3.4), 18), 0.39, k % 2 ? 0x5f9c33 : 0x7bb845)); }
  g.add(floor([loc(22, -1.2), loc(34, -1.6), loc(34, 1.6), loc(22, 1.2)], 0.37, 0xe0d8c6), floor([loc(-23, -1.0), loc(-33, -1.2), loc(-33, 1.2), loc(-23, 1.0)], 0.37, 0xe0d8c6));
  // carved stones on the lawn: tall pieces on low plinths, plus rough boulders
  const spots = [[-12, -5], [-6, 4], [0, -6], [5, 5], [11, -3], [-14, 5], [14, 6], [2, 0], [-3, -2]];
  spots.forEach(([u, v], i) => {
    const [x, z] = loc(u + random.range(-1, 1), v + random.range(-1, 1)), kind = i % 3, h = random.range(1.8, 3.4), ry = random() * 3;
    glowAt.push({ x, y: 0.42, z, r: 6.5 });
    plinthGlow.push(new THREE.BoxGeometry(1.7, 0.05, 1.7).rotateY(ry).translate(x, 0.43, z));
    parts.push(box(1.5, 0.4, 1.5, 0x9b9386, x, 0.6, z, ry), box(1.2, 0.12, 1.2, 0xb4ab9b, x, 0.86, z, ry));
    if (kind === 0) parts.push(rock(0.62, h / 2, 0.46, i * 3.7, STONE, x, 0.86, z, ry), rock(0.36, 0.42, 0.34, i * 1.9, 0xc9c1b0, x + 0.05, 0.86 + h * 0.95, z, ry));
    else if (kind === 1) { let yy = 0.86; for (let k = 0; k < 5; k++) { const r = 0.82 - k * 0.12; parts.push(rock(r, r * 0.62, r * 0.85, i + k * 2.3, k % 2 ? 0xc3baa8 : STONE, x + Math.sin(k * 2) * 0.06, yy, z, ry + k * 0.7)); yy += r * 0.95; } }
    else parts.push(rod(v3(x - 0.4, 0.92, z), v3(x + 0.5, 0.92 + h, z), 0.38, 0.2, STONE, 10), rod(v3(x + 0.5, 0.92, z), v3(x - 0.2, 0.92 + h * 0.7, z), 0.3, 0.16, 0xc3baa8, 10));
  });
  for (let k = 0; k < 7; k++) { const [x, z] = loc(random.range(-18, 18), random.range(-10, 10)); parts.push(rock(random.range(0.6, 1.1), random.range(0.45, 0.75), random.range(0.55, 1.0), k * 5.1, k % 2 ? 0xa9a396 : 0xbdb6a6, x, 0.3, z, random() * 3)); }
  // benches and low lamps along the loop, a plaque at each entrance
  for (let k = 0; k < 8; k++) {
    const t = (k / 8) * Math.PI * 2 + 0.3, u = Math.cos(t) * 26.3, v = Math.sin(t) * 17.8, [x, z] = loc(u, v), face = Math.atan2(Math.sin(t) * 17.8 * 0 + Math.cos(t), -Math.sin(t)) + TH;
    parts.push(box(1.7, 0.09, 0.5, 0x8a5a34, x, 0.82, z, -(t + SG) + Math.PI / 2), box(1.7, 0.4, 0.07, 0x8a5a34, x, 1.1, z, -(t + SG) + Math.PI / 2), box(0.12, 0.45, 0.45, 0x3b3d42, x, 0.58, z, -(t + SG) + Math.PI / 2));
    const [lx, lz] = loc(Math.cos(t + 0.35) * 26.2, Math.sin(t + 0.35) * 17.7);
    parts.push(cyl(0.05, 0.06, 1.1, 0x2a2c31, lx, 0.9, lz, 8), orb(0.14, 0.14, 0.14, 0xfff0c8, lx, 1.55, lz, 10));
    glowAt.push({ x: lx, y: 0.42, z: lz, r: 5.5 });
    void face;
  }
  // an understorey of shrubs and flowers hugging the outer edge of the loop, thin where the cross paths leave
  g.add(lightPools(glowAt, { power: 0.55, color: 0xffd9a0 }));
  g.add(lightPools([{ x: GC[0], y: 0.4, z: GC[1], r: 44, halo: 0 }], { power: 0.2, color: 0xb8d0ff })); // a cool wash over the whole stone lawn
  g.add(lightPools([{ x: GC[0] - 6, y: 0.4, z: GC[1], r: 17 }, { x: GC[0] + 9, y: 0.4, z: GC[1] + 2, r: 13 }], { power: 0.15, color: 0xa8c8ff }));
  g.add(new THREE.Mesh(merge(plinthGlow), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffe8c0, emissive: 0xffc070, emissiveIntensity: 1.1 }), 0xffc070, 2.2)));
  for (let i = 0; i < 120; i++) {
    const t = (i / 120) * Math.PI * 2 + random() * 0.03, [x, z] = loc(Math.cos(t) * random.range(27, 30.5), Math.sin(t) * random.range(18.2, 20.6));
    if (!inStage(x, z) || Math.abs(Math.sin(t)) < 0.1) continue;
    if (i % 3) bushes.push({ x, y: 0.36, z, s: random.range(0.45, 0.8), ry: random() * 6 }); else flowers[i % 9 === 0 ? 0 : i % 2 ? 1 : 2].push({ x, y: 0.38, z, s: random.range(0.8, 1.2), ry: random() * 6 });
  }
  for (let i = 0; i < 150; i++) {
    const t = random() * Math.PI * 2, r = random.range(0.98, 1.3), [x, z] = loc(Math.cos(t) * 31 * r, Math.sin(t) * 21 * r);
    if (inStage(x, z) && Math.abs(Math.sin(t)) > 0.12) trees.push({ x, z, s: random.range(0.5, 0.75), ry: random() * 6 });
  }
  for (const [u, v] of [[-8, 1], [9, -2]]) { const [x, z] = loc(u, v); trees.push({ x, z, s: 0.5, ry: u }); }
  // young trees round the plaza
  for (let i = 0; i < 22; i++) {
    const a = 1.2 + i * 0.2, [x, z] = ell(a, 1.12);
    if (inStage(x, z) && Math.hypot(x - 166, z - 324) > 17 && Math.hypot(x - 152, z - 389) > 19) { trees.push({ x, z, s: 0.5, ry: i });   // clear of the tea house and izakaya tables
      if (Math.hypot((x - 112) / 15.5, (z - 369) / 13) > 1) for (let k = 0; k < 3; k++) { const t = k * 2.09 + i, sx = x + Math.cos(t) * 0.55, sz = z + Math.sin(t) * 0.55; parts.push(rod(v3(sx, 0.34, sz), v3(x + Math.cos(t) * 0.12, 1.9, z + Math.sin(t) * 0.12), 0.035, 0.03, 0x8a6a45, 5)); }
    }
  }
  g.add(instances(shrub(91, [0x4a9a20, 0x6cb424]), leafMaterial, bushes));
  g.add(plant(shadeTree(53, [0x4a9a20, 0x62ad24]), trees.filter((t) => Math.hypot((t.x - 112) / 15.5, (t.z - 369) / 13) > 1)));
  g.add(mesh(merge(parts)));
}

// the tree-lined car park east of the lane
function carPark(g) {
  g.add(floor([[234, 356], [306, 356], [286, 420], [213, 420]], 0.31, 0xd6ccb6));
  const trees = [], parts = [];
  for (let row = 0; row < 6; row++) {
    for (let i = 0; i < 9; i++) trees.push({ x: 236 + i * 7.6 - row * 3.4, z: 361 + row * 11, s: 0.34, ry: row + i });
    parts.push(box(70, 0.04, 0.2, 0xf3f1ea, 266 - row * 3.4, 0.34, 366.5 + row * 11));
  }
  g.add(plant(shadeTree(57, [0x58a522, 0x7cb52c]), trees), mesh(merge(parts)));
}

// OpenStreetMap's two round outlines here: the big hall and a small pavilion
export function stagePark(map) {
  const g = new THREE.Group();
  const found = map.buildings.filter((r) => inStage(...middle(r)));
  const size = (r) => reach(r, ...middle(r), 0);
  found.sort((a, b) => size(b) - size(a));
  grounds(g);
  if (found[0]) hall(g, found[0]);
  drum(g, oval(202, 343, 8.5, 8.5, 32), 5, 2, 0xc89b52);
  // the little washroom block
  g.add(mesh(merge([box(11, 3.6, 7, 0xe7e2d6, 192, 2.1, 412, -0.32), box(12, 0.35, 8, 0x8a8378, 192, 4.05, 412, -0.32)])));
  carPark(g);
  g.add(houseOfPaint());
  return g;
}

// a few visitors on the plaza, by the doors and among the sculptures
export function visitors(crowd) {
  const random = rng(97);
  let seed = 9980;
  const spots = [];
  for (let i = 0; i < 18; i++) spots.push([128 + random() * 24, 342 + random() * 30]);
  for (let i = 0; i < 6; i++) spots.push([173 + random() * 4, 362 + random() * 12]);
  for (let i = 0; i < 8; i++) spots.push([142 + random() * 46, 420 + random() * 16]);
  for (const [x, z] of spots) {
    const matrix = new THREE.Matrix4().makeRotationY(random() * 6.3).setPosition(x, 0.36, z);
    crowd.add(lookFor(seed++, { pose: random.pick(['stand', 'stand', 'phone', 'crossed']) }), () => ({ matrix, phase: seed }));
  }
}
