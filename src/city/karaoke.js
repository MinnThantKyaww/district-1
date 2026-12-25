// Four friends singing karaoke on a blue mat by the river rail of the District 1 wharf, after the first seconds of a TikTok the owner sent (a stone
// river walk: men cross-legged round noodle bowls, a basket of buns and beer bottles, one singing into a microphone by a tall black speaker with
// red-ringed woofers). The four men are our own models in poses of their own (scripts/make-people.py, kr1 to kr4). No real brands.
import * as THREE from 'three';
import { v3, box, cyl, ball, rod, merge, mesh, paint, rng } from './kit.js';
import { soft } from './shape3d.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { ROW } from './d1Frames.js';

const FLOOR = 0.51, TOP = 0.03, AT = [41, 74.9];   // the wharf's paving, the mat's surface, the mat's middle in the wharf's frame (tdtrow.js): the north rail is at z 72.3
const c0 = Math.cos(ROW.ry), s0 = Math.sin(ROW.ry);
export const KARAOKE = { x: ROW.x + AT[0] * c0 + AT[1] * s0, z: ROW.z - AT[0] * s0 + AT[1] * c0, y: FLOOR };
export const inKaraoke = (x, z, r = 0) => Math.hypot(x - KARAOKE.x, z - KARAOKE.z) < 1.45 + r;   // the ring of friends: nobody walks through them
const slab = (w, h, d, r, color, x, y, z, ry = 0, rz = 0) => soft(w, h, d, r, color, x, y, z, 0, ry, rz);
const lathe = (pts, color, x, y, z, seg = 20) => paint(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg).translate(x, y, z), color);

