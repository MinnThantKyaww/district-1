// The main streets of Thủ Thiêm beyond the detailed bank: Nguyễn Thiện Thành along
// the river and road N12 going east. They take up where the bank road stops, with
// the same cross-section (a kerb, 11 m of asphalt with white edge lines and a yellow
// dashed centre line), then a paved footway and a row of street trees each side.
// Lines come from OpenStreetMap; widths and the trees are from the satellite view.
import * as THREE from 'three';
import { rng, inside, instances } from './kit.js';
import { plant, shadeTree, shrub, flowerClump, leafMaterial } from './plants.js';
import { canvasTexture } from './kit.js';
import { grainGround } from './textures.js';
import { roadSurface, wornPaint, kerbGeo, kerbMaterial, streetHardware, leavesNear, kerbDrifts } from './roadwear.js';
import { pavers } from './residence.js';
import { inRiverWalk } from './riverwalk.js';
import { ZONE, inGalleria, inMetropole, inDjoy, inOpera, inPier, inStageArea, inCentral, inSkyled, inWild } from './layout.js';

// way number in bason.json -> asphalt width in metres
export const STREET_WAYS = { 578: 11, 579: 11, 889: 11, 1629: 11, 856: 11, 967: 11, 909: 7.5, 910: 7.5 };
// the boulevard east of the Opera: its two carriageways (909, 910) with a planted
// median between, and a verge either side next to the plain service roads 908 / 911
const DIVIDED = new Set([909, 910]);
const MEDIANS = [[909, 910, 0], [908, 909, 0], [910, 911, 0]]; // [way, way, 0]
const KERB = 0.6, FOOT = 3.0, FADE = 26, Y = 0.31, BANK_Y = 0.1;
// the footways stand a kerb's height (15 cm) above the road, with a concrete edge wall round them and a ramp at each zebra
const RISE = 0.15;
const EXTEND = new Set([578]); // the street that carries on from the detailed bank road
const FILLET = 7; // radius of the kerb at a junction corner, metres
const random = rng(77);
const WIDTHS = { trunk: 18, primary: 18, secondary: 14, tertiary: 11, residential: 7, unclassified: 7, primary_link: 8, secondary_link: 8, tertiary_link: 7, living_street: 5, service: 4.5, construction: 8 };

// every road's asphalt near the streets, to keep trees, dashes and footways off other roads
function otherRoads(map) {
  const segs = [];
  map.roads.forEach((r, id) => {
    const w = id in STREET_WAYS ? STREET_WAYS[id] + KERB * 2 : WIDTHS[r.kind];
    if (!w) return;
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i];
      if (Math.max(ax, bx) < 30 || Math.min(ax, bx) > 600 || Math.max(az, bz) < 250 || Math.min(az, bz) > 760) continue;
      segs.push({ id, ax, az, dx: bx - ax, dz: bz - az, hw: w / 2 });
    }
  });
  // how far (x, z) is clear of the asphalt of any other way: negative when it lies on one
  return (x, z, self) => {
    let best = Infinity;
    for (const g of segs) {
      if (self instanceof Set ? self.has(g.id) : g.id === self) continue;
      const l2 = g.dx * g.dx + g.dz * g.dz || 1;
      const t = Math.min(1, Math.max(0, ((x - g.ax) * g.dx + (z - g.az) * g.dz) / l2));
      const d = Math.hypot(x - g.ax - g.dx * t, z - g.az - g.dz * t) - g.hw;
      if (d < best) best = d;
    }
    return best;
  };
}

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const std = (o) => new THREE.MeshStandardMaterial(o);

// the cross-section of the carriageway, laid across the strip
function asphaltMap(asphalt) {
  const total = asphalt + KERB * 2, S = 512;
  const m = (v) => Math.round((v / total) * S);
  return canvasTexture(S, 64, (c, w, h) => {
    // all asphalt colour: roadSurface() (roadwear.js) turns the outer KERB band into the concrete gutter
    // and lays the wheel tracks, patches and cracks
    c.fillStyle = '#55565a';
    c.fillRect(0, 0, S, h);
  }, { repeat: false });
}

