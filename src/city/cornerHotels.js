// The river-road row from the Renaissance to Hotel Majestic, each on its mapped plot (OSM rings 1003, 126, 129, 130). Which name stands on which
// plot was read from the pins on Google's satellite view (2026).
//   Liberty Central Saigon Riverside (ring 1003): photos on app.starinnsuitesandretreat.com, bevivu.com and libertycentralsaigon.com: a slim blue-grey
//   tower over a five-storey glass front in three bays, a wide canopy, a blank white wall to the south with the name at the top.
//   Riverside Hotel (ring 126): photos on app.vntrip.vn and booking.com: five floors, a gable over the middle, half columns, relief panels, arched
//   windows on the top floor, a teal canopy over the door.
//   The long corner block with the RuNam café (ring 129): photos on tphcm.chinhphu.vn and runamdor.com.vn: cream frame with deep square openings, a
//   round corner, a wide white canopy ring over the green café front. The other tenants' signs are left off.
//   Hotel Majestic (1925, ring 130): photos on thevendry.com and majesticsaigon.com: cream front that bends round the corner, a row of arches under a
//   flared, lit canopy, a blue half-moon sign over the door, four floors of small balconies, an attic floor and the name on the corner parapet.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, merge, mesh, paint, rng, inside, canvasTexture } from './kit.js';
import { glowAtNight, floodlit } from './paint.js';
import { coatedGlass } from './materials.js';
import { arch } from './melinhhotels.js';
import { shopPane, shopMaterial } from './melinhsquare.js';
import { tiledRoof } from './harbourCorner.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, side: THREE.DoubleSide, ...o });
export const clean = (p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; };

// a small leafy plant for boxes and roofs, called like box(): pointed leaves in three greens that arch out of the soil, now and then a flower.
// About 30 triangles, so it costs little more than the green blocks it replaces.
let leafNo = 0;
export function tuft(w, h, d, color, x = 0, y = 0, z = 0, ry = 0) {
  const p = [], c = [], n = [], q = rng(1000 + (leafNo++ % 97)), base = new THREE.Color(color), bloom = new THREE.Color([0xe2557a, 0xf6c945, 0xffffff, 0xe8743e][leafNo % 4]), A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(), flowers = leafNo % 3 === 0;
  for (let i = 0; i < 15; i++) {
    const a = ry + i * 2.4 + q() * 0.6, out = 0.25 + q() * 0.5, up = -0.5 + (1 - out * 0.7) * (0.85 + q() * 0.4), len = 0.42 + q() * 0.25, co = Math.cos(a), si = Math.sin(a), wide = 0.15 + q() * 0.07;
    const root = [co * out * 0.35, -0.5 + q() * 0.25, si * out * 0.35], tip = [co * (out + len * 0.5), up, si * (out + len * 0.5)], mid = [(root[0] + tip[0]) / 2, (root[1] + tip[1]) / 2 + 0.16, (root[2] + tip[2]) / 2];
    const l = [mid[0] - si * wide, mid[1], mid[2] + co * wide], r = [mid[0] + si * wide, mid[1], mid[2] - co * wide], P = [root, l, r, l, tip, r].map(([u, v, t]) => [x + u * w * 1.15, y + v * h * 1.25, z + t * d * 1.15]);
    const tone = flowers && i % 4 === 0 ? bloom : base.clone().multiplyScalar(0.75 + q() * 0.55);
    A.set(P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]); B.set(P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]); N.crossVectors(A, B).normalize(); if (N.y < 0) N.negate(); N.y += 0.5; N.normalize();
    P.forEach((v, k) => { p.push(...v); n.push(N.x, N.y, N.z); const f = k === 0 ? 0.55 : 1; c.push(tone.r * f, tone.g * f, tone.b * f); });
  }
  const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); return g;
}

// a street front as a line of points with a rounded corner; at(s) gives the place s metres along it, turned so +z looks at the street
export function front(a, b, corner, c, d) {   // with two points only: a straight front
  const pts = [a];
  if (!corner) pts.push(b); else for (let i = 0; i <= 14; i++) { const t = i / 14, u = 1 - t; pts.push([u * u * b[0] + 2 * u * t * corner[0] + t * t * c[0], u * u * b[1] + 2 * u * t * corner[1] + t * t * c[1]]); }
  if (corner) pts.push(d);
  const run = [0]; for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const at = (s) => {
    let i = 1; while (i < run.length - 1 && run[i] < s) i++;
    const p = pts[i - 1], q = pts[i], L = run[i] - run[i - 1], k = (s - run[i - 1]) / L, tx = (q[0] - p[0]) / L, tz = (q[1] - p[1]) / L;
    return { x: p[0] + (q[0] - p[0]) * k, z: p[1] + (q[1] - p[1]) * k, nx: tz, nz: -tx, ry: Math.atan2(tz, -tx) };
  };
  const put = (s, g) => { const o = at(s); return g.rotateY(o.ry).translate(o.x, 0, o.z); };
  // a moulding or canopy: the profile [out, y] drawn along the front from s0 to s1
  const sweep = (profile, s0, s1, color) => {
    const cuts = [s0, ...run.filter((r) => r > s0 + 0.01 && r < s1 - 0.01), s1], pos = [];
    const dirs = cuts.map((s) => { const m = at(Math.max(s - 0.02, 0)), n = at(Math.min(s + 0.02, run[run.length - 1])), x = m.nx + n.nx, z = m.nz + n.nz, L = Math.hypot(x, z), o = at(s); return [o.x, o.z, x / L, z / L]; });
    const P = (i, k) => [dirs[i][0] + dirs[i][2] * profile[k][0], profile[k][1], dirs[i][1] + dirs[i][3] * profile[k][0]];
    for (let i = 0; i < cuts.length - 1; i++) for (let k = 0; k < profile.length - 1; k++) { const A = P(i, k), B = P(i + 1, k), C = P(i, k + 1), D = P(i + 1, k + 1); pos.push(...A, ...C, ...B, ...B, ...C, ...D); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    return paint(g, color);
  };
  const band = (y, h, out, s0, s1, color) => sweep([[0, y], [out, y], [out, y + h], [0, y + h]], s0, s1, color);
  const inset = (d) => pts.map(([x, z], i) => { const a = at(Math.max(run[i] - 0.02, 0)), b = at(Math.min(run[i] + 0.02, run[run.length - 1])), X = a.nx + b.nx, Z = a.nz + b.nz, L = Math.hypot(X, Z); return [x - X / L * d, z - Z / L * d]; });
  return { pts, inset, L: run[run.length - 1], at, put, sweep, band, mid: corner ? (run[1] + run[run.length - 2]) / 2 : run[1] / 2 };
}
export const solid = (ring, y0, y1, color) => clean(paint(new THREE.ExtrudeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0), color));