// ---- food and drink, set on the mat (y from its surface)
const noodles = (x, z, random, r = 0.13) => {
  const p = [lathe([[0.05, 0], [0.055, 0.012], [r * 0.8, 0.045], [r, 0.095], [r - 0.008, 0.097], [r * 0.78, 0.055], [0.001, 0.05]], 0xf5f3ee, x, TOP, z, 28), cyl(r * 0.92, r * 0.86, 0.004, 0xc9702c, x, TOP + 0.076, z, 24)];
  p.push(paint(new THREE.TorusGeometry(r * 0.985, 0.0035, 5, 28).rotateX(Math.PI / 2).translate(x, TOP + 0.094, z), 0x2f62a8));   // the blue line round the rim
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + random() * 0.4, q = r * (0.2 + random() * 0.45); p.push(paint(new THREE.TorusGeometry(0.03 + random() * 0.02, 0.0042, 4, 12, 4.4).rotateX(Math.PI / 2 + random.range(-0.25, 0.25)).rotateY(a).translate(x + Math.cos(a) * q * 0.7, TOP + 0.082, z + Math.sin(a) * q * 0.7), 0xf3e6c4)); }
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + random(); p.push(slab(0.05, 0.01, 0.034, 0.004, i % 2 ? 0x8a4a30 : 0xa85f40, x + Math.cos(a) * r * 0.42, TOP + 0.09, z + Math.sin(a) * r * 0.42, a, 0.15)); }
  for (let i = 0; i < 12; i++) { const a = random() * 6.28, q = random() * r * 0.75; p.push(box(0.016, 0.003, 0.009, random.pick([0x3f8f2e, 0x5aa83a, 0x2f7a2a]), x + Math.cos(a) * q, TOP + 0.096, z + Math.sin(a) * q, a, random.range(-0.4, 0.4))); }
  return p;
};
const plate = (x, z, r = 0.14) => [lathe([[0.001, 0.004], [r * 0.6, 0.004], [r * 0.72, 0.012], [r, 0.024], [r - 0.004, 0.028], [r * 0.7, 0.017], [0.001, 0.012]], 0xf6f4ef, x, TOP, z, 28)];
const sauce = (x, z, color) => [lathe([[0.028, 0], [0.045, 0.03], [0.041, 0.031], [0.026, 0.012]], 0xf5f3ee, x, TOP, z, 18), cyl(0.038, 0.034, 0.003, color, x, TOP + 0.024, z, 16)];
function basket(x, z, random) {   // a woven bamboo basket of split bread rolls
  const p = [], R = 0.19;
  for (let k = 0; k < 6; k++) p.push(paint(new THREE.TorusGeometry(R * (0.8 + k * 0.042), 0.0075, 5, 34).rotateX(Math.PI / 2).translate(x, TOP + 0.012 + k * 0.017, z), k % 2 ? 0xc99a55 : 0xdcb374));
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; p.push(rod(v3(x + Math.cos(a) * R * 0.8, TOP + 0.004, z + Math.sin(a) * R * 0.8), v3(x + Math.cos(a) * R * 1.02, TOP + 0.108, z + Math.sin(a) * R * 1.02), 0.005, 0.005, 0xb98645, 4)); }
  p.push(cyl(R * 0.8, R * 0.8, 0.008, 0xc99a55, x, TOP + 0.006, z, 24));
  for (const [dx, dz, y, a] of [[-0.07, -0.05, 0.075, 0.3], [0.06, -0.07, 0.075, 1.2], [0, 0.07, 0.075, 0.1], [0.09, 0.05, 0.085, 2.1], [-0.01, 0, 0.135, 0.8]]) {
    const roll = (r, sx, sy, sz, color, up) => paint(new THREE.SphereGeometry(r, 14, 9).scale(sx, sy, sz).rotateY(a).translate(x + dx, TOP + y + up, z + dz), color);
    p.push(roll(0.052, 1.75, 0.78, 1, random.pick([0xd39443, 0xc98638, 0xdca052]), 0), roll(0.03, 2.3, 0.4, 0.42, 0xf0cf92, 0.032));
  }
  return p;
}
const rolls = (x, z) => [...plate(x, z, 0.15), ...[0, 1, 2, 3, 4, 5, 6].map((i) => { const k = i < 4 ? i - 1.5 : i - 5, y = i < 4 ? 0.036 : 0.066; return paint(new THREE.CapsuleGeometry(0.017, 0.075, 4, 9).rotateX(Math.PI / 2).rotateY(0.15 * k).translate(x + k * 0.038, TOP + y, z), i % 2 ? 0xc47a2c : 0xb56a24); }), ball(0.028, 0x5aa83a, x + 0.1, TOP + 0.035, z + 0.05, 2, 1.5, 0.5, 1)];
const can = (color, x, z, lie = null) => {
  const g = merge([lathe([[0.001, 0.002], [0.025, 0], [0.032, 0.01], [0.032, 0.104], [0.026, 0.117], [0.026, 0.12], [0.022, 0.116], [0.001, 0.116]], color, 0, 0, 0, 18), cyl(0.0323, 0.0323, 0.034, 0xf2efe6, 0, 0.062, 0, 18), cyl(0.0268, 0.0268, 0.003, 0xd3d6da, 0, 0.119, 0, 18), box(0.01, 0.002, 0.018, 0xaab0b6, 0, 0.1215, 0.003)]);
  if (lie !== null) g.rotateZ(Math.PI / 2).rotateY(lie).translate(x, TOP + 0.033, z); else g.translate(x, TOP, z);
  return g;
};
const bottleShape = [[0.001, 0.002], [0.028, 0], [0.032, 0.006], [0.032, 0.135], [0.027, 0.165], [0.0145, 0.198], [0.0125, 0.24], [0.0145, 0.242], [0.0145, 0.251], [0.001, 0.251]];
const bottle = (color, x, z, lie = null) => {
  const g = lathe(bottleShape, color, 0, 0, 0, 18);
  if (lie !== null) g.rotateZ(Math.PI / 2).rotateY(lie).translate(x, TOP + 0.033, z); else g.translate(x, TOP, z);
  return g;
};
const label = (x, z, color) => [cyl(0.0327, 0.0327, 0.058, 0xf1ead6, x, TOP + 0.075, z, 18), cyl(0.033, 0.033, 0.014, color, x, TOP + 0.09, z, 18), cyl(0.0152, 0.0152, 0.012, 0xd9b04a, x, TOP + 0.247, z, 12)];