// a strip between two offsets either side of a line, widths that may change along it
function strip(run, sOf, from, to, uvOf, yOf = () => Y) {
  const pos = [], uv = [], idx = [];
  run.forEach((p, i) => {
    const a = from(i), b = to(i), y = yOf(i);
    pos.push(p.x + p.nx * a, y, p.z + p.nz * a, p.x + p.nx * b, y, p.z + p.nz * b);
    uv.push(...uvOf(i, a, b));
  });
  for (let i = 0; i < run.length - 1; i++) {
    const k = i * 2;
    idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // make sure the strip faces up whichever way the line runs: judged on the whole strip, since a footway that
  // fades in from nothing has no direction at its first point (those used to come out facing down, unseen from above)
  const n = g.attributes.normal;
  let up = 0;
  for (let i = 0; i < n.count; i++) up += n.getY(i);
  if (up < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  void sOf;
  return g;
}

// cut a way into runs that lie outside the detailed bank, with a smooth normal at every point
function runsOf(pts, extend = false) {
  const out = [];
  let cur = [], ext = false;
  for (let i = 1; i < pts.length; i++) {
    const mid = [(pts[i - 1][0] + pts[i][0]) / 2, (pts[i - 1][1] + pts[i][1]) / 2];
    if (inside(ZONE, mid[0], mid[1])) {
      if (cur.length > 1) out.push({ pts: cur, ext });
      cur = []; ext = false;
      continue;
    }
    if (!cur.length) {
      // where a street leaves the bank, start one point back inside it and ramp up from the bank's ground
      // level, so the two roads overlap instead of butting at a raised edge
      if (extend && i >= 2 && inside(ZONE, pts[i - 2][0], pts[i - 2][1])) { cur.push(pts[i - 2]); ext = true; }
      cur.push(pts[i - 1]);
    }
    cur.push(pts[i]);
  }
  if (cur.length > 1) out.push({ pts: cur, ext });
  // a point every 3 m or so, so footways can narrow where another road crosses
  const dense = (line) => {
    const res = [line[0]];
    for (let i = 1; i < line.length; i++) {
      const [x0, z0] = line[i - 1], [x1, z1] = line[i], n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 3));
      for (let k = 1; k <= n; k++) res.push(k === n ? line[i] : [x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n]);
    }
    return res;
  };
  return out.map((o) => ({ line: dense(o.pts), ext: o.ext })).map(({ line, ext }) => {
    const segs = line.slice(1).map(([x, z], i) => {
      const [x0, z0] = line[i], len = Math.hypot(x - x0, z - z0);
      return { dx: (x - x0) / len, dz: (z - z0) / len, len };
    });
    let s = 0;
    const run = line.map(([x, z], i) => {
      const a = segs[Math.max(0, i - 1)], b = segs[Math.min(segs.length - 1, i)];
      let dx = a.dx + b.dx, dz = a.dz + b.dz;
      const l = Math.hypot(dx, dz) || 1;
      dx /= l;
      dz /= l;
      const miter = Math.min(1.7, 1 / Math.max(0.55, dx * b.dx + dz * b.dz));
      const p = { x, z, dx, dz, nx: -dz, nz: dx, miter, s };
      s += b.len * (i < segs.length ? 1 : 0);
      return p;
    });
    const total = run[run.length - 1].s;
    run.forEach((p) => { p.fade = smooth(FADE - 8, FADE + 8, Math.min(p.s, total - p.s)); });
    return { run, total, segs, ext };
  });
}

// every node where a street meets another road (or ends in one): the arms leaving it,
// each with its direction, half width and whether it is one of the marked streets
function junctionsOf(map) {
  const nodes = new Map();
  map.roads.forEach((r, id) => {
    const street = id in STREET_WAYS, w = street ? STREET_WAYS[id] + KERB * 2 : WIDTHS[r.kind];
    if (!w) return;
    r.pts.forEach(([x, z], i) => {
      const key = `${Math.round(x * 2)},${Math.round(z * 2)}`;
      if (!nodes.has(key)) nodes.set(key, { x, z, arms: [] });
      const n = nodes.get(key);
      for (const j of [i - 1, i + 1]) {
        if (j < 0 || j >= r.pts.length) continue;
        const dx = r.pts[j][0] - x, dz = r.pts[j][1] - z, len = Math.hypot(dx, dz);
        if (len < 0.5) continue;
        const ux = dx / len, uz = dz / len, path = [[x, z]];
        for (let q = j; q >= 0 && q < r.pts.length; q += j - i) path.push(r.pts[q]);
        // how far the way keeps its first heading (within 1.5 m): corners can use that much room
        let acc = 0, straight = 0;
        for (let q = 1; q < path.length; q++) {
          const [px, pz] = path[q], along = (px - x) * ux + (pz - z) * uz, off = Math.abs(-(px - x) * uz + (pz - z) * ux);
          if (off > 1.5) break;
          straight = along; acc = q;
        }
        void acc;
        n.arms.push({ id, street, kind: r.kind, ux, uz, len, hw: w / 2, path, straight: Math.max(len, straight) });
      }
    });
  });
  const out = [];
  for (const n of nodes.values()) {
    if (!n.arms.some((a) => a.street) || n.arms.every((a) => a.street && n.arms.length < 3)) continue;
    if (n.arms.length < 2 || inside(ZONE, n.x, n.z)) continue;
    n.arms.sort((a, b) => Math.atan2(a.uz, a.ux) - Math.atan2(b.uz, b.ux));
    for (const a of n.arms) {
      const others = n.arms.filter((b) => b !== a);
      a.reach = Math.min(a.len * 0.5, Math.max(...others.map((b) => b.hw)) + 2.5);
    }
    // a crossing worth zebras: three or more arms that are not driveways
    n.crossing = n.arms.filter((a) => a.kind !== 'service').length >= 3;
    n.cut = Math.max(...n.arms.map((a) => a.reach)) + (n.crossing ? 18 : 3);
    out.push(n);
  }
  return out;
}

// the kerb corners where neighbouring arms meet: the point where their kerb lines cross, and the round fillet
// that cuts it, up to FILLET metres, limited by how far the arms run straight
function cornersOf(n) {
  const arms = n.arms, k = arms.length, out = new Map();
  for (let i = 0; i < k; i++) {
    const a = arms[i], b = arms[(i + 1) % k];
    let gap = Math.atan2(b.uz, b.ux) - Math.atan2(a.uz, a.ux);
    if (gap <= 0) gap += Math.PI * 2;
    if (!(gap > 0.35 && gap < 2.95)) continue;
    const ax = -a.uz, az = a.ux, bx = -b.uz, bz = b.ux; // normals turned towards the next arm
    const px = n.x + ax * a.hw, pz = n.z + az * a.hw, qx = n.x - bx * b.hw, qz = n.z - bz * b.hw;
    const det = a.ux * -b.uz - a.uz * -b.ux;
    if (Math.abs(det) < 1e-4) continue;
    const s = ((qx - px) * -b.uz - (qz - pz) * -b.ux) / det;
    const t = (a.ux * (qz - pz) - a.uz * (qx - px)) / det;
    if (!(s > 0 && t > 0)) continue;
    const half = Math.tan(gap / 2);
    const room = Math.min(a.straight * 0.9 - s, b.straight * 0.9 - t);
    const tan = street2(a, b) ? Math.max(0, Math.min(FILLET / half, room)) : 0;
    out.set(i, { a, b, s, t, gap, x: px + a.ux * s, z: pz + a.uz * s, tan: tan > 1 ? tan : 0, half });
  }
  return out;
}
const street2 = (a, b) => a.street && b.street;

