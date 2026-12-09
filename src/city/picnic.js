// A group of friends drinking beer on a mat at the river rail, with a karaoke speaker box:
// mat, plates of snacks, bowls, beer cans and bottles, a foam cooler, and a battery speaker on wheels.
import * as THREE from 'three';
import { v3, box, cyl, ball, rod, merge, mesh, rng } from './kit.js';
import { soft, orb } from './shape3d.js';
import { lightPools } from './glow.js';
import { lookFor } from './people.js';
import { pierAt } from './layout.js';

const TOP = 0.035; // mat surface

const can = (c, x, z, y = TOP, tilt = 0) => [cyl(0.033, 0.033, 0.12, c, x, y + 0.06, z, 10, tilt ? Math.PI / 2 : 0, 0, tilt), cyl(0.03, 0.03, 0.008, 0xd9d9d9, x, y + 0.124, z, 10)];
const bottle = (c, x, z, y = TOP) => [cyl(0.036, 0.036, 0.15, c, x, y + 0.075, z, 10), cyl(0.014, 0.034, 0.09, c, x, y + 0.195, z, 10), cyl(0.016, 0.016, 0.012, 0xe0c060, x, y + 0.245, z, 6)];
const plate = (x, z, food, r = 0.15) => [cyl(r, r * 0.8, 0.02, 0xf4f1ea, x, TOP + 0.01, z, 16), cyl(r * 0.86, r * 0.86, 0.006, 0xe3ded2, x, TOP + 0.022, z, 16), ...food];
const bowl = (x, z, c, r = 0.14) => [cyl(r, r * 0.55, 0.09, 0xf4f1ea, x, TOP + 0.045, z, 16), cyl(r * 0.92, r * 0.92, 0.01, c, x, TOP + 0.085, z, 16), ...[0, 1, 2, 3, 4].map((i) => ball(0.032, c, x + Math.cos(i * 1.26) * r * 0.45, TOP + 0.1, z + Math.sin(i * 1.26) * r * 0.45, 1))];

// the speaker: a tall cabinet with two woofers, a tweeter, a top panel with knobs, a handle, a stand-by LED
function speaker() {
  const p = [], BODY = 0x1d1f23;
  p.push(soft(0.46, 0.78, 0.36, 0.035, BODY, 0, 0.42, 0), soft(0.42, 0.04, 0.32, 0.015, 0x2c2f35, 0, 0.82, 0));
  for (const y of [0.3, 0.6]) p.push(cyl(0.12, 0.12, 0.03, 0x0e0f11, 0, y, 0.18, 22, Math.PI / 2), cyl(0.085, 0.07, 0.04, 0x30343a, 0, y, 0.19, 18, Math.PI / 2), cyl(0.03, 0.03, 0.045, 0x777b82, 0, y, 0.195, 10, Math.PI / 2));
  p.push(cyl(0.04, 0.04, 0.02, 0x333639, 0.12, 0.76, 0.18, 12, Math.PI / 2), box(0.3, 0.012, 0.012, 0x777b82, 0, 0.855, 0.12));
  for (let i = 0; i < 4; i++) p.push(cyl(0.014, 0.014, 0.02, 0xc8ccd0, -0.14 + i * 0.09, 0.845, 0.0, 8));
  p.push(rod(v3(-0.16, 0.84, -0.02), v3(-0.12, 0.98, -0.02), 0.01, 0.01, 0x8a8e94, 5), rod(v3(0.16, 0.84, -0.02), v3(0.12, 0.98, -0.02), 0.01, 0.01, 0x8a8e94, 5), rod(v3(-0.12, 0.98, -0.02), v3(0.12, 0.98, -0.02), 0.012, 0.012, 0x8a8e94, 5));
  p.push(box(0.12, 0.014, 0.01, 0xff3b3b, -0.13, 0.775, 0.182)); // red LED: becomes a glow at night
  p.push(rod(v3(0.19, 0.8, -0.1), v3(0.3, 1.3, -0.14), 0.006, 0.004, 0x9a9ea4, 5));
  for (const sx of [-1, 1]) p.push(cyl(0.05, 0.05, 0.03, 0x16171a, sx * 0.2, 0.05, -0.12, 12, 0, Math.PI / 2), box(0.02, 0.06, 0.2, 0x2c2f35, sx * 0.236, 0.07, -0.05));
  p.push(box(0.4, 0.014, 0.014, 0xd22a2a, 0, 0.05, 0.181)); // brand strip
  return merge(p);
}