// ---- the tall karaoke speaker on wheels: two woofers with red rings that breathe with the music
function speaker() {
  const g = new THREE.Group(), p = [], BODY = 0x17181b;
  p.push(soft(0.5, 1.0, 0.4, 0.03, BODY, 0, 0.56, 0), soft(0.44, 0.92, 0.02, 0.008, 0x222429, 0, 0.56, 0.2));
  const ring = [];
  for (const y of [0.33, 0.71]) {
    p.push(paint(new THREE.TorusGeometry(0.163, 0.014, 10, 36).translate(0, y, 0.212), 0x3a3d43), lathe([[0.15, 0], [0.135, 0.006], [0.115, -0.012], [0.06, -0.05], [0.055, -0.05]], 0x0f1012, 0, 0, 0, 34).rotateX(Math.PI / 2).translate(0, y, 0.216), paint(new THREE.SphereGeometry(0.058, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.5).translate(0, y, 0.172), 0x43474e));
    ring.push(paint(new THREE.TorusGeometry(0.143, 0.0065, 8, 40).translate(0, y, 0.222), 0xffffff));
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3; p.push(cyl(0.007, 0.007, 0.008, 0x9aa0a8, Math.cos(a) * 0.163, y + Math.sin(a) * 0.163, 0.226, 8, Math.PI / 2)); }
  }
  p.push(soft(0.3, 0.075, 0.03, 0.01, 0x0c0d0f, 0, 0.965, 0.2), soft(0.4, 0.02, 0.28, 0.008, 0x2b2e34, 0, 1.066, -0.02));   // the horn, the control panel on top
  for (let i = 0; i < 9; i++) p.push(box(0.006, 0.06, 0.012, 0x33363c, -0.12 + i * 0.03, 0.965, 0.216));
  for (let i = 0; i < 6; i++) p.push(cyl(0.014, 0.016, 0.022, i === 2 ? 0xd23a34 : 0xc3c8ce, -0.15 + i * 0.06, 1.085, 0.04, 12));
  p.push(box(0.12, 0.004, 0.05, 0x0a2a3a, 0.02, 1.078, -0.06));
  for (const s of [-1, 1]) {
    p.push(cyl(0.07, 0.07, 0.045, 0x141518, s * 0.2, 0.07, -0.18, 20, 0, Math.PI / 2), cyl(0.036, 0.036, 0.05, 0x8d939b, s * 0.2, 0.07, -0.18, 14, 0, Math.PI / 2), soft(0.05, 0.05, 0.05, 0.01, 0x101114, s * 0.19, 0.03, 0.15));
    p.push(rod(v3(s * 0.15, 0.95, -0.215), v3(s * 0.15, 1.34, -0.215), 0.01, 0.01, 0xb7bdc4, 10));   // the pulled-out trolley handle
    for (const y of [0.09, 1.03]) for (const f of [-1, 1]) p.push(soft(0.055, 0.055, 0.055, 0.012, 0x3a3d43, s * 0.232, y, f * 0.182));   // corner guards
    p.push(soft(0.012, 0.05, 0.16, 0.005, 0x3a3d43, s * 0.254, 0.8, 0));
  }
  p.push(soft(0.33, 0.032, 0.032, 0.012, 0x222429, 0, 1.345, -0.215));
  const light = new THREE.MeshBasicMaterial({ color: 0xff2a22 });
  g.add(mesh(merge(p), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.15 })), mesh(merge(ring), light, false));
  g.userData.light = light;
  return g;
}

// ---- what the men hold, in each man's own frame (he faces +z, y up from the mat)
function microphone() {
  const from = v3(-0.066, 0.722, 0.247), to = v3(-0.006, 0.872, 0.178), dir = to.clone().sub(from).normalize();
  const g = new THREE.Group(), tail = from.clone().addScaledVector(dir, -0.085), neck = to.clone().addScaledVector(dir, -0.028);
  g.add(mesh(merge([rod(tail, neck, 0.0105, 0.0155, 0x17181b, 16), rod(neck.clone().addScaledVector(dir, -0.012), neck, 0.018, 0.021, 0x8f959d, 16), rod(tail.clone().addScaledVector(dir, -0.012), tail, 0.009, 0.0108, 0xd23a34, 12)]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.3 })),
    mesh(paint(new THREE.SphereGeometry(0.0265, 18, 12).translate(to.x, to.y, to.z), 0xaeb4bb), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.75 })));
  return g;
}
function supper(random) {   // a rice bowl in the left hand, chopsticks in the right
  const p = [];
  p.push(lathe([[0.024, 0], [0.03, 0.01], [0.055, 0.03], [0.062, 0.058], [0.058, 0.059], [0.05, 0.034], [0.001, 0.03]], 0xf5f3ee, 0.085, 0.338, 0.43, 22), ball(0.05, 0xfaf6ea, 0.085, 0.386, 0.43, 2, 1, 0.42, 1));
  for (let i = 0; i < 5; i++) p.push(box(0.018, 0.005, 0.01, i % 2 ? 0x5aa83a : 0xa85f40, 0.085 + random.range(-0.03, 0.03), 0.409, 0.43 + random.range(-0.03, 0.03), i));
  for (const s of [0, 1]) p.push(rod(v3(-0.135 + s * 0.012, 0.478, 0.33 + s * 0.012), v3(0.062 + s * 0.012, 0.415, 0.425), 0.0036, 0.0024, 0xb5793c, 6));
  return mesh(merge(p));
}
const raised = () => mesh(can(0x2f8a4a, -0.262, 0).translate(0, 0.575 - TOP, 0.592), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.4 }));

