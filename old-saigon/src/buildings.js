import * as THREE from 'three';
import { polygonsOf, PolyGrid, centroid, hash01, pointInPoly } from './geo.js';

const FLOOR = 3.4; // meters per storey
const BAY = 3.6; // meters per window bay
const TEX_TILES = 8; // bays/floors per texture repeat

// Hand-tuned values for famous landmarks (OSM ids) where OSM lacks detail.
export const OVERRIDES = {
  804073951: { h: 262, color: '#b9bcc2', glass: true, bitexco: true }, // Bitexco Financial Tower
  801950766: { h: 21, color: '#b3553d', spires: 58 }, // Notre-Dame Cathedral (red brick)
  39514795: { h: 11, color: '#e8bf5a' }, // Ben Thanh Market
  341504305: { h: 20, color: '#f0cf6e' }, // City Hall
  39598493: { h: 18, color: '#f3f1ea' }, // Independence Palace
  801710792: { color: '#efe4cc' }, // Opera House
};

// Saigon street palette: pastel shophouses, colonial yellow, sun-bleached concrete.
const LOWRISE = ['#efe6d6', '#f1d9a8', '#e8c98e', '#f3efe6', '#d9e3dc', '#f2d3c6', '#cfd8de', '#e9e1cf', '#f4e4b5', '#d8cbb6', '#e6b9a6', '#b9d3cf', '#f6f2e9', '#ddd6c8'];
const TOWERS = ['#9fb3c3', '#a9b8bf', '#8ea4b8', '#c3c9cc', '#7f98aa', '#b5c4c9', '#9aa7a3'];
const ROOFS = ['#8d8880', '#9b958c', '#7d7a75', '#a65d43', '#8f4f3a', '#a8a39a', '#6f7d6a'];

function num(v) {
  if (v == null) return NaN;
  const n = parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
}

function heightOf(el) {
  const t = el.tags || {};
  const ov = OVERRIDES[el.id];
  let h = ov?.h ?? num(t.height);
  if (!Number.isFinite(h)) {
    const lv = num(t['building:levels']);
    if (Number.isFinite(lv)) h = lv * FLOOR + 1;
  }
  if (!Number.isFinite(h)) {
    // Typical Saigon nhà ống (tube house): 2-5 floors.
    const r = hash01(el.id);
    const kind = t.building;
    if (kind === 'roof' || kind === 'kiosk' || kind === 'shed') h = 4;
    else if (kind === 'house' || kind === 'residential' || kind === 'yes') h = (2 + Math.floor(r * 4)) * FLOOR + 1;
    else h = (2 + Math.floor(r * 5)) * FLOOR + 1;
  }
  let minH = num(t.min_height);
  if (!Number.isFinite(minH)) {
    const ml = num(t['building:min_level']);
    minH = Number.isFinite(ml) ? ml * FLOOR : 0;
  }
  if (t.building === 'roof') minH = Math.max(minH, h - 0.6);
  return { h: Math.max(h, minH + 1), minH };
}

function colorOf(el, h) {
  const t = el.tags || {};
  const ov = OVERRIDES[el.id];
  const c = ov?.color || t['building:colour'];
  const col = new THREE.Color();
  try {
    if (c) { col.set(c); return col; }
  } catch { /* fall through */ }
  const r = hash01(el.id * 7 + 3);
  col.set(h > 40 ? TOWERS[Math.floor(r * TOWERS.length)] : LOWRISE[Math.floor(r * LOWRISE.length)]);
  return col;
}

function roofColorOf(el) {
  const t = el.tags || {};
  const col = new THREE.Color();
  try {
    if (t['roof:colour']) { col.set(t['roof:colour']); return col; }
  } catch { /* ignore */ }
  col.set(ROOFS[Math.floor(hash01(el.id * 13 + 1) * ROOFS.length)]);
  return col;
}

