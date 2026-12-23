// The lounge on the roof of the Marina podium. The raking dark roof and the fins are from the mia.vn aerial; the glass front, warm
// timber ceiling, bar, seats and planted deck follow the developer's terrace picture (dantri.com.vn, Marina Central Tower) and
// photos of rooftop bars (Bing Images). The room layout and the furniture are guesses.
// Local frame of the lead tower: +x the river, +z the bridge, y in world metres.
import * as THREE from 'three';
import { box, cyl, rod, v3, merge, mesh, instances, rng } from './kit.js';
import { soft, orb } from './shape3d.js';
import { boostAtNight } from './paint.js';
import { mirrored } from './materials.js';
import { shrub, flowerClump, grassTuft, fanPalm, plant, leafMaterial, grassMaterial } from './plants.js';
import { parasol } from './parasol.js';
import { lightPools } from './glow.js';

const Y = 24.42, F = Y + 0.16;                                   // the deck, and the lounge floor one low step up
const X0 = -10.6, X1 = 12.8, Z0 = -32, Z1 = -23, ZC = -27.5;     // the room
const STEEL = 0x2b2623, OAK = 0xb07c4c, OAK2 = 0x9c6a3e, TEAL = 0x2f6f73, CREAM = 0xe9dfcc, STONE = 0xd9d0bf;
const RAKE = 0.064, roofAt = (x) => 29.05 + (x - 1.2) * Math.tan(RAKE);   // underside of the roof