// ---- the group: x along the rail, +z away from it
export function karaokeGroup(crowd) {
  const g = new THREE.Group(), random = rng(9127); g.name = 'karaoke';
  g.position.set(KARAOKE.x, FLOOR, KARAOKE.z); g.rotation.y = ROW.ry;
  const p = [], shiny = [];
  p.push(soft(3.7, TOP, 3.1, 0.01, 0x1f63c4, 0, TOP / 2, 0));
  for (let i = 0; i < 12; i++) p.push(box(0.075, 0.0035, 3.0, i % 3 ? 0x2b70cf : 0x5a98e2, -1.71 + i * 0.311, TOP + 0.0006, 0));   // woven bands
  for (const s of [-1, 1]) p.push(box(3.7, 0.005, 0.05, 0xe8eef4, 0, TOP + 0.001, s * 1.52), box(0.05, 0.005, 3.08, 0xe8eef4, s * 1.82, TOP + 0.001, 0));
  p.push(...noodles(-0.3, -0.12, random), ...noodles(0.34, 0.16, random), ...noodles(-0.12, 0.3, random, 0.12), ...basket(0.06, -0.02, random).map((q) => q.translate(0.05, 0, -0.02)));
  p.push(...rolls(-0.5, 0.18), ...rolls(0.5, -0.16), ...sauce(-0.3, 0.13, 0x7a2f18), ...sauce(0.28, -0.16, 0xc98a2a), ...sauce(0.1, 0.33, 0xc0301c));
  p.push(slab(0.2, 0.05, 0.14, 0.008, 0xf4f1e8, 0.33, TOP + 0.026, 0.42, 0.3), slab(0.17, 0.02, 0.11, 0.008, 0xd9a24a, 0.33, TOP + 0.056, 0.42, 0.3));   // a foam box of fried rice
  for (const [x, z, a] of [[-0.3, -0.29, 0.6], [0.5, 0.34, 2.2]]) for (const s of [0, 1]) p.push(rod(v3(x + s * 0.014, TOP + 0.006, z), v3(x + s * 0.014 + Math.cos(a) * 0.22, TOP + 0.006, z + Math.sin(a) * 0.22), 0.0032, 0.0022, 0xb5793c, 5));
  // drinks: brown and green bottles beside each man, cans, a few empties on their sides
  const BROWN = 0x5a2f12, GREEN = 0x1f6b35, stand = [[1.2, 0.62, BROWN], [1.31, 0.55, GREEN], [1.27, 0.72, BROWN], [-0.98, -0.56, GREEN], [-1.09, -0.5, BROWN], [-0.72, 1.0, BROWN], [-0.83, 0.93, GREEN], [0.14, -0.62, GREEN], [0.24, -0.68, BROWN]];
  for (const [x, z, c] of stand) { shiny.push(bottle(c, x, z)); p.push(...label(x, z, c === BROWN ? 0xc0392b : 0x2f8a4a)); }
  shiny.push(bottle(GREEN, 1.45, 0.98, 0.5), bottle(BROWN, 1.2, 1.16, 2.1), bottle(BROWN, -1.55, 1.14, -0.4));
  shiny.push(can(0x2f8a4a, 1.42, 0.7), can(0xd9a82f, -1.02, -0.4), can(0x2f8a4a, -0.63, 0.92), can(0xc0392b, 0.98, 1.2, 0.9), can(0xd9a82f, -1.36, 1.3, 2.4));
  // an open carton of bottles, sandals left at the mat's edge, a phone
  { const x = 1.42, z = -1.02; p.push(box(0.42, 0.012, 0.3, 0xb98a55, x, TOP + 0.006, z)); for (const s of [-1, 1]) p.push(box(0.42, 0.2, 0.008, 0xc89a63, x, TOP + 0.1, z + s * 0.146), box(0.008, 0.2, 0.3, 0xbe8f58, x + s * 0.206, TOP + 0.1, z), box(0.42, 0.006, 0.13, 0xd2a873, x, TOP + 0.185, z + s * 0.205, 0, s * 0.5)); p.push(box(0.26, 0.07, 0.003, 0x2f8a4a, x, TOP + 0.1, z + 0.152));
    for (let i = 0; i < 6; i++) { const bx = x - 0.13 + (i % 3) * 0.13, bz = z - 0.065 + (i > 2 ? 0.13 : 0); shiny.push(bottle(i % 2 ? GREEN : BROWN, bx, bz)); p.push(cyl(0.0152, 0.0152, 0.012, 0xd9b04a, bx, TOP + 0.247, bz, 12)); } }
  const sandal = (x, z, a, color) => { for (const s of [-1, 1]) { const q = [slab(0.095, 0.022, 0.26, 0.01, color, s * 0.065, 0.011, 0, s * 0.08), rod(v3(s * 0.065, 0.025, 0.07), v3(s * 0.065 - 0.04, 0.045, -0.01), 0.007, 0.007, 0x23262b, 5), rod(v3(s * 0.065, 0.025, 0.07), v3(s * 0.065 + 0.04, 0.045, -0.01), 0.007, 0.007, 0x23262b, 5)]; for (const m of q) p.push(m.rotateY(a).translate(x, 0, z)); } };
  sandal(-1.2, 1.78, 0.2, 0x2f4f8f); sandal(0.35, 1.8, -0.15, 0x7a4a2a); sandal(1.15, 1.76, 0.1, 0x33373d);
  p.push(slab(0.075, 0.009, 0.155, 0.004, 0x14161a, -1.42, TOP + 0.006, -0.3, 0.5));
  g.add(mesh(merge(p)), mesh(merge(shiny), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.05 })));
  // a camping lantern by the food: it lights the mat after dark
  { const x = -0.62, z = -0.18, q = [cyl(0.05, 0.055, 0.03, 0x2b2e34, x, TOP + 0.015, z, 18), cyl(0.05, 0.05, 0.02, 0x2b2e34, x, TOP + 0.155, z, 18), paint(new THREE.TorusGeometry(0.05, 0.0035, 5, 20, Math.PI).translate(x, TOP + 0.165, z), 0x8d939b)];
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; q.push(rod(v3(x + Math.cos(a) * 0.046, TOP + 0.03, z + Math.sin(a) * 0.046), v3(x + Math.cos(a) * 0.046, TOP + 0.147, z + Math.sin(a) * 0.046), 0.003, 0.003, 0x8d939b, 5)); }
    g.add(mesh(merge(q)), mesh(cyl(0.036, 0.036, 0.112, 0xfff3d8, x, TOP + 0.088, z, 16), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), 0xffcf86, 1.3), false)); }
  // the speaker stands against the rail beside the singer, turned a little to the friends; a cable runs to the mat
  const box1 = speaker(); box1.position.set(-1.28, 0, -2.0); box1.rotation.y = 0.28; g.add(box1);
  const light = box1.userData.light, HOT = new THREE.Color(0xff2a22), LOW = new THREE.Color(0x7a0f0c);
  // the four friends: where each sits on the mat, which way he faces, how he sways to the song
  const SEATS = [
    { model: 'kr1', pose: 'sing', x: -0.45, z: -1.0, ry: 0.2, sway: 0.05, beat: 1, hold: microphone() },
    { model: 'kr2', pose: 'eat', x: 1.1, z: -0.12, ry: -1.5, sway: 0.012, beat: 0.5, hold: supper(random) },
    { model: 'kr3', pose: 'toast', x: -1.18, z: 0.42, ry: 1.75, sway: 0.03, beat: 1, hold: raised() },
    { model: 'kr4', pose: 'lounge', x: 0.3, z: 1.12, ry: Math.PI - 0.12, sway: 0.035, beat: 1 },
  ];
  const world = new THREE.Matrix4().makeRotationY(ROW.ry).setPosition(KARAOKE.x, FLOOR, KARAOKE.z), lean = new THREE.Matrix4(), BPM = Math.PI * 2 * 0.55;
  SEATS.forEach((s, i) => {
    const seat = new THREE.Matrix4().makeRotationY(s.ry).setPosition(s.x, TOP, s.z), local = new THREE.Matrix4(), matrix = new THREE.Matrix4();
    if (s.hold) { s.hold.matrixAutoUpdate = false; g.add(s.hold); }
    crowd.add({ model: s.model, pose: s.pose, hat: null, scale: 1 }, (t) => {
      const w = Math.sin(t * BPM * s.beat + i * 0.5);
      local.copy(seat).multiply(lean.makeRotationZ(w * s.sway));   // about the seat, so the mat keeps him
      if (s.hold) { s.hold.matrix.copy(local); s.hold.matrixWorldNeedsUpdate = true; }
      if (i === 0) light.color.lerpColors(LOW, HOT, 0.35 + 0.65 * Math.abs(Math.sin(t * BPM)) ** 3);
      return { matrix: matrix.multiplyMatrices(world, local), phase: i };
    });
  });
  g.add(lightPools([{ x: 0, z: 0, y: TOP + 0.006, r: 3.4, hy: 1.6, halo: 0 }], { power: 0.42, color: 0xffc98a }));
  return g;
}