const MAJ = front([-410.3, 725.3], [-366, 764.6], [-350.8, 778], [-352.3, 793], [-355.8, 835]);
const MAJ_RING = [...MAJ.pts, [-378.3, 833.1], [-376.8, 812.4], [-381.6, 811.8], [-380.3, 797.8], [-381.4, 791.9], [-384.8, 787.6], [-392, 794.9], [-401.5, 786.6], [-386.7, 770.7], [-422.1, 737.8]];
const RIV = front([-342.5, 671.4], [-345.2, 711.2]);
const RIV_RING = [...RIV.pts, [-360.4, 709.4], [-362.5, 709.1], [-365.6, 697.2], [-368.9, 697], [-368.5, 690.9], [-360.2, 691.2], [-359.2, 670.8]];
const RUN = front([-345.2, 711.6], [-347.3, 742], [-347.9, 755.7], [-357.5, 746.7], [-406.1, 702.1]);
const RUN_RING = [...RUN.pts, [-406.4, 694], [-400.9, 683.9], [-375.4, 707.6], [-370.7, 711.9], [-371.3, 718], [-361.8, 725.7], [-360.4, 709.8]];
const LIB = front([-341, 648.6], [-342.5, 671]);
const LIB_RING = [...LIB.pts, [-359.2, 670.3], [-369.4, 669.9], [-369, 662.2], [-363.1, 662.2], [-362.5, 648]];
export const cornerWalls = () => [MAJ_RING, RIV_RING, RUN_RING, LIB_RING];
export const inCornerRow = (x, z) => [[-355.5, 659], [-355.5, 690.5], [-376.5, 717]].some(([a, b]) => Math.hypot(x - a, z - b) < 6);   // middles of the mapped plots built here

function letters(list, text, F, s, y, out, size, pitch, ink = '#fff3cf') {   // single letters standing along the bend
  const n = text.length;
  const map = canvasTexture(128 * n, 160, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = ink; c.font = '700 132px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; [...text].forEach((ch, i) => c.fillText(ch, 64 + i * 128, 84)); }, { repeat: false });
  const parts = [...text].map((ch, i) => {
    const g = new THREE.PlaneGeometry(size, size * 1.25), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) + i) / n);
    return F.put(s - (i - (n - 1) / 2) * pitch, g.translate(0, y, out));
  });
  const m = glowAtNight(new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.5 }), 0xffd98a, 1.1); m.emissiveMap = map;
  list.add(new THREE.Mesh(mergeGeometries(parts), m));
}
export function board(text, w, h, ink, bg, round) {
  const map = canvasTexture(1024, Math.round(1024 * h / w), (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch); c.fillStyle = bg; if (round) { c.beginPath(); c.ellipse(cw / 2, ch, cw / 2, ch, 0, Math.PI, 0); c.fill(); } else c.fillRect(0, 0, cw, ch);
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
    text.forEach((t, i) => { let z = ch * (round ? 0.26 : 0.62); c.font = `700 ${z}px Georgia, serif`; z = Math.min(z, z * cw * (round ? 0.6 : 0.88) / c.measureText(t).width); c.font = `700 ${z}px Georgia, serif`; c.fillText(t, cw / 2, round ? ch * (0.46 + i * 0.3) : ch * 0.54); });
  }, { repeat: false });
  const m = glowAtNight(new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.4, roughness: 0.5 }), 0xfff0d0, 0.6); m.emissiveMap = map;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}
export const stand = (F, s, o, y, out) => { const p = F.at(s); o.position.set(p.x + p.nx * out, y, p.z + p.nz * out); o.rotation.y = p.ry; return o; };

// plain windows on the walls that look into the courts behind, along the ring's edges from index i on
function backs(K, ring, i, floors, y0, step, skip = () => false) {
  for (; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], D = Math.hypot(b[0] - a[0], b[1] - a[1]); if (D < 6 || skip(a, b)) continue;
    const F = front(a, b), n = Math.floor(D / 4);
    for (let k = 0; k < n; k++) for (let f = 0; f < floors; f++) {
      const s = (k + 0.5) * D / n, y = y0 + f * step, T = 0xf6f0e2, SH = 0x6d8c7c;
      if (!f) {   // ground floor: tall arched windows, every third one a green double door with a step and a lamp
        const door = k % 3 === 1;
        if (door) { K.add(F, s, [box(1.7, 2.9, 0.12, 0x3f6655, 0, 1.55, 0.06), box(0.05, 2.7, 0.05, 0x24402f, 0, 1.5, 0.14), ...[-0.42, 0.42].flatMap((u) => [0.95, 2.1].map((h) => box(0.6, 0.85, 0.05, 0x527d69, u, h, 0.13))), box(2.3, 0.16, 0.9, 0xcfc4a8, 0, 0.08, 0.45)]); K.add(F, s, [-1.25, 1.25].map((u) => box(0.2, 0.36, 0.2, 0xffe4b0, u, 2.5, 0.16)), K.glow); }
        else { K.window(F, s, 1.95, 1.6, 2.2); K.add(F, s, [box(1.9, 0.16, 0.36, T, 0, 0.78, 0.14)]); }
        K.add(F, s, [arch(1.8, 3.1, 0.26, T, 0, 0.15, 0.03, 0.2)]); continue;
      }
      K.window(F, s, y, 1.45, 1.9);
      K.add(F, s, [box(1.9, 0.14, 0.34, T, 0, y - 1.05, 0.14), box(1.8, 0.18, 0.28, T, 0, y + 1.1, 0.12), ...[-1, 1].flatMap((d) => [box(0.62, 1.9, 0.07, SH, d * 1.08, y, 0.07), ...[-0.6, -0.2, 0.2, 0.6].map((v) => box(0.5, 0.05, 0.05, 0x527264, d * 1.08, y + v, 0.12))])]);
    }
    K.stone.push(F.band(0, 0.6, 0.14, 0, D, 0xb9a988), F.band(y0 + (floors - 0.5) * step - 0.1, 0.3, 0.4, 0, D, 0xf6f0e2));
    // between the windows: flat pilasters with a cap, a sunk panel on each floor; on some a bougainvillea climbs up from the ground
    for (let k = 1; k < n; k++) {
      const s = k * D / n, top = y0 + (floors - 0.5) * step, vine = (k + i) % 3 === 0;
      K.add(F, s, [box(0.5, top - 0.6, 0.12, 0xf6f0e2, 0, (top + 0.6) / 2, 0.05), box(0.72, 0.36, 0.26, 0xf6f0e2, 0, top - 0.3, 0.1), box(0.66, 0.5, 0.22, 0xe4d9be, 0, 0.85, 0.08)]);
      if (!vine) { K.add(F, s, [box(0.12, 0.34, 0.24, 0x2f3431, 0, 2.95, 0.22)]); K.add(F, s, [box(0.2, 0.3, 0.2, 0xffe4b0, 0, 2.66, 0.3)], K.glow); continue; }
      const q = rng(i * 31 + k), tall = step * (2.1 + q() * 1.1);
      for (let v = 0.2; v < tall; v += 0.24) { const wide = 0.95 - 0.5 * v / tall; for (const e of [-1, 0, 1]) if (q() < 0.8) K.add(F, s, [tuft(0.62, 0.55, 0.4, v > tall * 0.3 && q() < 0.42 ? (q() < 0.5 ? 0xd23c7e : 0xe86aa0) : q() < 0.5 ? 0x4d7a35 : 0x6a9440, e * wide * 0.62 + (q() - 0.5) * 0.25, v, 0.3, q() * 6)]); }
      K.add(F, s, [box(1.5, 0.42, 0.62, 0xb5a68e, 0, 0.21, 0.32)]);
    }
    for (const s of [0.35, D - 0.35]) for (let v = 0.9; v < y0 + (floors - 0.5) * step; v += 0.9) K.add(F, s, [box(v % 1.8 < 0.9 ? 0.7 : 0.5, 0.5, 0.12, 0xf6f0e2, 0, v, 0.05)]);   // corner stones
    for (let f = 1; f < floors; f++) K.stone.push(F.band(y0 + (f - 0.5) * step - 0.1, 0.2, 0.12, 0, D, 0xf6f0e2));
  }
}
export const kit = () => {
  const L = { stone: [], iron: [], pane: [], room: [], glow: [], shop: [] }, r = rng(925);
  // one window: white frame, two leaves, a room that is dark or lit after sunset
  L.window = (F, s, y, w, h, out = 0, round = false) => {
    const into = r() < 0.42 ? L.room : L.pane;
    if (round) into.push(clean(F.put(s, arch(w, h, 0.05, 0x3a4a52, 0, y - h / 2, out + 0.03)))); else into.push(clean(F.put(s, box(w, h, 0.06, 0x3a4a52, 0, y, out + 0.05))));
    L.stone.push(...[box(0.07, h, 0.12, 0xfbf6e8, 0, y, out + 0.06), box(w, 0.07, 0.12, 0xfbf6e8, 0, y + h * 0.18, out + 0.06), box(0.12, h, 0.16, 0xfbf6e8, -w / 2, y, out + 0.06), box(0.12, h, 0.16, 0xfbf6e8, w / 2, y, out + 0.06)].map((g) => clean(F.put(s, g))));
  };
  L.add = (F, s, list, into = L.stone) => into.push(...list.map((g) => clean(F.put(s, g))));
  L.meshes = (tint, wash, reach = 14, top = 0.3) => [
    L.stone.length && mesh(merge(L.stone), floodlit(std({ color: tint }), 0xffcb86, wash * 4, reach, top)),
    L.iron.length && mesh(merge(L.iron), std({ roughness: 0.45, metalness: 0.5 }), false),
    L.pane.length && mesh(merge(L.pane), coatedGlass({ vertexColors: true, roughness: 0.06, color: 0xd2d8de, mirror: 1.5 }), false),
    L.room.length && mesh(merge(L.room), glowAtNight(coatedGlass({ vertexColors: true, roughness: 0.06, color: 0xd2d8de, mirror: 1.5 }), 0xffc27a, 0.75), false),
    L.glow.length && mesh(merge(L.glow), glowAtNight(std({ roughness: 0.5 }), 0xffc878, 0.8), false),
    L.shop.length && new THREE.Mesh(mergeGeometries(L.shop), shopMaterial())].filter(Boolean);
  return L;
};

