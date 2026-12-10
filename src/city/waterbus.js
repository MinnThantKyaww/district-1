// The yellow river taxi: a two-hulled boat with a long window, a white arch
// sweeping down to the bow, a chequered stripe and the flag on top.
// It faces +z and y = 0 is the water.
import * as THREE from 'three';
import { v3, box, cyl, rod, paint, merge, solid, canvasTexture, rng } from './kit.js';
import { soft, orb, profile } from './shape3d.js';
import { glowAtNight, MOOD } from './paint.js';
import { lightPools } from './glow.js';

const YELLOW = 0xffc800, WHITE = 0xe6e9ea, DARK = 0x1c1e22, STEEL = 0xdfe5ea, ORANGE = 0xf25a1c;
export const CABIN_FLOOR = 1.4;
// passengers [x, z, facing]; the captain is last
export const TAXI_SEATS = [];
for (let z = -7.2; z <= 1.2; z += 1.2) for (const x of [-1.75, -0.65, 0.65, 1.75]) TAXI_SEATS.push([x, z, 0]);
export const CAPTAIN = [1.2, 3.9, 0];

const paintwork = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.1,  });
// the coloured paint glows a little, so the yellow stays sunny on the shady side
paintwork.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance = diffuseColor.rgb * 0.36 * (diffuseColor.r - diffuseColor.b);');
};
// at night the cabin windows glow warm from inside
const glass = glowAtNight(new THREE.MeshStandardMaterial({ color: 0x7fb4cc, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false }), 0xffd9a0, 1.1);
const lamp = (c, k) => glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: c, emissiveIntensity: 0.15 }), c, k);
const NAV = { red: lamp(0xff2a2a, 2.4), green: lamp(0x2aff66, 2.4), white: lamp(0xfff4dc, 2.8), led: lamp(0xffe2a8, 1.7), cabin: lamp(0xffd9a0, 2.2), under: lamp(0x4fd8ff, 2.6), head: lamp(0xfff6e0, 3.2) };
// a faint cone of headlight in the night air, brightest at the lamp and fading out along its length
const beamMat = new THREE.ShaderMaterial({
  uniforms: { uNight: MOOD.uNight }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: 'attribute float along; varying float vA; varying vec3 vN; varying vec3 vV; void main(){ vA = along; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform float uNight; varying float vA; varying vec3 vN; varying vec3 vV; void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float a = pow(1.0 - vA, 1.7) * edge * 0.34 * uNight; gl_FragColor = vec4(vec3(1.0, 0.93, 0.78) * a, 1.0); }',
});
function beam(length, radius) {
  const g = new THREE.ConeGeometry(radius, length, 28, 1, true).translate(0, -length / 2, 0);
  const p = g.attributes.position, along = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) along[i] = -p.getY(i) / length;
  g.setAttribute('along', new THREE.BufferAttribute(along, 1));
  return g.rotateX(-Math.PI / 2);
}

const flat = (g) => (g.index ? g.toNonIndexed() : g);
const all = (parts) => merge(parts.map((g) => { const f = flat(g); f.deleteAttribute('uv'); return f; }));

