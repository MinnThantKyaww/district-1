// The fun park in front of the Opera Residence, rebuilt with real forms: a fairground
// carousel with modelled horses, an inflatable castle with domed towers and a slide,
// and a children's playground (play fort with two slides, swings, springers, seesaw,
// sandpit under a shade sail) on a rubber floor behind a timber fence.
// Layout and the look are artistic: only the carousel and castle positions come from
// the earlier plaza layout.
import * as THREE from 'three';
import { v3, box, cyl, rod, ball, merge, paint, instances, rng, canvasTexture } from './kit.js';
import { soft, orb, loft } from './shape3d.js';
import { glowAtNight } from './paint.js';
import { MAT, weather } from './materials.js';
import { PLAY, CASTLE } from './layout.js';
import { lightPools } from './glow.js';
import { flowerClump, shrub, grassTuft, leafMaterial } from './plants.js';

const random = rng(311);
const std = (o) => new THREE.MeshStandardMaterial(o);
const flat = (list) => merge(list.map((g) => (g.index ? g.toNonIndexed() : g)));
// materials come from the shared library (materials.js): carved and painted wood for the fort,
// the carousel and the horses, weathered timber for the fence, brushed metal for the brass,
// and a few park-specific surfaces built on the same wear shader
const paintMat = MAT.paintedWood({ roughness: 0.5 });
const timberMat = MAT.agedWood();
const brass = MAT.brushedMetal({ roughness: 0.3, metalness: 0.8 });
// inflatable PVC: glossy, clear-coated like the real thing, with pressure creases and sheen
const vinyl = weather(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.26, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.25, sheen: 0.4, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xffffff) }), 'vinyl2', { mottle: 0.5, grime: 0.5, rough: 0.12, crease: 2.6 });
const clothMat = weather(std({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), 'cloth', { grime: 0.5, mottle: 0.5 });
const bulbMat = glowAtNight(std({ color: 0xfff0c8, roughness: 0.3, emissive: 0xffb347, emissiveIntensity: 0.5 }), 0xffc060, 2.4);
const shadowed = (geo, mat) => {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
};
// EPDM rubber: fine coloured granules in a binder, read as a grain and a bump
const granules = canvasTexture(256, 256, (c, W, H) => {
  const r = rng(77);
  c.fillStyle = '#d6d6d6';
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 9000; i++) {
    const v = 150 + Math.floor(r() * 105);
    c.fillStyle = `rgb(${v},${v},${v})`;
    c.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
  }
  for (let i = 0; i < 700; i++) { c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(r() * W, r() * H, 2, 2); }
});
granules.wrapS = granules.wrapT = THREE.RepeatWrapping;
granules.repeat.set(1.6, 1.6);
const GOLD = 0xd9b45a, CREAM = 0xf3ead6, RED = 0xd8413a, BLUE = 0x2f86c9, GREEN = 0x3aa86b, YELLOW = 0xf2b630, PINK = 0xe86fa0, TEAK = 0xa87a4c;

// ---- a carousel horse, sculpted in a galloping pose, nose along +x, about 2 m long ----
function horse(coat, mane, trim) {
  const p = [];
  const along = (sections, color, seg, tilt, x, y) => loft(sections, color, seg).rotateZ(-tilt).translate(x, y, 0);
  // barrel, neck and head are lofted so the forms flow into one another
  p.push(along([[-0.86, 0.12, 0.14], [-0.62, 0.33, 0.3], [-0.2, 0.37, 0.31], [0.3, 0.36, 0.3], [0.66, 0.32, 0.27], [0.86, 0.2, 0.2]], coat, 22, Math.PI / 2, 0, 1.0));
  p.push(along([[0, 0.25, 0.19], [0.35, 0.2, 0.15], [0.75, 0.16, 0.115]], coat, 16, 0.75, 0.5, 1.12));
  p.push(along([[0, 0.17, 0.13], [0.22, 0.16, 0.125], [0.42, 0.11, 0.09], [0.6, 0.085, 0.07]], coat, 14, 2.05, 1.0, 1.68));
  p.push(ball(0.045, 0x2a2420, 1.52, 1.41, 0.04, 1), ball(0.045, 0x2a2420, 1.52, 1.41, -0.04, 1));
  for (const z of [-0.115, 0.115]) {
    p.push(ball(0.038, 0x15110e, 1.18, 1.6, z, 1), ball(0.016, 0xf6f1e6, 1.19, 1.61, z * 1.04, 0), cyl(0.0, 0.055, 0.21, coat, 0.97, 1.88, z * 0.7, 8), ball(0.045, trim, 1.12, 1.55, z * 1.12, 1));
    // bridle: cheek strap and noseband
    p.push(rod(v3(1.0, 1.78, z * 1.05), v3(1.42, 1.44, z * 0.7), 0.014, 0.014, trim, 4));
  }
  p.push(rod(v3(1.37, 1.46, -0.07), v3(1.37, 1.46, 0.07), 0.02, 0.02, trim, 4));
  // mane down the back of the neck, a forelock, and a flowing tail
  for (let i = 0; i < 8; i++) {
    const t = i / 7, ax = 0.5 + Math.sin(0.75) * 0.75 * t - Math.cos(0.75) * 0.17, ay = 1.12 + Math.cos(0.75) * 0.75 * t + Math.sin(0.75) * 0.17;
    p.push(orb(0.1 - t * 0.02, 0.13, 0.055, mane, ax, ay, 0, 8));
  }
  p.push(orb(0.07, 0.1, 0.05, mane, 1.08, 1.86, 0, 8));
  p.push(rod(v3(-0.86, 1.14, 0), v3(-1.14, 0.86, 0), 0.1, 0.075, mane, 8), rod(v3(-1.14, 0.86, 0), v3(-1.06, 0.34, 0), 0.075, 0.025, mane, 7), orb(0.07, 0.15, 0.06, mane, -1.08, 0.3, 0, 8));
  // legs: jointed, with knees, fetlocks and gold hooves; front pair reaching, rear pair thrusting
  for (const z of [-0.17, 0.17]) {
    p.push(rod(v3(0.52, 0.9, z), v3(0.9, 0.72, z), 0.115, 0.075, coat, 10), ball(0.08, coat, 0.9, 0.72, z, 1), rod(v3(0.9, 0.72, z), v3(1.0, 0.36, z), 0.06, 0.052, coat, 8), ball(0.058, coat, 1.0, 0.34, z, 1), cyl(0.07, 0.09, 0.12, trim, 1.02, 0.24, z, 10));
    p.push(rod(v3(-0.5, 0.92, z), v3(-0.8, 0.6, z), 0.135, 0.085, coat, 10), ball(0.09, coat, -0.8, 0.6, z, 1), rod(v3(-0.8, 0.6, z), v3(-0.62, 0.34, z), 0.065, 0.052, coat, 8), ball(0.058, coat, -0.62, 0.32, z, 1), cyl(0.07, 0.09, 0.12, trim, -0.6, 0.24, z, 10));
  }
  // chest harness with gold medallions
  p.push(rod(v3(0.4, 1.3, 0.3), v3(0.84, 0.98, 0.26), 0.024, 0.024, trim, 5), rod(v3(0.4, 1.3, -0.3), v3(0.84, 0.98, -0.26), 0.024, 0.024, trim, 5));
  for (const z of [-0.285, 0, 0.285]) p.push(ball(0.075, trim, 0.86, 0.98, z, 1));
  // saddle, blanket, gold-trimmed pad, stirrups and reins
  p.push(soft(0.66, 0.05, 0.52, 0.02, 0xd8413a, 0.02, 1.345, 0), soft(0.7, 0.012, 0.56, 0.005, trim, 0.02, 1.325, 0), soft(0.5, 0.09, 0.36, 0.045, 0x6b3a1f, 0.04, 1.4, 0), soft(0.12, 0.2, 0.34, 0.05, 0x6b3a1f, 0.28, 1.5, 0), soft(0.12, 0.24, 0.34, 0.05, 0x6b3a1f, -0.2, 1.52, 0));
  for (const z of [-0.3, 0.3]) p.push(rod(v3(0.1, 1.34, z), v3(0.14, 0.96, z * 1.1), 0.014, 0.014, trim, 4), paint(new THREE.TorusGeometry(0.06, 0.012, 6, 14).rotateY(Math.PI / 2).translate(0.14, 0.93, z * 1.1), trim));
  for (const z of [-0.07, 0.07]) p.push(rod(v3(1.4, 1.42, z), v3(0.7, 1.55, z * 2.2), 0.01, 0.01, 0x3a2418, 4), rod(v3(0.7, 1.55, z * 2.2), v3(0.34, 1.46, z * 2.6), 0.01, 0.01, 0x3a2418, 4));
  // painted roses on the flanks, a jewelled breast plate and a gold-leaf forehead: the fairground livery
  for (const z of [-0.31, 0.31]) p.push(orb(0.15, 0.15, 0.035, 0xff3a5c, 0.08, 1.02, z, 14), orb(0.09, 0.09, 0.045, 0xffd34a, 0.08, 1.02, z * 1.02, 12), orb(0.05, 0.05, 0.05, 0xff3a5c, 0.08, 1.02, z * 1.04, 10));
  p.push(ball(0.075, 0x18c8d2, 0.9, 1.05, 0, 1), ball(0.045, 0xffd34a, 0.93, 1.05, 0, 0));
  return flat(p);
}

