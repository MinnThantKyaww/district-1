// The sporty underbone motorbike from the reference picture: grey and black
// bodywork, red-lined wheels, disc brake, mirrors, chrome fork and grab rail.
// Same seat and handlebar places as the small bike, so riders fit both.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, box, cyl, rod, paint, solid } from './kit.js';
import { soft, orb, profile, hull } from './shape3d.js';

const GREY = 0x626872, BLACK = 0x17181b, RUBBER = 0x141416, CHROME = 0xd3d8de, ALLOY = 0x2b2d31, RED = 0xd1261e;
const gloss = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.5, clearcoat: 1, clearcoatRoughness: 0.08 });
const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.9 });
const lens = new THREE.MeshStandardMaterial({ color: 0xeef6ff, roughness: 0.05, metalness: 0.7, emissive: 0x555a60 });

const ring = (r, tube, color, x, y, z, seg = 40, around = 8) => paint(new THREE.TorusGeometry(r, tube, around, seg).rotateY(Math.PI / 2).translate(x, y, z), color);
const tube = (points, radius, color, seg = 20, around = 6) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => v3(...p))), seg, radius, around), color);
// a thin curved shell over a wheel, between two angles (0 = forward)
const fender = (z, radius, from, to, width, color) => {
  const points = [];
  for (let i = 0; i <= 16; i++) {
    const a = from + ((to - from) * i) / 16;
    points.push([radius * Math.cos(a) + z, 0.305 + radius * Math.sin(a)]);
  }
  for (let i = 16; i >= 0; i--) {
    const a = from + ((to - from) * i) / 16;
    points.push([(radius - 0.025) * Math.cos(a) + z, 0.305 + (radius - 0.025) * Math.sin(a)]);
  }
  return profile(points, width, color, 0.015);
};

// tinted: the grey panels turn into paint that each bike can colour its own way
const enamel = new THREE.MeshPhysicalMaterial({ roughness: 0.3, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08, vertexColors: true });