export function majesticHotel() {
  const g = new THREE.Group(), K = kit(), F = MAJ, CREAM = 0xf1e7cd, TRIM = 0xfbf5e4, SHADE = 0xdccfae;
  const G = 5.2, FL = 3.5, TOP = G + 4 * FL, H = TOP + 3.6, m = F.mid, END = F.L - 16;   // END: from here on it is the plain south block
  K.stone.push(solid(MAJ_RING, 0, TOP + 0.4, CREAM), solid([...F.inset(0.9), ...MAJ_RING.slice(F.pts.length)], TOP + 0.4, H, CREAM));
  // the canopy: a flared white cove over the arches, a fascia with a gold line; plinth, floor bands and the big cornice
  const W0 = 0, W1 = END;
  K.stone.push(F.sweep([[2.9, G + 0.15], [2.9, G + 0.62], [0, G + 0.95]], W0, W1, TRIM), F.band(0, 0.55, 0.18, 0, F.L, 0xb9a988), F.band(TOP - 0.1, 0.35, 0.55, W0, W1, TRIM), F.band(TOP + 0.25, 0.3, 0.95, W0, W1, TRIM), F.band(H - 0.2, 0.5, 0.35, W0, W1, TRIM));
  for (let f = 1; f < 4; f++) K.stone.push(F.band(G + f * FL - 0.1, 0.2, 0.14, W0, W1, TRIM));
  K.glow.push(F.sweep([[0.12, 3.3], [0.5, 4.1], [1.3, 4.75], [2.9, G + 0.15]], W0, W1, 0xf8ecd0), F.band(TOP - 0.22, 0.1, 0.4, W0, W1, 0xffe9c0));
  // bays: the rounded corner has its own three windows, the wings have a window and a small balcony on each floor
  const spots = []; for (const [a, b] of [[0.9, m - 7], [m + 7, END - 0.6]]) { const n = Math.round((b - a) / 3.45); for (let i = 0; i < n; i++) spots.push(a + (i + 0.5) * (b - a) / n); }
  spots.forEach((s, i) => {
    K.shop.push(F.put(s, shopPane(2.0, 3.1, 0, 1.75, 0.1, i * 5 + 3)));
    K.add(F, s, [arch(2.2, 3.5, 0.4, TRIM, 0, 0.1, 0.02, 0.32), box(0.07, 2.6, 0.1, 0x5a4632, 0, 1.5, 0.16), box(2.1, 0.09, 0.1, 0x5a4632, 0, 2.55, 0.16)]);
    K.add(F, s + 1.72, [box(0.7, 3.4, 0.5, CREAM, 0, 1.7, 0.2), box(0.85, 0.24, 0.62, TRIM, 0, 3.35, 0.22), box(0.22, 1.7, 0.22, TRIM, 0, 4.25, 0.8, 0, 0.75)]);
    for (let f = 0; f < 4; f++) {
      const y = G + f * FL + 0.25;
      K.window(F, s, y + 1.5, 1.35, 2.3);
      K.add(F, s, [box(1.75, 0.2, 0.28, TRIM, 0, y + 2.78, 0.12), box(2.1, 0.16, 0.85, TRIM, 0, y + 0.08, 0.42), box(0.16, 0.42, 0.5, TRIM, -0.7, y - 0.16, 0.26), box(0.16, 0.42, 0.5, TRIM, 0.7, y - 0.16, 0.26)]);
      K.add(F, s, [box(2.05, 0.06, 0.06, 0x2f3431, 0, y + 1.02, 0.8), box(2.05, 0.04, 0.04, 0x2f3431, 0, y + 0.28, 0.8), ...[-1, 1].map((k) => box(0.05, 0.06, 0.75, 0x2f3431, k * 1.0, y + 1.02, 0.42)), ...[-1, -0.67, -0.33, 0, 0.33, 0.67, 1].map((u) => box(0.035, 0.86, 0.035, 0x2f3431, u, y + 0.6, 0.8))], K.iron);
    }
    K.add(F, s + 1.72, [box(0.42, 4 * FL, 0.2, TRIM, 0, G + 2 * FL, 0.08), box(0.6, 0.5, 0.36, TRIM, 0, TOP - 0.4, 0.14)]);
    K.window(F, s, TOP + 2.0, 1.7, 1.5, -0.9);
  });
  for (let f = 0; f < 5; f++) for (const u of [-2.6, 0, 2.6]) {
    const y = G + f * FL + (f === 4 ? 2.0 : 1.75);
    K.window(F, m + u, y, 1.9, f === 4 ? 1.5 : 1.9, f === 4 ? -0.85 : 0);
    if (f < 4) K.add(F, m + u, [box(2.2, 0.16, 0.34, TRIM, 0, y + 1.15, 0.12), box(2.2, 0.12, 0.3, TRIM, 0, y - 1.05, 0.12), box(1.6, 0.4, 0.1, SHADE, 0, y - 1.36, 0.06)]);
  }
  for (const u of [-5.4, 5.4]) K.add(F, m + u, [box(0.95, 4 * FL, 0.4, TRIM, 0, G + 2 * FL, 0.12), box(1.25, 0.5, 0.6, TRIM, 0, TOP - 0.4, 0.2)]);
  // the door on the corner, the blue half-moon over it, and the parapet that carries the name
  K.shop.push(F.put(m, shopPane(3.2, 3.3, 0, 1.8, 0.24, 2)));
  K.add(F, m, [arch(3.4, 4.1, 0.6, TRIM, 0, 0.05, 0.05, 0.45), ...[-1.05, 0, 1.05].map((x) => box(0.1, 3.0, 0.12, 0x6b4a2c, x, 1.6, 0.32)), box(3.3, 0.12, 0.12, 0x6b4a2c, 0, 2.75, 0.32), box(4.6, 0.14, 2.2, 0xcfc4a8, 0, 0.07, 1.2)]);
  for (const u of [-4.1, 4.1]) { K.shop.push(F.put(m + u, shopPane(2.0, 3.1, 0, 1.75, 0.12, 1))); K.add(F, m + u, [arch(2.2, 3.5, 0.4, TRIM, 0, 0.1, 0.04, 0.32), box(0.07, 2.6, 0.1, 0x5a4632, 0, 1.5, 0.18)]); }
  g.add(stand(F, m, board(['HOTEL', 'MAJESTIC'], 8.4, 2.5, '#ffe28a', '#46598c', true), G + 1.75, 3.1));
  K.stone.push(F.sweep([[-0.5, H], [-0.5, H + 2.1], [-0.2, H + 2.1], [-0.2, H + 2.4], [-1.1, H + 2.4], [-1.1, H]], m - 7.5, m + 7.5, TRIM));
  letters(g, 'MAJESTIC', F, m, H + 3.35, -0.6, 1.55, 1.62);
  // taller back part at the Đồng Khởi end with a roof bar, roof rooms, the parapet railing
  const back = [[-410.3, 725.3], [-396.5, 737.5], [-408.2, 750.6], [-422.1, 737.8]];
  K.stone.push(solid(back.map(([x, z]) => [x + (-409 - x) * 0.06, z + (738 - z) * 0.06]), H, H + 5.2, CREAM), solid(back, H + 5.2, H + 5.7, TRIM));
  for (const s of [3.5, 7, 10.5, 14]) K.window(F, s, H + 2.6, 1.6, 2.2, -0.55);
  K.stone.push(...[[-372, 776, 9, 6, 2.8], [-368, 806, 7, 8, 3.2]].map(([x, z, w, d, h]) => clean(box(w, h, d, SHADE, x, H + h / 2, z))));
  K.iron.push(clean(F.sweep([[-1.2, H + 1.15], [-1.1, H + 1.15]], 19, m - 8, 0x2f3431)));
  for (let s = 19; s < END - 1; s += 1.3) if (Math.abs(s - m) > 8) K.add(F, s, [box(0.05, 0.9, 0.05, 0x2f3431, 0, H + 0.7, -1.15), box(1.3, 0.05, 0.05, 0x2f3431, 0, H + 1.12, -1.15)], K.iron);
  // the roof terrace along the river: timber floor, two canvas shades on slim posts, tables, clipped green in long boxes
  const rt = rng(41); for (let s = m + 10; s < END - 3; s += 4.6) {
    K.add(F, s, [box(4.5, 0.12, 6.2, 0xa9825a, 0, H + 0.08, -4.6), box(3.6, 0.5, 0.6, 0x8a6a48, 0, H + 0.3, -1.9), ...[-1.4, -0.7, 0, 0.7, 1.4].map((u) => tuft(0.72, 0.7, 0.62, rt() < 0.5 ? 0x4d7a35 : 0x6a9440, u, H + 0.78, -1.9, rt() * 3, 0.5)), cyl(0.5, 0.5, 0.06, 0x6b4a2c, 0, H + 0.85, -4.2, 14), cyl(0.05, 0.05, 0.75, 0x3a3f3c, 0, H + 0.48, -4.2, 6), ...[-0.95, 0.95].flatMap((u) => [box(0.45, 0.08, 0.45, 0x8f5a34, u, H + 0.55, -4.2), box(0.06, 0.5, 0.45, 0x8f5a34, u * 1.24, H + 0.8, -4.2)])]);
    K.add(F, s, [box(4.2, 0.08, 2.4, 0xf4ecd8, 0, H + 3.1, -3.4, 0, 0.16), box(4.2, 0.08, 2.4, 0xf4ecd8, 0, H + 3.1, -5.7, 0, -0.16), ...[-2, 2].flatMap((u) => [-2.4, -6.7].map((z) => box(0.08, 2.8, 0.08, 0x5a4632, u, H + 1.5, z)))]);
    K.add(F, s, [box(3.8, 0.05, 0.05, 0xffe4b0, 0, H + 2.75, -2.5)], K.glow);
  }
  // the plain south block: strip windows between white bands
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const s = END + 2.2 + k * 3.8, y = 2.3 + f * 3.75; if (!f) K.shop.push(F.put(s, shopPane(3.1, 2.9, 0, 1.75, 0.1, k * 5 + 1))); else { K.window(F, s, y, 2.7, 1.6); K.add(F, s, [box(3.1, 0.14, 0.4, TRIM, 0, y - 0.95, 0.15)]); } }
  for (let f = 1; f < 7; f++) K.stone.push(F.band(f * 3.75 - 0.5, 0.28, 0.22, END, F.L, TRIM));
  backs(K, MAJ_RING, F.pts.length - 1, 5, 2.4, 3.7);
  g.add(...K.meshes(0xffffff, 0.2));
  return g;
}