// point and heading at a distance along an arm's way
function alongPath(path, d) {
  let acc = 0;
  for (let i = 1; i < path.length; i++) {
    const [x0, z0] = path[i - 1], [x1, z1] = path[i], L = Math.hypot(x1 - x0, z1 - z0) || 1;
    if (acc + L >= d || i === path.length - 1) {
      const t = Math.min(1, Math.max(0, (d - acc) / L));
      return { x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, ux: (x1 - x0) / L, uz: (z1 - z0) / L };
    }
    acc += L;
  }
}

const upFace = (g) => {
  g.computeVertexNormals();
  const n = g.attributes.normal;
  let up = 0;
  for (let i = 0; i < n.count; i++) up += n.getY(i);   // the whole shape, not its first point (that can be a sliver)
  if (up < 0) {
    const idx = g.index.array;
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    g.computeVertexNormals();
  }
  return g;
};
// a band between two rows of points
// vertical walls round a footway drawn as rows of two points (strip / bandGeo): both long edges and both ends,
// from its top down to `bottom`, so a raised footway never shows a gap under its edge
function footSkirt(geo, bottom) {
  const p = geo.attributes.position, rows = p.count / 2;
  if (rows < 2) return null;
  const v = (k) => [p.getX(k), p.getY(k), p.getZ(k)], pos = [], uv = [];
  // each wall twice, once facing each way, so it lights right from either side with the one-sided granite
  // kerb material; u runs in metres along it (a joint every metre, like the kerb stones), v from foot to top
  let run = 0;
  const wall = (a, b) => {
    const [ax, ay, az] = v(a), [bx, by, bz] = v(b), u0 = run, u1 = (run += Math.hypot(bx - ax, bz - az));
    const A = [ax, ay, az, u0, 1], B = [bx, by, bz, u1, 1], C = [bx, bottom, bz, u1, 0], D = [ax, bottom, az, u0, 0];
    for (const q of [A, B, C, A, C, D, A, C, B, A, D, C]) { pos.push(q[0], q[1], q[2]); uv.push(q[3], q[4]); }
  };
  // no wall where the footway has faded to nothing (it would stand on the road as a thin fin)
  const wide = (r) => Math.hypot(p.getX(r * 2) - p.getX(r * 2 + 1), p.getZ(r * 2) - p.getZ(r * 2 + 1)) > 0.08;
  for (let i = 0; i < rows - 1; i++) if (wide(i) || wide(i + 1)) { wall(i * 2, i * 2 + 2); wall(i * 2 + 1, i * 2 + 3); }
  if (wide(0)) wall(0, 1);
  if (wide(rows - 1)) wall((rows - 1) * 2, (rows - 1) * 2 + 1);
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
function bandGeo(rows, y, uvOf = () => [0, 0]) {
  const pos = [], uv = [], idx = [];
  rows.forEach(([p, q], i) => { pos.push(p[0], y, p[1], q[0], y, q[1]); uv.push(...uvOf(i, 0), ...uvOf(i, 1)); });
  for (let i = 0; i < rows.length - 1; i++) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return upFace(g);
}

// the asphalt where the roads meet: each arm out to its reach, rounded kerb corners between neighbouring street
// arms (sharp ones elsewhere), a straight edge otherwise. Extras: the kerb stones round each rounded corner,
// the paving beside it, and the footway beside every street arm out to where the long footways take over.
function junctionShape(n, extras, clear) {
  const arms = n.arms, k = arms.length, corners = cornersOf(n);
  const pts = [];
  for (let i = 0; i < k; i++) {
    const a = arms[i], c = corners.get(i), p = corners.get((i + k - 1) % k);
    const ax = -a.uz, az = a.ux;
    const dR = c && c.tan ? c.s + c.tan : a.reach, dL = p && p.tan ? p.t + p.tan : a.reach;
    const hwR = c ? a.hw : a.hw - KERB, hwL = p ? a.hw : a.hw - KERB; // a side with no corner keeps its kerb stone
    pts.push([n.x + a.ux * dL - ax * hwL, n.z + a.uz * dL - az * hwL], [n.x + a.ux * dR + ax * hwR, n.z + a.uz * dR + az * hwR]);
    if (!c) continue;
    if (!c.tan) { if (c.s < a.reach && c.t < c.b.reach) pts.push([c.x, c.z]); continue; }
    // the rounded corner: circle of radius R tangent to both kerb lines, centre on the grass side
    const bis = [c.a.ux + c.b.ux, c.a.uz + c.b.uz], bl = Math.hypot(...bis), dO = c.tan / Math.cos(c.gap / 2);
    const O = [c.x + (bis[0] / bl) * dO, c.z + (bis[1] / bl) * dO], R = c.tan * c.half;
    const a0 = Math.atan2(c.z + c.a.uz * c.tan - O[1], c.x + c.a.ux * c.tan - O[0]);
    let d = Math.atan2(c.z + c.b.uz * c.tan - O[1], c.x + c.b.ux * c.tan - O[0]) - a0;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    const N = 14, at = (r, j) => [O[0] + Math.cos(a0 + d * (j / N)) * r, O[1] + Math.sin(a0 + d * (j / N)) * r];
    for (let j = 1; j < N; j++) pts.push(at(R, j));
    // kerb stones on the asphalt side of the arc, and paving beside it on the grass side
    const rows = (r0, r1) => Array.from({ length: N + 1 }, (_, j) => [at(r0, j), at(r1, j)]);
    extras.kerb.push(bandGeo(rows(R, R + KERB), Y + 0.012));
    // the granite kerb itself, its road face half way across the band, its back toward the corner paving
    extras.kerb3d.push(Array.from({ length: N + 1 }, (_, j) => { const [x, z] = at(R + KERB / 2, j), a = a0 + d * (j / N); return { x, z, ox: -Math.cos(a), oz: -Math.sin(a), s: (j / N) * Math.abs(d) * (R + KERB / 2) }; }));
    if (R - FOOT > 0.4 && c.a.street && c.b.street) extras.foot.push(bandGeo(rows(R - FOOT, R), Y + RISE, (j, q) => [q ? FOOT : 0, (j / N) * Math.abs(d) * R]));
  }
  // the footway beside each street arm, along the corner sides and the straight sides alike
  for (let i = 0; i < k; i++) {
    const a = arms[i];
    if (!a.street) continue;
    const c = corners.get(i), p = corners.get((i + k - 1) % k);
    const pathLen = a.path.reduce((s, q, j) => s + (j ? Math.hypot(q[0] - a.path[j - 1][0], q[1] - a.path[j - 1][1]) : 0), 0);
    const to = Math.min(34, pathLen);
    for (const [side, corner] of [[1, c], [-1, p]]) {
      const from = corner && corner.tan ? (side > 0 ? corner.s : corner.t) + corner.tan : corner ? (side > 0 ? corner.s : corner.t) : 0;
      if (from >= to - 1) continue;
      const rows = [], steps = Math.max(2, Math.ceil((to - from) / 2));
      for (let j = 0; j <= steps; j++) {
        const q = alongPath(a.path, from + ((to - from) * j) / steps);
        if (inside(ZONE, q.x, q.z)) break;
        const nx = -q.uz * side, nz = q.ux * side;
        const o = [[q.x + nx * (a.hw - 0.02), q.z + nz * (a.hw - 0.02)], [q.x + nx * (a.hw + FOOT), q.z + nz * (a.hw + FOOT)]];
        if (clear(o[1][0], o[1][1], new Set(arms.map((m) => m.id))) < 0.5) break;
        rows.push(side > 0 ? o : [o[1], o[0]]);
      }
      if (rows.length > 1) extras.foot.push(bandGeo(rows, Y + RISE, (j, q) => [q ? FOOT : 0, from + j * 2]));
    }
  }
  // the asphalt: a fan from the middle of the junction
  const pos = [n.x, Y + 0.006, n.z], uv = [0.5, -100], idx = [];
  for (const [x, z] of pts) pos.push(x, Y + 0.006, z), uv.push(0.5, -100);
  for (let i = 0; i < pts.length; i++) idx.push(0, 1 + ((i + 1) % pts.length), 1 + i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return upFace(g);
}

// a zebra crossing just beyond the junction on one arm, and the stop line
// behind it across the lane coming in (traffic keeps right)
function crossingOn(n, a, out, ramps) {
  const from = a.reach + 0.6;
  if (a.len < from + 6) return;
  const asphaltHalf = a.street ? (a.hw - KERB) : a.hw;
  const across = asphaltHalf - 0.5, nx = -a.uz, nz = a.ux, ry = Math.atan2(a.ux, a.uz);
  const mid = from + 1.6;
  // a concrete ramp at each end, from the road up to the raised footway (about 1 in 8), as wide as the zebra
  if (a.street && ramps) for (const side of [-1, 1]) {
    const P = (o, along, h) => [n.x + a.ux * along + nx * side * o, h, n.z + a.uz * along + nz * side * o];
    const o0 = asphaltHalf - 0.9, o1 = a.hw - 0.02, l0 = mid - 1.7, l1 = mid + 1.7, lo = Y + 0.004, hi = Y + RISE + 0.004;
    const A = P(o0, l0, lo), B = P(o0, l1, lo), C = P(o1, l1, hi), D = P(o1, l0, hi), E = P(o1, l1, lo), F = P(o1, l0, lo);
    ramps.push(A, B, C, A, C, D, B, E, C, A, D, F);   // the slope and its two side wedges
  }
  for (let o = -across + 0.25; o <= across - 0.2; o += 1.0) {
    out.push(new THREE.PlaneGeometry(0.5, 3.2).rotateX(-Math.PI / 2).rotateY(ry)
      .translate(n.x + a.ux * mid + nx * o, Y + 0.012, n.z + a.uz * mid + nz * o));
  }
  // incoming traffic heads along -u; its right-hand side is -n
  const d = from + 4.0, side = -1;
  out.push(new THREE.PlaneGeometry(asphaltHalf - 0.3, 0.4).rotateX(-Math.PI / 2).rotateY(ry)
    .translate(n.x + a.ux * d + nx * side * (asphaltHalf / 2), Y + 0.012, n.z + a.uz * d + nz * side * (asphaltHalf / 2)));
}

// a square pit round each street tree, the usual Saigon footway pit: a low granite frame 1.3 m across, square to
// the kerb and 4 cm proud of the paving, round dark soil (the leaves round each tree fall on it too)
let pitSoil = null;
export function treePits(trees, y) {
  const g = new THREE.Group();
  if (!trees.length) return g;
  const W = 1.3, T = 0.12, H = 0.06;
  const frame = mergeGeometries([
    new THREE.BoxGeometry(W, H, T).translate(0, H / 2 - 0.02, (W - T) / 2),
    new THREE.BoxGeometry(W, H, T).translate(0, H / 2 - 0.02, -(W - T) / 2),
    new THREE.BoxGeometry(T, H, W - T * 2).translate((W - T) / 2, H / 2 - 0.02, 0),
    new THREE.BoxGeometry(T, H, W - T * 2).translate(-(W - T) / 2, H / 2 - 0.02, 0),
  ]);
  const turn = rng(5150);   // each pit a quarter turn or more, so the soil is not the same twice in a row
  const at = trees.map((p) => ({ x: p.x, y, z: p.z, ry: (p.along ?? 0) + Math.floor(turn() * 4) * Math.PI / 2 }));
  // The rim and soil already sit 4 and 2 cm above paving. Large slope offsets clip several pixels off distant trunks.
  // the soil: dark loam in clumps, grit, a little moss at the rim and a few fallen leaves (bàng red-orange and yellow)
  const soilMap = () => canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#4a3828'; c.fillRect(0, 0, w, h);
    let r = 97; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 420; i++) { c.fillStyle = ['#3a2b1f', '#5a4532', '#43331f', '#614b36'][i % 4]; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 9, 2 + rnd() * 6, rnd() * 3.1, 0, 6.3); c.fill(); }
    for (let i = 0; i < 260; i++) { c.fillStyle = rnd() < 0.5 ? '#8a8174' : '#6f675c'; c.fillRect(rnd() * w, rnd() * h, 1.5 + rnd() * 2, 1.5 + rnd() * 2); }   // grit
    for (let i = 0; i < 70; i++) {   // moss creeping in from the rim
      const e = Math.floor(rnd() * 4), t = rnd() * w, d = rnd() * 22;
      const [x, y] = [[t, d], [t, h - d], [d, t], [w - d, t]][e];
      c.fillStyle = ['rgba(86,112,40,0.55)', 'rgba(110,130,50,0.45)'][i % 2]; c.beginPath(); c.ellipse(x, y, 4 + rnd() * 8, 3 + rnd() * 5, rnd() * 3, 0, 6.3); c.fill();
    }
    for (let i = 0; i < 9; i++) {   // fallen leaves
      c.save(); c.translate(30 + rnd() * (w - 60), 30 + rnd() * (h - 60)); c.rotate(rnd() * 6.3);
      c.fillStyle = ['#c0502c', '#d9a43a', '#9a6a2a', '#e2b84e'][i % 4]; c.beginPath(); c.ellipse(0, 0, 11 + rnd() * 6, 5 + rnd() * 2, 0, 0, 6.3); c.fill();
      c.strokeStyle = 'rgba(60,35,20,0.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-12, 0); c.lineTo(12, 0); c.stroke(); c.restore();
    }
  }, { repeat: false });
  pitSoil ??= [new THREE.MeshStandardMaterial({ map: soilMap(), roughness: 1, polygonOffset: true, polygonOffsetFactor: -0.45, polygonOffsetUnits: -2 }),
    new THREE.MeshStandardMaterial({ color: 0xb8b4aa, roughness: 0.82, polygonOffset: true, polygonOffsetFactor: -0.55, polygonOffsetUnits: -3 })];
  const soil = new THREE.PlaneGeometry(W - T * 2, W - T * 2).rotateX(-Math.PI / 2).translate(0, 0.02, 0);
  const frames = instances(frame, pitSoil[1], at, false), soils = instances(soil, pitSoil[0], at, false);
  frames.receiveShadow = soils.receiveShadow = true;
  g.add(frames, soils);
  return g;
}

