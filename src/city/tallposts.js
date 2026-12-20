// Tall street lamps like the big white lamps in the night photos: a pole with a bending arm and a bright LED head,
// each throwing a wide pool of warm white light. They line the main road, ring the Exhibition Center and the temple
// grounds, and a shorter kind lights the park path. Poles stand by day too (dark steel); the light only shows after dark.
import * as THREE from 'three';
import { box, cyl, rod, v3, merge, mesh } from './kit.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { distToLine, walkLine } from './kit.js';
import { riverAt, EDGE, PIER, pierAt, ROAD, WALK, ZONE, GARDEN_PATCH, WILD, PARK_PATH, LOT, TENTS, CASTLE, SUNDAY, PADS, PLAY, underBridge, inStage, inLot, inDjoy, inCrescent } from './layout.js';
import { nearDeck } from './bridge.js';   // the real deck outline: masts and posts stay 6 m clear of it

const EXPO = [[225, 426], [216, 465], [293, 482], [301, 442]];
const TEMPLE = [[80, 449], [184, 455], [178, 512], [76, 512]];

export function tallPosts(stationRoad, asphaltWidth) {
  const group = new THREE.Group();
  const dark = [], heads = [], spots = [], cores = [];
  // a post at (x, z) whose arm leans toward the unit vector (nx, nz), h metres tall
  let parkHeads = null;
  const post = (x, z, nx, nz, h = 9, reach = 26, baseY = 0) => {
    // a street lamp: tapered 10-sided pole on a collar and base cover, a gooseneck arm that rises and levels out, and a cobra-head luminaire
    // (grey housing, rounded end cap, flat glowing lens underneath, tilted a little); the lens is the only part that glows at night
    const arm = h * 0.155, r = h / 9, ry = Math.atan2(nx, nz), ST = 0x2a2e33, HS = 0xb4babf, CAP = 0x8e949a;
    const start = dark.length;
    dark.push(cyl(0.085 * r, 0.17 * r, h, ST, x, h / 2, z, 10), cyl(0.3, 0.34, 0.22, ST, x, 0.11, z, 10), cyl(0.21, 0.24, 0.8, ST, x, 0.62, z, 10), cyl(0.11 * r, 0.11 * r, 0.12, ST, x, 1.4, z, 10));
    const P = [[0, 0], [0.22, 0.42], [0.52, 0.7], [0.8, 0.8], [1, 0.78]].map(([o, u]) => v3(x + nx * arm * o, h + u * r * 0.9 - 0.1, z + nz * arm * o));
    for (let i = 0; i < P.length - 1; i++) dark.push(rod(P[i], P[i + 1], (0.07 - i * 0.006) * r, (0.07 - (i + 1) * 0.006) * r, ST, 6));
    const hy = P[4].y - 0.04 * r;
    dark.push(box(0.46 * r, 0.14 * r, 1.15 * r, HS, x + nx * arm + nx * 0.28 * r, hy, z + nz * arm + nz * 0.28 * r, ry), box(0.34 * r, 0.09 * r, 0.75 * r, CAP, x + nx * arm + nx * 0.25 * r, hy + 0.1 * r, z + nz * arm + nz * 0.25 * r, ry), cyl(0.23 * r, 0.23 * r, 0.14 * r, HS, x + nx * arm + nx * 0.84 * r, hy, z + nz * arm + nz * 0.84 * r, 10));
    heads.push(box(0.36 * r, 0.025 * r, 0.9 * r, 0xffffff, x + nx * arm + nx * 0.3 * r, hy - 0.08 * r, z + nz * arm + nz * 0.3 * r, ry));
    if (baseY) {
      for (let i = start; i < dark.length; i++) dark[i].translate(0, baseY, 0);
      heads.at(-1).translate(0, baseY, 0);
    }
    if (parkHeads) parkHeads.push([x + nx * arm, h - 0.2, z + nz * arm]);
    // Street-level light planes otherwise cut through seated people on the lower lawn.
    const px = x + nx * h * 0.55, pz = z + nz * h * 0.55;
    const onLawn = Math.hypot(px - 134.5, pz - 309) < reach * 0.5 + 3;
    const picnicPark = px >= 185 - reach / 2 && px <= 290 + reach / 2
      && pz >= -20 - reach / 2 && pz <= 70 + reach / 2;
    spots.push({ x: px, y: onLawn ? 0.008 : picnicPark ? 0.088 : 0.35, z: pz, r: reach, hy: h + baseY - 0.2, halo: 0.17 * h, dx: -nx * arm, dz: -nz * arm });
    // 2026-12-20: a 26 m pool alone spreads so thin it vanished at night (the expo walk read unlit); a tight core right under
    // the head gives each lamp the bright spot a real cobra-head throws, with the wide pool as its soft skirt
    const hx = x + nx * arm * 1.25, hz = z + nz * arm * 1.25;
    const coreLawn = Math.hypot(hx - 134.5, hz - 309) < 9, corePicnic = hx >= 176 && hx <= 299 && hz >= -29 && hz <= 79;
    // twin poles stand side by side in places; their cores would land on one spot and multiply into a white blob
    if (cores.every((c) => Math.hypot(c.x - hx, c.z - hz) > 6)) cores.push({ x: hx, y: coreLawn ? 0.008 : corePicnic ? 0.088 : 0.35, z: hz, r: Math.min(9, 0.9 * h), hy: h + baseY - 0.2, halo: 0 });
  };
  // main road: both sides in turn, every 38 m
  let carry = 0, side = 1;
  for (let i = 0; i < ROAD.length - 1; i++) {
    const [ax, az] = ROAD[i], [bx, bz] = ROAD[i + 1];
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    for (let d = carry; d < len; d += 76) {
      const s = side; side = -side;
      const x = ax + dx * d - dz * 8.5 * s, z = az + dz * d + dx * 8.5 * s;
      if (underBridge(x, z, 24) || nearDeck(x, z, 6) || inStage(x, z)) continue;
      post(x, z, dz * s, -dx * s, 12, 42);
    }
    carry = (carry + Math.ceil((len - carry) / 76) * 76) - len;
  }
  // round a quad of ground: posts every 30 m just outside its edge, their lamps leaning in
  const ring = (quad, out, step, h = 9, reach = 26) => {
    const cx = quad.reduce((a, p) => a + p[0], 0) / quad.length, cz = quad.reduce((a, p) => a + p[1], 0) / quad.length;
    for (let i = 0; i < quad.length; i++) {
      const [ax, az] = quad[i], [bx, bz] = quad[(i + 1) % quad.length], len = Math.hypot(bx - ax, bz - az);
      for (let d = step / 2; d < len; d += step) {
        const x = ax + (bx - ax) * (d / len), z = az + (bz - az) * (d / len), l = Math.hypot(cx - x, cz - z);
        const nx = (cx - x) / l, nz = (cz - z) / l;
        post(x - nx * out, z - nz * out, nx, nz, h, reach);
      }
    }
  };
  ring(EXPO, 9, 60, 13, 44);
  ring(TEMPLE, -6, 60, 12, 40);
  // the park path: shorter posts, a little warmer, every 30 m on alternating sides
  carry = 0; side = 1;
  for (let i = 0; i < PARK_PATH.length - 1; i++) {
    const [ax, az] = PARK_PATH[i], [bx, bz] = PARK_PATH[i + 1];
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    for (let d = carry; d < len; d += 60) {
      const s = side; side = -side;
      post(ax + dx * d - dz * 3.5 * s, az + dz * d + dx * 3.5 * s, dz * s, -dx * s, 8, 24);
    }
    carry = (carry + Math.ceil((len - carry) / 60) * 60) - len;
  }
  // the big open lot in front of the Opera (fair ground, courts, rides, stalls): 10 m floodlight posts on a 28 m grid,
  // kept off the tents, castle, courts, play area and the Sunday Game hall, their lamps leaning toward the middle
  const clear = (x, z) => inLot(x, z, 4) && !inDjoy(x, z) && !inCrescent(x, z, 3) && !underBridge(x, z, 22) && !nearDeck(x, z, 6)
    && !TENTS.some((t) => Math.hypot(x - t.x, z - t.z) < t.r + 4)
    && Math.hypot(x - CASTLE.x, z - CASTLE.z) > CASTLE.r + 4
    && Math.hypot(x - SUNDAY.x, z - SUNDAY.z) > 24
    && !PADS.some((p) => Math.hypot(x - p.x, z - p.z) < 22)
    && !(Math.abs(x - PLAY.x) < PLAY.hx + 5 && Math.abs(z - PLAY.z) < PLAY.hz + 5);
  const mx = LOT.reduce((a, p) => a + p[0], 0) / LOT.length, mz = LOT.reduce((a, p) => a + p[1], 0) / LOT.length;
  for (let x = 120; x < 275; x += 56) for (let z = 130; z < 305; z += 56) {
    const px = x + ((z / 56) % 2 ? 28 : 0);
    if (!clear(px, z)) continue;
    const l = Math.hypot(mx - px, mz - z) || 1;
    post(px, z, (mx - px) / l, (mz - z) / l, 14, 48);
  }
  // the big park by the river (swans, meadow, the glass dome): 9 m posts on a 30 m grid over the lawn, off the roads, the lakes and the dome
  const inPoly = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
  parkHeads = [];
  for (let x = 125; x < 345; x += 60) for (let z = -62; z < 125; z += 60) {
    const px = x + (Math.round(z / 60) % 2 ? 30 : 0);
    if (!inPoly(ZONE, px, z) || underBridge(px, z, 26) || nearDeck(px, z, 6) || distToLine(ROAD, px, z) < 12 || distToLine(WALK, px, z) < 4) continue;
    if (Math.hypot(px - GARDEN_PATCH.x, z - GARDEN_PATCH.z) < GARDEN_PATCH.r + 5 || Math.hypot(px - WILD.x, z - WILD.z) < WILD.r + 4) continue;
    const l = Math.hypot(270 - px, 30 - z) || 1;
    post(px, z, (270 - px) / l, (30 - z) / l, 13, 46);
  }
  // the stone sculpture garden (stage.js): eight 7 m posts on a ring round its lawn, lamps leaning in
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.2, x = 166 + Math.cos(a) * 41, z = 428 + Math.sin(a) * 29; post(x, z, (166 - x) / 41, (428 - z) / 29, 11, 38); }
  // the Thủ Thiêm waterbus station and its plaza (pier.js frame: -x to the river, z along the bank), the Phúc Long café and the lawn
  // beside it: a waterfront row leaning inland, and an inland row over the plaza and the lawn
  const lean = (dx, dz) => { const [x0, z0] = pierAt(0, 0), [x1, z1] = pierAt(dx, dz); const l = Math.hypot(x1 - x0, z1 - z0); return [(x1 - x0) / l, (z1 - z0) / l]; };
  for (let lz = -42; lz <= 42; lz += 42) { const [x, z] = pierAt(-24, lz), [nx, nz] = lean(1, 0); post(x, z, nx, nz, 10, 34); }
  // Station plaza lights stay in the pier frame. The other row follows Nguyễn Thiện Thành.
  for (let lz = -60; lz <= 96; lz += 52) {
    const [x, z] = pierAt(50, lz), [nx, nz] = lean(-1, 0);
    post(x, z, nx, nz, 13, 44);
  }
  // Eastern footway, 0.7 m behind the 0.6 m kerb. Halfway between 12 m tree bays.
  const offset = asphaltWidth / 2 + 1.3;
  for (const p of walkLine(stationRoad, 48, 30)) {
    if (p.s > 180) break;
    post(p.x - p.nx * offset, p.z - p.nz * offset, p.nx, p.nz, 13, 44, 0.46);
  }
  // the lawn beside the temple's lotus ponds (kite flyers, picnic blankets) and the ponds' two long sides
  for (let x = 72; x < 112; x += 40) for (let z = 494; z < 566; z += 48) post(x + ((z / 48) % 2 ? 14 : 0), z, 1, 0, 13, 44);
  for (const x of [112.5, 170.5]) for (let z = 520; z < 556; z += 36) post(x, z, x < 140 ? 1 : -1, 0, 9, 28);
  // festoon: strings of warm bulbs sagging between neighbouring park posts, with the odd pink one
  const bulbs = [], pinks = [];
  for (let i = 0; i < parkHeads.length; i++) for (let j = i + 1; j < parkHeads.length; j++) {
    const [ax, ay, az] = parkHeads[i], [bx, by, bz] = parkHeads[j], d = Math.hypot(bx - ax, bz - az);
    if (d > 70 || d < 1 || (i * 7 + j * 13) % 5 !== 0) continue; // only a fifth of the neighbouring pairs get a string, so they stay a few accents
    const n = Math.round(d / 3);
    for (let k = 1; k < n; k++) {
      const t = k / n, sag = Math.sin(t * Math.PI) * (d * 0.07 + 0.4);
      (k % 5 === 0 ? pinks : bulbs).push(new THREE.SphereGeometry(0.13, 6, 4).translate(ax + (bx - ax) * t, ay + (by - ay) * t - sag, az + (bz - az) * t));
    }
  }
  const bulbMat = (color, k) => glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: color, emissiveIntensity: 0.3 }), color, k);
  if (bulbs.length) group.add(new THREE.Mesh(merge(bulbs), bulbMat(0xffd48a, 3.2)));
  if (pinks.length) group.add(new THREE.Mesh(merge(pinks), bulbMat(0xff7ac0, 3.2)));
  // glowing bollards every 7 m along both sides of the park path, each with a small amber pool
  const bol = [], bolPost = [], bolSpots = [];
  let rest = 0;
  for (let i = 0; i < PARK_PATH.length - 1; i++) {
    const [ax, az] = PARK_PATH[i], [bx, bz] = PARK_PATH[i + 1];
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    for (let d = rest; d < len; d += 7) for (const s of [-1, 1]) {
      const x = ax + dx * d - dz * 2.4 * s, z = az + dz * d + dx * 2.4 * s;
      // a dark bronze-green post on a round foot with a pale collar, and a small warm lens on top that only glows at night
      bolPost.push(cyl(0.17, 0.2, 0.06, 0x2f3a36, x, 0.03, z, 10), cyl(0.09, 0.12, 0.5, 0x3a4742, x, 0.31, z, 10), cyl(0.125, 0.125, 0.05, 0xc9b88f, x, 0.43, z, 10), cyl(0.12, 0.1, 0.05, 0x2f3a36, x, 0.58, z, 10));
      bol.push(new THREE.CylinderGeometry(0.075, 0.09, 0.14, 10).translate(x, 0.5, z));
      bolSpots.push({ x, y: 0.3, z, r: 3.6, hy: 0.55, halo: 0.4 });
    }
    rest = (rest + Math.ceil((len - rest) / 7) * 7) - len;
  }
  if (bol.length) {
    group.add(mesh(merge(bolPost)));
    group.add(new THREE.Mesh(merge(bol), bulbMat(0xffc27a, 2.4)));
    group.add(lightPools(bolSpots, { power: 0.75, color: 0xffb860 }));   // 0.32 → 0.75 (2026-12-20): with the pools lighting the grass itself, a bollard needed more to show its little pool
  }
  // the glass dome (garden.js: centre 222,-4, radius 24, rim 4.4 m): a glowing violet ring on its rim, a pink ring of floor
  // uplights washing the glass, and a bright finial on top
  const dome = { x: 222, z: -4, r: 24 };
  const domeMat = (c, k) => glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: c, emissiveIntensity: 0.25 }), c, k);
  group.add(new THREE.Mesh(new THREE.TorusGeometry(dome.r, 0.16, 6, 120).rotateX(Math.PI / 2).translate(dome.x, 4.5, dome.z), domeMat(0xb98aff, 3.4)));
  group.add(new THREE.Mesh(new THREE.TorusGeometry(dome.r * 0.64, 0.1, 6, 90).rotateX(Math.PI / 2).translate(dome.x, 13.3, dome.z), domeMat(0xff8ad0, 2.6)));
  group.add(new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8).translate(dome.x, 19.2, dome.z), domeMat(0xfff0d0, 4)));
  const up = [], upSpots = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, x = dome.x + Math.cos(a) * (dome.r + 1.6), z = dome.z + Math.sin(a) * (dome.r + 1.6);
    up.push(new THREE.CylinderGeometry(0.22, 0.28, 0.35, 8).translate(x, 0.18, z));
    upSpots.push({ x: dome.x + Math.cos(a) * (dome.r - 1.5), y: 0.3, z: dome.z + Math.sin(a) * (dome.r - 1.5), r: 7, hy: 0.4, halo: 0.9 });
  }
  group.add(new THREE.Mesh(merge(up), domeMat(0xff9ad8, 3)));
  group.add(lightPools(upSpots, { power: 0.45, color: 0xff9ad8 }));
  // the two side court blocks (kids' and practice courts beside the main D-Joy courts): a floodlight at each corner
  // leaning in, plus a cool white pool over every court
  const courtSpots = [];
  for (const p of PADS) {
    const c = Math.cos(p.ry), sn = Math.sin(p.ry);
    for (const [lx, lz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const ox = (p.w / 2 + 1.6) * lx, oz = (p.d / 2 + 1.6) * lz;
      const x = p.x + ox * c + oz * sn, z = p.z - ox * sn + oz * c, l = Math.hypot(p.x - x, p.z - z);
      post(x, z, (p.x - x) / l, (p.z - z) / l, 8, 22);
    }
    for (const [cx, cz] of p.courts) courtSpots.push({ x: p.x + cx * c + cz * sn, y: 0.4, z: p.z - cx * sn + cz * c, r: Math.max(p.w, 14) * 1.15, halo: 0 });
  }
  group.add(lightPools(courtSpots, { power: 0.8, color: 0xc4dcff }));
  // big floodlight masts over the fair plaza (carousel, picnic umbrellas, canopies, court lane): 18 m poles each carrying a bank of
  // six lamps, throwing a wide bright pool plus a bright halo, so the whole plaza reads as lit like a stadium apron
  const masts = [[145, 186], [188, 222], [140, 240], [196, 180]];
  const bank = [], bankPools = [];
  // each mast is built like a real high mast: a tapered 12-sided pole on a bolted base plate with a service door and a ladder, a
  // headframe with a catwalk ring and rail, and two steel frames that carry the floodlights (housing with cooling fins, a glowing lens, a
  // visor and a yoke), tilted down at the plaza. Lens panels are the only part that glows.
  const HOUSE = 0x3b4046, STEEL = 0x2a2e33, GALV = 0x8a9096;
  const put = (geo, aim, cx, cy, cz) => { geo.rotateY(aim); geo.translate(cx, cy, cz); return geo; };    // a part in the mast's local frame (+z toward the aim)
  const lamp = (lx, ly, lz, aim, cx, cz, tilt = 0.5) => {                                                    // one floodlight at local (lx, ly, lz)
    const t = (g) => { g.rotateX(tilt); g.translate(lx, ly, lz); return put(g, aim, cx, 0, cz); };
    dark.push(t(box(0.78, 0.48, 0.4, HOUSE)), t(box(0.84, 0.05, 0.12, GALV, 0, 0.28, 0.2)), t(box(0.7, 0.03, 0.22, STEEL, 0, 0.27, 0.3)));
    for (let f = -2; f <= 2; f++) dark.push(t(box(0.04, 0.4, 0.14, STEEL, f * 0.14, 0, -0.26)));          // cooling fins on the back
    bank.push(t(box(0.7, 0.4, 0.03, 0xffffff, 0, 0, 0.215)));                                             // the lens
    for (const sx of [-0.43, 0.43]) dark.push(t(box(0.05, 0.56, 0.12, STEEL, sx, 0, 0)));                 // the yoke arms
  };
  for (const [x, z] of masts) {
    if (inDjoy(x, z) || inCrescent(x, z)) continue;
    const aim = Math.atan2(158 - x, 190 - z);                                                               // toward the middle of the plaza
    dark.push(cyl(0.16, 0.3, 18, STEEL, x, 9, z, 12), cyl(0.55, 0.6, 0.18, STEEL, x, 0.09, z, 12), cyl(0.42, 0.4, 0.9, GALV, x, 0.63, z, 12));
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; dark.push(cyl(0.035, 0.035, 0.1, GALV, x + Math.cos(a) * 0.5, 0.23, z + Math.sin(a) * 0.5, 6)); }
    dark.push(put(box(0.32, 0.7, 0.04, 0x1e2124, 0, 0.9, 0.42), aim, x, 0, z));                             // service door
    for (const sx of [-0.1, 0.1]) dark.push(put(box(0.03, 15.5, 0.03, GALV, sx, 9.9, -0.3), aim, x, 0, z));  // ladder rails
    for (let y = 2.4; y < 17.4; y += 0.45) dark.push(put(box(0.24, 0.025, 0.025, GALV, 0, y, -0.3), aim, x, 0, z));
    dark.push(cyl(1.15, 1.15, 0.1, STEEL, x, 17.7, z, 12), cyl(0.3, 0.2, 0.4, STEEL, x, 17.9, z, 12));      // catwalk and the headframe collar
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; dark.push(cyl(0.02, 0.02, 0.8, GALV, x + Math.cos(a) * 1.12, 18.1, z + Math.sin(a) * 1.12, 4)); }
    dark.push(cyl(1.15, 1.15, 0.04, GALV, x, 18.5, z, 12));                                                  // rail on top of the posts
    // main frame (3 x 2 lamps) on a standing arm, a smaller one (2 x 2) the other way round
    for (const [side, cols, w] of [[1, 3, 1.15], [-1, 2, 1.1]]) {
      const ang = side > 0 ? aim : aim + 2.5;
      const fw = cols * w + 0.2, z0 = 1.35;
      dark.push(put(box(0.16, 0.16, z0, STEEL, 0, 18.9, z0 / 2), ang, x, 0, z), put(box(fw, 0.12, 0.12, STEEL, 0, 19.55, z0), ang, x, 0, z), put(box(fw, 0.12, 0.12, STEEL, 0, 18.35, z0), ang, x, 0, z));
      for (const ex of [-fw / 2, fw / 2]) dark.push(put(box(0.1, 1.3, 0.1, STEEL, ex, 18.95, z0), ang, x, 0, z));
      dark.push(put(rod(v3(0, 18.1, 0.1), v3(0, 18.9, z0), 0.04, 0.04, GALV, 5), ang, x, 0, z));            // brace to the pole
      for (let c = 0; c < cols; c++) for (const row of [0, 1]) lamp((c - (cols - 1) / 2) * w, 19.55 - 0.1 - row * 0.62, z0 + 0.25, ang, x, z);
    }
    // the floodlights aim at the middle of the plaza, so the pool lands out in front of the mast, not round its foot
    // (polish 2026-12-20); the halo stays on the lamp bank
    const toMid = Math.hypot(158 - x, 190 - z), throwD = Math.min(toMid, 26) * 0.7;
    const fx = (158 - x) / (toMid || 1) * throwD, fz = (190 - z) / (toMid || 1) * throwD;
    bankPools.push({ x: x + fx, y: 0.4, z: z + fz, r: 56, hy: 18.4, halo: 3.4, dx: fx, dz: fz });
  }
  if (bank.length) {
    group.add(new THREE.Mesh(merge(bank), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.4 }), 0xfff6e6, 4.2)));
    group.add(lightPools(bankPools, { power: 0.2, color: 0xfff1dc, falloff: 1.6 }));   // 0.3 burned the plaza paving white where masts overlap
  }
  // the river's edge, both banks: a thin warm kerb light and low pools along the bank, so the water's edge reads as one line of light
  // instead of vanishing between lamps. North bank follows EDGE inset 1.4 m; the south bank (sunflowers, fountain) follows riverAt
  const kerb = [], edgePools = [], inland = [];
  const bankLine = (pts) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az);
      if (len < 0.5 || underBridge((ax + bx) / 2, (az + bz) / 2, 20) || nearDeck((ax + bx) / 2, (az + bz) / 2, 6) || (az > 352.2 && az < 358.8 && ax > 40 && ax < 62)) continue;   // and none across the gangway opening
      kerb.push(rod(v3(ax, 0.55, az), v3(bx, 0.55, bz), 0.045, 0.045, 0xffffff, 5));
    }
  };
  const north = [];
  for (let i = 0; i < EDGE.length - 1; i++) {
    const [ax, az] = EDGE[i], [bx, bz] = EDGE[i + 1], len = Math.hypot(bx - ax, bz - az), nx = (bz - az) / len, nz = -(bx - ax) / len;
    for (let d = 0; d < len; d += 3) north.push([ax + (bx - ax) * (d / len) + nx * 1.4, az + (bz - az) * (d / len) + nz * 1.4]);
    for (let d = 4; d < len; d += 10) if (!underBridge(ax + (bx - ax) * (d / len), az + (bz - az) * (d / len), 20)) edgePools.push({ x: ax + (bx - ax) * (d / len) + nx * 3, y: 0.4, z: az + (bz - az) * (d / len) + nz * 3, r: 6.5, halo: 0 });
  }
  bankLine(north);
  const south = [];
  for (let z = 410; z <= 606; z += 3) south.push([riverAt(z) + 1.0, z]);
  bankLine(south);
  for (let z = 412; z <= 604; z += 9) edgePools.push({ x: riverAt(z) + 3.5, y: 0.4, z, r: 7, halo: 0 });
  for (let z = 420; z <= 600; z += 15) inland.push({ x: riverAt(z) + 11, y: 0.4, z, r: 10, halo: 0 }); // into the sunflower field
  if (kerb.length) group.add(new THREE.Mesh(merge(kerb), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffb868, emissiveIntensity: 0.2 }), 0xffb868, 2.2)));
  group.add(lightPools(edgePools, { power: 0.5, color: 0xffc888 }), lightPools(inland, { power: 0.4, color: 0xffe0a8 }));
  if (!dark.length) return group;
  group.add(mesh(merge(dark)));
  group.add(new THREE.Mesh(merge(heads), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d8, emissiveIntensity: 0.4 }), 0xfff2d8, 3.2)));
  group.add(lightPools(spots, { power: 0.45, color: 0xfff0d8, falloff: 1.6 }));
  if (cores.length) group.add(lightPools(cores, { power: 0.18, color: 0xfff0d8, falloff: 1.6 }));   // softer core: a glow under the head, not a spot
  return group;
}
