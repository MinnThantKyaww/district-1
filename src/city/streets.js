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
import { pavers } from './residence.js';
import { ZONE, inGalleria, inDjoy, inOpera, inPier, inStageArea, inCentral, inSkyled, inWild } from './layout.js';

// way number in bason.json -> asphalt width in metres
export const STREET_WAYS = { 578: 11, 579: 11, 889: 11, 1629: 11, 856: 11, 967: 11, 909: 7.5, 910: 7.5 };
// the boulevard east of the Opera: its two carriageways (909, 910) with a planted
// median between, and a verge either side next to the plain service roads 908 / 911
const DIVIDED = new Set([909, 910]);
const MEDIANS = [[909, 910, 0], [908, 909, 0], [910, 911, 0]]; // [way, way, 0]
const KERB = 0.6, FOOT = 3.0, FADE = 26, Y = 0.31;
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
    c.fillStyle = '#8f8a80';
    c.fillRect(0, 0, S, h);
    c.fillStyle = '#55565a';
    c.fillRect(m(KERB), 0, m(asphalt), h);
    c.fillStyle = '#e9e6dd';
    for (const x of [KERB + 0.7, KERB + asphalt - 0.7 - 0.14]) c.fillRect(m(x), 0, Math.max(2, m(0.14)), h);
    // a darker worn strip where wheels run
    c.fillStyle = 'rgba(30,30,34,0.16)';
    for (const x of [KERB + 2.0, KERB + asphalt - 3.6]) c.fillRect(m(x), 0, m(1.6), h);
  }, { repeat: false });
}