// ---- the carousel: stepped base, mirrored centre drum, twelve horses on brass poles, a scalloped canopy ----
function carousel() {
  const g = new THREE.Group();
  const still = [];
  const R = 5.2;
  // a base with a moulded rim, the floor in timber rings
  still.push(...[[5.6, 5.7, 0.3, 0.15, 0x8a6e3a], [5.3, 5.55, 0.18, 0.39, GOLD], [5.2, 5.3, 0.3, 0.6, CREAM]].map(([a, b, h, y, c]) => cyl(a, b, h, c, 0, y, 0, 48)));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    still.push(soft(1.05, 0.2, 0.06, 0.025, GOLD, Math.sin(a) * 5.3, 0.6, Math.cos(a) * 5.3, 0, a), ball(0.07, RED, Math.sin(a + 0.13) * 5.33, 0.6, Math.cos(a + 0.13) * 5.33, 1));
  }
  g.add(shadowed(flat(still), paintMat));
  const spin = new THREE.Group();
  const deck = [cyl(R, R, 0.16, 0x6b4a2c, 0, 0.78, 0, 48), cyl(R - 0.6, R - 0.6, 0.02, 0x8a6338, 0, 0.87, 0, 48), cyl(R - 1.4, R - 1.4, 0.02, 0x5a3d24, 0, 0.88, 0, 48), cyl(R, R, 0.1, GOLD, 0, 0.7, 0, 48, 0, 0, 0)];
  // the centre: a mirrored drum with gold bands, painted panels between the mirrors
  deck.push(cyl(1.5, 1.6, 0.4, GOLD, 0, 1.05, 0, 36), cyl(1.35, 1.35, 3.9, 0xe8d6b0, 0, 3.0, 0, 36), cyl(1.5, 1.4, 0.3, GOLD, 0, 5.0, 0, 36));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12, x = Math.sin(a) * 1.38, z = Math.cos(a) * 1.38;
    deck.push(box(0.7, 3.3, 0.06, i % 3 === 0 ? 0xdbe8ee : [0xe0243a, 0x12a8b4, 0x8a3cff, 0xff7a12][i % 4], x, 3.0, z, a));
    deck.push(rod(v3(x, 1.35, z), v3(x, 4.65, z), 0.03, 0.03, GOLD, 6));
  }
  deck.push(cyl(0.12, 0.12, 5.8, GOLD, 0, 3.6, 0, 12));
  spin.add(shadowed(flat(deck), brass));
  // sweeps: a brass pole for every horse, two rings, the outer one higher
  // jewel-coloured fairground horses: ivory, chestnut, black, palomino, rose, teal, violet, dapple grey
  const coats = [0xf6efe0, 0x9a4f2a, 0x22252b, 0xe0b25e, 0xff8fb8, 0x2cc3c8, 0x8a5cff, 0xb8bcc2];
  const manes = [0xe0b84a, 0xff3ea5, 0x16b6c2, 0xf6efe0, 0xe0243a];
  const trims = [GOLD, 0xe0243a, 0x2f86c9, 0x8a3cff];
  const horses = [];
  for (let i = 0; i < 12; i++) {
    const outer = i % 2 === 0, rad = outer ? 4.3 : 3.1, a = (i / 12) * Math.PI * 2, base = outer ? 1.35 : 1.15;
    const pole = rod(v3(Math.sin(a) * rad, 0.85, Math.cos(a) * rad), v3(Math.sin(a) * rad, 4.95, Math.cos(a) * rad), 0.045, 0.045, GOLD, 8);
    spin.add(shadowed(pole, brass));
    const horseMesh = shadowed(horse(coats[i % 8], manes[(i * 3) % 5], trims[i % 4]), paintMat);
    const holder = new THREE.Group();
    holder.position.set(Math.sin(a) * rad, base, Math.cos(a) * rad);
    holder.rotation.y = a + Math.PI / 2 - 0;
    holder.add(horseMesh);
    spin.add(holder);
    horses.push({ holder, base, phase: i * 0.9 });
  }
  // the canopy: a shallow concave roof in red and cream wedges, a scalloped valance, a gold crown
  const prof = [[R + 0.35, 5.6], [R - 0.8, 6.15], [R - 2.0, 6.7], [R - 3.4, 7.3], [R - 4.5, 7.8], [0.5, 8.4], [0, 8.6]];
  const lathe = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 48).toNonIndexed();
  const col = new Float32Array(lathe.attributes.position.count * 3), P = lathe.attributes.position, c = new THREE.Color();
  for (let i = 0; i < P.count; i += 3) {
    const cx = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, cz = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3;
    const wedge = Math.floor(((Math.atan2(cz, cx) + Math.PI) / (Math.PI * 2)) * 16);
    c.set(wedge % 2 ? CREAM : 0xe0243a);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
  }
  lathe.setAttribute('color', new THREE.BufferAttribute(col, 3));
  lathe.deleteAttribute('uv');
  const roof = [lathe];
  const flaps = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, w = (Math.PI * 2 * (R + 0.35)) / 24;
    const sh = new THREE.Shape();
    sh.moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(w / 2, -0.25);
    sh.absarc(0, -0.25, w / 2, 0, Math.PI, true);
    sh.lineTo(-w / 2, 0);
    const flap = paint(new THREE.ShapeGeometry(sh, 6), i % 2 ? RED : CREAM);
    flap.applyMatrix4(new THREE.Matrix4().compose(v3(Math.sin(a) * (R + 0.35), 5.6, Math.cos(a) * (R + 0.35)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, 0)), v3(1, 1, 1)));
    flaps.push(flap);
    roof.push(ball(0.07, GOLD, Math.sin(a) * (R + 0.35), 5.6, Math.cos(a) * (R + 0.35), 1));
  }
  const crown = [cyl(0.55, 0.7, 0.35, GOLD, 0, 8.55, 0, 24), ball(0.45, RED, 0, 9.0, 0, 2), cyl(0.02, 0.12, 0.9, GOLD, 0, 9.6, 0, 8), ball(0.14, GOLD, 0, 10.1, 0, 1)];
  const top = shadowed(flat([...roof, ...crown]), std({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }));
  const valance = shadowed(flat(flaps), clothMat);
  // support columns with bases, banded shafts and capitals; gold ribs up the roof; a moulded fascia
  const frame = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12, x = Math.sin(a) * (R + 0.12), z = Math.cos(a) * (R + 0.12);
    frame.push(cyl(0.085, 0.085, 4.5, GOLD, x, 3.3, z, 12), cyl(0.17, 0.13, 0.28, GOLD, x, 1.05, z, 12), ball(0.12, CREAM, x, 1.3, z, 1), soft(0.3, 0.14, 0.3, 0.04, GOLD, x, 5.5, z, 0, a));
    for (let k = 0; k < 6; k++) frame.push(cyl(0.1, 0.1, 0.07, k % 2 ? CREAM : RED, x, 1.7 + k * 0.7, z, 12));
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    for (let j = 0; j < prof.length - 1; j++) frame.push(rod(v3(Math.sin(a) * prof[j][0], prof[j][1] + 0.03, Math.cos(a) * prof[j][0]), v3(Math.sin(a) * prof[j + 1][0], prof[j + 1][1] + 0.03, Math.cos(a) * prof[j + 1][0]), 0.03, 0.03, GOLD, 5));
  }
  // the rounding board: painted jewel panels in gold frames, each with a gold rosette
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) / 24) * Math.PI * 2, x = Math.sin(a) * (R + 0.16), z = Math.cos(a) * (R + 0.16);
    frame.push(soft(1.32, 0.66, 0.06, 0.03, GOLD, x, 5.14, z, 0, a), soft(1.16, 0.5, 0.08, 0.03, [0xe0243a, 0x12a8b4, 0x8a3cff, 0xff7a12][i % 4], Math.sin(a) * (R + 0.2), 5.14, Math.cos(a) * (R + 0.2), 0, a), ball(0.11, GOLD, Math.sin(a) * (R + 0.26), 5.14, Math.cos(a) * (R + 0.26), 1));
  }
  frame.push(paint(new THREE.TorusGeometry(R + 0.38, 0.06, 8, 72).rotateX(Math.PI / 2).translate(0, 5.5, 0), GOLD), paint(new THREE.TorusGeometry(R + 0.36, 0.045, 8, 72).rotateX(Math.PI / 2).translate(0, 5.72, 0), GOLD));
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; frame.push(ball(0.085, GOLD, Math.sin(a) * (R + 0.42), 5.61, Math.cos(a) * (R + 0.42), 1)); }
  spin.add(shadowed(flat(frame), brass));
  spin.add(top, valance);
  // bulbs under the rim and round the crown
  const bulbs = [];
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; bulbs.push({ x: Math.sin(a) * (R + 0.45), y: 5.4, z: Math.cos(a) * (R + 0.45) }); }
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; bulbs.push({ x: Math.sin(a) * 1.45, y: 5.45, z: Math.cos(a) * 1.45 }, { x: Math.sin(a) * 3.8, y: 6.9 + 0.1, z: Math.cos(a) * 3.8 }); }
  spin.add(instances(new THREE.SphereGeometry(0.055, 8, 6), bulbMat, bulbs, false));
  g.add(spin);
  return { group: g, update: (t) => {
    spin.rotation.y = t * 0.4;
    horses.forEach((h) => { h.holder.position.y = h.base + Math.sin(t * 1.5 + h.phase) * 0.28; });
  } };
}