export function riversideHotel() {
  const g = new THREE.Group(), K = kit(), F = RIV, WALL = 0xe2d6bf, TRIM = 0xf6f0e2, SHADE = 0xcbbda2, DARK = 0x4a3a2c;
  const G = 4.9, FL = 3.6, H = G + 4 * FL + 0.5, C = F.mid, PITCH = 3.5;
  K.stone.push(solid(RIV_RING, 0, H, WALL), solid([...F.inset(-0.12), ...RIV_RING.slice(F.pts.length)], 0, 0.9, SHADE));
  // rusticated ground floor, a balustrade line above it, the band under the arched top floor, the cornice and parapet
  for (let y = 1.3; y < G - 0.4; y += 0.62) K.stone.push(F.band(y, 0.5, 0.09, 0, F.L, y % 1.24 < 0.62 ? WALL : 0xe8ddc8));
  K.stone.push(F.band(G - 0.2, 0.4, 0.5, 0, F.L, TRIM), F.band(G + 3 * FL - 0.25, 0.35, 0.4, 0, F.L, TRIM), F.band(H - 0.45, 0.35, 0.5, 0, F.L, TRIM), F.band(H - 0.1, 0.35, 0.95, 0, F.L, TRIM), F.sweep([[-0.1, H], [-0.1, H + 1.1], [-0.45, H + 1.1], [-0.45, H]], 0, F.L, WALL));
  K.glow.push(F.band(G + 0.22, 0.08, 0.34, 0, F.L, 0xffe2ae), F.band(H - 0.55, 0.08, 0.36, 0, F.L, 0xffe2ae));
  const spots = []; for (let i = 0; i < 11; i++) spots.push([C + (i - 5) * PITCH, Math.abs(i - 5), i]);
  for (const [s, mid, i] of spots) {
    const centre = mid <= 2;
    // ground: arched shop windows; the three middle bays are the doors
    K.shop.push(F.put(s, shopPane(1.8, 3.0, 0, 1.95, 0.16, i)));
    K.add(F, s, [arch(2.0, 3.5, 0.3, TRIM, 0, 0.4, 0.06, 0.25), box(0.08, 2.9, 0.1, DARK, 0, 1.95, 0.22), box(1.9, 0.09, 0.1, DARK, 0, 2.8, 0.22), box(0.34, 0.55, 0.3, TRIM, 0, 4.05, 0.3)]);
    // three floors of tall windows
    for (let f = 0; f < 3; f++) {
      const y = G + f * FL + 1.95;
      K.window(F, s, y, 1.35, 2.2);
      K.add(F, s, [box(1.75, 0.16, 0.32, TRIM, 0, y - 1.25, 0.14), box(1.7, 0.2, 0.26, TRIM, 0, y + 1.28, 0.12), box(0.2, 2.3, 0.14, TRIM, -0.84, y, 0.06), box(0.2, 2.3, 0.14, TRIM, 0.84, y, 0.06)]);
      if (f === 0) K.add(F, s, [box(1.15, 0.14, 0.32, TRIM, -0.5, y + 1.62, 0.14, 0, 0, 0.42), box(1.15, 0.14, 0.32, TRIM, 0.5, y + 1.62, 0.14, 0, 0, -0.42), ...[-0.6, -0.36, -0.12, 0.12, 0.36, 0.6].map((u) => box(0.1, 0.5, 0.1, TRIM, u, y - 0.9, 0.42)), box(1.6, 0.1, 0.24, TRIM, 0, y - 0.6, 0.42)]);
      else K.add(F, s, [box(1.35, 0.5, 0.06, SHADE, 0, y - 1.62, 0.05), box(1.0, 0.1, 0.12, TRIM, 0, y - 1.62, 0.08), box(0.26, 0.26, 0.14, TRIM, 0, y - 1.62, 0.09)]);   // relief panel with a garland
    }
    K.window(F, s, G + 3 * FL + 1.75, 1.5, 2.3, 0, true);
    K.add(F, s, [arch(1.5, 2.3, 0.22, TRIM, 0, G + 3 * FL + 0.6, 0.03, 0.2), box(1.9, 0.14, 0.28, TRIM, 0, G + 3 * FL + 0.5, 0.12)]);
    // half columns between the middle bays, flat pilasters elsewhere
    const edges = mid === 2 ? [-PITCH / 2, PITCH / 2] : [i < 5 || mid === 9 ? -1.52 : 1.52]; if (mid === 0) edges.push(-1.52);
    for (const u of edges) K.add(F, s + u, centre ? [cyl(0.3, 0.34, 3 * FL - 0.9, TRIM, 0, G + 1.5 * FL, 0.3, 14), box(0.95, 0.34, 0.8, TRIM, 0, G + 3 * FL - 0.45, 0.34), box(0.95, 0.4, 0.8, TRIM, 0, G + 0.42, 0.34)] : [box(0.55, 3 * FL - 0.5, 0.2, TRIM, 0, G + 1.5 * FL, 0.08), box(0.8, 0.34, 0.36, TRIM, 0, G + 3 * FL - 0.45, 0.14)]);
  }
  // the gable over the five middle bays: a deep raking cornice, a pale field with a round medallion
  const w = PITCH * 5 + 1.6, tri = (W, h, d, z, y, c) => { const s = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, h)]); return paint(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, y, z), c); };
  const ang = Math.atan2(3.7, w / 2), len = Math.hypot(3.7, w / 2);
  K.add(F, C, [tri(w, 3.7, 2.4, -1.8, H + 0.3, WALL), ...[-1, 1].map((k) => box(len + 0.4, 0.42, 3.0, TRIM, k * w / 4, H + 2.25, -0.5, 0, 0, -k * ang)), box(w + 0.8, 0.4, 3.0, TRIM, 0, H + 0.2, -0.5), cyl(0.85, 0.85, 0.2, TRIM, 0, H + 1.6, 0.66, 28, Math.PI / 2), cyl(0.62, 0.62, 0.24, SHADE, 0, H + 1.6, 0.67, 28, Math.PI / 2)]);
  // door canopy: teal awning on a white frame, steps, two lanterns and clipped trees in pots stand at the doors
  K.add(F, C, [box(9.4, 0.12, 2.4, 0x1f6a66, 0, 4.5, 1.4, 0, 0.18), box(9.4, 0.75, 0.08, 0x1f6a66, 0, 3.95, 2.58), ...[-4.65, 4.65].map((x) => box(0.08, 0.7, 2.3, 0x1f6a66, x, 4.12, 1.45)), box(9.0, 0.16, 2.6, 0xd8ccb4, 0, 0.08, 1.3), box(9.0, 0.16, 1.7, 0xd8ccb4, 0, 0.24, 0.85), ...[-4.4, 4.4].map((x) => box(0.09, 3.9, 0.09, 0xcab27a, x, 1.95, 2.4))]);
  K.add(F, C, [-3.05, -1.5, 1.5, 3.05].map((x) => box(0.22, 0.42, 0.22, 0xffe4b0, x, 3.0, 0.42)), K.glow);
  g.add(stand(F, C, board(['RIVERSIDE HOTEL'], 7.4, 0.7, '#fff1c4', '#1f6a66'), 3.95, 2.64), stand(F, C, board(['RIVERSIDE HOTEL'], 5.6, 0.5, '#6a5438', '#f6f0e2'), G + 3 * FL - 0.06, 0.45));
  // roof: red tiles behind the parapet, as on the satellite, and a stair house
  K.stone.push(solid([...F.inset(1.4), ...RIV_RING.slice(2)], H, H + 0.5, 0xa9553a), ...tiledRoof(11, 33, 2.4, -352.5, H + 0.5, 690.5, 0.067).map(clean), ...stairHouse(-363, H + 0.5, 694, 6, 6, 2.6, 0.067));
  g.add(...K.meshes(0xffffff, 0.09));
  return g;
}

