// Parked scooters that look parked by different people: each leans a little on its side stand, sits at its own angle,
// some carry a helmet on the seat, a shopping bag on the handlebar or a top box on the carrier, and the bays are painted.
import * as THREE from 'three';
import { headlight, taillight } from './cars.js';
import { v3, box, cyl, rod, merge, solid, farCopy } from './kit.js';
import { soft, orb } from './shape3d.js';
import { helmetShell, helmetTrim, helmetPeak } from './helmet.js';

const UP = v3(0, 1, 0), FWD = v3(0, 0, 1);
const WHITE = 0xffffff;

const helmet = () => merge([helmetShell(), helmetTrim(0x2a2b2e), helmetPeak()]).translate(0, -0.605, -0.36);
function bag() {
  return merge([orb(0.075, 0.11, 0.06, 0xe9eef0, -0.32, 0.9, 0.44, 10), rod(v3(-0.3, 1.0, 0.45), v3(-0.285, 1.07, 0.43), 0.008, 0.008, 0xe9eef0, 4), orb(0.04, 0.04, 0.03, 0xd8352b, -0.33, 0.93, 0.47, 8)]);
}
function topBox() {
  return merge([
    box(0.4, 0.04, 0.5, 0x4a4d52, 0, 0.9, -0.88), rod(v3(-0.17, 0.82, -0.62), v3(-0.17, 0.9, -0.86), 0.012, 0.012, 0x4a4d52, 5), rod(v3(0.17, 0.82, -0.62), v3(0.17, 0.9, -0.86), 0.012, 0.012, 0x4a4d52, 5),
    soft(0.36, 0.26, 0.36, 0.045, WHITE, 0, 1.05, -0.9), soft(0.37, 0.05, 0.37, 0.03, 0x25272b, 0, 1.19, -0.9), box(0.06, 0.03, 0.01, 0xd9d9d9, 0, 1.08, -0.72),
  ]);
}
const ADD = [{ make: helmet, share: 0.38, tint: [0xf4f2ec, 0xd8352b, 0x2462a8, 0x25262a, 0xf2b630, 0x2f8f6a] }, { make: bag, share: 0.22 }, { make: topBox, share: 0.13, tint: [0xd8352b, 0xf1efe8, 0x2f8f6a, 0xe8a229] }];

// bike = motorbike() parts [{ geo, mat, tinted }], spots = [{ x, y, z, ry, base, still }]
// a parked bike has its lights off: the same lenses, but not the shared lamp materials that light up for traffic at night
const OFF = new Map([[headlight, new THREE.MeshStandardMaterial({ color: 0xdfe5ea, roughness: 0.08, metalness: 0.4 })], [taillight, new THREE.MeshStandardMaterial({ color: 0x9c1a14, roughness: 0.2 })]]);
export function parkedBikes(bike, spots, colors, random) {
  const group = new THREE.Group();
  if (Array.isArray(bike[0])) {   // several kinds: the bikes are dealt out along the row; a sleeper's bike (still) stays the last kind, the Vespa he was posed on
    const n = bike.length, deal = bike.map(() => []);
    spots.forEach((s, i) => deal[s.still ? n - 1 : (i * 2 + (i % 5 === 0 ? 1 : 0)) % n].push(s));
    deal.forEach((mine, k) => mine.length && group.add(parkedBikes(bike[k], mine, colors, random)));
    return group;
  }
  group.userData.noStill = true;   // left out of the glass towers' reflections (look.js)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const placed = spots.map((s) => {
    const lean = s.still ? 0 : -random.range(0.07, 0.13);
    const yaw = s.ry + (s.still ? 0 : random.range(-0.16, 0.16));
    const size = s.still ? 1 : random.range(0.97, 1.03);
    q.setFromEuler(e.set(0, yaw, 0, 'YXZ')).multiply(new THREE.Quaternion().setFromAxisAngle(FWD, lean));
    return { matrix: new THREE.Matrix4().compose(v3(s.x, s.y, s.z), q.clone(), v3(size, size, size)), color: random.pick(colors), roll: random() };
  });
  for (const { geo, mat: worn, tinted } of bike) {
    const mat = OFF.get(worn) ?? worn;
    const im = new THREE.InstancedMesh(geo, mat, placed.length);
    const c = new THREE.Color();
    placed.forEach((p, i) => { im.setMatrixAt(i, p.matrix); if (tinted) im.setColorAt(i, c.set(p.color)); });
    im.castShadow = true; im.receiveShadow = true;
    if (mat.userData?.depth) im.customDepthMaterial = mat.userData.depth;
    group.add(farCopy(im, 0.2));
  }
  // things left on the bikes: each bike takes at most one
  let from = 0;
  for (const a of ADD) {
    const mine = placed.filter((p) => !p.taken && p.roll >= from && p.roll < from + a.share);
    from += a.share;
    if (!mine.length) continue;
    const im = new THREE.InstancedMesh(a.make(), solid, mine.length);
    const c = new THREE.Color();
    mine.forEach((p, i) => { im.setMatrixAt(i, p.matrix); im.setColorAt(i, c.set(a.tint ? a.tint[(i * 5 + 1) % a.tint.length] : WHITE)); });
    im.castShadow = true;
    group.add(im);
  }
  // painted bays: a white line between neighbours and one across the back
  const lines = [];
  for (const s of spots) {
    if (s.single) continue;
    const cb = Math.cos(s.base ?? 0), sb = Math.sin(s.base ?? 0);
    for (const side of [-0.575, 0.575]) lines.push(box(0.07, 0.012, 1.9, 0xf2f0e8, s.x + cb * side + sb * 0.0 + sb * -0.2, s.y + 0.012, s.z - sb * side + cb * -0.2, s.base ?? 0));
  }
  group.add(new THREE.Mesh(merge(lines), solid));
  return group;
}