export function beerPicnic(v = {}) {
  const { mat = 0x2f6fc0, stripe = 0x3a82d6, edge = 0xe9eef2, seed = 4417 } = v;
  const random = rng(seed), g = new THREE.Group();
  const p = [];
  // mat: woven plastic with stripes and a pale border
  p.push(soft(3.5, 0.03, 2.7, 0.012, mat, 0, TOP / 2, 0));
  for (let x = -1.6; x <= 1.61; x += 0.4) p.push(box(0.1, 0.004, 2.6, stripe, x, TOP + 0.001, 0));
  p.push(box(3.5, 0.005, 0.07, edge, 0, TOP + 0.003, 1.3), box(3.5, 0.005, 0.07, edge, 0, TOP + 0.003, -1.3));

  // food in the middle
  p.push(...plate(-0.1, 0.05, [ball(0.07, 0xc8923c, -0.06, TOP + 0.07, 0.02, 1, 1.3, 0.6, 1), ball(0.06, 0xd8a24c, 0.05, TOP + 0.07, -0.02, 1, 1.2, 0.6, 1), ball(0.05, 0xb0762c, 0.0, TOP + 0.09, 0.07, 1)], 0.2));
  p.push(...plate(0.4, -0.25, [...[0, 1, 2, 3, 4, 5].map((i) => rod(v3(0.4 + i * 0.016 - 0.04, TOP + 0.03, -0.25 - 0.06), v3(0.4 + i * 0.016 - 0.04, TOP + 0.034, -0.25 + 0.06), 0.008, 0.008, 0xd9b27a, 4))]));
  p.push(...plate(-0.5, -0.3, [ball(0.05, 0xe8e0c8, -0.52, TOP + 0.05, -0.3, 1, 1.4, 0.6, 1)], 0.13));
  p.push(...bowl(0.05, -0.4, 0xd9a14a), ...bowl(0.2, 0.42, 0x6a9a3a, 0.16), ...bowl(-0.45, 0.4, 0xe8b84a, 0.12));
  p.push(box(0.26, 0.01, 0.2, 0xe8e0c8, 0.5, TOP + 0.01, 0.2), ball(0.04, 0xc03a22, 0.46, TOP + 0.04, 0.18, 1), ball(0.04, 0xc03a22, 0.54, TOP + 0.04, 0.22, 1)); // dried squid and chillies
  // drinks: bottles and cans in clusters, a few empties lying on their sides
  const BR = [0x2f7a3a, 0x6a4a22, 0xd9a82f], CAN = [0xe0b030, 0x2f7a3a, 0xc8ccd0, 0x2f5fb0];
  for (let i = 0; i < 9; i++) p.push(...bottle(random.pick(BR), random.range(-1.5, 1.5), random.range(-1.1, 1.1)));
  for (let i = 0; i < 9; i++) p.push(...can(random.pick(CAN), random.range(-1.6, 1.6), random.range(-1.15, 1.15)));
  for (let i = 0; i < 4; i++) p.push(...can(random.pick(CAN), random.range(-1.4, 1.4), random.range(-1.0, 1.0), TOP + 0.035, 1));
  // a foam cooler with the lid ajar, cans packed inside
  p.push(box(0.55, 0.3, 0.38, 0xeeeeee, 1.15, TOP + 0.15, -0.75, 0.2), box(0.58, 0.04, 0.2, 0xe6e6e6, 1.17, TOP + 0.32, -0.67, 0.2, -0.35), box(0.48, 0.02, 0.32, 0x7fb4d8, 1.15, TOP + 0.3, -0.75, 0.2));
  for (let i = 0; i < 5; i++) p.push(...can(random.pick(CAN), 1.0 + i * 0.07, -0.78 + (i % 2) * 0.08, TOP + 0.3));
  // sandals, a phone, a lighter, a plastic bag of snacks
  p.push(box(0.1, 0.02, 0.26, 0x2a4a8a, -1.3, TOP + 0.01, 0.95, 0.3), box(0.1, 0.02, 0.26, 0x2a4a8a, -1.18, TOP + 0.01, 1.0, 0.1), box(0.07, 0.01, 0.14, 0x181818, -0.9, TOP + 0.01, -0.1, 0.5), soft(0.2, 0.12, 0.14, 0.05, 0xf2f2f2, -1.2, TOP + 0.06, -0.9, 0, 0.4));
  g.add(mesh(merge(p), undefined, true));

  const spk = mesh(speaker(), undefined, true);
  spk.position.set(1.62, 0, 0.1);
  spk.rotation.y = -1.5;
  g.add(spk);
  // the standby LED glows a little in the dark
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.01), new THREE.MeshBasicMaterial({ color: 0xff3030 }));
  led.position.set(1.62 - 0.19, 0.775, 0.1 + 0.13); g.add(led);
  return g;
}