export function streets(map) {
  const g = new THREE.Group();
  const clear = otherRoads(map);
  const joins = junctionsOf(map);
  // keep the centre dashes out of the junctions and off the crossings
  const nearJoin = (x, z) => joins.some((n) => Math.hypot(x - n.x, z - n.z) < Math.max(...n.arms.map((a) => a.reach)) + (n.crossing ? 8 : 2));
  const asphalt = [], foot = [], dashes = [], spots = [];
  const narrow = [];
  const roadMat = roadSurface(grainGround(std({ map: asphaltMap(11), roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })), { total: 11 + KERB * 2, gutter: KERB });
  const tile = pavers(0xcfc7b4, 128, 64, 0.04, '#9a9488');
  tile.repeat.set(1 / 4.8, 1 / 2.4);
  const footMat = grainGround(std({ map: tile, roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -0.35, polygonOffsetUnits: -1 }));
  const dashMat = wornPaint(std({ color: 0xe8c552, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), { wear: 1.0, seed: 3 });
  const kerbLines = [], hw_ = { grates: [], covers: [], utility: [], leaves: [] }, hr = rng(4242);
  const dashParts = [], ends = new Map(), edgeLines = [];

  for (const [id, width] of Object.entries(STREET_WAYS)) {
    const way = map.roads[id];
    if (!way) continue;
    const total = width + KERB * 2, hw = total / 2;
    for (const { run, total: len, ext } of runsOf(way.pts, EXTEND.has(Number(id)))) {
      if (len < 4) continue;
      const rampY = (i) => (ext ? BANK_Y + (Y - BANK_Y) * smooth(0, 13, run[i].s) : Y);
      // remember where a run reaches the true end of a way, to fill the junction there
      const first = run[0], last = run[run.length - 1];
      const addEnd = (p, q, along) => {
        const key = `${Math.round(p.x)},${Math.round(p.z)}`;
        const d = Math.hypot(q.x - p.x, q.z - p.z) || 1;
        if (!ends.has(key)) ends.set(key, []);
        ends.get(key).push({ x: p.x, z: p.z, dx: (q.x - p.x) / d, dz: (q.z - p.z) / d, hw, reach: Math.min(18, along * 0.6) });
      };
      const wp = way.pts;
      if (first.x === wp[0][0] && first.z === wp[0][1]) addEnd(first, run[1], len);
      const wl = wp[wp.length - 1];
      if (last.x === wl[0] && last.z === wl[1]) addEnd(last, run[run.length - 2], len);
      (width === 11 ? asphalt : narrow).push(strip(run, null, (i) => -hw * run[i].miter, (i) => hw * run[i].miter, (i, a, b) => [[0, run[i].s / 6], [1, run[i].s / 6]].flat(), rampY));
      for (const side of [-1, 1]) {
        // narrower where another road's asphalt would lie across the footway
        const reach = DIVIDED.has(Number(id)) ? hw + FOOT + 1 : hw + FOOT * 0.6; // the boulevard keeps the space between carriageways for its median
        const fit = run.map((p) => p.fade * smooth(0, 2.5, clear(p.x + p.nx * side * reach, p.z + p.nz * side * reach, Number(id))));
        const inner = (i) => side * (hw * run[i].miter - 0.02), outer = (i) => side * (hw * run[i].miter - 0.02 + (FOOT + 0.02) * fit[i]); // no sliver where it narrows to nothing
        foot.push(strip(run, null, side < 0 ? outer : inner, side < 0 ? inner : outer, (i, a, b) => [Math.abs(a) , run[i].s, Math.abs(b), run[i].s], (i) => rampY(i) + RISE));
        // the granite kerb, wherever there is a footway behind it: its road face half way across the gutter band
        let line = [];
        const flush = () => { if (line.length > 1) kerbLines.push(line); line = []; };
        run.forEach((p, i) => {
          if (fit[i] < 0.6 || (ext && p.s < 16)) { flush(); return; }
          const o = side * (hw * p.miter - KERB / 2);
          line.push({ x: p.x + p.nx * o, z: p.z + p.nz * o, ox: p.nx * side, oz: p.nz * side, s: p.s });
        });
        flush();
        // a gully grate in the gutter every 30 m, a square utility cover on the footway every 41 m
        const at = (s) => { const i = run.findIndex((q, k) => k < run.length - 1 && run[k + 1].s >= s); if (i < 0) return null; const a = run[i], b = run[i + 1], t = (s - a.s) / Math.max(0.01, b.s - a.s); return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, a, i }; };
        for (let sg = (side > 0 ? 11 : 26); sg < len - 8; sg += 30) {
          const q = at(sg); if (!q || fit[q.i] < 0.9) continue;
          const o = side * (hw * q.a.miter - KERB * 0.75), x = q.x + q.a.nx * o, z = q.z + q.a.nz * o;
          if (nearJoin(x, z) || clear(x, z, Number(id)) < 0.5) continue;
          hw_.grates.push({ x, z, ry: Math.atan2(q.a.dx, q.a.dz) });
        }
        for (let su = (side > 0 ? 5 : 25); su < len - 6; su += 41) {
          const q = at(su); if (!q || fit[q.i] < 0.9) continue;
          const o = side * (hw * q.a.miter + 0.75), x = q.x + q.a.nx * o, z = q.z + q.a.nz * o;
          if (nearJoin(x, z) || clear(x, z, Number(id)) < 1 || inCentral(x, z) || inRiverWalk(x, z)) continue;
          hw_.utility.push({ x, z, y: Y + RISE, ry: Math.atan2(q.a.dx, q.a.dz), side, s: 1 });
        }
      }
      // round manhole covers in the lanes, one side then the other
      for (let sc = 20, k = 0; sc < len - 10; sc += 52, k++) {
        const i = run.findIndex((q, j) => j < run.length - 1 && run[j + 1].s >= sc); if (i < 0) continue;
        const a = run[i], b = run[i + 1], t = (sc - a.s) / Math.max(0.01, b.s - a.s);
        const o = (k % 2 ? 1 : -1) * (hw - KERB) * (0.42 + 0.1 * hr()), x = a.x + (b.x - a.x) * t + a.nx * o, z = a.z + (b.z - a.z) * t + a.nz * o;
        if (nearJoin(x, z) || clear(x, z, Number(id)) < 0) continue;
        hw_.covers.push({ x, z, ry: hr() * 6.28 });
      }
      // white edge lines, drawn as their own strips so they can stop before a junction instead of
      // running on across the mouth of the rounded corners
      const edgeAt = (p) => !ext && !joins.some((n) => Math.hypot(p.x - n.x, p.z - n.z) < n.cut);
      for (const side of [-1, 1]) {
        const off = side * (hw - KERB - 0.7 - 0.07);
        let from = -1;
        for (let i = 0; i <= run.length; i++) {
          const ok = i < run.length && edgeAt(run[i]);
          if (ok && from < 0) from = i;
          if ((!ok || i === run.length - 1) && from >= 0) {
            const to = ok ? i : i - 1;
            if (to - from >= 1) {
              const sub = run.slice(from, to + 1), base = from;
              edgeLines.push(strip(sub, null, () => off - 0.07, () => off + 0.07, () => [0, 0, 1, 1], (k) => (ext ? BANK_Y + (Y - BANK_Y) * smooth(0, 13, run[base + k].s) : Y) + 0.008));
            }
            from = -1;
          }
        }
      }
      // yellow dashes down the middle, kept away from the ends where roads meet
      for (let s = ext ? 5 : 18; s < len - 18; s += 6) {
        const i = run.findIndex((p, k) => k < run.length - 1 && run[k + 1].s >= s);
        const a = run[i], b = run[i + 1], t = (s - a.s) / Math.max(0.01, b.s - a.s);
        const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
        if (clear(x, z, Number(id)) < 0 || nearJoin(x, z)) continue;
        const dg = new THREE.PlaneGeometry(0.16, 3).rotateX(-Math.PI / 2).rotateY(Math.atan2(a.dx, a.dz)).translate(x, Y + 0.01, z);
        dashParts.push(dg);
      }
      // street trees on the footways, staggered, well back from the junctions
      for (let s = 36, k = 0; s < len - 36; s += 12, k++) {
        const i = run.findIndex((p, j) => j < run.length - 1 && run[j + 1].s >= s);
        const a = run[i], b = run[i + 1], t = (s - a.s) / Math.max(0.01, b.s - a.s);
        const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
        for (const side of [-1, 1]) {
          const off = side * (hw + 0.2 + FOOT * 0.55), px = x + a.nx * off, pz = z + a.nz * off;
          if (inGalleria(px, pz) || inMetropole(px, pz) || inDjoy(px, pz) || inOpera(px, pz) || inPier(px, pz) || inStageArea(px, pz) || inCentral(px, pz) || inSkyled(px, pz, 3) || inWild(px, pz) || inRiverWalk(px, pz)) continue;
          if (inside(ZONE, px, pz) || clear(px, pz, Number(id)) < 2) continue;
          spots.push({ x: px, z: pz, ry: random() * 6, s: random.range(0.7, 1.0), along: Math.atan2(a.dx, a.dz) });
          const ko = side * (hw - KERB / 2);
          hw_.leaves.push(...leavesNear({ x: px, z: pz }, { kx: x + a.nx * ko, kz: z + a.nz * ko, ox: a.nx * side, oz: a.nz * side, ax: a.dx, az: a.dz, footY: Y + RISE + 0.016 }, hr));
        }
      }
    }
  }
  // where two or more streets meet, the wedge between them is asphalt too: the
  // hull of each street's width, reaching out along it
  const patches = [];
  for (const list of ends.values()) {
    if (list.length < 2) continue;
    const pts = [];
    for (const e of list) for (const d of [0, Math.min(e.reach, e.hw + 1)]) for (const k of [-1, 1]) pts.push([e.x + e.dx * d - e.dz * k * e.hw, e.z + e.dz * d + e.dx * k * e.hw]);
    const hull = hullOf(pts);
    const cx = hull.reduce((a, p) => a + p[0], 0) / hull.length, cz = hull.reduce((a, p) => a + p[1], 0) / hull.length;
    const pos = [cx, Y + 0.002, cz], uv = [0.5, -100];
    for (const [x, z] of hull) pos.push(x, Y + 0.002, z), uv.push(0.5, -100);
    const idx = [];
    for (let i = 0; i < hull.length; i++) idx.push(0, 1 + i, 1 + ((i + 1) % hull.length));
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    pg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    pg.setIndex(idx);
    pg.computeVertexNormals();
    if (pg.attributes.normal.getY(0) < 0) {
      for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
      pg.setIndex(idx);
      pg.computeVertexNormals();
    }
    patches.push(pg);
  }
  asphalt.push(...patches);
  const mk = (geos, mat, cast = false) => {
    if (!geos.length) return null;
    const mesh = new THREE.Mesh(THREE_merge(geos), mat);
    mesh.receiveShadow = true;
    mesh.castShadow = cast;
    return mesh;
  };
  // the junctions themselves, laid over the strips so edge lines and kerbs stop at the mouth
  // (built afresh: clone() would drop the grain shader)
  const joinMat = roadSurface(grainGround(std({ map: roadMat.map, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 })), { total: 11 + KERB * 2, gutter: KERB, seed: 2 });
  const zebra = [];
  const ramps = [];
  for (const n of joins) if (n.crossing) for (const a of n.arms) if (a.kind !== 'service') crossingOn(n, a, zebra, ramps);
  const paintMat = wornPaint(std({ color: 0xeeebe2, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }), { wear: 0.9, seed: 5 });
  const extras = { kerb: [], foot: [], kerb3d: [] };
  const joinGeos = joins.map((n) => junctionShape(n, extras, clear));
  const edgeMat = wornPaint(std({ color: 0xe9e6dd, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), { wear: 0.75, seed: 9 });
  const kerbMat = std({ color: 0x8a877f, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -9, polygonOffsetUnits: -9 }); // the gutter band round the corners
  for (const m of [mk(asphalt, roadMat), mk(foot, footMat), mk(dashParts, dashMat), mk(edgeLines, edgeMat), mk(joinGeos, joinMat), mk(extras.foot, footMat), mk(extras.kerb, kerbMat), mk(zebra, paintMat)]) if (m) g.add(m);
  // the raised footways' concrete edge, all round each footway down into the ground, and the zebra ramps
  {
    const walls = [...foot, ...extras.foot].map((f) => footSkirt(f, 0)).filter(Boolean);
    if (walls.length) { const m = new THREE.Mesh(mergeGeometries(walls), kerbMaterial()); m.receiveShadow = true; g.add(m); }   // the same granite as the kerbs
    if (ramps.length) {
      const rg = new THREE.BufferGeometry();
      rg.setAttribute('position', new THREE.Float32BufferAttribute(ramps.flat(), 3));
      rg.computeVertexNormals();
      const m = new THREE.Mesh(rg, grainGround(std({ color: 0x9c988e, roughness: 0.9, side: THREE.DoubleSide })));
      m.receiveShadow = true; g.add(m);
    }
  }
  // granite kerbs along the streets and round the corners, then the drains, covers and leaves
  const kerbs = [...kerbLines, ...extras.kerb3d].map((l) => kerbGeo(l, Y)).filter(Boolean);
  if (kerbs.length) { const km = new THREE.Mesh(mergeGeometries(kerbs), kerbMaterial()); km.receiveShadow = true; km.castShadow = true; g.add(km); }
  // no utility cover under a tree
  hw_.utility = hw_.utility.filter((u) => !spots.some((t) => Math.hypot(t.x - u.x, t.z - u.z) < 1.8));
  for (const l of kerbLines) hw_.leaves.push(...kerbDrifts(l, hr, Y + 0.012));
  g.add(streetHardware(hw_, Y));
  if (narrow.length) {
    const narrowMat = roadSurface(grainGround(std({ map: asphaltMap(7.5), roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })), { total: 7.5 + KERB * 2, gutter: KERB, seed: 4 });
    const m = mk(narrow, narrowMat);
    if (m) g.add(m);
  }
  // the trees stand 2.4 m apart at least (plant() drops the rest), so their pits follow the same list
  const kept = [];
  const housed = (x, z) => map.buildings.some((b) => inside(b, x, z));   // two stood unseen inside the Customs House
  const trees = spots.filter((p) => { if (housed(p.x, p.z) || kept.some((k) => Math.hypot(k.x - p.x, k.z - p.z) < 2.4)) return false; kept.push(p); return true; });
  // Keep the flared roots in the soil instead of burying them below the raised pavement.
  g.add(plant(shadeTree(89, [0x4a9a22, 0x6aa828]), trees.map(t => ({ ...t, y: Y + RISE + 0.02 })), false));
  g.add(treePits(trees, Y + RISE));
  const grass = grainGround(std({ color: 0x4f9a2a, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
  g.add(medians(map, clear, grass));
  return g;
}

// ---- the median of the boulevard: a raised grass strip with shrubs and flowers, open where a street crosses ----
function medians(map, clear, grassMat) {
  const group = new THREE.Group(), strips = [], bushes = [], flowers = [], trees = [];
  const edge = (id) => (id in STREET_WAYS ? (STREET_WAYS[id] + KERB * 2) / 2 : { residential: 3.5, tertiary: 5.5 }[map.roads[id].kind] ?? 3.5);
  const nearest = (x, z, pts) => {
    let best = { d: Infinity };
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l2));
      const qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(x - qx, z - qz);
      if (d < best.d) best = { d, qx, qz };
    }
    return best;
  };
  const HEIGHT = Y + 0.09;
  for (const [ia, ib] of MEDIANS) {
    const A = map.roads[ia], B = map.roads[ib];
    if (!A || !B) continue;
    const ignore = new Set([ia, ib]);
    // sample A every ~3 m, then cut where the gap closes or a street crosses
    const samples = [];
    for (let i = 1; i < A.pts.length; i++) {
      const [x0, z0] = A.pts[i - 1], [x1, z1] = A.pts[i], len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 3));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) samples.push({ x: x0 + ((x1 - x0) * k) / n, z: z0 + ((z1 - z0) * k) / n, dx: (x1 - x0) / len, dz: (z1 - z0) / len });
    }
    const pieces = [];
    let cur = [];
    for (const p of samples) {
      const q = nearest(p.x, p.z, B.pts), gap = q.d - edge(ia) - edge(ib);
      const crossed = clear(p.x, p.z, ignore) < 4;
      if (gap > 0.8 && gap < 9 && !crossed && !inside(ZONE, p.x, p.z)) cur.push({ ...p, mx: (p.x + q.qx) / 2, mz: (p.z + q.qz) / 2, half: gap / 2 - 0.05 });
      else { if (cur.length > 2) pieces.push(cur); cur = []; }
    }
    if (cur.length > 2) pieces.push(cur);
    for (const piece of pieces) {
      const pos = [], idx = [], uv = [];
      piece.forEach((p, i) => {
        // the strip runs between the two kerbs: across the line A to B
        const ax = p.mx - p.x, az = p.mz - p.z, l = Math.hypot(ax, az) || 1, ux = ax / l, uz = az / l;
        pos.push(p.mx - ux * p.half, HEIGHT, p.mz - uz * p.half, p.mx + ux * p.half, HEIGHT, p.mz + uz * p.half);
        uv.push(0, i, 1, i);
      });
      for (let i = 0; i < piece.length - 1; i++) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
      strips.push(g);
      // planting down the middle: a low hedge of shrubs, flowers between, a tree now and then
      let run = 0;
      for (let i = 1; i < piece.length; i++) {
        run += Math.hypot(piece[i].mx - piece[i - 1].mx, piece[i].mz - piece[i - 1].mz);
        if (run < 2.4) continue;
        run = 0;
        const p = piece[i], k = bushes.length + flowers.length;
        if (p.half < 0.6 || clear(p.mx, p.mz, ignore) < 3) continue;
        const spot = { x: p.mx, y: HEIGHT, z: p.mz, s: random.range(0.85, 1.25), ry: random() * 6 };
        if (k % 7 === 3) flowers.push({ ...spot, s: 1.0 });
        else bushes.push(spot);
        if (p.half > 1.1 && k % 6 === 0 && !trees.some((t) => Math.hypot(t.x - p.mx, t.z - p.mz) < 9)) trees.push({ x: p.mx, y: HEIGHT, z: p.mz, s: random.range(0.55, 0.75), ry: random() * 6 });
      }
    }
  }
  if (strips.length) {
    const m = new THREE.Mesh(THREE_merge(strips), grassMat);
    m.receiveShadow = true;
    group.add(m);
  }
  if (bushes.length) group.add(instances(shrub(61, [0x4f9a22, 0x68a826, 0x86b82c]), leafMaterial, bushes, false));
  if (flowers.length) group.add(instances(flowerClump(63, 0xf5b13c), leafMaterial, flowers, false));
  if (trees.length) group.add(plant(shadeTree(97, [0x4a9a22, 0x6aa828]), trees, false));
  return group;
}

import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
function THREE_merge(list) {
  const same = list.map((geo) => {
    const x = geo.index ? geo.toNonIndexed() : geo;
    for (const name of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(name)) x.deleteAttribute(name);
    return x;
  });
  return mergeGeometries(same);
}

// the convex hull of [x, z] points
function hullOf(points) {
  const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const out = [];
    for (const q of list) {
      while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop();
      out.push(q);
    }
    out.pop();
    return out;
  };
  return [...half(p), ...half(p.slice().reverse())];
}
