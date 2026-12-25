// A Vespa-style scooter for the Play bike, from photos of a modern Vespa (side, front three-quarter, rear three-quarter and a
// classic 150 Sprint). Guesses: every dimension is an estimate and no brand lettering is used.
// What the photos show: one rounded pressed-steel shell, a leg shield that sweeps up into the handlebar cowl with a round
// headlamp, a flat step-through floor, a big smooth rear cowl running up to a long flat seat, a small rounded fender on a
// one-sided fork, small chunky wheels and a low silver muffler on the right.
// Same layout as motorbike() in vehicles.js: z+ is forward, the wheels sit at MOTORBIKE_WHEELS (z 0.65 and -0.6, y 0.305),
// and it returns { geo, mat, tinted } parts, so player.js can swap it in.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { v3, box, cyl, rod, merge, solid, paint, lighterGeometry } from './kit.js';
import { soft, orb, hull } from './shape3d.js';
import { gloss, metal, headlight, taillight } from './cars.js';

const W = 0xffffff;                                   // the painted shell: tinted per bike
const DARK = 0x1d1f23, TRIM = 0x34373d, CHROME = 0xc9ced4, SEAT = 0x2a2522, LAMP = 0xfff6d0, RED = 0xd8342a, AMBER = 0xffa428;

export function vespa() {
  // the small front fender on the one-sided fork: a wide arc over the top of the front tyre
  const fender = paint(new THREE.TorusGeometry(0.345, 0.06, 8, 16, 2.3).rotateZ(0.42).rotateY(-Math.PI / 2).scale(1.75, 1, 1).translate(0, 0.305, 0.65), W);

  const painted = [
    fender,
    // leg shield: a slanted plate from the floor up to the handlebar cowl
    hull([[0.06, 0.28, 0.5, 0.18, 3.4], [0.2, 0.44, 0.68, 0.21, 3.6], [0.32, 0.64, 0.88, 0.225, 3.6], [0.46, 0.86, 1.08, 0.21, 3.2], [0.58, 1.0, 1.15, 0.13, 2.6]], W, 22, 3),
    // handlebar cowl: a round "head" on top of it; the headlamp sits on its front face
    hull([[0.31, 1.07, 1.17, 0.075, 2.4], [0.38, 1.04, 1.21, 0.125, 2.3], [0.5, 1.01, 1.235, 0.138, 2.2], [0.62, 1.015, 1.23, 0.122, 2.1], [0.655, 1.025, 1.22, 0.108, 2]], W, 24, 3),
    // the headset flares out to each grip, and a small peak sits over the lamp
    ...[-1, 1].map((s) => rod(v3(s * 0.06, 1.125, 0.45), v3(s * 0.245, 1.13, 0.42), 0.062, 0.031, W, 14)),
    // the floor, and the tunnel that joins it to the rear body
    soft(0.5, 0.08, 0.6, 0.035, W, 0, 0.3, -0.04),
    // rear cowl: one smooth mass from the floor to the tail, full across the engine
    hull([[-0.08, 0.32, 0.62, 0.17, 2.6], [-0.24, 0.3, 0.8, 0.23, 2.4], [-0.5, 0.28, 0.88, 0.27, 2.2], [-0.8, 0.34, 0.92, 0.26, 2.2], [-1.0, 0.5, 0.9, 0.2, 2.1], [-1.14, 0.66, 0.84, 0.1, 2]], W, 28, 3),
  ];

  const lowSilver = 0xaeb4bb;
  const trim = [
    // dark rubber floor mat and chrome strips on its edges
    soft(0.36, 0.02, 0.5, 0.01, DARK, 0, 0.345, -0.04),
    ...[-1, 1].map((s) => rod(v3(s * 0.245, 0.315, 0.2), v3(s * 0.245, 0.315, -0.28), 0.012, 0.012, CHROME, 8)),
    // a chrome line down each side of the rear body, and a thin chrome edge round the leg shield
    ...[-1, 1].map((s) => rod(v3(s * 0.262, 0.52, -0.2), v3(s * 0.285, 0.56, -0.82), 0.009, 0.009, CHROME, 6)),
    ...[-1, 1].map((s) => rod(v3(s * 0.2, 0.34, 0.2), v3(s * 0.21, 0.86, 0.5), 0.008, 0.008, CHROME, 6)),
    // the long flat dual seat
    hull([[0.0, 0.8, 0.88, 0.1, 2.3], [-0.14, 0.8, 0.93, 0.17, 2.6], [-0.45, 0.84, 0.97, 0.2, 2.6], [-0.8, 0.88, 1.01, 0.195, 2.6], [-1.02, 0.9, 1.0, 0.1, 2.2]], SEAT, 22, 3),
    // one-sided front fork: a single arm on the left, a big hub with a drum, and a short spring
    rod(v3(-0.1, 0.31, 0.65), v3(-0.07, 1.0, 0.5), 0.034, 0.03, CHROME, 10),
    cyl(0.078, 0.07, 0.06, 0x8b9197, -0.05, 0.305, 0.65, 16, 0, Math.PI / 2),
    cyl(0.03, 0.03, 0.34, 0x9aa0a6, -0.15, 0.62, 0.6, 8, -0.2),
    // handlebar, grips, levers and mirrors
    box(0.62, 0.035, 0.035, TRIM, 0, 1.13, 0.42), ...[-0.31, 0.31].map((x) => cyl(0.027, 0.027, 0.13, DARK, x, 1.13, 0.42, 8, 0, Math.PI / 2)),
    ...[-0.25, 0.25].flatMap((x) => [rod(v3(x * 0.8, 1.15, 0.41), v3(x * 1.25, 1.31, 0.38), 0.008, 0.008, CHROME), orb(0.056, 0.042, 0.014, TRIM, x * 1.27, 1.335, 0.38, 16), orb(0.049, 0.036, 0.004, 0xb9cbd8, x * 1.27, 1.335, 0.367, 16)]),
    // a small dark dash on the cowl, and three vent slats on the leg shield
    orb(0.07, 0.018, 0.05, DARK, 0, 1.222, 0.44, 16), orb(0.052, 0.012, 0.036, 0xdfe6ea, 0, 1.233, 0.438, 16),
    ...[0, 1, 2].map((i) => box(0.15, 0.014, 0.03, DARK, 0, 0.62 + i * 0.05, 0.43 - i * 0.012, 0, -0.55)),
    // low silver muffler on the right, with its guard
    cyl(0.062, 0.05, 0.58, lowSilver, 0.205, 0.29, -0.5, 12, Math.PI / 2 - 0.08),
    rod(v3(0.18, 0.32, -0.26), v3(0.2, 0.42, -0.5), 0.016, 0.016, CHROME, 8),
    // chrome rear rack bar behind the seat, and the side stand further down
    rod(v3(-0.16, 0.95, -0.96), v3(-0.16, 1.02, -1.12), 0.014, 0.014, CHROME, 8), rod(v3(0.16, 0.95, -0.96), v3(0.16, 1.02, -1.12), 0.014, 0.014, CHROME, 8),
    rod(v3(-0.16, 1.02, -1.12), v3(0.16, 1.02, -1.12), 0.014, 0.014, CHROME, 8),
    // chrome ring round the headlamp
    paint(new THREE.TorusGeometry(0.098, 0.011, 8, 32).translate(0, 1.122, 0.66), CHROME),
    rod(v3(0.1, 0.24, -0.12), v3(0.13, 0.215, -0.4), 0.013, 0.012, TRIM, 6),   // folded: this is the bike you ride
    // indicators, a small oval badge on the leg shield, and the plate
    ...[-0.17, 0.17].map((x) => orb(0.026, 0.02, 0.026, AMBER, x * 0.95, 0.985, 0.55, 10)),
    ...[-0.18, 0.18].map((x) => orb(0.03, 0.04, 0.025, AMBER, x, 0.74, -1.04, 8)),
    orb(0.04, 0.022, 0.008, CHROME, 0, 0.92, 0.5, 10),
    box(0.19, 0.11, 0.015, 0xf4f4f0, 0, 0.56, -1.07, 0, -0.35), box(0.12, 0.025, 0.006, DARK, 0, 0.56, -1.08, 0, -0.35),
  ];

  const lampF = orb(0.092, 0.092, 0.04, LAMP, 0, 1.122, 0.655, 20), lampB = soft(0.2, 0.12, 0.06, 0.045, RED, 0, 0.76, -1.13);   // own parts: they glow at night
  return [{ geo: merge(painted), mat: gloss, tinted: true }, { geo: merge(trim), mat: solid }, { geo: lampF, mat: headlight }, { geo: lampB, mat: taillight }];
}