// where the friends sit, local to the mat: [x, z], each faces the middle
export const PICNIC_SEATS = [[-1.0, 0.55], [-0.95, -0.7], [0.1, -1.0], [0.2, 1.05], [-0.1, 1.15]];

// several groups on the lawns, each with its own mat; people are added to the crowd, y = the grass height there
const GROUPS = [
  { at: () => pierAt(-8, 51), y: 0.02, ry: 0.4, mat: 0xd8453a, stripe: 0xf2efe6, edge: 0xf2b630, seed: 11, who: ['md1', 'md4', 'md5', 'md2'] },
  { at: () => pierAt(4, 55), y: 0.02, ry: -0.5, mat: 0x2f9a58, stripe: 0x4cb872, edge: 0xf2efe6, seed: 12, who: ['md3', 'md2', 'md1', 'md5', 'md4'] },
  { at: () => [122, 209], y: 0.08, ry: -0.2, mat: 0x18a3a8, stripe: 0x3cc4c8, edge: 0xf2efe6, seed: 14, who: ['md2', 'md5', 'md3', 'md1', 'md4'] },
  { at: () => [134.5, 309], y: 0.32, ry: 1.7, mat: 0x8660b8, stripe: 0xa584d4, edge: 0xf2efe6, seed: 15, who: ['md5', 'md3', 'md2', 'md4'] },
];

export function picnicGroups(crowd) {
  const out = new THREE.Group();
  GROUPS.forEach((gr, k) => {
    const [x, z] = gr.at(), c = Math.cos(gr.ry), s = Math.sin(gr.ry);
    const mat = beerPicnic(gr);
    mat.position.set(x, gr.y, z);
    mat.rotation.y = gr.ry;
    out.add(mat);
    out.add(lightPools([{ x, z, y: gr.y + 0.1, r: 4.2, hy: gr.y + 1.6, halo: 1.2 }], { power: 0.22, color: 0xffd9a0 }));
    gr.who.forEach((model, i) => {
      const [ox, oz] = PICNIC_SEATS[i], wx = x + ox * c + oz * s, wz = z - ox * s + oz * c;
      const matrix = new THREE.Matrix4().makeRotationY(gr.ry + Math.atan2(-ox, -oz)).setPosition(wx, gr.y + 0.04, wz);
      crowd.add(lookFor(gr.seed * 100 + i, { pose: 'ground', model, hat: null, backpack: false, shades: false, mask: undefined, scale: 1 }), () => ({ matrix, phase: i }));
    });
  });
  return out;
}
