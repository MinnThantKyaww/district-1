// The ground-level Tôn Đức Thắng beside the Marina, under and along the Ba Son bridge approach.
// Google Maps satellite (10.7811, 106.7077): one northbound carriageway hugs the flyover's river side behind a thin planted verge, comes out
// from under the flyover at the south end, and a kerb, a footway and trees keep it apart from the plaza. The map data has two one-way
// lines there, 12 to 14 m apart, and each used to be drawn 18 m wide: one shapeless sheet of asphalt over the plaza, its trees and lamps.
// Lane count, the island's planting and the paving pattern are estimates.
import * as THREE from 'three';
import { box, merge, mesh, instances, rng, distToLine } from './kit.js';
import { roadSurface, wornPaint, kerbGeo, kerbMaterial } from './roadwear.js';
import { grainGround } from './textures.js';
import { flowerClump, leafMaterial } from './plants.js';

const Y = 0.3, FOOT = 2.8, WALK = 0.42;
// centre lines with the half width of the asphalt at each point: [x, z, half]
const RIVER = [[-173.6, -15, 9], [-166.5, -40, 9], [-161.5, -57, 6.6], [-158.4, -68, 4.4], [-157, -77, 4.2], [-157.8, -86, 4.2], [-161, -95.5, 4.2], [-166, -104, 4.2], [-172.2, -113, 4.2], [-180, -121.6, 4.2]];
const CITY = [[-186.5, -18.7, 9], [-178.6, -46, 9], [-172.8, -66, 5], [-170, -76, 4.2], [-169.4, -85, 4.2], [-170.8, -93.5, 4.2], [-173.8, -101, 4.2], [-178, -108.6, 4.2], [-184.6, -117, 4.2]];
const NORTH = [[-175.2, -110.8, 7.7], [-182.4, -120, 7.4], [-192.1, -131, 7.2], [-206, -144, 7.2], [-220, -157, 7.4], [-238, -174, 8.2], [-257.1, -191.6, 9]];
const DRIVE = [[-228.4, -164.9, 2.6], [-222.5, -171.3, 2.6], [-198.4, -197.2, 2.6], [-192.8, -203.2, 2.6], [-221.6, -229.7, 2.6], [-251, -198.2, 2.6], [-257.1, -191.6, 2.6]];   // the towers' drop-off loop
const SOUTHBOUND = [[-217.5, -103.5, 9], [-204, -91, 9], [-192.5, -79.5, 9], [-186.2, -70, 9], [-183, -60, 9], [-182.4, -54, 9]];
const LINK = [[-217.5, -103.5, 4], [-209.8, -103.8, 4], [-200.9, -108.7, 4], [-193.9, -117.8, 4], [-192.1, -131, 4]], LOWER = [[-182.4, -54, 9], [-183.5, -47.2, 9], [-190.3, -22.3, 9]];   // drawn by far.js

// far.js leaves out the pieces this file draws: [road number, test on the middle of the piece]
export const marinaRoadDrawn = (id, x, z) => ((id === 865 || id === 979) && z < -13) || id === 1069 || id === 216 || id === 1789 || (id === 884 && x > -257);

// half the asphalt width where it is narrower than the map's 18 m (street lamps stand by the kerb), or null
export const marinaRoadHalf = (id, x, z) => ((id === 865 || id === 979) && z < -66 ? 4.2 : (id === 884 && x > -240) || id === 1069 ? 7.4 : null);

// on this road or its river-side footway (so no trunk stands there)
export const onMarinaRoad = (x, z, pad = 1) => distToLine(RIVER, x, z) < 4.2 + FOOT + pad || distToLine(CITY, x, z) < 4.2 + pad || distToLine(NORTH, x, z) < 7.4 + FOOT + pad;

// the same lines for everything that reads the map afterwards (the delivery route, the small map, street lamps)
export function straightenMarinaRoads(map) {
  const mid = (list, from) => list.filter(([, z]) => z < from).map(([x, z]) => [x, z]);
  for (const [id, list] of [[865, RIVER], [979, CITY]]) {
    const r = map.roads[id], first = r.pts.findIndex(([, z]) => z < -20), end = r.pts[r.pts.length - 1];
    r.pts = [...r.pts.slice(0, first), ...mid(list, -20), end];
  }
}

