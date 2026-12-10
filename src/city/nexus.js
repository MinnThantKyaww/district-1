// The Nexus and Nexus Square (3A-3B Ton Duc Thang, District 1). Google Maps pin 10.7792935, 106.7069721; the OSM footprint
// (about 38 x 40 m) stands beside it. Reference: Maps photos and satellite. A teal glass office tower of 35 floors on a two-storey glass
// lobby; on the Ton Duc Thang side a paved courtyard, "Nexus Square", with a silver ring sculpture, planters, young trees and benches.
// Local frame: +x points at the road (east), +z runs along it.
import * as THREE from 'three';
import { box, cyl, ball, merge, mesh, canvasTexture } from './kit.js';
import { glassMaterial } from './marina.js';
import { plant, youngTree, shadeTree } from './plants.js';
import { lightPools } from './glow.js';

export const NEXUS = { x: -263, z: 74, ry: -0.2511 };
const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });

export function nexus() {
  const g = new THREE.Group();
  g.position.set(NEXUS.x, 0, NEXUS.z);
  g.rotation.y = NEXUS.ry;
  const glassParts = [], solid = [], steel = [], paving = [], green = [], ring = [];

  // ---- the tower ----
  const H = 136, LOBBY = 9;
  solid.push(box(40, 0.5, 42, 0xcfc8b8, 0, 0.25, 0));                                   // plinth
  solid.push(box(36, LOBBY, 38, 0x2f5058, 0, 0.5 + LOBBY / 2, 0));                      // dark glass lobby
  for (let z = -17; z <= 17; z += 4.25) solid.push(box(0.5, LOBBY, 0.5, 0xdfe5e6, 18.3, 0.5 + LOBBY / 2, z));   // fins along the courtyard face
  solid.push(box(41, 0.7, 43, 0xe9ecec, 0, LOBBY + 0.85, 0));                           // white canopy slab
  solid.push(box(40, 5, 0.6, 0xf2f4f4, 0, LOBBY + 3.7, 21.4), box(0.6, 5, 40, 0xf2f4f4, 20.4, LOBBY + 3.7, 0));
  const gy = LOBBY + 1.2 + H / 2;
  glassParts.push(box(23.5, H, 34, 0x66b7bf, -3.25, gy, 0), box(6.5, H, 21, 0x66b7bf, 11.75, gy, 0));                 // the shaft, window grid from the shared glass shader
  for (const sz of [-1, 1]) glassParts.push(cyl(6.5, 6.5, H, 0x66b7bf, 8.5, gy, sz * 10.5, 28));   // rounded corners on the road side
  for (let y = LOBBY + 12; y < H + LOBBY; y += 11.7) steel.push(box(31.2, 0.28, 35.2, 0xe9eef0, 0, y, 0));   // white floor bands
  solid.push(box(30.6, 6.5, 34.6, 0xcfd6d8, 0, H + LOBBY + 4.5, 0));                    // plant room with louvres
  for (let i = -13; i <= 13; i += 2) steel.push(box(0.35, 5.5, 34.8, 0x9aa3a8, i, H + LOBBY + 4.5, 0));
  steel.push(box(14, 0.5, 18, 0x8d939a, 0, H + LOBBY + 8, 0), box(0.15, 8, 0.15, 0xdddddd, 6, H + LOBBY + 12, 6));
  g.add(mesh(merge(glassParts), glassMaterial()), mesh(merge(solid), std({ roughness: 0.75 })), mesh(merge(steel), std({ roughness: 0.4, metalness: 0.4 })));
  // red aviation light
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3030 }));
  beacon.position.set(6, H + LOBBY + 16.2, 6);
  g.add(beacon);

  // NEXUS lettering high on the road face
  const lettering = new THREE.MeshBasicMaterial({
    map: canvasTexture(512, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.font = '600 84px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('N E X U S', w / 2, h / 2 + 4);
    }, { repeat: false }),
    transparent: true, depthWrite: false, toneMapped: false,
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(15, 3.75), lettering);
  sign.rotation.y = Math.PI / 2; sign.position.set(21.6, H - 8, 0);
  g.add(sign);

  // ---- Nexus Square ----
  const X0 = 20.5, X1 = 48, Z0 = -22, Z1 = 22;
  paving.push(box(X1 - X0, 0.34, Z1 - Z0, 0xd9d3c4, (X0 + X1) / 2, 0.17, 0));
  for (let z = Z0 + 3; z < Z1 - 2; z += 6) paving.push(box(X1 - X0 - 2, 0.04, 0.4, 0xb9b2a2, (X0 + X1) / 2, 0.36, z));   // long joints
  for (let x = X0 + 4; x < X1 - 2; x += 6) paving.push(box(0.4, 0.04, Z1 - Z0 - 2, 0xb9b2a2, x, 0.36, 0));
  paving.push(box(4.4, 0.7, 4.4, 0x6b6e72, 34, 0.5, 0));                                 // sculpture plinth
  // the silver ring sculpture: discs set round a circle, the real one is a ring of polished lenses
  const ringC = 34;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, y = 4.4 + Math.cos(a) * 3.1, z = Math.sin(a) * 3.1;
    ring.push(ball(1.15, 0xdfe5e8, ringC, y, z, 2, 0.16, 1, 1));
  }
  ring.push(box(0.5, 0.6, 0.5, 0x8d939a, ringC, 0.9, 0));
  // planters along both sides, low walls and a bench or two
  for (const side of [-1, 1]) {
    green.push(box(X1 - X0 - 8, 0.7, 2.2, 0xe4dfd2, (X0 + X1) / 2 + 1, 0.45, side * 21.6), box(X1 - X0 - 10, 0.3, 1.6, 0x4f8f3a, (X0 + X1) / 2 + 1, 0.9, side * 21.6));
    for (let k = 0; k < 3; k++) paving.push(box(2.6, 0.45, 0.7, 0x8c6a46, 26 + k * 10, 0.4, side * 17));
  }
  green.push(box(2, 0.6, 12, 0xe4dfd2, X1 - 1.2, 0.4, -14), box(2, 0.6, 12, 0xe4dfd2, X1 - 1.2, 0.4, 14));
  g.add(mesh(merge(ring), std({ roughness: 0.25, metalness: 0.8 })), mesh(merge(paving), std({ roughness: 0.9 })), mesh(merge(green), std({ roughness: 0.85 })));
  const trees = [], tall = [];
  for (let k = 0; k < 6; k++) trees.push({ x: 25 + k * 5.2, y: 0.9, z: k % 2 ? -21.6 : 21.6, ry: k * 1.9, s: 0.85 });
  for (const z of [-14, 14]) tall.push({ x: X1 - 1.2, y: 0.55, z, ry: z, s: 0.9 });
  g.add(plant(youngTree(61), trees), plant(shadeTree(62, [0x4a9a20, 0x5aa824]), tall));
  g.add(lightPools([{ x: ringC, y: 0.3, z: 0, r: 16, halo: 0.6, hy: 4.4 }, { x: 28, y: 0.3, z: -14, r: 10, halo: 0 }, { x: 28, y: 0.3, z: 14, r: 10, halo: 0 }], { power: 0.45, color: 0xffe6c0 }));
  return g;
}