// one hull: cross-sections [z, half width, keel, top] joined along the boat
function hull(x, sections, color) {
  const ring = ([z, w, keel, top]) => [[-w, top], [-w * 0.95, keel * 0.2 + 0.1], [-w * 0.45, keel], [w * 0.45, keel], [w * 0.95, keel * 0.2 + 0.1], [w, top]].map(([u, y]) => [x + u, y, z]);
  const rows = sections.map(ring), pos = [];
  const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < rows.length - 1; i++) {
    for (let k = 0; k < 6; k++) quad(rows[i][k], rows[i][(k + 1) % 6], rows[i + 1][(k + 1) % 6], rows[i + 1][k]);
  }
  for (const [row, flip] of [[rows[0], true], [rows.at(-1), false]]) {
    for (let k = 1; k < 5; k++) pos.push(...row[0], ...row[flip ? k + 1 : k], ...row[flip ? k : k + 1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return paint(g, color);
}

// the edge of the deck seen from above, right-hand side, stern to bow [x, z]
const EDGE = [[2.55, -9.7], [2.72, -8], [2.74, 3.5], [2.68, 6.2], [2.5, 8.4], [2.22, 9.8]];
// a band following that edge between two heights, with u counted in metres
function band(y0, y1, out, side) {
  const pos = [], uv = [], idx = [];
  let along = 0;
  EDGE.forEach(([x, z], i) => {
    if (i) along += Math.hypot(x - EDGE[i - 1][0], z - EDGE[i - 1][1]);
    pos.push((x + out) * side, y0, z, (x + out) * side, y1, z);
    uv.push(along, 0, along, 1);
    if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// side outline [z, y] with window holes, a thin wall at x
function wall(x, outline, holes, color) {
  const shape = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(z, y)));
  shape.holes = holes.map((h) => new THREE.Path(h.map(([z, y]) => new THREE.Vector2(z, y))));
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false });
  g.rotateY(-Math.PI / 2).translate(x + 0.04, 0, 0);
  return paint(g, color);
}

const chequer = () => canvasTexture(64, 64, (c) => {
  c.fillStyle = '#fff';
  c.fillRect(0, 0, 64, 64);
  c.fillStyle = '#16171a';
  c.fillRect(0, 0, 32, 32);
  c.fillRect(32, 32, 32, 32);
});

const flag = () => canvasTexture(192, 128, (c) => {
  c.fillStyle = '#da251d';
  c.fillRect(0, 0, 192, 128);
  c.fillStyle = '#ffde00';
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 15 : 39;
    c.lineTo(96 + Math.cos(a) * r, 66 + Math.sin(a) * r);
  }
  c.fill();
}, { repeat: false });

const emblem = () => canvasTexture(256, 128, (c) => {
  c.clearRect(0, 0, 256, 128);
  c.strokeStyle = '#1590d8';
  c.lineWidth = 13;
  c.lineCap = 'round';
  for (let j = 0; j < 3; j++) {
    c.beginPath();
    for (let i = 0; i <= 40; i++) c.lineTo(40 + i * 4.4, 40 + j * 28 + Math.sin(i * 0.32 + j) * 11);
    c.stroke();
  }
}, { repeat: false });

