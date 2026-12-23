// The street front of The Opera Residence, after photos (infocanho.com, thuthiemproperty.com, the-metropole.vn): a band of tan fins
// along the top floor, tall glass bays between bays of angled balconies, a bronze canopy with a lit timber underside over the
// pavement and shops you can see into. The base is a U open to road D6 (level 1 plan, Google satellite): in its street-level court a
// drive loops round an oval island with the wavy gold sign wall "THE OPERA" in a dark pool, facing D6; each tower has its lobby there,
// lawns and trees lie toward the river, and a covered way leads through. Lengths are judged by eye; shop and lobby fittings are guesses.
import * as THREE from 'three';
import { box, cyl, rod, v3, merge, mesh, instances, canvasTexture, rng } from './kit.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { shadeTree, plant, shrub, flowerClump, leafMaterial } from './plants.js';

const TAN = 0xb08a5c, GOLD = 0xc6a066, FRAME = 0x4b4640, WOOD = 0xa56c3e, STONE = 0xd6cdbd, BLACK = 0x26282b;
export const FRONT_GLASS = 2.0;                                            // the shop windows stand this far back from the floor edge

export function operaFront({ sides, LOBBIES, PASS, N12, COURT, blob, GLASS_IN, inset, at: along, ringSlab, floor, ribbon, shell, blocks, fine, flat, pavers, railMat }) {
  const g = new THREE.Group(), r = rng(907), std = (o) => new THREE.MeshStandardMaterial(o);
  const metalM = std({ vertexColors: true, roughness: 0.42, metalness: 0.45 }), matteM = std({ vertexColors: true, roughness: 0.78 });
  const inM = std({ vertexColors: true, roughness: 0.7, emissive: 0xffc98a, emissiveIntensity: 0.1 });
  const backM = glowAtNight(std({ vertexColors: true, roughness: 0.8, emissive: 0xffc98a, emissiveIntensity: 0.12 }), 0xffc27a, 0.55);
  const lampM = glowAtNight(std({ color: 0xfff0d2, roughness: 0.4 }), 0xffc878, 2);
  const clear = std({ color: 0xb9d0d6, roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 1.3 });
  const glassM = std({ color: 0x86a9c2, roughness: 0.07, metalness: 0.82, envMapIntensity: 1.25 });
  const fins = [], panes = [], frame = [], slabs = [], guards = [], ins = [], back = [], lamps = [], shop = [], stone = [], green = [], bloom = [];

  // ---- the canopy that runs round the building, with its timber underside ----
  slabs.push(ringSlab(inset(-1.7), inset(-0.28), 5.16, 0.4, TAN), ringSlab(inset(-1.62), inset(-0.28), 4.75, 0.05, WOOD), ringSlab(inset(-0.28), inset(FRONT_GLASS + 0.1), 4.64, 0.05, WOOD));

  const WALLS = [0xe6d6bd, 0xd9b48c, 0xcfd6d0, 0xc9a98a, 0xe9dfe0, 0xb98f68], GOODS = [0xd8573f, 0xe9b44c, 0x4f8a6a, 0xf3ead8, 0x7a4a2e, 0x5b7fa6, 0xe08aa0];
  sides.forEach((s, i) => {
    if (s.len < 11) return;
    const at = (d, o) => along(s, d, o), mid = s.len / 2, bays = Math.max(1, Math.round(s.len / 6.2)), w = s.len / bays, lobby = (d) => LOBBIES.includes(i) && Math.abs(d - mid) < 12, way = (d) => PASS.some(([k, a, e]) => k === i && d > a && d < e);
    const put = (list, sx, sy, sz, c, d, y, o) => { const [x, z] = at(d, o); list.push(box(sx, sy, sz, c, x, y, z, s.ry)); };
    for (let d = 0.35; d < s.len - 0.2; d += 0.34) { const [x, z] = at(d, 0.42); fins.push({ x, y: 15.4, z, ry: s.turn, sx: 0.1, sy: 4.1, sz: 0.3 }); }     // the tan fin band
    put(frame, s.len, 0.14, 0.34, TAN, mid, 17.45, 0.42); put(frame, s.len, 0.14, 0.34, TAN, mid, 13.4, 0.42);
    for (let d = 1.55; d < s.len; d += 3.1) for (const o of [0.75, -1.1]) if ((!lobby(d) || o < 0) && !(way(d) && o < 0)) { const [x, z] = at(d, o); lamps.push(cyl(0.11, 0.11, 0.05, 0xfff0d2, x, 4.63 + (o > 0 ? 0.05 : -0.06), z, 10)); }
    for (let b = 0; b <= bays; b++) put(frame, 0.34, 12.1, 0.5, 0xb9b2a5, Math.min(s.len - 0.17, Math.max(0.17, w * b)), 11.4, 0.18);                         // pale uprights between the bays, as in the 2026 photos
    for (let b = 0; b < bays; b++) {
      const d = w * (b + 0.5), W = w - 0.36;
      if ((b + i) % 2) {                                                                                                                                  // a tall bay of glass, four panes wide
        for (let c = 0; c < 4; c++) for (let f = 0; f < 5; f++) { const [x, z] = at(d + ((c + 0.5) / 4 - 0.5) * W, 0.1 + r() * 0.02); panes.push({ x, y: 6.45 + f * 1.42, z, ry: s.turn + (r() - 0.5) * 0.022, sx: W / 4 - 0.05, sy: 1.37, sz: 0.05 }); }
        for (let c = 1; c < 4; c++) put(frame, 0.07, 7.3, 0.14, FRAME, d + (c / 4 - 0.5) * W, 9.4, 0.13);
        for (const y of [5.76, 9.02, 13.1]) put(frame, W, 0.3, 0.2, FRAME, d, y, 0.14);
      } else for (const y of [9.25, 5.95]) {                                                                                                               // an angled balcony on each of two floors
        const a = W / 2 - 0.1, ring = [at(d - a, 0.05), at(d - a * 0.5, 1.25), at(d + a * 0.5, 1.25), at(d + a, 0.05)];
        slabs.push(ringSlab(ring, null, y + 0.06, 0.34, 0xe9e4d8)); guards.push(ribbon(ring, y + 0.06, y + 1.06)); 
        for (let k = 0; k < 3; k++) slabs.push(rod(v3(ring[k][0], y + 1.09, ring[k][1]), v3(ring[k + 1][0], y + 1.09, ring[k + 1][1]), 0.035, 0.035, FRAME, 5));
        for (let k = 0; k < 3; k++) { const [ax, az] = ring[k], [bx, bz] = ring[k + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.8)); for (let q = k ? 1 : 0; q <= n; q++) slabs.push(box(0.045, 1.05, 0.045, 0xd8d3c8, ax + (bx - ax) * q / n, y + 0.56, az + (bz - az) * q / n, s.ry)); }   // pale posts between the panes
        const [lx, lz] = at(d, -1.6); lamps.push(cyl(0.13, 0.13, 0.05, 0xfff0d2, lx, y + 2.72, lz, 10));
        if ((b + y) % 3 < 1.5) { const [px, pz] = at(d + a * 0.45, 0.75); green.push({ x: px, y: y + 0.06, z: pz, s: 0.55, ry: b * 2 }); }
      }

      // ---- the shops ----
      if (lobby(d) || way(d)) continue;
      const k = (b + i) % 6;
      put(back, W + 0.3, 4.1, 0.06, WALLS[k], d, 2.45, -GLASS_IN + 0.06); put(ins, 0.12, 4.1, 1.55, WALLS[(k + 1) % 6], d - w / 2, 2.45, -GLASS_IN + 0.8);
      if (k === 0 || k === 1 || k === 5) {                                                                                                                 // café, bakery, bistro: a counter, cups and cakes, shelves of bottles
        put(ins, W * 0.55, 1.0, 0.5, 0x6b4a32, d - W * 0.15, 0.87, -GLASS_IN + 0.75); put(ins, W * 0.58, 0.06, 0.58, 0xf0e8da, d - W * 0.15, 1.4, -GLASS_IN + 0.75);
        for (let q = 0; q < 7; q++) put(ins, 0.16, 0.14 + r() * 0.2, 0.16, r.pick(GOODS), d - W * 0.38 + q * 0.38, 1.55, -GLASS_IN + 0.75);
        for (const o of [-0.25, 0.25]) { const [x, z] = at(d + W * o, -GLASS_IN + 0.95); ins.push(cyl(0.012, 0.012, 1.1, BLACK, x, 4.0, z, 4), cyl(0.05, 0.22, 0.2, 0x3a3230, x, 3.4, z, 12)); lamps.push(cyl(0.14, 0.14, 0.05, 0xfff0d2, x, 3.29, z, 10)); }
      }
      for (const y of [1.9, 2.5, 3.1]) {
        put(ins, W * 0.8, 0.05, 0.3, WOOD, d + W * 0.06, y, -GLASS_IN + 0.25);
        for (let q = -5; q <= 5; q++) if (r() < 0.8) { const h = 0.14 + r() * 0.28; put(ins, 0.12 + r() * 0.16, h, 0.18, k === 3 ? r.pick([0x4f8a3a, 0xe08aa0, 0xf3ead8, 0xe9b44c]) : r.pick(GOODS), d + W * 0.06 + q * W * 0.072, y + 0.03 + h / 2, -GLASS_IN + 0.25); }
      }
      if (k === 2 || k === 4) { put(ins, 0.9, 1.7, 0.08, 0xc0573f, d + W * 0.28, 1.5, -GLASS_IN + 1.0); put(ins, 1.5, 0.45, 0.6, 0xe9dfcf, d - W * 0.22, 0.6, -GLASS_IN + 0.95); }
      // the window: thin bronze frames, a double door with long pulls in the middle, a stone foot
      const [gx, gz] = at(d, -FRONT_GLASS); shop.push(box(W, 3.45, 0.04, 0xffffff, gx, 2.12, gz, s.ry));
      for (const q of [-0.5, -0.17, 0, 0.17, 0.5]) put(frame, 0.07, 3.5, 0.12, 0x6a5238, d + q * W, 2.12, -FRONT_GLASS);
      put(frame, W, 0.09, 0.14, 0x6a5238, d, 3.86, -FRONT_GLASS); put(frame, W, 0.07, 0.12, 0x6a5238, d, 2.85, -FRONT_GLASS);
      for (const e of [-1, 1]) { put(frame, W * 0.33, 0.22, 0.16, 0x4a3b2c, d + e * W * 0.335, 0.46, -FRONT_GLASS); put(frame, 0.045, 1.3, 0.05, GOLD, d + e * 0.12, 1.5, -FRONT_GLASS + 0.1); }
      // a low stone planter with real shrubs between the columns, left open at the door
      for (const e of [-1, 1]) { put(stone, W * 0.27, 0.5, 0.75, STONE, d + e * W * 0.31, 0.6, -0.5); for (let q = -1; q <= 1; q++) { const [x, z] = at(d + e * W * 0.31 + q * 0.5, -0.5); (q || r() < 0.4 ? green : bloom).push({ x, y: 0.78, z, s: 0.55 + r() * 0.15, ry: r() * 6 }); } }
    }
  });
  g.add(blocks(fins, std({ color: TAN, roughness: 0.55, metalness: 0.25 })), blocks(panes, glassM, false), mesh(flat(frame), metalM), mesh(flat(slabs), matteM), mesh(flat(stone), matteM), fine(new THREE.Mesh(merge(guards), railMat)));
  const lampsMesh = mesh(flat(lamps), lampM), backMesh = mesh(flat(back), backM), windows = new THREE.Mesh(merge(shop), clear); lampsMesh.castShadow = backMesh.castShadow = false;
  g.add(lampsMesh, backMesh, fine(mesh(flat(ins), inM), windows));

  // ---- the main door: a deep bronze canopy, a glass lobby, grey stone setts ----
  const setts = pavers(0x8b8c8b, 32, 16, 0.1, '#5d5e5e'); setts.repeat.set(1 / 3.2, 1 / 3.2);
  const settM = std({ map: setts, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const clearA = [], doors = [];
  for (const i of LOBBIES) {
    const s = sides[i], door = new THREE.Group(); door.position.set((s.x + s.x2) / 2, 0, (s.z + s.z2) / 2); door.rotation.y = s.turn;
    const m = [], li = [], lob = [], wall = [], gl = [], F = -FRONT_GLASS, B = -GLASS_IN + 0.1, Q = 12;
    m.push(box(Q * 2 + 1, 0.34, 7.2, TAN, 0, 5.12, 1.6), box(Q * 2 + 1.2, 0.1, 7.4, GOLD, 0, 5.32, 1.6));
    for (let x = -Q - 0.2; x <= Q + 0.21; x += 0.3) m.push(box(0.17, 0.09, 6.9, WOOD, x, 4.9, 1.6));                                                        // the slatted timber underside
    for (const x of [-9.6, -5.8, -2, 2, 5.8, 9.6]) for (const z of [0.4, 3.8]) li.push(cyl(0.16, 0.16, 0.06, 0xfff0d2, x, 4.84, z, 12));
    for (const x of [-10.6, 10.6]) for (const k of [-0.24, 0.24]) m.push(box(0.2, 4.7, 0.44, 0x7a6246, x + k, 2.5, 4.4), box(0.9, 0.3, 0.7, 0x3a3a3c, x, 0.3, 4.4));
    for (let x = -Q; x <= Q + 0.01; x += 1.5) if (Math.abs(x) > 1) m.push(box(0.09, 4.2, 0.18, 0x6a5238, x, 2.45, F));
    m.push(box(Q * 2, 0.12, 0.2, 0x6a5238, 0, 3.5, F), box(Q * 2, 0.2, 0.24, 0x3a3230, 0, 0.44, F), box(Q * 2, 0.1, 2, 0xe6dfd2, 0, 0.36, F - 0.8));
    gl.push(box(Q * 2 - 0.1, 4.1, 0.04, 0xffffff, 0, 2.5, F));
    m.push(cyl(1.5, 1.5, 0.32, 0x4a3b2c, 0, 2.95, F + 0.1, 32), cyl(1.52, 1.52, 0.08, 0x3a3230, 0, 0.4, F + 0.1, 32));                                       // the revolving door
    for (let a = 0; a < 4; a++) { const q = a * Math.PI / 2 + 0.5; m.push(box(0.05, 2.35, 0.05, GOLD, Math.cos(q) * 1.42, 1.6, F + 0.1 + Math.sin(q) * 1.42)); gl.push(box(1.4, 2.3, 0.03, 0xffffff, Math.cos(q) * 0.7, 1.6, F + 0.1 + Math.sin(q) * 0.7, -q)); }
    wall.push(box(Q * 2, 4.3, 0.06, 0xe2cfae, 0, 2.5, B)); for (let x = -Q + 0.2; x < Q; x += 0.44) if (Math.abs(x) > 3.2) lob.push(box(0.09, 4.1, 0.1, 0xb8925c, x, 2.45, B + 0.08));
    lob.push(box(6, 4.1, 0.05, 0x5b4636, 0, 2.45, B + 0.05), box(3.6, 1.05, 0.55, 0x3a3230, -6.4, 0.92, B + 0.65), box(3.8, 0.07, 0.65, 0xf0e8da, -6.4, 1.48, B + 0.65)); wall.push(box(3.3, 0.5, 0.03, 0xffe2ae, -6.4, 0.95, B + 0.94));
    for (const x of [5, 7.2]) { lob.push(box(0.95, 0.35, 0.75, 0x4f7a6c, x, 0.62, B + 0.75), box(0.95, 0.6, 0.18, 0x4f7a6c, x, 0.98, B + 0.45), box(0.14, 0.5, 0.75, 0x426a5d, x - 0.42, 0.75, B + 0.75), box(0.14, 0.5, 0.75, 0x426a5d, x + 0.42, 0.75, B + 0.75)); }
    lob.push(cyl(0.35, 0.35, 0.05, 0xe9dfcf, 6.1, 0.85, B + 0.85, 16), cyl(0.05, 0.05, 0.45, GOLD, 6.1, 0.62, B + 0.85, 8));
    for (let k = 0; k < 9; k++) { const x = -1.6 + k * 0.4, y = 3.5 + 0.35 * Math.sin(k * 1.9); lob.push(cyl(0.01, 0.01, 4.5 - y, GOLD, x, (4.5 + y) / 2, B + 0.7, 4)); li.push(cyl(0.07, 0.1, 0.3, 0xfff0d2, x, y, B + 0.7, 10)); }   // a falling row of glass lights
    const back2 = mesh(flat(wall), backM), li2 = mesh(flat(li), lampM); back2.castShadow = li2.castShadow = false;
    door.add(mesh(flat(m), metalM), li2, back2, mesh(flat(lob), inM), new THREE.Mesh(merge(gl), clear));
    doors.push(door); g.add(door);
  }
  const word = (text, w, h, px, big) => {                                                                                                                     // white capitals, cut out; the first O of a big word stands taller
    const tex = canvasTexture(1024, Math.round(1024 * h / w), (c, W, H) => {
      c.clearRect(0, 0, W, H); c.fillStyle = '#ffffff'; c.textBaseline = 'alphabetic';
      const parts = big ? [['THE ', px], ['O', px * 1.75], ['PERA', px]] : [[text, px]], font = (p) => `500 ${p}px "Gill Sans", Optima, Georgia, serif`;
      let W0 = 0; for (const [t, p] of parts) { c.font = font(p); W0 += c.measureText(t).width; }
      let x = (W - W0) / 2; for (const [t, p] of parts) { c.font = font(p); c.fillText(t, x, H * 0.5 + px * 0.36 + (p - px) * 0.18); x += c.measureText(t).width; }
    }, { repeat: false });
    const mat = glowAtNight(std({ map: tex, transparent: true, alphaTest: 0.35, roughness: 0.4, color: 0xffffff }), 0xfff1d6, 0.9), o = new THREE.Group();
    for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), k === 3 ? mat : std({ map: tex, alphaTest: 0.35, color: 0x9c978c, roughness: 0.6 })); p.position.z = k * 0.03; o.add(p); }
    return o;
  };
  doors.forEach((door) => { const name = word('THE OPERA RESIDENCE', 9, 0.62, 58); name.position.set(0, 5.78, 5.0); door.add(name); });

  // ---- the sign wall: gold fins rising and falling like a wave, white letters, a black pool with low jets ----
  const court = new THREE.Group(); court.position.set(COURT.x, 0, COURT.z); court.rotation.y = COURT.ry; g.add(court);
  const ISLE = { x: 13.4, z: -1.5, rx: 4.3, rz: 12 };
  {
    const wave = new THREE.Group(), D = 14.6; wave.position.set(ISLE.x + 1.9, 0.2, ISLE.z); wave.rotation.y = Math.PI / 2;                                  // it faces D6
    const rim = [], gold = [], jets = [], hill = (x) => 1.3 + 0.42 * Math.sin(x * 0.95 + 0.6) + 0.22 * Math.sin(x * 2.1 + 1.4) + 0.35 * Math.exp(-((x + 0.4) ** 2) / 7);
    for (const z of [-1.15, 1.15]) rim.push(box(D, 0.42, 0.26, BLACK, 0, 0.21, z)); for (const x of [-D / 2 + 0.13, D / 2 - 0.13]) rim.push(box(0.26, 0.42, 2.3, BLACK, x, 0.21, 0));
    rim.push(box(D - 0.3, 0.12, 2.1, 0x141719, 0, 0.1, 0));
    for (let x = -D / 2 + 0.75, k = 0; x < D / 2 - 0.7; x += 0.17, k++) { const h = hill(x) * (k % 2 ? 0.93 : 1); gold.push(box(0.085, h, 0.26, k % 2 ? 0xb58d55 : GOLD, x, 0.3 + h / 2, -0.5 + (k % 2) * 0.16)); }
    for (let x = -D / 2 + 1; x < D / 2 - 0.8; x += 0.9) jets.push(cyl(0.012, 0.03, 0.34, 0xffffff, x, 0.5, 0.62, 6), cyl(0.07, 0.09, 0.02, 0xffffff, x, 0.34, 0.62, 10));
    const water = new THREE.Mesh(new THREE.PlaneGeometry(D - 0.5, 2.05).rotateX(-Math.PI / 2), std({ color: 0x1b3138, roughness: 0.05, metalness: 0.75, envMapIntensity: 1.3 })); water.position.y = 0.33;
    const jm = mesh(flat(jets), std({ color: 0xf4fbff, roughness: 0.2, transparent: true, opacity: 0.75 })); jm.castShadow = false;
    const strip = mesh(box(D - 1.2, 0.05, 0.08, 0xfff0d2, 0, 0.37, -0.12), lampM); strip.castShadow = false;                                               // a warm line of light at the foot of the fins
    const opera = word('THE OPERA', 6.6, 1.65, 118, true); opera.position.set(-0.2, 1.22, -0.16);
    wave.add(mesh(flat(rim), std({ vertexColors: true, roughness: 0.3, metalness: 0.2 })), mesh(flat(gold), metalM), water, jm, strip, opera);
    court.add(wave);
  }

  // ---- the court: grey setts, the oval island, lawns and trees toward the river, the covered way ----
  {
    const { x0, x1, half, g0, g1 } = COURT, dark = [], lawn = [], trees = [], bushes = [], flowers = [], posts = [], caps = [];
    const ground = shell(floor([[x0 - 0.2, -half - 0.2], [x0 - 0.2, half + 0.2], [x1 + 0.2, half + 0.2], [x1 + 0.2, g1 + 0.1], [53.4, g1 + 0.1], [53.9, g0 - 0.1], [x1 + 0.2, g0 - 0.1], [x1 + 0.2, -half - 0.2]], 0.2), settM); ground.castShadow = false; court.add(ground);
    const stadium = (o) => Array.from({ length: 56 }, (_, i) => { const a = (i / 56) * Math.PI * 2, R = ISLE.rx + o, L = ISLE.rz - ISLE.rx; return [ISLE.x + Math.cos(a) * R, ISLE.z + Math.sin(a) * R + (Math.sin(a) >= 0 ? L : -L)]; });
    dark.push(ringSlab(stadium(0), stadium(-0.35), 0.56, 0.4, BLACK), ringSlab(stadium(6.1), stadium(5.9), 0.225, 0.03, 0xd9d3c6), ringSlab(stadium(0.75), stadium(0.55), 0.225, 0.03, 0xd9d3c6)); lawn.push(floor(stadium(-0.3), 0.5));
    const bed = (x, z, rx, rz, seed) => { const ring = blob(x, z, rx, rz, seed); dark.push(ringSlab(blob(x, z, rx + 0.22, rz + 0.22, seed), blob(x, z, rx - 0.05, rz - 0.05, seed), 0.46, 0.3, 0xb9b2a4)); lawn.push(floor(ring, 0.42));
      const n = Math.round((rx + rz) * 4.2); for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, w = 0.8 + r() * 0.08; (k % 7 < 2 ? flowers : bushes).push({ x: x + Math.cos(a) * rx * w, y: 0.42, z: z + Math.sin(a) * rz * w, s: 0.62 + r() * 0.3, ry: r() * 6 }); } };
    bed(-2.2, -14.2, 4.2, 7.2, 1.3); bed(-1.8, 13.6, 4.4, 7.4, 3.4); bed(2.4, -2.4, 1.9, 2.3, 2.1);
    trees.push({ x: -3, y: 0.4, z: -17.6, s: 0.72, ry: 1 }, { x: -1.4, y: 0.4, z: -11, s: 0.62, ry: 2.4 }, { x: -2.6, y: 0.4, z: 10.6, s: 0.66, ry: 4 }, { x: -1.4, y: 0.4, z: 17.2, s: 0.74, ry: 5.2 }, { x: 2.4, y: 0.4, z: -2.4, s: 0.55, ry: 0.6 },
      { x: ISLE.x - 0.4, y: 0.5, z: ISLE.z - 9.3, s: 0.5, ry: 3 }, { x: ISLE.x - 0.4, y: 0.5, z: ISLE.z + 9.3, s: 0.5, ry: 0.4 }, { x: ISLE.x - 2, y: 0.5, z: ISLE.z, s: 0.42, ry: 2 });
    for (let z = -10; z <= 10; z += 0.85) { bushes.push({ x: ISLE.x - 3 + (Math.abs(z) > 8 ? 1.6 : 0), y: 0.5, z: ISLE.z + z, s: 0.62 + r() * 0.2, ry: r() * 6 }); if (Math.abs(z) < 7.4) bushes.push({ x: ISLE.x - 0.3, y: 0.5, z: ISLE.z + z, s: 0.6 + r() * 0.2, ry: r() * 6 }); }
    for (const e of [-1, 1]) for (let k = 0; k < 8; k++) flowers.push({ x: ISLE.x + 0.6 + (k % 3) * 0.7, y: 0.5, z: ISLE.z + e * (8.2 + (k % 4) * 0.7), s: 0.6, ry: k });
    for (const [x, z] of [[4.4, -8.6], [4.4, 5.6], [-6.6, -5.6], [-6.6, 6], [24.8, -8.8], [24.8, 6.4], [36, -7.5], [36, 4.5], [50, -7.5], [50, 4.5]]) { posts.push(cyl(0.07, 0.09, 0.85, BLACK, x, 0.62, z, 10)); caps.push(cyl(0.09, 0.09, 0.14, 0xfff0d2, x, 1.1, z, 10)); }
    for (const [x, z, ry] of [[3.4, -9.6, 1.35], [3.2, 7, 1.75]]) { posts.push(box(1.9, 0.08, 0.5, WOOD, x, 0.66, z, ry)); for (const e of [-0.7, 0.7]) posts.push(box(0.08, 0.44, 0.46, BLACK, x + Math.cos(ry) * e, 0.42, z - Math.sin(ry) * e, ry)); }
    // the covered way through to the river side
    const [a, b] = PASS.map(([k, d0, d1]) => [along(sides[k], d0, 0), along(sides[k], d1, 0)]), wayRing = [a[1], b[0], b[1], a[0]], wb = [], wl = [];
    const wayFloor = shell(floor(wayRing, 0.235), settM); g.add(wayFloor); wb.push(ringSlab(wayRing, null, 4.72, 0.1, WOOD));
    for (const [p, q, e] of [[a[1], b[0], 1], [a[0], b[1], -1]]) {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, ry = Math.atan2(-uz, ux), mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
      wb.push(box(L - 0.4, 4.5, 0.3, 0xcdbfa8, mx, 2.45, mz, ry));
      const inx = ((e > 0 ? a[0][0] - a[1][0] : a[1][0] - a[0][0])) / 12.85, inz = ((e > 0 ? a[0][1] - a[1][1] : a[1][1] - a[0][1])) / 12.85;
      for (let d = 1; d < L - 1; d += 0.42) if (d % 7 < 5.2) wb.push(box(0.12, 4.3, 0.12, TAN, p[0] + ux * d + inx * 0.22, 2.4, p[1] + uz * d + inz * 0.22, ry));
      for (let d = 4; d < L - 2; d += 5) wl.push(cyl(0.14, 0.14, 0.06, 0xfff0d2, p[0] + ux * d + inx * 3, 4.6, p[1] + uz * d + inz * 3, 12));
    }
    const wlm = mesh(flat(wl), lampM), cm = mesh(flat(caps), lampM); wlm.castShadow = cm.castShadow = false; g.add(mesh(flat(wb), matteM), wlm);
    court.add(mesh(flat(dark), matteM), shell(merge(lawn.map((q) => (q.index ? q.toNonIndexed() : q))), std({ color: 0x5f9a2e, roughness: 0.95 })), mesh(flat(posts), matteM), cm, plant(shadeTree(87, [0x3f8a1e, 0x5a9e26]), trees, false));
    court.add(fine(instances(shrub(617, [0x3f8a1e, 0x58a522, 0x79b13c]), leafMaterial, bushes, false), instances(flowerClump(619, 0xf6efe2), leafMaterial, flowers, false)));
  }

  // ---- café tables on the N12 pavement ----
  const s = sides[N12], mid = s.len / 2, at = (d, o) => along(s, d, o);
  const cafe = [];
  for (const d of [mid + 18, mid + 21.6, mid + 25.2, mid + 28.8]) {
    const [x, z] = at(d, 3.1); cafe.push(cyl(0.36, 0.36, 0.04, 0xe9dfcf, x, 0.92, z, 20), cyl(0.035, 0.035, 0.72, BLACK, x, 0.55, z, 8), cyl(0.22, 0.24, 0.03, BLACK, x, 0.19, z, 14), cyl(0.035, 0.03, 0.09, 0xffffff, x + 0.12, 0.985, z, 10), cyl(0.035, 0.03, 0.09, 0xffffff, x - 0.1, 0.985, z + 0.08, 10));
    for (const e of [-1, 1]) {
      const [cx, cz] = at(d + e * 0.78, 3.1), [bx, bz] = at(d + e * 0.99, 3.1);
      cafe.push(box(0.44, 0.05, 0.44, WOOD, cx, 0.62, cz, s.ry), box(0.04, 0.42, 0.42, WOOD, bx, 0.88, bz, s.ry));
      for (const p of [-0.18, 0.18]) for (const q of [-0.18, 0.18]) { const [lx, lz] = at(d + e * 0.78 + p, 3.1 + q); cafe.push(cyl(0.018, 0.018, 0.45, BLACK, lx, 0.39, lz, 5)); }
    }
  }
  g.add(mesh(flat(cafe), matteM));
  g.add(fine(instances(shrub(611, [0x4a8f2a, 0x5fa534, 0x79b13c]), leafMaterial, green, false), instances(flowerClump(613, 0xf4efe6), leafMaterial, bloom, false)));
  const c = Math.cos(COURT.ry), n = Math.sin(COURT.ry), spot = (x, z, rr, y = 0.27) => ({ x: COURT.x + x * c + z * n, y, z: COURT.z - x * n + z * c, r: rr, halo: 0.25, hy: 4 });
  g.add(lightPools([spot(3, -22, 5), spot(10, -22, 5), spot(17, -22, 5), spot(3, 22, 5), spot(10, 22, 5), spot(17, 22, 5), spot(18.6, -6, 3.4), spot(18.6, -1.5, 3.4), spot(18.6, 3, 3.4), spot(4, -8.6, 3), spot(4, 5.6, 3), spot(36, -1.5, 4)], { power: 0.7, color: 0xffd9a0 }));
  return g;
}