export function grabBike(tinted = false) {
  const PANEL = tinted ? 0xffffff : GREY;
  const body = [
    fender(0.65, 0.37, 0.35, 2.65, 0.13, BLACK),
    // front face and leg shield, moulded as one piece
    hull([[0.18, 0.36, 0.6, 0.075, 2.6], [0.3, 0.4, 0.88, 0.15, 3.2], [0.42, 0.61, 0.99, 0.165, 2.8], [0.52, 0.74, 1.0, 0.135, 2.4], [0.61, 0.85, 0.95, 0.05, 2]], PANEL),
    // headlight cowl on the handlebar
    hull([[0.35, 1.0, 1.09, 0.07], [0.45, 0.98, 1.135, 0.125, 2.6], [0.58, 0.985, 1.115, 0.11, 2.4], [0.665, 1.015, 1.075, 0.055, 2]], BLACK),
    // side panels sweeping back to a pointed tail
    hull([[0.08, 0.38, 0.46, 0.05], [-0.08, 0.4, 0.68, 0.115, 3.2], [-0.3, 0.5, 0.8, 0.14, 3.2], [-0.56, 0.63, 0.83, 0.137, 3], [-0.82, 0.71, 0.86, 0.11, 2.6], [-1.0, 0.8, 0.925, 0.065, 2.2], [-1.1, 0.9, 0.935, 0.012, 2]], PANEL),
    hull([[0.3, 0.32, 0.44, 0.045], [0.16, 0.28, 0.6, 0.1, 3], [-0.12, 0.3, 0.63, 0.102, 3], [-0.28, 0.38, 0.5, 0.05]], BLACK),
    hull([[-0.64, 0.66, 0.74, 0.045], [-0.84, 0.66, 0.82, 0.075, 2.8], [-1.02, 0.66, 0.8, 0.055, 2.4], [-1.1, 0.7, 0.76, 0.015, 2]], BLACK),
  ];
  const trim = [
    // the long two-step saddle with its stitched seam
    hull([[0.02, 0.8, 0.85, 0.05, 2.4], [-0.12, 0.79, 0.875, 0.112, 3], [-0.38, 0.79, 0.862, 0.118, 3], [-0.54, 0.8, 0.895, 0.115, 3], [-0.76, 0.835, 0.91, 0.098, 2.8], [-0.87, 0.865, 0.9, 0.035, 2]], BLACK),
    ...[-1, 1].map((s) => tube([[s * 0.095, 0.862, -0.08], [s * 0.112, 0.852, -0.34], [s * 0.108, 0.88, -0.56], [s * 0.088, 0.896, -0.76]], 0.004, 0x8a8d92)),
    soft(0.22, 0.2, 0.3, 0.06, ALLOY, 0, 0.34, -0.03), // engine
    soft(0.03, 0.17, 0.22, 0.015, 0x3a3d43, 0.13, 0.33, -0.04), soft(0.03, 0.17, 0.22, 0.015, 0x3a3d43, -0.13, 0.33, -0.04),
    box(0.46, 0.035, 0.05, BLACK, 0, 0.3, 0.06),
    // side stand, gear lever and the dials behind the bars
    rod(v3(0.09, 0.26, -0.16), v3(0.2, 0.03, -0.27), 0.013, 0.012, ALLOY, 8), box(0.07, 0.012, 0.09, ALLOY, 0.205, 0.022, -0.275),
    rod(v3(0.12, 0.3, 0.02), v3(0.19, 0.29, 0.19), 0.009, 0.009, ALLOY, 6),
    cyl(0.055, 0.06, 0.03, BLACK, 0, 1.135, 0.45, 20, -0.5), cyl(0.045, 0.045, 0.006, 0xdfe9f2, 0, 1.15, 0.442, 20, -0.5), box(0.004, 0.003, 0.036, RED, 0.008, 1.156, 0.44, 0.5, -0.5),
    box(0.19, 0.12, 0.015, 0xf4f4f0, 0, 0.6, -1.12, 0, -0.25), box(0.12, 0.022, 0.006, BLACK, 0, 0.615, -1.132, 0, -0.25),
    rod(v3(0, 0.68, -1.04), v3(0, 0.62, -1.11), 0.022, 0.018, BLACK, 8),
    soft(0.11, 0.05, 0.05, 0.02, RED, 0, 0.86, -1.07), soft(0.06, 0.035, 0.06, 0.015, 0xffa428, 0.11, 0.78, -1.05), soft(0.06, 0.035, 0.06, 0.015, 0xffa428, -0.11, 0.78, -1.05),
  ];
  const shine = [];
  for (let i = 0; i < 9; i++) trim.push(box(0.25, 0.008, 0.17, 0x55595f, 0, 0.45 + i * 0.016, 0.05 - i * 0.004));

  for (const z of [0.65, -0.6]) {
    trim.push(ring(0.252, 0.05, RUBBER, 0, 0.305, z, 48, 10), ring(0.205, 0.016, ALLOY, 0, 0.305, z, 40, 5));
    for (const s of [-0.024, 0.024]) trim.push(ring(0.2, 0.004, RED, s, 0.305, z, 40, 3));
    for (let i = 0; i < 24; i++) { // tread blocks
      const a = (i / 24) * Math.PI * 2;
      trim.push(box(0.07, 0.008, 0.022, 0x26272a, 0, 0.305 + Math.cos(a) * 0.299, z + Math.sin(a) * 0.299, 0, a));
    }
    for (let i = 0; i < 5; i++) { // split spokes
      for (const twist of [-0.13, 0.13]) {
        const a = (i / 5) * Math.PI * 2, b = a + twist;
        trim.push(rod(v3(0, 0.305 + Math.cos(a) * 0.045, z + Math.sin(a) * 0.045), v3(0, 0.305 + Math.cos(b) * 0.2, z + Math.sin(b) * 0.2), 0.011, 0.008, ALLOY, 8));
      }
    }
    shine.push(cyl(0.05, 0.05, 0.14, CHROME, 0, 0.305, z, 14, 0, Math.PI / 2));
    // brake disc with its holes
    shine.push(paint(new THREE.RingGeometry(0.075, 0.135, 28).rotateY(Math.PI / 2).translate(0.062, 0.305, z), 0xaab0b6));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      trim.push(cyl(0.01, 0.01, 0.006, BLACK, 0.065, 0.305 + Math.cos(a) * 0.108, z + Math.sin(a) * 0.108, 6, 0, Math.PI / 2));
    }
  }
  trim.push(soft(0.045, 0.1, 0.06, 0.015, 0xd9a21c, 0.075, 0.37, 0.54)); // brake caliper

  for (const x of [-0.085, 0.085]) {
    shine.push(rod(v3(x, 0.31, 0.65), v3(x, 0.62, 0.56), 0.022, 0.022, CHROME, 12));
    trim.push(rod(v3(x, 0.6, 0.566), v3(x, 0.96, 0.465), 0.032, 0.032, BLACK, 12));
    // rear shock with its coil
    shine.push(rod(v3(x * 1.5, 0.34, -0.6), v3(x * 1.35, 0.74, -0.74), 0.014, 0.014, CHROME, 14));
    const coil = [];
    for (let i = 0; i <= 88; i++) {
      const k = i / 88, a = k * Math.PI * 2 * 11;
      coil.push([x * (1.5 - 0.15 * k) + Math.cos(a) * 0.028, 0.43 + 0.24 * k + Math.sin(a) * 0.009, -0.632 - 0.084 * k + Math.sin(a) * 0.028]);
    }
    shine.push(tube(coil, 0.0055, CHROME, 132, 4));
    trim.push(rod(v3(x * 1.2, 0.36, -0.02), v3(x * 1.4, 0.31, -0.6), 0.027, 0.022, ALLOY, 10)); // swing arm
  }
  // exhaust on the right-hand side, chain on the left
  shine.push(tube([[-0.08, 0.26, 0.1], [-0.13, 0.2, -0.12], [-0.16, 0.27, -0.36]], 0.022, CHROME));
  trim.push(rod(v3(-0.165, 0.28, -0.36), v3(-0.175, 0.4, -0.92), 0.052, 0.06, BLACK, 16));
  shine.push(rod(v3(-0.176, 0.402, -0.92), v3(-0.178, 0.41, -0.95), 0.045, 0.04, CHROME, 16), soft(0.015, 0.05, 0.3, 0.006, CHROME, -0.228, 0.36, -0.62, -0.2));
  for (const y of [0.36, 0.25]) trim.push(rod(v3(0.095, y, -0.02), v3(0.095, 0.305 + (y - 0.305) * 1.3, -0.6), 0.008, 0.008, 0x4a4d52, 8));
  shine.push(ring(0.075, 0.008, 0x8a9096, 0.095, 0.305, -0.6, 24, 4));

  // handlebar, grips, levers and mirrors
  shine.push(rod(v3(-0.24, 1.07, 0.43), v3(0.24, 1.07, 0.43), 0.016, 0.016, CHROME, 16));
  for (const s of [-1, 1]) {
    trim.push(rod(v3(s * 0.23, 1.07, 0.43), v3(s * 0.35, 1.065, 0.42), 0.027, 0.027, BLACK, 12));
    trim.push(rod(v3(s * 0.2, 1.07, 0.47), v3(s * 0.34, 1.055, 0.485), 0.007, 0.006, BLACK, 8));
    trim.push(tube([[s * 0.17, 1.09, 0.45], [s * 0.26, 1.17, 0.46], [s * 0.31, 1.25, 0.43]], 0.009, BLACK));
    trim.push(orb(0.06, 0.04, 0.022, BLACK, s * 0.33, 1.27, 0.425, 14));
    shine.push(orb(0.05, 0.031, 0.006, 0xbfd4e4, s * 0.33, 1.27, 0.405, 14));
    trim.push(soft(0.05, 0.03, 0.07, 0.012, 0xffa428, s * 0.16, 0.93, 0.56));
    // grab rail round the tail
    shine.push(tube([[s * 0.115, 0.86, -0.5], [s * 0.14, 0.93, -0.78], [s * 0.1, 0.97, -0.98], [0, 0.985, -1.04]], 0.017, CHROME));
    // painted stripes along the side
    trim.push(tube([[s * 0.13, 0.63, -0.2], [s * 0.14, 0.72, -0.45], [s * 0.128, 0.79, -0.68], [s * 0.098, 0.85, -0.9]], 0.009, 0xe8a21c));
    trim.push(tube([[s * 0.132, 0.595, -0.22], [s * 0.141, 0.685, -0.46], [s * 0.126, 0.755, -0.68]], 0.005, 0xf2f2f2));
    trim.push(tube([[s * 0.145, 0.62, 0.31], [s * 0.168, 0.8, 0.4], [s * 0.15, 0.9, 0.48]], 0.008, RED));
    shine.push(rod(v3(s * 0.12, 0.3, -0.34), v3(s * 0.19, 0.3, -0.34), 0.014, 0.014, CHROME, 8));
    trim.push(rod(v3(s * 0.14, 0.34, -0.3), v3(s * 0.2, 0.31, -0.3), 0.018, 0.018, BLACK, 10));
  }
  const light = mergeGeometries([
    new THREE.SphereGeometry(1, 18, 10).scale(0.075, 0.045, 0.03).translate(0, 1.045, 0.665),
    ...[-0.09, 0.09].map((x) => new THREE.SphereGeometry(1, 12, 8).scale(0.04, 0.025, 0.03).rotateZ(x * 3).translate(x, 0.93, 0.6)),
  ]);
  // the second and fourth pieces of the body are the panels
  const panels = [body[1], body[3]], black = body.filter((g) => !panels.includes(g));
  return [
    ...(tinted ? [{ geo: mergeGeometries(panels), mat: enamel, tinted: true }, { geo: mergeGeometries(black), mat: gloss }] : [{ geo: mergeGeometries(body), mat: gloss }]),
    { geo: mergeGeometries(trim), mat: solid },
    { geo: mergeGeometries(shine), mat: metal }, { geo: light, mat: lens },
  ];
}