// ---- the inflatable castle: puffy rounded walls, domed towers, an arched door, a slide ----
function castle() {
  const g = new THREE.Group();
  const p = [];
  // a vivid, saturated candy palette, brighter than the rest of the park on purpose
  const RED = 0xff2d4d, BLUE = 0x1f8fff, GREEN = 0x1fd16a, YELLOW = 0xffd21a, PINK = 0xff48c8, PURPLE = 0x8a3cff, ORANGE = 0xff7a12, CYAN = 0x12dcec, WHITE = 0xfff8ec;
  const RAINBOW = [RED, ORANGE, YELLOW, GREEN, CYAN, BLUE, PURPLE, PINK];
  const W = 10, D = 8;
  // the floor cushion and the walls: stout rounded tubes
  p.push(soft(W, 0.9, D, 0.4, BLUE, 0, 0.45, 0));
  p.push(soft(W - 1.6, 2.5, 1.2, 0.55, RED, 0, 1.9, -D / 2 + 0.7));
  for (const x of [-1, 1]) p.push(soft(1.2, 2.3, D - 2.4, 0.55, GREEN, x * (W / 2 - 0.7), 1.8, 0));
  for (const x of [-1, 1]) p.push(soft(3.1, 1.9, 1.1, 0.5, YELLOW, x * 2.9, 1.7, D / 2 - 0.7));
  // the arch over the door
  const arch = new THREE.TorusGeometry(1.6, 0.4, 14, 28, Math.PI).translate(0, 0, 0);
  arch.applyMatrix4(new THREE.Matrix4().setPosition(0, 1.5, D / 2 - 0.7));
  p.push(paint(arch, PINK), soft(3.4, 1.0, 1.1, 0.4, PINK, 0, 3.4, D / 2 - 0.7));
  // four towers: a fat bulging body, a domed cap in another colour, a flag on top
  for (const [x, z, body, cap] of [[-1, -1, CYAN, PURPLE], [1, -1, ORANGE, BLUE], [-1, 1, PINK, YELLOW], [1, 1, GREEN, RED]]) {
    const cx = x * (W / 2 - 0.4), cz = z * (D / 2 - 0.4);
    const tower = loft([[0.8, 0.8, 0.8], [1.0, 1.0, 1.0], [2.2, 1.08, 1.08], [3.3, 1.0, 1.0], [3.8, 1.04, 1.04], [4.0, 0.9, 0.9]], body, 20);
    const dome = loft([[4.0, 1.0, 1.0], [4.35, 0.95, 0.95], [4.9, 0.72, 0.72], [5.45, 0.4, 0.4], [5.8, 0.12, 0.12], [5.9, 0.02, 0.02]], cap, 20);
    for (const geo of [tower, dome]) geo.translate(cx, 0, cz);
    p.push(tower, dome, rod(v3(cx, 5.8, cz), v3(cx, 6.8, cz), 0.035, 0.035, 0xd9a93a, 6), ball(0.09, 0xe0b040, cx, 6.85, cz, 1));
    // stripe rings round the tower, a polka-dot belt and a scalloped collar under the cap
    [[1.4, WHITE], [2.0, YELLOW], [2.6, WHITE]].forEach(([y, c]) => p.push(paint(new THREE.TorusGeometry(1.08, 0.075, 8, 28).rotateX(Math.PI / 2).translate(cx, y, cz), c)));
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; p.push(ball(0.17, i % 2 ? WHITE : YELLOW, cx + Math.cos(a) * 1.06, 3.2, cz + Math.sin(a) * 1.06, 1)); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.push(ball(0.2, RAINBOW[(i + Math.round(x + z + 4)) % 8], cx + Math.cos(a) * 0.98, 3.95, cz + Math.sin(a) * 0.98, 1)); }
    const flag = new THREE.BufferGeometry().setFromPoints([v3(cx, 6.8, cz), v3(cx, 6.2, cz), v3(cx + 0.9, 6.5, cz + 0.1)]);
    flag.computeVertexNormals();
    p.push(paint(flag, x * z > 0 ? BLUE : GREEN));
  }
  // round battlement bumps along the back and side walls
  for (let i = -3; i <= 3; i++) p.push(orb(0.42, 0.34, 0.42, RAINBOW[(i + 3) % 8], i * 1.15, 3.35, -D / 2 + 0.7));
  for (const x of [-1, 1]) for (let i = -2; i <= 2; i++) p.push(orb(0.4, 0.32, 0.4, RAINBOW[(i + 2 + (x > 0 ? 3 : 0)) % 8], x * (W / 2 - 0.7), 3.1, i * 1.2));
  // a painted door panel at the back: windows
  for (const x of [-2.2, 0, 2.2]) p.push(orb(0.5, 0.65, 0.12, 0xf3ead6, x, 2.1, -D / 2 + 1.35));
  // the slide on the east side: a steep inflated ramp with raised edges
  const slide = [soft(6.4, 0.5, 1.8, 0.24, YELLOW, W / 2 + 3.4, 1.55, 0.4, 0, 0, -0.35)];
  for (const s of [-1, 1]) slide.push(soft(6.3, 0.62, 0.34, 0.16, RED, W / 2 + 3.4, 1.85, 0.4 + s * 0.95, 0, 0, -0.35));
  p.push(...slide);
  // a rainbow of arches over the door, big polka dots on the back wall, and stars on the front blocks
  [[2.0, ORANGE], [2.4, YELLOW], [2.8, GREEN]].forEach(([r, c]) => p.push(paint(new THREE.TorusGeometry(r, 0.26, 12, 32, Math.PI).translate(0, 1.5, D / 2 - 0.7), c)));
  for (let row = 0; row < 2; row++) for (let i = 0; i < 9; i++) p.push(orb(0.2, 0.2, 0.07, RAINBOW[(i + row * 3) % 8], -3.6 + i * 0.9 + (row ? 0.45 : 0), 1.25 + row * 0.55, -D / 2 - 0.62));
  const star = (cx, cy, r, color) => {
    const sh = new THREE.Shape();
    for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + (k / 10) * Math.PI * 2, rr = k % 2 ? r * 0.45 : r; sh[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    const geo = new THREE.ShapeGeometry(sh).translate(0, 0, D / 2 - 0.7 + 0.585);
    return paint(geo, color);
  };
  for (const [mx, c1, c2] of [[-2.9, PURPLE, WHITE], [2.9, RED, YELLOW]]) p.push(orb(0.62, 0.62, 0.07, c1, mx, 1.7, D / 2 - 0.7 + 0.57, 20), orb(0.42, 0.42, 0.09, c2, mx, 1.7, D / 2 - 0.7 + 0.57, 20), orb(0.2, 0.2, 0.1, c1, mx, 1.7, D / 2 - 0.7 + 0.57, 16));
  // candy-striped slide: bands of colour down its length
  for (let k = 0; k < 4; k++) p.push(soft(6.2, 0.05, 0.3, 0.02, [PURPLE, CYAN, PINK, WHITE][k], W / 2 + 3.4, 1.88, 0.4 - 0.65 + k * 0.45, 0, 0, -0.35));
  // stitched seams: every inflatable is sewn from flat panels, and the stitching shows
  const SEAM = 0x233044, NET = 0x18202c, MESH = 0x56657a;
  for (const x of [-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6]) p.push(box(0.05, 2.3, 0.05, SEAM, x, 1.9, -D / 2 - 0.62));
  for (const x of [-1, 1]) for (const z of [-2.2, -1.1, 0, 1.1, 2.2]) p.push(box(0.05, 2.1, 0.05, SEAM, x * (W / 2 + 0.2), 1.8, z));
  // hem where the wall meets the floor tube, and the seam under each tower cap
  p.push(box(W - 1.6, 0.05, 0.05, SEAM, 0, 0.8, -D / 2 - 0.62), box(W - 1.6, 0.05, 0.05, SEAM, 0, 3.1, -D / 2 - 0.62));
  for (const x of [-1, 1]) p.push(box(0.05, 0.05, D - 2.6, SEAM, x * (W / 2 + 0.2), 0.8, 0), box(0.05, 0.05, D - 2.6, SEAM, x * (W / 2 + 0.2), 2.95, 0));
  // mesh safety netting in the upper side walls: a dark panel with a lighter grid of cords
  for (const x of [-1, 1]) {
    const nx = x * (W / 2 + 0.21);
    p.push(box(0.04, 1.0, D - 3.4, NET, nx, 2.3, 0));
    for (let z = -2.2; z <= 2.21; z += 0.24) p.push(box(0.05, 1.02, 0.02, MESH, nx, 2.3, z));
    for (let y = 1.9; y <= 2.71; y += 0.2) p.push(box(0.05, 0.02, D - 3.4, MESH, nx, y, 0));
  }
  // entrance step and the front hem
  p.push(soft(3.6, 0.5, 1.7, 0.22, BLUE, 0, 0.25, D / 2 + 0.85), box(3.4, 0.05, 0.05, SEAM, 0, 0.42, D / 2 + 1.72));
  // anchor points: a webbing strap from a sewn D-ring to a steel stake driven into the ground
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const ax = x * (W / 2 + 0.05), az = z * (D / 2 + 0.05), sx = ax + x * 1.5, sz = az + z * 1.3;
    p.push(rod(v3(ax, 0.55, az), v3(sx, 0.06, sz), 0.035, 0.035, 0xe8b020, 5), paint(new THREE.TorusGeometry(0.1, 0.022, 6, 12).translate(ax, 0.55, az), 0x9aa0a6),
      cyl(0.03, 0.03, 0.4, 0x6a6e74, sx, 0.2, sz, 6), box(0.16, 0.025, 0.05, 0xe8b020, sx, 0.4, sz));
  }
  // blower: motor housing on a skid, with a ribbed hose looping up into the castle's rear wall
  p.push(soft(0.9, 0.62, 0.7, 0.16, 0x3a3f45, 0, 0.36, -D / 2 - 1.9), cyl(0.28, 0.28, 0.16, 0x2b2e33, 0, 0.44, -D / 2 - 1.5, 16, Math.PI / 2), box(1.0, 0.06, 0.8, 0x1d1f23, 0, 0.03, -D / 2 - 1.9));
  const curve = new THREE.CatmullRomCurve3([v3(0, 0.44, -D / 2 - 1.5), v3(0, 0.3, -D / 2 - 1.0), v3(0.2, 0.28, -D / 2 - 0.2), v3(0, 0.6, -D / 2 + 0.05)]);
  p.push(paint(new THREE.TubeGeometry(curve, 24, 0.19, 10), 0x2b2e33));
  for (let i = 1; i < 9; i++) p.push(paint(new THREE.TorusGeometry(0.2, 0.015, 6, 12).rotateX(Math.PI / 2).translate(0.2 * Math.sin(i / 8 * Math.PI) * 0.4, 0.3, -D / 2 - 1.4 + i * 0.16), 0x1a1c20));
  g.add(shadowed(flat(p), vinyl));
  g.position.set(CASTLE.x, 0, CASTLE.z);
  g.rotation.y = -0.4;
  return { group: g };
}

