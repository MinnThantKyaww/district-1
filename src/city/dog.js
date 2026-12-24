// A little dog sitting on the back of the motorbike seat, as seen all over Saigon.
// The fur is one shape (tinted per dog); chest, face and neckerchief keep their own colours.
import * as THREE from 'three';
import { v3, rod, cyl, merge, paint, solid } from './kit.js';
import { orb, soft } from './shape3d.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { dogMoves } from './dogMoves.js';

const FUR = 0xffffff, CREAM = 0xfff4e2, DARK = 0x1c1512, RED = 0xe23b3b;
const fur = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });

// a rounded limb between two points
const limb = (a, b, r0, r1, color) => merge([
  rod(v3(...a), v3(...b), r0, r1, color, 12),
  orb(r0, r0, r0, color, ...a, 12), orb(r1, r1, r1, color, ...b, 12),
].map((g) => (g.index ? g.toNonIndexed() : g)));
const ball = (...args) => orb(...args).toNonIndexed();

// a pointed ear, folded a little at the tip
const ear = (x, color, size, z) => {
  const g = new THREE.ConeGeometry(0.038 * size, 0.1 * size, 12).scale(1, 1, 0.45);
  g.rotateZ(-x * 4.5).rotateX(-0.12).translate(x, 0.545, z);
  return paint(g, color).toNonIndexed();
};

// What the retriever wears on the road, in its own model space (dog.glb: nose +z): a half-shell helmet between the ears with a peak and a chin
// strap, and a padded harness with a grab handle. After photos of dogs on Saigon motorbikes. `shell`: the helmet and harness colour.
export function dogGear(shell = 0xffffff) {
  const BLACK = 0x17181a, SILVER = 0xb9bfc4, list = [];
  const dome = (r, y, z, c, th = 1.5) => paint(new THREE.SphereGeometry(1, 30, 12, 0, Math.PI * 2, 0, th).scale(r * 0.098, r * 0.098, r * 0.122).rotateX(-0.12).translate(0, y, z), c);
  list.push(dome(1, 0.622, 0.322, shell), dome(0.965, 0.619, 0.322, BLACK, 1.62));
  // rubber edge, peak, three air slots, a pale stripe either side
  list.push(paint(new THREE.TorusGeometry(1, 0.055, 8, 36).rotateX(Math.PI / 2).scale(0.098, 0.1, 0.122).rotateX(-0.12).translate(0, 0.629, 0.322), BLACK));
  const peak = new THREE.CylinderGeometry(0.098, 0.105, 0.008, 24, 1, false, -1.15, 2.3).scale(0.95, 1, 0.8).rotateX(0.16).translate(0, 0.64, 0.372); list.push(paint(peak, BLACK));
  for (const x of [-0.034, 0, 0.034]) list.push(soft(0.011, 0.008, 0.07, 0.004, BLACK, x, 0.7165 - Math.abs(x) * 0.12, 0.318, 0.06));
  // chin strap from the shell's edge down each cheek and under the jaw, with a buckle
  const strap = (pts, r, c) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => v3(...p))), 26, r, 6).scale(1, 1, 1), c);
  list.push(strap([[-0.094, 0.62, 0.35], [-0.1, 0.57, 0.375], [-0.075, 0.51, 0.385], [0, 0.486, 0.385], [0.075, 0.51, 0.385], [0.1, 0.57, 0.375], [0.094, 0.62, 0.35]], 0.0055, BLACK), soft(0.02, 0.022, 0.008, 0.003, SILVER, 0.07, 0.505, 0.392));
  // harness: a wide band round the ribs behind the front legs, one round the base of the neck, a saddle pad on top with the handle
  const band = (cy, cz, rx, ry, tilt, w, c) => paint(new THREE.CylinderGeometry(1, 1, w, 40, 1, true).rotateX(Math.PI / 2).scale(rx, ry, 1).rotateX(tilt).translate(0, cy, cz), c);
  list.push(band(0.292, 0.0, 0.153, 0.137, 0.1, 0.05, shell), band(0.292, 0.0, 0.155, 0.139, 0.1, 0.014, BLACK), band(0.375, 0.2, 0.157, 0.15, -0.72, 0.042, shell), band(0.375, 0.2, 0.159, 0.152, -0.72, 0.011, BLACK));
  list.push(soft(0.12, 0.022, 0.19, 0.01, shell, 0, 0.452, 0.045, 0.42), strap([[0, 0.45, -0.03], [0, 0.492, -0.012], [0, 0.522, 0.06], [0, 0.505, 0.105]], 0.009, BLACK), cyl(0.013, 0.013, 0.006, SILVER, 0, 0.3, 0.335, 14, Math.PI / 2 - 0.4));
  return merge(list.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; }));
}

