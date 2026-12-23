// What turns the bouncy-castle court into a playground (local frame of the castle: entrance toward +z): a poured rubber floor in
// flowing colours with circles, a hopscotch and a sun at the way in; spring riders, a trail of stepping domes, a parasol over the
// bench, a shoe rack, a balloon seller, and coloured discs leading in across the paving. After photos of poured rubber playground
// floors and Vietnamese outdoor play areas (Bing Images). The layout and the pieces are my own design.
import * as THREE from 'three';
import { v3, box, cyl, rod, ball, merge, mesh, paint, canvasTexture, rng } from './kit.js';
import { soft, orb } from './shape3d.js';
import { MAT } from './materials.js';
import { CASTLE } from './layout.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { parasol } from './parasol.js';
import { lookFor, childLook } from './people.js';

const X0 = -8.35, X1 = 16.35, Z0 = -7.45, Z1 = 9.25, RY = -0.4;
const flat = (l) => merge(l.map((q) => { const g = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; }));

function rubberFloor() {
  const S = 64, W = Math.round((X1 - X0) * S), H = Math.round((Z1 - Z0) * S), r = rng(7301);
  const map = canvasTexture(W, H, (c) => {
    c.setTransform(S, 0, 0, S, -X0 * S, -Z0 * S);
    c.fillStyle = '#3fa7b5'; c.fillRect(X0, Z0, X1 - X0, Z1 - Z0);
    // broad waves across the court, each with a thin cream line on its crest
    const wave = (z, a, k, ph, col) => { const y = (x) => z + Math.sin(x * k + ph) * a + Math.sin(x * k * 2.3 + ph) * a * 0.3; c.beginPath(); c.moveTo(X0, Z1); for (let x = X0; x <= X1 + 0.1; x += 0.2) c.lineTo(x, y(x)); c.lineTo(X1, Z1); c.closePath(); c.fillStyle = col; c.fill(); c.beginPath(); for (let x = X0; x <= X1 + 0.1; x += 0.2) c.lineTo(x, y(x)); c.strokeStyle = '#f6ecd6'; c.lineWidth = 0.12; c.stroke(); };
    wave(-4.6, 0.8, 0.42, 0.4, '#2f7fb8'); wave(-1.4, 1.0, 0.36, 2.0, '#58b98a'); wave(2.6, 0.9, 0.4, 0.8, '#f0c24a'); wave(5.4, 0.8, 0.38, 2.6, '#ee7f5a');
    const disc = (x, z, R, col, line = '#f6ecd6') => { c.beginPath(); c.arc(x, z, R, 0, 7); c.fillStyle = col; c.fill(); c.strokeStyle = line; c.lineWidth = 0.1; c.stroke(); };
    for (const [x, z, R, col] of [[11, -3.8, 2.5, '#f0c24a'], [11, -3.8, 1.5, '#ee7f5a'], [11.4, 5.2, 2.3, '#3fa7b5'], [11.4, 5.2, 1.3, '#f6ecd6'], [-6.9, -2.6, 0.9, '#e86fa0'], [7.4, 4.0, 0.7, '#e86fa0'], [14.6, 0.4, 0.8, '#ee7f5a'], [6.6, -5.4, 0.7, '#f6ecd6'], [-6.4, 5.4, 0.8, '#58b98a']]) disc(x, z, R, col);
    // the sun at the way in
    c.fillStyle = '#f6d35a'; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; c.beginPath(); c.moveTo(Math.cos(a - 0.13) * 1.15, 7.4 + Math.sin(a - 0.13) * 1.15); c.lineTo(Math.cos(a) * 1.7, 7.4 + Math.sin(a) * 1.7); c.lineTo(Math.cos(a + 0.13) * 1.15, 7.4 + Math.sin(a + 0.13) * 1.15); c.fill(); }
    disc(0, 7.4, 1.0, '#f6d35a');
    // hopscotch
    const cols = ['#e86fa0', '#3fa7b5', '#58b98a', '#f0c24a', '#8d78d6', '#ee7f5a', '#2f7fb8', '#e86fa0'];
    [[0, 0], [1, -0.32], [1, 0.32], [2, 0], [3, -0.32], [3, 0.32], [4, 0], [5, 0]].forEach(([i, o], n) => { const x = 14.4 + o, z = -1.4 - i * 0.64; c.fillStyle = cols[n]; c.fillRect(x - 0.3, z - 0.3, 0.6, 0.6); c.strokeStyle = '#f6ecd6'; c.lineWidth = 0.06; c.strokeRect(x - 0.3, z - 0.3, 0.6, 0.6); c.fillStyle = '#fffaf0'; c.font = 'bold 0.42px system-ui'; c.textAlign = 'center'; c.fillText(String(n + 1), x, z + 0.15); });
    for (let i = 0; i < 26000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(20,30,40,0.13)'; c.fillRect(r.range(X0, X1), r.range(Z0, Z1), 0.035, 0.035); }
  }, { repeat: false });
  map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2).translate((X0 + X1) / 2, 0.125, (Z0 + Z1) / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.92 }));
  m.receiveShadow = true; return m;
}