function sample(list, step = 1.5, sharp = false) {
  const pts = list.map(([x, z]) => new THREE.Vector3(x, 0, z)), out = [];
  const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', sharp ? 0.1 : 0.5);
  const n = pts.length - 1; let s = 0, prev = null;
  for (let i = 0; i < n; i++) {
    const m = Math.max(2, Math.round((at[i + 1] - at[i]) / step));
    for (let k = i ? 1 : 0; k <= m; k++) {
      const t = k / m, p = curve.getPoint((i + t) / n), e = t * t * (3 - 2 * t);
      if (prev) s += Math.hypot(p.x - prev.x, p.z - prev.z);
      prev = { x: p.x, z: p.z, s, hw: list[i][2] + (list[i + 1][2] - list[i][2]) * e };
      out.push(prev);
    }
  }
  out.forEach((p, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.dx = (b.x - a.x) / l; p.dz = (b.z - a.z) / l; });
  return out;
}
// the middle line of the towers' drive as drawn, for the garden round it (marinaCourt.js)
export const marinaDrive = () => sample(DRIVE, 1.5, true).map((p) => [p.x, p.z]);
const off = (p, o) => [p.x - p.dz * o, p.z + p.dx * o];       // o > 0: to the right of the way the line runs

// the kerb lines on the bridge side of each carriageway, set in by `gap`, for the planting between them (underBridge.js)
export const marinaEdges = (gap) => Object.fromEntries([['city', CITY], ['south', SOUTHBOUND], ['north', NORTH]].map(([k, l]) => [k, sample(l).map((p) => off(p, -p.hw - gap))]));