class GeoBuilder {
  constructor() { this.pos = []; this.nrm = []; this.uv = []; this.col = []; }
  quad(a, b, c, d, n, uvs, color) {
    // a,b,c,d counter-clockwise seen from the normal side
    for (const [p, t] of [[a, uvs[0]], [b, uvs[1]], [c, uvs[2]], [a, uvs[0]], [c, uvs[2]], [d, uvs[3]]]) {
      this.pos.push(p[0], p[1], p[2]);
      this.nrm.push(n[0], n[1], n[2]);
      this.uv.push(t[0], t[1]);
      this.col.push(color.r, color.g, color.b);
    }
  }
  tri(a, b, c, n, color) {
    for (const p of [a, b, c]) {
      this.pos.push(p[0], p[1], p[2]);
      this.nrm.push(n[0], n[1], n[2]);
      this.uv.push(p[0] / 10, p[2] / 10);
      this.col.push(color.r, color.g, color.b);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    return g;
  }
}

function addWalls(builder, ring, minH, h, color, outwardSign) {
  // outwardSign: +1 if (dz,-dx) points out of the solid for this ring, else -1.
  let u = 0;
  const vb = minH / (FLOOR * TEX_TILES);
  const vt = h / (FLOOR * TEX_TILES);
  for (let i = 0; i < ring.length; i++) {
    const [x1, z1] = ring[i];
    const [x2, z2] = ring[(i + 1) % ring.length];
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    const nx = (outwardSign * dz) / len, nz = (-outwardSign * dx) / len;
    const u2 = u + len / (BAY * TEX_TILES);
    const A = [x1, minH, z1], B = [x2, minH, z2], C = [x2, h, z2], D = [x1, h, z1];
    // Quad A,B,C,D faces (-dz, dx); reverse it when the outward normal is the other way.
    if (outwardSign < 0) builder.quad(A, B, C, D, [nx, 0, nz], [[u, vb], [u2, vb], [u2, vt], [u, vt]], color);
    else builder.quad(B, A, D, C, [nx, 0, nz], [[u2, vb], [u, vb], [u, vt], [u2, vt]], color);
    u = Math.round(u2 * TEX_TILES) / TEX_TILES; // snap so windows don't straddle corners
  }
}

function addRoof(builder, poly, h, color) {
  const contour = poly.outer.map(([x, z]) => new THREE.Vector2(x, z));
  const holes = poly.holes.map((r) => r.map(([x, z]) => new THREE.Vector2(x, z)));
  let tris;
  try { tris = THREE.ShapeUtils.triangulateShape(contour, holes); } catch { return; }
  const all = contour.concat(...holes);
  for (const [a, b, c] of tris) {
    const pa = all[a], pb = all[b], pc = all[c];
    // Ensure upward facing: cross of (b-a, c-a) in x/z with y up.
    const cr = (pb.x - pa.x) * (pc.y - pa.y) - (pb.y - pa.y) * (pc.x - pa.x);
    const A = [pa.x, h, pa.y], B = [pb.x, h, pb.y], C = [pc.x, h, pc.y];
    if (cr < 0) builder.tri(A, B, C, [0, 1, 0], color);
    else builder.tri(A, C, B, [0, 1, 0], color);
  }
}

function makeWindowTextures() {
  const S = 512, cell = S / TEX_TILES;
  const base = document.createElement('canvas');
  base.width = base.height = S;
  const emi = document.createElement('canvas');
  emi.width = emi.height = S;
  const g = base.getContext('2d');
  const e = emi.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, S, S);
  e.fillStyle = '#000';
  e.fillRect(0, 0, S, S);
  const lit = ['#ffd38a', '#ffe7b8', '#fff4dc', '#ffc070', '#d9ecff'];
  for (let i = 0; i < TEX_TILES; i++) {
    for (let j = 0; j < TEX_TILES; j++) {
      const x = i * cell, y = j * cell;
      // floor line / balcony ledge
      g.fillStyle = '#d6d0c6';
      g.fillRect(x, y + cell - 6, cell, 6);
      // window
      const wx = x + cell * 0.2, wy = y + cell * 0.18, ww = cell * 0.6, wh = cell * 0.52;
      g.fillStyle = '#4a5560';
      g.fillRect(wx, wy, ww, wh);
      g.fillStyle = '#6d7a86';
      g.fillRect(wx + 2, wy + 2, ww - 4, wh * 0.35);
      // shutter frame
      g.strokeStyle = '#8a8378';
      g.lineWidth = 2;
      g.strokeRect(wx, wy, ww, wh);
      if (Math.random() < 0.42) {
        e.fillStyle = lit[Math.floor(Math.random() * lit.length)];
        e.globalAlpha = 0.55 + Math.random() * 0.45;
        e.fillRect(wx, wy, ww, wh);
        e.globalAlpha = 1;
      }
    }
  }
  const map = new THREE.CanvasTexture(base);
  const emissiveMap = new THREE.CanvasTexture(emi);
  for (const t of [map, emissiveMap]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.colorSpace = THREE.SRGBColorSpace;
  }
  return { map, emissiveMap };
}

