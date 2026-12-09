import * as THREE from 'three';

// Flat polygons laid on the ground, merged into one mesh.
export function flatPolygons(rings, y, material) {
  const pos = [];
  for (const [n, ring] of rings.entries()) {
    if (ring.length < 3) continue;
    const h = Array.isArray(y) ? y[n] : y;
    const pts = ring.map(([x, z]) => new THREE.Vector2(x, z));
    for (const tri of THREE.ShapeUtils.triangulateShape(pts, [])) pushUp(pos, ...tri.map((i) => [pts[i].x, h, pts[i].y]));
  }
  return meshFrom(pos, material);
}

// Flat strips along lines (roads, paths), merged into one mesh.
export function ribbons(lines, y, material) {
  const pos = [];
  for (const { pts, width } of lines) {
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
      pushUp(pos, p, q, r);
      pushUp(pos, p, r, s);
    }
  }
  return meshFrom(pos, material);
}

function pushUp(pos, a, b, c) {
  const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
  pos.push(...a, ...(ny >= 0 ? b : c), ...(ny >= 0 ? c : b));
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