// the little house over a stair or lift on a flat roof: a door with a hood, louvres, a cap that throws a shadow, a tank and fans beside it
function stairHouse(x, y, z, w, d, h, ry) {
  const out = [], add = (g) => out.push(clean(g.rotateY(ry).translate(x, y, z)));
  add(box(w, h, d, 0xe2d8c4, 0, h / 2, 0)); add(box(w + 0.5, 0.2, d + 0.5, 0xf3ecdc, 0, h + 0.1, 0)); add(box(w + 0.16, 0.3, d + 0.16, 0xb9ae99, 0, 0.15, 0));
  for (const s of [-1, 1]) {
    add(box(1.0, 2.05, 0.1, 0x3f6a5c, -w * 0.2 * s, 1.05, s * (d / 2 + 0.04))); add(box(1.5, 0.1, 0.7, 0x8d978f, -w * 0.2 * s, 2.25, s * (d / 2 + 0.35)));
    for (let i = 0; i < 6; i++) { add(box(w * 0.36, 0.06, 0.12, 0x9aa19a, w * 0.24 * s, 1.0 + i * 0.2, s * (d / 2 + 0.05))); add(box(0.12, 0.06, d * 0.5, 0x9aa19a, s * (w / 2 + 0.05), 1.0 + i * 0.2, 0)); }
  }
  add(cyl(0.75, 0.75, 1.5, 0xc9ced0, w * 0.22, h + 0.95, d * 0.2, 18)); add(cyl(0.5, 0.75, 0.3, 0xb6bcbe, w * 0.22, h + 1.85, d * 0.2, 18));
  add(box(1.3, 0.9, 1.1, 0xd4d6d2, -w * 0.24, h + 0.65, -d * 0.2)); add(cyl(0.4, 0.4, 0.06, 0x3c4347, -w * 0.24, h + 1.13, -d * 0.2, 16));
  return out;
}