function makeGlassTextures() {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const e = document.createElement('canvas');
  e.width = e.height = S;
  const g = c.getContext('2d');
  const k = e.getContext('2d');
  k.fillStyle = '#000';
  k.fillRect(0, 0, S, S);
  const cell = S / TEX_TILES;
  for (let j = 0; j < TEX_TILES; j++) {
    for (let i = 0; i < TEX_TILES; i++) {
      const v = 200 + Math.random() * 40;
      g.fillStyle = `rgb(${v - 30},${v - 10},${v})`;
      g.fillRect(i * cell, j * cell, cell, cell);
      if (Math.random() < 0.5) {
        k.fillStyle = Math.random() < 0.7 ? '#cfe3ff' : '#ffe2a8';
        k.globalAlpha = 0.35 + Math.random() * 0.5;
        k.fillRect(i * cell + 1, j * cell + 3, cell - 2, cell - 5);
        k.globalAlpha = 1;
      }
    }
    // spandrel band
    g.fillStyle = '#5d6670';
    g.fillRect(0, j * cell + cell - 3, S, 3);
  }
  for (let i = 0; i < TEX_TILES; i++) {
    g.fillStyle = '#7b848c';
    g.fillRect(i * cell, 0, 1.5, S);
  }
  const map = new THREE.CanvasTexture(c);
  const emissiveMap = new THREE.CanvasTexture(e);
  for (const t of [map, emissiveMap]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.colorSpace = THREE.SRGBColorSpace;
  }
  return { map, emissiveMap };
}