export function roofLounge() {
  const g = new THREE.Group(); g.name = 'roofLounge';
  const matte = [], steel = [], wood = [], lamps = [], glass = [], r = rng(515);

  // the deck: teak boards with open joints, in three tones, and a pale stone edge
  wood.push(box(38, 0.06, 17, 0x4c3524, 0, Y - 0.07, -27.6));
  for (let k = 0; k < 68; k++) {
    const z = -36 + 0.125 + k * 0.25, cut = r.range(-9, 9);
    for (const [a, b] of [[-19, cut], [cut, 19]]) wood.push(box(b - a - 0.012, 0.05, 0.236, r.pick([0xa9774a, 0x9c6b41, 0xb58455]), (a + b) / 2, Y - 0.025, z));
  }

  // the room: stone plinth, floor, and a dark steel frame of slim columns, head beams and rafters following the rake
  matte.push(box(X1 - X0 + 0.7, 0.16, Z1 - Z0 + 0.7, STONE, (X0 + X1) / 2, Y + 0.08, ZC));
  const bays = 6, bay = (X1 - X0) / bays, colX = Array.from({ length: bays + 1 }, (_, i) => X0 + i * bay);
  const beam = (x0, x1, z, drop, h, d) => box((x1 - x0) / Math.cos(RAKE), h, d, STEEL, (x0 + x1) / 2, roofAt((x0 + x1) / 2) - drop, z, 0, 0, RAKE);
  for (const x of colX) {
    for (const z of [Z0, Z1]) steel.push(box(0.16, roofAt(x) - F, 0.16, STEEL, x, (roofAt(x) + F) / 2, z), box(0.3, 0.03, 0.3, 0x4a4440, x, F + 0.015, z));
    steel.push(box(0.12, 0.26, Z1 - Z0 + 2.2, STEEL, x, roofAt(x) - 0.13, ZC));
  }
  for (const z of [Z0, Z1]) steel.push(beam(X0, X1, z, 0.36, 0.2, 0.14), beam(X0, X1, z, 1.35, 0.08, 0.09), box(X1 - X0, 0.09, 0.1, STEEL, (X0 + X1) / 2, F + 0.045, z));

  // the roof: thin plate, folded edge, standing seams, gutter, and a slatted timber ceiling below
  const slope = (cx, w, h, d, lift, color, z = ZC) => box(w, h, d, color, cx, roofAt(cx) + lift, z, 0, 0, RAKE);
  steel.push(slope(1.2, 27.4, 0.12, 11.6, 0.2, 0x3a3330));
  for (const z of [ZC - 5.84, ZC + 5.84]) steel.push(slope(1.2, 27.5, 0.3, 0.08, 0.16, 0x27211f, z));
  for (const x of [1.2 - 13.72, 1.2 + 13.72]) steel.push(slope(x, 0.08, 0.3, 11.76, 0.16, 0x27211f));
  for (let k = 0; k <= 24; k++) steel.push(slope(1.2, 27.3, 0.07, 0.035, 0.29, 0x4a423e, ZC - 5.64 + k * 0.47));
  steel.push(box(0.16, 0.14, 11.7, 0x57504b, -12.7, roofAt(-12.6) + 0.02, ZC));
  for (const z of [ZC - 5.4, ZC + 5.4]) steel.push(cyl(0.045, 0.045, roofAt(-12.6) - Y, 0x57504b, -12.6, (roofAt(-12.6) + Y) / 2, z, 8));
  for (let k = 0; k < 46; k++) {
    const z = ZC - 5.6 + k * 0.249;
    wood.push(slope(1.2, 27.0, 0.06, 0.15, -0.02, k % 3 ? OAK : OAK2, z));
  }
  for (const z of [ZC - 4.0, ZC, ZC + 4.0]) lamps.push(slope(1.2, 26, 0.03, 0.06, -0.06, 0xffffff, z));
  lamps.push(slope(1.2 + 13.62, 0.04, 0.05, 11.2, -0.02, 0xffffff), slope(1.2, 26.8, 0.05, 0.04, -0.02, 0xffffff, ZC + 5.72), slope(1.2, 26.8, 0.05, 0.04, -0.02, 0xffffff, ZC - 5.72));

  // the dark sun fins of the aerial photo, open enough to look between, on both long sides
  for (let k = 0; k <= 38; k++) for (const [z, side] of [[Z0 - 0.42, -1], [Z1 + 0.42, 1]]) {
    const x = X0 + k * (X1 - X0) / 38;
    if (side > 0 && x > 2.6 && x < 9.2) continue;              // the side doors
    steel.push(box(0.05, roofAt(x) - F, 0.3, 0x3a322d, x, (roofAt(x) + F) / 2, z));
  }

  // glass: framed panes on the long sides, and folding doors stacked open at the river end
  const pane = (w, h, d, x, y, z, ry = 0) => glass.push(box(w, h, d, 0xffffff, x, y, z, ry));
  for (let i = 0; i < bays; i++) for (const z of [Z0, Z1]) for (const q of [0.25, 0.75]) {
    const x = colX[i] + bay * q, open = z === Z1 && x > 3 && x < 9;
    steel.push(box(0.05, roofAt(x) - F - 0.3, 0.07, STEEL, x + bay * 0.25 - (q > 0.5 ? 0.12 : 0), (roofAt(x) + F) / 2 - 0.15, z));
    if (!open) pane(bay / 2 - 0.1, roofAt(x) - F - 0.46, 0.02, x, (roofAt(x) + F) / 2 - 0.15, z);
  }
  const top = F + 2.9;
  steel.push(box(0.12, 0.14, Z1 - Z0, STEEL, X1, top, ZC));
  pane(0.02, roofAt(X1) - top - 0.4, Z1 - Z0 - 0.2, X1, (roofAt(X1) + top) / 2 - 0.1, ZC);
  for (let z = Z0 + 1.5; z < Z1; z += 1.5) steel.push(box(0.06, roofAt(X1) - top - 0.3, 0.05, STEEL, X1, (roofAt(X1) + top) / 2 - 0.1, z));
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const x = X1 + 0.35 - k * 0.1 + 0.3, z = ZC + s * (4.3 - k * 0.16), h = top - F - 0.1;
    pane(0.8, h, 0.02, x, F + h / 2, z, s * 0.12);
    for (const e of [-0.4, 0.4]) steel.push(box(0.05, h, 0.05, STEEL, x + e, F + h / 2, z - e * s * 0.12));
    steel.push(box(0.8, 0.06, 0.04, STEEL, x, F + 0.03, z, s * 0.12), box(0.8, 0.06, 0.04, STEEL, x, F + h, z, s * 0.12));
  }

  // the inland end: a timber-lined service block with a door, and the back bar with lit bottle shelves
  const back = X0 + 2.6;
  wood.push(box(2.5, roofAt(X0 + 1.3) - F - 0.1, 8.8, 0x7a5233, X0 + 1.3, (roofAt(X0 + 1.3) + F) / 2 - 0.05, ZC));
  for (let z = Z0 + 0.2; z < Z1; z += 0.22) wood.push(box(0.05, 3.5, 0.08, 0x92643f, back - 0.02, F + 1.75, z));
  steel.push(box(0.06, 2.2, 1.0, 0x2a211b, back + 0.02, F + 1.1, Z1 - 1.1), box(0.05, 0.3, 0.04, 0xc9a56a, back + 0.08, F + 1.1, Z1 - 1.5));
  const barZ = ZC - 1.0, bottles = [];
  steel.push(box(0.1, 2.5, 5.4, 0x231b16, back + 0.05, F + 1.7, barZ));
  for (let s = 0; s < 4; s++) {
    const y = F + 1.0 + s * 0.52;
    wood.push(box(0.34, 0.045, 5.3, 0xc89a63, back + 0.25, y, barZ));
    lamps.push(box(0.03, 0.025, 5.2, 0xffffff, back + 0.12, y + 0.04, barZ));
    for (let z = -2.5; z <= 2.5; z += 0.15) if (r() > 0.14) bottles.push({ x: back + 0.27 + r.range(-0.04, 0.04), y: y + 0.03, z: barZ + z, s: r.range(0.85, 1.15), color: r.pick([0x2f6b3c, 0x8a4a1c, 0xd9b35a, 0xe8efe9, 0x7a1f2b, 0x2a5f86, 0xc97a2a]) });
  }
  // the counter: fluted timber front, pale stone top, a brass foot rail, stools, and a row of pendants
  const cx = back + 2.0;
  wood.push(box(0.62, 1.02, 5.8, 0x6d4629, cx, F + 0.53, barZ));
  for (let z = -2.85; z <= 2.86; z += 0.13) wood.push(cyl(0.05, 0.05, 1.0, 0x8c5d38, cx + 0.32, F + 0.52, barZ + z, 8));
  matte.push(box(0.92, 0.07, 6.1, 0xf1ebdf, cx + 0.05, F + 1.09, barZ));
  lamps.push(box(0.03, 0.04, 5.8, 0xffffff, cx + 0.45, F + 1.03, barZ));
  steel.push(cyl(0.025, 0.025, 5.8, 0xc9a056, cx + 0.55, F + 0.22, barZ, 8, Math.PI / 2));
  for (let k = 0; k < 6; k++) {
    const z = barZ - 2.4 + k * 0.96, x = cx + 1.05;
    steel.push(cyl(0.03, 0.03, 0.7, 0x2c2622, x, F + 0.36, z, 8), cyl(0.2, 0.22, 0.03, 0x2c2622, x, F + 0.02, z, 16), cyl(0.15, 0.15, 0.02, 0xc9a056, x, F + 0.28, z, 14));
    matte.push(soft(0.4, 0.1, 0.42, 0.05, TEAL, x, F + 0.76, z), soft(0.07, 0.34, 0.42, 0.03, TEAL, x + 0.2, F + 0.96, z));
    const px = cx + 0.1, py = F + 2.35;
    steel.push(cyl(0.008, 0.008, roofAt(px) - py - 0.1, 0x1c1815, px, (roofAt(px) + py) / 2 + 0.05, z, 5), cyl(0.05, 0.17, 0.2, 0xb98d4c, px, py, z, 14));
    lamps.push(orb(0.075, 0.075, 0.075, 0xffffff, px, py - 0.09, z, 10));
  }

  const palms = [], bushes = [], blooms = [], tufts = [];
  const sofa = (x, z, ry, w, color, y) => {                     // seat, back, arms, cushions, on a dark base
    const c = Math.cos(ry), s = Math.sin(ry), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const put = (sw, sh, sd, rad, col, lx, ly, lz) => { const [a, b] = at(lx, lz); matte.push(soft(sw, sh, sd, rad, col, a, y + ly, b, 0, ry)); };
    const [bx, bz] = at(0, 0);
    steel.push(box(w - 0.1, 0.1, 0.75, 0x2c2622, bx, y + 0.1, bz, ry));
    put(w, 0.24, 0.86, 0.07, color, 0, 0.29, 0);
    put(w, 0.44, 0.2, 0.08, color, 0, 0.58, -0.34);
    for (const e of [-1, 1]) put(0.17, 0.34, 0.84, 0.07, color, e * (w / 2 - 0.08), 0.5, 0);
    for (let k = 0, n = Math.round(w / 0.75); k < n; k++) put(0.4, 0.34, 0.13, 0.06, [0xe0a63f, 0xf0e6d2, 0xc9694a][k % 3], (k - (n - 1) / 2) * (w - 0.6) / n, 0.58, -0.17);
  };
  const lowTable = (x, z, y, rad = 0.45) => {
    matte.push(cyl(rad, rad, 0.05, 0xf1ebdf, x, y + 0.4, z, 24)); steel.push(cyl(0.05, 0.05, 0.36, 0x2c2622, x, y + 0.2, z, 10), cyl(rad * 0.6, rad * 0.6, 0.03, 0x2c2622, x, y + 0.02, z, 20));
    matte.push(cyl(0.05, 0.04, 0.12, 0xfff4dc, x + 0.12, y + 0.48, z + 0.08, 10)); lamps.push(cyl(0.045, 0.045, 0.1, 0xffffff, x - 0.08, y + 0.47, z - 0.04, 10));
  };
  // inside: three sofa groups on rugs, with drum lights over them
  for (const [x, z, col] of [[-0.6, -29.6, TEAL], [5.4, -29.6, CREAM], [10.2, -29.6, TEAL], [-0.6, -25.2, CREAM]]) {
    matte.push(box(3.6, 0.02, 3.2, 0x8f8577, x, F + 0.012, z), box(3.3, 0.022, 2.9, 0xcfc4ae, x, F + 0.014, z));
    sofa(x, z - 1.05, 0, 2.3, col, F); sofa(x, z + 1.05, Math.PI, 2.3, col, F); lowTable(x, z, F);
    const h = F + 2.75;
    steel.push(cyl(0.012, 0.012, roofAt(x) - h, 0x1c1815, x, (roofAt(x) + h) / 2, z, 5), cyl(0.44, 0.44, 0.03, 0xb98d4c, x, h, z, 24), cyl(0.44, 0.44, 0.03, 0xb98d4c, x, h - 0.26, z, 24));
    lamps.push(cyl(0.41, 0.41, 0.24, 0xffffff, x, h - 0.13, z, 24));
  }
  const pot = (x, z, y, rad, h, col) => { matte.push(cyl(rad, rad * 0.74, h, col, x, y + h / 2, z, 20), cyl(rad * 1.05, rad * 1.05, 0.05, col, x, y + h - 0.02, z, 20), cyl(rad * 0.9, rad * 0.9, 0.03, 0x3a2c20, x, y + h + 0.01, z, 18)); };
  for (const [x, z] of [[2.4, -31.1], [7.8, -31.2], [12.0, -24.0], [2.0, -23.8]]) { pot(x, z, F, 0.32, 0.55, 0x4d4640); bushes.push({ x, y: F + 0.5, z, ry: r() * 6.3, s: 1.0, sy: 1.5 }); }

  // outside: planter boxes along the rail, sofas facing the river, two dining sets under parasols, lanterns
  const planter = (x, z, w, d) => {
    steel.push(box(w, 0.5, d, 0x4a423c, x, Y + 0.25, z), box(w + 0.05, 0.04, d + 0.05, 0x625850, x, Y + 0.5, z));
    matte.push(box(w - 0.1, 0.02, d - 0.1, 0x3a2c20, x, Y + 0.53, z));
    lamps.push(box(w - 0.1, 0.03, 0.02, 0xffffff, x, Y + 0.05, z + d / 2 + 0.01));
    const n = Math.max(1, Math.round(Math.max(w, d) / 0.62));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n - 0.5, p = { x: x + (w > d ? t * w : 0), y: Y + 0.48, z: z + (w > d ? 0 : t * d), ry: r() * 6.3 };
      if (k % 4 === 1) blooms.push({ ...p, s: 0.95 }); else if (k % 4 === 3) tufts.push({ ...p, s: 1.5 }); else bushes.push({ ...p, s: r.range(0.65, 0.95), sy: 1.05 });
    }
  };
  for (const x of [-15, -9, -3, 3, 9, 15]) planter(x, -35.0, 4.6, 0.6);
  for (const z of [-33, -27.5, -22]) { planter(18.6, z, 0.6, 4.0); planter(-18.6, z, 0.6, 4.0); }
  sofa(16.2, -30.6, -Math.PI / 2, 2.6, CREAM, Y); sofa(16.2, -24.4, -Math.PI / 2, 2.6, CREAM, Y);   // backs to the river planters, facing the room
  lowTable(14.9, -30.6, Y); lowTable(14.9, -24.4, Y);
  for (const x of [-15.2, -8.2, -1.2]) {
    const z = -20.4;
    if (x < -4) for (const p of parasol(x, Y, z, 0xf0e4cb, { r: 1.7, rim: 2.4, pole: 0x5b4a3c })) matte.push(p);
    matte.push(cyl(0.55, 0.55, 0.045, 0xf1ebdf, x, Y + 0.74, z, 24)); steel.push(cyl(0.06, 0.06, 0.7, 0x2c2622, x, Y + 0.37, z, 10));
    lamps.push(cyl(0.05, 0.05, 0.11, 0xffffff, x + 0.2, Y + 0.82, z, 10));
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + 0.6, dx = Math.cos(a), dz = Math.sin(a), px = x + dx * 0.95, pz = z + dz * 0.95, ry = Math.atan2(-dz, dx);
      wood.push(soft(0.46, 0.06, 0.46, 0.03, 0xa87346, px, Y + 0.45, pz, 0, ry), soft(0.05, 0.42, 0.46, 0.02, 0xa87346, px + dx * 0.22, Y + 0.72, pz + dz * 0.22, 0, ry));
      for (const e of [-1, 1]) for (const f of [-1, 1]) steel.push(rod(v3(px + dx * 0.18 * e - dz * 0.18 * f, Y, pz + dz * 0.18 * e + dx * 0.18 * f), v3(px + dx * 0.16 * e - dz * 0.16 * f, Y + 0.43, pz + dz * 0.16 * e + dx * 0.16 * f), 0.014, 0.014, 0x2c2622, 5));
    }
  }
  for (const [x, z] of [[16.6, -34], [16.6, -21], [-16.6, -33.5], [-16.4, -27.5]]) { pot(x, z, Y, 0.55, 0.75, 0xe4dccb); palms.push({ x, y: Y + 0.7, z, ry: r() * 6.3, s: 0.3 }); }
  for (const [x, z] of [[14.0, -32.4], [14.0, -22.6], [-12.2, -22.3], [-12.2, -32.8]]) {
    steel.push(box(0.3, 0.03, 0.3, STEEL, x, Y + 0.02, z), box(0.32, 0.04, 0.32, STEEL, x, Y + 0.6, z));
    for (const a of [-0.13, 0.13]) for (const b of [-0.13, 0.13]) steel.push(box(0.025, 0.56, 0.025, STEEL, x + a, Y + 0.3, z + b));
    lamps.push(cyl(0.07, 0.07, 0.24, 0xffffff, x, Y + 0.17, z, 12));
  }
  // clear glass under the hand rail
  for (let k = 0; k < 16; k++) pane(2.3, 0.9, 0.015, -18.75 + k * 2.5, Y + 0.5, -35.6);
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) pane(0.015, 0.9, 2.4, s * 20.6, Y + 0.5, -34.3 + k * 2.6);

  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  g.add(mesh(merge(matte), std({ roughness: 0.72 })), mesh(merge(steel), mirrored(std({ roughness: 0.36, metalness: 0.45 }), 1.1)), mesh(merge(wood), std({ roughness: 0.6 })));
  g.add(mesh(merge(lamps), boostAtNight(std({ emissive: new THREE.Color(0xffc071), roughness: 0.5 }), 0.7, 1.5), false));
  const clear = mirrored(new THREE.MeshStandardMaterial({ color: 0xcfe2e4, roughness: 0.03, metalness: 0.8, transparent: true, opacity: 0.24, depthWrite: false }), 1.7);
  const panes = mesh(merge(glass), clear, false); panes.receiveShadow = false; g.add(panes);
  const bottle = merge([cyl(0.036, 0.038, 0.2, 0xffffff, 0, 0.1, 0, 8), cyl(0.013, 0.03, 0.06, 0xffffff, 0, 0.23, 0, 8), cyl(0.013, 0.013, 0.07, 0xffffff, 0, 0.29, 0, 6)]);
  g.add(instances(bottle, std({ roughness: 0.12, metalness: 0.1 }), bottles, false));
  g.add(instances(shrub(951, [0x3a7a30, 0x4f8f3a, 0x2f6a28]), leafMaterial, bushes), instances(flowerClump(952, 0xf2c6d4), leafMaterial, blooms, false), instances(grassTuft(953), grassMaterial, tufts, false), plant(fanPalm(954), palms, false));
  g.add(lightPools([[-0.6, -27.5], [5.4, -27.5], [10.4, -27.5]].map(([x, z]) => ({ x, y: F + 0.05, z, r: 4.6 })).concat([[15.4, -30.6], [15.4, -24.4], [-15.2, -20.4], [-8.2, -20.4]].map(([x, z]) => ({ x, y: Y + 0.03, z, r: 2.6 }))), { color: 0xffb866, power: 0.45, halo: 0 }));
  return g;
}
