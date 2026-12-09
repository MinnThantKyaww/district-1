import * as THREE from 'three';
import { polygonsOf, coordsOf, PolyGrid, bboxOf, pointInPoly, hash01 } from './geo.js';

export const ROAD_STYLE = {
  trunk: { w: 18, c: '#36383c', y: 0.16, lines: true },
  trunk_link: { w: 8, c: '#36383c', y: 0.15 },
  primary: { w: 15, c: '#393b40', y: 0.15, lines: true },
  primary_link: { w: 7, c: '#393b40', y: 0.14 },
  secondary: { w: 12, c: '#3c3e43', y: 0.14, lines: true },
  secondary_link: { w: 6, c: '#3c3e43', y: 0.13 },
  tertiary: { w: 10, c: '#404247', y: 0.13, lines: true },
  tertiary_link: { w: 5, c: '#404247', y: 0.12 },
  residential: { w: 7, c: '#45474b', y: 0.12 },
  living_street: { w: 5, c: '#4a4b4e', y: 0.11 },
  unclassified: { w: 6, c: '#45474b', y: 0.11 },
  busway: { w: 6, c: '#5a3d38', y: 0.11 },
  service: { w: 3.6, c: '#6a6763', y: 0.1 },
  pedestrian: { w: 6, c: '#b9ae9e', y: 0.09 },
  footway: { w: 2.2, c: '#a9a196', y: 0.08 },
  path: { w: 1.8, c: '#a9a196', y: 0.08 },
  steps: { w: 2.2, c: '#a09a90', y: 0.08 },
  track: { w: 3, c: '#8a7f6e', y: 0.08 },
};

export const DRIVABLE = new Set(['trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'residential', 'living_street', 'unclassified', 'service']);

class Mesher {
  constructor() { this.pos = []; this.col = []; }
  tri(a, b, c, color) {
    // ensure upward facing
    const cr = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]);
    const pts = cr < 0 ? [a, b, c] : [a, c, b];
    for (const p of pts) { this.pos.push(p[0], p[1], p[2]); this.col.push(color.r, color.g, color.b); }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    const n = new Float32Array(this.pos.length);
    for (let i = 1; i < n.length; i += 3) n[i] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    return g;
  }
}

function ribbon(m, pts, w, y, color) {
  const hw = w / 2;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[i + 1];
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    const nx = (-dz / len) * hw, nz = (dx / len) * hw;
    const a = [x1 + nx, y, z1 + nz], b = [x2 + nx, y, z2 + nz], c = [x2 - nx, y, z2 - nz], d = [x1 - nx, y, z1 - nz];
    m.tri(a, b, c, color);
    m.tri(a, c, d, color);
  }
  // round joins
  const seg = 8;
  for (const [x, z] of pts) {
    for (let k = 0; k < seg; k++) {
      const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2;
      m.tri([x, y, z], [x + Math.cos(a0) * hw, y, z + Math.sin(a0) * hw], [x + Math.cos(a1) * hw, y, z + Math.sin(a1) * hw], color);
    }
  }
}

function dashes(m, pts, y, color) {
  let carry = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[i + 1];
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    const ux = dx / len, uz = dz / len;
    const nx = -uz * 0.08, nz = ux * 0.08;
    for (let s = carry; s < len; s += 9) {
      const e = Math.min(s + 3, len);
      const ax = x1 + ux * s, az = z1 + uz * s, bx = x1 + ux * e, bz = z1 + uz * e;
      m.tri([ax + nx, y, az + nz], [bx + nx, y, bz + nz], [bx - nx, y, bz - nz], color);
      m.tri([ax + nx, y, az + nz], [bx - nx, y, bz - nz], [ax - nx, y, az - nz], color);
      carry = s + 9 - len;
    }
  }
}