export function buildBuildings(data) {
  const lowrise = new GeoBuilder();
  const towers = new GeoBuilder();
  const roofs = new GeoBuilder();
  const grid = new PolyGrid(40);
  const named = [];
  const tanks = [];
  const spires = [];
  const bitexco = [];
  const materials_extra = [];
  const signEdges = [];

  const els = [];
  for (const w of data.ways.values()) if (w.tags && (w.tags.building || w.tags['building:part'])) els.push(w);
  for (const r of data.relations) if (r.tags && (r.tags.building || r.tags['building:part']) && r.tags.type === 'multipolygon') els.push(r);

  // Skip building outlines that contain building:parts (parts describe the real shape).
  const parts = els.filter((e) => e.tags['building:part']);
  const partGrid = new PolyGrid(40);
  for (const p of parts) for (const poly of polygonsOf(p, data)) partGrid.insert(poly, p);

  for (const el of els) {
    const t = el.tags;
    if (t.building && !t['building:part'] && parts.length) {
      const polys = polygonsOf(el, data);
      const hasPart = polys.some((poly) => {
        const [cx, cz] = centroid(poly.outer);
        return partGrid.query(cx, cz) && !OVERRIDES[el.id];
      });
      if (hasPart) { el._skip = true; }
    }
  }

  // Custom-modelled landmarks replace everything drawn inside their footprint.
  for (const el of els) {
    if (!OVERRIDES[el.id]?.bitexco) continue;
    const fp = new PolyGrid(40);
    for (const poly of polygonsOf(el, data)) fp.insert(poly, el);
    for (const other of els) {
      if (other === el) continue;
      const op = polygonsOf(other, data)[0];
      if (!op) continue;
      const [cx, cz] = centroid(op.outer);
      if (fp.query(cx, cz)) other._skip = true;
    }
  }

  for (const el of els) {
    if (el._skip) continue;
    const t = el.tags;
    if (t.building === 'no' || t.location === 'underground' || t.layer && +t.layer < 0) continue;
    const polys = polygonsOf(el, data);
    if (!polys.length) continue;
    const { h, minH } = heightOf(el);
    const color = colorOf(el, h);
    const roof = roofColorOf(el);
    const glass = OVERRIDES[el.id]?.glass || h > 45;
    const builder = glass ? towers : lowrise;
    if (OVERRIDES[el.id]?.bitexco) {
      for (const poly of polys) grid.insert(poly, { el, h });
      bitexco.push(polys[0]);
      const [cx, cz] = centroid(polys[0].outer);
      named.push({ el, name: t['name:en'] || t.name, x: cx, z: cz, h });
      continue;
    }
    for (const poly of polys) {
      if (!glass && h < 30 && !t['building:part']) {
        const sg = areaSign(poly.outer) > 0 ? 1 : -1;
        const r = poly.outer;
        for (let i = 0; i < r.length; i++) {
          const [x1, z1] = r[i];
          const [x2, z2] = r[(i + 1) % r.length];
          const len = Math.hypot(x2 - x1, z2 - z1);
          if (len < 3.2) continue;
          const ex = (x2 - x1) / len, ez = (z2 - z1) / len;
          signEdges.push({ x: (x1 + x2) / 2, z: (z1 + z2) / 2, ex, ez, nx: sg * ez, nz: -sg * ex, len, seed: el.id * 17 + i, h });
        }
      }
      addWalls(builder, poly.outer, minH, h, color, areaSign(poly.outer) > 0 ? 1 : -1);
      for (const hole of poly.holes) addWalls(builder, hole, minH, h, color, areaSign(hole) > 0 ? -1 : 1);
      addRoof(roofs, poly, h, glass ? color.clone().multiplyScalar(0.7) : roof);
      if (!t['building:part']) grid.insert(poly, { el, h });
      // Stainless rooftop water tanks — a Saigon signature.
      if (!glass && h < 25 && hash01(el.id * 31) < 0.45) {
        const [cx, cz] = centroid(poly.outer);
        if (pointInPoly(cx, cz, poly)) tanks.push([cx, h, cz, hash01(el.id)]);
      }
      if (OVERRIDES[el.id]?.spires) spires.push({ poly, h, top: OVERRIDES[el.id].spires, color });
    }
    if (t.name) {
      const [cx, cz] = centroid(polys[0].outer);
      named.push({ el, name: t['name:en'] || t.name, x: cx, z: cz, h });
    }
  }

  const tex = makeWindowTextures();
  const gtex = makeGlassTextures();
  const group = new THREE.Group();
  const lowMat = new THREE.MeshStandardMaterial({
    vertexColors: true, map: tex.map, emissiveMap: tex.emissiveMap,
    emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0, roughness: 0.85, metalness: 0.0,
  });
  const towerMat = new THREE.MeshStandardMaterial({
    vertexColors: true, map: gtex.map, emissiveMap: gtex.emissiveMap,
    emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0, roughness: 0.18, metalness: 0.65,
  });
  const roofMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  for (const [b, m] of [[lowrise, lowMat], [towers, towerMat], [roofs, roofMat]]) {
    const mesh = new THREE.Mesh(b.geometry(), m);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Water tanks
  if (tanks.length) {
    const geo = new THREE.CylinderGeometry(0.6, 0.6, 1.6, 10);
    geo.rotateZ(Math.PI / 2);
    geo.translate(0, 1.4, 0);
    const legs = new THREE.BoxGeometry(1.4, 0.6, 0.8);
    legs.translate(0, 0.3, 0);
    const mat = new THREE.MeshStandardMaterial({ color: '#d9dde0', metalness: 0.9, roughness: 0.25 });
    const im = new THREE.InstancedMesh(geo, mat, tanks.length);
    const im2 = new THREE.InstancedMesh(legs, new THREE.MeshStandardMaterial({ color: '#555' }), tanks.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    tanks.forEach(([x, y, z, r], i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r * Math.PI);
      m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
      im.setMatrixAt(i, m);
      im2.setMatrixAt(i, m);
    });
    im.castShadow = true;
    group.add(im, im2);
  }

  // Cathedral spires: two towers on the side of the polygon facing the square (longest-axis end).
  for (const s of spires) {
    const pts = s.poly.outer;
    const [cx, cz] = centroid(pts);
    // Find farthest point from centroid -> facade direction
    let far = pts[0], fd = 0;
    for (const p of pts) { const d = Math.hypot(p[0] - cx, p[1] - cz); if (d > fd) { fd = d; far = p; } }
    const dir = new THREE.Vector2(far[0] - cx, far[1] - cz).normalize();
    // Project points along dir to find facade end
    let maxProj = -Infinity;
    for (const p of pts) maxProj = Math.max(maxProj, (p[0] - cx) * dir.x + (p[1] - cz) * dir.y);
    const fx = cx + dir.x * (maxProj - 6), fz = cz + dir.y * (maxProj - 6);
    const perp = new THREE.Vector2(-dir.y, dir.x);
    const mat = new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.9 });
    const roofMatS = new THREE.MeshStandardMaterial({ color: '#4d5a63', roughness: 0.5, metalness: 0.5 });
    for (const side of [-1, 1]) {
      const x = fx + perp.x * side * 9, z = fz + perp.y * side * 9;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(6, s.top - 18, 6), mat);
      tower.position.set(x, (s.top - 18) / 2, z);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(4, 18, 8), roofMatS);
      spire.position.set(x, s.top - 9, z);
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.4, 0.3), roofMatS);
      cross.position.set(x, s.top + 1, z);
      for (const o of [tower, spire, cross]) { o.castShadow = true; group.add(o); }
    }
  }

  const bxMat = towerMat.clone();
  bxMat.metalness = 0.35;
  bxMat.roughness = 0.25;
  for (const poly of bitexco) group.add(buildBitexco(poly, bxMat));
  materials_extra.push(bxMat);
  const signs = buildSigns(signEdges, grid);
  group.add(signs.group);

  return { group, grid, named, signs, materials: { lowMat, towerMat, bxMat } };
}