// The Vespa for the traffic, parked and dog bikes: the same model you ride (vespa.glb), made lighter once and cut into the few materials the
// instanced bikes use. If the file does not load, the code-built one above takes its place. Rebuilt from the published site on 2026-12-24.
const PARTS = { Trim: 0x1d1f23, Amber: AMBER, Plate: 0xf4f4f0, Seat: SEAT };
export const streetVespa = await new GLTFLoader().loadAsync('/models/vespa.glb').then(async ({ scene }) => {
  const list = { paint: [], dark: [], chrome: [], lamp: [], tail: [] };
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const name = o.material.name, geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    const kind = name === 'Paint' ? 'paint' : name === 'Chrome' ? 'chrome' : name === 'Lamp' ? 'lamp' : name === 'Tail' ? 'tail' : 'dark';
    list[kind].push(paint(geo, kind === 'dark' ? PARTS[name] ?? DARK : kind === 'chrome' ? CHROME : W));
  });
  const [shell, dark, chrome] = await Promise.all([[list.paint, 0.24], [list.dark, 0.26], [list.chrome, 0.28]].map(([parts, keep]) => lighterGeometry(merge(parts), keep)));
  return [{ geo: shell, mat: gloss, tinted: true }, { geo: dark, mat: solid }, { geo: chrome, mat: metal }, { geo: merge(list.lamp), mat: headlight }, { geo: merge(list.tail), mat: taillight }];
}).catch((e) => (console.warn('street Vespa: using the code-built one', e.message), vespa()));