function polyMesh(m, poly, y, color) {
  const contour = poly.outer.map(([x, z]) => new THREE.Vector2(x, z));
  const holes = poly.holes.map((r) => r.map(([x, z]) => new THREE.Vector2(x, z)));
  let tris;
  try { tris = THREE.ShapeUtils.triangulateShape(contour, holes); } catch { return; }
  const all = contour.concat(...holes);
  for (const [a, b, c] of tris) m.tri([all[a].x, y, all[a].y], [all[b].x, y, all[b].y], [all[c].x, y, all[c].y], color);
}

export function buildWorld(data, buildingGrid, size) {
  const group = new THREE.Group();

  // Ground (sidewalks & lots — warm concrete)
  const groundSize = Math.max(size[0], size[1]) * 3;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(groundSize, groundSize).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#77736c', roughness: 1 }),
  );
  ground.receiveShadow = true;
  group.add(ground);

  // Roads
  const roads = new Mesher();
  const lines = new Mesher();
  const drivable = [];
  const streetSegs = [];
  const white = new THREE.Color('#e9e6dc');
  const roadNames = [];
  for (const w of data.ways.values()) {
    const t = w.tags;
    if (!t || !t.highway) continue;
    const st = ROAD_STYLE[t.highway];
    if (!st) continue;
    if (t.tunnel === 'yes' || t.tunnel === 'building_passage' || (t.layer && +t.layer < 0) || t.covered === 'yes') continue;
    const pts = coordsOf(w.nodes, data.nodes);
    if (pts.length < 2) continue;
    let width = st.w;
    const lanes = parseInt(t.lanes, 10);
    if (Number.isFinite(lanes) && DRIVABLE.has(t.highway) && st.w > 5) width = Math.max(st.w * 0.6, lanes * 3.4 + 2);
    const y = st.y + (t.bridge === 'yes' ? 0.02 : 0);
    ribbon(roads, pts, width, y, new THREE.Color(st.c));
    if (st.lines) dashes(lines, pts, y + 0.02, white);
    if (DRIVABLE.has(t.highway) && t.access !== 'no' && t.motorcycle !== 'no') {
      drivable.push({ id: w.id, nodes: w.nodes, pts, width, oneway: t.oneway === 'yes' || t.junction === 'roundabout' || t.oneway === '-1' ? (t.oneway === '-1' ? -1 : 1) : 0, major: !!st.lines, name: t.name });
    }
    if (st.lines || t.highway === 'residential') streetSegs.push({ pts, width, major: !!st.lines });
    if (t.name && st.lines) roadNames.push({ name: t.name, pts });
  }
  // faint sodium-lamp glow on asphalt at night
  const roadMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, emissive: '#3a2810', emissiveIntensity: 0 });
  const roadMesh = new THREE.Mesh(roads.geometry(), roadMat);
  roadMesh.receiveShadow = true;
  const lineMesh = new THREE.Mesh(lines.geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0.0 }));
  lineMesh.receiveShadow = true;
  group.add(roadMesh, lineMesh);

  // Parks, grass and water
  const green = new Mesher();
  const water = new Mesher();
  const parkGrid = new PolyGrid(60);
  const parks = [];
  const greenCol = new THREE.Color('#5b8143');
  const greenCol2 = new THREE.Color('#6a8f4c');
  const waterCol = new THREE.Color('#ffffff');
  const consider = [...data.ways.values(), ...data.relations];
  for (const el of consider) {
    const t = el.tags;
    if (!t) continue;
    const isPark = t.leisure === 'park' || t.landuse === 'grass';
    const isWater = t.natural === 'water' || t.waterway === 'riverbank' || t.waterway === 'dock';
    if (!isPark && !isWater) continue;
    if (el.type === 'relation' && t.type !== 'multipolygon') continue;
    for (const poly of polygonsOf(el, data)) {
      if (isWater) polyMesh(water, poly, 0.05, waterCol);
      else {
        polyMesh(green, poly, 0.04 + (t.landuse === 'grass' ? 0.005 : 0), t.landuse === 'grass' ? greenCol2 : greenCol);
        parkGrid.insert(poly, el);
        parks.push({ poly, el });
      }
    }
  }
  const greenMesh = new THREE.Mesh(green.geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  greenMesh.receiveShadow = true;
  const waterMat = new THREE.MeshStandardMaterial({ color: '#4f6f6a', roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.95 });
  const waterMesh = new THREE.Mesh(water.geometry(), waterMat);
  waterMesh.renderOrder = 1;
  group.add(greenMesh, waterMesh);

  // Trees
  const trees = [];
  const freeSpot = (x, z) => !buildingGrid.query(x, z);
  for (const n of data.points) {
    if (n.tags.natural !== 'tree') continue;
    const p = data.nodes.get(n.id);
    if (p && freeSpot(p[0], p[1])) trees.push([p[0], p[1], 0.8 + hash01(n.id) * 0.6]);
  }
  // Fill parks
  for (const { poly, el } of parks) {
    const b = bboxOf(poly.outer);
    const area = (b.maxX - b.minX) * (b.maxZ - b.minZ);
    const step = area > 200000 ? 11 : 8;
    let k = 0;
    for (let x = b.minX; x < b.maxX; x += step) {
      for (let z = b.minZ; z < b.maxZ; z += step) {
        k++;
        const r = hash01(el.id * 1000 + k);
        if (r < 0.35) continue;
        const jx = x + (hash01(k * 3 + el.id) - 0.5) * step, jz = z + (hash01(k * 7 + el.id) - 0.5) * step;
        if (pointInPoly(jx, jz, poly) && freeSpot(jx, jz)) trees.push([jx, jz, 0.7 + r * 0.8]);
      }
    }
  }
  // Street trees (Saigon's boulevards are lined with tall dầu & sao trees)
  let sk = 0;
  for (const s of streetSegs) {
    const off = s.width / 2 + 1.6;
    const spacing = s.major ? 11 : 15;
    for (let i = 0; i < s.pts.length - 1; i++) {
      const [x1, z1] = s.pts[i];
      const [x2, z2] = s.pts[i + 1];
      const dx = x2 - x1, dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 4) continue;
      const nx = -dz / len, nz = dx / len;
      for (let d = spacing / 2; d < len - 2; d += spacing) {
        for (const side of [-1, 1]) {
          sk++;
          if (hash01(sk) < (s.major ? 0.25 : 0.55)) continue;
          const x = x1 + (dx / len) * d + nx * off * side, z = z1 + (dz / len) * d + nz * off * side;
          if (freeSpot(x, z) && freeSpot(x + nx * side * 2, z + nz * side * 2)) trees.push([x, z, (s.major ? 1.2 : 0.8) + hash01(sk * 5) * 0.5]);
        }
      }
    }
  }

  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 4, 6).translate(0, 2, 0);
  const crownGeo = new THREE.IcosahedronGeometry(2.6, 0).scale(1, 0.85, 1).translate(0, 5.2, 0);
  const trunkMesh = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: '#5a4636', roughness: 1 }), trees.length);
  const crownMesh = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, flatShading: true }), trees.length);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const c = new THREE.Color();
  const greens = ['#3f6b2e', '#4c7a34', '#567f38', '#3b6230', '#5d8a3c', '#476f2f'];
  trees.forEach(([x, z, s], i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), hash01(i) * 6.28);
    m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s * (0.9 + hash01(i * 3) * 0.5), s));
    trunkMesh.setMatrixAt(i, m4);
    crownMesh.setMatrixAt(i, m4);
    crownMesh.setColorAt(i, c.set(greens[Math.floor(hash01(i * 11) * greens.length)]));
  });
  trunkMesh.castShadow = crownMesh.castShadow = true;
  crownMesh.receiveShadow = true;
  group.add(trunkMesh, crownMesh);

  return { group, drivable, materials: { waterMat, roadMat, lineMat: lineMesh.material }, treeCount: trees.length, roadNames, parkGrid };
}