export function runamCorner() {
  const g = new THREE.Group(), K = kit(), F = RUN, WALL = 0xeee5cf, TRIM = 0xf8f2e2, SHADE = 0xd5c8aa, GREEN = 0x4f7a55, DEEP = 0x35573c;
  const G = 4.5, FL = 3.55, H = G + 4 * FL + 0.4, m = F.mid, A = m - 6.4, B = m + 6.4;
  K.stone.push(solid(RUN_RING, 0, G, WALL), solid([...F.inset(0.55), ...RUN_RING.slice(F.pts.length)], G, H, SHADE));
  for (let f = 0; f < 5; f++) K.stone.push(F.band(G + f * FL - 0.35, 0.95, f ? 0.12 : 0.2, 0, F.L, f % 2 ? WALL : TRIM));   // floor bands stand in front of the deep openings
  K.stone.push(F.band(H - 0.15, 0.3, 1.0, 0, F.L, TRIM), F.sweep([[-0.3, H + 0.1], [-0.3, H + 1.0], [-0.6, H + 1.0], [-0.6, H + 0.1]], 0, F.L, WALL), F.sweep([[-0.05, H], [-0.05, H + 1.9], [-0.4, H + 1.9], [-0.4, H]], A, B, TRIM));
  K.glow.push(F.band(G - 0.42, 0.08, 0.14, 0, F.L, 0xffe2ae));
  const spots = []; for (const [a, b] of [[0.5, A], [B, F.L - 0.5]]) { const n = Math.round((b - a) / 3.9), w = (b - a) / n; for (let i = 0; i < n; i++) spots.push([a + (i + 0.5) * w, w, spots.length]); }
  for (const [s, w, i] of spots) {
    K.add(F, s - w / 2, [box(0.5, H, 0.75, WALL, 0, H / 2, -0.2)]);
    for (let f = 0; f < 4; f++) {
      const y = G + f * FL + 1.95;
      K.window(F, s, y, w - 0.7, 2.3, -0.5);
      if ((i + f) % 3 === 0) K.add(F, s, [box(w - 0.5, 0.75, 0.1, TRIM, 0, y - 1.5, 0.2), ...[-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2].map((u) => box(0.1, 0.7, 0.16, SHADE, u, y - 1.5, 0.22))]);   // ribbed parapet panels, as on some floors of the real one
      if ((i * 3 + f) % 5 === 1) K.add(F, s, [box(1.8, 0.35, 0.5, 0x9a6a4a, 0, y - 1.1, 0.35), ...[-0.65, -0.2, 0.3, 0.7].map((u, k) => tuft(0.55, 0.55, 0.5, k % 2 ? 0x4d7a35 : 0x638f3d, u, y - 0.8, 0.36, 0.6 + k, 0.5))]);
    }
    if (i % 4 === 2) {   // the house door: warm timber leaves with sunk panels, a lit fanlight, a lamp and a leafy pot on each side
      const W = w - 0.5, T = 0x8a5532, D = 0x5e3820, L = 0xa56a40;
      K.add(F, s, [box(W, G - 0.9, 0.3, 0xe4d9be, 0, (G - 0.9) / 2, 0.02), box(1.9, 2.75, 0.1, T, 0, 1.45, 0.2), box(0.05, 2.7, 0.05, D, 0, 1.45, 0.27), ...[-0.47, 0.47].flatMap((u) => [[0.6, 0.7], [1.45, 0.7], [2.3, 0.6]].map(([y, h]) => box(0.66, h, 0.05, L, u, y, 0.26))), box(0.05, 0.4, 0.09, 0xd8b45c, 0.09, 1.35, 0.32), box(2.2, 0.16, 0.24, 0xf6f0e2, 0, 3.5, 0.2), box(0.14, 3.5, 0.2, 0xf6f0e2, -1.05, 1.75, 0.2), box(0.14, 3.5, 0.2, 0xf6f0e2, 1.05, 1.75, 0.2), box(2.2, 0.12, 0.6, 0xcfc4a8, 0, 0.06, 0.4), ...[-1.38, 1.38].flatMap((u) => [cyl(0.24, 0.18, 0.5, 0x4a5358, u, 0.25, 0.42, 12), tuft(0.62, 0.95, 0.6, 0x5f8f3a, u, 0.95, 0.42)])]);
      K.add(F, s, [box(1.9, 0.5, 0.08, 0xffe0a8, 0, 3.15, 0.2), ...[-1.38, 1.38].map((u) => box(0.18, 0.34, 0.18, 0xffe4b0, u, 2.45, 0.26))], K.glow);
    }
    else { K.shop.push(F.put(s, shopPane(w - 0.7, 3.1, 0, 1.85, 0.12, i))); K.add(F, s, [box(w - 0.6, 0.3, 0.2, DEEP, 0, 0.15, 0.14), box(0.08, 3.1, 0.1, 0x3a3026, 0, 1.85, 0.16), box(w - 0.7, 0.08, 0.1, 0x3a3026, 0, 2.7, 0.16)]); }
    if (i % 4 !== 2) K.add(F, s, [box(w - 0.4, 0.08, 1.4, [0xf2ead8, 0x8f3f36, 0x3f6b57][i % 3], 0, 3.55, 0.75, 0, 0.32)]);
  }
  // the round corner: three windows a floor, the canopy ring, the café behind green frames with plants along its foot
  for (let f = 0; f < 4; f++) for (const u of [-4.1, 0, 4.1]) K.window(F, m + u, G + f * FL + 1.85, 2.5, 2.1, -0.5);
  for (const u of [-6.2, -2.05, 2.05, 6.2]) K.add(F, m + u, [box(1.3, 4 * FL, 0.7, WALL, 0, G + 2 * FL, -0.22)]);
  K.stone.push(F.sweep([[0, G - 0.5], [3.0, G - 0.35], [3.0, G + 0.75], [0, G + 0.9]], A - 2, B + 2, TRIM), F.band(0, 0.75, 0.45, A - 1, B + 1, GREEN), F.band(3.55, 0.5, 0.3, A - 1, B + 1, GREEN));
  K.glow.push(F.band(G - 0.44, 0.05, 1.2, A - 1, B + 1, 0xffe2ae));
  for (const u of [-5.4, -2.7, 0, 2.7, 5.4]) { K.shop.push(F.put(m + u, shopPane(2.3, 2.9, 0, 2.15, 0.2, u > 0 ? 1 : 0))); K.add(F, m + u + 1.35, [box(0.4, 3.6, 0.5, GREEN, 0, 1.8, 0.15)]); K.add(F, m + u, [box(0.08, 2.9, 0.1, DEEP, 0, 2.15, 0.26), box(2.3, 0.08, 0.1, DEEP, 0, 2.9, 0.26)]); }
  const r = rng(77); for (let s = A - 1; s < B + 1; s += 0.42) if (Math.abs(s - m) > 1.5) K.add(F, s, [tuft(0.6, 0.65 + r() * 0.3, 0.55, r() < 0.5 ? 0x4d7a35 : 0x6a9440, 0, 0.95, 0.5, r() * 3, 0.5)]);
  letters(g, 'RUNAM', F, m, G + 0.22, 3.1, 1.05, 0.72, '#4a3423');
  K.stone.push(solid([...F.inset(1.2), ...RUN_RING.slice(F.pts.length)], H, H + 0.25, 0xcdc4b2), ...[[-353, 722, 5, 7, 2.6], [-386, 706, 9, 5, 2.4]].flatMap(([x, z, w, d, h]) => stairHouse(x, H + 0.2, z, w, d, h, -0.74)));
  backs(K, RUN_RING, F.pts.length - 1, 5, 2.4, 3.55, (a, b) => a[0] > -366 || b[0] > -350);
  g.add(...K.meshes(0xffffff, 0.08));
  return g;
}