// white foam: soft blobs, thinning toward the far end (and the top)
const foamTexture = (seed, count, fade) => canvasTexture(256, 512, (c) => {
  const r = rng(seed);
  c.clearRect(0, 0, 256, 512);
  for (let i = 0; i < count; i++) {
    // big soft patches first, then bright flecks on top
    const y = r() * 512, x = r() * 256, size = i < count * 0.35 ? r.range(14, 34) : r.range(2, 9);
    for (const dy of [-512, 0, 512]) { // wraps, so it can scroll
      const g = c.createRadialGradient(x, y + dy, 0, x, y + dy, size);
      g.addColorStop(0, `rgba(255,255,255,${fade(x / 256) * r.range(0.5, 1)})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(x - size, y + dy - size, size * 2, size * 2);
    }
  }
});

let built, wash;
function build() {
  const shell = [], trim = [], steel = [], panes = [];
  // two hulls and the deck that joins them
  for (const x of [-1.8, 1.8]) {
    shell.push(hull(x, [[-9.6, 0.82, -0.35, 1.05], [-5, 0.88, -0.5, 1.05], [4, 0.88, -0.5, 1.05], [7.5, 0.7, -0.35, 1.1], [9.4, 0.42, -0.05, 1.18], [10.4, 0.1, 0.55, 1.24]], YELLOW));
    trim.push(hull(x, [[-9.55, 0.8, -0.38, 0.14], [4, 0.895, -0.53, 0.14], [8.2, 0.6, -0.3, 0.14]], DARK));
  }
  const deck = new THREE.Shape([...EDGE, ...[...EDGE].reverse().map(([x, z]) => [-x, z])].map(([x, z]) => new THREE.Vector2(x, z)));
  shell.push(paint(new THREE.ExtrudeGeometry(deck, { depth: 0.5, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 1.38, 0), YELLOW));
  trim.push(box(4.7, 0.04, 4.2, 0x8f979f, 0, 1.4, 7.5)); // grey foredeck
  for (const s of [-1, 1]) trim.push(...EDGE.slice(1).map(([x, z], i) => rod(v3(s * (EDGE[i][0] + 0.05), 1.38, EDGE[i][1]), v3(s * (x + 0.05), 1.38, z), 0.09, 0.09, DARK, 10)));
  trim.push(rod(v3(-2.27, 1.38, 9.8), v3(2.27, 1.38, 9.8), 0.09, 0.09, DARK, 10));

  for (const s of [-1, 1]) {
    const x = s * 2.5;
    // cabin side with its long window, rounded at the front
    const window = [[-7.6, 2.15], [1.0, 2.15], [1.75, 2.45], [1.5, 2.8], [0.6, 3.15], [-7.2, 3.15], [-7.6, 2.9]];
    shell.push(wall(x, [[-8.5, 1.38], [2.5, 1.38], [2.5, 3.5], [-8.5, 3.5]], [window], YELLOW));
    const pane = new THREE.ShapeGeometry(new THREE.Shape(window.map(([z, y]) => new THREE.Vector2(z, y))));
    panes.push(pane.rotateY(-Math.PI / 2).translate(x, 0, 0));
    window.forEach(([z, y], i) => {
      const [z2, y2] = window[(i + 1) % window.length];
      trim.push(rod(v3(s * 2.55, y, z), v3(s * 2.55, y2, z2), 0.045, 0.045, DARK, 8));
    });
    for (let z = -6.4; z < 1; z += 1.5) trim.push(box(0.06, 1.0, 0.05, DARK, s * 2.53, 2.65, z));
    // the white arch running along the roof and sweeping down to the bow
    shell.push(profile([[-8.9, 3.5], [2.2, 3.5], [3.9, 3.35], [5.6, 2.75], [8.9, 1.42], [9.5, 1.42], [6.4, 3.05], [4.5, 3.78], [2.4, 4.0], [-8.9, 3.78]], 0.2, WHITE, 0.05).translate(s * 2.52, 0, 0));
    // low yellow side by the helm
    shell.push(wall(x, [[2.5, 1.38], [7.4, 1.38], [6.2, 2.1], [2.5, 2.1]], [], YELLOW));
    steel.push(rod(v3(x, 2.55, 2.55), v3(x, 2.55, 5.4), 0.03, 0.03, STEEL, 8));
    for (const z of [-4.6, -2.1]) {
      trim.push(cyl(0.17, 0.17, 0.05, DARK, s * 2.57, 1.82, z, 20, 0, Math.PI / 2));
      steel.push(cyl(0.11, 0.11, 0.07, 0x9fc4d8, s * 2.58, 1.82, z, 20, 0, Math.PI / 2));
    }
    // white fenders hanging on their ropes
    for (const z of [-5.8, -1.0]) {
      const fender = flat(new THREE.CapsuleGeometry(0.21, 0.8, 6, 16)).translate(s * 3.02, 0.82, z);
      trim.push(paint(fender, WHITE), cyl(0.15, 0.15, 0.14, DARK, s * 3.02, 1.38, z, 16), rod(v3(s * 3.02, 1.4, z), v3(s * 2.62, 1.75, z), 0.018, 0.018, DARK, 6));
    }
    // rails round the bow and the stern deck
    const posts = [[2.55, 5.9], [2.5, 7.2], [2.35, 8.5], [2.1, 9.65], [0.7, 9.65]];
    for (const y of [2.1, 2.55]) posts.slice(1).forEach(([px, pz], i) => steel.push(rod(v3(s * posts[i][0], y, posts[i][1]), v3(s * px, y, pz), 0.035, 0.035, STEEL, 10)));
    for (const [px, pz] of posts) steel.push(rod(v3(s * px, 1.4, pz), v3(s * px, 2.55, pz), 0.035, 0.035, STEEL, 10));
    for (const y of [1.95, 2.35]) steel.push(rod(v3(x, y, -8.5), v3(x, y, -9.65), 0.03, 0.03, STEEL, 8), rod(v3(x, y, -9.65), v3(0, y, -9.65), 0.03, 0.03, STEEL, 8));
    for (const [px, pz] of [[2.5, -9.65], [1.2, -9.65]]) steel.push(rod(v3(s * px, 1.4, pz), v3(s * px, 2.35, pz), 0.03, 0.03, STEEL, 8));
    // lifebuoy at the stern
    const ring = (from) => paint(flat(new THREE.TorusGeometry(0.34, 0.09, 12, 12, Math.PI / 4)).rotateZ(from).rotateY(Math.PI / 2).translate(s * 2.66, 2.2, -8.1), Math.round(from / (Math.PI / 4)) % 2 ? WHITE : ORANGE);
    for (let i = 0; i < 8; i++) trim.push(ring((i * Math.PI) / 4));
  }
  // back wall, roof, floor and seats
  shell.push(box(5.0, 2.1, 0.08, YELLOW, 0, 2.45, -8.5), soft(5.15, 0.24, 11.6, 0.1, WHITE, 0, 3.64, -3.2));
  trim.push(box(4.9, 0.04, 10.9, 0x6d7680, 0, 1.4, -3.0), box(1.2, 1.7, 0.1, DARK, 0, 2.3, -8.55));
  for (const [x, z] of TAXI_SEATS) trim.push(soft(0.56, 0.7, 0.12, 0.05, 0x2f6fb0, x, 2.25, z - 0.3, -0.08), soft(0.56, 0.1, 0.5, 0.04, 0x2f6fb0, x, 1.86, z - 0.02));

  // the wheelhouse: open sides, a raked windscreen and its own little roof
  shell.push(profile([[4.6, 1.38], [6.3, 1.38], [6.15, 2.3], [4.7, 2.45]], 4.3, YELLOW, 0.08));
  shell.push(profile([[2.4, 3.85], [5.2, 3.8], [5.0, 4.05], [2.4, 4.15]], 4.3, WHITE, 0.08));
  const screen = [[6.12, 2.34], [5.1, 3.84]];
  for (const x of [-2.08, -0.7, 0.7, 2.08]) shell.push(rod(v3(x, screen[0][1], screen[0][0]), v3(x, screen[1][1], screen[1][0]), 0.07, 0.07, YELLOW, 10));
  const front = new THREE.PlaneGeometry(4.15, Math.hypot(1.02, 1.5)).rotateX(-Math.atan2(1.02, 1.5)).translate(0, 3.09, 5.61);
  panes.push(front);
  for (const x of [-2.08, 2.08]) shell.push(box(0.1, 1.45, 0.14, YELLOW, x, 3.1, 2.55));
  trim.push(soft(1.2, 0.35, 0.4, 0.08, DARK, 1.2, 2.55, 4.7), paint(new THREE.TorusGeometry(0.24, 0.03, 8, 24).rotateX(-0.9).translate(1.2, 2.62, 4.4), DARK));
  trim.push(soft(0.6, 0.8, 0.12, 0.05, DARK, CAPTAIN[0], 2.3, CAPTAIN[1] - 0.32), soft(0.6, 0.12, 0.5, 0.04, DARK, CAPTAIN[0], 1.85, CAPTAIN[1]));

  // on the roof: life rafts, vents, light mast and the flag pole
  trim.push(soft(1.7, 0.36, 1.1, 0.14, ORANGE, -0.9, 3.95, -5.6), box(1.72, 0.05, 0.16, WHITE, -0.9, 4.13, -5.6));
  for (const [x, z] of [[1.4, -6.5], [1.2, -3], [-1.3, -1.2]]) trim.push(soft(0.6, 0.2, 0.9, 0.08, WHITE, x, 3.86, z));
  trim.push(orb(0.24, 0.16, 0.24, WHITE, 0.9, 4.24, 3.4, 20), soft(0.5, 0.1, 0.16, 0.04, DARK, -0.6, 4.25, 4.2));
  steel.push(rod(v3(0, 3.7, 1.4), v3(0, 5.9, 1.4), 0.04, 0.025, STEEL, 10), orb(0.05, 0.05, 0.05, 0xffd640, 0, 5.92, 1.4, 10));

  // more hardware: outboard engines with propeller guards at the stern, bow bollards and cleats, an anchor roller, deck hatches,
  // a radar scanner on a mast, antennas, a searchlight on the wheelhouse roof, roof handrails and a cabin-door handle
  for (const x of [-1.8, 1.8]) {
    trim.push(soft(0.5, 0.95, 0.42, 0.1, 0x3b4148, x, 0.7, -10.05), cyl(0.2, 0.2, 0.2, 0x2a2e33, x, 0.18, -10.18, 14, Math.PI / 2, 0), paint(new THREE.TorusGeometry(0.28, 0.025, 8, 20).translate(x, 0.18, -10.34), 0x9aa3ab));
    steel.push(rod(v3(x, 1.2, -9.8), v3(x, 0.55, -10.05), 0.035, 0.035, STEEL, 8));
  }
  for (const s of [-1, 1]) {
    trim.push(cyl(0.11, 0.14, 0.34, 0x30363c, s * 1.0, 1.55, 9.0, 12), cyl(0.17, 0.17, 0.05, STEEL, s * 1.0, 1.74, 9.0, 12));
    for (const z of [-7.5, 0.6, 5.4]) steel.push(rod(v3(s * 2.42, 1.44, z - 0.18), v3(s * 2.42, 1.44, z + 0.18), 0.035, 0.035, STEEL, 8), box(0.08, 0.09, 0.08, STEEL, s * 2.42, 1.4, z - 0.17), box(0.08, 0.09, 0.08, STEEL, s * 2.42, 1.4, z + 0.17));
    // grab rail along the roof edge
    for (const z of [-8, -5, -2, 1]) steel.push(rod(v3(s * 2.1, 4.1, z), v3(s * 2.1, 4.38, z), 0.025, 0.025, STEEL, 6));
    steel.push(rod(v3(s * 2.1, 4.38, -8), v3(s * 2.1, 4.38, 1), 0.025, 0.025, STEEL, 6));
  }
  trim.push(soft(0.7, 0.07, 0.7, 0.03, 0x8f979f, 0, 1.43, 8.6), soft(0.9, 0.07, 0.6, 0.03, 0x8f979f, -1.2, 1.43, 6.9), cyl(0.07, 0.07, 0.5, DARK, 0, 1.62, 9.62, 10, 0, Math.PI / 2));
  steel.push(rod(v3(0, 5.9, 1.4), v3(0, 6.45, 1.4), 0.015, 0.012, STEEL, 6), rod(v3(0.25, 4.3, -7.2), v3(0.9, 5.5, -7.6), 0.012, 0.012, STEEL, 6), rod(v3(-0.25, 4.3, -7.2), v3(-0.9, 5.3, -7.7), 0.012, 0.012, STEEL, 6));
  trim.push(box(1.0, 0.06, 0.1, 0xdde3e8, 0, 5.2, 1.4), box(0.1, 0.1, 0.35, 0xdde3e8, 0, 5.2, 1.4), cyl(0.14, 0.16, 0.2, 0x4d555c, 0, 5.05, 1.4, 12));
  trim.push(cyl(0.12, 0.12, 0.2, 0x39424a, -0.5, 4.3, 4.6, 12, Math.PI / 2, 0), cyl(0.09, 0.09, 0.05, 0xffffff, -0.5, 4.3, 4.72, 12, Math.PI / 2, 0));
  // the lights (merged once, switched on only after dark)
  const bead = (r, x, y, z) => new THREE.SphereGeometry(r, 10, 8).translate(x, y, z);
  const lights = {
    red: bead(0.09, -2.3, 2.72, 8.2), green: bead(0.09, 2.3, 2.72, 8.2), white: bead(0.1, 0, 6.5, 1.4),
    head: merge([bead(0.11, -1.0, 3.98, 5.3), bead(0.11, 1.0, 3.98, 5.3), bead(0.1, -0.5, 4.3, 4.74)].map(flat)),
    led: merge([new THREE.BoxGeometry(0.05, 0.05, 10.8).translate(-2.68, 3.53, -3.2), new THREE.BoxGeometry(0.05, 0.05, 10.8).translate(2.68, 3.53, -3.2), new THREE.BoxGeometry(5.3, 0.05, 0.05).translate(0, 3.53, 2.3)].map(flat)),
    cabin: merge([new THREE.BoxGeometry(0.34, 0.03, 9.6).translate(-1.15, 3.5, -3.2), new THREE.BoxGeometry(0.34, 0.03, 9.6).translate(1.15, 3.5, -3.2)].map(flat)),
    under: merge([-1.8, 1.8].flatMap((x) => [-1, 1].map((k) => new THREE.BoxGeometry(0.05, 0.05, 11).translate(x + k * 0.82, 0.05, -0.8))).map(flat)),
  };
  return {
    lights,
    parts: [[all(shell), paintwork], [all(trim), solid], [all(steel), solid]],
    panes: merge(panes.map(flat)),
    stripe: [-1, 1].map((s) => band(0.9, 1.28, 0.012, s)),
  };
}

export function riverTaxi({ docked = false } = {}) {
  built ??= build();
  const boat = new THREE.Group();
  for (const [geo, mat] of built.parts) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    boat.add(m);
  }
  boat.add(new THREE.Mesh(built.panes, glass));
  const checks = chequer();
  checks.repeat.set(2.6, 1);
  const stripe = new THREE.MeshStandardMaterial({ map: checks, roughness: 0.4, side: THREE.DoubleSide });
  for (const g of built.stripe) boat.add(new THREE.Mesh(g, stripe));

  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8, 12, 1), new THREE.MeshStandardMaterial({ map: flag(), roughness: 0.7, side: THREE.DoubleSide, emissive: 0x2a0503 }));
  const p = cloth.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) + 0.6) * 6) * 0.07 * (p.getX(i) + 0.6)); // rippling
  cloth.geometry.computeVertexNormals();
  cloth.rotation.y = Math.PI / 2;
  cloth.position.set(0, 5.45, 0.78);
  boat.add(cloth);
  const logo = new THREE.MeshStandardMaterial({ map: emblem(), transparent: true, alphaTest: 0.3 });
  for (const s of [-1, 1]) {
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.34), logo);
    mark.rotation.y = (s * Math.PI) / 2;
    mark.position.set(s * 2.66, 3.62, 0.8);
    boat.add(mark);
  }

  // night lights: red and green side lights, a white masthead light, two searchlight-style headlights with soft beams, warm cabin
  // strips and roof-edge LEDs, and a cool underglow beneath the hulls that tints the water
  for (const [key, geo] of Object.entries(built.lights)) boat.add(new THREE.Mesh(geo, NAV[key]));
  for (const x of [-1.0, 1.0]) { const b = new THREE.Mesh(beam(24, 4.2), beamMat); b.position.set(x, 3.98, 5.3); b.rotation.x = 0.1; b.renderOrder = 5; boat.add(b); }
  boat.add(lightPools([
    { x: 0, y: 0.1, z: -1, r: 10, hy: 3.4, halo: 0 },
    { x: 0, y: 0.1, z: 13, r: 8, hy: 3.3, halo: 0 },
  ], { power: 0.28, color: 0xffd9a0 }), lightPools([{ x: 0, y: 0.1, z: -0.5, r: 8.5, halo: 0 }], { power: 0.3, color: 0x4fd8ff }));
  if (docked) return boat;
  // water thrown up along the hulls and left churning behind
  if (!wash) {
    const spray = foamTexture(7, 1500, (x) => Math.max(0, 1 - x * 1.05));
    const trail = foamTexture(11, 1500, (x) => Math.max(0, 1 - Math.abs(x - 0.5) * 2.2));
    const mat = (map) => new THREE.MeshBasicMaterial({ map, color: 0xcfe6ea, opacity: 0.72, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    wash = { spray: mat(spray), trail: mat(trail), maps: [spray, trail] };
  }
  // a strip of foam: points along it, each [x, y, z] low edge and high edge
  const strip = (rows, material, repeat) => {
    const pos = [], uv = [], idx = [];
    rows.forEach(([a, b], i) => {
      pos.push(...a, ...b);
      uv.push(0, (i / (rows.length - 1)) * repeat, 1, (i / (rows.length - 1)) * repeat);
      if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    boat.add(new THREE.Mesh(g, material));
  };
  for (const s of [-1, 1]) {
    // bow wave: tall at the front, dying away along the side
    const along = [[10.2, 0.45], [9.2, 1.25], [7.5, 1.1], [4.5, 0.7], [0, 0.45], [-5, 0.38], [-9.6, 0.55]];
    strip(along.map(([z, h]) => {
      const x = s * (z > 9 ? 1.8 + (z > 10 ? 0.15 : 0.55) : 2.7);
      return [[x + s * 0.12, 0.02, z], [x + s * h * 0.75, h, z - 0.4]];
    }), wash.spray, 3);
    strip(along.map(([z], i) => [[s * 2.5, 0.14, z], [s * (3.3 + i * 0.45), 0.14, z - 0.8]]), wash.spray, 3);
  }
  strip([0, 1, 2, 3, 4, 5, 6].map((i) => {
    const z = -9.4 - i * 6, w = 2.8 + i * 1.1;
    return [[-w, 0.14, z], [w, 0.14, z]];
  }), wash.trail, 5);
  return boat;
}

// keep the foam running backwards
export function flowWake(t) {
  if (!wash) return;
  wash.maps[0].offset.y = t * 0.9;
  wash.maps[1].offset.y = t * 0.45;
}