// a spring rider: a round base, a coil, a seat with grips, and one of three animals
function rider(kind) {
  const p = [cyl(0.36, 0.4, 0.06, 0x3a4047, 0, 0.15, 0, 20)], C = 0x3a2f2a, eye = (x, y, z) => p.push(ball(0.045, 0xffffff, x, y, z, 1), ball(0.028, 0x1c1c1c, x + 0.025, y, z * 1.12, 1), ball(0.045, 0xffffff, x, y, -z, 1), ball(0.028, 0x1c1c1c, x + 0.025, y, -z * 1.12, 1));
  const coil = new THREE.CatmullRomCurve3(Array.from({ length: 49 }, (_, i) => v3(Math.cos(i * 0.785) * 0.15, 0.18 + i * 0.0085, Math.sin(i * 0.785) * 0.15))); p.push(paint(new THREE.TubeGeometry(coil, 110, 0.024, 6), 0xd7dbe0));
  p.push(soft(0.5, 0.08, 0.3, 0.035, C, -0.06, 0.62, 0), rod(v3(0.2, 1.12, -0.3), v3(0.2, 1.12, 0.3), 0.026, 0.026, 0xf2c230, 8), rod(v3(0, 0.6, -0.34), v3(0, 0.6, 0.34), 0.03, 0.03, 0xf2c230, 8));
  if (kind === 0) {                                                        // a water buffalo calf
    p.push(orb(0.5, 0.27, 0.25, 0x6f7684, -0.05, 0.84, 0, 20), orb(0.21, 0.2, 0.18, 0x7d8493, 0.48, 1.06, 0, 18), orb(0.12, 0.1, 0.13, 0xe7b9ac, 0.66, 1.0, 0, 14), soft(0.4, 0.07, 0.36, 0.03, 0xe8413a, -0.12, 1.08, 0));
    for (const s of [-1, 1]) { p.push(paint(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(v3(0.42, 1.22, s * 0.1), v3(0.34, 1.32, s * 0.34), v3(0.3, 1.46, s * 0.2)), 12, 0.034, 8), 0xf1e6cf), orb(0.06, 0.05, 0.12, 0x6f7684, 0.36, 1.12, s * 0.22, 10)); }
    eye(0.58, 1.12, 0.12);
  } else if (kind === 1) {                                                 // a red carp
    p.push(orb(0.54, 0.3, 0.22, 0xf0622e, 0, 0.88, 0, 22), orb(0.2, 0.2, 0.19, 0xfff1dc, 0.42, 0.9, 0, 16), orb(0.3, 0.04, 0.14, 0xf9b233, 0.02, 1.18, 0, 12));
    for (const s of [-1, 1]) p.push(orb(0.24, 0.05, 0.12, 0xf9b233, -0.6, 0.94 + s * 0.13, 0, 12).rotateY(0), orb(0.14, 0.03, 0.12, 0xf9b233, 0.14, 0.76, s * 0.24, 10));
    eye(0.48, 0.99, 0.15);
  } else {                                                                 // a duckling
    p.push(orb(0.46, 0.3, 0.29, 0xf9cf3a, -0.04, 0.88, 0, 22), orb(0.23, 0.23, 0.22, 0xfbd84c, 0.36, 1.24, 0, 18), orb(0.15, 0.045, 0.12, 0xf08a2a, 0.6, 1.2, 0, 12), orb(0.14, 0.1, 0.1, 0xf9cf3a, -0.5, 1.04, 0, 10));
    for (const s of [-1, 1]) p.push(orb(0.26, 0.15, 0.05, 0xf2bd22, -0.08, 0.92, s * 0.28, 12));
    eye(0.5, 1.32, 0.13);
  }
  return flat(p);
}