// ---- the court around the castle: a designed place, not a patch of paving ----
// Local coordinates match the castle's (it stands at the origin, entrance toward +z).
function castleCourt() {
  const g = new THREE.Group();
  const stone = [], timber = [], metal = [], cloth = [], mat = [], bulbs = [];
  const X0 = -8.5, X1 = 16.5, Z0 = -7.6, Z1 = 9.4;
  // a safety mat of blue-grey rubber under the inflatable and its slide
  mat.push(soft(12.6, 0.07, 10.6, 0.04, 0x40607f, 0, 0.035, 0.5), soft(7.8, 0.07, 3.4, 0.04, 0x40607f, 8.4, 0.035, 0.6));
  // a granite kerb all round, open at the front where the entrance path comes in
  const kerb = (x0, z0, x1, z1) => stone.push(soft(Math.abs(x1 - x0) + 0.3, 0.2, Math.abs(z1 - z0) + 0.3, 0.05, 0x9b968c, (x0 + x1) / 2, 0.1, (z0 + z1) / 2));
  kerb(X0, Z0, X1, Z0); kerb(X0, Z0, X0, Z1); kerb(X1, Z0, X1, Z1);
  kerb(X0, Z1, -1.6, Z1); kerb(1.6, Z1, X1, Z1);
  // the entrance path: warm terracotta pavers between two lighter bands, running out of the court
  for (let z = 6.9; z < 14; z += 0.6) {
    const t = ((z * 7.3) % 1 + 1) % 1;
    mat.push(box(2.6, 0.05, 0.56, t < 0.5 ? 0xb06a4a : 0xa65e40, 0, 0.025, z), box(0.3, 0.05, 0.56, 0xd9d2c0, -1.5, 0.025, z), box(0.3, 0.05, 0.56, 0xd9d2c0, 1.5, 0.025, z));
  }
  // stone planters at the corners and a long bed along the back, each with its own planting
  const flowers = [[], [], [], [], []], FC = [0xe66fa0, 0xf2c230, 0x8e5ad0, 0xf4f0e6, 0xf08a2a], shrubs = [], tufts = [];
  const planter = (x, z, w, d, seed) => {
    stone.push(soft(w, 0.62, d, 0.08, 0xa8a398, x, 0.31, z), soft(w + 0.18, 0.1, d + 0.18, 0.04, 0xbdb8ac, x, 0.64, z), soft(w - 0.2, 0.05, d - 0.2, 0.02, 0x4a3524, x, 0.66, z));
    const n = Math.round(w * d * 1.6);
    for (let i = 0; i < n; i++) {
      const fx = x + (Math.sin(i * 12.9898 + seed) * 0.5) * (w - 0.5), fz = z + (Math.cos(i * 78.233 + seed) * 0.5) * (d - 0.5);
      if (i % 5 === 4) shrubs.push({ x: fx, y: 0.68, z: fz, ry: i, s: 0.55 });
      else flowers[(i + seed) % 5].push({ x: fx, y: 0.66, z: fz, ry: i * 1.9, s: 0.8 + (i % 3) * 0.12 });
    }
  };
  planter(X0 + 1.3, Z0 + 1.2, 2.2, 2.2, 1); planter(X1 - 1.3, Z0 + 1.2, 2.2, 2.2, 3); planter(X0 + 1.3, Z1 - 1.3, 2.2, 2.0, 7); planter(X1 - 1.3, Z1 - 1.3, 2.2, 2.0, 11);
  planter(5.5, Z0 + 0.8, 8.0, 1.1, 5); planter(-3.0, Z1 - 0.9, 1.8, 1.4, 13); planter(3.0, Z1 - 0.9, 1.8, 1.4, 17); planter(X0 + 0.8, 1.2, 1.2, 4.2, 19); planter(X1 - 0.8, 3.5, 1.2, 4.2, 23);
  for (let i = 0; i < 34; i++) tufts.push({ x: X0 + 0.4 + (i * 0.7) % 24, y: 0.66, z: (i % 2 ? Z0 - 0.5 : Z1 + 0.1), ry: i, s: 0.9 });
  // an attraction board on two posts, a little way in from the entrance
  const sign = canvasTexture(512, 320, (c) => {
    c.fillStyle = '#f6efdf'; c.fillRect(0, 0, 512, 320);
    c.fillStyle = '#d8413a'; c.fillRect(0, 0, 512, 96);
    c.fillStyle = '#fff'; c.font = 'bold 54px system-ui'; c.textAlign = 'center'; c.fillText('BOUNCY CASTLE', 256, 68);
    c.fillStyle = '#233044'; c.font = 'bold 32px system-ui';
    ['Ages 3 – 10', 'Shoes off, please', 'One group at a time', 'Adult must supervise'].forEach((t, i) => c.fillText(t, 256, 150 + i * 46));
    c.strokeStyle = '#233044'; c.lineWidth = 8; c.strokeRect(4, 4, 504, 312);
  }, { repeat: false });
  for (const x of [-1.1, 1.1]) timber.push(box(0.14, 1.9, 0.14, 0x6a4a2c, -4.4 + x, 0.95, 8.7));
  timber.push(box(2.6, 0.12, 0.2, 0x6a4a2c, -4.4, 1.75, 8.68));
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.44), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.5 }));
  board.position.set(-4.4, 1.12, 8.8);
  // park lamps with opal globes, and bunting strung between the two nearest the entrance
  const lampAt = (x, z) => {
    metal.push(cyl(0.14, 0.18, 0.4, 0x2a2f2d, x, 0.2, z, 10), cyl(0.05, 0.08, 3.1, 0x2a2f2d, x, 1.9, z, 8), cyl(0.2, 0.1, 0.12, 0x2a2f2d, x, 3.5, z, 10));
    bulbs.push({ x, y: 3.78, z, s: 1 });
  };
  const lamps = [[-6.8, 8.6], [6.8, 8.6], [-7.6, -6.4], [15.4, -6.4]];
  lamps.forEach(([x, z]) => lampAt(x, z));
  const flagCols = [0xd8413a, 0xf2c230, 0x2f6fd0, 0x2fa85c, 0xe86fa0, 0xff7a2a];
  for (const [[ax, az], [bx, bz]] of [[[-6.8, 8.6], [6.8, 8.6]], [[-7.6, -6.4], [15.4, -6.4]]]) {
    const n = 26;
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = 3.4 - Math.sin(t * Math.PI) * 0.7;
      if (prev) metal.push(rod(v3(prev[0], prev[1], prev[2]), v3(x, y, z), 0.012, 0.012, 0x6a6a6a, 4));
      if (i > 0 && i < n && i % 1 === 0) {
        const fl = new THREE.BufferGeometry().setFromPoints([v3(x - 0.2 * (bx - ax) / Math.abs(bx - ax || 1), y, z), v3(x + 0.2 * (bx - ax) / Math.abs(bx - ax || 1), y, z), v3(x, y - 0.42, z)]);
        fl.computeVertexNormals();
        cloth.push(paint(fl, flagCols[i % flagCols.length]));
      }
      prev = [x, y, z];
    }
  }
  // two benches facing the castle, and a drainage grate by the kerb
  const benchGeo = (x, z, ry) => {
    const p = [];
    for (const dz of [-0.2, -0.07, 0.07, 0.2]) p.push(box(1.7, 0.045, 0.1, 0x9a6a3f, 0, 0.47, dz));
    for (const y of [0.62, 0.76, 0.9]) p.push(box(1.7, 0.11, 0.035, 0x9a6a3f, 0, y, -0.28, 0, -0.12));
    for (const dx of [-0.74, 0.74]) p.push(box(0.07, 0.46, 0.5, 0x3a3d40, dx, 0.23, 0), box(0.07, 0.6, 0.06, 0x3a3d40, dx, 0.75, -0.3, 0, -0.12));
    const m = merge(p.map((q) => (q.index ? q.toNonIndexed() : q)));
    m.rotateY(ry).translate(x, 0, z);
    return m;
  };
  const benchMesh = shadowed(merge([benchGeo(5.2, 8.5, Math.PI), benchGeo(-1.0, -6.5, 0)]), timberMat);
  metal.push(box(0.9, 0.025, 0.34, 0x2a2e31, 7.9, 0.01, 8.8));
  for (let i = 0; i < 7; i++) metal.push(box(0.03, 0.03, 0.34, 0x5c6168, 7.55 + i * 0.12, 0.03, 8.8));
  // a soft contact shadow under the whole inflatable
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(15, 12.5), new THREE.MeshBasicMaterial({
    map: canvasTexture(128, 128, (c) => { const gr = c.createRadialGradient(64, 64, 20, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); }, { repeat: false }),
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.set(4, 0.045, 0.6);
  g.add(shadow, board, benchMesh, shadowed(flat(stone), MAT.stone()), shadowed(flat(timber), timberMat), shadowed(flat(metal), MAT.paintedMetal({ roughness: 0.5 })), shadowed(flat(cloth), clothMat), shadowed(flat(mat), weather(std({ vertexColors: true, roughness: 0.82 }), 'courtmat', { grime: 0.6, mottle: 0.6, rough: 0.15 })));
  g.add(instances(new THREE.SphereGeometry(0.17, 12, 10), bulbMat, bulbs, false));
  flowers.forEach((list, i) => g.add(instances(flowerClump(40 + i, FC[i]), leafMaterial, list, false)));
  g.add(instances(shrub(77, [0x2f7a30, 0x3c8c1e]), leafMaterial, shrubs, false), instances(grassTuft(5), leafMaterial, tufts, false));
  g.add(lightPools(lamps.map(([x, z]) => ({ x, z, r: 6, hy: 3.8, halo: 0.8 })), { power: 0.4, color: 0xffb860 }));
  return g;
}

const torusRing = (c) => paint(new THREE.TorusGeometry(0.11, 0.025, 6, 12).translate(c.x, c.y, c.z), 0xc8cfd4);

// ---- a rubber floor in patched colours behind a timber fence ----
function floorPatch(poly, y, color) {
  const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  return paint(new THREE.ShapeGeometry(shape, 6).rotateX(-Math.PI / 2).translate(0, y, 0), color);
}
const blobAt = (cx, cz, rx, rz, seed, n = 14) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2, r = 1 + 0.12 * Math.sin(3 * a + seed) + 0.07 * Math.sin(5 * a + seed * 1.7);
  return [cx + Math.cos(a) * rx * r, cz + Math.sin(a) * rz * r];
});

