// A glass roof over the garden: a square grid of slim bars, a few heavy ribs,
// clear panes and a ring of columns. The sides stay open.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, mesh } from './kit.js';

const R = 24, RIM = 4.4, RISE = 14.5, GRID = 1.5;
const roofY = (x, z) => RIM + RISE * Math.sqrt(Math.max(0, 1 - ((x * x + z * z) / (R * R)) * 0.985));

const steel = new THREE.MeshStandardMaterial({ color: 0xe9eee6, roughness: 0.35, metalness: 0.45, emissive: 0x20221f });

export function glasshouse(group) {
  const bars = [];
  // the grid: straight lines seen from above, bent over the dome
  const n = Math.floor(R / GRID);
  for (let i = -n; i <= n; i++) {
    const c = i * GRID, half = Math.sqrt(R * R - c * c);
    if (half < 1) continue;
    const heavy = i % 5 === 0;
    for (const alongX of [true, false]) {
      const pts = [];
      for (let k = 0; k <= 60; k++) {
        const s = -half * Math.cos((k / 60) * Math.PI); // more points near the steep edge
        const x = alongX ? s : c, z = alongX ? c : s;
        pts.push(v3(x, roofY(x, z) - (heavy ? 0.1 : 0), z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      bars.push(new THREE.TubeGeometry(curve, 120, heavy ? 0.11 : 0.035, heavy ? 12 : 6));
    }
  }
  const ringY = roofY(R, 0);
  for (const [y, r] of [[ringY, 0.24], [ringY - 0.5, 0.08]]) bars.push(new THREE.TorusGeometry(R, r, 14, 240).rotateX(Math.PI / 2).translate(0, y, 0));
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R;
    bars.push(new THREE.CylinderGeometry(0.11, 0.14, ringY + 0.3, 20).translate(x, ringY / 2 - 0.15, z));
    bars.push(new THREE.CylinderGeometry(0.22, 0.26, 0.35, 20).translate(x, 0.1, z));
    const b = a + Math.PI / 32; // a small brace between neighbours
    bars.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(v3(x, ringY - 1.2, z), v3(Math.cos(b) * R, ringY - 0.2, Math.sin(b) * R), v3(Math.cos(a + Math.PI / 16) * R, ringY - 1.2, Math.sin(a + Math.PI / 16) * R)), 24, 0.04, 8));
  }
  const frame = mesh(mergeGeometries(bars), steel);
  group.add(frame);

  // the panes
  const pane = new THREE.RingGeometry(0.001, R, 128, 48).rotateX(-Math.PI / 2);
  const p = pane.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, roofY(p.getX(i), p.getZ(i)) + 0.02);
  pane.computeVertexNormals();
  const glass = new THREE.Mesh(pane, new THREE.MeshStandardMaterial({
    color: 0xbfe6ff, roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 2.5,
  }));
  glass.renderOrder = 2;
  group.add(glass);
}