export function libertyHotel() {
  const g = new THREE.Group(), K = kit(), F = LIB, C = F.mid, STEEL = 0x55677a, DARK = 0x2f3b47, PALE = 0xe9ebe8, W = 20.6, P = 21.5, FL = 3.15, N = 20, H = P + N * FL;
  K.stone.push(solid(LIB_RING, 0, P, STEEL));
  K.add(F, C, [box(W, H - P, 18.5, 0x8894a0, 0, (H + P) / 2, -12), box(0.5, H - P + 5.5, 19, PALE, -W / 2 - 0.2, (H + P + 5.5) / 2, -12), box(0.5, H - P + 1.2, 19, PALE, W / 2 + 0.2, (H + P + 1.2) / 2, -12)]);   // local -x is south: the blank white wall with the name
  // both side walls: white metal panels with open joints, a slim strip of landing windows, a lit edge (the photos show them blank but panelled)
  for (const s of [-1, 1]) {
    const X = s * (W / 2 + 0.47), top = H + (s < 0 ? 5 : 0.8);
    for (let y = P + FL; y < top; y += FL) K.add(F, C, [box(0.04, 0.09, 18.9, 0xb4bcc0, X, y, -12)]);
    for (const z of [-20.4, -17.2, -14, -6.4]) K.add(F, C, [box(0.04, top - P, 0.09, 0xb4bcc0, X, (P + top) / 2, z)]);
    K.add(F, C, [box(0.12, H - P, 0.35, STEEL, X, (P + H) / 2, -11.6), box(0.12, H - P, 0.35, STEEL, X, (P + H) / 2, -9), box(0.5, H - P, 0.5, 0x8a99a6, X, (P + H) / 2, -2.8)]);
    for (let f = 0; f < N; f++) { (f % 3 ? K.pane : K.room).push(clean(F.put(C, box(0.1, 2.1, 2.1, 0x5a6b78, X, P + (f + 0.5) * FL, -10.3)))); K.add(F, C, [box(0.14, 0.5, 2.3, 0x9fb0be, X, P + f * FL + 0.1, -10.3)]); }
    K.glow.push(clean(F.put(C, box(0.12, top - P, 0.12, 0xffeccc, X + s * 0.05, (P + top) / 2, -21.4))));
  }
  // glass front of the lower five floors: three bays between steel fins, a big dark window over the canopy
  for (const u of [-6.9, 0, 6.9]) {
    for (const [y, h] of [[9.6, 7.6], [16.0, 2.9], [19.3, 2.6]]) { const o = clean(F.put(C, box(6.0, h, 0.12, 0x5a6b78, u, y, 0.08))); (y > 15 && u ? K.room : K.pane).push(o); }
    K.add(F, C, [-1.5, 1.5].flatMap((k) => [box(0.1, 15, 0.16, DARK, u + k, 13.2, 0.14)]).concat([box(6.1, 0.3, 0.3, PALE, u, 14.0, 0.12), box(6.1, 0.3, 0.3, STEEL, u, 17.7, 0.12)]));
  }
  K.add(F, C, [-10.6, -3.45, 3.45, 10.6].flatMap((u) => [box(0.8, P + 0.6, 0.9, STEEL, u, P / 2 + 0.3, 0.2), box(0.16, P, 0.1, 0x9fb0be, u, P / 2, 0.7)]));
  K.add(F, C, [box(23, 0.5, 2.9, DARK, 0, 5.2, 1.3), box(23.1, 0.16, 3.0, 0xaebbc5, 0, 5.52, 1.3), ...[-9.8, -3.5, 3.5, 9.8].map((u) => box(0.5, 5, 0.5, 0xb9b3a8, u, 2.5, 2.4))]);
  K.glow.push(clean(F.put(C, box(21.5, 0.06, 2.4, 0xffe6b8, 0, 4.92, 1.25))));
  for (const u of [-6.9, 0, 6.9]) K.shop.push(F.put(C, shopPane(5.8, 4.2, u, 2.4, 0.2, u ? 1 : 0)));
  K.add(F, C, [-1.6, 0, 1.6].map((u) => box(0.1, 3.2, 0.12, DARK, u, 1.7, 0.28)).concat([box(3.4, 0.14, 0.12, DARK, 0, 3.3, 0.28)]));
  // the tower: eight rooms a floor, each a window beside a narrow panel in one of four quiet colours, slab lines and corner fins
  const r = rng(171), tones = [0x6d8ea2, 0xb9ab95, 0x7f8b95, 0x5d7488];
  for (let f = 0; f < N; f++) {
    const y = P + (f + 0.5) * FL;
    K.add(F, C, [box(W, 0.3, 0.34, 0x4b5967, 0, y - FL / 2 + 0.1, -2.7)]);
    for (let k = 0; k < 8; k++) { const u = (k - 3.5) * W / 8, left = r() < 0.5 ? -1 : 1; (r() < 0.34 ? K.room : K.pane).push(clean(F.put(C, box(1.65, 2.0, 0.12, 0x5a6b78, u + left * 0.36, y + 0.12, -2.68)))); K.add(F, C, [box(0.62, 2.6, 0.16, tones[Math.floor(r() * 4)], u - left * 0.86, y + 0.1, -2.66)]); }
    for (let k = 0; k < 4; k++) K.pane.push(clean(F.put(C, box(2.2, 1.7, 0.12, 0x5a6b78, (k - 1.5) * 5, y, -21.28))));
  }
  K.add(F, C, [-W / 2, -W / 4, 0, W / 4, W / 2].map((u) => box(0.22, H - P, 0.4, DARK, u, (H + P) / 2, -2.6)));
  // roof terrace: glass rail, a slatted shade on posts, the pool's white wall, the plant room
  K.add(F, C, [box(W, 0.4, 18.6, PALE, 0, H + 0.1, -12), box(W, 3.2, 6, PALE, 0, H + 1.8, -17.5), box(14, 0.18, 5, DARK, 2, H + 3.4, -7), ...[-4.8, 8.8].flatMap((u) => [-4.8, -9.2].map((z) => box(0.18, 3.2, 0.18, DARK, u, H + 1.8, z)))]);
  K.pane.push(clean(F.put(C, box(W, 1.1, 0.06, 0x9fb6c2, 0, H + 0.85, -2.9))));
  const o = F.at(C), sign = (text, w, h, x, y, z, ry) => { const b = board([text], w, h, '#ffffff', '#5a6b7a'), v = new THREE.Vector3(x, y, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), o.ry); b.position.set(o.x + v.x, y, o.z + v.z); b.rotation.y = o.ry + ry; return b; };
  g.add(sign('LIBERTY CENTRAL', 9.5, 1.1, 0, 6.35, 0.95, 0), sign('LIBERTY CENTRAL', 15, 1.9, -W / 2 - 0.5, H + 2.8, -12, -Math.PI / 2));
  g.add(...K.meshes(0xffffff, 0.05));
  return g;
}