// ---- the play fort, swings, springers, seesaw, sandpit ----
function playground() {
  const g = new THREE.Group();
  const wood = [], paintParts = [], cloth = [], rubber = [];
  const moving = [];
  // rubber surfacing: green ground with terracotta and blue patches
  const X0 = -11, X1 = 11, Z0 = -9, Z1 = 9;
  rubber.push(floorPatch([[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]], 0.07, 0x4f8f4a));
  const green = new THREE.Color(0x4f8f4a);
  for (const [cx, cz, rx, rz, seed, n, hex] of [[-3, -1, 6, 4.2, 1.2, 18, 0xc4663f], [6, 3.4, 4.2, 3.4, 2.4, 16, 0x3e78b0], [-6.5, 5.6, 3.2, 2.2, 3.1, 14, 0xe0b24a]]) {
    const c = new THREE.Color(hex);
    rubber.push(floorPatch(blobAt(cx, cz, rx * 1.09, rz * 1.09, seed, n), 0.0725, c.clone().lerp(green, 0.55)), floorPatch(blobAt(cx, cz, rx * 1.04, rz * 1.04, seed, n), 0.074, c.clone().lerp(green, 0.25)), floorPatch(blobAt(cx, cz, rx, rz, seed, n), 0.0755, c));
  }
  // a low rubber kerb holds the surfacing in along every side
  for (const [w, d, x, z] of [[X1 - X0, 0.28, 0, Z0 + 0.14], [X1 - X0, 0.28, 0, Z1 - 0.14], [0.28, Z1 - Z0, X1 - 0.14, 0], [0.28, Z1 - Z0, X0 + 0.14, 0]]) wood.push(soft(w, 0.14, d, 0.05, 0x8a8f94, x, 0.07, z));
  // the fence: posts every 2 m with two rails, a gap for the gate on the west side
  const post = (x, z) => wood.push(soft(0.12, 1.0, 0.12, 0.03, TEAK, x, 0.5, z), cyl(0.0, 0.1, 0.12, 0x8a5a38, x, 1.06, z, 4, 0, 0, Math.PI / 4));
  const rail = (a, b) => { for (const y of [0.45, 0.85]) paintParts.push(rod(v3(a[0], y, a[1]), v3(b[0], y, b[1]), 0.035, 0.035, 0xb98550, 6)); };
  const sides = [[[X0, Z0], [X1, Z0]], [[X1, Z0], [X1, Z1]], [[X1, Z1], [X0, Z1]], [[X0, Z1], [X0, 2]], [[X0, -2], [X0, Z0]]];
  for (const [a, b] of sides) {
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
    for (let i = 0; i <= n; i++) post(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n);
    rail(a, b);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), np = Math.floor(len / 0.2), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    for (let i = 1; i < np; i++) {
      const k = i / np, h = 0.78 + ((i * 7) % 5) * 0.012;
      const px = a[0] + (b[0] - a[0]) * k, pz = a[1] + (b[1] - a[1]) * k;
      wood.push(box(0.07, h, 0.025, 0xc08a52, px, h / 2 + 0.05, pz, ry), cyl(0, 0.05, 0.06, 0xb07a46, px, h + 0.08, pz, 4, 0, 0, ry + Math.PI / 4));
    }
  }
  // gate posts and a worn path of stabilised gravel from the gate to the fort
  for (const z of [-1.2, 1.2]) wood.push(soft(0.2, 1.3, 0.2, 0.05, 0x7a5232, X0, 0.65, z), cyl(0, 0.16, 0.2, 0x6a4628, X0, 1.4, z, 4, 0, 0, Math.PI / 4), soft(0.3, 0.08, 0.3, 0.03, 0x8a8478, X0, 0.04, z));
  rubber.push(floorPatch([[X0 - 1.5, -1.1], [-3, -2.5], [-3, -0.9], [X0 - 1.5, 1.1]], 0.082, 0xc8b690));
  // a litter bin, a bench-side drinking tap and the rules board by the gate
  paintParts.push(cyl(0.3, 0.27, 0.8, 0x2f6a4a, X0 + 3.4, 0.4, 3.6, 14), cyl(0.31, 0.31, 0.06, 0x24523a, X0 + 3.4, 0.82, 3.6, 14));
  wood.push(box(0.1, 1.5, 0.1, 0x6a4a2a, X0 + 2.45, 0.75, -2.4), box(0.1, 1.5, 0.1, 0x6a4a2a, X0 + 3.75, 0.75, -2.4), box(1.4, 0.8, 0.05, 0xeadfc6, X0 + 3.1, 1.35, -2.4));
  paintParts.push(box(1.2, 0.18, 0.02, 0x3a9fc4, X0 + 3.1, 1.62, -2.37), box(0.9, 0.05, 0.02, 0x555555, X0 + 3.1, 1.38, -2.37), box(0.9, 0.05, 0.02, 0x555555, X0 + 3.1, 1.24, -2.37));
  // the play fort: two towers joined by a bridge, a ladder, a rope net, a climbing wall, two slides
  const tower = (cx, cz, h, roofColor) => {
    for (const [dx, dz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) wood.push(soft(0.18, h + 1.6, 0.18, 0.045, TEAK, cx + dx, (h + 1.6) / 2, cz + dz));
    wood.push(soft(2.1, 0.12, 2.1, 0.035, 0xc99a62, cx, h, cz));
    for (const s of [-1, 1]) {
      paintParts.push(soft(2.1, 0.6, 0.1, 0.04, BLUE, cx, h + 0.4, cz + s * 0.95), soft(0.1, 0.6, 2.1, 0.04, YELLOW, cx + s * 0.95, h + 0.4, cz));
    }
    for (const t of [-0.8, -0.4, 0, 0.4, 0.8]) for (const e of [-1, 1]) { wood.push(box(0.04, 0.5, 0.04, 0xe6d9b8, cx + t, h + 0.31, cz + e * 0.95), box(0.04, 0.5, 0.04, 0xe6d9b8, cx + e * 0.95, h + 0.31, cz + t)); }
    const roof = loft([[h + 1.6, 1.6, 1.6], [h + 2.0, 1.2, 1.2], [h + 2.5, 0.65, 0.65], [h + 2.9, 0.08, 0.08]], roofColor, 4).rotateY(Math.PI / 4).translate(cx, 0, cz);
    paintParts.push(roof, soft(3.3, 0.1, 3.3, 0.03, 0x5a3a24, cx, h + 1.6, cz), rod(v3(cx, h + 2.85, cz), v3(cx, h + 3.35, cz), 0.03, 0.01, 0xd9b45a, 5), ball(0.09, 0xd9b45a, cx, h + 3.38, cz, 1));
  };
  tower(-2.5, -3.5, 1.5, RED);
  tower(2.5, -3.5, 2.2, GREEN);
  // a bridge between the towers: planks, rope rails
  for (let i = 0; i < 8; i++) wood.push(box(0.5, 0.06, 1.0, 0xb98550, -1.1 + i * 0.5, 1.8, -3.5, 0));
  for (const z of [-3.95, -3.05]) paintParts.push(rod(v3(-1.5, 2.55, z), v3(1.5, 2.9, z), 0.025, 0.025, 0xe8e0cc, 5), rod(v3(-1.5, 1.85, z), v3(1.5, 2.0, z), 0.02, 0.02, 0xe8e0cc, 5));
  // the climbing wall on the small tower, the net on the tall one, a ladder
  paintParts.push(soft(2.0, 1.7, 0.1, 0.04, 0x4a6f8f, -2.5, 0.8, -2.52, -0.18));
  for (let i = 0; i < 12; i++) paintParts.push(ball(0.09, [RED, YELLOW, GREEN, PINK][i % 4], -3.1 + (i % 4) * 0.4, 0.3 + Math.floor(i / 4) * 0.5, -2.45 + 0.1 * Math.floor(i / 4), 1));
  for (let i = 0; i < 5; i++) wood.push(box(1.2, 0.05, 0.12, TEAK, 2.5, 0.4 + i * 0.4, -2.45 + i * 0.12, 0, -0.5));
  for (let i = 0; i <= 6; i++) paintParts.push(rod(v3(3.7 - 0.4 * 0, 0.2, -4.9 + i * 0.28), v3(3.7, 2.1, -4.9 + i * 0.28), 0.018, 0.018, 0xd8413a, 4));
  // slide 1: a straight tube slide from the tall tower; slide 2: a wavy open slide from the small one
  const tube = [];
  const tubeCurve = new THREE.CatmullRomCurve3([v3(3.4, 2.1, -3.5), v3(4.4, 1.7, -3.5), v3(5.6, 1.1, -3.1), v3(6.8, 0.55, -2.4), v3(7.6, 0.28, -2.4)]);
  paintParts.push(paint(new THREE.TubeGeometry(tubeCurve, 40, 0.5, 14, false), YELLOW));
  const open = new THREE.CatmullRomCurve3([v3(-3.4, 1.55, -3.5), v3(-4.5, 1.2, -3.8), v3(-5.5, 0.8, -4.7), v3(-6.2, 0.4, -5.8), v3(-6.6, 0.12, -6.4)]);
  const pts = open.getPoints(30), slab = [];
  pts.forEach((q, i) => {
    const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    const side = v3(-t.z, 0, t.x).normalize().multiplyScalar(0.45);
    slab.push(q.clone().sub(side), q.clone().add(side));
  });
  const idx = [];
  for (let i = 0; i < pts.length - 1; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const sg = new THREE.BufferGeometry().setFromPoints(slab);
  sg.setIndex(idx);
  sg.computeVertexNormals();
  paintParts.push(paint(sg, BLUE));
  for (const s of [-1, 1]) paintParts.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q, i) => {
    const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    return q.clone().add(v3(-t.z * 0.45 * s, 0.14, t.x * 0.45 * s));
  })), 30, 0.07, 6), RED));
  // swings: an A-frame with two belt seats and a nest swing, all rocking gently
  const sx = 2, sz = 3.6;
  for (const e of [-1, 1]) for (const f of [-1, 1]) paintParts.push(rod(v3(sx + e * 2.4, 0, sz + f * 1.1), v3(sx + e * 2.1, 2.6, sz), 0.07, 0.07, 0xc8cfd4, 6));
  paintParts.push(rod(v3(sx - 2.2, 2.62, sz), v3(sx + 2.2, 2.62, sz), 0.08, 0.08, 0xc8cfd4, 8));
  const swingGroups = [];
  for (const [ox, kind] of [[-1.3, 'belt'], [0.2, 'belt'], [1.5, 'nest']]) {
    const sw = new THREE.Group();
    sw.position.set(sx + ox, 2.58, sz);
    const sp = [];
    const hang = kind === 'nest' ? 1.4 : 1.7;
    for (const s of kind === 'nest' ? [-0.35, 0.35] : [-0.22, 0.22]) sp.push(rod(v3(s, 0, 0), v3(s * (kind === 'nest' ? 1.4 : 1), -hang, 0), 0.012, 0.012, 0x8e969c, 4));
    if (kind === 'nest') sp.push(paint(new THREE.TorusGeometry(0.46, 0.09, 8, 22).rotateX(Math.PI / 2).translate(0, -hang, 0), 0xd8413a), orb(0.36, 0.05, 0.36, 0x3a3f45, 0, -hang, 0, 14));
    else sp.push(soft(0.5, 0.06, 0.2, 0.03, ox < 0 ? RED : BLUE, 0, -hang, 0));
    sw.add(shadowed(flat(sp), paintMat));
    g.add(sw);
    swingGroups.push({ sw, phase: ox });
  }
  // springers: a duck, a turtle and a little bike, each on a coil
  const springer = (x, z, body, ry, kind) => {
    const gr = new THREE.Group();
    gr.position.set(x, 0, z);
    gr.rotation.y = ry;
    const parts = [cyl(0.34, 0.34, 0.04, 0x3a3f45, 0, 0.08, 0, 14)];
    for (let i = 0; i < 7; i++) parts.push(paint(new THREE.TorusGeometry(0.17, 0.028, 6, 16).rotateX(Math.PI / 2 + 0.12).translate(0, 0.2 + i * 0.1, 0), 0xaab2b8));
    parts.push(box(0.5, 0.05, 0.14, 0x2f3338, 0.1, 0.55, 0.3), box(0.5, 0.05, 0.14, 0x2f3338, 0.1, 0.55, -0.3), cyl(0.04, 0.04, 0.5, 0x555a60, 0.12, 1.2, 0.26, 6, Math.PI / 2), cyl(0.04, 0.04, 0.5, 0x555a60, 0.12, 1.2, -0.26, 6, Math.PI / 2));
    if (kind === 'duck') parts.push(orb(0.46, 0.32, 0.3, body, 0, 0.98, 0, 14), orb(0.2, 0.22, 0.2, body, 0.34, 1.32, 0, 12), orb(0.14, 0.05, 0.1, 0xf2a42a, 0.52, 1.3, 0, 8), ball(0.03, 0x222222, 0.46, 1.38, 0.1, 0), ball(0.03, 0x222222, 0.46, 1.38, -0.1, 0), orb(0.2, 0.16, 0.1, body, -0.42, 1.12, 0.22, 8), orb(0.2, 0.16, 0.1, body, -0.42, 1.12, -0.22, 8));
    else if (kind === 'turtle') parts.push(orb(0.5, 0.28, 0.4, body, 0, 0.98, 0, 14), orb(0.2, 0.16, 0.16, 0x7fbf5a, 0.55, 1.05, 0, 10), ...[[-0.3, 0.3], [0.3, 0.3], [-0.3, -0.3], [0.3, -0.3]].map(([a, b]) => orb(0.14, 0.08, 0.12, 0x7fbf5a, a, 0.76, b, 8)));
    else parts.push(orb(0.6, 0.16, 0.18, body, 0, 0.9, 0, 12), orb(0.22, 0.28, 0.2, 0x2f2f33, 0.46, 1.08, 0, 10), rod(v3(0.5, 1.1, 0), v3(0.6, 1.3, 0), 0.03, 0.03, 0xc8cfd4, 5), box(0.7, 0.04, 0.05, 0xc8cfd4, 0.6, 1.32, 0, 0), soft(0.4, 0.1, 0.22, 0.04, 0x2f2f33, -0.2, 1.1, 0));
    gr.add(shadowed(flat(parts), paintMat));
    g.add(gr);
    moving.push({ gr, phase: x });
  };
  springer(-8, 5.5, YELLOW, 0.5, 'duck');
  springer(-6.4, 6.4, GREEN, 0.9, 'turtle');
  springer(-8.4, 3.6, RED, 0.2, 'bike');
  // seesaw
  paintParts.push(soft(3.6, 0.1, 0.4, 0.04, 0xe0a030, 7.3, 0.55, 6.3, 0, 0.3, 0.12), cyl(0.12, 0.2, 0.55, 0x777c82, 7.3, 0.27, 6.3, 10));
  // sandpit with timber edge, sand, a bucket and spade, under a three-point shade sail
  const sand = [-3, 2, 5.6, 6.6];
  wood.push(box(4.4, 0.25, 0.2, 0xb98550, -4.5, 0.15, 7.4), box(4.4, 0.25, 0.2, 0xb98550, -4.5, 0.15, 3.8), box(0.2, 0.25, 3.6, 0xb98550, -6.7, 0.15, 5.6), box(0.2, 0.25, 3.6, 0xb98550, -2.3, 0.15, 5.6));
  void sand;
  paintParts.push(floorPatch([[-6.6, 3.9], [-2.4, 3.9], [-2.4, 7.3], [-6.6, 7.3]], 0.17, 0xe3cfa0), orb(0.7, 0.18, 0.55, 0xd9c18a, -3.6, 0.2, 6.4, 10), cyl(0.12, 0.09, 0.2, RED, -5.5, 0.3, 4.9, 10), box(0.06, 0.02, 0.3, BLUE, -5.0, 0.2, 5.1, 0.7));
  for (const [x, z, h] of [[-6.8, 3.6, 3.3], [-2.2, 3.6, 3.0], [-4.6, 8.3, 3.6]]) wood.push(rod(v3(x, 0, z), v3(x, h, z), 0.07, 0.07, 0x777c82, 8));
  const sailPts = [v3(-6.8, 3.3, 3.6), v3(-2.2, 3.0, 3.6), v3(-4.6, 3.6, 8.3)];
  const NS = 12, grid = [], cen = sailPts[0].clone().add(sailPts[1]).add(sailPts[2]).multiplyScalar(1 / 3);
  for (let i = 0; i <= NS; i++) for (let j = 0; j <= NS - i; j++) {
    const u = i / NS, v = j / NS, w = 1 - u - v;
    const pt = sailPts[0].clone().multiplyScalar(w).addScaledVector(sailPts[1], u).addScaledVector(sailPts[2], v);
    const edge = 1 - Math.min(1, Math.min(u, v, w) * 3.2);
    pt.lerp(cen, 0.1 * edge * edge); // hems pulled in between the corners
    pt.y -= 0.32 * edge * Math.sin((u * 3 + v * 2) * 1.7) ** 2 + 0.16 * (1 - edge); // a belly where the wind has loaded the cloth
    grid.push([i, j, pt]);
  }
  const at = (i, j) => grid.find((q) => q[0] === i && q[1] === j)[2];
  const tris = [];
  for (let i = 0; i < NS; i++) for (let j = 0; j < NS - i; j++) {
    tris.push(at(i, j), at(i + 1, j), at(i, j + 1));
    if (j < NS - i - 1) tris.push(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
  }
  const sail = new THREE.BufferGeometry().setFromPoints(tris);
  sail.computeVertexNormals();
  cloth.push(paint(sail, 0x3a9fc4));
  for (const c of sailPts) paintParts.push(torusRing(c), ball(0.07, 0xc8cfd4, c.x, c.y + 0.12, c.z, 1));
  // balance stumps and benches
  for (let i = 0; i < 6; i++) wood.push(cyl(0.2, 0.22, 0.3 + (i % 3) * 0.12, 0xa07040, 2.5 + i * 0.75, 0.2 + (i % 3) * 0.06, -7.2 + Math.sin(i) * 0.5, 12));
  for (const [x, z, ry] of [[9.5, -4.5, Math.PI / 2], [9.5, 0.5, Math.PI / 2]]) wood.push(box(0.45, 0.06, 1.6, 0xb98550, x, 0.5, z, ry + Math.PI / 2 * 0), box(0.06, 0.45, 1.5, 0x4a4e54, x + 0.3, 0.25, z), box(0.06, 0.45, 1.5, 0x4a4e54, x - 0.3, 0.25, z));
  g.add(shadowed(flat(rubber), weather(std({ vertexColors: true, map: granules, bumpMap: granules, bumpScale: 1.4, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 'rubber', { grime: 0.6, mottle: 0.8, rough: 0.2 })));
  g.add(shadowed(flat(wood), timberMat), shadowed(flat(paintParts), paintMat), shadowed(flat(cloth), clothMat));
  return { group: g, update: (t) => {
    swingGroups.forEach(({ sw, phase }) => { sw.rotation.x = Math.sin(t * 1.6 + phase * 2) * 0.32; });
    moving.forEach(({ gr, phase }) => { gr.rotation.z = Math.sin(t * 2 + phase) * 0.07; });
  } };
}

export function funPark() {
  const g = new THREE.Group();
  // the children's playground (playground()) is not built: no source shows one at this park
  const merry = carousel(), bounce = castle();
  merry.group.position.set(213.1, 0, 239.6); // the red round roof just north of the courts (satellite)
  const court = castleCourt();
  court.position.copy(bounce.group.position);
  court.rotation.y = bounce.group.rotation.y;
  g.add(merry.group, bounce.group, court);
  // night light for the plaza (it was nearly dark): two tall floodlight masts with big warm lamp heads, each lighting a wide pool of paving
  const masts = [[212, 226], [246, 224]];
  const mastGeo = masts.map(([x, z]) => merge([cyl(0.3, 0.42, 0.6, 0x2a2f2d, x, 0.3, z, 12), cyl(0.12, 0.2, 11.4, 0x3a3f3d, x, 6.3, z, 10), box(2.6, 0.18, 0.5, 0x2a2f2d, x, 12.1, z), box(2.2, 0.5, 0.35, 0x2a2f2d, x, 12.45, z)]));
  g.add(shadowed(merge(mastGeo), MAT.paintedMetal({ roughness: 0.5 })));
  g.add(instances(new THREE.SphereGeometry(0.42, 14, 10), bulbMat, masts.flatMap(([x, z]) => [-0.9, 0, 0.9].map((dx) => ({ x: x + dx, y: 11.8, z, s: 1 }))), false));
  g.add(lightPools(masts.map(([x, z]) => ({ x, z, r: 30, hy: 11.8, halo: 3.2 })), { power: 1.0, color: 0xffc98a }));
  g.add(lightPools([{ x: 213.1, z: 239.6, r: 14 }, { x: CASTLE.x, z: CASTLE.z, r: 15 }, { x: 238, z: 238, r: 14 }, { x: 228, z: 225, r: 11 }].map((q) => ({ ...q, halo: 0.01 })), { power: 0.55, color: 0xffd9a8 }));
  return { group: g, update: (t) => { merry.update(t); } };
}