// a strip between two offsets either side of a line, widths that may change along it
function strip(run, sOf, from, to, uvOf) {
  const pos = [], uv = [], idx = [];
  run.forEach((p, i) => {
    const a = from(i), b = to(i);
    pos.push(p.x + p.nx * a, Y, p.z + p.nz * a, p.x + p.nx * b, Y, p.z + p.nz * b);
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
  // make sure the strip faces up whichever way the line runs
  const n = g.attributes.normal;
  if (n.getY(0) < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  void sOf;
  return g;
}

// cut a way into runs that lie outside the detailed bank, with a smooth normal at every point
function runsOf(pts) {
  const out = [];
  let cur = [];
  for (let i = 1; i < pts.length; i++) {
    const mid = [(pts[i - 1][0] + pts[i][0]) / 2, (pts[i - 1][1] + pts[i][1]) / 2];
    if (inside(ZONE, mid[0], mid[1])) {
      if (cur.length > 1) out.push(cur);
      cur = [];
      continue;
    }
    if (!cur.length) cur.push(pts[i - 1]);
    cur.push(pts[i]);
  }
  if (cur.length > 1) out.push(cur);
  // a point every 3 m or so, so footways can narrow where another road crosses
  const dense = (line) => {
    const res = [line[0]];
    for (let i = 1; i < line.length; i++) {
      const [x0, z0] = line[i - 1], [x1, z1] = line[i], n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 3));
      for (let k = 1; k <= n; k++) res.push(k === n ? line[i] : [x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n]);
    }
    return res;
  };
  return out.map(dense).map((line) => {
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
    return { run, total, segs };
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
        n.arms.push({ id, street, kind: r.kind, ux: dx / len, uz: dz / len, len, hw: w / 2 });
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
    out.push(n);
  }
  return out;
}

// the asphalt where the roads meet: each arm out to its reach, the kerb corners
// between neighbouring arms where their edges cross, a straight edge otherwise
function junctionShape(n) {
  const pts = [], arms = n.arms, k = arms.length;
  for (let i = 0; i < k; i++) {
    const a = arms[i], b = arms[(i + 1) % k];
    const ax = -a.uz, az = a.ux, bx = -b.uz, bz = b.ux; // normals turned towards the next arm
    pts.push([n.x + a.ux * a.reach - ax * a.hw, n.z + a.uz * a.reach - az * a.hw]);
    pts.push([n.x + a.ux * a.reach + ax * a.hw, n.z + a.uz * a.reach + az * a.hw]);
    let gap = Math.atan2(b.uz, b.ux) - Math.atan2(a.uz, a.ux);
    if (gap <= 0) gap += Math.PI * 2;
    if (gap > 0.35 && gap < 2.95) {
      // where a's edge (towards b) meets b's edge (towards a): the kerb corner
      const px = n.x + ax * a.hw, pz = n.z + az * a.hw, qx = n.x - bx * b.hw, qz = n.z - bz * b.hw;
      const det = a.ux * -b.uz - a.uz * -b.ux;
      if (Math.abs(det) > 1e-4) {
        const s = ((qx - px) * -b.uz - (qz - pz) * -b.ux) / det;
        const t = (a.ux * (qz - pz) - a.uz * (qx - px)) / det;
        if (s > 0 && t > 0 && s < a.reach && t < b.reach) pts.push([px + a.ux * s, pz + a.uz * s]);
      }
    }
  }
  const pos = [n.x, Y + 0.006, n.z], uv = [0.5, 0], idx = [];
  for (const [x, z] of pts) pos.push(x, Y + 0.006, z), uv.push(0.5, 0);
  for (let i = 0; i < pts.length; i++) idx.push(0, 1 + ((i + 1) % pts.length), 1 + i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  return g;
}

// a zebra crossing just beyond the junction on one arm, and the stop line
// behind it across the lane coming in (traffic keeps right)
function crossingOn(n, a, out) {
  const from = a.reach + 0.6;
  if (a.len < from + 6) return;
  const asphaltHalf = a.street ? (a.hw - KERB) : a.hw;
  const across = asphaltHalf - 0.5, nx = -a.uz, nz = a.ux, ry = Math.atan2(a.ux, a.uz);
  const mid = from + 1.6;
  for (let o = -across + 0.25; o <= across - 0.2; o += 1.0) {
    out.push(new THREE.PlaneGeometry(0.5, 3.2).rotateX(-Math.PI / 2).rotateY(ry)
      .translate(n.x + a.ux * mid + nx * o, Y + 0.012, n.z + a.uz * mid + nz * o));
  }
  // incoming traffic heads along -u; its right-hand side is -n
  const d = from + 4.0, side = -1;
  out.push(new THREE.PlaneGeometry(asphaltHalf - 0.3, 0.4).rotateX(-Math.PI / 2).rotateY(ry)
    .translate(n.x + a.ux * d + nx * side * (asphaltHalf / 2), Y + 0.012, n.z + a.uz * d + nz * side * (asphaltHalf / 2)));
}

export function streets(map) {
  const g = new THREE.Group();
  const clear = otherRoads(map);
  const joins = junctionsOf(map);
  // keep the centre dashes out of the junctions and off the crossings
  const nearJoin = (x, z) => joins.some((n) => Math.hypot(x - n.x, z - n.z) < Math.max(...n.arms.map((a) => a.reach)) + (n.crossing ? 8 : 2));
  const asphalt = [], foot = [], dashes = [], spots = [];
  const narrow = [];
  const roadMat = grainGround(std({ map: asphaltMap(11), roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  const tile = pavers(0xcfc7b4, 128, 64, 0.04, '#9a9488');
  tile.repeat.set(1 / 4.8, 1 / 2.4);
  const footMat = grainGround(std({ map: tile, roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }));
  const dashMat = std({ color: 0xe8c552, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  const dashParts = [], ends = new Map();

  for (const [id, width] of Object.entries(STREET_WAYS)) {
    const way = map.roads[id];
    if (!way) continue;
    const total = width + KERB * 2, hw = total / 2;
    for (const { run, total: len } of runsOf(way.pts)) {
      if (len < 4) continue;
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
      (width === 11 ? asphalt : narrow).push(strip(run, null, (i) => -hw * run[i].miter, (i) => hw * run[i].miter, (i, a, b) => [[0, run[i].s / 6], [1, run[i].s / 6]].flat()));
      for (const side of [-1, 1]) {
        // narrower where another road's asphalt would lie across the footway
        const reach = DIVIDED.has(Number(id)) ? hw + FOOT + 1 : hw + FOOT * 0.6; // the boulevard keeps the space between carriageways for its median
        const fit = run.map((p) => p.fade * smooth(0, 2.5, clear(p.x + p.nx * side * reach, p.z + p.nz * side * reach, Number(id))));
        const inner = (i) => side * (hw * run[i].miter - 0.02), outer = (i) => side * (hw * run[i].miter - 0.02 + (FOOT + 0.02) * fit[i]); // no sliver where it narrows to nothing
        foot.push(strip(run, null, side < 0 ? outer : inner, side < 0 ? inner : outer, (i, a, b) => [Math.abs(a) , run[i].s, Math.abs(b), run[i].s]));
      }
      // yellow dashes down the middle, kept away from the ends where roads meet
      for (let s = 18; s < len - 18; s += 6) {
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
          if (inGalleria(px, pz) || inDjoy(px, pz) || inOpera(px, pz) || inPier(px, pz) || inStageArea(px, pz) || inCentral(px, pz) || inSkyled(px, pz, 3) || inWild(px, pz)) continue;
          if (inside(ZONE, px, pz) || clear(px, pz, Number(id)) < 2) continue;
          spots.push({ x: px, z: pz, ry: random() * 6, s: random.range(0.7, 1.0) });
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
    for (const e of list) for (const d of [0, e.reach]) for (const k of [-1, 1]) pts.push([e.x + e.dx * d - e.dz * k * e.hw, e.z + e.dz * d + e.dx * k * e.hw]);
    const hull = hullOf(pts);
    const cx = hull.reduce((a, p) => a + p[0], 0) / hull.length, cz = hull.reduce((a, p) => a + p[1], 0) / hull.length;
    const pos = [cx, Y + 0.002, cz], uv = [0.5, 0];
    for (const [x, z] of hull) pos.push(x, Y + 0.002, z), uv.push(0.5, 0);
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
  const joinMat = grainGround(std({ map: roadMat.map, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }));
  const zebra = [];
  for (const n of joins) if (n.crossing) for (const a of n.arms) if (a.kind !== 'service') crossingOn(n, a, zebra);
  const paintMat = std({ color: 0xeeebe2, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 });
  for (const m of [mk(asphalt, roadMat), mk(foot, footMat), mk(dashParts, dashMat), mk(joins.map(junctionShape), joinMat), mk(zebra, paintMat)]) if (m) g.add(m);
  if (narrow.length) {
    const narrowMat = grainGround(std({ map: asphaltMap(7.5), roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    const m = mk(narrow, narrowMat);
    if (m) g.add(m);
  }
  g.add(plant(shadeTree(89, [0x4a9a22, 0x6aa828]), spots, false));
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