// a clump of spider lily (Crinum): long strap leaves that arch out from the middle, massed along this kerb in the 24h.com.vn street photo
export function lily(seed) {
  const r = rng(seed), pos = [], col = [], c = new THREE.Color();
  for (let i = 0; i < 20; i++) {
    const a = i * 2.4, L = r.range(0.6, 0.95), up = r.range(0.55, 0.85), w = r.range(0.035, 0.05), dx = Math.cos(a), dz = Math.sin(a);
    const at = (t) => [dx * L * t * (0.45 + 0.55 * t), up * (1.7 * t - 1.05 * t * t), dz * L * t * (0.45 + 0.55 * t)];
    c.set([0x6ea03a, 0x8fbc48, 0x568a34, 0xa9c95a][i % 4]);
    for (let k = 0; k < 4; k++) {
      const p = at(k / 4), q = at((k + 1) / 4), wp = w * (1 - (k / 4) ** 3), wq = w * (1 - ((k + 1) / 4) ** 3);
      const A = [p[0] - dz * wp, p[1], p[2] + dx * wp], B = [p[0] + dz * wp, p[1], p[2] - dx * wp], C = [q[0] + dz * wq, q[1], q[2] - dx * wq], D = [q[0] - dz * wq, q[1], q[2] + dx * wq];
      pos.push(...A, ...B, ...C, ...A, ...C, ...D);
      const shade = 0.6 + 0.12 * k; for (let v = 0; v < 6; v++) col.push(c.r * shade, c.g * shade, c.b * shade);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.3, 1, n.getZ(i) * 0.3); g.normalizeNormals();
  return g;
}

export function marinaRoad() {
  const g = new THREE.Group(); g.name = 'marinaRoad';
  const river = sample(RIVER), city = sample(CITY), north = sample(NORTH), drive = sample(DRIVE, 1.5, true), south = sample(SOUTHBOUND), link = sample(LINK), lower = sample(LOWER);
  const roads = [river, city, north, drive, south, link, lower];
  const covered = (x, z, own, pad = 0.05) => roads.some((r) => r !== own && r.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < 144 && Math.abs((x - p.x) * p.dx + (z - p.z) * p.dz) < 1.2 && Math.abs((x - p.x) * -p.dz + (z - p.z) * p.dx) < p.hw - pad));

  // flat strips; every triangle is wound to face up
  const surface = (quads, y, material, uvOf) => {
    const pos = [], uv = [];
    for (const q of quads) for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) {
      const [A, B, C] = [q[a], q[b], q[c]], up = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]);
      for (const p of up >= 0 ? [A, B, C] : [A, C, B]) { pos.push(p[0], y, p[1]); uv.push(...(uvOf ? [p[2], p[3]] : [p[0], p[1]])); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const m = new THREE.Mesh(geo, material); m.receiveShadow = true; return m;
  };
  const flat = (color, o = {}) => grainGround(new THREE.MeshStandardMaterial({ color, roughness: 0.95, ...o }));
  const tar = [];
  for (const r of [river, city, north, drive, south]) for (let i = 1; i < r.length; i++) {
    const a = r[i - 1], b = r[i];
    tar.push([[...off(a, a.hw), a.s, 1], [...off(b, b.hw), b.s, 1], [...off(b, -b.hw), b.s, -1], [...off(a, -a.hw), a.s, -1]]);
  }
  g.add(surface(tar, Y, roadSurface(flat(0x55565a), { mode: 'ribbon', total: 8.4, gutter: 0, seed: 6 }), true));

  // granite kerbs along every open edge
  const kerbs = [];
  for (const r of [river, city, north, drive, south]) for (const side of [-1, 1]) {
    let line = [];
    const flush = () => { const k = line.length > 2 && kerbGeo(line, Y); if (k) kerbs.push(k); line = []; };
    for (const p of r) {
      const [x, z] = off(p, side * p.hw);
      if (covered(x, z, r) || z > -50) { flush(); continue; }
      line.push({ x, z, ox: -p.dz * side, oz: p.dx * side, s: p.s });
    }
    flush();
  }
  if (kerbs.length) { const k = new THREE.Mesh(merge(kerbs), kerbMaterial()); k.receiveShadow = true; g.add(k); }

  // the river-side footway: granite paving with joints, a yellow tactile line and a stone outer edge. It runs from the park to the towers' drive
  const edge = [...river.filter((p) => p.z < -62 && p.z > -112), ...north.filter((p) => p.z < -113.5)].map((p) => ({ ...p, in: 0.28 }));
  const walk = [], tactile = [], verge = [], trims = [];
  for (let i = 1; i < edge.length; i++) {
    const a = edge[i - 1], b = edge[i], q = (o0, o1) => [off(a, a.hw + o0), off(b, b.hw + o0), off(b, b.hw + o1), off(a, a.hw + o1)];
    if ([a, b].some((p) => [0, 1.5, FOOT].some((o) => covered(...off(p, p.hw + o), north, -0.35) && p.z < -150))) continue;      // open where the towers' drive meets the road
    walk.push(q(0.25, FOOT)); tactile.push(q(2.0, 2.3));
    const [x0, z0] = off(a, a.hw + FOOT), [x1, z1] = off(b, b.hw + FOOT), L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
    trims.push(box(0.16, 0.42, L + 0.05, 0xbdb6a6, (x0 + x1) / 2, WALK - 0.19, (z0 + z1) / 2, ry));
    if (i % 2 === 0) { const [jx, jz] = off(a, a.hw + (FOOT + 0.25) / 2); trims.push(box(FOOT - 0.3, 0.012, 0.05, 0x9c9585, jx, WALK + 0.004, jz, Math.atan2(a.dx, a.dz))); }
    const inner = [off(a, a.hw + FOOT), off(b, b.hw + FOOT), off(b, b.hw + FOOT + 13), off(a, a.hw + FOOT + 13)];
    if (a.z > -124) verge.push(inner);
  }
  g.add(surface(walk, WALK, flat(0xd0c8b6)), surface(tactile, WALK + 0.012, flat(0xd3ab4e)), mesh(merge(trims), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), false));
  g.add(surface(verge, 0.12, flat(0x5a8a35)));

  // the island between the two carriageways, under the flyover: raised, with low shade planting
  const isle = [], bed = [], blooms = [], r = rng(1207);
  for (let i = 1; i < river.length; i++) {
    const find = (p) => { let best = null, d = 1e9; for (const q of city) { const e = Math.abs((q.x - p.x) * p.dx + (q.z - p.z) * p.dz); if (e < d) { d = e; best = q; } } return d < 1.6 ? best : null; };
    const a = river[i - 1], b = river[i]; if (a.z > -58 || b.z < -112) continue;
    const c = find(a), e = find(b); if (!c || !e) continue;
    const A = off(a, -a.hw - 0.28), B = off(b, -b.hw - 0.28), C = off(e, e.hw + 0.28), D = off(c, c.hw + 0.28);
    const wide = (A[0] - D[0]) * -a.dz + (A[1] - D[1]) * a.dx; if (wide > -0.3 && Math.hypot(A[0] - D[0], A[1] - D[1]) < 0.6) continue;
    if (((D[0] - A[0]) * -a.dz + (D[1] - A[1]) * a.dx) > 0) continue;          // the edges have crossed: no island here
    isle.push([A, B, C, D]);
    const w = Math.hypot(A[0] - D[0], A[1] - D[1]);
    const n = Math.floor(w / 0.6); for (let k = 0; k < n; k++) { const t = (k + 0.5 + r.range(-0.2, 0.2)) / n; (r() < 0.1 ? blooms : bed).push({ x: A[0] + (D[0] - A[0]) * t, y: 0.4, z: A[1] + (D[1] - A[1]) * t, ry: r() * 6.3, s: r.range(0.6, 0.85), sy: 0.75 }); }
  }
  if (isle.length) g.add(surface(isle, 0.42, flat(0x4d6e34)));
  const side = [];                                                              // and a clipped hedge on the outer edge of the footway, open where the paths meet it
  edge.forEach((p, i) => { if (i % 1 === 0 && p.z < -66 && p.z > -99 && r() > 0.05) { const [x, z] = off(p, p.hw + FOOT + 0.7); side.push({ x, y: 0.12, z, ry: r() * 6.3, s: 0.85, sy: 0.9 }); } });
  if (bed.length + side.length) { const l = instances(lily(961), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), [...bed, ...side].map((p) => ({ ...p, s: p.s * 1.25, sy: 1 })), false); l.receiveShadow = true; g.add(l); }
  if (blooms.length) g.add(instances(flowerClump(962, 0xf3efe2), leafMaterial, blooms, false));

  // lane paint: solid edge lines, dashes between lanes, an arrow in each lane
  const paint = [], stripe = (a, b, o, w = 0.13) => { const [x0, z0] = off(a, o), [x1, z1] = off(b, o); paint.push(box(w, 0.012, Math.hypot(x1 - x0, z1 - z0) + 0.02, 0xffffff, (x0 + x1) / 2, Y + 0.012, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0))); };
  const line = (road, offset, dash, keep) => { for (let i = 1; i < road.length; i++) { const a = road[i - 1], b = road[i]; if (keep(b) && !covered(...off(b, offset(b) + Math.sign(offset(b)) * 0.6), road, 0.3) && (!dash || (a.s % 7.5) < 3)) stripe(a, b, offset(a)); } };
  for (const road of [river, city]) { const keep = (p) => p.z < -66 && p.z > -108; line(road, () => 0, true, keep); for (const s of [-1, 1]) line(road, (p) => s * (p.hw - 0.45), false, keep); }
  { const keep = (p) => p.z < -114 && p.x > -250; for (const s of [-1, 1]) line(north, (p) => s * (p.hw - 0.45), false, keep); for (const k of [-1, 0, 1]) line(north, (p) => k * (p.hw - 0.45) / 2, true, keep); }
  line(south, () => 0, true, (p) => p.z < -66); for (const k of [-1, 1]) { line(south, (p) => k * (p.hw - 0.5), false, (p) => p.z < -64 && p.z > -96); line(south, (p) => k * 4.3, true, (p) => p.z < -66); }
  const arrow = (p, o) => { const [x, z] = off(p, o), ry = Math.atan2(p.dx, p.dz), put = (w, l, ax, az, turn = 0) => paint.push(box(w, 0.012, l, 0xffffff, x + p.dx * az - p.dz * ax, Y + 0.013, z + p.dz * az + p.dx * ax, ry + turn)); put(0.16, 2.2, 0, -0.6); put(0.16, 1.1, 0.32, 0.55, 0.62); put(0.16, 1.1, -0.32, 0.55, -0.62); };
  for (const [road, z, lanes] of [[river, -80, [-1.9, 1.9]], [city, -80, [-1.9, 1.9]], [north, -138, [-5, -1.7, 1.7, 5]], [north, -168, [-5.5, -1.9, 1.9, 5.5]]]) { const p = road.reduce((a, b) => (Math.abs(b.z - z) < Math.abs(a.z - z) ? b : a)); for (const o of lanes) arrow(p, o); }
  g.add(mesh(merge(paint), wornPaint(flat(0xece8dc, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { wear: 0.6, seed: 17 }), false));
  return g;
}