export function dog() {
  // y = 0 is the seat, the dog faces forward (+z)
  const coat = [
    ball(0.105, 0.13, 0.105, FUR, 0, 0.215, 0.005, 24), // back
    ball(0.094, 0.11, 0.092, FUR, 0, 0.285, 0.05, 24), // chest
    limb([0, 0.31, 0.06], [0, 0.41, 0.095], 0.062, 0.055, FUR), // neck
    ball(0.098, 0.09, 0.09, FUR, 0, 0.455, 0.108, 28), // head
    ball(0.048, 0.036, 0.062, FUR, 0, 0.44, 0.185, 18), // top of the muzzle
    ear(-0.062, FUR, 1, 0.09), ear(0.062, FUR, 1, 0.09),
    // curled tail
    limb([0, 0.11, -0.09], [0, 0.2, -0.165], 0.034, 0.03, FUR),
    limb([0, 0.2, -0.165], [0.012, 0.29, -0.14], 0.03, 0.022, FUR),
  ];
  const marks = [
    ball(0.062, 0.095, 0.045, CREAM, 0, 0.255, 0.108, 18), // chest bib
    ball(0.038, 0.026, 0.05, CREAM, 0, 0.418, 0.188, 18), // chin and muzzle
    ball(0.019, 0.015, 0.015, DARK, 0, 0.447, 0.247, 14), // nose
    ball(0.014, 0.006, 0.026, 0xf0788c, 0, 0.397, 0.216, 10), // tongue
    ear(-0.062, 0xe9a9a2, 0.62, 0.103), ear(0.062, 0xe9a9a2, 0.62, 0.103),
    ball(0.012, 0.021, 0.012, CREAM, 0.012, 0.31, -0.14, 10), // tail tip
  ];
  for (const x of [-1, 1]) {
    coat.push(
      ball(0.062, 0.085, 0.095, FUR, x * 0.082, 0.09, -0.012, 20), // haunch
      limb([x * 0.1, 0.045, 0.01], [x * 0.102, 0.022, 0.095], 0.032, 0.024, FUR), // hind foot
      limb([x * 0.052, 0.255, 0.1], [x * 0.052, 0.035, 0.14], 0.032, 0.023, FUR), // front leg
    );
    marks.push(
      ball(0.028, 0.021, 0.04, CREAM, x * 0.052, 0.022, 0.158, 14), // paws
      ball(0.026, 0.019, 0.034, CREAM, x * 0.102, 0.022, 0.11, 14),
      ball(0.015, 0.017, 0.01, DARK, x * 0.038, 0.475, 0.188, 14), // eyes
      ball(0.004, 0.004, 0.003, 0xffffff, x * 0.034, 0.481, 0.198, 8),
    );
  }
  // red neckerchief
  const band = new THREE.TorusGeometry(0.061, 0.012, 10, 28).rotateX(Math.PI / 2 + 0.3).translate(0, 0.368, 0.078);
  const tip = new THREE.ConeGeometry(0.045, 0.08, 4).scale(1, 1, 0.3).rotateZ(Math.PI).rotateX(-0.35).translate(0, 0.325, 0.152);
  marks.push(paint(band, RED).toNonIndexed(), paint(tip, RED).toNonIndexed());
  // a padded seat cushion for the dog, stitched across, with a paler piping
  const towel = [soft(0.29, 0.05, 0.6, 0.022, 0x274a66, 0, -0.012, -0.03).toNonIndexed(), soft(0.3, 0.012, 0.61, 0.006, 0xe9dfc8, 0, -0.012, -0.03).toNonIndexed()];
  for (const z of [-0.13, 0.07]) towel.push(soft(0.262, 0.006, 0.008, 0.003, 0x1c3850, 0, 0.0135, z).toNonIndexed());

  // set it on the rear of the seat
  const place = (parts) => merge(parts.map((g) => (g.index ? g.toNonIndexed() : g))).scale(1.12, 1.12, 1.12).translate(0, 0.903, -0.62);
  const parts = [{ geo: place(coat), mat: fur, tinted: true }, { geo: place(marks), mat: solid }, { geo: place(towel), mat: solid }];
  // the realistic retriever that also rides behind you (dog.glb, CC0) takes the first part's place once it has loaded, and its helmet and harness the second's;
  // if the file is missing the little dog above stays
  const at = { scale: 0.9, pos: [0, 0.915, -0.735] };   // big, close behind the rider, as in the photos
  parts.real = new GLTFLoader().loadAsync('/models/dog.glb').then(({ scene }) => {
    let found; scene.updateMatrixWorld(true); scene.traverse((o) => { if (o.isMesh) found = o; });
    const geo = found.geometry.clone().applyMatrix4(found.matrixWorld).scale(at.scale, at.scale, at.scale).translate(...at.pos), moves = dogMoves(found.material, at);
    parts.tick = (t) => moves.update(t, { go: 0.7 });
    const gear = dogGear().scale(at.scale, at.scale, at.scale).translate(...at.pos);
    return { geo, mat: moves.material, gear, gearMat: moves.dress(solid) };
  }).catch(() => null);
  return parts;
}
