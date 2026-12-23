// The bus stop on Ton Duc Thang in front of The Nexus: slim steel frame, a glass roof tipped to the road, glass back, timber bench, a lit map case
// and the round blue-and-white stop sign. The old one was four boxes standing across the pavement. Design is a guess (city shelters look like this).
import * as THREE from 'three';
import { box, cyl, rod, v3, merge, mesh, canvasTexture } from './kit.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, ...o });
// local +x faces the road, +z runs along it
export function busStop(x, y, z, ry) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
  const steel = [], wood = [], glass = [], lamp = [], G = 0x2f4a42;
  for (const e of [-2.4, -0.8, 0.8, 2.4]) steel.push(box(0.09, 2.6, 0.09, G, -0.7, 1.3, e), box(0.24, 0.03, 0.24, G, -0.7, 0.015, e), rod(v3(-0.7, 2.55, e), v3(0.95, 2.85, e), 0.045, 0.03, G, 8), rod(v3(-0.7, 1.95, e), v3(0.1, 2.66, e), 0.025, 0.025, G, 6));
  for (const [X, Y] of [[-0.85, 2.58], [0.98, 2.9]]) steel.push(box(0.1, 0.1, 5.5, G, X, Y, 0));
  for (const Y of [0.35, 2.15]) steel.push(box(0.05, 0.05, 4.8, G, -0.7, Y, 0));
  for (const e of [-1.6, 0, 1.6]) glass.push(box(0.02, 1.72, 1.48, 0xcfe6e6, -0.7, 1.25, e));
  glass.push(box(1.9, 0.025, 5.4, 0xbfdcdc, 0.06, 2.8, 0, 0, 0, 0.176));
  for (let k = 0; k < 4; k++) wood.push(box(0.1, 0.045, 3.1, 0x9a6b42, -0.42 + k * 0.12, 0.47, 0.7));
  for (const e of [-0.6, 0.7, 2.0]) steel.push(box(0.42, 0.05, 0.06, G, -0.26, 0.43, e), box(0.06, 0.42, 0.06, G, -0.26, 0.21, e));
  steel.push(box(0.16, 1.9, 1.1, G, -0.5, 1.25, -1.6), cyl(0.04, 0.05, 2.9, 0xd7dadc, 0.9, 1.45, -3.2, 10));
  lamp.push(box(0.05, 0.04, 4.6, 0xfff0d2, 0.35, 2.76, 0));
  const face = canvasTexture(256, 448, (c, w, h) => {
    c.fillStyle = '#f7f3e8'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f5f8f'; c.fillRect(0, 0, w, 66); c.fillStyle = '#fff'; c.font = '600 32px Arial'; c.textAlign = 'center'; c.fillText('XE BUÝT', w / 2, 45);
    c.strokeStyle = '#8fc4d2'; c.lineWidth = 34; c.beginPath(); c.moveTo(214, 70); c.bezierCurveTo(130, 160, 260, 250, 160, 448); c.stroke();
    ['#d9573f', '#2f8f63', '#e3a72f'].forEach((q, i) => { c.strokeStyle = q; c.lineWidth = 6; c.beginPath(); c.moveTo(24, 130 + i * 90); c.lineTo(110 + i * 20, 160 + i * 70); c.lineTo(140, 400); c.stroke(); for (let k = 0; k < 3; k++) { c.fillStyle = '#fff'; c.beginPath(); c.arc(40 + k * 32, 136 + i * 88 + k * 10, 5, 0, 7); c.fill(); c.stroke(); } });
  }, { repeat: false });
  const map = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 1.7), glowAtNight(new THREE.MeshStandardMaterial({ map: face, emissiveMap: face, roughness: 0.3 }), 0xffffff, 0.6)); map.rotation.y = Math.PI / 2; map.position.set(-0.41, 1.26, -1.6);
  const disc = canvasTexture(128, 128, (c) => { c.fillStyle = '#1f5f8f'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#fff'; c.fillRect(34, 30, 60, 58); c.fillRect(40, 86, 12, 14); c.fillRect(76, 86, 12, 14); c.fillStyle = '#1f5f8f'; c.fillRect(41, 40, 46, 24); c.fillRect(41, 74, 8, 6); c.fillRect(79, 74, 8, 6); }, { repeat: false });
  for (const s of [1, -1]) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.34, 32), new THREE.MeshStandardMaterial({ map: disc, roughness: 0.4 })); d.position.set(0.9, 2.95, -3.2 + s * 0.03); d.rotation.y = s > 0 ? 0 : Math.PI; g.add(d); }
  g.add(mesh(merge(steel), std({ roughness: 0.4, metalness: 0.5 })), mesh(merge(wood), std({ roughness: 0.7 })), mesh(merge(glass), std({ roughness: 0.06, transparent: true, opacity: 0.32, depthWrite: false }), false), mesh(merge(lamp), glowAtNight(std(), 0xffe2b0, 1.5), false), map);
  g.add(lightPools([{ x: 0.3, y: 0.05, z: 0, r: 3.4, halo: 0.25, hy: 2.5 }], { power: 0.6, color: 0xffe2b0 }));
  return g;
}