// what makes a flat roof look used, after the satellite view: pale pavers with joints, planted edge boxes, a pergola with seats, fans, water tanks, solar panels
export function roofDress(ring, y, keep, seed, bag = null) {   // bag: collect several roofs and finish them together with roofMeshes()
  const g = new THREE.Group(), { st, gr, dk } = bag || { st: [], gr: [], dk: [] }, q = rng(seed), xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
  const ok = (x, z, m) => [[-m, -m], [m, -m], [m, m], [-m, m]].every(([a, b]) => inside(ring, x + a, z + b)) && keep(x, z);
  for (let x = Math.min(...xs); x < Math.max(...xs); x += 2.6) for (let z = Math.min(...zs); z < Math.max(...zs); z += 2.6) {
    if (!ok(x, z, 1.5)) continue;
    st.push(box(2.5, 0.05, 2.5, q() < 0.5 ? 0xd8cdb8 : 0xcabfa9, x, y + 0.04, z));
    const edge = !ok(x, z, 3.6), k = q();
    if (edge && k < 0.42) { st.push(box(2.2, 0.5, 0.9, 0xb5a68e, x, y + 0.3, z)); for (const o of [-0.7, 0, 0.7]) gr.push(tuft(0.85, 0.8 + q() * 0.5, 0.85, q() < 0.5 ? 0x4d7a35 : 0x6a9440, x + o, y + 0.85, z)); }
    else if (!edge && k < 0.07) for (const o of [-0.62, 0.62]) dk.push(box(1.1, 0.07, 2.1, 0x24466e, x + o, y + 0.75, z, 0, 0.22), box(0.06, 0.6, 0.06, 0x8a9094, x + o, y + 0.35, z));
    else if (!edge && k < 0.13) dk.push(box(1.5, 1.0, 1.1, 0xd9dcda, x, y + 0.55, z), cyl(0.36, 0.36, 0.08, 0x4b5357, x, y + 1.08, z, 14));
    else if (!edge && k < 0.16) dk.push(cyl(0.85, 0.85, 1.5, 0xdfe6e8, x, y + 1.2, z, 16), cyl(0.9, 0.9, 0.5, 0x6a7276, x, y + 0.25, z, 16));
  }
  return bag ? g : roofMeshes({ st, gr, dk }, g);
}
export function roofMeshes({ st, gr, dk }, g = new THREE.Group()) {
  if (st.length) g.add(mesh(merge(st), std({ roughness: 0.9 }), false)); if (dk.length) g.add(mesh(merge(dk), std({ roughness: 0.45, metalness: 0.3 })));
  if (gr.length) g.add(new THREE.Mesh(mergeGeometries(gr), std({ roughness: 0.85 })));
  return g;
}
const away = (list) => (x, z) => list.every(([a, b, r]) => Math.hypot(x - a, z - b) > r);
export function hotelRoofs() {
  const g = new THREE.Group(); g.name = 'hotelRoofs';
  const inner = [...MAJ.inset(9.5), ...MAJ_RING.slice(MAJ.pts.length)];
  g.add(roofDress(inner, 5.2 + 4 * 3.5 + 3.6, away([[-372, 776, 6.5], [-368, 806, 6.5], [-409, 738, 15]]), 51), roofDress([...RUN.inset(2), ...RUN_RING.slice(RUN.pts.length)], 4.5 + 4 * 3.55 + 0.4 + 0.25, away([[-353, 722, 5.5], [-386, 706, 6.5]]), 52));
  return g;
}