export function playCourt() {
  const g = new THREE.Group(), gloss = [], wood = [], cloth = [];
  g.add(rubberFloor());
  const paintMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 });
  [[0, 11.6, 5.9, 0.5], [1, 10.4, 4.3, -0.4], [2, 12.7, 4.4, 1.1]].forEach(([k, x, z, ry]) => { const m = mesh(rider(k), paintMat); m.position.set(x, 0, z); m.rotation.y = ry; m.onBeforeRender = () => { const t = performance.now() / 1000; m.rotation.z = Math.sin(t * 2.7 + k * 2) * 0.075 * (0.55 + 0.45 * Math.sin(t * 0.37 + k)); m.updateMatrix(); }; g.add(m); });
  // stepping domes round the yellow circle, low to high to low
  for (let i = 0; i < 9; i++) { const a = -2.6 + i * 0.52, h = 0.16 + 0.2 * Math.sin((i + 0.5) / 9 * Math.PI), col = [0xe8413a, 0xf08a2a, 0xf2c230, 0x2fa85c, 0x2f9fd0, 0x7a5fd0][i % 6], x = 11 + Math.cos(a) * 2.0, z = -3.8 + Math.sin(a) * 2.0; gloss.push(cyl(0.3, 0.34, h, col, x, 0.12 + h / 2, z, 24), orb(0.3, 0.09, 0.3, col, x, 0.12 + h, z, 20), cyl(0.12, 0.12, 0.02, 0xfff6e2, x, 0.21 + h, z, 16)); }
  // shoe rack beside the castle's step, with small pairs of shoes
  for (const y of [0.24, 0.5]) wood.push(box(1.5, 0.04, 0.34, 0xb98550, -4.2, y, 6.0)); for (const s of [-1, 1]) wood.push(box(0.05, 0.62, 0.36, 0x9a6a3c, -4.2 + s * 0.75, 0.42, 6.0));
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) gloss.push(orb(0.045, 0.045, 0.11, [0xe8413a, 0x2f7fd0, 0xfbf6ea, 0xf2c230, 0xe86fa0][i % 5], -4.78 + (i % 5) * 0.29 + s * 0.055, (i < 5 ? 0.24 : 0.5) + 0.06, 6.02, 10));
  for (const [x, z, c] of [[5.2, 7.0, 0xf2735c], [-5.6, -6.0, 0x2f9fb8]]) cloth.push(...parasol(x, 0.1, z, c, { r: 1.55, rim: 2.4, rise: 0.5, pole: 0xe9e4d8 }));
  // the balloon seller's bunch, held just inside the paving by the way in
  const [bx, bz] = [3.4, 11.4], BC = [0xe8413a, 0xf2c230, 0x2f9fd0, 0xe86fa0, 0x58b98a, 0x8d78d6, 0xf08a2a];
  for (let i = 0; i < 17; i++) { const a = i * 2.4, d = 0.62 * Math.sqrt(i / 17), y = 3.0 - d * d * 0.7 + (i % 3) * 0.14, x = bx + Math.cos(a) * d, z = bz + Math.sin(a) * d; gloss.push(orb(0.2, 0.25, 0.2, BC[i % 7], x, y, z, 16), cyl(0.0, 0.03, 0.05, BC[i % 7], x, y - 0.26, z, 6)); cloth.push(rod(v3(x, y - 0.27, z), v3(bx + 0.24, 1.15, bz + 0.12), 0.005, 0.005, 0xf4f1ea, 3)); }
  // coloured discs set in the paving, leading in from the plaza
  for (let i = 0; i < 9; i++) { const z = 10.3 + i * 0.82, x = Math.sin(i * 0.9) * 0.42; gloss.push(cyl(0.34, 0.36, 0.03, BC[(i * 2) % 7], x, 0.1, z, 28)); }
  // small warm bulbs on a wire along the front and back, hung from the lamp posts just above the bunting, and soft pools on the floor
  const bulbs = [];
  for (const [ax, az, bx2, bz2] of [[-6.8, 8.6, 6.8, 8.6], [-7.6, -6.4, 15.4, -6.4], [6.8, 8.6, 15.4, -6.4]]) {
    const n = 22; let prev = null;
    for (let i = 0; i <= n; i++) { const k = i / n, q = v3(ax + (bx2 - ax) * k, 3.52 - Math.sin(k * Math.PI) * 0.42, az + (bz2 - az) * k); if (prev) cloth.push(rod(prev, q, 0.01, 0.01, 0x3a3a3a, 4)); if (i && i < n) bulbs.push(new THREE.SphereGeometry(0.055, 8, 6).translate(q.x, q.y - 0.07, q.z)); prev = q; }
  }
  g.add(new THREE.Mesh(merge(bulbs), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff4dc, emissive: 0xffc070, emissiveIntensity: 0.2 }), 0xffc070, 2.6)));
  g.add(lightPools([[0, 7.4, 5], [11, -3.8, 5], [11.4, 5.2, 5], [6.4, 0.6, 4]].map(([x, z, R]) => ({ x, z, r: R, hy: 3.4, halo: 0.01 })), { power: 0.7, color: 0xffd9a8 }));
  g.add(mesh(flat(gloss), paintMat), mesh(flat(wood), MAT.agedWood()), mesh(flat(cloth), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })));
  return g;
}

export function playCourtPeople(crowd) {
  let seed = 17100; const c = Math.cos(RY), s = Math.sin(RY), plain = { hat: null, backpack: false };
  const put = (look, x, z, face, y = 0.125) => { const matrix = new THREE.Matrix4().makeRotationY(RY + face).setPosition(CASTLE.x + x * c + z * s, y, CASTLE.z - x * s + z * c), phase = seed++; crowd.add(look, () => ({ matrix, phase })); };
  const kid = (x, z, f, pose = 'stand') => put(childLook(seed, { pose }), x, z, f), adult = (x, z, f, pose = 'stand', o = plain) => put(lookFor(seed, { pose, ...o }), x, z, f);
  kid(-2.6, 6.4, 2.6); kid(8.4, -2.2, 1.2); kid(14.4, -0.6, Math.PI); kid(9.2, 5.4, 1.4); kid(2.5, 11.8, 1.9); kid(1.4, 7.6, 2.8);
  adult(-2.6, 7.4, 3.0); adult(8.4, 6.2, 1.5, 'phone'); adult(13.1, -0.4, 2.6, 'crossed'); adult(3.7, 11.55, -0.3, 'stand', { hat: 'nonla', backpack: false }); adult(1.8, 12.4, 1.6);
}