function areaSign(ring) {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, z1] = ring[i];
    const [x2, z2] = ring[(i + 1) % ring.length];
    a += x1 * z2 - x2 * z1;
  }
  return a;
}

// Bitexco Financial Tower: lotus-bud shaped glass tower with the cantilevered helipad.
function buildBitexco(poly, mat) {
  const [cx, cz] = centroid(poly.outer);
  // principal axis = farthest vertex direction
  let ang = 0, best = 0, rad = 20;
  for (const [x, z] of poly.outer) {
    const d = Math.hypot(x - cx, z - cz);
    if (d > best) { best = d; ang = Math.atan2(z - cz, x - cx); }
  }
  rad = Math.min(Math.max(best * 0.9, 18), 30);
  const pts = [];
  const H = 262;
  for (let i = 0; i <= 30; i++) {
    const y = (i / 30) * H;
    const k = y / H;
    // bulge slightly then taper to a blade-like crown
    const r = rad * (1 + 0.12 * Math.sin(k * Math.PI * 0.9)) * (k < 0.78 ? 1 : 1 - (k - 0.78) * 2.6);
    pts.push(new THREE.Vector2(Math.max(r, 2), y));
  }
  const geo = new THREE.LatheGeometry(pts, 36);
  geo.scale(1, 1, 0.62);
  const g = new THREE.Group();
  const tower = new THREE.Mesh(geo, mat);
  // fix uv scale to match facade texture: u around (~perimeter), v per floor
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ((2 * Math.PI * rad * 0.8) / (BAY * TEX_TILES)), (uv.getY(i) * H) / (FLOOR * TEX_TILES));
  tower.castShadow = tower.receiveShadow = true;
  g.add(tower);
  // Helipad deck jutting out at the 52nd floor
  const padMat = new THREE.MeshStandardMaterial({ color: '#d8d6d0', roughness: 0.6, metalness: 0.3 });
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(13, 11, 3.5, 32), padMat);
  pad.position.set(rad * 0.95, 192, 0);
  const deck = new THREE.Mesh(new THREE.CircleGeometry(10, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3b3f46' }));
  deck.position.set(rad * 0.95, 193.8, 0);
  const ring = new THREE.Mesh(new THREE.RingGeometry(7, 7.6, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f0c040' }));
  ring.position.set(rad * 0.95, 193.85, 0);
  pad.castShadow = true;
  g.add(pad, deck, ring);
  // Spire on top
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.2, 30, 8), padMat);
  spire.position.set(0, H + 10, 0);
  g.add(spire);
  g.position.set(cx, 0, cz);
  g.rotation.y = -ang;
  return g;
}

// Ground-floor shop signs and awnings on street-facing walls.
const SIGN_COLORS = ['#d7261e', '#f2c230', '#1d5fae', '#1f8f4e', '#f4f1ea', '#e2591c', '#8c1d70', '#0e9fb1', '#c8102e', '#ffd200'];
const AWNING_COLORS = ['#c0392b', '#1f5fa8', '#2e8b57', '#e8a317', '#7f8c8d', '#d35400', '#f0f0f0'];
function buildSigns(edges, grid) {
  const keep = [];
  for (const e of edges) {
    if (hash01(e.seed) > 0.6) continue;
    // must face open space (a street), not a neighbouring wall
    if (grid.query(e.x + e.nx * 4, e.z + e.nz * 4)) continue;
    if (grid.query(e.x + e.nx * 9, e.z + e.nz * 9)) continue;
    keep.push(e);
    if (keep.length > 14000) break;
  }
  const box = new THREE.BoxGeometry(1, 1, 1);
  const signMat = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.5 });
  const neonMat = new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false });
  const awnMat = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.8, side: THREE.DoubleSide });
  const signs = new THREE.InstancedMesh(box, signMat, keep.length);
  const neon = new THREE.InstancedMesh(box, neonMat, keep.length);
  const awn = new THREE.InstancedMesh(box, awnMat, keep.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), qt = new THREE.Quaternion(), c = new THREE.Color();
  const up = new THREE.Vector3(0, 1, 0), xAxis = new THREE.Vector3(1, 0, 0);
  keep.forEach((e, i) => {
    const r = hash01(e.seed * 3);
    const w = Math.min(e.len * 0.85, 4 + r * 5);
    const yaw = Math.atan2(-e.ez, e.ex);
    q.setFromAxisAngle(up, yaw);
    // local +z must point outward; flip if needed
    const lz = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    if (lz.x * e.nx + lz.z * e.nz < 0) q.multiply(qt.setFromAxisAngle(up, Math.PI));
    const sy = 3.9 + (hash01(e.seed * 5) < 0.3 ? 3.4 : 0);
    const sh = 0.9 + hash01(e.seed * 7) * 0.8;
    m.compose(new THREE.Vector3(e.x + e.nx * 0.2, sy, e.z + e.nz * 0.2), q, new THREE.Vector3(w, sh, 0.25));
    signs.setMatrixAt(i, m);
    const col = SIGN_COLORS[Math.floor(hash01(e.seed * 11) * SIGN_COLORS.length)];
    signs.setColorAt(i, c.set(col));
    m.compose(new THREE.Vector3(e.x + e.nx * 0.34, sy, e.z + e.nz * 0.34), q, new THREE.Vector3(w * 0.96, sh * 0.9, 0.02));
    neon.setMatrixAt(i, m);
    neon.setColorAt(i, c.set(col).multiplyScalar(2.2));
    // awning sloping down from the wall
    const ad = 1.4 + hash01(e.seed * 13) * 1.2;
    const tilt = qt.setFromAxisAngle(xAxis, 0.35);
    const qa = q.clone().multiply(tilt);
    m.compose(new THREE.Vector3(e.x + e.nx * (ad / 2), 3.05, e.z + e.nz * (ad / 2)), qa, new THREE.Vector3(w, 0.05, ad));
    awn.setMatrixAt(i, hash01(e.seed * 19) < 0.65 ? m : m.makeScale(0, 0, 0));
    awn.setColorAt(i, c.set(AWNING_COLORS[Math.floor(hash01(e.seed * 23) * AWNING_COLORS.length)]));
  });
  signs.castShadow = awn.castShadow = true;
  awn.receiveShadow = true;
  neon.visible = false;
  const group = new THREE.Group();
  group.add(signs, neon, awn);
  return { group, count: keep.length, setNight: (f) => { neon.visible = f > 0.3; } };
}
