import * as THREE from 'three';

const within = (ring, [x, z]) => {
  let is = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j];
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) is = !is;
  }
  return is;
};

// Flat polygons laid on the ground, merged into one mesh.
// holes: rings cut out of every polygon that holds them completely (a pond in a lawn)
export function flatPolygons(rings, y, material, holes = []) {
  const pos = [];
  for (const [n, ring] of rings.entries()) {
    if (ring.length < 3) continue;
    const h = Array.isArray(y) ? y[n] : y;
    const pts = ring.map(([x, z]) => new THREE.Vector2(x, z));
    const cut = holes.filter((hole) => hole.every((p) => within(ring, p))).map((hole) => hole.map(([x, z]) => new THREE.Vector2(x, z)));
    const tris = THREE.ShapeUtils.triangulateShape(pts, cut), all = [pts, ...cut].flat();   // (joined after: three drops a doubled end point)
    for (const tri of tris) pushUp(pos, ...tri.map((i) => [all[i].x, h, all[i].y]));
  }
  return meshFrom(pos, material);
}

// Flat strips along lines (roads, paths), merged into one mesh.
// uv: x = metres along the line, y = -1..1 across it (roadwear.js reads lanes and wheel tracks from it)
export function ribbons(lines, y, material) {
  const pos = [], uv = [];
  for (const { pts, width } of lines) {
    let along = 0;
    const half = width / 2;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 0.01) continue;
      const dx = (bx - ax) / len, dz = (bz - az) / len;
      const nx = -dz * half, nz = dx * half;
      // overlap the ends a little so bends have no gaps
      const e = half * 0.5;
      const a = [ax - dx * e, az - dz * e], b = [bx + dx * e, bz + dz * e];
      const p = [a[0] + nx, y, a[1] + nz], q = [b[0] + nx, y, b[1] + nz];
      const r = [b[0] - nx, y, b[1] - nz], s = [a[0] - nx, y, a[1] - nz];
      const u0 = along - e, u1 = along + len + e;
      pushUp(pos, p, q, r, uv, [u0, 1], [u1, 1], [u1, -1]);
      pushUp(pos, p, r, s, uv, [u0, 1], [u1, -1], [u0, -1]);
      along += len;
    }
  }
  const mesh = meshFrom(pos, material);
  mesh.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return mesh;
}

function pushUp(pos, a, b, c, uv, ua, ub, uc) {
  const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
  pos.push(...a, ...(ny >= 0 ? b : c), ...(ny >= 0 ? c : b));
  if (uv) uv.push(...ua, ...(ny >= 0 ? ub : uc), ...(ny >= 0 ? uc : ub));
}

function meshFrom(pos, material) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const normals = new Float32Array(pos.length);
  for (let i = 1; i < normals.length; i += 3) normals[i] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  const mesh = new THREE.Mesh(g, material);
  mesh.receiveShadow = true;
  return mesh;
}
