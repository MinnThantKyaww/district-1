// Geographic helpers: projection, OSM parsing, polygon assembly, spatial index.

export function createProjection(bbox) {
  const [s, w, n, e] = bbox;
  const lat0 = (s + n) / 2;
  const lon0 = (w + e) / 2;
  const kx = 111320 * Math.cos((lat0 * Math.PI) / 180);
  const ky = 110574;
  return {
    lat0, lon0,
    // x = east, z = south (three.js: -z is north)
    toXZ: (lat, lon) => [(lon - lon0) * kx, -(lat - lat0) * ky],
    toLatLon: (x, z) => [lat0 - z / ky, lon0 + x / kx],
    size: [(e - w) * kx, (n - s) * ky],
  };
}

export function parseOSM(json, proj) {
  const nodes = new Map();
  const ways = new Map();
  const relations = [];
  const points = [];
  for (const el of json.elements) {
    if (el.type === 'node') {
      nodes.set(el.id, proj.toXZ(el.lat, el.lon));
      if (el.tags) points.push(el);
    } else if (el.type === 'way') {
      ways.set(el.id, el);
    } else if (el.type === 'relation') {
      relations.push(el);
    }
  }
  return { nodes, ways, relations, points };
}

export function coordsOf(ids, nodes) {
  const out = [];
  for (const id of ids) {
    const p = nodes.get(id);
    if (p) out.push(p);
  }
  return out;
}

// Join open way segments (arrays of node ids) into closed rings.
export function assembleRings(segs) {
  const pool = segs.filter((s) => s && s.length > 1).map((s) => s.slice());
  const rings = [];
  while (pool.length) {
    let cur = pool.shift();
    let guard = 0;
    while (cur[0] !== cur[cur.length - 1] && guard++ < 5000) {
      let found = false;
      for (let i = 0; i < pool.length; i++) {
        const s = pool[i];
        const head = cur[0];
        const tail = cur[cur.length - 1];
        if (s[0] === tail) cur = cur.concat(s.slice(1));
        else if (s[s.length - 1] === tail) cur = cur.concat(s.slice().reverse().slice(1));
        else if (s[s.length - 1] === head) cur = s.concat(cur.slice(1));
        else if (s[0] === head) cur = s.slice().reverse().concat(cur.slice(1));
        else continue;
        pool.splice(i, 1);
        found = true;
        break;
      }
      if (!found) break;
    }
    if (cur.length >= 4 && cur[0] === cur[cur.length - 1]) rings.push(cur);
  }
  return rings;
}

export function signedArea(ring) {
  let a = 0;
  for (let i = 0, n = ring.length; i < n; i++) {
    const [x1, z1] = ring[i];
    const [x2, z2] = ring[(i + 1) % n];
    a += x1 * z2 - x2 * z1;
  }
  return a / 2;
}

export function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i];
    const [xj, zj] = ring[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export function pointInPoly(x, z, poly) {
  if (!pointInRing(x, z, poly.outer)) return false;
  for (const h of poly.holes) if (pointInRing(x, z, h)) return false;
  return true;
}

function stripClosing(ring) {
  if (ring.length > 1) {
    const a = ring[0];
    const b = ring[ring.length - 1];
    if (a[0] === b[0] && a[1] === b[1]) return ring.slice(0, -1);
  }
  return ring;
}

// Returns [{outer, holes}] in meters for a closed way or multipolygon relation.
export function polygonsOf(el, data) {
  const { nodes, ways } = data;
  if (el.type === 'way') {
    if (el.nodes.length < 4 || el.nodes[0] !== el.nodes[el.nodes.length - 1]) return [];
    const ring = stripClosing(coordsOf(el.nodes, nodes));
    return ring.length >= 3 ? [{ outer: ring, holes: [] }] : [];
  }
  const outerSegs = [];
  const innerSegs = [];
  for (const m of el.members || []) {
    if (m.type !== 'way') continue;
    const w = ways.get(m.ref);
    if (!w) continue;
    (m.role === 'inner' ? innerSegs : outerSegs).push(w.nodes);
  }
  const outers = assembleRings(outerSegs).map((r) => stripClosing(coordsOf(r, nodes))).filter((r) => r.length >= 3);
  const inners = assembleRings(innerSegs).map((r) => stripClosing(coordsOf(r, nodes))).filter((r) => r.length >= 3);
  const polys = outers.map((outer) => ({ outer, holes: [] }));
  for (const inner of inners) {
    const owner = polys.find((p) => pointInRing(inner[0][0], inner[0][1], p.outer));
    if (owner) owner.holes.push(inner);
  }
  return polys;
}

export function bboxOf(ring) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const [x, z] of ring) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return { minX, minZ, maxX, maxZ };
}

export function centroid(ring) {
  let x = 0, z = 0;
  for (const p of ring) { x += p[0]; z += p[1]; }
  return [x / ring.length, z / ring.length];
}

// Uniform grid of polygons for fast point queries (collisions, tree placement).
export class PolyGrid {
  constructor(cell = 40) {
    this.cell = cell;
    this.map = new Map();
  }
  key(i, j) { return i * 100003 + j; }
  insert(poly, payload) {
    const b = bboxOf(poly.outer);
    const item = { poly, b, payload };
    const c = this.cell;
    for (let i = Math.floor(b.minX / c); i <= Math.floor(b.maxX / c); i++) {
      for (let j = Math.floor(b.minZ / c); j <= Math.floor(b.maxZ / c); j++) {
        const k = this.key(i, j);
        let arr = this.map.get(k);
        if (!arr) this.map.set(k, (arr = []));
        arr.push(item);
      }
    }
  }
  query(x, z) {
    const arr = this.map.get(this.key(Math.floor(x / this.cell), Math.floor(z / this.cell)));
    if (!arr) return null;
    for (const it of arr) {
      const b = it.b;
      if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) continue;
      if (pointInPoly(x, z, it.poly)) return it;
    }
    return null;
  }
}

// Deterministic pseudo-random in [0,1) from an integer seed.
export function hash01(n) {
  let x = (n ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  x = (x ^ (x >>> 16)) >>> 0;
  return x / 4294967296;
}
