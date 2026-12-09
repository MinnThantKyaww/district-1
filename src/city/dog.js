// A little dog sitting on the back of the motorbike seat, as seen all over Saigon.
// The fur is one shape (tinted per dog); chest, face and neckerchief keep their own colours.
import * as THREE from 'three';
import { v3, rod, merge, paint, solid } from './kit.js';
import { orb, soft } from './shape3d.js';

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
  // a folded towel for the dog to sit on
  marks.push(soft(0.27, 0.03, 0.3, 0.014, 0x5fb4d8, 0, -0.008, 0.01).toNonIndexed());

  // set it on the rear of the seat
  const place = (parts) => merge(parts.map((g) => (g.index ? g.toNonIndexed() : g))).scale(1.12, 1.12, 1.12).translate(0, 0.903, -0.62);
  return [{ geo: place(coat), mat: fur, tinted: true }, { geo: place(marks), mat: solid }];
}
